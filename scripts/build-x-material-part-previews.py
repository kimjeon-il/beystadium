from __future__ import annotations

import argparse
import hashlib
import json
import urllib.request
from pathlib import Path
from tempfile import NamedTemporaryFile

import numpy as np
from PIL import Image, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "data" / "source" / "x-part-preview-color-derivations.json"
TARGET_CACHE = ROOT / ".cache" / "x-material-part-targets"
CANVAS = 448


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        while block := stream.read(1024 * 1024):
            digest.update(block)
    return digest.hexdigest()


def load_rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.uint8)


def alpha_bbox(alpha: np.ndarray) -> tuple[int, int, int, int]:
    yy, xx = np.where(alpha > 4)
    if not len(xx):
        raise ValueError("empty alpha foreground")
    return int(xx.min()), int(yy.min()), int(xx.max()) + 1, int(yy.max()) + 1


def foreground(rgba: np.ndarray) -> np.ndarray:
    return rgba[..., 3] > 4


def srgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    value = rgb.astype(np.float64) / 255.0
    value = np.where(value <= 0.04045, value / 12.92, ((value + 0.055) / 1.055) ** 2.4)
    matrix = np.array(
        [
            [0.4124564, 0.3575761, 0.1804375],
            [0.2126729, 0.7151522, 0.0721750],
            [0.0193339, 0.1191920, 0.9503041],
        ]
    )
    xyz = value @ matrix.T
    xyz /= np.array([0.95047, 1.0, 1.08883])
    epsilon = 216 / 24389
    kappa = 24389 / 27
    fxyz = np.where(xyz > epsilon, np.cbrt(xyz), (kappa * xyz + 16) / 116)
    return np.stack(
        [
            116 * fxyz[..., 1] - 16,
            500 * (fxyz[..., 0] - fxyz[..., 1]),
            200 * (fxyz[..., 1] - fxyz[..., 2]),
        ],
        axis=-1,
    )


def lab_to_srgb(lab: np.ndarray) -> np.ndarray:
    fy = (lab[..., 0] + 16) / 116
    fx = fy + lab[..., 1] / 500
    fz = fy - lab[..., 2] / 200
    epsilon = 216 / 24389
    kappa = 24389 / 27
    stacked = np.stack([fx, fy, fz], axis=-1)
    xyz = np.where(stacked**3 > epsilon, stacked**3, (116 * stacked - 16) / kappa)
    xyz *= np.array([0.95047, 1.0, 1.08883])
    inverse = np.array(
        [
            [3.2404542, -1.5371385, -0.4985314],
            [-0.9692660, 1.8760108, 0.0415560],
            [0.0556434, -0.2040259, 1.0572252],
        ]
    )
    linear = xyz @ inverse.T
    srgb = np.where(
        linear <= 0.0031308,
        12.92 * linear,
        1.055 * np.maximum(linear, 0) ** (1 / 2.4) - 0.055,
    )
    return np.clip(np.round(srgb * 255), 0, 255).astype(np.uint8)


def reference_rotation(source_alpha: Image.Image, reference_alpha: Image.Image) -> int:
    sample_size = (100, 100)
    source = np.asarray(source_alpha.resize(sample_size, Image.Resampling.BILINEAR), dtype=np.float32)
    reference_alpha = reference_alpha.copy()
    reference_alpha.thumbnail((160, 160), Image.Resampling.BILINEAR)
    best_score, best_angle = -1.0, 0
    for angle in range(0, 360, 15):
        rotated = reference_alpha.rotate(angle, Image.Resampling.BICUBIC, expand=True)
        bounds = rotated.point(lambda value: 255 if value >= 42 else 0).getbbox()
        sample = np.asarray(rotated.crop(bounds).resize(sample_size, Image.Resampling.BILINEAR), dtype=np.float32)
        overlap = np.minimum(source, sample).sum() / np.maximum(source, sample).sum()
        score = overlap - 0.008 * min(angle, 360 - angle) / 180
        if score > best_score:
            best_score, best_angle = score, angle
    return best_angle


def align_reference(source: np.ndarray, target: np.ndarray, category: str) -> np.ndarray:
    # Pose adjustments are applied exclusively to the color reference.
    left, top, right, bottom = alpha_bbox(source[..., 3])
    reference = Image.fromarray(target, "RGBA").crop(alpha_bbox(target[..., 3]))
    if category != "Ratchet":
        source_alpha = Image.fromarray(source[top:bottom, left:right, 3])
        angle = reference_rotation(source_alpha, reference.getchannel("A"))
        reference = reference.rotate(angle, Image.Resampling.BICUBIC, expand=True)
        reference = reference.crop(alpha_bbox(np.asarray(reference)[..., 3]))
    reference = reference.resize((right - left, bottom - top), Image.Resampling.LANCZOS)
    aligned = Image.new("RGBA", (CANVAS, CANVAS))
    aligned.paste(reference, (left, top))
    return np.asarray(aligned)


