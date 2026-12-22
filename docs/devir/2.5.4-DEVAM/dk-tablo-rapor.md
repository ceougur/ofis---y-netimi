GERİLEME / KARARA AYKIRI bulgu VAR (taslak — koşular sürüyor)

# 2.5.4 `tablo` dar kontrol raporu (program t254-dalga1 = 112c03d62; eski kod ana-yk/son3)

## Bulgular

### B1 — YÜKSEK — sabit hattın sonundaki "00 12" ülke kodu sanılıyor, WhatsApp uydurma numaraya açılıyor
- Karar (K6, AYNEN): "Türk numaralarının bütün yazılışları bugünkü sonuçla birebir."
- Yazı `0212 555 00 12 - 0532 111 22 33` (tek hücre / cari telefonu): eski `905321112233`, yeni **`1205321112233`** (kart ve resim penceresi). Aynısı `444 00 12 - 0532 …`, `0212 555 00 12-0532 …`, `+90 312 544 00 74 - 0505 …`.
- Nedeni: "00"dan önce boşluk var diye önek sayılıyor (`client/assets/hof-workspace.js` `foreignPhone` scan); sekiz haneye varmadan gelen tire / yeni numara da bölmüyor.
- Aynı kök: dörderli yazılmış IBAN. `TR12 0020 5000 0012 3456 7800 01`: eski yok, yeni `20500000123456`; kartta IBAN telefondan önceyse ilk numara odur.
- Ölçü: 64.000 yazı (tohum 25401, model Python'da kural metninden).

