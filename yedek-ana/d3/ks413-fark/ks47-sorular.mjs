// ks47-sorular (22.12.2026; ana oturum) — kâhin bakımı 47'nin iki sorusu (KS47-1, KS47-2) ve yan sonucu ÜÇ GERÇEK KODDA: yeni (geri alınmış kod, FARK_AGAC) · v2.5.2 (yayındaki) · aday (544a68ffb).
// ÖLÇÜ (koşudan ÖNCE yazıldı): kullanıcının seçtiği şık 'iade kartı 2.5.2'deki gibi küçültür' → yanıt 2.5.2'nin gerçek kodunun sayısıdır; yeni = v2.5.2 olmalı. Kâhinin bugün taşıdığı değerler (A şıkları):
//   KS47-1: 900 (3 × 300; 01.02 / 01.03 / 01.04), 10.12 kart seçilmeden 300, 10.01 iade 300 (1 adet) → kart Toplam 600; ödeme silinince Kalan 600, 15.02'de gecikmiş 300 (2. taksit çıkmış). B olsaydı gecikmiş 0.
//   KS47-2: 900; D1 300 (05.12, vadesi 10.03); 10.12 kart seçilmeden 300; D2 300 (05.01, vadesi 05.01); 10.01 tam iade → 20.01'de bakiye 300, kart 0, gecikmiş 300 (para kendi gününde: D1 kapanır). B olsaydı gecikmiş 0.
//   YAN: KS47-2'nin carisinde tam iadeden sonra faturanın KENDİ kartına 300 Taksit Tahsilatı → RET (kâhin); D'li carilerde de.
// Kâhinin A değeri = v2.5.2 ise iki soru kararın kendi cümlesiyle yanıtlıdır (kullanıcıya yeni kural sorusu gitmez, yalnız yorum gösterilir). Farklıysa soru gider.
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(process.env.FARK_AGAC, "test", "guvenilirlik", "surumler.mjs")).href);
const W = p => `/api/workspace/${p}`;
const ok = async (ad, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data?.data ?? r.data; };
const pesin = { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } };
const sonuc = {}, KILIT = process.env.KILIT === "1"; // KILIT=1: iade Dönem Kilidi (31.12.2026) VARKEN yazılır, hemen sonra kilit kaldırılır (KS42-4 sınıfı) — kısmi iadede hangi taksit çıkar
for (const [ad, surum] of [["yeni", CURRENT], ["v252", "v2.5.2"], ["aday", "544a68ffb"]]) {
  const kok = mkdtempSync(path.join(tmpdir(), `ks47-${ad}-`)), saat = { gun: "2026-12-01", n: 0 };
  const s = await bootVersion(surum, { dataDir: path.join(kok, "d"), backupDir: path.join(kok, "b"), now: () => new Date(Date.parse(`${saat.gun}T09:00:00+03:00`) + (saat.n += 7)), integrityScan: false });
  try {
    const api = await s.login(), satir = [];
    const cariAc = async isim => (await ok("cari", api.post(W("accounts"), { name: isim, type: "customer" }))).id;
    const satis = async C => { const f = await ok("F", api.post(W("invoices"), { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pesin })); const o = await ok("F oku", api.get(W(`invoices/${f.id}`))); return { id: f.id, kalem: o.lines[0].id }; };
    const serbest = (C, t) => ok("serbest", api.post(W(`accounts/${C}/entries`), { kind: "in", amount: "300", method: "cash", date: t, note: "serbest", cashForce: true }));
    const iade = (C, f, adet) => ok("iade", api.post(W("invoices"), { kind: "sale_return", accountId: C, issueDate: "2027-01-10", originalId: f.id, lines: [{ originLineId: f.kalem, name: "Mal", qty: adet, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { rest: "open" } }));
    const oku = async (ne, C) => { const a = await ok("cari oku", api.get(W(`accounts/${C}`))); const k = await ok("kart", api.get(W(`plans/${a.plans[0].id}`))); const it = (k.items || k.plan?.items || []).filter(i => Number(i.remaining) > 0).map(i => `${i.dueDate} ${i.remaining}`).join(", ");
      satir.push(`${ne}: bakiye ${a.totals.balance} gecikmiş ${a.totals.overdueDebt} · kart ${k.totals.total} / ${k.totals.paid} / ${k.totals.remaining} geciken ${k.totals.overdue} · açık taksit [${it}]`); return a; };
    const A = await cariAc("KS47-1"), B = await cariAc("KS47-2"); const fa = await satis(A), fb = await satis(B);
    saat.gun = "2026-12-05"; await ok("D1", api.post(W(`accounts/${B}/entries`), { kind: "debt", amount: "300", date: "2026-12-05", dueDate: "2027-03-10", note: "D1" }));
    saat.gun = "2026-12-10"; await serbest(A, saat.gun); await serbest(B, saat.gun);
    saat.gun = "2027-01-05"; await ok("D2", api.post(W(`accounts/${B}/entries`), { kind: "debt", amount: "300", date: "2027-01-05", dueDate: "2027-01-05", note: "D2" }));
    saat.gun = "2027-01-10"; if (KILIT) await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    await iade(A, fa, 1); await iade(B, fb, 3);
    await oku("KS47-1 iade sonrası 10.01", A);
    if (KILIT) { await ok("kilit kalkar", api.put("/api/admin/period-lock", { lockedUntil: "", force: true })); await oku("KS47-1 kilit kalktı 10.01", A); }
    saat.gun = "2027-01-20"; const b = await oku("KS47-2 iade sonrası 20.01", B);
    const r = await api.post(W(`plans/${b.plans[0].id}/entries`), { kind: "in", amount: "300", method: "cash", date: saat.gun, cashForce: true });
    satir.push(`YAN kendi kartına 300 tahsilat: ${r.status} ${r.data?.code || ""} ${String(r.data?.error || "").slice(0, 160)}`);
    const l = (await ok("cari", api.get(W(`accounts/${A}`)))).ledger.find(x => (x.note || "").includes("serbest")); await ok("sil", api.del(W(`accounts/${A}/entries/${l.entryId || l.id}?cashForce=1`)));
    saat.gun = "2027-02-15"; await oku("KS47-1 ödeme silindi, 15.02", A);
    sonuc[ad] = satir;
  } finally { await s.close(); rmSync(kok, { recursive: true, force: true }); }
}
let kaldi = 0;
console.log(`TZ ${process.env.TZ || "(yok)"} · kilit ${KILIT ? "var → kalkar" : "hiç yok"}`);
for (let i = 0; i < sonuc.yeni.length; i++) { const e = sonuc.yeni[i] === sonuc.v252[i]; if (!e) kaldi++; console.log(`${e ? "ok yeni = v2.5.2" : "FARK"} · ${sonuc.yeni[i]}`); if (!e) console.log(`      v2.5.2 · ${sonuc.v252[i]}`); if (sonuc.aday[i] !== sonuc.v252[i]) console.log(`      aday   · ${sonuc.aday[i]}`); }
console.log(`${sonuc.yeni.length - kaldi} geçti, ${kaldi} kaldı`);
process.exit(kaldi ? 1 : 0);
