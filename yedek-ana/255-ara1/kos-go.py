# Cari sürücüsü (test/bagimsiz/cari/kos.mjs): Gider Ödemesi adımları artık programa gönderilir (2.5.5'te özellik var). python3 -I kos-go.py <ağaç>
import sys, re
p = f"{sys.argv[1]}/test/bagimsiz/cari/kos.mjs"; t = open(p, encoding="utf-8").read()
def d(a, b, n=1):
    global t
    assert t.count(a) == n, (t.count(a), a[:110]); t = t.replace(a, b)
def kes(bas, son, yeni=""):
    global t
    assert t.count(bas) == 1, (t.count(bas), bas[:80]); i = t.index(bas); j = t.index(son, i); t = t[:i] + yeni + t[j:]
# 1) sabitler
kes('// 2.5.2 SE2 (KC-35 köprüsü; se2-rapor.md §1): programda olmayan Gider Ödemesi adımlarının işareti', 'const VARSAYILAN = ', "")
# 2) işaretleme → eşleme yardımcıları
kes('  // 2.5.2 SE2 (§47 Y35-1 … Y35-7): Gider Ödemesi programda YOK', '  // /3: hareketin cari kimliği — POST yanıtından sonra',
'''  // 2.5.5 Gider Ödemesi (KARARLAR.md §47 Y35-1 … Y35-9): `odeme {gider}` → Ödeme'nin kutusu (expense / expenseCode; tür adı programın listesinden, listede yoksa adı olduğu gibi gider →
  // programın reddi), `odeme_duzenle` → hareketin Düzenle'si, `karsiligini_yaz` → Karşılığını Yaz (kalan programın kendi aday listesinden okunur). `<ödeme>:k` = ödemenin karşılık satırı.
  // Ret nedeni yanıtın KODUNDAN (ileti metninden değil); G11 = Dönem Kilidi yalnız bu adımlarda (kâhin başka adımda bu nedeni yazmaz).
  const GIDER_NEDEN = { "expense-linked": "G5", "expense-customer": "G9", "expense-linked-doc": "G9", "expense-code-invalid": "S-PG-1", "period-locked": "G11" };
  const giderNeden = (adim, r) => { P[`adim:${adim.id}:neden`] = r.status === 200 ? "yok" : GIDER_NEDEN[r.data?.code] ?? NEDEN_KODU[r.data?.code] ?? `kod:${r.data?.code ?? "yok"}`; };
  let giderTurleri = null;
  const giderKodu = async ad => {
    if (ad === undefined) return {};
    giderTurleri ??= (await api("GET", "/api/workspace/accounts/expense-candidates")).data?.types || [];
    return { expenseCode: giderTurleri.find(x => x.label === ad)?.code ?? ad };
  };
  const giderli = new Set(); // Gider Ödemesi kutusu işaretlenmiş (ya da karşılığı yazılmış) ödemeler: ret nedeni G5 / G11 yalnız bunlarda
  /** `<ödeme>:k` → ödemenin karşılık satırı (cari kartından, kaynağı ödeme olan "expense" satırı). */
  const hareketBul = async ad => {
    if (!String(ad ?? "").endsWith(":k")) return ids.hareket[ad];
    const odeme = ids.hareket[String(ad).slice(0, -2)];
    const r = await api("GET", `/api/workspace/accounts/${ids.cari[odeme?.cari]}`);
    const e = (r.data?.entries || []).find(x => x.source === "expense" && x.sourceId === odeme?.id);
    if (!e) hatalar.push(`${ad}: karşılık satırı cari kartında bulunamadı`);
    return e ? { cari: odeme.cari, id: e.id } : undefined;
  };
  const giderHareketi = ad => String(ad ?? "").endsWith(":k") || giderli.has(String(ad));
''')
# 3) adım döngüsündeki işaret
kes('      if (a.id != null) sira[a.id] = no;\n      if (goMu(a)) {', '      switch (a.islem) {\n        case "tablo_yukle"', '')
d('for (const [no, a] of senaryo.adimlar.entries()) {\n      const t = a.tarih || senaryo.bugun;', 'for (const a of senaryo.adimlar) {\n      const t = a.tarih || senaryo.bugun;')
# 4) ödeme: kutu
d('''note: a.id, ...(a.fatura ? { invoiceId: ids.fatura[a.fatura] } : {}), ...("vade" in a ? { dueDate: a.vade } : {}) });
          durum(a, r);
          if (r.status === 200) await hareketKaydet(a.id, a.cari, e => e.note === a.id);
          break;
        }
        case "hareket_sil": {
          const h = ids.hareket[a.hareket];''', '''note: a.id, ...(a.fatura ? { invoiceId: ids.fatura[a.fatura] } : {}), ...("vade" in a ? { dueDate: a.vade } : {}),
            ...(a.gider === true ? { expense: true, ...(await giderKodu(a.giderTuru)) } : {}) });
          durum(a, r);
          if (a.gider === true) giderNeden(a, r);
          // Karşılık satırı ödemenin açıklamasını taşır: kimlik, ödemenin kendi satırından (kaynağı "expense" olmayan)
          if (r.status === 200) await hareketKaydet(a.id, a.cari, e => e.note === a.id && e.source !== "expense");
          if (r.status === 200 && a.gider === true) giderli.add(String(a.id));
          break;
        }
        case "odeme_duzenle": {
          const h = ids.hareket[a.odeme];
          const govde = { ...("tutar" in a ? { amount: tlMetin(kurusOf(a.tutar)) } : {}), ...("tarih" in a ? { date: a.tarih } : {}), ...("cari" in a ? { accountId: ids.cari[a.cari] } : {}),
            ...("gider" in a ? { expense: a.gider, ...(a.gider ? await giderKodu(a.giderTuru) : {}) } : {}), cashForce: true };
          const r = await api("PUT", `/api/workspace/accounts/${ids.cari[h?.cari]}/entries/${h?.id}`, govde);
          durum(a, r);
          giderNeden(a, r);
          if (r.status === 200 && "cari" in a) h.cari = a.cari; // satır yeni carinin kartında okunur
          if (r.status === 200 && "gider" in a) giderli[a.gider ? "add" : "delete"](String(a.odeme));
          break;
        }
        case "karsiligini_yaz": {
          const adaylar = (await api("GET", "/api/workspace/accounts/expense-candidates")).data;
          const ad = Object.fromEntries(a.odemeler.map(x => [ids.hareket[x]?.id, x]));
          const items = [];
          for (const x of a.odemeler) {
            // Adayda yoksa kalanı 0 gönderilir: neden programın "yazılamayanlar"ından okunur (tahmin edilmez)
            const aday = (adaylar?.items || []).find(y => y.entryId === ids.hareket[x]?.id);
            items.push({ entryId: ids.hareket[x]?.id, amount: tlMetin(aday ? kurus(aday.amount) : 0), ...(await giderKodu(a.giderTuru)) });
          }
          const r = await api("POST", "/api/workspace/accounts/expense-offsets", { items });
          durum(a, r);
          if (r.status === 200) {
            const yazilan = (r.data?.written || []).map(x => ad[x.entryId] ?? `?${x.entryId}`).sort();
            P[`adim:${a.id}:yazilan`] = yazilan;
            for (const x of yazilan) giderli.add(x);
            for (const x of r.data?.skipped || []) P[`adim:${a.id}:yazilamayan:${ad[x.entryId] ?? `?${x.entryId}`}`] = { locked: "kilit" }[x.code] ?? `kod:${x.code}`;
          }
          break;
        }
        case "hareket_sil": {
          const h = await hareketBul(a.hareket);''')
