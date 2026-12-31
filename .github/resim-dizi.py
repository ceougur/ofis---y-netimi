# Deneme: test/e2e/artifacts altındaki ekran görüntülerini üçerli dizer, JPEG olarak günlüğe base64 yazar.
import base64, glob, io, os
from PIL import Image, ImageDraw
F = sorted(glob.glob('test/e2e/artifacts/**/*.png', recursive=True))
print('görüntü', len(F))
for s in range(0, len(F), 9):
    grup = F[s:s + 9]; W = 640; kutular = []
    for f in grup:
        im = Image.open(f).convert('RGB'); h = min(900, int(im.height * W / im.width)); im = im.resize((W, int(im.height * W / im.width))).crop((0, 0, W, h)); kutular.append((os.path.basename(f), im))
    satirlar = [kutular[i:i + 3] for i in range(0, len(kutular), 3)]
    H = sum(max(im.height for _, im in r) + 18 for r in satirlar); tuval = Image.new('RGB', (W * 3, H), 'white'); cz = ImageDraw.Draw(tuval); y = 0
    for r in satirlar:
        for i, (ad, im) in enumerate(r):
            cz.text((i * W + 4, y + 3), ad, fill='black'); tuval.paste(im, (i * W, y + 18))
        y += max(im.height for _, im in r) + 18
    b = io.BytesIO(); tuval.save(b, 'JPEG', quality=55); v = base64.b64encode(b.getvalue()).decode()
    print(f'RESIM-BASLA {s // 9 + 1} {len(v)}')
    for i in range(0, len(v), 4000): print('R:' + v[i:i + 4000])
    print('RESIM-BITTI')
