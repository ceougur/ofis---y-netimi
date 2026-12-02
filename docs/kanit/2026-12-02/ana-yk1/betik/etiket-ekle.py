# 2.5.2 ana oturum — 2.5.1 BM-KS-1: sürücünün yapım aşaması etiket listesine (test/bagimsiz/cari/kos.mjs YAPIM_PAKETLER) dört ayrım etiketi.
# Adlar etiketle.py'nin (docs/kanit/2026-11-28/kseml-arac/etiketle.py) beklediği adlarla AYNEN. Yalnız test aracı; program değişmez.
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
a = 'const YAPIM_PAKETLER = ["Ç5-A", "Ç5-B tur 2", "Ç5-C", "eşleme", "Ç7b", "S255 izleyen tur 4", "AYRIŞTIRILMADI"];'
b = 'const YAPIM_PAKETLER = ["Ç5-A", "Ç5-B tur 2", "Ç5-C", "eşleme", "Ç7b", "S255 izleyen tur 4", "Değersiz sınırı tur 2", "Kilit paketi", "Cari kâhini 34", "Mahsup Et sınırı (soru)", "AYRIŞTIRILMADI"];'
assert s.count(a) == 1, ('etiket satırı', s.count(a))
s = s.replace(a, b)
c = '// bakım 24: "Ç7b"'
assert s.count(c) == 1, ('yorum', s.count(c))
s = s.replace(c, '// 2.5.2 birleşimi (2.5.1 BM-KS-1): "Değersiz sınırı tur 2", "Kilit paketi", "Cari kâhini 34", "Mahsup Et sınırı (soru)" — sürücü eşlemesinin ayrım etiketleri (docs/kanit/2026-11-28/kseml-arac/etiketle.py); bakım 24: "Ç7b"')
open(p, 'w', encoding='utf-8').write(s)
print('etiketler eklendi')