d('''          durum(a, r);
          nedenYaz(a, r); // SE2: BM-252-YA-1 / -2 (d73 e3s)''', '''          durum(a, r);
          (giderHareketi(a.hareket) ? giderNeden : nedenYaz)(a, r); // SE2: BM-252-YA-1 / -2 (d73 e3s)''')
d('''          const kalem = await copBul("account-entry", h?.id);
          durum(a, await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `account-entry:${h?.id}`, cashForce: true }));
          break;''', '''          const kalem = await copBul("account-entry", h?.id);
          const r = await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `account-entry:${h?.id}`, cashForce: true });
          durum(a, r);
          if (giderHareketi(a.hareket)) giderNeden(a, r);
          break;''')
d('''          // Düzenle: yalnız adımda verilen alanlar gönderilir (kısmi PUT — test çağrı satırları); verilmeyen alanların korunması K6.4
          const h = ids.hareket[a.hareket];''', '''          // Düzenle: yalnız adımda verilen alanlar gönderilir (kısmi PUT — test çağrı satırları); verilmeyen alanların korunması K6.4
          const h = await hareketBul(a.hareket);''')
d('''          nedenYaz(a, r); // SE2: BM-252-YA-1 / -2 (d73 e4e)''', '''          (giderHareketi(a.hareket) ? giderNeden : nedenYaz)(a, r); // SE2: BM-252-YA-1 / -2 (d73 e4e)''')
# 5) çıktı ve paketleme
d(', go: { adimlar: [...goAdimlar].map(([id, islem]) => ({ id, islem })), ilk: goIlk, sira } };', ' };')
kes('  if (f.go) return { paket: GO_PAKET, not: f.go };', '  const metin = `${f.kural ?? ""}')
kes('// 2.5.2 SE2 — GÖ işareti farka (yalnız etiket;', 'const anahtarSirali = o =>') if "// 2.5.2 SE2 — GÖ işareti farka" in t else None
kes('const anahtarSirali = o =>', '\nconst GECERSIZ_DENETIM = []')
d('gunluk, ham, go } = await kos(senaryo);', 'gunluk, ham } = await kos(senaryo);')
kes('  goIsaretle(tumFarklar, go);\n', '  // 2.4.6 kararıyla DEĞİŞEN beklenti')
kes('  if (go.adimlar.length) console.log(', '  for (const f of farklar) console.log(')
d('${f.go ? ` · GÖ: ${f.go}` : ""}', '')
kes('console.log(`\\n${GO_ISARET} (se2-rapor.md §1)', 'const yapimDagilimi')
open(p, "w", encoding="utf-8").write(t)
print("kalan GÖ izi:", [m for m in re.findall(r"\bgo[A-Z]\w+|GO_\w+|\bsira\[|f\.go\b", t)][:10])

# 6) cari türü: "diger" (Gider Ödemesi yalnız Tedarikçi ve Diğer'de)
t = open(p, encoding="utf-8").read()
d('type: a.tur === "tedarikci" ? "supplier" : "customer", phone: a.tel', 'type: { tedarikci: "supplier", diger: "other" }[a.tur] ?? "customer", phone: a.tel')
t = t.replace(", goIsareti: goHepsi", ""); open(p, "w", encoding="utf-8").write(t)
