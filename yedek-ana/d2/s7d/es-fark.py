#!/usr/bin/env python3
# 7. adım devirsiz eşdeğerlik — olc-s7d.mjs'in yazdığı ilk yanıt gövdelerini taban ↔ yeni karşılaştırır (ana oturum, 10.12.2026; ders 6: her fark okunur).
# Kullanım: python3 -I es-fark.py <taban gövde klasörü> <yeni gövde klasörü>
# Çıktı: her yol için AYNI / FARK (fark yolu başına ilk 12 ayrışan alan: yol → taban | yeni; yalnız yenide / yalnız tabanda olan anahtarlar ayrı).
import json, os, sys

A, B = sys.argv[1], sys.argv[2]
adlar = sorted(set(os.listdir(A)) | set(os.listdir(B)))


def yuru(x, y, yol, out, sinir=12):
    if len(out) >= sinir:
        return
    if isinstance(x, dict) and isinstance(y, dict):
        for k in sorted(set(x) | set(y)):
            if k not in y:
                out.append(f'{yol}.{k}: YALNIZ TABANDA = {json.dumps(x[k], ensure_ascii=False)[:160]}')
            elif k not in x:
                out.append(f'{yol}.{k}: YALNIZ YENİDE = {json.dumps(y[k], ensure_ascii=False)[:160]}')
            else:
                yuru(x[k], y[k], f'{yol}.{k}', out, sinir)
            if len(out) >= sinir:
                return
    elif isinstance(x, list) and isinstance(y, list):
        if len(x) != len(y):
            out.append(f'{yol}: dizi uzunluğu {len(x)} | {len(y)}')
        for i in range(min(len(x), len(y))):
            yuru(x[i], y[i], f'{yol}[{i}]', out, sinir)
            if len(out) >= sinir:
                return
    elif x != y:
        out.append(f'{yol}: {json.dumps(x, ensure_ascii=False)[:160]} | {json.dumps(y, ensure_ascii=False)[:160]}')


ayni = fark = 0
for ad in adlar:
    pa, pb = os.path.join(A, ad), os.path.join(B, ad)
    if not os.path.exists(pa) or not os.path.exists(pb):
        print(f'{ad}: YALNIZ {"YENİDE" if os.path.exists(pb) else "TABANDA"}')
        fark += 1
        continue
    ta, tb = open(pa, encoding='utf-8').read(), open(pb, encoding='utf-8').read()
    if ta == tb:
        print(f'{ad}: AYNI ({len(ta)} bayt)')
        ayni += 1
        continue
    fark += 1
    out = []
    yuru(json.loads(ta), json.loads(tb), '$', out)
    print(f'{ad}: FARK ({len(ta)} | {len(tb)} bayt)')
    for s in out:
        print('    ' + s)
print(f'TOPLAM: {ayni} AYNI, {fark} FARK ({len(adlar)} yol)')
