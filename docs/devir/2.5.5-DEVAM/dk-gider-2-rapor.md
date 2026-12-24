YÜKSEK / ORTA bulgu VAR (taslak; koşular sürüyor)

B-1 · YÜKSEK · GERİLEME (84b0e6e35'te yok) · G2 / S-PG-3 / BAŞ MİMAR YORUMU (d)
Şart (2): (1) caride birbirini kapatmış karşı yönlü iki eski kayıt var, bakiye 0 (Borç Yaz ↔ Alacak Yaz; ya da Mahsup Et yapılmamış satış ↔ alış) · (2) o cariye kutulu gider ödemesi.
Adım: "Diğer" cari · 01.09 Borç Yaz 5.000 · 05.09 Alacak Yaz 5.000 (bakiye 0, Vade Takip boş) · 10.10 kira ödemesi 3.000.
  önceki kod: açık borç 0 → kutu görünür, gider 3.000, bakiye 0, Vade Takip boş.
  yeni kod : açık borç 5.000 → kutu GÖRÜNMEZ; gider 0, bakiye +3.000, Vade Takip'te 01.09 tarihli "Tahsil Edilecek Borç 3.000".
  Ödeme 8.000: önceki gider 8.000 / bakiye 0; yeni gider 3.000 / bakiye +5.000. Tedarikçi, satış 5.000 ↔ alış 5.000: aynı (gider 3.000 → 0, bakiye 0 → +3.000).
Yer: server/lib/expense-payment.mjs payableAt (PROBE → spentOn), server/lib/obligation-queue.mjs arrive → unnet; client/assets/hof-accounts.js `covered`.

B-1'in ikinci yüzü (yeni kodda görüldü; önceki kodun sayısı koşuda): satış 10.000 · tahsilat 6.000 · tam iade (biz 6.000 borçluyuz) · kutulu ödeme 12.000 → açık borç 10.000 okunur, gider 2.000, bakiye +4.000,
  tamamı iade edilmiş fatura Açık Faturalar'da 4.000 açık. Beklenen gider 6.000, bakiye 0.

B-2 (taslak) sonradan işaretlemede cümle ↔ kayıt: 01.09 Tahsilat 10.000 · 16.09 kutusuz Ödeme 12.000 · 20.09 alış 3.000 · Düzelt → kutu. Ön okuma "aldığınız 10.000 borcunuz olarak kalır"; kayıttan sonra alınan 8.000,
  alış 3.000 açık (ön okumada 1.000). Sonraki 20.000 kutulu ödemede gider 17.000 (cümleye göre 19.000). Gider sayıları önceki kodda da aynı; yanlış cümle yeni.
B-3 (taslak) işaretli ödemenin kapattığı borcun tarihi ödemeden sonraya (ya da ödeme öne) alınınca borca giden 8.000 alınan parayı kapatır, borç yeniden açılır, sonraki ay gider 8.000 eksik (önceki kodda da böyle).

G4: 11 hücre devirli = devredilmemiş, Devri Yenile sonrası AYNI (devir.mjs, çıkış 0). G2/G3: tohum 1, 30 cari × 2 yol, 554 istek, 0 fark, Mutabakat yeşil, Σ kalan = bakiye.

EKRANDAN (B-1): yeni kod "kutu görünür: false", bildirim "Ödeme kaydedildi. Bakiye 3.000,00 Borçlu"; önceki kod kutu görünür, gider 3.000, bakiye 0.
Ek hücreler (yeni ↔ önceki): satış 5.000 tam iade, kira 3.000 → gider 0 / iade edilmiş fatura 3.000 açık ↔ 3.000 / 0 · tedarikçi satış 10.000 ↔ alış 10.000, beş ay 3.000 kira → toplam gider 5.000, bakiye +10.000 ↔ 15.000, 0
 · satış 8.000 + alış 5.000, kira 3.000 → gider 0 ↔ 3.000 · satış 10.000 + 6.000 tahsil + tam iade, 12.000 → gider 2.000, bakiye +4.000 ↔ 12.000, −6.000 (doğrusu 6.000, 0).
G2/G3 tohum 2: 40 cari × 2 yol, 722 istek, 0 fark.

SÜREN KOŞU: is4 (öneri tek satırının ayrı kopyada sınanması), hız.
