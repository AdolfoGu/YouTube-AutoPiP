#!/usr/bin/env python3
"""Build a reproducible, allowlisted unpacked-extension ZIP and SHA-256 file."""
import hashlib
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent.parent
FILES = (
    "manifest.json", "autopip.js", "background.js", "lab.js", "settings.js",
    "popup.html", "popup.css", "popup.js", "icons/icon-16.png", "icons/icon-32.png",
    "icons/icon-48.png", "icons/icon-128.png", "LICENSE", "PRIVACY.md", "SECURITY.md",
)


def main():
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    if version != "1.0.0":
        raise ValueError("Unexpected release version")
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    archive = dist / f"YouTube-AutoPiP-v{version}.zip"
    with ZipFile(archive, "w", compression=ZIP_DEFLATED, compresslevel=9) as z:
        for name in sorted(FILES):
            source = ROOT / name
            if not source.is_file() or source.is_symlink():
                raise ValueError(f"Invalid package file: {name}")
            data = source.read_bytes()
            if source.suffix != ".png":
                data = data.replace(b"\r\n", b"\n")
            info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, data, compresslevel=9)
    with ZipFile(archive) as z:
        assert z.testzip() is None
        assert sorted(z.namelist()) == sorted(FILES)
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    checksum = dist / (archive.name + ".sha256")
    checksum.write_text(f"{digest}  {archive.name}\n", encoding="ascii", newline="\n")
    print(archive)
    print(checksum)
    print(digest)


if __name__ == "__main__":
    main()
