"""Animate the untouched Figma-exported shapes; no logo geometry is redrawn."""
from pathlib import Path
from copy import deepcopy
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets/images/visuals"
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)
tag = lambda name: f"{{{NS}}}{name}"
svg = ET.parse(ASSETS / "raw-models-original.svg").getroot()


def layer(name):
    return next(node for node in svg.iter() if node.get("id") == name)


def animate(node, values, times, kind=None, easing="0.65 0 0.25 1", attribute="opacity"):
    attrs = {
        "dur": "6s", "repeatCount": "indefinite", "begin": "0s",
        "values": ";".join(values),
        "keyTimes": ";".join(f"{time / 6:.8f}" for time in times),
        "calcMode": "spline", "keySplines": ";".join([easing] * (len(times) - 1)),
    }
    if kind:
        attrs.update(attributeName="transform", type=kind)
    else:
        attrs.update(attributeName=attribute)
    ET.SubElement(node, tag("animateTransform" if kind else "animate"), attrs)


# Only the striped circle grows; the original plaque and outlined text stay intact.
circle = layer("Ellipse 8")
cx, cy, radius = (float(circle.get(key)) for key in ("cx", "cy", "r"))
static = deepcopy(svg)
static_circle_group = next(node for node in static.iter() if node.get("id") == "Mask group")
static_circle_group.set("transform", f"translate({-cx * 0.1} {-cy * 0.1}) scale(1.1)")
ET.ElementTree(static).write(ASSETS / "raw-models-static.svg", encoding="unicode", xml_declaration=False)

# Morph a full-card rounded rectangle into the enlarged original circular mask.
circle_parent = next(node for node in svg.iter() if circle in list(node))
circle_parent.remove(circle)
morph = ET.SubElement(circle_parent, tag("rect"), {
    "id": "circle-morph", "x": "0", "y": "0", "width": "430", "height": "430",
    "rx": "20", "fill": circle.get("fill"),
})
final_radius = radius * 1.1
for attribute, initial, final in [
    ("x", 0, cx - final_radius), ("y", 0, cy - final_radius),
    ("width", 430, final_radius * 2), ("height", 430, final_radius * 2),
    ("rx", 20, final_radius),
]:
    animate(morph, [str(initial), str(initial), str(final), str(final)],
            [0, 1.05, 2.65, 6], attribute=attribute)
mask = layer("mask0_3025_17894")
mask.attrib.update(x="-1000", y="-1000", width="2430", height="2430")
stripes = layer("Group 7")
rows = []
for group in list(stripes):
    rect = group.find(tag("rect"))
    x, bottom = map(float, re.search(r"translate\(([^)]+)\)", rect.get("transform")).group(1).split())
    rows.append((group, x, bottom - float(rect.get("width")), rect))
tops = sorted(set(round(row[2], 3) for row in rows))
for group, x, top, rect in rows:
    index = tops.index(round(top, 3))
    start = 0.04 + index * 0.026
    end = start + 0.43
    full_y = index * 430 / len(tops)
    outer = ET.Element(tag("g"), {"data-stripe": str(index), "transform": f"translate(-430 {full_y})"})
    scale = ET.SubElement(outer, tag("g"))
    anchor = ET.SubElement(scale, tag("g"), {"transform": f"translate({-x} {-top})"})
    stripes.remove(group)
    anchor.append(group)
    stripes.append(outer)
    full_scale = f"{430 / float(rect.get('height'))} {430 / len(tops) * 0.6 / float(rect.get('width'))}"
    scale.set("transform", f"scale({full_scale})")
    times = [0, start, end, 1.05, 2.65, 6]
    final_position = f"{cx + (x - cx) * 1.1} {cy + (top - cy) * 1.1}"
    animate(outer, [f"-430 {full_y}", f"-430 {full_y}", f"0 {full_y}", f"0 {full_y}", final_position, final_position], times, "translate")
    animate(scale, [full_scale, full_scale, full_scale, full_scale, "1.1 1.1", "1.1 1.1"], times, "scale")

plaque = layer("Group 4")
plaque.set("transform", "translate(-430 0)")
animate(plaque, ["-430 0", "-430 0", "0 0", "0 0"], [0, 2.55, 3.05, 6], "translate")
text = layer("raw MODELS")
text.set("opacity", "0")
animate(text, ["0", "0", "1", "1"], [0, 3.02, 3.25, 6])
for index, name in enumerate(["Rectangle 4", "Rectangle 3", "Rectangle 2"]):
    mark = layer(name)
    mark.set("opacity", "0")
    start = 3.28 + index * 0.13
    animate(mark, ["0", "0", "1", "1"], [0, start, start + 0.18, 6])

svg.insert(0, ET.Element(tag("title")))
svg[0].text = "Raw Models — original Figma logo, six-second loop"
ET.ElementTree(svg).write(ASSETS / "raw-models-animated.svg", encoding="unicode", xml_declaration=False)
template = (ROOT / "scripts/raw-models-preview.template.html").read_text()
(ROOT / "raw-models-preview.html").write_text(template.replace("<!--RAW_MODELS_SVG-->", ET.tostring(svg, encoding="unicode")))
print("Built raw-models-animated.svg from original Figma vectors")
