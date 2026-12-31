/* DestekOfis — eski sürümden kalan yanlış Alış Fiyatı sorusu (2.5.8 ET-64, S-258-14 = A; sunucu routes/stock.mjs price-review). Yalnız yöneticiye, açılıştan sonra; liste boşsa hiçbir şey
   görünmez. Arşivde, düzeltme oturumunda ve salt okunur lisansta sorulmaz. Seçilenler düzelir, seçilmeyenler yeniden sorulmaz; pencere kapatılırsa sonraki girişte yine sorulur. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const esc = value => HOF.esc(value);
  const URL = "/api/workspace/stock/price-review";
  const price = value => (Number(value) > 0 ? `₺${HOF.office?.priceText?.(value) || Number(value).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}` : "Fiyat Yok");

  function render(items) {
    const opening = items.some(item => item.opening);
    return `<p class="hof-modal-text">Bu ürünlere yanlış fiyattan girilen bir alış sonradan iptal edilmiş, silinmiş ya da düzeltilmiş; programın eski sürümü kartın Alış Fiyatı'nı geri almamış. Stok değeri bu yüzden yanlış görünebilir.</p>
      <p class="hof-modal-text">Doğru Görünen Alış Fiyatı, duran alışlardan ve elle yazılan fiyatlardan bulundu. Düzeltilecek ürünleri seçin: fiyat, karta elle yazılmış gibi kaydedilir. Seçmediğiniz ürünlerin fiyatı değişmez ve yeniden sorulmaz.</p>
      ${opening ? `<p class="hof-modal-text" data-price-opening>Bu ürünlerden bazıları yeni yıla da yanlış fiyattan devredilmiş. Yeni yılın açılış stoğu için Yönetim › Yıl Sonu Devri'nde Devri Yenile'yi bir kez çalıştırın.</p>` : ""}
      <table class="hof-table" data-price-table><thead><tr><th><input type="checkbox" data-price-all aria-label="Bütün ürünleri seç"></th><th>Ürün</th><th>Karttaki Alış Fiyatı</th><th>Doğru Görünen Alış Fiyatı</th></tr></thead><tbody>
      ${items.map(item => `<tr><td><input type="checkbox" data-price-pick="${esc(item.id)}" aria-label="${esc(`${item.name} seç`)}"></td><td>${esc(item.name)}</td><td class="num">${esc(price(item.card))}</td><td class="num">${esc(price(item.price))}</td></tr>`).join("")}
      </tbody></table>
      <p class="hof-modal-text" data-price-why role="status"></p>
      <div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-price-keep>Hiçbirini Değiştirme</button><button type="button" class="hof-button" data-price-fix disabled>Seçilenleri Düzelt</button></div>`;
  }

  function doneText({ fixed, kept, decided, skipped }) {
    const parts = [];
    if (fixed) parts.push(`${fixed} ürünün Alış Fiyatı düzeltildi.`);
    if (kept) parts.push(`${kept} ürünün fiyatı olduğu gibi kaldı.`);
    if (decided) parts.push(`${decided} ürün için başka biri bu arada karar vermiş; onlara dokunulmadı.`);
    if (skipped) parts.push(`${skipped} ürünün kartı bu arada değişmiş; onlara dokunulmadı.`);
    return parts.join(" ");
  }

  function show(items) {
    const modal = HOF.modal({ title: "Alış Fiyatı Yanlış Kalmış Ürünler", eyebrow: "STOK", size: "wide", body: render(items) });
    const root = modal.dialog;
    const picks = [...root.querySelectorAll("[data-price-pick]")];
    const all = root.querySelector("[data-price-all]");
    const fix = root.querySelector("[data-price-fix]");
    const why = root.querySelector("[data-price-why]");
    const picked = () => new Set(picks.filter(box => box.checked).map(box => box.dataset.pricePick));
    const paint = () => {
      const { size } = picked();
      fix.disabled = !size;
      all.checked = size === picks.length;
      why.textContent = size ? `${size} ürün düzeltilecek.` : "Düzeltmek için ürün seçin.";
    };
    paint();
    root.addEventListener("change", event => {
      if (event.target === all) for (const box of picks) box.checked = all.checked;
      paint();
    });
    let busy = false;
    const send = async chosen => {
      if (busy) return;
      busy = true;
      try {
        const result = await HOF.api(URL, { method: "POST", body: { items: items.map(({ id, card, price: right }) => ({ id, card, price: right, fix: chosen.has(id) })) } });
        modal.close();
        HOF.toast(doneText(result), { type: result.skipped || result.decided ? "info" : "success", timeout: 7000 });
      } catch (error) {
        HOF.toastError(error);
      } finally {
        busy = false;
      }
    };
    root.addEventListener("click", event => {
      if (event.target.closest("[data-price-keep]")) return send(new Set());
      if (event.target.closest("[data-price-fix]") && picked().size) return send(picked());
    });
  }

  async function ask() {
    if (!HOF.can("system.manage") || HOF.archiveYear || HOF.renewSession || HOF.user?.license?.writable === false) return;
    let items = [];
    try {
      ({ items } = await HOF.api(URL, { background: true }));
    } catch {
      return; // bağlantı yok: sonraki girişte sorulur
    }
    if (!items?.length) return;
    // Açık pencerenin üstüne çıkmaz; kullanıcı onu kapatınca gelir.
    const wait = () => (document.querySelector(".hof-modal-backdrop") ? setTimeout(wait, 3000) : show(items));
    wait();
  }
  HOF.whenReady(() => setTimeout(ask, 3000));
  HOF.priceReview = { ask };
})();
