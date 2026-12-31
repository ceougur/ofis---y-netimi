/*
 * WhatsApp ile ekstre ve mesaj (v2.0.13, müşteri talebi).
 *
 * Tek cariye ya da toplu: tüm cariler, süzgeçteki cariler ya da seçilen N cari. İki adım:
 *   1) Hazırlık — alıcı listesi (numarası geçerli olanlar işaretli; olmayanlar nedeniyle ayrı), dönem (ekstre) ya da
 *      şablon (mesaj; {Ad}, {Bakiye}… değişkenleri), kişiye özel ön izleme.
 *   2) Gönderim sırası — her kişi için mesaj hazır; "WhatsApp'ta Aç" aynı WhatsApp sekmesinde sohbeti açar, kişi
 *      gönderildi sayılır ve sıradakine geçilir. Metin kişiye göre düzeltilebilir, kopyalanabilir; ekstrenin PDF'i
 *      indirilip sohbete eklenebilir. Her gönderim ve atlama cari kartına yazılır (kime, ne zaman, kim).
 *      v2.0.14 (müşteri: "Enter'a basmıyor, tek tek Gönder gerekiyor"): Otomatik Sıra — WhatsApp'ta Gönder'e basıp
 *      bu pencereye dönülünce sıradaki kişinin sohbeti kendiliğinden açılır (aynı WhatsApp sekmesi yönlendirilir);
 *      ekstre gönderiminde kişinin PDF'i kişinin adıyla kendiliğinden indirilir (sohbete sürüklenir). Enter'ı yine
 *      kullanıcı basar: wa.me bağlantısı yalnız metni hazırlar; kendiliğinden gönderim ve dosya eki ancak Meta
 *      WhatsApp Business API ile olur (ayrı Pro özelliği); resmî olmayan otomasyon numarayı kapattırır, yapılmaz.
 * WhatsApp'ın resmi toplu gönderimi ücretli iş hesabı ve onaylı şablon ister; burada kullanıcının kendi WhatsApp'ı
 * (masaüstü ya da web) kullanılır — mesajı gönderen her zaman kullanıcıdır.
 */
