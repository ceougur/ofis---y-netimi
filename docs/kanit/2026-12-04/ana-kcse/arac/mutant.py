"""SE2 cari koşucu mutantları (GEÇİCİ — yalnız /dev/shm/se2-mut/w kopyasında; commit'lenmez). Kullanım: python3 -I mutant.py <kos.mjs> <no>
Her mutant tam bir kez eşleşmeli (yoksa durur)."""
import sys
p, no = sys.argv[1], sys.argv[2]
s = open(p, encoding="utf-8").read()
M = {
    # M1: tahsilat_iade hiçbir şey yapmasın (iade gönderilmez, adım başarılı sayılır)
    "1": ('          const r = await api("POST", `/api/workspace/bank/pos/sales/${sale.id}/refund`, { amount: tlMetin(kurusOf(a.tutar)), date: t, note: a.id });',
          '          const r = { status: 200, data: {} }; // MUTANT 1: iade gönderilmez'),
    # M2: aşan iade reddi başarı sayılsın
    "2": ('          const r = await api("POST", `/api/workspace/bank/pos/sales/${sale.id}/refund`, { amount: tlMetin(kurusOf(a.tutar)), date: t, note: a.id });',
          '          const r = await api("POST", `/api/workspace/bank/pos/sales/${sale.id}/refund`, { amount: tlMetin(kurusOf(a.tutar)), date: t, note: a.id });\n'
          '          if (r.data?.code === "pos-refund-exceeds") r.status = 200; // MUTANT 2'),
    # M3: POS tahsilatı havale ucuna gitsin (POS kurulmaz, method bank)
    "3": ('method: a.yol === "havale" ? "bank" : a.yol === "pos" ? "card" : "cash", ...(pos ? { posId: pos, installments: 1 } : {})',
          'method: a.yol === "havale" || a.yol === "pos" ? "bank" : "cash" /* MUTANT 3 */'),
    # M4: GÖ işareti GÖ olmayan adıma (tahsilat_iade) da uygulansın
    "4": ('  const goMu = a => (a.islem === "odeme" && a.gider === true) || a.islem === "odeme_duzenle" || a.islem === "karsiligini_yaz"',
          '  const goMu = a => (a.islem === "odeme" && a.gider === true) || a.islem === "odeme_duzenle" || a.islem === "karsiligini_yaz" || a.islem === "tahsilat_iade" /* MUTANT 4 */'),
    # M5: ret nedeni yanlış alandan (code yerine error) okunsun
    "5": ('NEDEN_KODU[r.data?.code] ?? `kod:${r.data?.code ?? "yok"}`',
          'NEDEN_KODU[r.data?.error] ?? `kod:${r.data?.error ?? "yok"}` /* MUTANT 5 */'),
}
eski, yeni = M[no]
n = s.count(eski)
if n != 1:
    sys.exit(f"MUTANT {no}: eşleşme {n} (1 olmalı)")
open(p, "w", encoding="utf-8").write(s.replace(eski, yeni, 1))
print(f"MUTANT {no} uygulandı")
