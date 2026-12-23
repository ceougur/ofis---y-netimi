HÜKÜM: (taslak — koşular sürüyor) B parçasında bir ORTA bulgu var; A parçasında tohum 12 (60 cari × 4 gün) gerileme yok.

# dk-ik2 — dar kontrol raporu (t254-d1t2 ↔ t254-birlesik7 ↔ 2.5.3)
SÜREN KOŞU: tohum 14, 15, 16, 11 (cikti/log-a2.txt); tek kart / 2.5.3 devri / geri al / yenile / ikinci yıl / şüpheli yoğun (cikti/log-z3.txt).
- ORTA-1 (B2 / B3): yeni yıldaki iade İPTAL edildikten sonra, oturumda AÇIK faturanın (satış ya da alış) iptali, tam iadesi ya da Aralık tahsilatıyla kapanması Bitir'i durdurur
  ('Yeni Yıldaki Bağlı Kayıt Çakışıyor … iade faturası'); taksitli ve borç kartlı fatura geçer. Yeni iletinin 'önce yeni yıldaki iadeyi iptal edin' adımı bu faturalarda çıkmaz. Eski kodda da durur; ikizde iptal 200.
  Kök: renew.mjs bondsOfNewYear iptal edilmiş belgeyi (status) süzmez. Tek çıkış: iptalli iadeyi Listeden Sil (yazmıyor). Betik b/b.mjs bölüm 4.
- B bölüm 1–3: iptal, düzenleme (not, vade, artır, azalt, satır ekle), tam / fazla iade × 6 fatura türü durur; sığan iade geçer; Mutabakat ok. Eskide sessiz geçen yanlış sayılar (−100, −1100) artık durur.
- A tohum 12: dokunulmamış 21 müşteride yeni = eski; 'eskide bütün ekranlar eşit, yenide farklı' 0; 9 hâl düzeldi.
