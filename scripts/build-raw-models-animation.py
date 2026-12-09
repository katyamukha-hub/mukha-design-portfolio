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
    splines = easing if isinstance(easing, list) else [easing] * (len(times) - 1)
    assert len(values) == len(times) and len(splines) == len(times) - 1
    attrs = {
        "dur": "6s", "repeatCount": "indefinite", "begin": "0s",
        "values": ";".join(values),
        "keyTimes": ";".join(f"{time / 6:.8f}" for time in times),
        "calcMode": "spline", "keySplines": ";".join(splines),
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
    # One continuous velocity curve; round the corners gently ahead of contraction.
    curve = "0.3 0 0.4 1" if attribute == "rx" else "0.42 0 0.58 1"
    animate(morph, [str(initial), str(initial), str(final), str(final)],
            [0, 0.85, 2.45, 6], attribute=attribute,
            easing=["0 0 1 1", curve, "0 0 1 1"])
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
    # A tightening entrance wave rather than uniformly spaced arrivals.
    start = 0.02 + 0.34 * (index / (len(tops) - 1)) ** 0.72
    end = start + 0.46
    full_y = index * 430 / len(tops)
    full_height = 430 / len(tops) * 0.6
    full_x_scale = 430 / float(rect.get('height'))
    full_y_scale = full_height / float(rect.get('width'))
    collapsed_position = f"0 {full_y + full_height / 2}"
    outer = ET.Element(tag("g"), {"data-stripe": str(index), "transform": f"translate({collapsed_position})"})
    scale = ET.SubElement(outer, tag("g"), {"transform": f"scale({full_x_scale} 0)"})
    anchor = ET.SubElement(scale, tag("g"), {"transform": f"translate({-x} {-top})"})
    stripes.remove(group)
    anchor.append(group)
    stripes.append(outer)
    full_scale = f"{full_x_scale} {full_y_scale}"
    exit_start = 5.57 + index * 0.007
    times = [0, start, end, 0.85, 2.45, exit_start, 5.97, 6]
    final_x = cx + (x - cx) * 1.1
    final_y = cy + (top - cy) * 1.1
    final_position = f"{final_x} {final_y}"
    exit_position = f"{final_x} {final_y + float(rect.get('width')) * 1.1 / 2}"
    easings = ["0 0 1 1", "0.16 1 0.3 1", "0 0 1 1", "0.42 0 0.58 1", "0 0 1 1", "0.65 0 0.9 0.4", "0 0 1 1"]
    animate(outer, [collapsed_position, collapsed_position, f"0 {full_y}", f"0 {full_y}", final_position, final_position, exit_position, exit_position], times, "translate", easing=easings)
    animate(scale, [f"{full_x_scale} 0", f"{full_x_scale} 0", full_scale, full_scale, "1.1 1.1", "1.1 1.1", "1.1 0", "1.1 0"], times, "scale", easing=easings)

plaque = layer("Group 4")
plaque.set("transform", "translate(-430 0)")
animate(plaque, ["-430 0", "-430 0", "4 0", "0 0", "0 0", "430 0", "430 0"],
        [0, 2.48, 2.97, 3.13, 5.45, 5.79, 6], "translate",
        easing=["0 0 1 1", "0.12 0.9 0.2 1", "0.2 0 0.2 1", "0 0 1 1", "0.65 0 0.9 0.4", "0 0 1 1"])
text = layer("raw MODELS")
text.set("opacity", "0")
animate(text, ["0", "0", "1", "1"], [0, 2.84, 3.12, 6], easing="0.16 1 0.3 1")
for index, name in enumerate(["Rectangle 4", "Rectangle 3", "Rectangle 2"]):
    mark = layer(name)
    mark.set("opacity", "0")
    start = [3.13, 3.23, 3.33][index]
    animate(mark, ["0", "0", "1", "1"], [0, start, start + 0.1, 6], easing="0.16 1 0.3 1")

svg.insert(0, ET.Element(tag("title")))
svg[0].text = "Raw Models — original Figma logo, six-second loop"
ET.ElementTree(svg).write(ASSETS / "raw-models-animated.svg", encoding="unicode", xml_declaration=False)
template = (ROOT / "scripts/raw-models-preview.template.html").read_text()
(ROOT / "raw-models-preview.html").write_text(template.replace("<!--RAW_MODELS_SVG-->", ET.tostring(svg, encoding="unicode")))
print("Built raw-models-animated.svg from original Figma vectors")
