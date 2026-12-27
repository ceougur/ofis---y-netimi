/* DestekOfis — ortadaki tabloda sütun ekleme, silme (v2.0.6) ve sıralama (2.5.4).
 * Yönetici bir sütun başlığının üzerine gelince başlığın üst kenarında küçük bir çubuk çıkar: "+ Ekle", "⇄ Sırala" ve kırmızı "× Sil".
 *  - Ekle: o sütunun hemen sağına, sekmedeki her satıra boş hücreyle yeni bir sütun ekler (adı sorulur). Değerleri
 *    kartta ✎ / Düzenle ile yazılır.
 *  - Sil: sütunun tamamını (başlık ve tüm satırlardaki hücreler) kaldırır; sağdaki sütunlar sola kayar. Dolu hücre varsa
 *    önce sorar. Kaynak Excel/Sheets değişmez; "Geri al" ya da Yönetim → Silinenler ile geri gelir.
 *  - Sırala: sekmenin sütunları ↑ ↓ ile dizilir; sıra bütün bilgisayarlarda geçerlidir (sunucuda, sekme başına).
 * Çubuk başlığın içine yazılmaz (yüzen tek öğe): kolon adları, genişlik tutamacı ve sıralama etkilenmez. Serbest
 * sayfalarda sütunlar ızgaranın kendi araçlarıyla yönetilir; orada çıkmaz. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  let bar = null;
  let target = null;
  let hideTimer = 0;

  const FLAGGED = "⚠ İşaretlenen hatalar"; // paketin birden çok sekmeden satır toplayan görünümü: sütun işlemi yapılmaz
  const canOrder = () => Boolean(HOF.user) && HOF.can("sources.manage") && !HOF.free?.isActive?.() && activeTab() !== FLAGGED && HOF.tabColumns(activeTab()).order.length > 1;
  const allowed = () => Boolean(HOF.user) && HOF.can("sources.manage") && !HOF.free?.isActive?.() && activeTab() !== FLAGGED && !HOF.hasOpenModal();
  const activeTab = () => (HOF.activeTab && HOF.activeTab()) || "";
  const tabRows = () => {
    const tab = activeTab();
    return (HOF.data?.rows || []).filter(row => !row.__hofFree && (!tab || row.__sheet === tab));
  };
  const labelOf = column => (HOF.columnLabel ? HOF.columnLabel(column) : column);

  function ensureBar() {
    if (bar) return bar;
    bar = HOF.el(
      "div",
      { class: "hof-colops", role: "toolbar", "aria-label": "Sütun işlemleri" },
      '<button type="button" class="hof-colops-add" data-colop="add" title="Bu sütunun sağına, tüm satırlara yeni bir sütun ekle">+ Ekle</button><button type="button" class="hof-colops-order" data-colop="order" title="Bu sekmenin sütunlarını sırala">⇄ Sırala</button><button type="button" class="hof-colops-del" data-colop="del" title="Bu sütunu başlığı ve tüm hücreleriyle sil">× Sil</button>',
    );
    document.body.appendChild(bar);
    bar.addEventListener("mouseenter", () => clearTimeout(hideTimer));
    bar.addEventListener("mouseleave", scheduleHide);
    bar.addEventListener("click", event => {
      const button = event.target.closest("[data-colop]");
      if (!button || !target) return;
      event.preventDefault();
      event.stopPropagation();
      const th = target;
      hide();
      if (button.dataset.colop === "add") addColumn(th);
      else if (button.dataset.colop === "order") openOrder(HOF.columnOf(th));
      else removeColumn(th);
    });
    return bar;
  }
  function hide() {
    clearTimeout(hideTimer);
    bar?.classList.remove("is-visible");
    target?.classList.remove("hof-colops-target");
    target = null;
  }
  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 220);
  }
  // Çubuk başlığın üst kenarına, ortasına oturur; tablonun görünen alanının dışına taşmaz.
  function place(th) {
    const rect = th.getBoundingClientRect();
    const clip = th.closest(".dynamic-table-wrap")?.getBoundingClientRect() || rect;
    const left = Math.max(rect.left, clip.left);
    const right = Math.min(rect.right, clip.right);
    if (right - left < 24 || rect.bottom < Math.max(0, clip.top) || rect.top > Math.min(window.innerHeight, clip.bottom)) return hide();
    const element = ensureBar();
    element.classList.add("is-visible");
    const width = element.offsetWidth;
    const x = Math.min(Math.max(clip.left + 4, (left + right) / 2 - width / 2), clip.right - width - 4);
    element.style.left = `${Math.round(x)}px`;
    // Yeni ana ekranda başlık satırı alçaktır: çubuk yazıyı örtmesin diye biraz yukarıda durur, başlığa değmeyi sürdürür.
    element.style.top = `${Math.round(rect.top - (HOF.home ? element.offsetHeight - 6 : element.offsetHeight / 2))}px`;
    if (target !== th) {
      target?.classList.remove("hof-colops-target");
      th.classList.add("hof-colops-target");
    }
    target = th;
  }

  document.addEventListener("mouseover", event => {
    const node = event.target;
    if (!node?.closest) return;
    if (node.closest(".hof-colops")) return clearTimeout(hideTimer);
    const th = node.closest(".dynamic-table thead th");
    // Genişlik tutamacını sürüklerken çubuk çıkmaz.
    if (th && allowed() && !th.closest(".hof-col-dragging") && !node.closest(".hof-col-grip")) {
      clearTimeout(hideTimer);
      place(th);
      return;
    }
    if (target) scheduleHide();
  });
  const follow = () => {
    if (target) target.isConnected ? place(target) : hide();
  };
  window.addEventListener("scroll", follow, true);
  window.addEventListener("resize", follow);

  // Eklenen sütuna kaydırır ve kısa süre vurgular (tablo yeniden çizilene kadar bekler).
  function reveal(column) {
    const started = Date.now();
    const look = () => {
      const table = document.querySelector(".dynamic-table");
      const heads = table ? HOF.tableHeaders(table) : [];
      const index = heads.indexOf(column);
      if (index < 0) {
        if (Date.now() - started < 5000) requestAnimationFrame(look);
        return;
      }
      const th = table.tHead.rows[0].cells[index];
      th.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      const cells = [th, ...[...table.tBodies[0].rows].slice(0, 60).map(row => row.cells[index]).filter(Boolean)];
      for (const cell of cells) {
        cell.classList.remove("hof-col-flash");
        void cell.offsetWidth;
        cell.classList.add("hof-col-flash");
        setTimeout(() => cell.classList.remove("hof-col-flash"), 2000);
      }
    };
    requestAnimationFrame(look);
  }

  function addColumn(th) {
    const after = HOF.columnOf(th);
    const tab = activeTab();
    const count = tabRows().length;
    HOF.formModal({
      title: "Sütun Ekle",
      eyebrow: tab ? `TABLO · ${tab}` : "TABLO",
      introHtml: `<p class="hof-modal-text">“<b>${esc(labelOf(after))}</b>” sütununun hemen sağına${count ? `, bu sekmedeki <b>${count.toLocaleString("tr-TR")} satırın</b> hepsine boş hücreyle` : ""} yeni bir sütun eklenir. Değerleri kartta <b>✎</b> ya da <b>Düzenle</b> ile yazılır. Kaynak Excel/Sheets dosyanız değişmez.</p>`,
      fields: [{ name: "name", label: "Sütun Adı", value: "Yeni sütun", maxlength: 60, required: true, autofocus: true }],
      submitLabel: "Sütunu Ekle",
      onOpen: dialog => dialog.querySelector('input[name="name"]')?.select(),
      onSubmit: async data => {
        const result = await HOF.api("/api/workspace/columns/add", { method: "POST", body: { tab, after, name: data.name } });
        HOF.refreshData();
        reveal(result.name);
        HOF.toast(`“${result.name}” sütunu eklendi.`, {
          type: "success",
          action: {
            label: "Geri Al",
            onClick: async () => {
              try {
                await HOF.api("/api/workspace/columns/hide", { method: "POST", body: { tab, column: result.name } });
                HOF.refreshData();
              } catch (error) {
                HOF.toastError(error);
              }
            },
          },
        });
      },
    });
  }

  async function removeColumn(th) {
    const column = HOF.columnOf(th);
    const label = labelOf(column);
    const tab = activeTab();
    const filled = tabRows().filter(row => String(row[column] ?? "").trim()).length;
    if (filled) {
      const confirmed = await HOF.confirm({
        title: `“${label}” sütununu sil`,
        message: `Bu sütun ${filled.toLocaleString("tr-TR")} kayıtta dolu. Sütun başlığı ve tüm satırlardaki hücreleriyle tablodan, kartlardan, aramadan ve Excel çıktısından kalkar; sağdaki sütunlar sola kayar. Kaynak Excel/Sheets dosyanız değişmez; Yönetim → Silinenler'den geri yüklenir.`,
        confirmLabel: "Sütunu Sil",
        danger: true,
      });
      if (!confirmed) return;
    }
    try {
      const result = await HOF.api("/api/workspace/columns/hide", { method: "POST", body: { tab, column } });
      HOF.refreshData();
      HOF.toast(`“${label}” sütunu silindi${filled ? ` (${filled.toLocaleString("tr-TR")} dolu hücre)` : ""}.`, {
        type: "success",
        action: {
          label: "Geri Al",
          onClick: async () => {
            try {
              await HOF.api("/api/workspace/columns/unhide", { method: "POST", body: { tab: result.tab, column } });
              HOF.refreshData();
              reveal(column);
            } catch (error) {
              HOF.toastError(error);
            }
          },
        },
      });
    } catch (error) {
      HOF.toastError(error);
    }
  }

  // ---------- Sütunları Sırala (2.5.4) ----------
  const saveOrder = (tab, order, expected) => HOF.api("/api/workspace/columns/order", { method: "POST", body: { tab, order, ...(expected ? { expected } : {}) } });
  async function openOrder(focusColumn = "") {
    if (!canOrder()) return;
    const tab = activeTab();
    let initial = [...HOF.tabColumns(tab).order];
    let linked = false;
    try {
      linked = Boolean((await HOF.api("/api/workspace/dataset")).linked);
    } catch {
      linked = false; // yalnız düğmenin adı
    }
    const item = column => `<li data-column="${esc(column)}" tabindex="0"><span class="hof-order-name">${esc(labelOf(column))}</span><span class="hof-order-actions"><button type="button" class="hof-mini" data-move="up" title="Yukarı Al" aria-label="Yukarı Al">↑</button><button type="button" class="hof-mini" data-move="down" title="Aşağı Al" aria-label="Aşağı Al">↓</button><button type="button" class="hof-mini" data-move="top">Başa Al</button></span></li>`;
    const modal = HOF.modal({
      title: "Sütunları Sırala",
      eyebrow: tab ? `TABLO · ${tab}` : "TABLO",
      body: `<p class="hof-modal-text">Sıra bütün bilgisayarlarda, kartta, Yeni Kayıt formunda ve Excel çıktısında geçerlidir. Klavyede satırı seçip <b>Alt + ↑</b> / <b>Alt + ↓</b> kullanabilirsiniz. Kaynak Excel/Sheets dosyanız değişmez.</p>
        <ol class="hof-order-list">${initial.map(item).join("")}</ol>
        <p class="hof-form-error" role="alert"></p>
        <div class="hof-actions hof-order-foot"><button type="button" class="hof-button hof-button-ghost" data-order-source>${linked ? "Sheets'teki" : "Excel'deki"} Sıraya Dön</button><button type="button" class="hof-button hof-button-ghost" data-cancel>Vazgeç</button><button type="button" class="hof-button" data-order-save>Sırayı Kaydet</button></div>`,
    });
    const { dialog } = modal;
    const list = dialog.querySelector(".hof-order-list");
    const error = dialog.querySelector(".hof-form-error");
    const current = () => [...list.children].map(node => node.dataset.column);
    const move = (row, where, focus) => {
      const before = where === "top" ? list.firstElementChild : where === "up" ? row.previousElementSibling : row.nextElementSibling?.nextElementSibling;
      if (where === "down" ? row.nextElementSibling : row.previousElementSibling) list.insertBefore(row, before || null);
      focus.focus({ preventScroll: true });
      row.scrollIntoView({ block: "nearest" });
    };
    list.addEventListener("click", event => {
      const button = event.target.closest("[data-move]");
      if (button) move(button.closest("li"), button.dataset.move, button);
    });
    list.addEventListener("keydown", event => {
      if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
      const row = event.target.closest("li");
      event.preventDefault();
      move(row, event.key === "ArrowUp" ? "up" : "down", event.target);
    });
    dialog.querySelector("[data-cancel]").onclick = () => modal.close();
    const submit = async order => {
      const buttons = [...dialog.querySelectorAll(".hof-order-foot button")];
      buttons.forEach(button => (button.disabled = true));
      error.textContent = "";
      const previous = initial;
      try {
        await saveOrder(tab, order, initial);
      } catch (failure) {
        buttons.forEach(button => (button.disabled = false));
        error.textContent = failure.message;
        // Sütunlar bu arada değişmiş: güncel liste gelir, yönetici yeniden dizer.
        if (Array.isArray(failure.data?.order)) {
          initial = failure.data.order;
          list.innerHTML = initial.map(item).join("");
          HOF.refreshData();
        }
        return;
      }
      modal.close();
      HOF.refreshData();
      HOF.toast("Sütun sırası kaydedildi.", {
        type: "success",
        action: {
          label: "Geri Al",
          onClick: async () => {
            try {
              await saveOrder(tab, previous);
              HOF.refreshData();
            } catch (failure) {
              HOF.toastError(failure);
            }
          },
        },
      });
    };
    dialog.querySelector("[data-order-save]").onclick = () => submit(current());
    dialog.querySelector("[data-order-source]").onclick = () => submit(null);
    const start = [...list.children].find(node => node.dataset.column === focusColumn) || list.firstElementChild;
    requestAnimationFrame(() => {
      start?.focus({ preventScroll: true });
      start?.scrollIntoView({ block: "nearest" });
    });
  }

  HOF.colops = { hide, canOrder, openOrder };
})();
