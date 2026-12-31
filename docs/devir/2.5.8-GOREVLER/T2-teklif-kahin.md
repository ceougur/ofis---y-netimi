# 2.5.8 / TEKLİF KÂHİNİ — kodu görmeyen model

Ad: `teklif-kahin` · Dal: `ajan-258-teklif-kahin` · Taban: ana oturumun verdiği commit.
OKUYABİLECEĞİNİZ TEK KURAL METNİ: `docs/devir/2.5.8-GOREVLER/T2-teklif-kahin-girdi.md`. Ayrıca yalnız biçim örneği olarak `test/bagimsiz/cari/uretici.py` ve `test/bagimsiz/cari/oz-test.py`.
OKUMAYIN: `server/**`, `client/**`, `bulut/**`, öbür testler, öbür plan ve iş listesi belgeleri, başka ajanların dalları ve raporları. Bir kural girdide yoksa ya da iki türlü okunuyorsa UYDURMAYIN: "SORU" listesine yazın, model o durumda SUSAR.

## Teslim (`test/bagimsiz/siparis/`)
0. `OLAYLAR.md`: olay adları, alanları ve beklenen çıktının biçimi, örneklerle. Programı süren koşucu ve modelinizi denetleyen ikinci göz yalnız bunu okur; eksiksiz olmalıdır.
1. `model.py`: olay listesini okur, her olaydan sonra beklenen durumu verir: teklif durumu · sipariş durumu · satır satır sipariş / faturalanan / taslakta / kalan · ürün başına "Siparişte" · taksitlenecek tutar · reddedilmesi gereken olaylar (neden sınıfıyla). Kendi hesabını tek yerde yapmaz: kalan iki ayrı yoldan (olaydan biriktirerek ve sıfırdan sayarak) bulunur, eşit çıkmalıdır.
2. `uretici.py`: tohumlu rastgele dizi: teklif, düzenleme, kabul (azaltarak), sipariş düzenleme, parça fatura, taslak, fatura düzenleme / iptal / silme / geri yükleme, iade ve iptali, kalanı kapatma / açma, kapora, yıl sonu, geçen yılın faturasını iptal. Geçersiz işlem de üretir (fazla miktar, kapalı sipariş, ikinci kabul).
3. `senaryolar/*.json`: elle 25–30 senaryo; her kuralın sınır günü ve sınır miktarı var. Olay adları düz Türkçe, programın uç ve alan adı yok.
4. `oz-test.py`: modelin kendi testi + en az 12 mutasyon (her kural bir kez bozulur, senaryolar yakalar).
5. `KARARLAR.md`: kural dizini ve girdideki satırı; "SORU" listesi.
Programı süren koşucuyu SİZ YAZMAZSINIZ; onu ana oturum yazar ve sonucu modelinizle karşılaştırır.

Yük, dil, commit ve yedek dalı kuralları: metnin sonundaki ORTAK satırlar (ORTAK-KOD.md'yi okumayın, o koddan söz eder): tek süreç · yanıt ve belgeler Türkçe · commit yalnız kendi yollarınızla, sonunda `Co-Authored-By: Claude <noreply@anthropic.com>` ve `Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og` · her commit'ten sonra `git push origin HEAD:refs/heads/claude/ajan-258-teklif-kahin` · model adı yazılmaz · `pkill`, joker silme, `git stash` yok.
Son iletiniz en çok 15 satır: senaryo ve mutasyon sayısı, SORU listesi, son commit.
