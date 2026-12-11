#!/usr/bin/env python3
# 2.5.2 D4a TUR 12 + D5 TUR 1 + D4a TUR 13 için TEK dar kontrol görev metni: dk-a1213-istem.txt — fark t252-a12d5-oncesi..t252-a13-birlesim (belge dışı).
# BAŞ MİMAR KARARI (iş listesi D, BM-A13-KABUL (6)): hazır dk-a12d5 metni KULLANILMAZ; bu üretici onun bütün kararlarını AYNEN alır (dk-a12d5-uret.py çalıştırılır),
# kapsamı TUR 13'ü içerecek biçimde genişletir ve TUR 13 kararlarını (BM-D4A13-1, BM-A13-KABUL) AYNEN ekler. Düzeltme ajanlarının görev metni / raporu / kanıtı
# ve ana oturumun yeniden koşu kanıtı VERİLMEZ (prensip §3, §9). Ana oturum, 05.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-a1213-uret.py   (ÖNCE: yerel etiketler t252-a13-oncesi, t252-a13-birlesim, t252-a13-sinama)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_k = open(ANA + '/docs/devir/2.5.2-DEVAM/dk-a12d5-uret.py', encoding='utf-8').read()
_son = "if __name__ == '__main__':"
assert _k.count(_son) == 1
exec(_k[:_k.index(_son)])  # DK (dk-a12d5 metni), tek(), IS2, SP, ANA, YASAK, BM_DKA611, BM_SORU13 …

