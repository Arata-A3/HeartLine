"""人物の絵（2x2 のシート）を 4 人に切り分け、背景のマゼンタを透明にして WebP で書き出す。

使い方: python tools/cut_portraits.py art/characters.jpg
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ORDER = [('mina', 0, 0), ('seil', 1, 0), ('lydia', 0, 1), ('kai', 1, 1)]
FLIP = {}            # 向きをそろえるために左右を裏返す人物: {'kai': True}
OUT_SIZE = 400
PAD_TOP = 0.06       # 頭の上に足す余白（高さに対する割合）
INSET = 4            # マスの境目の線を避けて削る幅
KEY_LO, KEY_HI = 70, 150   # マゼンタらしさ min(R,B)-G がこの間で、不透明から透明へ


def key_out(img):
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g
    alpha = 1 - np.clip((m - KEY_LO) / (KEY_HI - KEY_LO), 0, 1)
    # ふちに混ざったマゼンタを取り除く（背景と混ざる前の色に戻す）
    bg = np.array([255, 0, 255], np.float32)
    al = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.clip((a - (1 - alpha)[..., None] * bg) / al, 0, 255)
    # まだ残る赤紫の色かぶりを、緑に合わせて抑える
    spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] - 30, 0, None)
    edge = (alpha < 0.98)
    rgb[..., 0] -= spill * edge
    rgb[..., 2] -= spill * edge
    out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def main(src):
    sheet = Image.open(src)
    w, h = sheet.size
    cw, ch = w // 2, h // 2
    out_dir = ROOT / 'img'
    out_dir.mkdir(exist_ok=True)
    for name, cx, cy in ORDER:
        cell = sheet.crop((cx * cw, cy * ch, (cx + 1) * cw, (cy + 1) * ch))
        cell = key_out(cell)
        cell = cell.crop((INSET, INSET, cw - INSET, ch - INSET)).resize((cw, ch), Image.LANCZOS)
        if FLIP.get(name):
            cell = cell.transpose(Image.FLIP_LEFT_RIGHT)
        pad = int(ch * PAD_TOP)
        canvas = Image.new('RGBA', (cw, ch + pad), (0, 0, 0, 0))
        canvas.paste(cell, (0, pad))
        size = (OUT_SIZE, round(OUT_SIZE * canvas.height / canvas.width))
        canvas.resize(size, Image.LANCZOS).save(out_dir / f'{name}.webp', quality=88, method=6)
        print('wrote', out_dir / f'{name}.webp', size)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'art' / 'characters.jpg')
