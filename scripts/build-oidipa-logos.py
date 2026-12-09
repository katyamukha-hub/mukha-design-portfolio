"""Prepare portfolio variants from original outlined Figma vector exports."""
from copy import deepcopy
from pathlib import Path
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "assets/images/visuals/oidipa"
SOURCE = DEST / "source"
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)
tag = lambda name: f"{{{NS}}}{name}"
manifest = json.loads((SOURCE / "manifest.json").read_text())
parts = {part["id"]: part for part in manifest["parts"]}


def clean(node, keep_grey=False, definition=False):
    legacy_href = f"{{http://www.w3.org/1999/xlink}}href"
    if legacy_href in node.attrib:
        node.set("href", node.attrib.pop(legacy_href))
    definition = definition or node.tag.rsplit("}", 1)[-1] in ("defs", "mask", "clipPath")
    if not definition:
        for attr in ("fill", "stroke"):
            colour = node.get(attr)
            if not colour or colour in ("none", "transparent") or colour.startswith("url("):
                continue
            if colour.lower() in ("white", "#fff", "#ffffff"):
                # Preserve negative glyphs as cutouts, without a white patch on the card.
                glyph = node.tag.rsplit("}", 1)[-1] == "use" and attr == "fill"
                node.set(attr, "#F1F0EF" if glyph else "none")
            elif keep_grey and colour.upper() == "#D8D8D8":
                continue
            elif attr == "fill" and colour.upper() == "#F8F8F8":
                # This fill knocks out the inner disc in the spiral symbol.
                node.set(attr, "#F1F0EF")
            else:
                node.set(attr, "#000000")
    for child in node:
        clean(child, keep_grey, definition)


for index, ids in enumerate(manifest["variants"], 1):
    elements = []
    originals = []
    for node_id in ids:
        part = parts[node_id]
        original = ET.parse(SOURCE / part["file"]).getroot()
        artwork = deepcopy(original)
        clean(artwork, keep_grey=index == 7)
        box = part["bounds"]
        elements.append((artwork, box["x"], box["y"], float(artwork.get("width")), float(artwork.get("height"))))
        originals.append((original, box["x"], box["y"], float(original.get("width")), float(original.get("height"))))
    left = min(item[1] for item in elements)
    top = min(item[2] for item in elements)
    width = max(item[1] + item[3] for item in elements) - left
    height = max(item[2] + item[4] for item in elements) - top
    if index == 10:
        # Visible glyph bounds measured after removing the decorative white oval.
        # The original export includes large empty margins around that oval.
        left += 92
        top += 69
        width, height = 398.52, 160.45
    scale = min(300 / width, 270 / height)
    svg = ET.Element(tag("svg"), {"width": "430", "height": "430", "viewBox": "0 0 430 430", "fill": "none"})
    group = ET.SubElement(svg, tag("g"), {"transform": f"translate({(430 - width * scale) / 2} {(430 - height * scale) / 2}) scale({scale})"})
    for artwork, x, y, _, _ in elements:
        position = ET.SubElement(group, tag("g"), {"transform": f"translate({x - left} {y - top})"})
        position.append(artwork)
    ET.ElementTree(svg).write(DEST / f"logo-{index:02}.svg", encoding="unicode")
    reference = ET.Element(tag("svg"), {"width": "430", "height": "430", "viewBox": "0 0 430 430", "fill": "none"})
    reference_group = ET.SubElement(reference, tag("g"), {"transform": group.get("transform")})
    for artwork, x, y, _, _ in originals:
        position = ET.SubElement(reference_group, tag("g"), {"transform": f"translate({x - left} {y - top})"})
        position.append(artwork)
    ET.ElementTree(reference).write(DEST / f"reference-{index:02}.svg", encoding="unicode")
print(f"Prepared {len(manifest['variants'])} OiDipa vector variants.")
cards = "".join(f'<figure><img src="assets/images/visuals/oidipa/logo-{i:02}.svg?v=3" width="430" height="430" alt="OiDipa, вариант {i}"><figcaption>{i:02}</figcaption></figure>' for i in range(1, len(manifest["variants"]) + 1))
(ROOT / "oidipa-preview.html").write_text('''<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OiDipa — варианты логотипа</title>
<style>*{box-sizing:border-box}body{margin:0;padding:32px;background:#f8f8f7;color:#1e1e1e;font:16px/1.5 Arial,sans-serif}h1{font-size:24px;font-weight:400}a{color:inherit}main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}figure{margin:0}img{display:block;width:100%;height:auto;background:#f1f0ef;border-radius:20px}figcaption{text-align:center;color:#858481;margin:8px 0 0}@media(max-width:700px){body{padding:16px}main{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}}</style></head>
<body><h1>OiDipa</h1><p><a href="index.html#visuals">Посмотреть смену логотипов в портфолио</a></p><main>''' + cards + '</main></body></html>')
comparisons = "".join(f'<figure><div><img src="assets/images/visuals/oidipa/reference-{i:02}.svg?v=3" alt="Исходник {i}"><img src="assets/images/visuals/oidipa/logo-{i:02}.svg?v=3" alt="На сайте {i}"></div><figcaption>{i:02} · исходник / на сайте</figcaption></figure>' for i in range(1, len(manifest["variants"]) + 1))
(ROOT / "oidipa-comparison.html").write_text('''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OiDipa — сравнение с исходниками</title><style>*{box-sizing:border-box}body{margin:0;padding:24px;background:#f8f8f7;font:14px/1.4 Arial,sans-serif;color:#414141}h1{font-size:20px;font-weight:400}main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}figure{margin:0}figure>div{display:flex}img{display:block;width:50%;height:auto;background:#f1f0ef;border-radius:12px}figcaption{text-align:center;margin-top:8px}@media(max-width:700px){main{grid-template-columns:1fr}}</style></head><body><h1>OiDipa · исходник слева, версия на сайте справа</h1><main>''' + comparisons + '</main></body></html>')
