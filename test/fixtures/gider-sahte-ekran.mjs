// 2.5.5 go-ekran — ekran senaryolarının SAHTE SUNUCU katmanı (yalnız GIDER_SAHTE=1): tarayıcının istekleri gerçek sunucuya gider, Gider Ödemesi sözleşmesinin
// (docs/devir/2.5.5-DEVAM/go-sozlesme.md §3–§7, §9, §10) alanları ve yanıtları burada eklenir; retler fixtures/gider-sahte-sunucu.mjs'ten. Karşılık gerçek bir Alacak Yaz satırı olarak
// yazılır (bakiye ve vade kalemi programın kendi hesabından). Sunucu bu alanları tanıyınca senaryo GIDER_SAHTE'siz, gerçek sunucuyla koşar. Rapor dosyaları (PDF / Excel) ve defter
// hesapları (611, 770) burada taklit EDİLMEZ.
import { GIDER_TURLERI, degersizSorusu, giderReddi, hata, turAdi } from "./gider-sahte-sunucu.mjs";

const W = "/api/workspace/accounts";
const kurus = value => Math.round(Number(value) * 100);
const sayi = value => {
  let raw = String(value ?? "").replace(/[₺\s]/g, "");
  if (raw.includes(",")) raw = raw.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, "");
  return Number(raw);
};
const REASONS = {
  devir: "Bu ödeme devredilen yılın kaydı: karşılığını o yıla yazmak için Yönetim › Yıl Sonu Devri'nde Devri Yenile'yi kullanın; bu yılın gideriyse Alacak Yaz ile girin.", customer: "Müşteri carisi: gider karşılığı yalnız Tedarikçi ve Diğer türlü caride yazılır.", cheque: "Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin.",
  linked: "Bu ödeme bir faturaya bağlı; fazlası giderse Kapatılacak Fatura'yı Otomatik yapıp yeniden deneyin.", pos: "POS İadesi gider ödemesi değildir.", closed: "Bu ödemenin karşılığı girilmiş ya da ödeme kapanmış.",
};

