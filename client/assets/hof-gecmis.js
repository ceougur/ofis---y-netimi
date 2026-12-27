/* DestekOfis — Yönetim → Değişiklik Geçmişi (2.5.7 K1; sunucu routes/admin.mjs, lib/audit-log.mjs, lib/error-log.mjs, lib/support-file.mjs).
   Süzgeç, arama ve sayfalama sunucudadır; ad ve ayrıntı satırı da oradan gelir. Bu dosya yalnız çizer: çizim işlevleri saftır (HOF.gecmis), testte tarayıcısız çağrılır. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const esc = value => HOF.esc(value);
  const $ = selector => document.querySelector(selector);
  const number = value => (Number(value) || 0).toLocaleString("tr-TR");
  const SUPPORT_DAYS = 90;
  const SUPPORT_TEXT =
    "Dosyaya kullanıcı hesabı, zaman, bilgisayar, işlem, belge numarası, tutar, kayıt numarası ve hata kayıtları girer; müşteri adı, telefon, adres, vergi / kimlik no, IBAN, not ve açıklama girmez. Dosya yalnız bu bilgisayara iner, program onu hiçbir yere göndermez.";

  /** Bugünden `days` gün öncesi (yyyy-aa-gg). */
  const daysBefore = (today, days) => {
    const [y, m, d] = today.split("-").map(Number);
    const at = new Date(Date.UTC(y, m - 1, d - days));
    return at.toISOString().slice(0, 10);
  };
  /** Süzgeç → adres sorgusu (boş alan yazılmaz). */
  const queryOf = (filter, extra = {}) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filter, ...extra })) if (value !== "" && value !== null && value !== undefined) params.set(key, String(value));
    return params.toString();
  };
  const dayText = iso => (iso ? iso.split("-").reverse().join(".") : "");
  const rangeText = filter => (filter.from || filter.to ? `${filter.from ? dayText(filter.from) : "Başlangıç"} – ${filter.to ? dayText(filter.to) : "Bugün"}` : "Bütün geçmiş");

  const rowHtml = item =>
    `<tr${item.deletion ? ' class="is-deletion"' : ""}><td>${esc(HOF.formatDateTime(item.createdAt))}</td><td>${esc(item.actorName)}</td><td>${esc(item.label)}</td><td class="adm-detail">${esc(item.detail)}${
      item.batch ? ` <button type="button" class="hof-button hof-button-ghost hof-button-small" data-batch="${esc(item.batch.id)}" aria-expanded="false">Belgeleri Göster (${number(item.batch.count)})</button>` : ""
    }</td></tr>`;
  const rowsHtml = data => (data.rows.length ? data.rows.map(rowHtml).join("") : '<tr><td colspan="4">Bu süzgece uyan işlem yok.</td></tr>');
  /** Birlikte silinen belgeler: toplu satırın altında tek hücrede liste. */
  const batchHtml = (id, items) =>
    `<tr class="adm-batch" data-batch-of="${esc(id)}"><td></td><td colspan="3"><ol>${items.map(item => `<li>${esc(item.detail || item.label)}</li>`).join("")}</ol></td></tr>`;
  const pagerHtml = data => {
    if (!data.total) return "";
    const first = (data.page - 1) * data.size + 1;
    const last = Math.min(data.page * data.size, data.total);
    return `<button type="button" class="hof-button hof-button-ghost hof-button-small" data-page="${data.page - 1}"${data.page > 1 ? "" : " disabled"}>Önceki Sayfa</button><span class="adm-muted">${number(first)}–${number(last)} / ${number(data.total)}</span><button type="button" class="hof-button hof-button-ghost hof-button-small" data-page="${data.page + 1}"${data.page < data.pages ? "" : " disabled"}>Sonraki Sayfa</button>`;
  };
  const answersHtml = answers => `<h2>Aranan Kayıt</h2><ul>${answers.map(item => `<li data-state="${esc(item.state)}">${esc(item.text)}</li>`).join("")}</ul>`;
  const errorsHtml = rows =>
    rows.length
      ? rows
          .map(
            row =>
              `<tr><td>${esc(HOF.formatDateTime(row.lastAt))}${row.count > 1 ? `<small class="adm-muted"> · ilk ${esc(HOF.formatDateTime(row.firstAt))}</small>` : ""}</td><td>${number(row.count)}</td><td>${esc(row.actorName || "—")}</td><td>${row.kind === "refused" ? "Reddedilen Silme" : "Program Hatası"} · ${esc(row.screen)}</td><td class="adm-detail">${esc([row.message, row.kind === "refused" ? "" : row.place, row.ip ? `IP ${row.ip}` : ""].filter(Boolean).join(" · "))}</td></tr>`,
          )
          .join("")
      : '<tr><td colspan="5">Hata kaydı yok.</td></tr>';

  HOF.gecmis = { SUPPORT_TEXT, SUPPORT_DAYS, daysBefore, queryOf, rangeText, rowsHtml, batchHtml, pagerHtml, answersHtml, errorsHtml };

  // ---------- Ekran ----------
  const API = "/api/admin/audit";
  let page = 1;
  let turn = 0; // geç gelen eski yanıt yeni süzgecin üstüne yazılmaz
  let ready = false;
  const filterOf = () => ({ type: $("#adm-audit-type").value, from: $("#adm-audit-from").value, to: $("#adm-audit-to").value, actor: $("#adm-audit-actor").value, q: $("#adm-audit-q").value.trim() });

  async function loadRows() {
    const mine = (turn += 1);
    const filter = filterOf();
    const body = $("#adm-audit");
    const box = $("#adm-audit-where");
    $("#adm-audit-xlsx").href = HOF.apiUrl(`${API}/export.xlsx?${queryOf(filter)}`);
    try {
      const [data, where] = await Promise.all([HOF.api(`${API}?${queryOf(filter, { page })}`), filter.q.length > 1 ? HOF.api(`${API}/where?${queryOf({ q: filter.q })}`) : null]);
      if (mine !== turn) return;
      page = data.page;
      body.innerHTML = rowsHtml(data);
      $("#adm-audit-pager").innerHTML = pagerHtml(data);
      box.hidden = !where?.answers?.length;
      box.innerHTML = box.hidden ? "" : answersHtml(where.answers);
    } catch (error) {
      if (mine !== turn) return;
      body.innerHTML = `<tr><td colspan="4">${esc(error.message)}</td></tr>`;
      $("#adm-audit-pager").innerHTML = "";
      box.hidden = true;
    }
  }
  async function loadPeople() {
    const select = $("#adm-audit-actor");
    try {
      const people = await HOF.api(`${API}/people`);
      const chosen = select.value;
      select.innerHTML = `<option value="">Herkes</option>${people.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join("")}`;
      select.value = people.some(item => item.id === chosen) ? chosen : "";
    } catch {
      // kişi listesi okunamadı: süzgeç "Herkes" kalır
    }
  }
  async function loadErrors() {
    try {
      $("#adm-errors").innerHTML = errorsHtml(await HOF.api(`${API}/errors`));
    } catch (error) {
      $("#adm-errors").innerHTML = `<tr><td colspan="5">${esc(error.message)}</td></tr>`;
    }
  }
  async function toggleBatch(button) {
    const row = button.closest("tr");
    const open = row.nextElementSibling?.dataset.batchOf === button.dataset.batch ? row.nextElementSibling : null;
    if (open) {
      open.remove();
      button.setAttribute("aria-expanded", "false");
      return;
    }
    button.disabled = true;
    try {
      const items = await HOF.api(`${API}/batch/${encodeURIComponent(button.dataset.batch)}`);
      if (!row.isConnected) return;
      row.insertAdjacentHTML("afterend", batchHtml(button.dataset.batch, items));
      button.setAttribute("aria-expanded", "true");
    } catch (error) {
      HOF.toastError(error);
    } finally {
      button.disabled = false;
    }
  }
  async function downloadSupport() {
    const { from, to } = filterOf();
    const go = await HOF.confirm({ title: "Destek Dosyası İndirilsin mi?", message: `Tarih aralığı: ${rangeText({ from, to })}. ${SUPPORT_TEXT}`, confirmLabel: "Destek Dosyasını İndir" });
    if (!go) return;
    const link = HOF.el("a", { href: HOF.apiUrl(`${API}/support.xlsx?${queryOf({ from, to })}`), hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
  }
  function start() {
    ready = true;
    const today = HOF.localToday();
    $("#adm-audit-from").value = daysBefore(today, SUPPORT_DAYS);
    $("#adm-audit-to").value = today;
    const again = () => {
      page = 1;
      loadRows();
    };
    for (const id of ["type", "from", "to", "actor"]) $(`#adm-audit-${id}`).addEventListener("change", again);
    let typing = null;
    $("#adm-audit-q").addEventListener("input", () => {
      clearTimeout(typing);
      typing = setTimeout(again, 350);
    });
    $("#adm-audit-all").addEventListener("click", () => {
      for (const id of ["type", "from", "to", "actor", "q"]) $(`#adm-audit-${id}`).value = "";
      again();
    });
    $("#adm-audit-pager").addEventListener("click", event => {
      const button = event.target.closest("[data-page]");
      if (!button) return;
      page = Number(button.dataset.page);
      loadRows();
    });
    $("#adm-audit").addEventListener("click", event => {
      const button = event.target.closest("[data-batch]");
      if (button) toggleBatch(button);
    });
    $("#adm-support-file").addEventListener("click", downloadSupport);
    $("#adm-errors-box").addEventListener("toggle", () => $("#adm-errors-box").open && loadErrors());
  }
  HOF.gecmis.load = () => {
    if (!ready) start();
    loadPeople();
    if ($("#adm-errors-box").open) loadErrors();
    return loadRows();
  };
})();
