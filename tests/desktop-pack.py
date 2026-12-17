"""Fail if the distributable no longer matches the offline game or its notices."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import importlib.util
import sys

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("build_game", ROOT / "desktop/build.py")
package = importlib.util.module_from_spec(spec)
spec.loader.exec_module(package)
out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist"
v1 = 'VNBot-Mo-Trang-Reforged-Offline.zip'
v2 = 'VNBot-Mo-Trang-Rung-Chuong-Offline.zip'
assert package.offline_name('{"campaign.mjs":""}') == v1
assert package.offline_name('{"campaign.mjs":"", "forest-campaign.mjs":""}') == v2
checks = [line.split() for line in (out / "SHA256SUMS.txt").read_text(encoding="ascii").splitlines()]
assert len(checks) == 3
offline = checks[2][1]
assert offline in {v1, v2}
assert [file for _, file in checks] == [package.EXE, package.WINDOWS, offline]
with ZipFile(out / package.WINDOWS) as win, ZipFile(out / offline) as web:
    assert win.testzip() is None and web.testzip() is None
    assert set(win.namelist()) == {package.EXE, "CHOI-GAME.txt", "SHA256SUMS.txt",
        "WEBVIEW2-LICENSE.txt", "WEBVIEW2-NOTICE.txt", *(Path(p).name for p in package.GAME_LICENSES)}
    exe = win.read(package.EXE)
    assert exe == (out / package.EXE).read_bytes()
    html = web.read("Mo-Trang.html")
    package.verify_pe(exe, {"game": html, "smoke.js": (ROOT / "desktop/smoke.js").read_bytes()})
    for name in package.GAME_LICENSES:
        assert (ROOT / name).read_bytes() == win.read(Path(name).name) == web.read(Path(name).name)
    assert win.read("SHA256SUMS.txt").decode("ascii").split() == [sha256(exe).hexdigest(), package.EXE]
    text = html.decode("utf-8")
    assert package.offline_name(text) == offline, "Chapter mismatch in HTML ZIP"
    if offline == v2:
        assert '"chuong-world.mjs":' in text and '"chuong-scene.mjs":' in text
    for expected in ['id="world"', 'id="start"', 'id="inventoryToggle"', 'id="saveFile"',
                     'Mộ Trăng', '"campaign.mjs":', '"three.mjs":', 'URL.createObjectURL']:
        assert expected in text, "Missing game content: " + expected
    assert '<script type="module" src=' not in text and '<link rel="stylesheet"' not in text
    for checksum, file in checks:
        assert checksum == sha256((out / file).read_bytes()).hexdigest(), file
    print("OK: Windows ZIP, EXE, embedded HTML, game modules, notices, SHA-256")
