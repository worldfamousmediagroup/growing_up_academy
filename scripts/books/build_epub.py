"""Builds a reflowing EPUB 3 of a book: real text, picture descriptions, a table of contents.

    python3 scripts/books/build_epub.py the-first-class <art-dir> out.epub
"""
import html
import io
import re
import sys
import zipfile
from pathlib import Path

from PIL import Image

BOOKS = {"the-first-class": ("The First Class", "Charm School Kids: The Art of Growing Up", 1, "2026-12-26")}
slug, art_dir, out = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
title, series, number, date = BOOKS[slug]


def say(t):
    """Escape, and turn straight quotes into printed ones."""
    t = re.sub(r'(^|[\s(])"', "\\1\u201c", t).replace('"', "\u201d")
    t = re.sub("(^|[\\s(\u201c])'", "\\1\u2018", t).replace("'", "\u2019")
    return html.escape(t, quote=False)


images = {}


def img(name, alt):
    src = next(p for p in (art_dir / f"{name}.jpg", art_dir / f"{name}.png") if p.exists())
    picture = Image.open(src).convert("RGB")
    picture.thumbnail((1600, 1600))
    buf = io.BytesIO()
    picture.save(buf, "JPEG", quality=85)
    images[f"{name}.jpg"] = buf.getvalue()
    return f'<img src="img/{name}.jpg" alt="{html.escape(alt)}"/>'


def page(name, heading, body):
    return f"""<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en"><head><title>{heading}</title><link rel="stylesheet" href="book.css"/></head><body><section id="{name}">{body}</section></body></html>"""


chapters = [("cover", "Cover", page("cover", title, img("cover", f"Cover of {title}. Six children run laughing through the golden gates of Growing Up Academy.")))]
for chunk in re.split(r"^== ", Path(f"design/books/{slug}/manuscript.txt").read_text(), flags=re.M)[1:]:
    head, body = chunk.split("\n", 1)
    n, name, kind, *activity = [x.strip() for x in head.split("|")]
    text, notes = re.split(r"^(?=SHOWS \| )", body, maxsplit=1, flags=re.M)
    shows = notes.split("\n")[0].replace("SHOWS | ", "")
    text = re.sub(r"\{[a-z-]+\}(?=\")", "", text).strip()
    n = int(n)
    key = f"page-{n:02}"
    choose = activity[:1] in (["choose_illustration"], ["order_steps"])
    parts = [f"<h1>{say(name)}</h1>"] + ([] if choose else [img(key, shows)])
    if kind in ("intro", "story"):
        parts += [f"<p>{say(p)}</p>".replace("\n", "<br/>") for p in re.split(r"\n\n+", text)]
    elif kind == "certificate":
        parts += ["<p>This certificate is presented to</p><p>______________________</p>",
                  f"<p>for reading {title} from the first page to the last, and trying all five activities.</p><p>Date ______________</p><p>Growing Up Academy. Ready for Life.</p>"]
    else:
        rows = [line for line in text.split("\n") if line]
        if activity == ["order_steps"]:
            rows = [rows[0]] + [rows[i] for i in (3, 1, 4, 2)]
        for line in rows:
            cells = line.split(" | ")
            if len(cells) == 1:
                parts.append(f"<p>{say(line)}</p>")
            elif activity == ["spot_the_mistake"]:
                continue  # the five answers are on the answers page
            elif activity == ["order_steps"]:
                parts.append(f"<div>{img(f'p{n}-{cells[0]}', cells[1])}<p>{say(cells[1])}</p></div>")
            else:
                picture = img(f"p{n}-{cells[0].lower()}", f"Picture {cells[0]}. {cells[1]}") if choose else ""
                parts.append(f"<div>{picture}<p><strong>{cells[0]}.</strong> {say(cells[1])}</p></div>")
        if kind == "activity":
            parts.append('<p><a href="page-39.xhtml">See the answers</a></p>')
    chapters.append((key, say(name), page(key, say(name), "".join(parts))))

nav = page("toc", "Contents", '<nav epub:type="toc"><h1>Contents</h1><ol>' + "".join(f'<li><a href="{k}.xhtml">{t}</a></li>' for k, t, _ in chapters) + "</ol></nav>")
manifest = "".join(f'<item id="{k}" href="{k}.xhtml" media-type="application/xhtml+xml"/>' for k, _, _ in chapters)
manifest += "".join(f'<item id="i-{k[:-4]}" href="img/{k}" media-type="image/jpeg"{" properties=" + chr(34) + "cover-image" + chr(34) if k == "cover.jpg" else ""}/>' for k in images)
opf = f"""<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="en"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">urn:growing-up-academy:{slug}</dc:identifier><dc:title>{title}</dc:title><dc:language>en</dc:language><dc:creator>Growing Up Academy</dc:creator><dc:date>{date}</dc:date>
<meta property="dcterms:modified">{date}T00:00:00Z</meta><meta property="belongs-to-collection" id="c">{series}</meta><meta refines="#c" property="collection-type">series</meta><meta refines="#c" property="group-position">{number}</meta>
<meta property="schema:accessMode">textual</meta><meta property="schema:accessMode">visual</meta><meta property="schema:accessModeSufficient">textual</meta><meta property="schema:accessibilityFeature">alternativeText</meta><meta property="schema:accessibilityFeature">tableOfContents</meta><meta property="schema:accessibilityFeature">readingOrder</meta><meta property="schema:accessibilityHazard">none</meta>
</metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="book.css" media-type="text/css"/>{manifest}</manifest>
<spine>{"".join(f'<itemref idref="{k}"/>' for k, _, _ in chapters)}</spine></package>"""
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("mimetype", "application/epub+zip", zipfile.ZIP_STORED)
    z.writestr("META-INF/container.xml", '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
    z.writestr("OEBPS/book.opf", opf)
    z.writestr("OEBPS/nav.xhtml", nav)
    z.writestr("OEBPS/book.css", "body{font-family:sans-serif;line-height:1.5}img{max-width:100%;height:auto;display:block;margin:0 auto 1em}h1{font-size:1.5em}")
    for k, _, x in chapters:
        z.writestr(f"OEBPS/{k}.xhtml", x)
    for k, data in images.items():
        z.writestr(f"OEBPS/img/{k}", data, zipfile.ZIP_STORED)
print(out, len(chapters), "chapters,", len(images), "pictures")
