// kabul-*.mjs ortak düzeneği (2.5.5 `go`): hücre çizelgesi (ortak metin §6) ve programın KENDİ API'siyle veri. Beklenen sayı burada YOK. Ağaç yolu yalnız process.env.KOK.
import path from "node:path";
import { pathToFileURL } from "node:url";

if (!process.env.KOK) throw new Error("KOK (program kökü) verilmeli");
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const kok = dosya => import(pathToFileURL(path.join(process.env.KOK, dosya)).href);
export const kurus = value => Math.round((Number(value) || 0) * 100);
/** Kuruş → "9.000" / "300,50" (eksi işaretli: − bizim borcumuz, + carinin borcu). */
export const tl = minor => `${minor < 0 ? "-" : ""}${Math.floor(Math.abs(minor) / 100).toString().replace(/\B(?=(\d{3})+$)/g, ".")}${Math.abs(minor) % 100 ? `,${String(Math.abs(minor) % 100).padStart(2, "0")}` : ""}`;
/** "3.600,00 TL" → kuruş. */
export const hucreKurus = text => kurus(String(text ?? "").replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, ""));

export function cizelge(bugunTutmaz) {
  const sonuc = [];
  const tek = metin => String(metin).replace(/\s+/g, " ").replace(/\|/g, "/").trim();
  return {
    async hucre(no, ad, beklenen, fn) {
      let satir;
      try {
        const gorulen = String(await fn());
        const durum = gorulen === beklenen ? "TUTTU" : "TUTMADI";
        satir = { no, durum };
        console.log(`${no} | ${ad} | beklenen ${tek(beklenen)} | görülen ${tek(gorulen)} | ${durum}`);
      } catch (error) {
        satir = { no, durum: "HATA" };
        console.log(`${no} | ${ad} | beklenen ${tek(beklenen)} | görülen HATA: ${tek(error?.message || error).slice(0, 300)} | TUTMADI`);
      }
      sonuc.push(satir);
      return satir.durum === "TUTTU";
    },
    bitir() {
      const say = durum => sonuc.filter(item => item.durum === durum).length;
      const kirmizi = sonuc.filter(item => item.durum !== "TUTTU").map(item => item.no);
      let cikis = kirmizi.length ? 1 : 0;
      if (process.argv.includes("--bugun")) {
        const fazla = kirmizi.filter(no => !bugunTutmaz.includes(no));
        const eksik = bugunTutmaz.filter(no => !kirmizi.includes(no));
        console.log(`--bugun: ${fazla.length || eksik.length ? `listeden FARKLI — beklenmeyen kırmızı: ${fazla.join(" ") || "yok"}; yeşile dönen: ${eksik.join(" ") || "yok"}` : `BUGUN_TUTMAZ ile birebir (${kirmizi.length} hücre)`}`);
        cikis = fazla.length || eksik.length ? 1 : 0;
      }
      console.log(`hücre ${sonuc.length} · tuttu ${say("TUTTU")} · tutmadı ${say("TUTMADI")} · hata ${say("HATA")}`);
      return cikis;
    },
  };
}

