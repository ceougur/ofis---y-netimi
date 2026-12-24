import os
K='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; T=os.environ['T']
t=open(K,encoding='utf-8').read(); i=t.index('## A'); j=t.index('\n## ',i+5); a=t[i:j].split('\n')
yeni={
'## A.':f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026)',
'Birleşik kod':'Birleşik kod: dal claude/ajan-255-aday-ana, uç 97186b3a4 (program kodunun son hâli baf1a93ed; bütün paketler, iki modelin son bakımı, kılavuz ve 2.5.5 numarası içinde). Tam `npm test` İstanbul saatiyle KOŞUYOR (a3a095fce, 983 dosya). Program kodu çalışma dalına ve GitHub\'ın testlerine son aday kapısından önce girmez. Satırların önceki uzun hâli git geçmişinde (b8733bdea).',
'| para ':'| para | devredilmiş dosyada borç sırası; kartın Kalan\'ı; yeni kart sınırı; ikinci yıl devri | BİTTİ, BİRLEŞTİ; beş gözün bulguları tek turda düzeldi (baf1a93ed; D BM-255-GOZLER-3-SONUC) | son düzeltmenin iki dar kontrolü çalışıyor (`dk-gider-2`, `dk-devir-2`) · S-255-38 kullanıcıya sorulacak (yalnız zamanı) |',
'| go ':'| go | Gider Ödemesi, Alacak Yaz\'ın nedeni, Değersiz Alacak\'lı caride uyarı; S-255-37 = A (alınan para açık borç sayılmaz) | BİTTİ, BİRLEŞTİ; ekran senaryosu 116 / 116 (97186b3a4), cari modeli Gider Ödemesi senaryolarında iki saat diliminde aynı | `dk-gider-2` |',
'| fatura ':'| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak\'ta KDV payı | BİTTİ, BİRLEŞTİ; gözleri bitti (YÜKSEK yok) | yok |',
'| tablo ':'| tablo | Gelir Tablosu, Bilanço, Büyük Defter, Yevmiye\'de hesap süzgeci | BİTTİ, BİRLEŞTİ (gizli kabul 164 / 164; üç bağımsız göz temiz) | son kodda hız (Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn) |',
'| kucuk ':'| kucuk | ekran 8, WhatsApp 3, Operatör Merkezi 2 madde | BİTTİ, BİRLEŞTİ (gizli kabul temiz) · `kucuk-o` kodu BİTTİ (site deposu, gönderilmedi) | `kucuk-o`nun canlıya alınması (yalnız kullanıcı onayıyla) |',
'| ZEMİN ':'| ZEMİN | tek göç adımı (68 → 69), Devri Yenile kapısı, hesap adları, test işlerinin bölünmesi (ana oturum) | BİTTİ, BİRLEŞTİ | Z4\'ün hızı (son ölçümde) |',
'| kb-1':'| kb / mb | cari ve muhasebe modelinin bakımı (kodu görmez) | cari bakım 52 BİRLEŞTİ · muhasebe karşılaştırması devirden SONRA da yapılıyor: yayındaki 2.5.4\'te de olan iki devir hatası bulundu ve düzeldi (34e084741) · karşılaştırma aracının bakımı 10e / 10f yazıldı (finansman gideri türü, Excel kartının vadesi, 31 Aralık\'ta kapanmış fatura) | `mb-3` (muhasebe bakım 25) çalışıyor → birleşim → bütün senaryolar iki saat diliminde, defter modeli 187 / 187, iki öz test |',
'| kapi ':'| kapi | uzaktan bağlanma ve lisans uçlarının zayıf noktaları (AYRI iş; S-254-KAPI-IS = A) | kodu BİTTİ (yalnız yerelde, depoya girmez) · iki bağımsız göz BİTTİ (önemli bulgu yok) | canlıya alma günü kullanıcıya SORULACAK; o gün onayla |',
'| süzgeç':'| süzgeç | 2.5.5\'in kullanıcının göreceği her yeni davranışı, bugünkü programla yan yana (kullanıcıya SÖZ, 14:41) | BİTTİ (`isleyis-suzgeci.md`) | ekran ayağı son adayın yürüyüşünde |',
}
kul=set()
for n,s in enumerate(a):
    for k,v in yeni.items():
        if s.startswith(k): a[n]=v; kul.add(k)
assert kul==set(yeni),set(yeni)-kul
open(K,'w',encoding='utf-8').write(t[:i]+'\n'.join(a)+t[j:]); print('A yenilendi',T,len('\n'.join(a)))
