"""Generate the file://-compatible snapshot from the JSON sources."""
import json
from pathlib import Path

root = Path(__file__).parent
files = sorted((root / "data").glob("*.json"))
data = {f.stem: json.loads(f.read_text()) for f in files}
(root / "catalog.js").write_text("const catalog = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")

# Both entry points embed the same release, including the catalog.
page = (root / "template.html").read_text()
page = page.replace('<link rel="stylesheet" href="style.css">',
                    '<style>' + (root / 'style.css').read_text() + '</style>')
page = page.replace('<body>', '<body><script type="application/json" id="packed">""</script>')
for script in ("catalog", "model", "map", "app"):
    code = (root / (script + ".js")).read_text().replace("</script", r"<\/script")
    page = page.replace(f'<script src="{script}.js"></script>', '<script>' + code + '</script>')
for target in ("index.html", "Atlante.html"):
    (root / target).write_text(page)