for _e in ('t252-a13-oncesi', 't252-a13-birlesim', 't252-a13-sinama', 't252-d4a13-uc'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

BM_D4A13_1 = tek('BM-D4A13-1 (D4a TUR 13 raporu')
BM_A13_KABUL = tek('BM-A13-KABUL (')
AD2 = 'dk-a1213'
ARALIK2 = 't252-a12d5-oncesi..t252-a13-birlesim'


def degistir(metin, eski, yeni):
    assert metin.count(eski) == 1, ('bulunamadı / birden çok: ' + eski[:80])
    return metin.replace(eski, yeni)


DK2 = DK
DK2 = degistir(DK2, '2.5.2 D4a TUR 12 + D5 TUR 1 BİRLEŞİMİ (YIL SONU DEVRİ — ',
               '2.5.2 D4a TUR 12 + D5 TUR 1 + D4a TUR 13 BİRLEŞİMLERİ (üç tur, TEK dar kontrol — BM-A13-KABUL (6); YIL SONU DEVRİ — ')
DK2 = degistir(DK2, 'Devri Geri Al ekranı; para çekirdeğine dokunur;',
               'Devri Geri Al ekranı; TUR 13: 2.5.0 öncesi kilitli dönemde Excel kartının ödenen kısmının cari taraftaki yeri ve devirli dosyada sıfırlamanın göç 60 / 63 tablolarını silmesi; para çekirdeğine dokunur;')
DK2 = degistir(DK2, '`git reset --hard t252-a12d5-birlesim`', '`git reset --hard t252-a13-birlesim`')
DK2 = degistir(DK2, '`git diff ' + ARALIK + ' -- . \':!docs\'` — İKİ turun birlikte birleşimi (sınama ağacı t252-a12d5-sinama; çalışma dalına çakışmasız):',
               '`git diff ' + ARALIK2 + ' -- . \':!docs\'` — ÜÇ turun ardışık birleşimleri: önce TUR 12 + D5 (`git diff ' + ARALIK + ' -- . \':!docs\'`; sınama ağacı t252-a12d5-sinama), sonra TUR 13 '
               '(`git diff t252-a13-oncesi..t252-a13-birlesim -- . \':!docs\'`; sınama ağacı t252-a13-sinama; TUR 13 ucu t252-d4a13-uc); ikisi de çalışma dalına çakışmasız:')
DK2 = degistir(DK2, 'Devri Geri Al ekranı. ÖNEMLİ:',
               'Devri Geri Al ekranı; (C) D4a TUR 13 (sunucu): O1 — S-DKA611-1 = A (2.5.0\'dan önce kilitlenmiş dönemde açılıp kilitten sonra yüklenen Excel kartında ödenen kısım cari tarafta da eski yerinde; '
               'Cari Mizanı / Cari Ekstre ↔ Hesap Mizanı 120), O2 — devirli dosyada Şirket Verisini Sıfırla iki kipte göç 60 ve 63 tablolarını da siler; X (bekleyen POS satışı, S-D4A11-2 = A) YAPILMADI — TUR 14\'e. SIRA NOTU: BM-D4A13-1\'deki \'ayrı dar kontrol\' sırası BM-A13-KABUL (6) ile değişti — üç tur bu TEK dar kontrolde. ÖNEMLİ:')
DK2 = degistir(DK2, 'ÖNCEKİ DAR KONTROLÜN KARARLARI (AYNEN — kodları bu farkta DEĞİL, D4a TUR 13\'te; bugünkü davranış \'bilinen\' — yalnız \'bu fark onları kötüleştirdi mi\' gözüyle bak):',
               'D4a TUR 13\'E GİDEN KARARLAR (AYNEN — önceki dar kontrolün kararları; kodları BU FARKTA (C); doğru uygulanmış mı, yalnız kararın kapsadığı durumlarda mı değişiyor):')
DK2 = degistir(DK2, '{BM_D5_1}'.format(BM_D5_1=BM_D5_1) + '\n', BM_D5_1 + '\n' + BM_D4A13_1 + '\n')
DK2 = degistir(DK2, BM_KABUL + '\n', BM_KABUL + '\n' + BM_A13_KABUL + '\n')
DK2 = degistir(DK2, "ŞU AN BİLİNEN: 'pos-bekleyen' durdurması yerinde (TUR 13'ün işi)",
               "ŞU AN BİLİNEN: 'pos-bekleyen' durdurması yerinde (X — TUR 13'te YAPILMADI, BM-D4A13-1 (1) gereği TUR 14'ün işi)")
DK2 = degistir(DK2, 'TUR 13 O2\'de zorlanıyor — yalnız yeni bir yol varsa bulgu);',
               'TUR 13 O2 bu farkta — göç 60 / 63 tabloları sıfırlamadan sonra gerçekten boş mu, devirsiz dosyada sıfırlama eskiyle aynı mı; kesinti için yalnız yeni bir yol varsa bulgu);')
_EK = ("(g) S-DKA611-1 = A (TUR 13 O1; DEĞERLENDİR): kararın kapsadığı dosya sınıfını 2.5.1'in (ve 2.4.9'un) GERÇEK koduyla kendin üret — 2.5.0'dan önce kilitlenmiş dönem + kilitten sonra yüklenmiş "
       "Kayıt Tarihli Excel kartı (sınıf a) ile 2.5.0 sonrası kilit (sınıf b) ve kilitsiz dosya; Cari Mizanı, Cari Ekstre, Cari Listesi, cari kartı, Hesap Mizanı 120, Alacak Yaşlandırma, Mutabakat — kilitli dönem içi / "
       "sonu / sonrası tarihlerde; değişiklik YALNIZ sınıf (a)'da mı, sınıf (b) ve kilitsiz dosyada eskiyle birebir mi (iki TZ); (a)'da cari tarafı ile Ana Defter aynı yerde mi; aynı dosyada sonra devir yapılınca "
       "yeni yılın açılışı ve ön denetimin 'Kural Değişikliği Farkı' davranışı (BM-D4A13-1'deki YENİ BULGU — 'Devir Denetimi Tutmadı'; bu farkın değişikliğinden bağımsız diye bildirildi: bağımsız mı, kendin dene). "
       "Ders 59: TUR 13'ün kabul testinin verisi yanlış yolları (dağıtım sırası, kayıt tarihi yerine vade, devir günü) ayırt ediyor mu.\n")
DK2 = degistir(DK2, 'NE ARA: (1) DEVİRSİZ DOSYADA', _EK + 'NE ARA: (1) DEVİRSİZ DOSYADA')
DK2 = degistir(DK2, '(4) SIFIRLAMA ((d));', '(4) SIFIRLAMA ((d)); (4b) S-DKA611-1 ((g)) — sınıf (a) dışındaki dosyalarda hiçbir sayı değişmemeli;')
DK2 = degistir(DK2, 'yeni testler eski kodda (t252-a12d5-oncesi) beklenen nedenle kırmızı mı',
               'yeni testler eski kodda (TUR 12 + D5 için t252-a12d5-oncesi, TUR 13 için t252-a13-oncesi) beklenen nedenle kırmızı mı')
DK2 = degistir(DK2, '(bilinen: TUR 12 M8, D5 M8 — ikisi de karar metninde)', '(bilinen: TUR 12 M8, D5 M8, TUR 13 M4 — üçü de karar metninde)')
DK2 = degistir(DK2, '/dev/shm/{AD}-eski t252-a12d5-oncesi'.format(AD=AD), '/dev/shm/{AD2}-eski t252-a12d5-oncesi'.format(AD2=AD2))
DK2 = degistir(DK2, '; 2.5.1 için aynı düzenle', '; TUR 13 için aynı düzenle `/dev/shm/{AD2}-eski13` etiket t252-a13-oncesi (iki eski kopyayı aynı anda tutma — disk / bellek; biri bitince kaldır); 2.5.1 için aynı düzenle'.format(AD2=AD2))
DK2 = degistir(DK2, '`/dev/shm/{AD}-v251`'.format(AD=AD), '`/dev/shm/{AD2}-v251`'.format(AD2=AD2))
DK2 = degistir(DK2, '`{SP}/{AD}/` (ders 25)'.format(SP=SP, AD=AD), '`{SP}/{AD2}/` (ders 25)'.format(SP=SP, AD2=AD2))
DK2 = degistir(DK2, '(D4a TUR 14 / D4c TUR 2 / D5 TUR 2 / Kilit 4b-2\'den sonraki tur / ayrı küçük tur)',
               '(D4a TUR 14 / D4c TUR 2 / D5 TUR 2 / Kilit 4b-3 / ayrı küçük tur)')
DK2 = DK2.replace('`/dev/shm/d4a13-*` — gelecek turların kodu, bu farkın parçası DEĞİL)',
                  '`/dev/shm/d4c2-*`, `/dev/shm/hiz20-*`, `/dev/shm/kilit4b2-*`, `/dev/shm/ana-*` — gelecek turların kodu ya da ana oturumun ağacı, bu farkın parçası DEĞİL)')
assert '`/dev/shm/ana-*`' in DK2, 'YASAK yeri değişmedi'
assert AD2 + '-eski13' in DK2 and 'BM-A13-KABUL (' in DK2 and 'BM-D4A13-1 (' in DK2
# 'dk-a12d5' adı yalnız AYNEN aktarılan karar satırlarında kalır (BM-D4A13-1, BM-A12D5-KABUL, BM-A13-KABUL (6) — birleştirme kararı).

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-a1213-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK2)
    print('yazıldı', yol, len(DK2))
