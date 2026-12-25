"""Generate the file://-compatible snapshot from the JSON sources."""
import json
from pathlib import Path

root = Path(__file__).parent
files = sorted((root / "data").glob("*.json"))
data = {f.stem: json.loads(f.read_text()) for f in files}
(root / "catalog.js").write_text("const catalog = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")

# A single portable file can be copied to another device without a server.
page = (root / "index.html").read_text()
page = page.replace('<link rel="stylesheet" href="style.css">',
                    '<style>' + (root / 'style.css').read_text() + '</style>')
page = page.replace('<body>', '<body><script type="application/json" id="packed">""</script>')
for script in ("catalog", "model", "map", "app"):
    code = (root / (script + ".js")).read_text().replace("</script", r"<\/script")
    page = page.replace(f'<script src="{script}.js"></script>', '<script>' + code + '</script>')
(root / "Atlante.html").write_text(page)
