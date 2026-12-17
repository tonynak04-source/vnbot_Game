"""Package the current source on Windows (csc) or cross-compile it with Mono (mcs)."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
VERSION = "1.0.3650.58"
SHA256 = "911a472128c82ac8baa0c486c23342cc9dd6e7dc50d754e676726642ca065c60"
NUGET = ("https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/"
         + VERSION + "/microsoft.web.webview2." + VERSION + ".nupkg")
SDK = {
    "lib/net462/Microsoft.Web.WebView2.Core.dll": "Microsoft.Web.WebView2.Core.dll",
    "lib/net462/Microsoft.Web.WebView2.WinForms.dll": "Microsoft.Web.WebView2.WinForms.dll",
    "runtimes/win-x64/native/WebView2Loader.dll": "WebView2Loader.dll",
    "LICENSE.txt": "WEBVIEW2-LICENSE.txt",
    "NOTICE.txt": "WEBVIEW2-NOTICE.txt",
}
GAME_LICENSES = ("LICENSE", "NOTICE", "NOTICE-VNBOT", "LICENSE-APACHE",
                 "game/THREE-LICENSE.txt", "game/LUCIDE-LICENSE.txt")
EXE = "VNBot-Mo-Trang.exe"
WINDOWS = "VNBot-Mo-Trang-Windows-x64.zip"
# Ordered release manifest: only modules reachable from the actual game entry
# get bundled. An unused source file or old ZIP must not switch the chapter.
LATE_OFFLINE = "VNBot-Mo-Trang-That-Vuc-Offline.zip"
RELEASES = (("late-campaign.mjs", "That-Vuc"), ("forest-campaign.mjs", "Rung-Chuong"),
            ("campaign.mjs", "Reforged"))


def offline_name(html):
    for module, slug in RELEASES:
        if f'"{module}":' in html:
            return f"VNBot-Mo-Trang-{slug}-Offline.zip"
    raise ValueError("Unknown campaign: no release module embedded")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def icon():
    """Original four-sided moon glint from the game's inline favicon, in a Windows ICO."""
    images = []
    for n in (16, 32, 48, 64):
        rgba = bytearray()
        mask = bytearray()
        stride = (n + 31) // 32 * 4
        for y in range(n):
            row = bytearray(stride)
            for x in range(n):
                r = g = b = a = 0
                for sy in range(4):
                    for sx in range(4):
                        u = abs((x + (sx + .5) / 4) / n * 2 - 1)
                        v = abs((y + (sy + .5) / 4) / n * 2 - 1)
                        if max(u - .55, 0) ** 2 + max(v - .55, 0) ** 2 > .45 ** 2:
                            continue
                        gold = u ** .52 + v ** .52 <= .94
                        r += 243 if gold else 19
                        g += 209 if gold else 33
                        b += 149 if gold else 37
                        a += 1
                if not a:
                    row[x // 8] |= 128 >> (x % 8)
                rgba.extend((b // (a or 1), g // (a or 1), r // (a or 1), 255 * a // 16))
            mask.extend(row)
        data = struct.pack("<IiiHHIIiiII", 40, n, 2*n, 1, 32, 0, len(rgba), 0, 0, 0, 0)
        images.append((n, data + rgba + mask))
    result = bytearray(struct.pack("<HHH", 0, 1, len(images)))
    offset = 6 + 16 * len(images)
    for size, image in images:
        result.extend(struct.pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(image), offset))
        offset += len(image)
    return bytes(result) + b"".join(image for _, image in images)


def sdk_files(cache, temp):
    if cache is None:
        with urlopen(NUGET, timeout=90) as response:
            raw = response.read(32 * 1024 * 1024)
    else:
        raw = cache.read_bytes()
    if digest(raw) != SHA256:
        raise ValueError("Microsoft.Web.WebView2 SDK failed SHA-256 verification")
    package = temp / "sdk.zip"
    package.write_bytes(raw)
    with ZipFile(package) as archive:
        for path, target in SDK.items():
            (temp / target).write_bytes(archive.read(path))


def verify_pe(data, payloads):
    if data[:2] != b"MZ":
        raise ValueError("Missing Windows executable")
    pe = struct.unpack_from("<I", data, 60)[0]
    if data[pe:pe+6] != b"PE\0\0\x64\x86":
        raise ValueError("Expected x64 PE")
    if struct.unpack_from("<H", data, pe + 24)[0] != 0x20B or struct.unpack_from("<H", data, pe + 24 + 68)[0] != 2:
        raise ValueError("Expected a PE32+ GUI application")
    if len(data) >= 8 * 1024 * 1024:
        raise ValueError("Portable game exceeded the 8 MiB executable budget")
    for name, content in payloads.items():
        if not content or content not in data:
            raise ValueError("Missing or changed embedded asset: " + name)


def build(out, compiler, cache):
    out = out.resolve()
    out.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(prefix="mo-trang-") as work:
        temp = Path(work)
        # Python on Windows otherwise uses the user's ANSI code page for Vietnamese.
        subprocess.run([sys.executable, "-X", "utf8", str(ROOT / "scripts/pack_offline.py"),
                        str(ROOT), str(temp), "--archive", "offline.zip"], check=True)
        offline = offline_name((temp / "Mo-Trang.html").read_text(encoding="utf-8"))
        (temp / "offline.zip").rename(temp / offline)
        sdk_files(cache, temp)
        (temp / "game.ico").write_bytes(icon())
        shutil.copyfile(HERE / "smoke.js", temp / "smoke.js")
        resources = ["Mo-Trang.html", "smoke.js"] + [f for f in SDK.values() if f.endswith(".dll")]
        if offline == LATE_OFFLINE:
            checkpoint = subprocess.check_output(["node", str(HERE / "checkpoint.mjs")])
            (temp / "smoke-late.json").write_bytes(checkpoint)
            resources.append("smoke-late.json")
        references = ["System.dll", "System.Core.dll", "System.Drawing.dll", "System.Windows.Forms.dll"]
        references += [f for f in resources if f.startswith("Microsoft.")]
        cmd = [compiler, "-noconfig", "-nologo", "-target:winexe", "-platform:x64", "-optimize+",
               "-codepage:65001", "-win32icon:game.ico", "-out:" + EXE]
        cmd += ["-r:" + name for name in references]
        cmd += ["-resource:" + name + "," + name for name in resources]
        cmd += [str(HERE / "Launcher.cs")]
        subprocess.run(cmd, cwd=temp, check=True)
        exe = (temp / EXE).read_bytes()
        verify_pe(exe, {name: (temp / name).read_bytes() for name in resources})
        package = temp / "windows-x64"
        package.mkdir()
        (package / EXE).write_bytes(exe)
        for path in GAME_LICENSES:
            shutil.copyfile(ROOT / path, package / Path(path).name)
        for path in SDK.values():
            if path.endswith(".txt"):
                shutil.copyfile(temp / path, package / path)
        (package / "CHOI-GAME.txt").write_text(
            "MỘ TRĂNG · KỶ NGUYÊN TÀN NGUYỆT\n\n"
            "Windows 10/11 x64 • Giải nén rồi mở VNBot-Mo-Trang.exe. Không cần quyền quản trị.\n"
            "Tệp thử nghiệm chưa ký số. Đối chiếu SHA256SUMS.txt với nguồn tải.\n"
            "Cần .NET Framework 4.8 và Microsoft Edge WebView2 Evergreen Runtime.\n"
            "Nếu thiếu, dùng bản HTML hoặc tải Runtime từ Microsoft:\n"
            "https://developer.microsoft.com/microsoft-edge/webview2/\n"
            "Nếu card đồ họa gặp lỗi, chạy VNBot-Mo-Trang.exe --cpu\n"
            "Đổi máy hay chuyển từ bản HTML: Xuất bản lưu, rồi Nhập bản lưu ở màn hình chính.\n"
            "Mã nguồn: https://github.com/tonynak04-source/vnbot_Game/tree/"
            + os.environ.get("GITHUB_SHA", "feature/tan-nguyet") + "\n", encoding="utf-8-sig")
        (package / "SHA256SUMS.txt").write_text(digest(exe) + "  " + EXE + "\n", encoding="ascii")
        with ZipFile(temp / WINDOWS, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
            for file in sorted(package.iterdir()):
                archive.write(file, file.name)
        for file in (WINDOWS, offline):
            with ZipFile(temp / file) as archive:
                assert archive.testzip() is None
            shutil.copyfile(temp / file, out / file)
        shutil.copyfile(package / EXE, out / EXE)
        (out / "SHA256SUMS.txt").write_text("".join(
            digest((out / f).read_bytes()) + "  " + f + "\n" for f in [EXE, WINDOWS, offline]), encoding="ascii")
        print("Verified x64 GUI EXE:", len(exe), "bytes; HTML SHA256:", digest((temp / "Mo-Trang.html").read_bytes()))
        print((out / "SHA256SUMS.txt").read_text(encoding="ascii"))
        return offline


if __name__ == "__main__":
    default = str(Path(os.environ.get("SystemRoot", r"C:\Windows")) / "Microsoft.NET/Framework64/v4.0.30319/csc.exe")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist")
    parser.add_argument("--compiler", default=default if os.name == "nt" else "mcs")
    parser.add_argument("--sdk-package", type=Path, help="Local Microsoft.Web.WebView2 nupkg (same SHA-256 required)")
    args = parser.parse_args()
    filename = build(args.output, args.compiler, args.sdk_package)
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
            print("offline=" + filename, file=output)
