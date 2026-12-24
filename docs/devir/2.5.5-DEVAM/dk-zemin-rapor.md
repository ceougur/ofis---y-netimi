YÜKSEK / ORTA bulgu VAR (ORTA-1; taslak, sürüyor)

# Dar kontrol — ORTAK ZEMİN (t255-taban..f9bf72e01)

## ORTA-1 — Devri Yenile `devir_history`'yi hiç işlemiyor: önceki devrin satırı yeni yılda kalır (iddia 2)
- Örnek: 2.5.4 koduyla devredilmiş dosya (001 ve 002) → yeni programda açılır → canlıya devrin kendi çalışma kimliğiyle iki satır konur → Devri Yenile, Aralık'a 11,00 TL tahsilat, Bitir = done, Mutabakat yeşil.
- Sonuç (betik /root/destek-ortam/dk-zemin/s3.mjs): 002'nin kaydı `devir-2026-b475c252` olurken canlıdaki iki satır hâlâ `devir-2026-a9fc65b1`; 001'de `devir-2026-04893718` ↔ `devir-2026-293adf6b`. Hiçbir denetim durdurmaz.
- Yer: server/lib/devir/renew.mjs:529 (önceki devrin satırlarını silen liste) `devir_history`'yi içermez; :582-585'teki yeni yıldan alma (vat_invoice_openings örneği) ve `renewDevirDiff` karşılaştırması da yok. Sütun adı `run_id` olduğu için `devir_run`'a bakan ortak yollar tabloyu görmez.
- Etki: bu farkta yazan kod olmadığından kullanıcıya görünmez. Yazan paket satırı writeOpenings'te yazarsa anahtar (account_id, year) dolu → Yenile UNIQUE hatasıyla durur; budama aşamasında yazarsa yenilenen dosya düzeltmeden ÖNCEKİ borç geçmişiyle kalır.
- En küçük düzeltme: renew.mjs 4. adımda `del("devir_history", "DELETE FROM main.devir_history WHERE run_id = ?", oldRunId)`; satır budama aşamasında yazılacaksa 6. adımda n'den kopya.

SÜREN KOŞU: s4 (devredilmemiş dosya, sıfırlama, geri yükleme, ikinci yıl devri).
