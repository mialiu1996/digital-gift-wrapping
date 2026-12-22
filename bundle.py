"""Build the portable, offline edition from the static site. Python 3.9+, no dependencies."""
from pathlib import Path
import base64, json, re, sys
root = Path(__file__).resolve().parent / 'dist'
def uri(data, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(data).decode('ascii')
page = (root / 'index.html').read_text()
page = re.sub(r'<link rel="preload"[^>]+>', '', page)
assets = {name: uri((root / name).read_bytes(), mime) for name, mime in
          [('forest.jpg', 'image/jpeg'), ('pines.jpg', 'image/jpeg'), ('vendor/caveat.woff2', 'font/woff2')]}
for name, data in assets.items():
    page = page.replace(name, data)
modules = {}
for path in root.rglob('*.js'):
    name = path.relative_to(root).as_posix()
    name = 'three' if name == 'vendor/three.js' else name
    js = path.read_text().replace("from './", "from '").replace("'forest.jpg'", "'" + assets['forest.jpg'] + "'")
    modules[name] = uri(js.encode(), 'text/javascript')
page = re.sub(r'<script type="importmap">.*?</script>', '<script type="importmap">' +
              json.dumps({'imports': modules}) + '</script>', page, flags=re.S)
page = page.replace('<script type="module" src="main.js"></script>', '<script type="module">import "main.js"</script>')
for path in (root / 'vendor').glob('*LICENSE.txt'):
    page += '\n<!-- ' + path.read_text().replace('--','–') + ' -->'
Path(sys.argv[1] if len(sys.argv)>1 else 'Winter-Gift.html').write_text(page)
