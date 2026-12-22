// "geri alındı O" farkı: Ocak'ta (devirden önce) bağsız yazılmış tahsilat devirden sonra devir kalemine bağlanır, sonra Devri Geri Al. Yenileme sayısı YEN (0/1/2).
export default async ({ NOLAR, O, bagla, oku, yenile, odeme, s, geriAl, devret, live, read, yaz }) => {
  const dok = ad => { if (!devret && ad !== "son") return; for (const no of NOLAR.filter(n => /^(O|T)/.test(n))) { yaz(`  [${ad}] ${no}`);
    for (const r of read(live(), "SELECT id, kind, amount, entry_date, invoice_id, note, source FROM account_entries WHERE account_id = ? ORDER BY entry_date, rowid", O[no].C)) yaz("     ", JSON.stringify(r)); } };
  s.gun("2027-01-06"); for (const no of NOLAR) if (process.env.BAG !== "0") await bagla(no, no[0]); await oku("0 bağlı"); dok("bağlı");
  s.gun("2027-01-10"); const n = Number(process.env.YEN || 0);
  if (n > 0) { await yenile("Y1"); await oku("1 yenileme"); dok("1 yenileme"); }
  if (n > 1) { await yenile("Y2", odeme(600)); await oku("2 yenileme"); dok("2 yenileme"); }
  await geriAl(); await oku("geri alındı"); dok("son");
};