def palette(samples: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    lightness = samples[:, 0]
    levels = np.quantile(lightness, [0.10, 0.32, 0.50, 0.68, 0.90])
    middle = np.median(samples[(lightness >= levels[1]) & (lightness <= levels[3])], axis=0)
    middle[0] = levels[2]
    dark = np.median(samples[lightness <= levels[1]], axis=0)
    bright = np.median(samples[lightness >= levels[3]], axis=0)
    return levels, middle, dark, bright


def material_samples(reference_lab, reference_visible, selection, radial, category, label, accent_color):
    eroded = Image.fromarray(selection.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(7))
    interior = np.asarray(eroded) > 0
    sample = (interior if interior.sum() >= 80 else selection) & reference_visible
    if category == "LockChip":
        focused = sample & (radial > 0.34) if label == 1 else reference_visible & (radial < 0.41)
        if label in (1, 5) and focused.sum() > 200:
            sample = focused
    elif category == "Ratchet":
        # Ratchet inserts and outer rings remain distinct across camera angles.
        focused = sample & (radial < 0.30 if label == 1 else radial > 0.34)
        if focused.sum() > 160:
            sample = focused
    if sample.sum() < 80:
        sample = selection & reference_visible
    if sample.sum() < 80:
        sample = reference_visible
    colors = reference_lab[sample]
    if label in (3, 5):
        accent = (np.linalg.norm(colors[:, 1:], axis=1) > 13) & (colors[:, 0] < 95)
        min_fraction = 0.065 if category == "LockChip" else 0.15
        if accent.sum() >= 64 and accent.mean() >= min_fraction:
            colors = colors[accent]
    if label == 5 and accent_color == "magenta":
        # The pink paint occupies a small, differently positioned face in these references.
        candidates = reference_lab[reference_visible]
        vivid = (candidates[:, 1] > 28) & (np.linalg.norm(candidates[:, 1:], axis=1) > 32)
        if vivid.sum() >= 64:
            colors = candidates[vivid]
    return colors


def transfer_material(values, reference, category, label, shadow_floor=0, tone_strength=1):
    source_levels, source_mid, _, _ = palette(values)
    target_levels, target_mid, target_dark, target_bright = palette(reference)
    lightness = values[:, 0]
    shadow_range = max(source_mid[0] - source_levels[0], 3)
    highlight_range = max(source_levels[4] - source_mid[0], 3)
    target_shadow = np.clip(target_mid[0] - target_levels[0], 0.62 * shadow_range, 1.28 * shadow_range)
    target_highlight = np.clip(target_levels[4] - target_mid[0], 0.70 * highlight_range, 1.35 * highlight_range)
    source_curve = [0, max(0, source_mid[0] - shadow_range), source_mid[0], min(100, source_mid[0] + highlight_range), 100]
    shadow_floor = min(shadow_floor, target_mid[0])
    target_curve = [shadow_floor, max(shadow_floor, target_mid[0] - target_shadow), target_mid[0], min(100, target_mid[0] + target_highlight), 100]

    output = np.empty_like(values)
    output[:, 0] = np.interp(lightness, source_curve, target_curve)
    shadows = np.clip((source_mid[0] - lightness) / (shadow_range * 1.6), 0, 1)[:, None]
    highlights = np.clip((lightness - source_mid[0]) / (highlight_range * 1.6), 0, 1)[:, None]
    chroma = target_mid[1:] + shadows * (target_dark[1:] - target_mid[1:]) + highlights * (target_bright[1:] - target_mid[1:])
    residual = values[:, 1:] - source_mid[1:]
    source_chroma = np.linalg.norm(source_mid[1:])
    target_chroma = np.linalg.norm(target_mid[1:])
    if source_chroma > 8 and target_chroma > 8:
        angle = np.arctan2(target_mid[2], target_mid[1]) - np.arctan2(source_mid[2], source_mid[1])
        cos, sin = np.cos(angle), np.sin(angle)
        residual = residual @ np.array([[cos, sin], [-sin, cos]])
    detail = {1: 0.37, 2: 0.40, 3: 0.32, 4: 0.48, 5: 0.53}[label]
    detail *= 0.15 + 0.85 * min(target_chroma / 12, 1)
    output[:, 1:] = chroma + detail * residual

    if tone_strength != 1:
        # Tone down reflections inherited from a glossier source material.
        output = target_mid + tone_strength * (output - target_mid)

    if category == "LockChip" and label == 5:
        # Preserve the neutral ink and the original printed edges.
        saturation = np.linalg.norm(values[:, 1:], axis=1)
        colored_ink = np.clip((saturation - 7) / 18, 0, 1)[:, None]
        output = values + 0.96 * colored_ink * (output - values)
    if category == "MainBlade" and label == 4:
        specular = np.clip((lightness - 65) / 30, 0, 1)
        output[:, 0] += 0.42 * specular * (lightness - output[:, 0])
        output[:, 1:] *= 1 - 0.52 * specular[:, None]
    return lab_to_srgb(output)


def reviewed_palette(color: str) -> np.ndarray:
    rgb = np.array([[int(color[offset : offset + 2], 16) for offset in (1, 3, 5)]], dtype=np.uint8)
    middle = srgb_to_lab(rgb)[0]
    samples = np.repeat(middle[None, :], 9, axis=0)
    samples[:, 0] = np.clip(middle[0] + np.array([-25, -18, -11, -5, 0, 6, 12, 20, 28]), 0, 99)
    samples[:, 1:] *= np.array([0.89, 0.95, 1, 1, 1, 1, 0.93, 0.81, 0.64])[:, None]
    return samples


def derive_material_variant(
    source: np.ndarray,
    target: np.ndarray,
    labels: np.ndarray,
    category: str,
    accent_color: str = "",
    reviewed_colors: dict[str, str] | None = None,
    reviewed_shadows: dict[str, int] | None = None,
    reviewed_tone_strengths: dict[str, float] | None = None,
) -> tuple[np.ndarray, np.ndarray]:
    aligned = align_reference(source, target, category)
    source_lab = srgb_to_lab(source[..., :3])
    target_lab = srgb_to_lab(aligned[..., :3])
    result = source.copy()
    changed = np.zeros(labels.shape, dtype=bool)
    target_visible = aligned[..., 3] >= 150
    left, top, right, bottom = alpha_bbox(source[..., 3])
    y, x = np.ogrid[:CANVAS, :CANVAS]
    radial = np.hypot(
        (x - (left + right) / 2) / (right - left),
        (y - (top + bottom) / 2) / (bottom - top),
    )
    for label in range(1, 6):
        selection = (labels == label) & (source[..., 3] > 12)
        if not np.any(selection):
            continue
        color = (reviewed_colors or {}).get(str(label))
        samples = reviewed_palette(color) if color else material_samples(
            target_lab, target_visible, selection, radial, category, label, accent_color
        )
        shadow_floor = (reviewed_shadows or {}).get(str(label), 0)
        tone_strength = (reviewed_tone_strengths or {}).get(str(label), 1)
        result[..., :3][selection] = transfer_material(source_lab[selection], samples, category, label, shadow_floor, tone_strength)
        changed |= selection
    if not np.any(changed):
        raise ValueError("empty material mask")
    if not np.array_equal(source[..., :3][~changed], result[..., :3][~changed]):
        raise ValueError("pixels outside material mask changed")
    return result, changed


def fetch_target(record: dict) -> Path:
    target = TARGET_CACHE / f"{record['targetSha256']}.png"
    if target.exists() and sha256(target) == record["targetSha256"]:
        return target
    request = urllib.request.Request(record["targetUrl"], headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        data = response.read()
    if hashlib.sha256(data).hexdigest() != record["targetSha256"]:
        raise ValueError(f"{record['targetAssetId']}: target asset hash changed")
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=target.parent, delete=False) as stream:
        stream.write(data)
    Path(stream.name).replace(target)
    return target


def save_webp(array: np.ndarray, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(array, "RGBA").save(
        path,
        "WEBP",
        lossless=True,
        quality=100,
        method=6,
        exact=True,
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--check",
        action="store_true",
        help="Rebuild into memory and compare with the committed output.",
    )
    arguments = parser.parse_args()
    report = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for index, record in enumerate(report["derivations"], start=1):
        output = ROOT / record["outputImage"]
        if record["sourceKind"] == "official-direct":
            if sha256(output) != record["outputSha256"]:
                raise ValueError(f"{record['outputImage']}: direct image hash changed")
            continue
        source_path = ROOT / record["shapeImage"]
        mask_path = ROOT / record["materialMask"]
        if sha256(source_path) != record["shapeImageSha256"]:
            raise ValueError(f"{record['shapeImage']}: shape source hash changed")
        if sha256(mask_path) != record["materialMaskSha256"]:
            raise ValueError(f"{record['materialMask']}: material mask hash changed")
        source = load_rgba(source_path)
        target = load_rgba(fetch_target(record))
        labels = np.asarray(
            Image.open(mask_path).convert("L"),
            dtype=np.uint8,
        )
        if [target.shape[1], target.shape[0]] != record["targetSize"]:
            raise ValueError(f"{record['targetAssetId']}: reference size changed")
        result, _ = derive_material_variant(
            source, target, labels, record["targetCategory"], record.get("accentColor", ""),
            record.get("reviewedColors"), record.get("reviewedShadows"), record.get("reviewedToneStrengths"),
        )
        if not np.array_equal(source[..., 3], result[..., 3]):
            raise ValueError(f"{record['beyId']} {record['partId']}: alpha changed")
        if arguments.check:
            committed = load_rgba(output)
            if not np.array_equal(committed, result):
                raise ValueError(f"{record['outputImage']}: pixels differ from the manifest build")
        else:
            save_webp(result, output)
            if not np.array_equal(load_rgba(output), result):
                raise ValueError(f"{record['outputImage']}: lossless WebP round-trip failed")
        if sha256(output) != record["outputSha256"]:
            raise ValueError(f"{record['outputImage']}: output hash differs from the manifest")
        print(f"[{index}/{len(report['derivations'])}] {record['beyId']} :: {record['partId']}")


if __name__ == "__main__":
    main()
