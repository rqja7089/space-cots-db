#!/usr/bin/env python3
"""Convert the Markdown procedure documents under docs/procedures into .docx.

Supports the subset of Markdown used by those documents: ATX headings, pipe
tables, fenced code blocks, block quotes, ordered/unordered lists, horizontal
rules, and inline bold/code spans.

Usage:
    python3 scripts/md_to_docx.py docs/procedures/foo.md [-o out.docx]

Requires: python-docx
"""

from __future__ import annotations

import argparse
import re
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor

BODY_FONT = "Malgun Gothic"
MONO_FONT = "Consolas"

INLINE_RE = re.compile(r"(\*\*.+?\*\*|`[^`]+`)")


def set_korean_fonts(document: Document) -> None:
    """Apply a Korean-capable font to the styles the converter emits."""
    for style_name in ("Normal", "List Bullet", "List Number", "Quote"):
        try:
            style = document.styles[style_name]
        except KeyError:
            continue
        style.font.name = BODY_FONT
        style.font.size = Pt(10)
        rpr = style.element.get_or_add_rPr()
        rfonts = rpr.find(qn("w:rFonts"))
        if rfonts is None:
            rfonts = OxmlElement("w:rFonts")
            rpr.append(rfonts)
        rfonts.set(qn("w:eastAsia"), BODY_FONT)


def set_east_asia(run, font_name: str) -> None:
    """Word picks the CJK font from w:eastAsia, not from w:ascii."""
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    rfonts.set(qn("w:eastAsia"), font_name)


def add_runs(paragraph, text: str) -> None:
    """Add text to a paragraph, honouring **bold** and `code` spans."""
    for chunk in INLINE_RE.split(text):
        if not chunk:
            continue
        if chunk.startswith("**") and chunk.endswith("**"):
            run = paragraph.add_run(chunk[2:-2])
            run.bold = True
            run.font.name = BODY_FONT
            set_east_asia(run, BODY_FONT)
        elif chunk.startswith("`") and chunk.endswith("`"):
            run = paragraph.add_run(chunk[1:-1])
            run.font.name = MONO_FONT
            run.font.color.rgb = RGBColor(0xB0, 0x30, 0x60)
            set_east_asia(run, MONO_FONT)
        else:
            run = paragraph.add_run(chunk)
            run.font.name = BODY_FONT
            set_east_asia(run, BODY_FONT)


def shade(cell, hex_colour: str) -> None:
    shading = OxmlElement("w:shd")
    shading.set(qn("w:val"), "clear")
    shading.set(qn("w:fill"), hex_colour)
    cell._tc.get_or_add_tcPr().append(shading)


def is_table_divider(line: str) -> bool:
    return bool(re.fullmatch(r"\|[\s:|-]+\|", line.strip()))


def split_row(line: str) -> list[str]:
    return [c.strip() for c in line.strip().strip("|").split("|")]


def add_table(document: Document, rows: list[list[str]]) -> None:
    width = max(len(r) for r in rows)
    table = document.add_table(rows=len(rows), cols=width)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for r_idx, row in enumerate(rows):
        for c_idx in range(width):
            cell = table.cell(r_idx, c_idx)
            cell.text = ""
            paragraph = cell.paragraphs[0]
            paragraph.paragraph_format.space_before = Pt(1)
            paragraph.paragraph_format.space_after = Pt(1)
            value = row[c_idx] if c_idx < len(row) else ""
            add_runs(paragraph, value)
            for run in paragraph.runs:
                run.font.size = Pt(9)
                if r_idx == 0:
                    run.bold = True
            if r_idx == 0:
                shade(cell, "DCE6F1")
    document.add_paragraph()


def add_code_block(document: Document, lines: list[str]) -> None:
    paragraph = document.add_paragraph()
    paragraph.paragraph_format.left_indent = Pt(12)
    paragraph.paragraph_format.space_after = Pt(8)
    run = paragraph.add_run("\n".join(lines))
    run.font.name = MONO_FONT
    run.font.size = Pt(8.5)
    shading = OxmlElement("w:shd")
    shading.set(qn("w:val"), "clear")
    shading.set(qn("w:fill"), "F4F4F4")
    paragraph._p.get_or_add_pPr().append(shading)


def convert(md_path: Path, docx_path: Path) -> None:
    document = Document()
    set_korean_fonts(document)

    lines = md_path.read_text(encoding="utf-8").splitlines()
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        if stripped.startswith("```"):
            block: list[str] = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                block.append(lines[i])
                i += 1
            i += 1
            add_code_block(document, block)
            continue

        if stripped in ("---", "***", "___"):
            document.add_paragraph()
            i += 1
            continue

        heading = re.match(r"^(#{1,6})\s+(.*)$", stripped)
        if heading:
            level = len(heading.group(1))
            text = heading.group(2).strip()
            paragraph = document.add_heading("", level=min(level, 4))
            add_runs(paragraph, text)
            for run in paragraph.runs:
                run.font.color.rgb = RGBColor(0x1F, 0x3B, 0x63)
            i += 1
            continue

        if stripped.startswith("|") and i + 1 < len(lines) and is_table_divider(lines[i + 1]):
            header = split_row(stripped)
            i += 2
            rows = [header]
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append(split_row(lines[i]))
                i += 1
            add_table(document, rows)
            continue

        if stripped.startswith(">"):
            quote: list[str] = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                quote.append(lines[i].strip().lstrip(">").strip())
                i += 1
            paragraph = document.add_paragraph()
            paragraph.paragraph_format.left_indent = Pt(18)
            paragraph.paragraph_format.space_after = Pt(8)
            add_runs(paragraph, " ".join(quote))
            for run in paragraph.runs:
                run.italic = True
                run.font.color.rgb = RGBColor(0x44, 0x44, 0x44)
            continue

        ordered = re.match(r"^(\d+)\.\s+(.*)$", stripped)
        if ordered:
            paragraph = document.add_paragraph(style="List Number")
            add_runs(paragraph, ordered.group(2))
            i += 1
            continue

        bullet = re.match(r"^[-*]\s+(.*)$", stripped)
        if bullet:
            paragraph = document.add_paragraph(style="List Bullet")
            add_runs(paragraph, bullet.group(1))
            i += 1
            continue

        paragraph = document.add_paragraph()
        paragraph.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        add_runs(paragraph, stripped)
        i += 1

    document.save(docx_path)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("markdown", type=Path)
    parser.add_argument("-o", "--output", type=Path)
    args = parser.parse_args()

    output = args.output or args.markdown.with_suffix(".docx")
    convert(args.markdown, output)
    print(f"wrote {output}")


if __name__ == "__main__":
    main()
