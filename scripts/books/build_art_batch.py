"""Builds an art batch from a book's scene list and the character list.

    python3 scripts/books/build_art_batch.py the-first-class first-class-book [slug ...]

Every scene gets the sheets and written descriptions of the characters in it,
so nobody is painted from memory. Naming slugs limits the batch to those.
"""
import json
import re
import sys

book, batch, *only = sys.argv[1:]
people = json.load(open("design/books/characters.json"))["characters"]
out = f"design/art/drafts/{batch}"
STYLE = (
    "Premium 3D animated children's feature film still, soft rounded character shapes, expressive faces, natural "
    "body language, richly detailed warm environment, cinematic lighting with gentle depth of field, baby blue and "
    "sunshine yellow accents, clean professional composition, no text, no letters, no numbers on signs, no logos, "
    "no watermark."
)


def describe(key):
    c = people[key]
    age = f"{c['age']}-year-old" if isinstance(c["age"], int) else f"adult in their {c['age']}"
    extra = "; his talker: a tablet in a chunky dark blue case with a grid of colorful picture buttons, on a shoulder strap" if key == "kai" else ""
    extra = "; round thin black-framed glasses" if key == "elijah" else extra
    extra = "; his blue cap is completely plain" if key == "cameron" else extra
    return f"{c['name']} ({age}, {c['skin']} skin; hair: {c['hair']}; {c['clothing']}{extra})"


items = []
for block in re.split(r"^== ", open(f"design/books/{book}/scenes.txt").read(), flags=re.M)[1:]:
    head, scene = block.split("\n", 1)
    slug, size, cast, place, extra = (part.strip() for part in head.split("|"))
    if only and slug not in only:
        continue
    cast = [] if cast == "-" else [c.strip() for c in cast.split(",")]
    refs = [people[c]["sheet"] for c in cast]
    said = [f"Reference image {i} is {describe(c)}." for i, c in enumerate(cast, 1)]
    if place != "-":
        refs.append(f"{out}/{place}.jpg")
        said.append(f"Reference image {len(refs)} is the place, shown empty: keep its walls, furniture, colors and objects the same, seen from whatever angle the scene needs.")
    refs += [r.strip() for r in extra.split(",") if r.strip()]
    if cast:
        said.append(
            "Keep every face, hairstyle, skin tone, body size and outfit exactly as in that character's reference image. "
            "Show each character once only and no people who are not named in the scene. Clean anatomy: every person has "
            "exactly two arms, two hands and two legs, with no stray body parts."
        )
    items.append({"slug": slug, "size": size, "references": refs, "prompt": " ".join([" ".join(scene.split()), *said])})

data = {"batch": batch, "note": "Book One, approved by Jay on 26 December 2026 (up to $15). Built by scripts/books/build_art_batch.py.",
        "model": "gpt-image-2.6-sunburst", "size": "2640x1760", "quality": "medium", "format": "jpeg", "style": STYLE, "items": items}
json.dump(data, open(f"design/art/batch-5-{batch}.json", "w"), indent=2, ensure_ascii=False)
print(len(items), "pictures;", max(len(i["references"]) for i in items), "references at most")
