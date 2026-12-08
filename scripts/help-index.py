# The support chat's knowledge: the app repository's public docs cut into small pieces, written to help-index.json
# on the site (https://taskdesk.dev/help-index.json). The help Worker (help/) fetches it and searches it per question.
# Run on the built site: python3 scripts/help-index.py <app checkout> <out file>
import json, pathlib, re, sys

app = pathlib.Path(sys.argv[1])
out = pathlib.Path(sys.argv[2])
REPO = 'https://github.com/taskdeskdev/taskdesk/blob/master/'
# Notes for the people who build Taskdesk, not for the people who use it.
SKIP = {'RELEASING.md', 'onboarding-research.md', 'server-parity.md', 'session-reattach.md', 'ui.md'}
MAX = 1800  # characters per piece

files = [app / 'README.md', app / 'SETUP.md'] + sorted(p for p in (app / 'docs').glob('*.md') if p.name not in SKIP)


def slug(h):
    return re.sub(r'[^a-z0-9 -]', '', h.lower()).strip().replace(' ', '-')


chunks = []
for f in files:
    if not f.is_file():
        continue
    rel = f.relative_to(app).as_posix()
    title, path, buf, anchor = rel, [], [], ''
    in_code = False

    def flush():
        text = re.sub(r'</?(picture|source|img|br|p|div|a)\b[^>]*>', '', '\n'.join(buf))
        text = re.sub(r'\n{3,}', '\n\n', text).strip()
        buf.clear()
        if len(text) < 40:
            return
        # Long sections go in several pieces, cut at paragraph ends.
        parts, cur = [], ''
        for para in re.split(r'\n\s*\n', text):
            if cur and len(cur) + len(para) > MAX:
                parts.append(cur)
                cur = ''
            cur = (cur + '\n\n' + para).strip()
        if cur:
            parts.append(cur)
        for p in parts:
            chunks.append({'doc': title, 'head': ' › '.join(path), 'url': REPO + rel + (('#' + anchor) if anchor else ''), 'text': p[:MAX * 2]})

    for line in f.read_text().splitlines():
        if line.startswith('```'):
            in_code = not in_code
        m = None if in_code else re.match(r'^(#{1,4})\s+(.*)', line)
        if m:
            flush()
            level, head = len(m.group(1)), m.group(2).strip()
            if level == 1:
                title, path = head, []
            else:
                path = path[: level - 2] + [head]
            anchor = slug(head) if level > 1 else ''
            continue
        buf.append(line)
    flush()

out.write_text(json.dumps({'v': 1, 'chunks': chunks}, ensure_ascii=False, separators=(',', ':')))
print(f'help-index: {len(chunks)} pieces from {len(files)} files, {out.stat().st_size // 1024} KB')
