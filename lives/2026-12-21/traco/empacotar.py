from pathlib import Path
base=Path(__file__).resolve().parent
s=(base/'index.html').read_text()
for file in ('modelo.js','rede.js','app.js'):
    s=s.replace(f'<script src="{file}"></script>', '<script>\n'+(base/file).read_text()+'\n</script>')
(base.parent/'Traco.html').write_text(s)
