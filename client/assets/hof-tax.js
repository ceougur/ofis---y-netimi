/* DestekOfis — Vergi Ödemesi ve KDV Mahsup Fişi (2.4.3; uzman mali müşavir MM3, kullanıcı kararı 18.10.2026).
 * HOF.taxPayment({ way, accountId, onDone }): Banka'dan (hesap detayı / Hareketler) ya da Kasa'dan ödenen vergi — B 360 (ve gecikme zammı 689) /
 *   A 102 ya da 100. 360 bakiyesini aşan tutarda program sorar ("Yine de Kaydet"); eksi bakiye sorusu Kasa ve Banka'daki gibi.
 * HOF.vatOffset({ month, onDone }): Raporlar → KDV Özeti → "KDV Mahsup Fişi Oluştur": ay seçilir, fiş ön izlenir, onaylanınca yazılır; mahsup
 *   edilmiş aylar listesi ve en son mahsubun "Geri Al"ı (ters kayıt). Sunucu: server/routes/tax.mjs. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  const TAX = "/api/workspace/tax";
  const TYPES = [
    { value: "kdv", label: "KDV" },
    { value: "muhtasar", label: "Muhtasar ve Stopaj" },
    { value: "other", label: "Diğer Vergi" },
  ];
  const money = minor => HOF.formatMoney((Number(minor) || 0) / 100);
  const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const monthLabel = key => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;

  // 360 toplamı "Diğer Vergi"nin kendi borcu değildir (o türün ayrı tahakkuku yok); KDV ile aynı tutar yan yana durunca iki ayrı borç sanılıyordu.
  const typeLabel = (item, minor) => `${item.label} (${item.value === "other" ? "Bütün Vergiler Toplamı" : "Ödenecek"} ${money(minor)})`;

  async function taxPayment({ way = "bank", accountId = "", onDone = null } = {}) {
    let info;
    let choices = { accounts: [], forms: { bank: { defaultId: "" } } };
    try {
      info = await HOF.api(TAX);
      if (way === "bank") choices = await HOF.api("/api/workspace/bank/choices");
    } catch (error) {
      HOF.toastError(error);
      return;
    }
    const accounts = (choices.accounts || []).filter(item => ["demand", "commercial", "other"].includes(item.kind) && item.currency === "TRY");
    const balance = key => info.types.find(item => item.key === key)?.balanceMinor ?? 0;
    const fields = [];
    if (way === "bank") fields.push({ name: "accountId", label: "Banka Hesabı", type: "select", required: true, value: accountId || choices.forms?.bank?.defaultId || accounts[0]?.id || "", options: accounts.map(item => ({ value: item.id, label: item.label })) });
    fields.push(
      { name: "date", label: "Ödeme Tarihi", type: "date", required: true, value: HOF.localToday(), max: "today" },
      { name: "taxType", label: "Vergi Türü", type: "select", required: true, value: "kdv", options: TYPES.map(item => ({ value: item.value, label: typeLabel(item, balance(item.value)) })) },
      { name: "amount", label: "Vergi Tutarı", required: true, inputmode: "decimal", placeholder: "0,00", help: "Beyannameyle ödenen vergi; 360 Ödenecek Vergi ve Fonlar hesabını kapatır (gider yazılmaz)." },
      { name: "lateAmount", label: "Gecikme Zammı / Faizi", inputmode: "decimal", placeholder: "0,00", help: "Varsa; 689 Diğer Olağandışı Gider ve Zararlar hesabına yazılır (kanunen kabul edilmeyen gider)." },
      { name: "description", label: "Açıklama", maxlength: 300, placeholder: "Örn. Eylül 2026 KDV beyannamesi" },
    );
    if (way === "bank" && !accounts.length) {
      HOF.toast("Vergi ödemesi için Vadesiz, Ticari ya da Diğer TL banka hesabı tanımlayın.", { type: "error" });
      return;
    }
    HOF.formModal({
      title: way === "bank" ? "Vergi Ödemesi (Banka)" : "Vergi Ödemesi (Kasa)",
      intro: `Ödenecek vergi (360) toplamı ${esc(money(info.totalMinor))}. ${info.unsplitMinor ? `Geçen yıldan devreden ${esc(money(info.unsplitMinor))} türlere ayrılmadı, KDV'de gösterilir. ` : ""}Tutar ilgili bakiyeyi aşarsa program sorar.`,
      fields,
      submitLabel: "Kaydet",
      onSubmit: async data => {
        const body = { way, ...data, requestId: HOF.requestId() };
        const send = extra => HOF.api(`${TAX}/payments`, { method: "POST", body: { ...body, ...extra } });
        let extra = {};
        for (let round = 0; round < 3; round += 1) {
          try {
            await send(extra);
            HOF.toast(way === "bank" ? "Vergi ödemesi bankadan yazıldı." : "Vergi ödemesi Kasa'dan yazıldı.", { type: "success" });
            onDone?.();
            return false;
          } catch (error) {
            const code = error?.data?.code;
            if (code === "tax-exceeds" || code === "cash-negative") {
              const yes = await HOF.confirm({ title: code === "tax-exceeds" ? "Ödenecek Vergiyi Aşıyor" : "Eksi Bakiye", message: error.message, confirmLabel: "Yine de Kaydet" });
              if (!yes) return true;
              extra = { ...extra, ...(code === "tax-exceeds" ? { exceedOk: true } : { cashForce: true, negativeOk: true }), requestId: HOF.requestId() };
              continue;
            }
            throw error;
          }
        }
        return true;
      },
    });
  }

  function previousMonths(count = 12) {
    const now = new Date();
    const out = [];
    for (let i = 1; i <= count; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    return out;
  }

  function vatOffset({ month = "", onDone = null } = {}) {
    const months = previousMonths(18);
    let chosen = month || months[0];
    let state = { preview: null, offsets: [], old: null, seq: null, busy: false, error: "" };
    // 2.5.2 D4c TUR 4 — İş 6 (a): yalnız sunucu 'önceki yıllarda mahsupsuz ay' dediğinde (devirli dosya; S-D4A8-2 = B'nin BİLİNEN FARKI) cümle görünür — koşulsuz gösterilmez.
    const oldNote = old => (old?.var && old.aylar?.length
      ? `<p class="hof-tax-warn" data-vat-old>Devirden önce mahsubu yapılmamış önceki yıl ay${old.aylar.length > 1 ? "ları" : "ı"} (${esc(old.aylar.slice(0, 6).map(monthLabel).join(", "))}${old.aylar.length > 6 ? ` ve ${old.aylar.length - 6} ay daha` : ""}) dönemleriyle birlikte açılış olarak bu yıla devretti; KDV Özeti'ndeki Önceki Dönemden Devreden satırı devir yapılmamış dosyadakinden farklı görünebilir (hesap bakiyeleri aynıdır).</p>`
      : "");
    const modal = HOF.modal({
      title: "KDV Mahsup Fişi",
      size: "wide",
      body: '<div data-vat-root><p class="hof-empty">Hazırlanıyor…</p></div>',
      onClose: () => onDone?.(),
    });
    const root = modal.dialog.querySelector("[data-vat-root]");
    const linesTable = lines => `<div class="hof-rep-table"><table class="hof-table"><thead><tr><th>Hesap</th><th>Hesap Adı</th><th class="num">Borç</th><th class="num">Alacak</th></tr></thead><tbody>${lines.map(line => `<tr><td>${esc(line.account)}</td><td>${esc(line.name)}</td><td class="num">${line.debitMinor ? esc(money(line.debitMinor)) : ""}</td><td class="num">${line.creditMinor ? esc(money(line.creditMinor)) : ""}</td></tr>`).join("")}</tbody></table></div>`;
    // 2.5.2 KTB (a) — 'Sırayla Mahsup Et' (S-D4A8-2 = C, S-D4A11-1 = A): geçen yılın (bugünün yılı − 1) mahsubu yapılmamış aylarını ilk aydan başlayarak sırayla mahsup eder (her ay
    // tek ay mahsubunun aynı işleviyle — sunucu). Yıl devredildiyse düğme görünmez (sunucu gorunur = false); ekranda başka yılın ayı seçiliyse ya da mahsupsuz ay yoksa pasif ve nedeni
    // düğmenin altında yazılı. Basınca önce ONAY penceresi (aylar ve her ayın Hesaplanan / İndirilecek / sonuç tutarı — Vazgeç hiçbir şey yazmaz), bitince SONUÇ penceresi.
    const seqButton = () => {
      const seq = state.seq;
      if (!seq?.gorunur) return "";
      const off = Boolean(seq.pasifNeden) || state.busy;
      return `<button type="button" class="hof-button hof-button-ghost" data-vat-sequence ${off ? `disabled aria-disabled="true" title="${esc(seq.pasifNeden || "")}"` : ""}>Sırayla Mahsup Et</button>`;
    };
    const SEQ_RESULT = { payable: "Ödenecek (360)", carry: "Devreden (190)", zero: "Ödenecek ve Devreden Yok" };
    const seqResult = row => (row.result === "payable" ? `${SEQ_RESULT.payable} ${money(row.payableMinor)}` : row.result === "carry" ? `${SEQ_RESULT.carry} ${money(row.carryOutMinor)}` : SEQ_RESULT.zero);
    const seqTable = rows => `<div class="hof-rep-table" data-vat-sequence-table><table class="hof-table"><thead><tr><th>Ay</th><th class="num">Hesaplanan (391)</th><th class="num">İndirilecek (191)</th><th class="num">Kullanılan Devreden</th><th>Sonuç</th></tr></thead><tbody>${rows.map(row => `<tr data-month="${esc(row.month)}"><td>${esc(row.label)}</td><td class="num" data-label="Hesaplanan (391)">${esc(money(row.outMinor))}</td><td class="num" data-label="İndirilecek (191)">${esc(money(row.inMinor))}</td><td class="num" data-label="Kullanılan Devreden">${esc(money(row.carryInMinor))}</td><td data-label="Sonuç">${esc(seqResult(row))}</td></tr>`).join("")}</tbody><tfoot><tr><td>Toplam</td><td class="num">${esc(money(rows.reduce((sum, row) => sum + (Number(row.outMinor) || 0), 0)))}</td><td class="num">${esc(money(rows.reduce((sum, row) => sum + (Number(row.inMinor) || 0), 0)))}</td><td></td><td>${esc(`${SEQ_RESULT.payable} ${money(rows.reduce((sum, row) => sum + (Number(row.payableMinor) || 0), 0))}`)}</td></tr></tfoot></table></div>`;
    /** Onay penceresi: true = Sırayla Mahsup Et, false = Vazgeç (hiçbir şey yazılmaz). */
    const seqConfirm = plan => new Promise(resolve => {
      let answered = false;
      const stop = plan.durdu ? `<p class="hof-form-error" data-vat-sequence-stop>${esc(plan.durdu.ileti)} Bu ay ve sonrası mahsup edilmez.</p>` : "";
      const box = HOF.modal({
        title: "Sırayla Mahsup Et",
        eyebrow: "ONAY",
        size: "wide",
        body: `<p class="hof-modal-text">${esc(plan.yil)} yılının mahsubu yapılmamış ${esc(String(plan.aylar.length))} ayı ilk aydan başlayarak sırayla mahsup edilecek; her ayın fişi tek ay mahsubundaki gibi yazılır (devreden KDV sonraki aya geçer). Sayılar şu anki kayıtlarla hesaplandı.</p>${seqTable(plan.aylar)}${stop}<div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-answer="no" autofocus>Vazgeç</button><button type="button" class="hof-button" data-answer="yes">Sırayla Mahsup Et</button></div>`,
        onClose: () => {
          if (!answered) resolve(false);
        },
      });
      box.dialog.addEventListener("click", event => {
        const answer = event.target.closest("[data-answer]")?.dataset.answer;
        if (!answer) return;
        answered = true;
        resolve(answer === "yes");
        box.close();
      });
    });
    /** Sonuç penceresi: yapılan aylar; durduysa durduğu ay ve nedeni (bugünkü engel cümlesi); başka işlemin yaptığı aylar. */
    const seqReport = (done, title = "Sırayla Mahsup Sonucu") => {
      const made = done.yapilan || [];
      const intro = made.length ? `${made.length} ayın mahsup fişi yazıldı.` : "Yeni mahsup fişi yazılmadı.";
      const skipped = (done.atlanan || []).length ? `<p class="hof-edit-meta" data-vat-sequence-skipped>Başka bir işlemle zaten mahsup edilmiş: ${esc(done.atlanan.map(monthLabel).join(", "))}.</p>` : "";
      const stop = done.durdu ? `<p class="hof-form-error" role="alert" data-vat-sequence-stop>${esc(done.durdu.ileti)}${made.length ? " Önceki aylar yazıldı, kalır." : ""}</p>` : "";
      const box = HOF.modal({
        title,
        size: "wide",
        body: `<p class="hof-modal-text" data-vat-sequence-intro>${esc(intro)}</p>${made.length ? seqTable(made) : ""}${stop}${skipped}<div class="hof-actions"><button type="button" class="hof-button" data-answer="ok" autofocus>Tamam</button></div>`,
      });
      box.dialog.addEventListener("click", event => {
        if (event.target.closest("[data-answer]")) box.close();
      });
    };
    const runSequence = async () => {
      const seq = state.seq;
      let plan;
      try {
        plan = await HOF.api(`${TAX}/vat-offset/sequential?year=${encodeURIComponent(seq.yil)}`);
      } catch (error) {
        HOF.toastError(error);
        return load();
      }
      if (!plan.aylar.length) {
        seqReport({ yapilan: [], atlanan: [], durdu: plan.durdu }, "Sırayla Mahsup Et");
        return load();
      }
      if (!(await seqConfirm(plan))) return;
      state.busy = true;
      render();
      try {
        const done = await HOF.api(`${TAX}/vat-offset/sequential`, { method: "POST", body: { year: plan.yil, months: plan.aylar.map(row => row.month) } });
        seqReport(done);
      } catch (error) {
        HOF.toastError(error);
      }
      state.busy = false;
      load();
    };
    const render = () => {
      const view = state.preview;
      const latest = [...state.offsets].filter(item => item.status === "active").sort((a, b) => (a.month < b.month ? 1 : -1))[0];
      const RESULT = { payable: "Ödenecek KDV (360)", carry: "Sonraki Aya Devreden KDV (190)", zero: "Ödenecek ve Devreden Yok" };
      HOF.swap(root, `
        <div class="hof-rep-filters"><label class="hof-field"><span>Mahsup Edilecek Ay</span><select data-vat-month>${months.map(key => `<option value="${key}" ${key === chosen ? "selected" : ""}>${esc(monthLabel(key))}</option>`).join("")}</select></label></div>
        ${view ? `<p class="hof-modal-text">${esc(view.label)} · fiş tarihi ${esc(HOF.formatDate(view.date))}. Ayın hesaplanan KDV'si (391) ve indirilecek KDV'si (191) kapanır; fark ${view.result === "payable" ? "ödenecek KDV'ye (360)" : view.result === "carry" ? "devreden KDV'ye (190)" : "yoktur"}.</p>
          ${view.lines.length ? linesTable(view.lines) : ""}
          <p class="hof-edit-meta"><b>${esc(RESULT[view.result] || "")}:</b> ${esc(money(view.result === "carry" ? view.carryOutMinor : view.payableMinor))}${view.carryInMinor ? ` · kullanılan devreden ${esc(money(view.carryInMinor))}` : ""}</p>
          ${view.warnings.map(text => `<p class="hof-tax-warn">${esc(text)}</p>`).join("")}
          ${view.blocks.map(text => `<p class="hof-form-error">${esc(text)}</p>`).join("")}` : ""}
        ${state.error ? `<p class="hof-form-error" role="alert">${esc(state.error)}</p>` : ""}
        <div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-vat-close>Kapat</button>${seqButton()}<button type="button" class="hof-button" data-vat-create ${!view?.allowed || state.busy ? `disabled aria-disabled="true" title="${esc(view?.blocks?.[0] || "")}"` : ""}>Mahsup Fişini Oluştur</button></div>
        ${state.seq?.gorunur && state.seq.pasifNeden ? `<p class="hof-edit-meta" data-vat-sequence-why>${esc(state.seq.pasifNeden)}</p>` : ""}
        ${oldNote(state.old)}
        <h3 class="hof-tax-h3">Mahsup Edilen Aylar</h3>
        ${state.offsets.length ? `<div class="hof-rep-table hof-tax-offsets"><table class="hof-table"><thead><tr><th>Ay</th><th class="num">Hesaplanan (391)</th><th class="num">İndirilecek (191)</th><th class="num">Kullanılan Devreden</th><th class="num">Ödenecek (360)</th><th class="num">Devreden (190)</th><th>Durum</th><th></th></tr></thead><tbody>${state.offsets.map(item => `<tr><td>${esc(item.label)}</td><td class="num" data-label="Hesaplanan (391)">${esc(money(item.outMinor))}</td><td class="num" data-label="İndirilecek (191)">${esc(money(item.inMinor))}</td><td class="num" data-label="Kullanılan Devreden">${esc(money(item.carryInMinor))}</td><td class="num" data-label="Ödenecek (360)">${esc(money(item.payableMinor))}</td><td class="num" data-label="Devreden (190)">${esc(money(item.carryOutMinor))}</td><td data-label="Durum">${item.status === "active" ? (item.stale ? '<span class="hof-plan-badge is-muted" title="Mahsuptan sonra bu aya ya da bu mahsupta düşülecek önceki aylara KDV\'li kayıt girildi ya da değişti; mahsubu geri alıp yeniden yapın.">Mahsuptan Sonra Değişti</span>' : "Etkin") : "Geri Alındı"}</td><td>${latest && item.id === latest.id ? `<button type="button" class="hof-button hof-button-small hof-button-danger-ghost" data-vat-reverse="${esc(item.id)}">Geri Al</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : '<p class="hof-empty">Henüz mahsup fişi yok.</p>'}`);
    };
    const load = async () => {
      try {
        const data = await HOF.api(`${TAX}/vat-offset?month=${encodeURIComponent(chosen)}`);
        state = { ...state, preview: data.preview, offsets: data.offsets, old: data.oncekiYilMahsupsuz || null, seq: data.sirayla || null, error: "" };
      } catch (error) {
        state = { ...state, error: error.message };
      }
      render();
    };
    root.addEventListener("change", event => {
      if (event.target.matches("[data-vat-month]")) {
        chosen = event.target.value;
        load();
      }
    });
    root.addEventListener("click", async event => {
      const button = event.target.closest("button");
      if (!button) return;
      if ("vatClose" in button.dataset) return modal.close();
      if ("vatSequence" in button.dataset) return runSequence();
      if ("vatCreate" in button.dataset) {
        const view = state.preview;
        const yes = await HOF.confirm({ title: "KDV Mahsup Fişi", message: `${view.label} için mahsup fişi yazılsın mı? ${view.result === "payable" ? `Ödenecek KDV ${money(view.payableMinor)}.` : view.result === "carry" ? `Devreden KDV ${money(view.carryOutMinor)}.` : ""}`, confirmLabel: "Mahsup Fişini Oluştur" });
        if (!yes) return;
        state.busy = true;
        render();
        try {
          await HOF.api(`${TAX}/vat-offset`, { method: "POST", body: { month: chosen } });
          HOF.toast(`${view.label} KDV mahsup fişi yazıldı.`, { type: "success" });
        } catch (error) {
          HOF.toastError(error);
        }
        state.busy = false;
        load();
      }
      if (button.dataset.vatReverse) {
        const item = state.offsets.find(row => row.id === button.dataset.vatReverse);
        const yes = await HOF.confirm({ title: "Mahsubu Geri Al", message: `${item?.label || ""} mahsup fişi ters kayıtla geri alınsın mı? Ay yeniden mahsup edilebilir.`, confirmLabel: "Geri Al", danger: true });
        if (!yes) return;
        try {
          await HOF.api(`${TAX}/vat-offset/${encodeURIComponent(button.dataset.vatReverse)}/reverse`, { method: "POST", body: {} });
          HOF.toast("Mahsup fişi geri alındı (ters kayıt).", { type: "success" });
        } catch (error) {
          HOF.toastError(error);
        }
        load();
      }
    });
    load();
    return modal;
  }

  HOF.taxPayment = taxPayment;
  HOF.vatOffset = vatOffset;
})();
