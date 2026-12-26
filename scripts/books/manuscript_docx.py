"""Turns a book manuscript into a Word file to read and mark up.
Usage: python3 scripts/books/manuscript_docx.py the-first-class OUT.docx"""
import re, sys
from pathlib import Path
from docx import Document

slug, out = sys.argv[1:3]
labels = {"SHOWS": "Picture", "CAST": "Who is in it", "PLACE": "Where and when", "SKILL": "What it teaches", "NOTE": "Note", "ACHIEVEMENT": "Handbook challenge"}
doc = Document()
doc.add_heading("The First Class: full manuscript", 0)
doc.add_paragraph("Charm School Kids: The Art of Growing Up, Book One. 40 inside pages. Draft for Jay's review. Every page has the story words first, then the picture directions.")
parts = {1: "Welcome (pages 1 and 2)", 3: "The story (pages 3 to 32)", 33: "Activities (pages 33 to 37)", 38: "Mission, answers and certificate (pages 38 to 40)"}
for chunk in re.split(r"^== ", Path(f"design/books/{slug}/manuscript.txt").read_text(), flags=re.M)[1:]:
    head, body = chunk.split("\n", 1)
    number, title = head.split(" | ")[:2]
    if int(number) in parts:
        doc.add_heading(parts[int(number)], 1)
    doc.add_heading(f"Page {number}: {title}", 2)
    body = re.sub(r'\{[a-z-]+\}(?=")', "", body).strip()
    for line in body.split("\n"):
        m = re.match(r"([A-Z]+) \| (.*)", line)
        if m and m[1] in labels:
            p = doc.add_paragraph()
            p.add_run(labels[m[1]] + ": ").bold = True
            p.add_run(m[2].replace(", ", ", ")).italic = True
        elif m2 := re.match(r"([A-D1-5]) \| (.*)", line):
            cells = m2[2].split(" | ")
            verdict = {"yes": " (Best answer)", "no": " (Try again)", "good": " (A good answer)"}.get(cells[1], "") if len(cells) > 1 else ""
            doc.add_paragraph(f"{m2[1]}. {cells[0]}{verdict}" + (f" Feedback: {cells[2]}" if len(cells) > 2 else ""))
        elif line.strip():
            doc.add_paragraph(line)
doc.save(out)