/** api: yöneticinin API istemcisi (gövdeyi açan); store: veri tabanı (salt okunur kullanılır); bugun: sunucunun günü; kilit: () => dönem kilidi günü. bagla(context) Playwright bağlamına takar. */
export function sahteKur({ api, store, bugun, kilit = () => "" }) {
  const isaret = new Map(); // ödeme → { code, open, offsetId, amount }
  const varsayilan = new Map(); // cari → kod
  const neden = new Map(); // Alacak Yaz satırı → "discount"
  const istekler = [];
  const al = async (label, promise) => {
    const res = await promise;
    if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
    return res.data?.data ?? res.data;
  };
  const cariOf = id => store.get("SELECT id, name, type, ref_no AS refNo FROM accounts WHERE id = ?", id);
  const satir = id => store.get("SELECT id, account_id AS accountId, kind, source, amount, date, note, method, invoice_id AS invoiceId, refund_of AS refundOf FROM account_entries WHERE id = ?", id);
  // Günün sonundaki açık borcumuz: (alacak + tahsilat) − (borç + ödeme), eksi ise 0.
  const acikBorc = (accountId, date) => {
    const net = store.all("SELECT kind, amount FROM account_entries WHERE account_id = ? AND date <= ?", accountId, date).reduce((sum, row) => sum + (["credit", "in"].includes(row.kind) ? 1 : -1) * kurus(row.amount), 0);
    return Math.max(0, net) / 100;
  };
  const odemeMi = row => row?.kind === "out" || row?.source === "cheque";
  const kalemler = async () => (await al("takvim", api.get("/api/workspace/dues"))).items.filter(item => item.source === "account" && item.direction === "in" && odemeMi(satir(item.entryId)));
  const avansMi = item => item.source === "account" && item.direction === "in" && odemeMi(satir(item.entryId)) && cariOf(satir(item.entryId).accountId).type !== "customer";
  const kalan = async entryId => (await kalemler()).find(item => item.entryId === entryId)?.amount || 0;
  const isaretle = item => (avansMi(item) ? { ...item, avans: true, label: "Verilen Avans (Karşılığı Girilmedi)" } : item);

  async function kart(id, ham = null) {
    const data = ham || (await al("kart", api.get(`${W}/${id}`)));
    const avanslar = new Map((await kalemler()).filter(item => item.accountId === id && avansMi(item)).map(item => [item.entryId, item.amount]));
    const karsilik = new Map([...isaret].filter(([, item]) => item.offsetId).map(([odeme, item]) => [item.offsetId, { odeme, ...item }]));
    data.expenseDefault = varsayilan.get(id) || "";
    data.expenseTypes = data.type === "customer" ? [] : GIDER_TURLERI;
    data.entries = data.entries.map(entry => {
      const bag = karsilik.get(entry.id);
      if (bag) return { ...entry, source: "expense", sourceId: bag.odeme, glReason: bag.code, editable: false };
      const mark = isaret.get(entry.id);
      return { ...entry, glReason: mark?.code || neden.get(entry.id) || "", ...(mark ? { expense: { code: mark.code, label: turAdi(mark.code), amount: mark.amount, open: mark.open } } : {}), ...(entry.source === "" && avanslar.has(entry.id) ? { avansLeft: avanslar.get(entry.id) } : {}) };
    });
    data.ledger = data.ledger.map(line => (karsilik.has(line.id) ? { ...line, origin: "expense", sourceId: karsilik.get(line.id).odeme, label: `Gider Karşılığı · ${turAdi(karsilik.get(line.id).code)}` } : line));
    return data;
  }
  const karsilikYaz = async (odeme, code, tutar, open) => {
    const row = satir(odeme);
    const offsetId = tutar > 0 ? (await al("karşılık", api.post(`${W}/${row.accountId}/entries`, { kind: "credit", amount: String(tutar).replace(".", ","), date: row.date }))).entryId : "";
    isaret.set(odeme, { code, open, offsetId, amount: tutar });
  };
  const karsilikSil = async odeme => {
    const mark = isaret.get(odeme);
    if (mark?.offsetId) await al("karşılık sil", api.del(`${W}/${satir(odeme).accountId}/entries/${mark.offsetId}`));
    isaret.delete(odeme);
  };
  const yanit = (route, status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(status === 200 ? { ok: true, data: body } : { ok: false, ...body }) });
  const ret = (route, { status, ...body }) => yanit(route, status, body);
  /** Gövdeden sözleşmenin yeni alanlarını ayırıp gerçek sunucuya iletir. */
  const ilet = async (route, body) => {
    const { expense, expenseCode, expenseDefault, reason, writeOffOk, ...eski } = body;
    const res = await route.fetch({ postData: JSON.stringify(eski) });
    return { status: res.status(), json: await res.json() };
  };
  const aday = async item => {
    const row = satir(item.entryId);
    const cari = cariOf(row.accountId);
    const kapali = kilit() && row.date <= kilit();
    const code = cari.type === "customer" ? "customer" : row.source === "cheque" ? "cheque" : kapali ? "locked" : row.invoiceId ? "linked" : !(item.amount > 0) ? "closed" : "";
    return { entryId: item.entryId, accountId: cari.id, accountName: cari.name, refNo: String(cari.refNo || ""), date: row.date, note: row.note || "", amount: item.amount, entryAmount: row.amount, expenseCode: isaret.get(item.entryId)?.code || varsayilan.get(cari.id) || "other", code, reason: code === "locked" ? `Dönem kilitli (${kilit().split("-").reverse().join(".")}'ya kadar) — önce Dönem Kilidi'ni kaldırın` : REASONS[code] || "" };
  };

  const bagla = context => context.route(url => /^\/api\/(workspace\/(accounts|dues|overview\/vade-takip)|mobil\/accounts)(\/|$)/.test(url.pathname), async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const body = method === "GET" ? null : request.postDataJSON?.() || {};
    const yol = url.pathname;
    if (method !== "GET") istekler.push({ method, yol, body, kimlik: request.headers()["x-hof-request"] || "" });
    try {
      if (yol === "/api/workspace/dues" && method === "GET") {
        const res = await route.fetch();
        const json = await res.json();
        if (json.data?.items) json.data.items = json.data.items.map(isaretle); // { unchanged } yanıtında liste yok
        return route.fulfill({ response: res, json });
      }
      if (yol === "/api/workspace/overview/vade-takip") {
        const avans = url.searchParams.get("direction") === "avans";
        if (avans) url.searchParams.set("direction", "in");
        const res = await route.fetch({ url: String(url) });
        const json = await res.json();
        json.data.rows = json.data.rows.map(isaretle).filter(row => !avans || row.avans);
        if (avans) {
          const toplam = json.data.rows.reduce((sum, row) => sum + kurus(row.amount), 0) / 100;
          Object.assign(json.data, { direction: "avans", rowTotal: json.data.rows.length, doubtful: null, dormant: [] });
          json.data.totals.in.total = { amount: toplam, count: json.data.rows.length };
          json.data.totals.net = toplam;
        }
        return route.fulfill({ response: res, json });
      }
      if (yol === `${W}/expense-candidates`) {
        const tek = url.searchParams.get("entryId");
        const acik = await kalemler();
        const secilen = tek ? (satir(tek) ? [acik.find(item => item.entryId === tek) || { entryId: tek, amount: 0 }] : []) : acik.filter(item => avansMi(item) || cariOf(satir(item.entryId).accountId).type === "customer");
        const items = (await Promise.all(secilen.map(aday))).sort((a, b) => (a.date < b.date ? -1 : 1));
        return yanit(route, 200, { types: GIDER_TURLERI, items, total: items.filter(item => !item.code).reduce((sum, item) => sum + item.amount, 0) });
      }
      if (yol === `${W}/expense-offsets` && method === "POST") {
        const written = [];
        const skipped = [];
        for (const item of body.items) {
          if (!satir(item.entryId) || kurus(await kalan(item.entryId)) !== kurus(item.amount)) return ret(route, hata("expense-stale"));
          if (!turAdi(item.expenseCode)) return ret(route, hata("expense-code-invalid"));
          const bilgi = await aday(item);
          if (bilgi.code) skipped.push({ entryId: item.entryId, code: bilgi.code, reason: bilgi.reason });
          else written.push(item);
        }
        for (const item of written) await karsilikYaz(item.entryId, item.expenseCode, item.amount, satir(item.entryId).amount - item.amount);
        return yanit(route, 200, { written: written.map(item => ({ entryId: item.entryId, accountId: satir(item.entryId).accountId, amount: item.amount })), skipped, total: written.reduce((sum, item) => sum + item.amount, 0) });
      }
      const [, mobil, id, alt = "", entryId = ""] = yol.match(/^\/api\/(workspace|mobil)\/accounts\/([^/]+)(?:\/(entries|odeme|open-payable)(?:\/([^/]+))?)?$/) || [];
      if (!id || !cariOf(id)) return route.continue();
      if (alt === "open-payable") return yanit(route, 200, { date: url.searchParams.get("date"), open: acikBorc(id, url.searchParams.get("date")) });
      if (method === "GET" && !alt) {
        const res = await route.fetch();
        const json = await res.json();
        if (json.ok) json.data = json.data.entries && json.data.ledger ? await kart(id, json.data) : json.data;
        return route.fulfill({ response: res, json });
      }
      if (method === "DELETE" && alt === "entries") {
        await karsilikSil(entryId);
        const res = await route.fetch();
        const json = await res.json();
        if (json.ok) json.data = await kart(id);
        return route.fulfill({ response: res, json });
      }
      if ((alt === "entries" && ["POST", "PUT"].includes(method)) || (alt === "odeme" && method === "POST")) {
        const cari = cariOf(id);
        const mark = isaret.get(entryId) || null;
        const istek = alt === "odeme" ? { ...body, kind: "out", date: bugun } : body;
        if (mobil === "mobil" && "expenseDefault" in body) return ret(route, { status: 400, code: "mobile-field", error: "Bu alan mobil kayıtta kullanılmaz (expenseDefault)." });
        const red = giderReddi(istek, { type: cari.type, marked: mark });
        if (red) return ret(route, red);
        const tutar = sayi(istek.amount);
        if (method === "POST" && istek.kind === "credit" && cari.type === "customer" && !body.writeOffOk && store.get("SELECT 1 AS var FROM account_entries WHERE account_id = ? AND source = 'doubtful'", id)) {
          const sonuc = acikBorc(id, "9999-12-31") || -(await al("kart", api.get(`${W}/${id}`))).totals.balance;
          if (sonuc + tutar > 0.004) return ret(route, degersizSorusu(Math.round((sonuc + tutar) * 100) / 100));
        }
        const acik = method === "POST" && istek.kind === "out" ? acikBorc(id, istek.date) : 0;
        if (mark && body.expense === false) await karsilikSil(entryId);
        const { status, json } = await ilet(route, body);
        if (status !== 200 || json.data?.replayed) return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
        const yeni = entryId || json.data.entryId;
        if (body.reason !== undefined) neden.set(yeni, body.reason);
        if (body.expense === true || (mark && body.expense !== false)) {
          const code = body.expenseCode || mark?.code || "other";
          const open = mark ? mark.open : method === "POST" ? Math.min(tutar, acik) : tutar - (await kalan(yeni));
          const fark = Math.max(0, kurus(tutar) - kurus(open)) / 100;
          if (!mark || kurus(mark.amount) !== kurus(fark) || satir(yeni).date !== satir(mark.offsetId)?.date) {
            if (mark) await karsilikSil(yeni);
            await karsilikYaz(yeni, code, fark, open);
          } else mark.code = code;
        }
        if (body.expense !== undefined && body.expenseDefault !== undefined) body.expenseDefault ? varsayilan.set(id, body.expenseCode || "other") : varsayilan.delete(id);
        if (alt === "odeme") {
          json.data.account.balance = (await al("kart", api.get(`${W}/${id}`))).totals.balance;
          return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
        }
        const son = await kart(id);
        const yazilan = isaret.get(yeni);
        return yanit(route, 200, { ...son, entryId: json.data.entryId || yeni, ...(yazilan ? { expenseWritten: { amount: yazilan.amount, open: yazilan.open } } : {}) });
      }
      return route.continue();
    } catch (error) {
      if (/closed|Target page|been closed|disposed/i.test(String(error?.message))) return undefined;
      console.log(`  [sahte sunucu] ${method} ${yol}: ${error.message}`);
      return yanit(route, 500, { error: `Sahte sunucu: ${error.message}` }).catch(() => null);
    }
  });
  return { bagla, istekler, varsayilan, isaret };
}
