import os,subprocess
R='/home/user/ofis---y-netimi/'; K=R+'docs/devir/'; T=os.environ['T']
for x in 'ab':
    r=subprocess.run(['git','-C',R,'show',f'origin/claude/ajan-255-dk-s33-{x}:docs/devir/2.5.5-DEVAM/dk-s33-{x}-rapor.md'],capture_output=True,text=True).stdout
    assert len(r)>300
    open(K+f'2.5.5-DEVAM/ana-yanit/dk-s33-{x}.md','w',encoding='utf-8').write(f"# dk-s33-{x} — ana oturum {T} UTC 24.12.2026'da durdurdu (kullanıcı kararı: uç durum bilinen sınır); son iletisi YOK, aşağıdaki rapor TASLAĞI aynen\n\n"+r)
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""

- BM-255-GOZ-S33-DURDU ({T} UTC 24.12.2026): `dk-s33-a` ve `-b` DURDURULDU (uç durum kararı; sırada dört koşuları vardı). Taslakları `ana-yanit/dk-s33-a.md`, `-b.md`. KOŞU KAYITLARINDAN (ana oturum saydı): `-a` 9 tohum × 50 müşteri (dosyayı 2.5.4 yazar): yeni kodda kırmızı müşteri 0; `-b` 163 müşteri, 2.706 adım, üç sürüm yan yana: yeni kodda kırmızı 0, beklenmeyen fark 0, 2.5.4'te kırmızı 37. İkisi de bu köşeyi bilerek zorlayan üreteçtir. SONUÇ: düzeltmenin kalması doğru (2.5.4 aynı köşede çok daha sık uyarıyor); uç durumun DIŞINDA bozulan müşteri görülmedi. DENENMEYEN: ek devir yolları, sayı ve süre karşılaştırması (X6).
- BM-255-MB-2 ({T} UTC): `mb-2` BİTTİ (35ce8e5a1; ileti `ana-yanit/mb-2.md`; 474 / 474 iki saat diliminde; mutant 9 / 9; bağımsızlık taraması temiz: üç vuruş da kendi 'okunmadı' beyanı). SORUSU (kartında fiyat olmayan ürüne aynı yıl iki fiyattan giriş) kararda yanıtlı: S-255-28 = A'nın kendi cümlesi, son girişin fiyatı → 700. BAŞ MİMAR KARARI: tek madde için `mb-3` AÇILMAZ; beklenen dört sayı (700 · 700 · 560 · 700; `kahin-2-ek-muhasebe.md` §1, programa bakılmadan yazılmıştı) ana oturumda programa karşı denenir, kâhinin kuralı SONRAKİ BAKIM'a yazılır. Boş gider türü: kâhin değişmez.
- BM-255-PARA2-H34-H35 ({T} UTC; BAŞ MİMAR KARARI): `para-2` iki hücreyi yeniden üretti, kodlamadı (kart ekranında, İKİNCİ devirden sonra iade payının adı ve kartın Kalan'ı; bakiye ve Gecikmiş doğru). İlk gerçek devir Ocak 2027'de olacağı için bu iki görünüm Ocak 2028'den önce hiç kimsede oluşamaz → SONRAKİ SÜRÜME (2027 içinde). ÇELİŞKİ DENETİMİ: D BM-254-DEVIR-YOK, 'SONRAKİ SÜRÜME BIRAK' ile AYNI yönde.
- BM-255-PARA3-KABUL ({T} UTC; ana oturum, 72cdec70d): gizli kabul kart 30 / 30 (düzeltmesiz kodda 7 / 30, nedenleri okundu), ekran 16 / 16 (dört resme bakıldı), listeler 34 / 34, avans 20 / 20. İŞLEYİŞ SÜZGECİ: 120 adım, 2.5.4 ile yan yana; 31 fark, hepsi kartın üstündeki Kalan'ın taksit satırlarının toplamına eşitlenmesi ve aynı borca ikinci kart açılmaması; bakiye 120 adımda aynı.
- BM-255-PARA2-KABUL ({T} UTC; ana oturum, 45e69bb00): ikinci yıl 44 / 44 (düzeltmesiz kodda 35 / 44: devir duruyor, iade sınırı ve fatura numarası yanlış), bankadaki çek 10 / 12 (iki hücre kendi betiğimin alan adıydı; düzeltildi, birleşik ağaçta yeniden koşuyor).
"""
open(K+p,'w',encoding='utf-8').write(t+'\n')
p='2.5.5-DEVAM/isleyis-suzgeci.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
a="Süzgeçten sonra eklenecek: `para-2` (ikinci yıl) ve `para-3` (taksit kartının Kalan'ı; emri yukarıda süzüldü) birleşince."
assert t.count(a)==1
t=t.replace(a,"""| Taksit kartının Kalan'ı (`para-3`; ana oturum, 120 adım, betik ana yedekte `255-ara1/suzgec/kart.mjs`) | Alacak Yaz ya da müşteriden alış olunca kartın üstündeki Kalan, taksit satırlarının toplamını tutmuyordu (150 indirimde satırlar 1.050, üstte 1.200) | Eksik 100 / bir taksit 300 / fazla 500 / tamamı 1.200 / tamamından fazla 1.500, karttan ve cariden: AYNI. İndirim ve alış 150 · 300 · 1.200 · 1.500: Kalan artık satırların toplamı, liste ve cari kartı da aynı sayı. İadeli, davalık, çekli kart: bakiye AYNI | Hayır. Aynı borca ikinci kart (1.000'lik borç iki kartta 1.900 görünüyordu) artık açılmaz; ret cümlesi yolu söyler (Yeniden Aç, Otomatik Dağıt) | S-254-KART-KALAN, S-255-9, S-C5C-4 |

Süzgeçten sonra eklenecek: `para-2` (ikinci yıl devri) birleşince. Görünür işi Ocak 2028'dedir; günlük ekran değişmez.""")
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
