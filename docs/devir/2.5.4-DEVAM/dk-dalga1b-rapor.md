GERİLEME / KARARA AYKIRI bulgu VAR (TASLAK — sürüyor)

# Dar kontrol: 2.5.4 dalga 1b (5d1f90d79; önceki ab68930ec; yayındaki 2.5.3)

## B1 (ORTA) — Kartın üst satırındaki tesisat / poliçe / öğrenci numarası telefon sanılıyor
Kaydın kimliği '00' ile başlayan numaraysa kartın üst satırında da yazar ('KAYIT · 0012345678'); WhatsApp oraya açılır.
| Tablo | Hücreler | 2.5.3 | ab68930ec | 5d1f90d79 |
|---|---|---|---|---|
| Aboneler (TESİSAT NO, AD SOYAD, TELEFON) | 0012345678 · 0500 111 22 33 | 905001112233 | 12345678 | 12345678 |
| Aboneler, yalnız sabit hat | 0012345680 · 0212 555 11 22 | açılmaz | 12345680 | 12345680 |
| Poliçeler (POLİÇE NO…) | 0045123456 · 0500 111 22 33 | 905001112233 | 45123456 | 45123456 |
| Öğrenciler (ÖĞRENCİ NO…) | 0020261234 · 0500 111 22 33 | 905001112233 | 20261234 | 20261234 |

## B2 (ORTA) — Önünde sıra no, kat, tarih, saat olan 0049… numarada başka bir Türk numarası açılıyor (yeni gerileme)
'1. 0049 1512 3456789', 'Kat 3 0049 …' (TELEFON), '28.09.2026 0049 … arandı' (AÇIKLAMA): ab68930ec 4915123456789, 5d1f90d79 905123456789 (2.5.3 ile aynı yanlış).

Betikler: /root/destek-ortam/dk-dalga1b/betik/{hucre,a-kart,b-baslik}.mjs; çıktılar bir üst klasörde.
