"""Pack browser source as an HTML file, then zip it with the required notices."""
import json
import re
from argparse import ArgumentParser
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ARG = ArgumentParser()
ARG.add_argument("repo", type=Path)
ARG.add_argument("output", type=Path)
ARG.add_argument("--archive", default="VNBot-Mo-Trang-Dam-Vong-Offline.zip")
args = ARG.parse_args()
repo, out = args.repo.resolve(), args.output.resolve()
archive = out / args.archive
if archive.parent != out or archive.suffix != ".zip":
    ARG.error("--archive must be a ZIP filename")
game = repo / "game"
html = (game / "index.html").read_text()
link_re = re.compile(r'<link\b(?=[^>]*\brel=["\']stylesheet["\'])[^>]*\bhref=["\'](?:\./)?([^"\'<>]+)["\'][^>]*>', re.I)
tag_re = re.compile(r'<script\b(?=[^>]*\btype=["\']module["\'])[^>]*\bsrc=["\'](?:\./)?([^"\'<>]+)["\'][^>]*>\s*</script>', re.I)
deps_re = re.compile(r'(\bfrom\s*|\bimport\s*)([\x22\x27])\./([\w.-]+\.mjs)\2')
tag = tag_re.search(html)
if not tag:
    raise SystemExit("Expected a module entry in the game HTML")
modules, active = {}, set()

def visit(name):
    if name in modules:
        return
    if name in active:
        raise ValueError(f"Circular import: {name}")
    if not re.fullmatch(r'[\w.-]+\.mjs', name):
        raise ValueError(f"Unsupported module path: {name}")
    active.add(name)
    source = (game / name).read_text()
    for match in deps_re.finditer(source):
        visit(match.group(3))
    modules[name] = source
    active.remove(name)

entry = tag.group(1)
visit(entry)
data = json.dumps(modules, ensure_ascii=False).replace("</", "<\\/")
script = r"""<script type="module">
const urls=Object.create(null);
for(const [id,source] of Object.entries(__MODULES__)){
  const patched=source.replace(/(\bfrom\s*|\bimport\s*)(["'])\.\/([\w.-]+\.mjs)\2/g,(_all,lead,_q,dep)=>lead+JSON.stringify(urls[dep]));
  urls[id]=URL.createObjectURL(new Blob([patched],{type:"application/javascript"}));
}
import(urls[__ENTRY__]).catch(error=>{
  console.error(error);
  const card=document.createElement("aside");
  card.style.cssText="position:fixed;z-index:99999;inset:1rem auto auto 1rem;background:#220b13;color:white;padding:1rem";
  card.textContent="Không mở được game. Thử mở bằng Chrome hoặc Edge mới nhất.";
  document.body.append(card);
});
</script>""".replace("__MODULES__",data).replace("__ENTRY__",json.dumps(entry))
html = link_re.sub(lambda m: "<style>\n" + (game / m.group(1)).read_text() + "\n</style>", html)
html = tag_re.sub(lambda _: script, html, count=1)
out.mkdir(exist_ok=True, parents=True)
page=out/"Mo-Trang.html"
page.write_text(html)
readme = "Giải nén rồi mở Mo-Trang.html bằng Chrome hoặc Edge. Không cần mạng hay đăng nhập.\nXem phím điều khiển trên màn hình mở đầu.\n"
with ZipFile(archive, "w", ZIP_DEFLATED, compresslevel=9) as z:
    z.write(page,page.name)
    z.writestr("MO-GAME.txt",readme)
    for p in ("LICENSE","NOTICE","NOTICE-VNBOT","LICENSE-APACHE","game/THREE-LICENSE.txt","game/LUCIDE-LICENSE.txt"):
        if (repo / p).is_file():
            z.write(repo/p,Path(p).name)
print(page)
print(archive)
