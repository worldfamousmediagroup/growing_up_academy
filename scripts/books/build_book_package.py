"""Turns a finished manuscript into the package Manage Books loads.

    python3 scripts/books/build_book_package.py the-first-class
    python3 scripts/books/build_book_package.py the-first-class ART_DIR OUT_DIR

The first form writes supabase/content/books/<slug>.json (words, picture
descriptions and activities; no pictures). The second form also writes the
pictures at reading size as .webp files, ready to upload with the package.
"""
import json
import re
import sys
from pathlib import Path

slug, *dirs = sys.argv[1:]
root = Path(__file__).resolve().parents[2]
source = root / "design/books" / slug
book = json.loads((source / "book.json").read_text())
signs, decoys = book.pop("signs", {}), book.pop("decoys", {})
MARK = re.compile(r'\{([a-z-]+)\}("[^"]*")')


def curly(text):
    """Straight quotes to printed (curly) quotes."""
    text = re.sub(r'(^|[\s(])"', "\\1\u201c", text).replace('"', "\u201d")
    return re.sub(r"(^|[\s(\u201c])'", "\\1\u2018", text).replace("'", "\u2019")


def runs(paragraph):
    """A paragraph as runs of words; a run somebody says out loud carries who says it."""
    out, at = [], 0
    for m in MARK.finditer(paragraph):
        if m.start() > at:
            out.append({"t": paragraph[at:m.start()]})
        out.append({"s": m[1], "t": m[2]})
        at = m.end()
    if at < len(paragraph):
        out.append({"t": paragraph[at:]})
    # Curl the quotes over the whole paragraph, so a mark knows what comes before it.
    whole, at = curly("".join(r["t"] for r in out)), 0
    for r in out:
        r["t"], at = whole[at:at + len(r["t"])], at + len(r["t"])
    return out


pages, activities, pictures = [], [], {"cover": "cover.webp"}
for chunk in re.split(r"^== ", (source / "manuscript.txt").read_text(), flags=re.M)[1:]:
    head, _, body = chunk.partition("\n")
    number, title, layout, *kind = [s.strip() for s in head.split(" | ")]
    text, _, notes = body.partition("\nSHOWS | ")
    shows = notes.split("\n")[0]
    n = int(number)
    page = {"layout": layout, "title": title}

    def picture(name, alt):
        pictures[name] = f"{name}.webp"
        return {"file": f"{name}.webp", "alt": alt}

    if layout == "activity":
        lines = [line for line in text.strip().split("\n") if line]
        prompt = curly(lines[0])
        rows = [[curly(c.strip()) for c in line.split(" | ")] for line in lines[1:] if " | " in line]
        think = " ".join(curly(line) for line in lines[1:] if " | " not in line)
        if kind[0] == "choose_illustration":
            config = {"options": [{"label": r[1], "correct": r[2] == "yes", "response": r[3],
                                   "picture": picture(f"p{n}-{r[0].lower()}", f"Picture {r[0]}. {r[1]}")} for r in rows],
                      "explanation": next(r[3] for r in rows if r[2] == "yes")}
        elif kind[0] == "spot_the_mistake":
            config = {"picture": picture(f"page-{n:02d}", curly(shows)),
                      "finds": [{"text": r[1], "real": True} for r in rows] + [{"text": curly(t), "real": False} for t in decoys[number]],
                      "explanation": "You found all five! Pick one, and say what would be kinder."}
        elif kind[0] == "order_steps":
            config = {"steps": [r[1] for r in rows],
                      "pictures": [picture(f"p{n}-{r[0]}", r[1]) for r in rows],
                      "explanation": "That\u2019s a real apology, from start to finish."}
        else:
            config = {"picture": picture(f"page-{n:02d}", curly(shows)),
                      "options": [{"label": r[1], "good": r[2] == "good", "response": r[3]} for r in rows],
                      "explanation": "There is more than one kind choice here."}
        if think:
            config["think"] = think
        activities.append({"type": kind[0], "title": title, "prompt": prompt, "config": config})
        page["activity"] = len(activities)
    else:
        page["picture"] = picture(f"page-{n:02d}", curly(shows))
        # A list in the manuscript is one line each; a story paragraph ends at a blank line.
        split = r"\n+" if layout in ("challenge", "recap", "certificate") else r"\n\s*\n"
        page["paras"] = [runs(p) for p in re.split(split, text.strip()) if p.strip()]
        if number in signs:
            page["picture"]["sign"] = signs[number]
        found = re.search(r"^ACHIEVEMENT \| ([a-z-]+) (\d+)", notes, flags=re.M)
        if found:
            page["achievement"] = {"badge": found[1], "number": int(found[2])}
    pages.append(page)

package = {**book, "pages": pages, "activities": activities}
out = root / "supabase/content/books" / f"{slug}.json"
out.write_text(json.dumps(package, ensure_ascii=False, indent=1) + "\n")
print(f"{len(pages)} pages, {len(activities)} activities, {len(pictures)} pictures: {out.relative_to(root)}")

if dirs:
    from PIL import Image, ImageCms

    art, target = map(Path, dirs)
    target.mkdir(parents=True, exist_ok=True)
    for name, file in pictures.items():
        found = next(p for p in (art / f"{name}.jpg", art / f"{name}.png") if p.exists())
        im = Image.open(found)
        if im.info.get("icc_profile"):
            print(f"{name}: converting its color profile")
            import io
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(im.info["icc_profile"])), ImageCms.createProfile("sRGB"), outputMode="RGB")
        width = 900 if name == "cover" or re.match(r"p\d", name) else 1600
        im = im.convert("RGB")
        im.resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(target / file, quality=82, method=4)
    (target / f"{slug}.json").write_text(out.read_text())
    print(f"{sum(f.stat().st_size for f in target.iterdir()) / 1e6:.1f} MB in {target}")
