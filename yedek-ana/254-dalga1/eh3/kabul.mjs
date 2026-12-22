// EH-3 kabul betiği (uydurma numaralar; sahte Meta): sunucunun telefon numarası kuralı. KOK = program kökü.
import path from "node:path"; import { pathToFileURL } from "node:url";
const KOK = process.env.KOK, al = y => import(pathToFileURL(path.join(KOK, y)).href), BUGUN = process.argv.includes("--bugun"), s = [];
const { waNumber, e164Of } = await al("server/lib/whatsapp/alici.mjs"), { startWa, URLS } = await al("test/whatsapp-248-ortak.mjs");
const hucre = (no, ad, b, g) => { const t = JSON.stringify(b) === JSON.stringify(g); s.push([no, t]); console.log(`${no} | ${ad} | beklenen ${JSON.stringify(b)} | görülen ${JSON.stringify(g)} | ${t ? "TUTTU" : "TUTMADI"}`); };
const oku = t => { const w = waNumber(t), e = e164Of(t); return `${w.wa}${w.valid ? "" : ` (${w.reason})`} / ${e.valid ? e.e164 : "yok"}`; }, tr = "905001112233 / +905001112233";
const YAB = [["+53 5001 1122", "5350011122"], ["+47 912 34 567", "4791234567"], ["+45 20 12 34 56", "4520123456"], ["+51 987 654 321", "51987654321"], ["+56 9 8765 4321", "56987654321"], ["0047 912 34 567", "4791234567"], ["0053 5001 1122", "5350011122"], ["+354 612 3456", "3546123456"], ["Tel: +47 912 34 567", "4791234567"]];
YAB.forEach(([t, n], i) => hucre(`Y${i + 1}`, `yurt dışı: ${t}`, `${n} / +${n}`, oku(t)));
[["+500 111 22 33"], ["+5001112233"], ["+(500) 111 22 33"], ["+0500 111 22 33"], ["+90 500 111 22 33"], ["+905001112233"], ["0090 500 111 22 33"], ["90 500 111 22 33"], ["0500 111 22 33"], ["500 111 22 33"], ["05001112233"], ["0 (500) 111 22 33"], ["0500 111 22 33 / +49 1512 3456789"], ["+500 111 22 33 / 0500 444 55 66"]].forEach(([t], i) => hucre(`T${i + 1}`, `DEĞİŞMEZ Türk cebi: ${t}`, tr, oku(t)));
hucre("T15", "Türk cebi: 00500 111 22 33 (90'ı unutulmuş; bugün geçersiz, ekrandaki düğme bugün de açıyor)", tr, oku("00500 111 22 33"));
[["+49 1512 3456789", "4915123456789 / +4915123456789"], ["4915123456789", "4915123456789 / +4915123456789"], ["+1 (505) 123-4567", "15051234567 / +15051234567"], ["+44 7500 123456 / 0500 111 22 33", "447500123456 / +447500123456"], ["0212 555 44 33", "902125554433 (Sabit hat (WhatsApp cep numarası değil)) / +902125554433"], ["+90 212 555 44 33", "902125554433 (Sabit hat (WhatsApp cep numarası değil)) / +902125554433"], ["0500 111 22", "9050011122 (Numara eksik ya da fazla haneli) / yok"], ["", " (Telefon yok) / yok"], ["+12 345", "12345 (Numara biçimi tanınmadı) / yok"], ["+1234567890123456", "1234567890123456 (Numara biçimi tanınmadı) / yok"], ["912 34 567", "91234567 (Numara biçimi tanınmadı) / yok"]].forEach(([t, b], i) => hucre(`D${i + 1}`, `DEĞİŞMEZ: ${t || "(boş)"}`, b, oku(t)));
// Uçtan uca: elle gönderim listesi + otomatik kuyruk (sahte Meta).
const c = await startWa();
try {
  const kisi = [["Kuba", "+53 5001 1122"], ["Norvec", "+47 912 34 567"], ["Unutan", "+500 111 22 33"], ["Turk", "0500 444 55 66"]], id = {};
  for (const [ad, tel] of kisi) id[ad] = (await c.account(ad, tel, 800)).id;
  const h = await c.api.post("/api/workspace/whatsapp/targets", { ids: Object.values(id), preset: "thisMonth" }), L = (h.data.data?.recipients || h.data.data || []);
  hucre("U1", "elle gönderim listesi: dört kişi de geçerli, kendi numarasıyla", kisi.map(([ad], i) => `${ad} ${["5350011122", "4791234567", "905001112233", "905004445566"][i]}`), kisi.map(([ad]) => { const r = L.find(x => x.id === id[ad]) || {}; return `${ad} ${r.valid === false ? `geçersiz: ${r.reason}` : r.wa ?? r.phone ?? JSON.stringify(r).slice(0, 120)}`; }));
  const b = await c.batch({ kind: "statement", ids: Object.values(id), preset: "thisMonth" }); await c.drain();
  hucre("U2", "otomatik gönderim: Meta'ya giden numaralar (başkasının 905350011122'si yok)", ["+4791234567", "+5350011122", "+905001112233", "+905004445566"], [b.status === 200 ? null : `durum ${b.status}`, ...c.messages().map(m => `+${String(m.to).replace(/^\+/, "")}`)].filter(Boolean).sort());
} finally { await c.close(); }
const TUTMAZ = "Y1 Y2 Y3 Y4 Y5 Y6 Y7 Y8 Y9 T15 U1 U2".split(" "), kirmizi = s.filter(x => !x[1]).map(x => x[0]); let kod = kirmizi.length ? 1 : 0;
if (BUGUN) { const f = [...kirmizi.filter(x => !TUTMAZ.includes(x)).map(x => `${x} listede yok`), ...TUTMAZ.filter(x => !kirmizi.includes(x)).map(x => `${x} bugün tutuyor`)]; f.forEach(x => console.log(`BUGÜN FARKI: ${x}`)); kod = f.length ? 1 : 0; }
console.log(`hücre ${s.length} · tuttu ${s.length - kirmizi.length} · tutmadı ${kirmizi.length}`); process.exit(kod);