/** Bir şirket dosyasının işlemleri. api: apiOf biçimi ({status, data, code, error}); w: adres. */
export function islem(api, store, w = url => `/api/workspace/${url}`) {
  let no = 0;
  const ok = async (ad, istek) => {
    const res = await istek;
    if (!(res.status >= 200 && res.status < 300)) throw new Error(`${ad}: ${res.status} ${res.code || ""} ${res.error || JSON.stringify(res.data).slice(0, 200)}`);
    return res.data;
  };
  const p = {
    api, ok, w,
    cari: async (name, type = "other", ek = {}) => {
      no += 1;
      return (await ok("cari", api.post(w("accounts"), { name, type, phone: "0500 111 22 33", registeredOn: "2026-01-01", ...ek }))).id;
    },
    /** Ham hareket isteği (yanıtı okuyan hücreler için). */
    ham: (C, body) => api.post(w(`accounts/${C}/entries`), { method: "cash", similarOk: true, cashForce: true, note: "", ...body, amount: String(body.amount) }),
    yaz: (C, kind, amount, date, ek = {}) => ok(`${kind} ${amount}`, p.ham(C, { kind, amount, date, ...ek })),
    alacak: (C, amount, date, ek) => p.yaz(C, "credit", amount, date, ek),
    borc: (C, amount, date, ek) => p.yaz(C, "debt", amount, date, ek),
    ode: (C, amount, date, ek) => p.yaz(C, "out", amount, date, ek),
    /** Gider Ödemesi: kutu işaretli Ödeme (sözleşme §3). */
    gider: (C, amount, date, code = "rent", ek = {}) => p.ode(C, amount, date, { expense: true, expenseCode: code, ...ek }),
    alis: async (C, amount, date, ek = {}) => (await ok("alış faturası", api.post(w("invoices"), { kind: "purchase", accountId: C, issueDate: date, number: `AL-${++no}`, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0, ...(ek.satir || {}) }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }))).id,
    satis: async (C, amount, date) => (await ok("satış faturası", api.post(w("invoices"), { kind: "sale", accountId: C, issueDate: date, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }))).id,
    faturaKalan: async id => tl(kurus((await ok("fatura", api.get(w(`invoices/${id}`)))).open)),
    cek: (C, amount, date, vade = "2026-12-31") => ok("verilen çek", api.post(w("cheques"), { direction: "out", instrument: "cheque", accountId: C, amount: String(amount), issueDate: date, dueDate: vade, serialNo: `V-${++no}`, force: true })),
    kart: C => ok("cari kartı", api.get(w(`accounts/${C}`))),
    bakiye: async C => tl(kurus((await p.kart(C)).totals.balance)),
    /** Carinin elle girilmiş son Ödeme hareketi. */
    odeme: async (C, sira = -1) => {
      const satirlar = (await p.kart(C)).entries.filter(e => e.kind === "out" && !e.source).sort((a, b) => (a.date < b.date ? -1 : 1));
      const satir = satirlar.at(sira);
      if (!satir) throw new Error("ödeme satırı yok");
      return satir;
    },
    /** Carinin ilk çıkış satırının kimliği (çekle ödeme dahil: ekstre satırından). */
    cikis: async C => {
      const satir = (await p.kart(C)).ledger.find(l => l.kind === "out" || l.origin === "cheque");
      if (!satir) throw new Error("çıkış satırı yok");
      return satir.id;
    },
    /** Karşılık satırları: ekstrede kaynağı gider karşılığı olan alacaklar — "9.000 (16.10)" listesi. */
    karsilik: async C => (await p.kart(C)).ledger.filter(l => l.origin === "expense" || /^Gider Karşılığı/.test(l.label || "")).map(l => `${tl(kurus(l.credit) - kurus(l.debit))} (${l.date.slice(8)}.${l.date.slice(5, 7)})`).join(" + ") || "yok",
    /** Özet: bakiye · karşılık(lar). */
    ozet: async C => `bakiye ${await p.bakiye(C)} · karşılık ${await p.karsilik(C)}`,
    /** Carinin açık vade kalemleri (Vade Takip › Tüm Açık): "Etiket tutar (gün.ay)". */
    kalemler: async (C, { etiket = false, yon = "" } = {}) => {
      const r = await ok("Vade Takip", api.get(w(`overview/vade-takip?preset=open${yon ? `&direction=${yon}` : ""}`)));
      return r.rows.filter(row => row.ref?.id === C || row.accountId === C).map(row => `${etiket ? `${row.label} ` : row.direction === "out" ? "biz " : "cari "}${tl(kurus(row.amount))} (${row.date.slice(8)}.${row.date.slice(5, 7)})`).sort().join(" + ") || "yok";
    },
    duzelt: (C, id, body) => api.put(w(`accounts/${C}/entries/${id}`), { similarOk: true, cashForce: true, ...body }),
    duzeltOk: async (C, id, body) => ok("düzelt", p.duzelt(C, id, body)),
    sil: (C, id) => api.del(w(`accounts/${C}/entries/${id}?cashForce=1`)),
    cop: async () => (await ok("Silinenler", api.get(w("../admin/trash").replace("/workspace/../", "/")))),
    geriAl: async id => ok("geri al", api.post(w("../admin/trash/restore").replace("/workspace/../", "/"), { id })),
    aday: C => api.get(w(`accounts/expense-candidates${C ? `?entryId=${encodeURIComponent(C)}` : ""}`)),
    /** Karşılığını Yaz (toplu ya da tek): kimlikler → yanıt. kalan: ekranın gösterdiği (adaylardan). */
    karsiliginiYaz: async (idler, { code = "rent", kalan = null, baslik = null } = {}) => {
      const adaylar = await ok("karşılığı girilmemiş ödemeler", p.aday(""));
      const items = idler.map(id => ({ entryId: id, amount: kalan ?? adaylar.items.find(item => item.entryId === id)?.amount ?? 0, expenseCode: code }));
      const url = w("accounts/expense-offsets");
      if (!baslik) return api.post(url, { items });
      const res = await api.client.post(url, { items }, { "x-hof-request": baslik });
      return { status: res.status, data: res.data?.ok === true ? res.data.data : res.data, code: res.data?.code, error: res.data?.error };
    },
    /** Yanıt özeti: "409 expense-linked" ya da "200". */
    kod: res => `${res.status}${res.code ? ` ${res.code}` : ""}`,
    kilit: gun => ok("Dönem Kilidi", api.put(w("../admin/period-lock").replace("/workspace/../", "/"), { lockedUntil: gun, force: true })),
    mutabakat: async () => {
      const sonuc = await ok("Mutabakat Testi", api.get(w("ledger/integrity")));
      return sonuc.ok === true ? "tamam" : `BOZUK ${JSON.stringify(sonuc.checks.filter(c => c.ok === false)).slice(0, 200)}`;
    },
    store,
  };
  return p;
}
