"""Fail if the distributable no longer matches the offline game or its notices."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import importlib.util
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("build_game", ROOT / "desktop/build.py")
package = importlib.util.module_from_spec(spec)
spec.loader.exec_module(package)
out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist"
v1 = 'VNBot-Mo-Trang-Reforged-Offline.zip'
v2 = 'VNBot-Mo-Trang-Rung-Chuong-Offline.zip'
v3 = 'VNBot-Mo-Trang-That-Vuc-Offline.zip'
assert package.offline_name('{"campaign.mjs":""}') == v1
assert package.offline_name('{"campaign.mjs":"", "forest-campaign.mjs":""}') == v2
assert package.offline_name('{"campaign.mjs":"", "forest-campaign.mjs":"", "late-campaign.mjs":""}') == v3
checks = [line.split() for line in (out / "SHA256SUMS.txt").read_text(encoding="ascii").splitlines()]
assert len(checks) == 3
offline = checks[2][1]
assert offline in {v1, v2, v3}
assert [file for _, file in checks] == [package.EXE, package.WINDOWS, offline]
with ZipFile(out / package.WINDOWS) as win, ZipFile(out / offline) as web:
    assert win.testzip() is None and web.testzip() is None
    assert set(win.namelist()) == {package.EXE, "CHOI-GAME.txt", "SHA256SUMS.txt",
        "WEBVIEW2-LICENSE.txt", "WEBVIEW2-NOTICE.txt", *(Path(p).name for p in package.GAME_LICENSES)}
    exe = win.read(package.EXE)
    assert exe == (out / package.EXE).read_bytes()
    html = web.read("Mo-Trang.html")
    resources = {"game": html, "smoke.js": (ROOT / "desktop/smoke.js").read_bytes()}
    for name in package.GAME_LICENSES:
        assert (ROOT / name).read_bytes() == win.read(Path(name).name) == web.read(Path(name).name)
    assert win.read("SHA256SUMS.txt").decode("ascii").split() == [sha256(exe).hexdigest(), package.EXE]
    text = html.decode("utf-8")
    assert package.offline_name(text) == offline, "Chapter mismatch in HTML ZIP"
    if offline in {v2, v3}:
        assert '"chuong-world.mjs":' in text and '"chuong-scene.mjs":' in text
    if offline == v3:
        assert all(f'"{m}.mjs":' in text for m in ['late-world', 'late-scene', 'late-ledger', 'late-rpg'])
        calibration = subprocess.check_output(["node", str(ROOT / "desktop/checkpoint.mjs")])
        resources["city checkpoint"] = calibration
    package.verify_pe(exe, resources)
    for expected in ['id="world"', 'id="start"', 'id="inventoryToggle"', 'id="saveFile"',
                     'Mộ Trăng', '"campaign.mjs":', '"three.mjs":', 'URL.createObjectURL']:
        assert expected in text, "Missing game content: " + expected
    assert '<script type="module" src=' not in text and '<link rel="stylesheet"' not in text
    for checksum, file in checks:
        assert checksum == sha256((out / file).read_bytes()).hexdigest(), file
    print("OK: Windows ZIP, EXE, embedded HTML, game modules, notices, SHA-256")
