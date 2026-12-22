#!/usr/bin/env python3
"""
Media Pipeline for മഷിത്തണ്ട് (Mashithandu) — GMHHS Punkunnam 1991 SSLC Batch.
Reads /home/dhana/Pictures (read-only), deduplicates via SHA-256, applies
EXIF auto-orientation & stripping via ImageMagick 7 (`magick`), generates
web-optimized WebP tiers + OG JPEG, and writes js/media-manifest.js.
"""

import argparse
import hashlib
import json
import multiprocessing
import os
import re
import struct
import subprocess
import sys
from pathlib import Path

PICTURES_DIR = Path("/home/dhana/Pictures")
PROJECT_DIR = Path("/home/dhana/Projects/mashithandu")
MEDIA_DIR = PROJECT_DIR / "assets" / "media"
THUMB_DIR = MEDIA_DIR / "thumb"
FULL_DIR = MEDIA_DIR / "full"
OG_PATH = MEDIA_DIR / "og" / "mashithandu-og.jpg"
MANIFEST_PATH = PROJECT_DIR / "js" / "media-manifest.js"

VENUE_ML = "ജി.എം.എച്ച്.എസ്.എസ് പൂങ്കുന്നം"
MAX_TOTAL_BYTES = 250 * 1024 * 1024  # 250 MB
MAX_FILE_BYTES = 1 * 1024 * 1024     # 1 MB


def parse_jpeg_exif_times(path: Path) -> dict:
    """Extract DateTimeOriginal / DateTimeDigitized / DateTime from JPEG EXIF."""
    try:
        with open(path, "rb") as f:
            data = f.read(65536)
    except OSError:
        return {}
    if not data.startswith(b"\xff\xd8"):
        return {}
    pos = 2
    n = len(data)
    sizes = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8}
    while pos + 4 <= n:
        if data[pos] != 0xFF:
            break
        marker = data[pos + 1]
        if marker == 0xDA:
            break
        if marker in (0xD8, 0xD9):
            pos += 2
            continue
        seg_len = struct.unpack(">H", data[pos + 2 : pos + 4])[0]
        seg = data[pos + 4 : pos + 2 + seg_len]
        if marker == 0xE1 and seg.startswith(b"Exif\x00\x00"):
            tiff = seg[6:]
            if len(tiff) < 8:
                return {}
            endian = "<" if tiff[:2] == b"II" else ">"
            ifd0_off = struct.unpack(endian + "I", tiff[4:8])[0]

            def read_ifd(off: int) -> dict:
                if off + 2 > len(tiff):
                    return {}
                cnt_entries = struct.unpack(endian + "H", tiff[off : off + 2])[0]
                out = {}
                for i in range(cnt_entries):
                    e = off + 2 + i * 12
                    if e + 12 > len(tiff):
                        break
                    tag, typ, cnt = struct.unpack(endian + "HHI", tiff[e : e + 8])
                    vr = tiff[e + 8 : e + 12]
                    sz = sizes.get(typ, 1) * cnt
                    if sz <= 4:
                        vb = vr[:sz]
                    else:
                        voff = struct.unpack(endian + "I", vr)[0]
                        vb = tiff[voff : voff + sz]
                    out[tag] = vb
                return out

            res = {}
            ifd0 = read_ifd(ifd0_off)
            if 0x0132 in ifd0:
                res["dt"] = ifd0[0x0132].rstrip(b"\x00").decode("ascii", "ignore")
            if 0x8769 in ifd0 and len(ifd0[0x8769]) >= 4:
                exif_off = struct.unpack(endian + "I", ifd0[0x8769][:4])[0]
                exif = read_ifd(exif_off)
                if 0x9003 in exif:
                    res["dto"] = exif[0x9003].rstrip(b"\x00").decode("ascii", "ignore")
                if 0x9004 in exif:
                    res["dtd"] = exif[0x9004].rstrip(b"\x00").decode("ascii", "ignore")
            return res
        pos += 2 + seg_len
    return {}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while True:
            chunk = f.read(1024 * 1024)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def make_slug(filename: str) -> str:
    stem = Path(filename).stem.lower().strip("_")
    slug = re.sub(r"[^a-z0-9]+", "-", stem).strip("-")
    return slug


