// DestekOfis Mobil — kayıt girişi (2.4.7 M5): cari kartından Tahsilat Gir / Ödeme Gir (taksit kartına tahsilat dahil), stok kartından Stok Girişi.
// Kayıt programın masaüstüyle AYNI ucundan yazılır (server/lib/mobile-write.mjs): para kuralları (FIFO, Kasa / banka eksi bakiye, Benzer İşlem, taksit kartı
// K8, dönem kilidi) sunucuda; telefon yalnız formu, soruları ve sonucu belirsiz isteği gösterir. Kullanıcı kararları (S1–S8, docs/2.4.7-IS-LISTESI.md):
//   - Kapatılacak Fatura seçilmez (en eski açık borç kapanır; bilgi notu); çek / senet yok; taksit kartına tahsilat var; stokta yalnız giriş.
//   - "Yine de Kaydet", Benzer İşlem onayı ve "Fazlasını Avans Yaz" masaüstündeki soruyla ve yetkiyle (sunucu sorar; telefon aynı istek kimliğiyle onaylayıp gönderir).
//   - Tarih gönderilmez: kayıt ofis sunucusunun bugününe yazılır.
//   - İstek kimliği form açılınca üretilir; bağlantı koparsa AYNI kimlikle yeniden gönderilir (ikinci kayıt açılmaz); 24 saati geçen belirsiz istek yeniden
//     gönderilmez (yazma-bekleyen.js). Sunucu kapalıyken kayıt kuyruğa alınmaz.
import { BEKLEYEN_ANAHTARI, RESEND_HOURS, createBekleyenler, yenidenGonderilebilir } from "./yazma-bekleyen.js";

const API = "/api/mobil";
// Masaüstü formlarının soruları (hof-cari / hof-plans): Kasa / banka eksi bakiye Uyar → "Yine de Kaydet"; Benzer İşlem → "Yine de Kaydet"; taksit kartının
// kalanını aşan ya da ödenmiş karta tahsilat → "Fazlasını Avans Yaz" (yalnız plans.manage; masaüstünde de yalnız yetkiliye sorulur).
const QUESTIONS = { "cash-negative": "cashForce", "bank-similar": "similarOk", "plan-overpay": "overpay", "plan-paid": "overpay" };
const CONFIRM_TEXT = { cashForce: "Yine de Kaydet", similarOk: "Yine de Kaydet", overpay: "Fazlasını Avans Yaz" };
let ctx = null;
let storage = null;
try {
  storage = window.localStorage;
} catch {
  storage = null;
}
const bekleyenler = createBekleyenler(storage);

/** app.js bağlar: { state, path, safe, money, toast, detail, refreshRows, recordChanged, loggedOut, serverState }. */
export function initYazma(context) {
  ctx = context;
  renderPending();
  window.addEventListener("storage", otherTabFinished);
}

