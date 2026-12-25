import datetime
T=datetime.datetime.utcnow().strftime('%H:%M'); P='/home/user/ofis---y-netimi/docs/devir/'
f=P+'2.5.5-IS-LISTESI.md'; s=open(f,encoding='utf-8').read()
L=s.split('\n'); i=[n for n,l in enumerate(L) if l.startswith('| son aday |')]; assert len(i)==1
L[i[0]]="| son aday | bütün paketler birleşince | YEREL KAPI BİTTİ, hepsi temiz (son senaryo 11:27 UTC 25.12.2026; D BM-255-SON-ADAY-4) | GitHub SÜRÜYOR (11:29 UTC'den beri; D BM-255-GITHUB-1) · sonra S-255-45'in yanıtı, birleştirme isteği, paket |"
s='\n'.join(L).rstrip('\n')+'\n'
s+=f"""- BM-255-SON-ADAY-4 (11:28 UTC 25.12.2026; 686a45f50): son iki senaryo temiz: `mali-tablo` 85 / 85, `d5t2-devirsiz` 27 / 27 (eski kod v2.5.2). YEREL KAPI BİTTİ, açık kırmızı yok. Tahmin 18.00 TSİ idi, 14.27'de bitti.
- BM-255-GITHUB-1 (11:29 UTC 25.12.2026): son aday çalışma dalına birleşti = 9eb39f78c (belge dışında son adayla birebir; ilk kez giden 10 commit gizli bilgi için tarandı: 0). Aynı commit'te: CI #1205, Uzun Doğrulama #7650, Windows paketi #102 ve #103.
  Beklenen (2.5.4'ün ölçülmüş süreleri): CI 206–231 dk, Uzun Doğrulama ≈ 156–180 dk → ≈ 18.30 TSİ. BU KEZ Uzun Doğrulama'da kabul edilmiş kırmızı YOKTUR: 2.5.0'dan beri süren 17 kayıt Gider Ödemesi ile kapandı; kırmızı çıkarsa nedeni okunur.
- BM-255-DENENEN-SONUC ({T} UTC): istek yerine getirildi → `docs/devir/2.5.6-IS-LISTESI.md` (89 kalem; on bir işte "denenen yollar": hangi yol, kaç kez, sonuç, neden tutmadı, tekrar denenmeyecek yol, kalan yol). Dokuz okuma işi; ikinci göz üç sayıyı düzeltti, ana oturum
  27 commit'i ve üç ham çıktıyı kendisi okudu. OKURKEN ÇIKAN ÜÇ ŞEY: (1) S-255-38 = A'nın çelişki denetimi S-K4B2-4 = A'yı (kullanıcı 05.12.2026) ATLAMIŞ → 2.5.6'nın iş emrinden önce iki karar yan yana sorulur; 2.5.5 etkilenmez (kod değişmedi). (2) S-255-44'ün "ÇIKIŞ YOLU"
  cümlesi yalnız iki yılı ardı ardına devreden için denendi; bir yıl çalışıldıktan sonra Devri Geri Al ÖNERİLMEZ (sürüm belgesi zaten dar yazıyor). (3) Kaybolabilecek üç yama ana yedeğe alındı.
- S-255-45 (SORULACAK {T} UTC, turun son iletisinde; birleştirme isteği ve temizlik günü 5 DK YETKİSİNE GİRMEZ → BEKLENİR): eski kayıtların temizliği 2.5.5'ten ÖNCE mi SONRA mı? Eski karar S-255-27 = A (24.12.2026): "2.5.5'in kodu tamamlanınca, birleştirme isteğinden hemen önce;
  o gün ayrıca onay". A (ÖNERİ): 2.5.5 yayımlandıktan sonra, ayrı bir günde; birleştirme isteği HEMEN açılır (birleştirmez, yalnız kendi testini başlatır). B: eski karar gibi, bugün GitHub testleri bitince; kullanıcı iki GitHub ayarını kapatıp açar, paket kayar. GEREKÇE: bütün geçmişin
  yeniden yazılması yayından hemen önce ek risktir (etiketler, güncelleyicinin okuduğu yayınlar); ilk gerçek devirler Ocak'ta 2.5.5 ile yapılacak.
"""
open(f,'w',encoding='utf-8').write(s)