def classify_photo(reunion: str, slug: str, time_str: str, is_banner: bool) -> str:
    if is_banner:
        return "campus"
    if reunion == "r7":
        if slug in {"mg-0357", "mg-0381", "mg-0383", "mg-0387", "mg-0392"}:
            return "campus"
        if slug in {"mg-0359", "mg-0361", "mg-0362"} or ("12:00:00" <= time_str <= "12:54:00"):
            return "teachers"
        return "candid"
    # reunion == "r8" (2024)
    if ("09:10:00" <= time_str <= "09:59:59") or ("14:15:00" <= time_str <= "14:40:00"):
        return "campus"
    if "10:15:00" <= time_str <= "11:05:00":
        return "teachers"
    return "candid"


def build_titles(reunion: str, slug: str, category: str, is_banner: bool) -> tuple:
    slug_upper = slug.upper()
    if slug == "15x8-chinganilavu-2024":
        return (
            "ചിങ്ങനിലാവ് 2024 — 8-ാം ഓണസംഗമം ഗ്രൂപ്പ് ഫോട്ടോ",
            "Chinganilavu 2024 Official Reunion Group Photo",
            "2024 സെപ്റ്റംബർ 22-ന് പൂങ്കുന്നം സ്കൂൾ മുറ്റത്ത് നടന്ന 8-ാം ഓണസംഗമം 'ചിങ്ങനിലാവ് 2024' ഔദ്യോഗിക ഗ്രൂപ്പ് ചിത്രം.",
        )
    if slug == "15x8-mmade-onam-2023":
        return (
            "മ്മടെ ഓണം 2023 — 7-ാം ഓണസംഗമം ഗ്രൂപ്പ് ഫോട്ടോ",
            "Mmade Onam 2023 Official Reunion & Teachers Photo",
            "2023 സെപ്റ്റംബർ 10-ന് പൂങ്കുന്നം സ്കൂളിൽ പ്രിയ അധ്യാപകരോടൊപ്പം നടന്ന 'മ്മടെ ഓണം 2023' 7-ാം ഓണസംഗമം ഗ്രൂപ്പ് ചിത്രം.",
        )
    if slug == "mg-0357":
        return (
            "സ്കൂൾ കവാടത്തിൽ 'മ്മടെ ഓണം 2023' സ്വാഗത ബാനർ",
            "GMHHS Punkunnam School Gate — Mmade Onam 2023",
            "2023 സെപ്റ്റംബർ 10-ന് പൂങ്കുന്നം സ്കൂൾ പ്രധാന കവാടത്തിൽ ഓണസംഗമത്തിനായി ഒരുങ്ങിയ നിമിഷം.",
        )
    if slug == "mg-0362":
        return (
            "നിലവിളക്കും 1991 ബാച്ച് സ്മൃതിചിത്രവും (2023)",
            "Ceremonial Lamp & 1991 Batch Tribute — Mmade Onam 2023",
            "7-ാം ഓണസംഗമ വേദിയിൽ പ്രിയ ഗുരുനാഥന്മാർക്കായി ഒരുക്കിയ നിലവിളക്കും 1991 പത്താം ക്ലാസ്സ് സ്മൃതിചിത്രവും.",
        )
    if slug == "mg-0431":
        return (
            "ഗുരുവന്ദനം: പ്രിയ അധ്യാപകരോടൊപ്പം ഭദ്രദീപം തെളിയിക്കൽ",
            "Teachers Lamp Lighting Ceremony — Mmade Onam 2023",
            "മ്മടെ ഓണം 2023 വേദിയിൽ വിരമിച്ച പ്രിയ ഗുരുനാഥന്മാർക്കൊപ്പം നിലവിളക്ക് തെളിയിച്ച ധന്യമുഹൂർത്തം.",
        )

    if reunion == "r8":
        if category == "teachers":
            return (
                f"ചിങ്ങനിലാവ് 2024 — വേദിയും ദീപപ്രോജ്വലനവും ({slug_upper})",
                f"Chinganilavu 2024 — Stage & Lamp Lighting ({slug_upper})",
                "ചിങ്ങനിലാവ് 2024 ഓണാഘോഷ വേദിയിലെ ഉദ്ഘാടനവും സ്നേഹപ്രഭാഷണങ്ങളും.",
            )
        if category == "campus":
            return (
                f"ചിങ്ങനിലാവ് 2024 — സ്കൂൾ മുറ്റവും പൂക്കളവും ({slug_upper})",
                f"Chinganilavu 2024 — Campus & Pookkalam ({slug_upper})",
                "ജി.എം.എച്ച്.എസ്.എസ് പൂങ്കുന്നം സ്കൂൾ മുറ്റത്തെ അത്തപ്പൂക്കളവും കൂട്ടായ്മയും.",
            )
        return (
            f"ചിങ്ങനിലാവ് 2024 — ഓണസംഗമ നിമിഷങ്ങൾ ({slug_upper})",
            f"Chinganilavu 2024 — Reunion Candid ({slug_upper})",
            "2024 സെപ്റ്റംബർ 22-ന് പൂങ്കുന്നം സ്കൂളിൽ നടന്ന 8-ാം ഓണസംഗമത്തിലെ സന്തോഷനിമിഷങ്ങൾ.",
        )

    # reunion == "r7"
    if category == "teachers":
        return (
            f"മ്മടെ ഓണം 2023 — ഗുരുവന്ദനവും വേദിയും ({slug_upper})",
            f"Mmade Onam 2023 — Teachers & Stage Tribute ({slug_upper})",
            "മ്മടെ ഓണം 2023 വേദിയിൽ പ്രിയ ഗുരുനാഥന്മാരെ ആദരിച്ച ഓർമ്മനിമിഷം.",
        )
    if category == "campus":
        return (
            f"മ്മടെ ഓണം 2023 — സ്കൂൾ കാമ്പസ് ഓർമ്മകൾ ({slug_upper})",
            f"Mmade Onam 2023 — Campus & Corridor ({slug_upper})",
            "പൂങ്കുന്നം സ്കൂൾ വരാന്തയിലും മുറ്റത്തും കൂട്ടുകാർ ഒന്നിച്ച മനോഹര നിമിഷം.",
        )
    return (
        f"മ്മടെ ഓണം 2023 — സൗഹൃദ നിമിഷങ്ങൾ ({slug_upper})",
        f"Mmade Onam 2023 — Reunion Candid ({slug_upper})",
        "2023 സെപ്റ്റംബർ 10-ന് പൂങ്കുന്നം സ്കൂളിൽ നടന്ന 7-ാം ഓണസംഗമത്തിലെ ഓർമ്മച്ചിത്രം.",
    )