// 2.5.8 (T2-65): aynı telefonun öbür sekmesinde kayıt bitince (bekleyenlerden düşünce; "storage" yalnız öbür sekmelere gelir) bu sekmedeki rakamlar da okunur. Açık form durur.
const recordsIn = text => {
  try {
    const list = JSON.parse(text || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};
function otherTabFinished(event) {
  if (event.key !== BEKLEYEN_ANAHTARI) return;
  const waiting = new Set(recordsIn(event.newValue).map(item => item.requestId));
  const finished = recordsIn(event.oldValue).filter(item => !waiting.has(item.requestId));
  if (!finished.length) return;
  renderPending();
  for (const record of finished.filter(item => item.company === ctx.state.company)) {
    touch(record);
    ctx.recordChanged?.(record.kind, record.accountId);
  }
}

// Telefonun girdiği tutar tek biçime çevrilir ("1.250,50" / "1250.50" / "1250,5" → "1250,50"): sunucu yalnız "1234,56" biçimini kabul eder (biçim dışı yuvarlanmaz).
export function tutarMetni(input) {
  let raw = String(input ?? "").replace(/[\s₺]/g, "").replace(/tl$/i, "");
  if (!raw) return "";
  if (raw.includes(",")) raw = raw.replace(/\./g, "");
  else if (/^\d+\.\d{1,2}$/.test(raw)) raw = raw.replace(".", ",");
  else raw = raw.replace(/\./g, "");
  return /^\d{1,13}(,\d{1,2})?$/.test(raw) ? raw : null;
}

const rights = () => ctx?.state?.writes || {};
const companyPath = path => ctx.path(path);
function makeRequestId() {
  if (window.crypto?.randomUUID) return crypto.randomUUID();
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 12)}`;
}

// ---------- Cari ve stok kartına düğmeler ----------
/** detail() sonrası app.js çağırır: kind accounts | stock, data kartın yanıtı. */
export function decorateDetail(kind, id, data) {
  if (!ctx || !ctx.state.writesEnabled) return;
  const card = document.querySelector("#content .split-detail .card");
  if (!card) return;
  let bar = card.querySelector(".detail-actions");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "detail-actions";
    card.append(bar);
  }
  const obj = data?.account || data?.item || data || {};
  const name = obj.name || "";
  const buttons = [];
  if (kind === "accounts") {
    const plans = (Array.isArray(data?.plans) ? data.plans : []).filter(plan => plan.status === "active" && Number(plan.totals?.remaining) > 0);
    if (rights().tahsilat || (rights().taksit && plans.length)) buttons.push(["tahsilat", "Tahsilat Gir", "primary"]);
    if (rights().odeme) buttons.push(["odeme", "Ödeme Gir", ""]);
    const balance = Number(typeof obj.balance === "number" ? obj.balance : obj.totals?.balance) || 0;
    bar.prepend(...buttons.map(([action, label, cls]) => button(label, cls, () => openForm(action, { id, name, plans, balance, type: obj.type || "", expenseDefault: obj.expenseDefault || "", expenseTypes: obj.expenseTypes || [] }))));
  } else if (kind === "stock" && rights().stok && obj.kind !== "service") {
    bar.prepend(button("Stok Girişi", "primary", () => openForm("stok", { id, name, unit: obj.unit || "" })));
  }
}
function button(label, cls, onClick) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = `btn ${cls}`.trim();
  el.dataset.yazma = label;
  el.textContent = label;
  el.addEventListener("click", onClick);
  return el;
}

// ---------- Form ----------
async function choices() {
  try {
    const res = await fetch(API + companyPath("/bank/choices"), { credentials: "same-origin", cache: "no-store", headers: { "x-requested-with": "DestekOfisMobile" } });
    const data = await res.json();
    return res.ok && data.ok ? data.data : null;
  } catch {
    return null;
  }
}
const optionsOf = (list, ids) => (ids || []).map(id => list.find(item => item.id === id)).filter(Boolean);

// 2.4.7 gezinti D7 (kullanıcı kararı 29.10.2026 "Boş gelsin, seçtirsin"): carinin açık taksit kartı varsa Tahsilat Yeri boş gelir; kullanıcı
// "Taksit Kartı …" ya da "Cari Hesabına (En Eski Borç)" seçmeden kaydedilmez. Taksit kartı yoksa seçici yoktur (tahsilat carinin hesabına).
const TARGET_NONE = "";
const TARGET_ACCOUNT = "cari";
// 2.4.7 gezinti D3: bilgi notu seçilen işleme ve Tahsilat Yeri'ne uyar (masaüstü hof-accounts.js FIFO notu ve hof-plans.js taksit formu): en eski açık
// borcu kapatma notu yalnız o tarafta açık borç varken — Tahsilat carinin borcunu (bakiye borçlu), Ödeme bizim borcumuzu (bakiye alacaklı) kapatır.
export function bilgiNotu({ stock, pay, target, balance, avans, gider = false }) {
  const day = " Kayıt bugünün tarihiyle (ofis sunucusunun günü) yazılır.";
  if (stock) return "Mobilde yalnız stok girişi yapılır; çıkış ve satış masaüstünden girilir." + day;
  if (pay && gider) return "Açık borcunuz varsa önce o kapanır, kalanı gider yazılır." + day;
  if (pay) return (Number(balance) < -0.005 ? "Ödeme carinin en eski açık borcunu kapatır; fatura seçilmez." : "Ödeme carinin hesabına Borç olarak yazılır; fatura seçilmez.") + day;
  if (target === TARGET_NONE) return "Tahsilat Yeri'ni seçin: taksit kartına mı, carinin hesabına mı yazılacak?" + day;
  if (target !== TARGET_ACCOUNT)
    return `Tutar seçilen taksit kartının en eski açık taksidinden başlayarak düşer; kalanı aşan tutar ${avans ? "için “Fazlasını Avans Yaz” sorulur" : "kaydedilmez (yönetici avans yazabilir)"}.` + day;
  return (Number(balance) > 0.005 ? "Tahsilat carinin en eski açık borcunu kapatır; fatura seçilmez." : "Tahsilat carinin hesabına Alacak olarak yazılır; fatura seçilmez.") + day;
}

// 2.5.5 S-PG-7: Ödeme'de Gider Ödemesi kutusu ve Gider Türü, carinin varsayılanıyla (varsayılan mobilden değişmez, gönderilmez). Türler sunucudan gelir; müşteri carisinde kutu yok.
const giderSunulur = target => target.type !== "customer" && (target.expenseTypes || []).length > 0;
/** Ödeme gövdesine eklenen gider alanları (kutu yoksa hiçbiri). */
export function giderAlanlari({ target, checked, code }) {
  if (!giderSunulur(target)) return {};
  return checked ? { expense: true, expenseCode: code } : { expense: false };
}

async function openForm(action, target) {
  const { safe, money } = ctx;
  const requestId = makeRequestId();
  const formAt = Date.now();
  const company = ctx.state.company;
  const stock = action === "stok";
  const pay = action === "odeme";
  const title = stock ? "Stok Girişi" : pay ? "Ödeme Gir" : "Tahsilat Gir";
  const plans = !stock && !pay && rights().taksit ? target.plans || [] : [];
  const gider = pay && giderSunulur(target);
  const sheet = document.createElement("div");
  sheet.className = "yz-backdrop";
  sheet.innerHTML = `<form class="yz-sheet" novalidate aria-label="${safe(title)}">
    <div class="yz-head"><div><span class="eyebrow">${safe(target.name)}</span><h2>${safe(title)}</h2></div><button type="button" class="icon-button" data-yz="close" aria-label="Kapat">×</button></div>
    ${!stock && !pay && (plans.length || !rights().tahsilat) ? `<label class="yz-field">Tahsilat Yeri<select name="target"><option value="${TARGET_NONE}" disabled selected>— Seçin —</option>${rights().tahsilat ? `<option value="${TARGET_ACCOUNT}">Cari Hesabına (En Eski Borç)</option>` : ""}${plans.map(plan => `<option value="${safe(plan.id)}">Taksit Kartı · ${safe(plan.name)} · Kalan ${safe(money(Number(plan.totals?.remaining)))}</option>`).join("")}</select></label>` : ""}
    <label class="yz-field">${stock ? `Miktar${target.unit ? ` (${safe(target.unit)})` : ""}` : "Tutar (TL)"}<input name="${stock ? "qty" : "amount"}" inputmode="decimal" autocomplete="off" required placeholder="${stock ? "Ör. 5" : "Ör. 1250,50"}"></label>
    ${stock ? "" : `<label class="yz-field">Ödeme Yolu<select name="method"><option value="cash">Nakit</option><option value="bank">Havale / EFT</option><option value="card">${pay ? "Kredi Kartı" : "POS"}</option></select></label>
    <label class="yz-field hidden" data-yz-pick="bank">Banka Hesabı<select name="bankAccountId"></select></label>
    <label class="yz-field hidden" data-yz-pick="card">Kredi Kartı<select name="cardAccountId"></select></label>
    <label class="yz-field hidden" data-yz-pick="pos">POS<select name="posId"></select></label>`}
    ${gider ? `<label class="yz-check"><input type="checkbox" name="expense"${target.expenseDefault ? " checked" : ""}><span>Gider Ödemesi (Karşılığını da Yaz)</span></label>
    <label class="yz-field" data-yz-gider>Gider Türü<select name="expenseCode">${target.expenseTypes.map(item => `<option value="${safe(item.code)}"${item.code === (target.expenseDefault || "other") ? " selected" : ""}>${safe(item.label)}</option>`).join("")}</select></label>` : ""}
    <label class="yz-field">Açıklama<input name="note" maxlength="300" autocomplete="off"></label>
    <div class="notice" data-yz-note></div>
    <div class="yz-message hidden" role="alert" data-yz-message></div>
    <div class="yz-foot"><button type="button" class="btn" data-yz="close">Vazgeç</button><button type="submit" class="btn primary" data-yz="submit">Kaydet</button></div>
  </form>`;
  document.body.append(sheet);
  const form = sheet.querySelector("form");
  const close = () => sheet.remove();
  const targetValue = () => (form.elements.target ? form.elements.target.value : TARGET_ACCOUNT);
  const syncNote = () => {
    form.querySelector("[data-yz-note]").textContent = bilgiNotu({ stock, pay, target: targetValue(), balance: target.balance, avans: rights().avans, gider: Boolean(form.elements.expense?.checked) });
    form.querySelector("[data-yz-gider]")?.classList.toggle("hidden", !form.elements.expense.checked);
  };
  syncNote();
  form.elements.target?.addEventListener("change", syncNote);
  form.elements.expense?.addEventListener("change", syncNote);
  sheet.querySelectorAll('[data-yz="close"]').forEach(el => el.addEventListener("click", close));
  form.querySelector("input")?.focus();
  const show = (text, kind = "error") => {
    const box = form.querySelector("[data-yz-message]");
    box.className = `yz-message ${kind}`;
    box.innerHTML = text;
  };
  const submitButton = form.querySelector('[data-yz="submit"]');
  let flags = {};
  const send = async () => {
    const amountField = form.elements[stock ? "qty" : "amount"];
    const value = stock ? String(amountField.value || "").trim().replace(",", ".") : tutarMetni(amountField.value);
    if (!value || (stock && !(Number(value) > 0))) return show(stock ? "Miktarı yazın (ör. 5)." : "Tutarı en çok iki ondalıkla yazın (ör. 1250,50).");
    const body = stock ? { qty: value } : { amount: value, method: form.elements.method.value };
    if (!stock) {
      const method = form.elements.method.value;
      const pick = method === "bank" ? "bank" : method === "card" ? (pay ? "card" : "pos") : "";
      const box = pick ? form.querySelector(`[data-yz-pick="${pick}"]`) : null;
      if (box && Number(box.dataset.count || 0) >= 2) {
        const selected = box.querySelector("select").value;
        if (pick === "pos") body.posId = selected;
        else body.bankAccountId = selected;
      }
    }
    if (gider) Object.assign(body, giderAlanlari({ target, checked: form.elements.expense.checked, code: form.elements.expenseCode.value }));
    const note = String(form.elements.note.value || "").trim();
    if (note) body.note = note;
    const where = targetValue();
    if (!stock && !pay && where === TARGET_NONE) {
      form.elements.target.focus();
      return show("Tahsilat Yeri'ni seçin: taksit kartına ya da Cari Hesabına (En Eski Borç).");
    }
    const planId = !stock && !pay && where !== TARGET_ACCOUNT ? where : "";
    const url = stock ? `/stock/${encodeURIComponent(target.id)}/giris` : planId ? `/plans/${encodeURIComponent(planId)}/tahsilat` : `/accounts/${encodeURIComponent(target.id)}/${pay ? "odeme" : "tahsilat"}`;
    const record = { requestId, formAt, company, userId: ctx.state.user?.id || "", userName: ctx.state.user?.name || ctx.state.user?.username || "", url, body: { ...body, ...flags }, label: `${title} · ${target.name} · ${stock ? value : value + " TL"}`, noun: stock ? "Stok girişi" : pay ? "Ödeme" : "Tahsilat", accountId: target.id, kind: stock ? "stock" : "accounts" };
    submitButton.disabled = true;
    const result = await transmit(record);
    submitButton.disabled = false;
    handle(result, record, { close, show, setFlag: flag => (flags = { ...flags, [flag]: true }), resend: send });
  };
  form.addEventListener("submit", event => {
    event.preventDefault();
    send();
  });
  // Hesap / POS seçicileri: masaüstü formlarının seçicisi (tek hesapta sunucu kendisi seçer; seçiciyi göremeyen kullanıcıda da sunucu seçer ya da sorar).
  // 2.5.8 (S-258-67, bulgu 33): Kaydet yukarıda, liste beklenmeden bağlanır. Önceden yavaş internette erken basınca tarayıcı sayfayı yeniliyor, kayıt gitmiyordu.
  if (!stock) {
    const ch = await choices();
    const fill = (kind, list) => {
      const box = form.querySelector(`[data-yz-pick="${kind}"]`);
      box.dataset.count = String(list.length);
      box.querySelector("select").innerHTML = list.map(item => `<option value="${safe(item.id)}">${safe(item.label || item.name || item.id)}</option>`).join("");
    };
    if (ch) {
      fill("bank", optionsOf(ch.accounts || [], ch.forms?.bank?.ids));
      fill("card", optionsOf(ch.accounts || [], ch.forms?.card?.ids));
      fill("pos", optionsOf(ch.pos || [], ch.forms?.pos?.ids));
    }
    const sync = () => {
      const method = form.elements.method.value;
      const want = method === "bank" ? "bank" : method === "card" ? (pay ? "card" : "pos") : "";
      for (const box of form.querySelectorAll("[data-yz-pick]")) box.classList.toggle("hidden", box.dataset.yzPick !== want || Number(box.dataset.count || 0) < 2);
    };
    form.elements.method.addEventListener("change", sync);
    sync();
  }
}

// ---------- Gönderim, sonuç, sorular ----------
// 2.5.8 iş 18/3: listedeki satırın bakiyesi / miktarı eskidi (gönderirken de: yanıt hiç gelmeyebilir). Kartı yeniden okununca app.js işareti kaldırır.
const touch = record => ctx.state.touched?.set(record.accountId, {});
/** İsteği gönderir. Dönüş: { kind: ok | question | error | uncertain | session, … }. Belirsiz istek gönderimden ÖNCE bekleyenlere yazılır. */
async function transmit(record) {
  bekleyenler.add(record);
  touch(record);
  let res;
  try {
    res = await fetch(`${API}${record.url}${record.url.includes("?") ? "&" : "?"}company=${encodeURIComponent(record.company)}`, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "content-type": "application/json", "x-requested-with": "DestekOfisMobile", "x-hof-request": record.requestId },
      body: JSON.stringify(record.body),
    });
  } catch {
    ctx.serverState?.(false);
    renderPending();
    return { kind: "uncertain" };
  }
  ctx.serverState?.(true);
  let data = null;
  try {
    data = await res.json();
  } catch {
    renderPending();
    return { kind: "uncertain" };
  }
  if (res.ok && data?.ok) {
    bekleyenler.remove(record.requestId);
    renderPending();
    return { kind: "ok", data: data.data };
  }
  // Kesin ret: kayıt yazılmadı (reddedilen isteğin kimliği sunucuda hatırlanmaz) → bekleyenlerden çıkar.
  if (res.status === 401) {
    renderPending();
    return { kind: "session", message: data?.error || "Oturum sona erdi." };
  }
  bekleyenler.remove(record.requestId);
  renderPending();
  const flag = QUESTIONS[data?.code];
  if (res.status === 409 && flag && !(flag === "overpay" && !rights().avans)) return { kind: "question", flag, message: data?.error || "" };
  return { kind: "error", message: data?.error || "Kayıt yapılamadı.", code: data?.code || "" };
}
function handle(result, record, ui) {
  const { safe, toast } = ctx;
  if (result.kind === "ok" || result.kind === "uncertain") touch(record);
  // Ret ve soruda da: kayıt yazılmadı ama gönderirken konan işaret duruyor.
  if (result.kind !== "session") ctx.refreshRows?.();
  if (result.kind === "ok") {
    const d = result.data || {};
    ui.close?.();
    toast(d.replayed ? "Bu işlem zaten kaydedilmişti; yeni kayıt açılmadı." : `${record.noun || "Kayıt"} kaydedildi${d.receiptNo ? ` (Makbuz No ${d.receiptNo})` : ""}.`);
    if (ctx.state.selected?.id === record.accountId) ctx.detail(record.kind, record.accountId);
    return;
  }
  if (result.kind === "session") {
    ui.close?.();
    toast(`${result.message} İşlem bekleyenlere alındı; girişten sonra yeniden gönderebilirsiniz.`, true);
    ctx.loggedOut?.();
    return;
  }
  if (result.kind === "uncertain") {
    if (!ui.show) return toast("Bağlantı koptu; işlem sonucu belirsiz. Sonucu Belirsiz İşlemler'den yeniden gönderin.", true);
    ui.show(`Bağlantı koptu; işlem kaydedilmiş olabilir. <strong>Yeniden Gönder</strong> aynı işlemi aynı kimlikle gönderir — ikinci kayıt açılmaz.`, "warn");
    return;
  }
  if (result.kind === "question") {
    if (!ui.show) return toast(result.message, true);
    ui.show(`${safe(result.message)}<div class="yz-question"><button type="button" class="btn primary" data-yz-confirm>${safe(CONFIRM_TEXT[result.flag])}</button></div>`, "warn");
    document.querySelector("[data-yz-confirm]")?.addEventListener("click", () => {
      ui.setFlag(result.flag);
      ui.resend();
    });
    return;
  }
  if (ui.show) ui.show(safe(result.message));
  else toast(result.message, true);
}

// ---------- Bekleyen (sonucu belirsiz) işlemler ----------
// Ortak telefonda (S-258-85): sunucu istek kimliğini isteği giren kişiyle hatırlar; başkası yeniden gönderirse ikinci kayıt açılırdı.
const benim = item => !item.userId || item.userId === ctx.state.user?.id;
export function renderPending() {
  if (!ctx) return;
  let bar = document.getElementById("yz-pending");
  const list = bekleyenler.list();
  if (!list.length) return bar?.remove();
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "yz-pending";
    bar.className = "yz-pending";
    bar.setAttribute("role", "status");
    document.body.append(bar);
  }
  const { safe } = ctx;
  const now = Date.now();
  bar.innerHTML = `<strong>Sonucu Belirsiz İşlemler (${list.length})</strong>${list
    .map(item => {
      const fresh = yenidenGonderilebilir(item, now);
      return `<div class="yz-pending-row" data-request="${safe(item.requestId)}"><span>${safe(item.label)}</span>${fresh && !benim(item) ? `<small>Bu işlemi ${safe(item.userName || "başka bir kullanıcı")} girdi; yeniden göndermek için kendisi giriş yapmalı.</small>` : fresh ? `<button type="button" class="btn primary" data-yz-resend="${safe(item.requestId)}">Yeniden Gönder</button>` : `<small>${RESEND_HOURS} saati geçti; yeniden gönderilmez. Cari hareketlerinden denetleyin, gerekirse yeni kayıt girin.</small>`}<button type="button" class="btn" data-yz-drop="${safe(item.requestId)}">Listeden Kaldır</button></div>`;
    })
    .join("")}`;
  bar.querySelectorAll("[data-yz-resend]").forEach(el =>
    el.addEventListener("click", async () => {
      const item = bekleyenler.get(el.dataset.yzResend);
      if (!item || !benim(item) || !yenidenGonderilebilir(item, Date.now())) return renderPending();
      el.disabled = true;
      const result = await transmit(item);
      handle(result, item, {});
    }),
  );
  bar.querySelectorAll("[data-yz-drop]").forEach(el =>
    el.addEventListener("click", () => {
      bekleyenler.remove(el.dataset.yzDrop);
      renderPending();
    }),
  );
}
