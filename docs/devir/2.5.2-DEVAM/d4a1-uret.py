#!/usr/bin/env python3
# 2.5.2 D4a TUR 1 görev metni (DEVİR YERİ'nin ilk işi). 2.5.1'de HAZIRLANIP başlatılmayan üretici (2.5.1-DEVAM/d4a1-uret.py) AYNEN kullanılır;
# yalnız sürüm / taban / ortak bölüm / çıktı yolu değişir. Kararlar yine 2.5.1 iş listesinden AYNEN çekilir. Ana oturum, 02.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a1-uret.py
ANA = '/home/user/ofis---y-netimi'
eski = open(ANA + '/docs/devir/2.5.1-DEVAM/d4a1-uret.py', encoding='utf-8').read()
DEGIS = [
    ("src = open('/home/user/ofis---y-netimi/docs/devir/2.5.1-DEVAM/istem-uret.py').read().split('# ---------------------------------------------------------------- P-D')[0]",
     "src = open('/home/user/ofis---y-netimi/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read()"),
    ("TABAN = 't251-d4a-taban'", "TABAN = 't252-d4a-taban'"),
    ("Sen DestekOfis projesinde 2.5.1'in D4a TUR 1 kod ajanısın", "Sen DestekOfis projesinde 2.5.2'nin D4a TUR 1 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: \"devir işine hep bir ajan çalışacak şekilde yapalım\")"),
    ('taban_ne="çalışma dalı + D3 + KDV Özeti küçük tur 1–3 + Değersiz sınırı birleşimi; ana oturum ajanı başlatırken koyar"',
     'taban_ne="çalışma dalı = 2.5.1 master 2525b2f9 + yalnız belge commit\'leri (D3 tur 1–6, KDV Özeti, Değersiz sınırı, müşteri istekleri içinde) + o ana kadar birleşen 2.5.2 işleri; ana oturum ajanı başlatırken koyar"'),
    ("`docs/devir/2.5.1-DEVAM/d4a1-tasarim.md`", "`docs/devir/2.5.2-DEVAM/d4a1-tasarim.md`"),
    ("open('/home/user/ofis---y-netimi/docs/devir/2.5.1-DEVAM/d4a1-istem.txt', 'w', encoding='utf-8')",
     "open('/home/user/ofis---y-netimi/docs/devir/2.5.2-DEVAM/d4a1-istem.txt', 'w', encoding='utf-8')"),
]
for a, b in DEGIS:
    assert eski.count(a) == 1, 'bulunamadı / tekil değil: ' + a[:80]
    eski = eski.replace(a, b)
exec(compile(eski, 'd4a1-uret-2.5.2', 'exec'))