def collect_sources() -> list:
    """Collect and SHA-256 deduplicate the 1,251 unique Mashithandu photos."""
    candidates = []

    # 1. 2024 Banner override
    b24 = PICTURES_DIR / "100EOS5D(1)" / "New folder" / "15x8  1.jpg"
    if b24.is_file():
        candidates.append({
            "src": b24,
            "slug": "15x8-chinganilavu-2024",
            "reunion": "r8",
            "year": 2024,
            "date": "22 September 2024",
            "time": "00:00:00",
            "is_banner": True,
        })

    # 2. 2024 100EOS5D photos (top-level 100EOS5D(1) duplicates explicitly excluded)
    dir24 = PICTURES_DIR / "100EOS5D"
    for fname in sorted(os.listdir(dir24)):
        if not fname.lower().endswith((".jpg", ".jpeg")):
            continue
        p = dir24 / fname
        ex = parse_jpeg_exif_times(p)
        dto = ex.get("dto") or ex.get("dtd") or ex.get("dt") or "2024:09:22 12:00:00"
        t_part = dto.split()[1] if " " in dto else "12:00:00"
        candidates.append({
            "src": p,
            "slug": make_slug(fname),
            "reunion": "r8",
            "year": 2024,
            "date": "22 September 2024",
            "time": t_part,
            "is_banner": False,
        })

    # 3. 2023 Banner override
    b23 = PICTURES_DIR / "2023 MASHITHANDU" / "15X8 23.jpg"
    if b23.is_file():
        candidates.append({
            "src": b23,
            "slug": "15x8-mmade-onam-2023",
            "reunion": "r7",
            "year": 2023,
            "date": "10 September 2023",
            "time": "00:00:00",
            "is_banner": True,
        })

    # 4. 2023 10-09-2023 photos
    dir23 = PICTURES_DIR / "10-09-2023"
    for fname in sorted(os.listdir(dir23)):
        if not fname.lower().endswith((".jpg", ".jpeg")):
            continue
        p = dir23 / fname
        ex = parse_jpeg_exif_times(p)
        dto = ex.get("dto") or ex.get("dtd") or ex.get("dt") or "2023:09:10 12:00:00"
        t_part = dto.split()[1] if " " in dto else "12:00:00"
        candidates.append({
            "src": p,
            "slug": make_slug(fname),
            "reunion": "r7",
            "year": 2023,
            "date": "10 September 2023",
            "time": t_part,
            "is_banner": False,
        })

    # Deduplicate by SHA-256 and ensure unique rel paths
    seen_hashes = set()
    seen_paths = set()
    unique = []
    for item in candidates:
        h = sha256_file(item["src"])
        if h in seen_hashes:
            continue
        rel_path = f"{item['year']}/{item['slug']}.webp"
        if rel_path in seen_paths:
            raise ValueError(f"Duplicate relative path detected: {rel_path}")
        seen_hashes.add(h)
        seen_paths.add(rel_path)
        item["path"] = rel_path
        unique.append(item)

    return unique


