// Kilitli gündeki eski işaretli ödemenin gideri, sonradan yazılan yenisiyle değişir mi? (kilit koruması gerçekten iş görüyor mu)
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { bootGO, must } = await import(`${process.argv[2]}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
const ACC = "/api/workspace/accounts";
let t = 91; const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
const gun = (a, n) => new Date(Date.UTC(2026, 8, 1 + a + Math.floor(r() * n))).toISOString().slice(0, 10);
const tutar = () => 1000 * (1 + Math.floor(r() * 9));
let n = 0;
for (let i = 0; i < 300 && n < 4; i += 1) {
  const c = await go.cari(`k${i}`, "other"); const iz = [];
  const y = async (ad, f) => { iz.push(ad); return f; };
  const al = [tutar(), gun(0, 10)], b = [tutar(), gun(10, 20)], m = [[tutar(), gun(0, 60)], [tutar(), gun(0, 60)]], a = [tutar(), gun(32, 30)];
  await go.yaz(c, { kind: "in", amount: al[0], date: al[1] });
  const B1 = (await go.odeme(c, b[0], b[1])).entryId;
  for (const x of m) await go.alis(c, ...x);
  await go.duzelt(c, B1, { kind: "out", amount: b[0], date: b[1], expense: true, expenseCode: "rent" });
  const once = go.tutar(B1);
  const A1 = (await go.gider(c, a[0], a[1], "rent")).entryId;
  const sonra = go.tutar(B1);
  await go.sil(c, A1); const geri = go.tutar(B1);
  if (once !== sonra) { n += 1; console.log(JSON.stringify({ al, b, m, a }), once, "→", sonra, "silince", geri); }
}
console.log("bulunan", n); process.exit(0);