(() => {
  const HOF = window.HOF;
  if (!HOF) return;
  const { esc } = HOF;
  const money = value => HOF.formatMoney(value);
  const day = iso => (iso ? HOF.formatDate(iso) : "");
  const side = balance => (balance > 0.005 ? "borcunuz" : balance < -0.005 ? "alacağınız" : "bakiyeniz");
  const TEMPLATES = [
    { id: "reminder", label: "Ödeme Hatırlatma", text: "Sayın {Ad}, {Firma} hesabınızda güncel {Borç Durumu} {Bakiye}.{Sıradaki Taksit Satırı}{Kapanış}" },
    { id: "overdue", label: "Gecikmiş Borç", text: "Sayın {Ad},{Vadesi Geçen Cümlesi} Güncel {Borç Durumu} {Bakiye}. Bilginize sunarız. {Firma}" },
    { id: "campaign", label: "Kampanya Duyurusu", text: "Sayın {Ad}, {Firma} olarak bu hafta seçili ürünlerde indirim yapıyoruz. Sizi mağazamızda görmekten mutluluk duyarız." },
    { id: "thanks", label: "Teşekkür", text: "Sayın {Ad},{Teşekkür Cümlesi} Güncel {Borç Durumu} {Bakiye}. {Firma}" },
    { id: "blank", label: "Boş", text: "" },
  ];
  const VARIABLES = ["{Ad}", "{Bakiye}", "{Borç Durumu}", "{Sıradaki Taksit}", "{Vadesi Geçen}", "{Son Ödeme}", "{Firma}"];
  // {Vadesi Geçen Cümlesi}, {Teşekkür Cümlesi} ve {Kapanış} yalnız hazır metinlerde (2.5.5): gecikmesi olmayana "yok vadesi geçmiş", borcu da ödemesi de olmayana "ödemeniz için teşekkür" yazılmaz.
  const render = (template, person, office) =>
    String(template || "")
      .replaceAll("{Ad}", person.name)
      .replaceAll("{Bakiye}", money(Math.abs(person.balance)))
      .replaceAll("{Borç Durumu}", side(person.balance))
      .replaceAll("{Sıradaki Taksit Satırı}", person.next ? ` Sıradaki taksit: ${day(person.next.dueDate)} · ${money(person.next.amount)}.` : "")
      .replaceAll("{Sıradaki Taksit}", person.next ? `${day(person.next.dueDate)} · ${money(person.next.amount)}` : person.next === null ? "yok" : "")
      .replaceAll("{Kapanış}", person.balance > 0.005 ? " Ödemeniz için teşekkür ederiz." : " Bilginize sunarız.")
      // Gecikme cümlesi yoksa "Sayın X, güncel …" aynı cümledir (2.5.5 F7); varsa "Güncel …" yeni cümle.
      .replaceAll(",{Vadesi Geçen Cümlesi} Güncel", person.overdue?.count ? ",{Vadesi Geçen Cümlesi} Güncel" : ", güncel")
      .replaceAll(",{Teşekkür Cümlesi} Güncel", person.lastPayment || person.balance > 0.005 ? ", ödemeniz için teşekkür ederiz. Güncel" : ", güncel")
      .replaceAll("{Teşekkür Cümlesi}", person.lastPayment || person.balance > 0.005 ? " ödemeniz için teşekkür ederiz." : "")
      .replaceAll("{Vadesi Geçen Cümlesi}", person.overdue?.count ? ` ${person.overdue.count} kalem (${money(person.overdue.amount)}) vadesi geçmiş ödemeniz bulunmaktadır.` : "")
      .replaceAll("{Vadesi Geçen}", person.overdue?.count ? `${person.overdue.count} kalem (${money(person.overdue.amount)})` : "yok")
      .replaceAll("{Son Ödeme}", person.lastPayment ? `${day(person.lastPayment.date)} · ${money(person.lastPayment.amount)}` : "yok")
      .replaceAll("{Firma}", office || "")
      .replace(/[ \t]+\n/g, "\n")
      .trim();
  const waUrl = (wa, text) => `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
  const PREF = "hof.whatsapp.";
  const readPref = (key, fallback) => {
    try { const raw = localStorage.getItem(PREF + key); return raw === null ? fallback : raw === "1"; } catch { return fallback; }
  };
  const writePref = (key, value) => { try { localStorage.setItem(PREF + key, value ? "1" : "0"); } catch { /* özel pencere */ } };
  // WhatsApp sekmesi bir kez açılır (kullanıcı tıklamasıyla), sonraki kişilerde aynı sekme yönlendirilir: tarayıcının
  // açılır pencere engeli yalnız yeni pencere açmayı durdurur, elimizdeki sekmeyi yönlendirmeyi değil.
  const openChat = (state, person) => {
    const url = waUrl(person.wa, person.text);
    if (state.wa && !state.wa.closed) {
      try { state.wa.location.href = url; return true; } catch { /* sekme el değiştirmiş; yeniden aç */ }
    }
    const win = window.open(url, "hof-whatsapp");
    state.wa = win || null;
    return Boolean(win) || !("open" in window) || true;
  };
  // 2.4.8 W3 (plan §6 W3, S5): PDF pencerede seçilen DÖNEMLE (metindeki dönem ve bakiyeyle aynı; sunucunun hazırlık yanıtındaki range). Önceden bütün
  // hareketleri basıyordu. Dosya adı sunucunun dönemli ekstre adıyla aynı düzende ("Ekstre <Ad> <dönem>.pdf").
  const pdfDay = iso => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");
  const statementPdf = (person, range = {}, extra = "") => `/api/workspace/accounts/${encodeURIComponent(person.id)}/ekstre.pdf?${new URLSearchParams({ donem: "1", from: range.from || "", to: range.to || "" })}${extra}`;
  const downloadPdf = (person, range = {}) => {
    const a = document.createElement("a");
    a.href = statementPdf(person, range, "&download=1");
    a.download = `Ekstre ${person.name} ${range.from ? pdfDay(range.from) : "baslangic"}-${range.to ? pdfDay(range.to) : "bugun"}.pdf`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  /**
   * @param {{ kind: "statement"|"message", selection: { ids?: string[], all?: boolean, ...süzgeçler }, title?: string }} options
   */
  async function open({ kind = "message", selection, title = "", onDone = null }) {
    if (!HOF.can("accounts.view")) return HOF.toast("WhatsApp gönderimi için cari görme yetkisi gerekir.", { type: "error" });
    const state = { kind, preset: "thisMonth", templateId: TEMPLATES[0].id, template: TEMPLATES[0].text, onlyDebtors: false, data: null, picked: new Set(), preview: "", queue: [], at: 0, sent: 0, skipped: 0, auto: readPref("auto", true), pdf: kind === "statement" && readPref("pdf", true), armed: false, wa: null, batchId: `wa-${Date.now().toString(36)}` };
    let stopAuto = null;
    let apiPanel = null;
    const modal = HOF.modal({
      title: kind === "statement" ? "WhatsApp ile Ekstre Gönder" : "WhatsApp ile Mesaj Gönder",
      eyebrow: title || "CARİ",
      size: "wide",
      // 2.4.8 W4: WhatsApp Business API bağlantısı kuruluysa üstte iki yol (hof-whatsapp-api.js); bağlantı yoksa pencere bugünkü gibi (yalnız [data-wa]).
      body: '<div class="hof-wa-paths" data-wa-paths role="tablist" aria-label="Gönderim Yolu" hidden></div><div class="hof-wa-api" data-wa-api hidden></div><div class="hof-wa" data-wa><p class="hof-empty">Alıcılar hazırlanıyor…</p></div>',
      onClose: () => {
        stopAuto?.();
        apiPanel?.stop();
      },
    });
    const root = modal.dialog.querySelector("[data-wa]");
    const load = async () => {
      root.innerHTML = '<p class="hof-empty">Alıcılar hazırlanıyor…</p>';
      try {
        state.data = await HOF.api("/api/workspace/whatsapp/targets", { method: "POST", body: { ...selection, kind, preset: state.preset } });
        state.picked = new Set(state.data.recipients.filter(item => item.valid).map(item => item.id));
        state.preview = state.data.recipients.find(item => item.valid)?.id || state.data.recipients[0]?.id || "";
        prepare();
      } catch (error) {
        root.innerHTML = `<p class="hof-empty">${esc(error.message)}</p>`;
      }
    };
    const textFor = person => (kind === "statement" ? person.statement : render(state.template, person, state.data.office));
    const eligible = () => state.data.recipients.filter(item => item.valid && (!state.onlyDebtors || item.balance > 0.005));

    // Gönderime Başla'yı pasif bırakan neden (görünür yazı; Otomatik Gönder'deki data-wa-api-why düzeni).
    const startBlock = (valid, fitting) => {
      if (!state.data.recipients.length) return "Seçilen carilerde alıcı yok.";
      if (!valid.length) return "Gönderilebilecek kişi yok: seçilen carilerin numarası yok ya da hatalı, cari WhatsApp mesajı istemiyor ya da pasif.";
      if (!fitting.length) return "Borçlu cari yok; \"Yalnız Borçlu Carilere Gönder\" işaretini kaldırın.";
      return "Gönderilecek kişi seçilmedi; listeden en az bir kişi işaretleyin.";
    };

    // ---------- 1) Hazırlık ----------
    function prepare() {
      const list = state.data.recipients;
      const valid = list.filter(item => item.valid);
      // "WhatsApp Mesajı İstemiyor" ayrı sayılır (Otomatik Gönder'in eleme adlarıyla aynı); "Numarası Yok / Hatalı" yalnız telefon sorunu.
      // Pasif cari de ayrı sayılır (KARAR S-PC A; Otomatik Gönder'deki "Pasif Cari" adıyla). Sıra kuyruğunkiyle aynı: önce İstemiyor, sonra Pasif.
      const optedOut = list.filter(item => !item.valid && item.optOut);
      const passive = list.filter(item => !item.valid && !item.optOut && item.passive);
      const invalid = list.filter(item => !item.valid && !item.optOut && !item.passive);
      const picked = eligible().filter(item => state.picked.has(item.id));
      const person = list.find(item => item.id === state.preview) || valid[0];
      const fits = item => item.valid && (!state.onlyDebtors || item.balance > 0.005);
      const row = item => `<tr class="${fits(item) ? "" : "is-muted"}${item.id === state.preview ? " is-current" : ""}" data-preview="${esc(item.id)}"><td class="hof-acc-check"><input type="checkbox" data-pick="${esc(item.id)}" ${fits(item) ? "" : "disabled"} ${state.picked.has(item.id) && fits(item) ? "checked" : ""} aria-label="${esc(item.name)} gönder"></td><td><b>${esc(item.name)}</b><small>${item.phone ? esc(item.phone) : ""}${item.valid ? "" : `${item.phone ? " · " : ""}${esc(item.reason)}`}${item.valid && state.onlyDebtors && !(item.balance > 0.005) ? " · borcu yok" : ""}${item.lastSend ? ` · son gönderim ${esc(day(item.lastSend.at.slice(0, 10)))}` : ""}</small></td><td class="num">${esc(money(Math.abs(item.balance)))}<small>${item.balance > 0.005 ? "Borçlu" : item.balance < -0.005 ? "Alacaklı" : "Kapalı"}</small></td></tr>`;
      root.innerHTML = `
        <div class="hof-wa-head"><div><strong>${list.length}</strong><span>Cari</span></div><div><strong>${valid.length}</strong><span>Geçerli Numara</span></div><div class="${invalid.length ? "is-warn" : ""}" data-wa-invalid><strong>${invalid.length}</strong><span>Numarası Yok / Hatalı</span></div>${optedOut.length ? `<div data-wa-optout-count><strong>${optedOut.length}</strong><span>WhatsApp Mesajı İstemiyor</span></div>` : ""}${passive.length ? `<div data-wa-passive-count><strong>${passive.length}</strong><span>Pasif Cari</span></div>` : ""}<div><strong>${picked.length}</strong><span>Gönderilecek</span></div></div>
        <div class="hof-wa-grid">
          <div class="hof-wa-left">
            ${kind === "statement"
              ? `<label class="hof-field"><span>Ekstre Dönemi</span><select data-preset>${[["thisMonth", "Bu Ay"], ["lastMonth", "Geçen Ay"], ["last3", "Son 3 Ay"], ["all", "Tüm Hareketler"]].map(([id, label]) => `<option value="${id}" ${id === state.preset ? "selected" : ""}>${label}</option>`).join("")}</select></label>`
              : `<label class="hof-field"><span>Hazır Şablon</span><select data-template>${TEMPLATES.map(item => `<option value="${item.id}" ${item.id === state.templateId ? "selected" : ""}>${item.label}</option>`).join("")}</select></label>
                 <label class="hof-field"><span>Mesaj</span><textarea data-body rows="6" maxlength="3000">${esc(state.template)}</textarea><small>Değişken eklemek için tıklayın; her kişide kendi bilgisiyle dolar.</small></label>
                 <div class="hof-wa-vars">${VARIABLES.filter(item => !state.data.plansHidden || item !== "{Sıradaki Taksit}").map(item => `<button type="button" class="hof-chip" data-var="${esc(item)}">${esc(item)}</button>`).join("")}</div>`}
            <label class="hof-check"><input type="checkbox" data-debtors ${state.onlyDebtors ? "checked" : ""}><span>Yalnız Borçlu Carilere Gönder</span></label>
            <div class="hof-wa-list"><table class="hof-table"><thead><tr><th class="hof-acc-check"><input type="checkbox" data-pick-all aria-label="Hepsini seç" ${picked.length === eligible().length && picked.length ? "checked" : ""}></th><th>Cari</th><th class="num">Bakiye</th></tr></thead><tbody>${list.map(row).join("")}</tbody></table></div>
          </div>
          <div class="hof-wa-right">
            <p class="hof-wa-label">Ön İzleme${person ? ` · ${esc(person.name)}` : ""}</p>
            <div class="hof-wa-bubble">${person ? esc(textFor(person)).replace(/\*(.+?)\*/g, "<b>$1</b>").replace(/\n/g, "<br>") : "Alıcı yok."}</div>
            <p class="hof-edit-meta">Gönderim sırasında her kişinin mesajı WhatsApp'ta hazır açılır; siz <b>Gönder</b>'e basarsınız. Mesaj kişiye göre değiştirilebilir. ${kind === "statement" ? "Ekstrenin PDF'ini aynı sohbete ekleyebilirsiniz." : ""}</p>
          </div>
        </div>
        <div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-close>Vazgeç</button><button type="button" class="hof-button" data-start ${picked.length ? "" : "disabled"}>Gönderime Başla (${picked.length} Kişi)</button></div>
        ${picked.length ? "" : `<p class="hof-wa-api-why" data-start-why>${esc(startBlock(valid, eligible()))}</p>`}`;
    }

    // ---------- 2) Gönderim sırası ----------
    function queueView() {
      const total = state.queue.length;
      if (state.at >= total) {
        root.innerHTML = `<div class="hof-wa-done"><strong>Gönderim Tamamlandı</strong><p>${state.sent} kişiye gönderildi${state.skipped ? `, ${state.skipped} kişi atlandı` : ""}. Gönderimler carilerin kartına kaydedildi.</p></div><div class="hof-actions"><button type="button" class="hof-button" data-close>Kapat</button></div>`;
        state.armed = false;
        if (!state.finished) {
          state.finished = true;
          if (state.sent || state.skipped) onDone?.({ sent: state.sent, skipped: state.skipped });
        }
        return;
      }
      const person = state.queue[state.at];
      const text = person.text;
      root.innerHTML = `
        <div class="hof-wa-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${state.at}"><span style="width:${Math.round((state.at / total) * 100)}%"></span></div>
        <p class="hof-wa-step"><b>${state.at + 1} / ${total}</b> · ${state.sent} gönderildi${state.skipped ? ` · ${state.skipped} atlandı` : ""}</p>
        <div class="hof-wa-person"><strong>${esc(person.name)}</strong><span>${esc(person.phone)} · ${esc(money(Math.abs(person.balance)))} ${person.balance > 0.005 ? "borçlu" : person.balance < -0.005 ? "alacaklı" : ""}</span></div>
        <label class="hof-field"><span>Mesaj (bu kişiye özel düzeltebilirsiniz)</span><textarea data-current rows="10" maxlength="4000">${esc(text)}</textarea></label>
        <div class="hof-actions hof-wa-actions">
          <button type="button" class="hof-button hof-button-ghost" data-prev ${state.at ? "" : "disabled"}>← Önceki</button>
          <button type="button" class="hof-button hof-button-ghost" data-skip>Atla</button>
          <button type="button" class="hof-button hof-button-ghost" data-copy>Metni Kopyala</button>
          ${kind === "statement" ? HOF.outputButton({ kind: "pdf", href: statementPdf(person, state.data.range), label: "Cari Ekstre - PDF", tip: "Bu kişinin seçilen dönemdeki cari ekstresi PDF olarak açılır", attrs: 'target="_blank" rel="noopener"' }) : ""}
          <button type="button" class="hof-button hof-whatsapp" data-send>${state.armed && state.auto ? "Şimdi Aç" : "WhatsApp'ta Aç ve Sıradakine Geç"}</button>
        </div>
        <div class="hof-wa-auto">
          <label class="hof-check"><input type="checkbox" data-auto ${state.auto ? "checked" : ""}><span>Otomatik Sıra: WhatsApp'ta Gönder'e basıp bu pencereye dönünce sıradaki kişi kendiliğinden açılsın</span></label>
          ${kind === "statement" ? `<label class="hof-check"><input type="checkbox" data-pdf ${state.pdf ? "checked" : ""}><span>Ekstre PDF'ini kişinin adıyla kendiliğinden indir (sohbete sürükleyin)</span></label>` : ""}
        </div>
        <p class="hof-edit-meta" data-wa-hint>${state.armed && state.auto ? `WhatsApp'ta <b>Gönder</b>'e basın; bu pencereye dönünce <b>${esc(person.name)}</b> kendiliğinden açılacak. Beklemeden açmak için <b>Şimdi Aç</b>.` : "WhatsApp sekmesinde mesaj hazır gelir; <b>Gönder</b>'e basıp buraya dönün. Aynı WhatsApp sekmesi her kişide yeniden kullanılır."}</p>`;
    }
    // Bir kişinin sohbetini açar (ve ekstre PDF'ini indirir), gönderildi sayar, sıradakine geçer.
    const sendCurrent = () => {
      const person = state.queue[state.at];
      if (!person) return;
      const current = root.querySelector("[data-current]");
      if (current) person.text = current.value;
      openChat(state, person);
      if (kind === "statement" && state.pdf) downloadPdf(person, state.data.range);
      log(person, "sent", person.text);
      state.sent += 1;
      state.at += 1;
      state.armed = state.at < state.queue.length;
      queueView();
    };
    // Otomatik Sıra: kullanıcı WhatsApp'tan bu pencereye dönünce (pencere odağı / sekme görünürlüğü) sıradaki açılır.
    let returnTimer = 0;
    const onReturn = () => {
      if (!state.armed || !state.auto || state.finished || !document.body.contains(root)) return;
      clearTimeout(returnTimer);
      // Odak dönüşünden kısa süre sonra: WhatsApp penceresi kapanırken gelen anlık odak sıçramaları sayılmaz.
      returnTimer = setTimeout(() => {
        if (!state.armed || !state.auto || state.finished || !document.body.contains(root) || document.visibilityState !== "visible") return;
        sendCurrent();
      }, 600);
    };
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);
    stopAuto = () => {
      clearTimeout(returnTimer);
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
    const log = (person, status, body) => HOF.api("/api/workspace/whatsapp/log", { method: "POST", body: { batchId: state.batchId, accountId: person.id, kind, phone: person.phone, body, status } }).catch(() => {});

    root.addEventListener("change", event => {
      const target = event.target;
      if (target.matches("[data-preset]")) {
        state.preset = target.value;
        load();
      } else if (target.matches("[data-template]")) {
        state.templateId = target.value;
        state.template = TEMPLATES.find(item => item.id === target.value)?.text ?? "";
        prepare();
      } else if (target.matches("[data-debtors]")) {
        state.onlyDebtors = target.checked;
        prepare();
      } else if (target.matches("[data-pick]")) {
        target.checked ? state.picked.add(target.dataset.pick) : state.picked.delete(target.dataset.pick);
        prepare();
      } else if (target.matches("[data-pick-all]")) {
        for (const item of eligible()) target.checked ? state.picked.add(item.id) : state.picked.delete(item.id);
        prepare();
      } else if (target.matches("[data-auto]")) {
        state.auto = target.checked;
        writePref("auto", state.auto);
        queueView();
      } else if (target.matches("[data-pdf]")) {
        state.pdf = target.checked;
        writePref("pdf", state.pdf);
      }
    });
    root.addEventListener("input", event => {
      if (event.target.matches("[data-body]")) {
        state.template = event.target.value;
        const bubble = root.querySelector(".hof-wa-bubble");
        const person = state.data.recipients.find(item => item.id === state.preview);
        if (bubble && person) bubble.innerHTML = esc(textFor(person)).replace(/\*(.+?)\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
      }
    });
    root.addEventListener("click", async event => {
      const target = event.target.closest("button, tr[data-preview]");
      if (!target) return;
      if (target.matches("tr[data-preview]") && !event.target.closest("input")) {
        state.preview = target.dataset.preview;
        prepare();
        return;
      }
      if (target.dataset.var) {
        const area = root.querySelector("[data-body]");
        const at = area.selectionStart ?? area.value.length;
        area.value = `${area.value.slice(0, at)}${target.dataset.var}${area.value.slice(area.selectionEnd ?? at)}`;
        state.template = area.value;
        prepare();
        // Yazmaya kaldığı yerden devam: odak metin kutusuna, imleç eklenen değişkenin sonuna.
        const again = root.querySelector("[data-body]");
        if (again) {
          again.focus({ preventScroll: true });
          const caret = at + target.dataset.var.length;
          try { again.setSelectionRange(caret, caret); } catch { /* yok */ }
        }
        return;
      }
      if ("close" in target.dataset) return modal.close();
      if ("start" in target.dataset) {
        if (kind === "message" && !state.template.trim()) return HOF.toast("Mesajı yazın.", { type: "error" });
        state.queue = eligible().filter(item => state.picked.has(item.id)).map(item => ({ ...item, text: textFor(item) }));
        if (state.queue.length > 1 && !(await HOF.confirm({ title: "Gönderime Başlansın mı?", message: `${state.queue.length} kişiye sırayla WhatsApp mesajı hazırlanacak. Her kişide WhatsApp açılır, siz Gönder'e basarsınız.`, confirmLabel: "Başla" }))) return;
        state.at = 0;
        queueView();
        return;
      }
      const person = state.queue[state.at];
      const current = root.querySelector("[data-current]");
      if (person && current) person.text = current.value;
      if ("send" in target.dataset) {
        sendCurrent();
      } else if ("skip" in target.dataset) {
        log(person, "skipped", "");
        state.skipped += 1;
        state.at += 1;
        queueView();
      } else if ("prev" in target.dataset) {
        state.at = Math.max(0, state.at - 1);
        state.armed = false;
        queueView();
      } else if ("copy" in target.dataset) {
        try {
          await navigator.clipboard.writeText(person.text);
          HOF.toast("Metin kopyalandı.", { type: "success" });
        } catch {
          current?.select();
          HOF.toast("Metni seçtim; Ctrl+C ile kopyalayın.", { type: "info" });
        }
      }
    });
    // ---------- 2.4.8 W4: yol seçimi (Otomatik Gönder / WhatsApp Web ile Gönder) ----------
    // Bugünkü wa.me yolu KALDIRILMAZ: bağlantı varken de ikinci sekmede aynen çalışır (Otomatik Sıra, kişi adıyla PDF, dönem). Otomatik yol öndedir ve
    // kullanılabiliyorsa (yetki, lisans, sınanmış bağlantı, şablon son denetimde hazır) varsayılandır; kullanılamıyorsa sekmede nedeni görünür.
    const paths = modal.dialog.querySelector("[data-wa-paths]");
    const apiRoot = modal.dialog.querySelector("[data-wa-api]");
    const titleNode = modal.dialog.querySelector(".hof-modal-title");
    const baseTitle = titleNode?.textContent || "";
    let manualLoaded = false;
    const showPath = which => {
      for (const tab of paths.querySelectorAll("[data-wa-path]")) {
        const on = tab.dataset.waPath === which;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.classList.toggle("is-active", on);
        tab.tabIndex = on ? 0 : -1;
      }
      apiRoot.hidden = which !== "api";
      root.hidden = which !== "manual";
      if (titleNode) titleNode.textContent = which === "api" ? "WhatsApp ile Otomatik Gönder" : baseTitle;
      if (which === "api" && !apiPanel) apiPanel = HOF.whatsappApi.mount(apiRoot, { kind: kind === "statement" ? "statement" : "reminder", selection, info: apiInfo, onDone });
      if (which === "manual" && !manualLoaded) {
        manualLoaded = true;
        load();
      }
    };
    let apiInfo = null;
    const begin = async () => {
      apiInfo = HOF.whatsappApi ? await HOF.whatsappApi.status() : null;
      if (!apiInfo?.configured) {
        manualLoaded = true;
        return load();
      }
      const apiKind = kind === "statement" ? "statement" : "reminder";
      const block = HOF.whatsappApi.usageBlock(apiInfo);
      paths.innerHTML = `<button type="button" role="tab" class="hof-wa-path" data-wa-path="api"><b>Otomatik Gönder</b><small>${block ? esc(block) : "WhatsApp Business API: seçin, Gönder'e basın; iletiler ve PDF kendiliğinden gider"}</small></button>
        <button type="button" role="tab" class="hof-wa-path" data-wa-path="manual"><b>WhatsApp Web ile Gönder</b><small>Kendi WhatsApp'ınızla tek tek: her kişide Gönder'e siz basarsınız</small></button>`;
      paths.hidden = false;
      showPath(HOF.whatsappApi.ready(apiInfo, apiKind) ? "api" : "manual");
    };
    modal.dialog.addEventListener("click", event => {
      const tab = event.target.closest("[data-wa-path]");
      if (tab && paths.contains(tab)) showPath(tab.dataset.waPath);
    });
    paths.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      const tabs = [...paths.querySelectorAll("[data-wa-path]")];
      const at = tabs.indexOf(document.activeElement);
      if (at < 0) return;
      event.preventDefault();
      const next = tabs[(at + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      showPath(next.dataset.waPath);
    });
    apiRoot.addEventListener("click", event => {
      if (event.target.closest("[data-wa-api-close]")) modal.close();
    });
    begin();
  }

  // Tek cari: ekstre, mesaj ya da doğrudan sohbet.
  function forAccount(account) {
    const chooser = HOF.modal({
      title: "WhatsApp",
      eyebrow: account.name,
      body: `<div class="hof-acc-choices">
          <button type="button" class="hof-acc-choice" data-kind="statement"><b>Ekstre Gönder</b><small>${HOF.can("plans.view") ? "Hareketler, güncel bakiye ve sıradaki taksit hazır mesaj olarak" : "Hareketler ve güncel bakiye hazır mesaj olarak"}</small></button>
          <button type="button" class="hof-acc-choice" data-kind="message"><b>Mesaj Gönder</b><small>Hazır şablon ya da kendi mesajınız ({Ad}, {Bakiye} ile)</small></button>
          <button type="button" class="hof-acc-choice is-plain" data-kind="chat"><b>Sohbeti Aç</b><small>Boş sohbet</small></button>
        </div><div class="hof-wa-history" data-history></div><div class="hof-actions">${
          // 2.5.0 W-3: KVKK silme talebi — yalnız yönetici (sunucu da system.manage ister).
          HOF.can("system.manage") ? '<button type="button" class="hof-button hof-button-danger-ghost" data-wa-kvkk>Gönderim Kayıtlarını Sil (KVKK)</button>' : ""
        }<button type="button" class="hof-button hof-button-ghost" data-close>Vazgeç</button></div>`,
    });
    // 2.5.0 W-3 (KULLANICI KARARI S-W3 + S35 / S42): carinin WhatsApp gönderim kayıtlarındaki ileti içeriği ve telefon numarası hemen silinir; tarih ve sonuç kalır
    // (aynı döneme ikinci ileti gitmez). Bekleyen gönderimi "Atlandı — Silme Talebi" olur.
    async function eraseRecords() {
      const sure = await HOF.confirm({
        title: "Gönderim Kayıtları Silinsin mi?",
        message: `${account.name} için WhatsApp gönderim kayıtlarındaki ileti içeriği, ekstre PDF'i ve telefon numarası silinecek; bekleyen gönderimi gönderilmeyecek. Tarih ve gönderim sonucu kalır (bu döneme ikinci ileti gitmez). Cari kartı değişmez. İşlem geri alınamaz.`,
        confirmLabel: "Sil",
        danger: true,
      });
      if (!sure) return;
      try {
        const answer = await HOF.api("/api/workspace/whatsapp/kvkk-erase", { method: "POST", body: { accountId: account.id, confirm: true } });
        chooser.close();
        HOF.toast(`Gönderim kayıtları silindi: ${Number(answer?.jobs || 0) + Number(answer?.manual || 0)} kayıt${answer?.skipped ? `, ${answer.skipped} bekleyen gönderim atlandı` : ""}.`, { type: "success" });
      } catch (error) {
        HOF.toast(error?.message || "Gönderim kayıtları silinemedi.", { type: "error" });
      }
    }
    HOF.api(`/api/workspace/whatsapp/history?accountId=${encodeURIComponent(account.id)}`)
      .then(rows => {
        const box = chooser.dialog.querySelector("[data-history]");
        if (!box || !rows?.length) return;
        // 2.4.8 W4 (plan §6 W4): yol (Otomatik / Elle), durum ve neden — otomatik satırlar sunucunun durum etiketiyle (wa_jobs).
        const kindText = row => (row.kind === "statement" ? "Ekstre" : row.kind === "reminder" ? "Ödeme Hatırlatma" : "Mesaj");
        const line = row => row.channel === "api"
          ? `${esc(HOF.formatDate(row.at))} · ${kindText(row)} · Otomatik · ${esc(row.stateLabel || "")}${row.reason ? ` (${esc(row.reason)})` : ""}${row.contentErased ? " · İçerik Silindi" : ""}${row.actorName ? ` · ${esc(row.actorName)}` : ""}`
          : `${esc(HOF.formatDate(row.at))} · ${kindText(row)} · Elle${row.status === "skipped" ? " (atlandı)" : ""}${row.actorName ? ` · ${esc(row.actorName)}` : ""}`;
        box.innerHTML = `<p class="hof-wa-label">Son Gönderimler</p><ul>${rows.slice(0, 5).map(row => `<li data-wa-history="${esc(row.channel || "manual")}">${line(row)}</li>`).join("")}</ul>`;
      })
      .catch(() => {});
    chooser.dialog.addEventListener("click", event => {
      if (event.target.closest("[data-wa-kvkk]")) return void eraseRecords();
      const button = event.target.closest("[data-kind], [data-close]");
      if (!button) return;
      chooser.close();
      if (button.dataset.kind === "chat") return account.wa && window.open(`https://wa.me/${account.wa}`, "hof-whatsapp");
      if (button.dataset.kind) open({ kind: button.dataset.kind, selection: { ids: [account.id] }, title: account.name });
    });
  }

  HOF.whatsapp = { open, forAccount, render, waUrl };
})();