def read_webp_info(path: Path):
    """Return (w, h) if path is a complete, non-truncated WebP file, else None."""
    try:
        st = path.stat()
        if st.st_size < 30:
            return None
        with open(path, "rb") as f:
            hdr = f.read(32)
    except OSError:
        return None
    if hdr[:4] != b"RIFF" or hdr[8:12] != b"WEBP":
        return None
    riff_size = struct.unpack("<I", hdr[4:8])[0]
    if riff_size + 8 != st.st_size:
        return None
    chunk = hdr[12:16]
    if chunk == b"VP8 " and len(hdr) >= 30 and hdr[23:26] == b"\x9d\x01\x2a":
        w = struct.unpack("<H", hdr[26:28])[0] & 0x3FFF
        h = struct.unpack("<H", hdr[28:30])[0] & 0x3FFF
        return (w, h) if (w > 0 and h > 0) else None
    if chunk == b"VP8L" and len(hdr) >= 25 and hdr[20] == 0x2F:
        bits = struct.unpack("<I", hdr[21:25])[0]
        w = (bits & 0x3FFF) + 1
        h = ((bits >> 14) & 0x3FFF) + 1
        return (w, h) if (w > 0 and h > 0) else None
    if chunk == b"VP8X" and len(hdr) >= 30:
        w = int.from_bytes(hdr[24:27], "little") + 1
        h = int.from_bytes(hdr[27:30], "little") + 1
        return (w, h) if (w > 0 and h > 0) else None
    return None


def run_vips_thumb(src: str, out_path: Path, size_spec: str, quality: int) -> None:
    env = os.environ.copy()
    env["VIPS_CONCURRENCY"] = "1"
    tmp_out = out_path.with_name(f".tmp_{out_path.name}")
    subprocess.run(
        [
            "vipsthumbnail",
            src,
            "-s", size_spec,
            "-o", f"{tmp_out}[Q={quality},strip]",
        ],
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )
    os.replace(tmp_out, out_path)


def process_one(task: tuple) -> dict:
    item, force = task
    src = str(item["src"])
    rel_path = item["path"]
    thumb_out = THUMB_DIR / rel_path
    full_out = FULL_DIR / rel_path
    thumb_out.parent.mkdir(parents=True, exist_ok=True)
    full_out.parent.mkdir(parents=True, exist_ok=True)

    full_size = "1600x1600>" if item["is_banner"] else "1200x1200>"
    full_quality = 82 if item["is_banner"] else 75

    thumb_dims = None if force else read_webp_info(thumb_out)
    full_dims = None if force else read_webp_info(full_out)

    if thumb_dims is None:
        run_vips_thumb(src, thumb_out, "440x440>", 72)
        thumb_dims = read_webp_info(thumb_out)
        if thumb_dims is None:
            raise RuntimeError(f"Failed to produce valid WebP thumb: {thumb_out}")

    if full_dims is None:
        run_vips_thumb(src, full_out, full_size, full_quality)
        full_dims = read_webp_info(full_out)
        if full_dims is None:
            raise RuntimeError(f"Failed to produce valid WebP full: {full_out}")

    w, h = full_dims
    aspect = "portrait" if h > w else "landscape"
    category = classify_photo(item["reunion"], item["slug"], item["time"], item["is_banner"])
    title_ml, title_en, desc_ml = build_titles(item["reunion"], item["slug"], category, item["is_banner"])

    return {
        "slug": item["slug"],
        "path": rel_path,
        "reunion": item["reunion"],
        "year": item["year"],
        "date": item["date"],
        "time": item["time"],
        "category": category,
        "aspect": aspect,
        "w": w,
        "h": h,
        "title_ml": title_ml,
        "title_en": title_en,
        "venue_ml": VENUE_ML,
        "desc_ml": desc_ml,
        "_is_banner": item["is_banner"],
    }


