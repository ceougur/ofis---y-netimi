# dk-d1'in koşucusunu (kos2.mjs) kendi klasörüme uyarlar: fikstür ve sürüm yardımcısı birleşik ağaçtan, devirsiz ikizde KILITSIZ=1 → 31.12 kilidi yok, çek / havale / POS / ikinci yıl adımları.
import sys
k = open('/root/destek-ortam/dk-d1/betik/kos2.mjs', encoding='utf-8').read()
def degis(a, b, n=1):
    global k
    assert k.count(a) == n, (k.count(a), a[:90])
    k = k.replace(a, b)
W = '/home/user/ofis---y-netimi/.claude/worktrees/agent-aaad0151563e471ef'
Y = '/root/destek-ortam/ana-yk/birlesik6-254'
assert k.count(W) == 2
k = k.replace(W, Y)
# devirsiz ikiz kilitsiz
degis('} else await p.kilit("2026-12-31");\n', '} else if (process.env.KILITSIZ !== "1") await p.kilit("2026-12-31");\n')
degis('await p.kilit("2027-12-31"); } await oku("2028-01-20", "ikinci"); }', 'if (process.env.KILITSIZ !== "1") await p.kilit("2027-12-31"); } await yuru(sirali.filter(x => x.gun >= "2028-01-05")); await oku("2028-01-20", "ikinci"); }')
degis('await yuru(sirali.filter(x => x.gun >= DEVIR));', 'await yuru(sirali.filter(x => x.gun >= DEVIR && x.gun < "2028-01-01"));')
degis('if (ikinciS === "1") { if (devirli) { s.gun("2028-01-05");', 'if (ikinciS === "1") { await yuru(sirali.filter(x => x.gun >= "2028-01-01" && x.gun < "2028-01-05")); if (devirli) { s.gun("2028-01-05");')
# yeni adım türleri: çek (bağlı / bağsız), havale
degis('    if (x.tur === "karttan")', '''    if (x.tur === "cek") {
      await p.ok("çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", amount: String(x.t), accountId: o.C, serialNo: `C${x.i}`, bankName: "B", issueDate: x.gun, receivedDate: x.gun, date: x.gun, dueDate: x.vade || "2027-04-01", ...(x.hedef ? { invoiceId: hedefId(o, x.hedef) } : {}), allowDuplicate: true })); return "ok";
    }
    if (x.tur === "havale") { await p.kayit(o.C, "in", x.t, x.gun, { method: "transfer", bankAccountId: banka, ...(x.hedef ? { invoiceId: hedefId(o, x.hedef) } : {}) }); return "ok"; }
    if (x.tur === "karttan")''')
degis('  let devredildi = false;\n', '''  let devredildi = false;
  let banka = "";
  if (isler.some(x => x.tur === "havale")) { s.gun("2026-01-02"); await api.post(p.w("bank/setup/dismiss"), {}); const b = await p.ok("banka", api.post(p.w("bank/accounts"), { bankName: "Banka", name: "Hesap", kind: "demand", currency: "TRY", opening: { date: "2026-01-01", amount: "0", confirmed: true } })); banka = b.account?.id || b.id || b.accountId || ""; }
''')
open('kos.mjs', 'w', encoding='utf-8').write(k)
print('yazıldı', len(k))
