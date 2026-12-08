# Cache busting: every local .css and .js a page links gets ?v=<hash of that file>, so a browser never pairs a new
# page with an old (or not yet deployed) stylesheet or script. Run on the built site: python3 scripts/stamp.py _site
import hashlib, pathlib, re, sys

root = pathlib.Path(sys.argv[1])
ref = re.compile(r'(href|src)="(?!https?:|//|data:)([^"?#]+\.(?:css|js))"')
for page in root.rglob('*.html'):
    text = page.read_text()
    def stamp(m):
        f = (page.parent / m.group(2)).resolve()
        if not f.is_file():
            return m.group(0)
        v = hashlib.sha256(f.read_bytes()).hexdigest()[:10]
        return f'{m.group(1)}="{m.group(2)}?v={v}"'
    new = ref.sub(stamp, text)
    if new != text:
        page.write_text(new)
        print('stamped', page.relative_to(root))