def build_og_image(force: bool) -> None:
    banner_2024 = PICTURES_DIR / "100EOS5D(1)" / "New folder" / "15x8  1.jpg"
    OG_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not force and OG_PATH.is_file() and OG_PATH.stat().st_size > 0:
        return
    subprocess.run(
        [
            "magick",
            str(banner_2024),
            "-auto-orient",
            "-strip",
            "-resize", "1200x630",
            "-background", "#12281c",
            "-gravity", "center",
            "-extent", "1200x630",
            "-quality", "82",
            str(OG_PATH),
        ],
        check=True,
    )


def verify_media_tree(entries: list) -> None:
    total_bytes = 0
    oversized = []
    missing = []

    for e in entries:
        for base in (THUMB_DIR, FULL_DIR):
            p = base / e["path"]
            if not p.is_file() or p.stat().st_size == 0:
                missing.append(str(p))
            else:
                sz = p.stat().st_size
                total_bytes += sz
                if sz >= MAX_FILE_BYTES:
                    oversized.append((str(p), sz))

    if not OG_PATH.is_file() or OG_PATH.stat().st_size == 0:
        missing.append(str(OG_PATH))
    else:
        og_sz = OG_PATH.stat().st_size
        total_bytes += og_sz
        if og_sz >= MAX_FILE_BYTES:
            oversized.append((str(OG_PATH), og_sz))

    if missing:
        raise RuntimeError(f"Missing or empty media files ({len(missing)}): {missing[:5]}")
    if oversized:
        raise RuntimeError(f"Files >= 1 MB ({len(oversized)}): {oversized[:5]}")
    if total_bytes >= MAX_TOTAL_BYTES:
        raise RuntimeError(f"Total media size {total_bytes} bytes exceeds 250 MB limit")

    print(
        f"Verified {len(entries)} photos + OG image: "
        f"total={total_bytes / (1024 * 1024):.2f} MB (< 250 MB), 0 missing, 0 >= 1 MB."
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Build Mashithandu web-optimized media & manifest.")
    parser.add_argument("--workers", type=int, default=min(4, os.cpu_count() or 4))
    parser.add_argument("--force", action="store_true", help="Re-encode existing files")
    args = parser.parse_args()

    print("Collecting and SHA-256 deduplicating source photos...", flush=True)
    items = collect_sources()
    print(f"Found {len(items)} unique photos.", flush=True)
    if len(items) != 1251:
        raise RuntimeError(f"Expected 1251 unique photos, found {len(items)}")

    print(f"Generating thumb/full WebPs with {args.workers} workers (vipsthumbnail)...", flush=True)
    tasks = [(item, args.force) for item in items]
    with multiprocessing.Pool(processes=args.workers) as pool:
        results = []
        for idx, res in enumerate(pool.imap_unordered(process_one, tasks, chunksize=4), 1):
            results.append(res)
            if idx % 25 == 0 or idx == len(tasks):
                print(f"  Processed {idx}/{len(tasks)}", flush=True)

    print("Generating OG image...", flush=True)
    build_og_image(args.force)

    # Sort deterministically: r8 first (banner first, then chronological), then r7 (banner first, then chronological)
    results.sort(
        key=lambda r: (
            0 if r["reunion"] == "r8" else 1,
            0 if r["_is_banner"] else 1,
            r["time"],
            r["slug"],
        )
    )

    manifest = []
    for idx, r in enumerate(results, 1):
        entry = {
            "id": idx,
            "slug": r["slug"],
            "path": r["path"],
            "reunion": r["reunion"],
            "year": r["year"],
            "date": r["date"],
            "time": r["time"],
            "category": r["category"],
            "aspect": r["aspect"],
            "w": r["w"],
            "h": r["h"],
            "title_ml": r["title_ml"],
            "title_en": r["title_en"],
            "venue_ml": r["venue_ml"],
            "desc_ml": r["desc_ml"],
        }
        manifest.append(entry)

    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    header = (
        "// Auto-generated by scripts/build_media.py — DO NOT EDIT MANUALLY\n"
        f"// Total unique photos: {len(manifest)} (2024 Chinganilavu: {sum(1 for x in manifest if x['reunion']=='r8')}, "
        f"2023 Mmade Onam: {sum(1 for x in manifest if x['reunion']=='r7')})\n"
    )
    js_body = f"window.MEDIA_MANIFEST = {json.dumps(manifest, ensure_ascii=False, separators=(',', ':'))};\n"
    MANIFEST_PATH.write_text(header + js_body, encoding="utf-8")
    print(f"Wrote {MANIFEST_PATH} ({MANIFEST_PATH.stat().st_size / 1024:.1f} KB)")

    verify_media_tree(manifest)
    return 0


if __name__ == "__main__":
    sys.exit(main())
