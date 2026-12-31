/* DestekOfis — açılış yükleyicisi.
 * 1) Oturumu doğrular (yoksa giriş ekranı, zorunluysa parola değişimi),
 * 2) ofis geneli ayarları ve merkezi notları sunucudan alır,
 * 3) tarayıcı deposunu sunucuyla eşleyen köprüyü kurar,
 * 4) ancak bundan sonra arayüz paketini yükler. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const html = document.documentElement;
  const storage = window.localStorage;
  const proto = Storage.prototype;
  const rawGet = proto.getItem;
  const rawSet = proto.setItem;
  const rawRemove = proto.removeItem;
  const localGet = key => rawGet.call(storage, key);
  const localSet = (key, value) => rawSet.call(storage, key, value);
  const localRemove = key => rawRemove.call(storage, key);

  const SETTING_KEYS = {
    "hukuk-ofisi-sheet-url": "sheetUrl",
    "hukuk-ofisi-sync-minutes": "syncMinutes",
    "hukuk-ofisi-ai-mapping": "aiMapping",
    "hukuk-ofisi-active-source-label": "activeSourceLabel",
  };
  const NOTES_KEY = "hukuk-ofisi-notlar";
  let clientVersion = 0;
  let notesCursor = "";
  let appLoaded = false;
  // 10.10.2026 (test/e2e/acilis-yanit-yaris.mjs): sayfa ayrılırken (yenileme, gezinme) tarayıcı açılışın yolda kalan isteklerini keser.
  // Kesilen istek açılışı düşürür; sayfa zaten gidiyordur — "Sunucuya bağlanılamadı" ekranı ve konsol hatası yanıltıcıdır, yazılmaz.
  // Geri/ileri önbelleğinden dönen sayfada (pageshow persisted) işaret kalkar.
  let leaving = false;
  addEventListener("pagehide", () => {
    leaving = true;
  });
  addEventListener("pageshow", event => {
    if (event.persisted) leaving = false;
  });
  // Beklenen biçimde olmayan yanıt (ör. JSON olmayan gövde → `{}`) uygulanmaz: client-state'te ayarlar nesnesi, notlarda dizi olmalı.
  const isClientState = state => Boolean(state && typeof state === "object" && state.settings && typeof state.settings === "object");
  const notesOf = payload => (payload && Array.isArray(payload.notes) ? payload.notes : null);

  const splash = () => document.getElementById("hof-splash");
  const hideSplash = () => {
    const node = splash();
    if (!node) return;
    node.classList.add("is-hidden");
    setTimeout(() => node.remove(), 300);
  };
  const setSplashText = text => {
    const target = splash()?.querySelector("p");
    if (target) target.textContent = text;
  };

  // ---------- Sunucu ⇄ tarayıcı deposu köprüsü ----------
  const applySettings = settings => {
    HOF.settings = { ...HOF.settings, ...settings };
    localSet("hukuk-ofisi-sheet-url", settings.sheetUrl || "");
    localSet("hukuk-ofisi-sync-minutes", String(settings.syncMinutes || "5"));
    localSet("hukuk-ofisi-active-source-label", settings.activeSourceLabel || (settings.sheetUrl ? "Google Sheets" : "Çalışma Tablosu"));
    if (settings.aiMapping) localSet("hukuk-ofisi-ai-mapping", settings.aiMapping);
    else localRemove("hukuk-ofisi-ai-mapping");
  };
  HOF.applyClientState = state => {
    if (!isClientState(state)) return false;
    clientVersion = state.version;
    // Seçili veri oturumu (v2.0.1; hof-live.js başka oturumun olaylarını süzer, hof-sessions.js seçiciyi çizer).
    if (state.datasetKey) HOF.datasetKey = state.datasetKey;
    if (state.sessionCount) HOF.sessionCount = state.sessionCount;
    applySettings(state.settings);
    HOF.emit("settings", HOF.settings);
    return true;
  };

  const parseNotes = value => {
    try {
      const parsed = JSON.parse(value || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  };

  async function loadClientState() {
    let state = await HOF.api("/api/workspace/client-state");
    if (!isClientState(state)) throw new Error("Sunucunun yanıtı okunamadı. Sayfayı yenileyin.");
    const legacySheet = localGet("hukuk-ofisi-sheet-url");
    // v1.0.0'dan geçiş: kaynak henüz sunucuda yoksa, bu tarayıcıdaki kaynak yetkili kullanıcı tarafından ofise taşınır.
    // v2.0.17: yalnız gerçek bir Google Sheets bağlantısı taşınır. Programın kendi iç anahtarı ("dataset://…") şirket
    // değişince tarayıcıda kalır; boş şirkete taşınsaydı şirket "Google Sheets'e bağlı" görünürdü (sahte kaynak).
    if (!state.sheetUrlSet && legacySheet && /^https?:\/\//i.test(legacySheet) && HOF.can("sources.manage")) {
      try {
        const saved = await HOF.api("/api/workspace/client-state", { method: "PUT", body: { key: "sheetUrl", value: legacySheet } });
        if (isClientState(saved)) state = saved;
        HOF.toast("Bu bilgisayardaki veri kaynağı ofisin ortak kaynağı yapıldı.", { type: "success" });
      } catch (error) {
        console.warn("[DestekOfis] Kaynak aktarılamadı", error);
      }
    }
    if (!state.sheetUrlSet && legacySheet && /^https?:\/\//i.test(legacySheet)) {
      state = { ...state, settings: { ...state.settings, sheetUrl: legacySheet } };
    }
    HOF.applyClientState(state);
    // 2.5.0 BS-7: bu şirketin verisi programın daha yeni bir sürümüyle açılmışsa şirket yalnız görüntülenir (şerit: hof-license.js).
    HOF.schemaGate = state.schemaGate || null;

    const importFlag = `hof-notes-imported:${state.instanceId}`;
    if (!localGet(importFlag)) {
      const legacyNotes = parseNotes(localGet(NOTES_KEY));
      if (Object.keys(legacyNotes).length && HOF.can("notes.write")) {
        try {
          const result = await HOF.api("/api/workspace/case-notes/import", { method: "POST", body: { notes: legacyNotes } });
          if (result.imported) HOF.toast(`${result.imported} yerel not merkezi sunucuya aktarıldı.`, { type: "success" });
        } catch (error) {
          console.warn("[DestekOfis] Notlar aktarılamadı", error);
        }
      }
      localSet(importFlag, "1");
    }
    // Notlar okunamazsa açılış durmaz: bu tarayıcıdaki notlar kalır, imleç boş kalır ve ilk eşitleme (poll) hepsini yeniden alır.
    const notes = await HOF.api("/api/workspace/case-notes");
    const list = notesOf(notes);
    if (!list) return;
    const map = {};
    for (const item of list) map[item.caseKey] = item.note;
    localSet(NOTES_KEY, JSON.stringify(map));
    notesCursor = notes.serverTime || "";
  }

  const MANAGED = new Set(["sheetUrl", "syncMinutes", "aiMapping"]);
  async function pushSetting(key, value, previous) {
    if (MANAGED.has(key) && !HOF.can("sources.manage")) {
      if (previous == null) localRemove(Object.keys(SETTING_KEYS).find(name => SETTING_KEYS[name] === key));
      else localSet(Object.keys(SETTING_KEYS).find(name => SETTING_KEYS[name] === key), previous);
      HOF.toast("Veri kaynağı ayarlarını yalnızca yönetici değiştirebilir.", { type: "error" });
      return;
    }
    if (!MANAGED.has(key)) return;
    try {
      const state = await HOF.api("/api/workspace/client-state", { method: "PUT", body: { key, value } });
      HOF.applyClientState(state);
    } catch (error) {
      // Sunucu kabul etmediyse (ör. veri kaynağı artık Ayarlar → Veri'den yönetilir) tarayıcıdaki değer eski hâline döner.
      const storageKey = Object.keys(SETTING_KEYS).find(name => SETTING_KEYS[name] === key);
      if (previous == null) localRemove(storageKey);
      else localSet(storageKey, previous);
      HOF.toastError(error);
    }
  }

  // ---------- Görüşme notu (Notu Kaydet; derlenmiş paket, dt) ----------
  // Yazı önce tarayıcıya, sonra merkeze yazılır; "kaydedildi" yalnız merkezin yanıtından sonra söylenir. Kutu son basıştan beri değişmediyse paket göndermez; o basış merkeze ulaşmadıysa aynı yazı
  // yeniden gönderilir (HOF.noteUnsent). Kayıt no → SON basış: { text, seen: kutunun açılıştaki yazısı, known: bu kullanıcının bu kayıtta gördüğü ve yazdığı notlar, open ve title: basıldığında açık kayıt, before: basıştan önce tarayıcıda duran not, prior: o notu yazan önceki basış, failed: merkeze ulaşmadı }.
  const notePresses = new Map();
  const centralBefore = press => (press.prior?.failed ? centralBefore(press.prior) : press.before); // basıştan önce merkezde duran not
  /** Kutudaki yazı merkeze gidemeyen yazı mı. true: yeniden gönderilir; false: gidemeyen yazı yok; "degisti": kaydın notu bu arada başka yerde değişmiş (eşitleme ya da öbür sekme tarayıcıya yeni notu yazmış) — o not ezilmez, kullanıcıya söylenir. */
  HOF.noteUnsent = (key, text) => {
    const press = notePresses.get(String(key));
    if (!press?.failed || press.text !== text) return false;
    const note = parseNotes(localGet(NOTES_KEY))[String(key)];
    if (note === text || note === centralBefore(press)) return true;
    HOF.toast("Notunuz kaydedilmedi: bu kaydın notu bu arada değişti (başka bir bilgisayarda, başka sekmede ya da sizin önceki kaydınızla). Kutudaki yazınızı seçip kopyalayın; listeden başka bir kayda, sonra yine bu kayda tıklayın ve yazınızı son nota ekleyin.", { type: "error" });
    return "degisti";
  };
  const localNote = (caseKey, text) => {
    const notes = parseNotes(localGet(NOTES_KEY));
    notes[caseKey] = text;
    localSet(NOTES_KEY, JSON.stringify(notes));
  };
  const openRecord = () => HOF.selectedCase?.()?.key || "";
  /** Öbür not, kutudaki yazının (basıştan sonra eklenen devamıyla) önüne konur; yalnız ekranda, kaydetmez. Başka kayda geçilmişse ya da yazı baştan değişmişse dokunmaz (false). */
  const fillNoteBox = (press, other) => {
    const box = document.querySelector(".note-section textarea");
    if (openRecord() !== press.open || !box?.value.startsWith(press.text)) return false;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(box, `${other}\n${box.value}`);
    box.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  };
  // Not başka biri tarafından değiştirilmişse (409 case-note-stale) üzerine yazılmaz: iki yazı birlikte kaydedilir ya da kullanıcının yazısı kutuda kalır.
  async function mergeNote(caseKey, press, { note: other, by, at }) {
    localNote(caseKey, other);
    const kim = [by, at ? HOF.formatDateTime(at) : ""].filter(Boolean).join(", ");
    const kisa = text => (text.length > 300 ? `${text.slice(0, 300).trimEnd()}…` : text);
    const degisti = `${openRecord() === press.open ? "Bu kaydın" : `“${press.title}” kaydının`} notu siz açtıktan sonra değişti${kim ? ` (${kim})` : ""}: “${kisa(other)}”.`;
    if (!press.text.trim()) {
      press.failed = true;
      return HOF.toast(`Not silinmedi. ${degisti} Silecekseniz kaydı yeniden açıp son notu görerek silin.`, { type: "error" });
    }
    const both = await HOF.confirm({
      title: openRecord() === press.open ? "Bu Kaydın Notu Değişti" : "Kaydın Notu Değişti",
      message: `${degisti} Sizin yazınız: “${kisa(press.text)}”. İkisi birlikte kaydedilsin mi? Vazgeçerseniz yazınız kaydedilmez${openRecord() === press.open ? ", kutuda durur" : ""}.`,
      confirmLabel: "İkisini Birlikte Kaydet",
    });
    if (!both) {
      press.failed = true;
      return;
    }
    const filled = fillNoteBox(press, other);
    HOF.saveNote(caseKey, `${other}\n${press.text}`, other, press);
    if (!filled) notePresses.get(caseKey).known = press.known; // kutuya konamayan not görülmüş sayılmaz: sonraki basış onu silmez, yine sorulur
  }
  // seen: kutunun açılıştaki yazısı (pakette hofB0). Gidemeyen basıştan sonra o yazı merkezde değildir: o basışın gördüğü not gönderilir (tarayıcıda duran not değil — onu eşitleme getirmiş,
  // kullanıcı görmemiş olabilir).
  const plainNote = value => String(value ?? "").replace(/\r\n/g, "\n").trim(); // sunucu notu kırparak saklar
  HOF.saveNote = (key, text, seen, sahip = null) => {
    const caseKey = String(key);
    const notes = parseNotes(localGet(NOTES_KEY));
    const last = notePresses.get(caseKey);
    const base = last?.failed && last.text === seen ? last.seen : seen;
    const press = { text, open: sahip?.open ?? openRecord(), title: sahip?.title ?? (HOF.selectedCase?.()?.title || caseKey), seen: base, known: new Set([...(last?.known || []), base, text]), before: notes[caseKey], prior: last?.text === notes[caseKey] ? last : null, failed: false };
    localNote(caseKey, text); // tarayıcının deposu kapalıysa hata pakete döner ("Not kaydedilemedi")
    notePresses.set(caseKey, press);
    const send = from =>
      HOF.api(`/api/workspace/case-notes/${encodeURIComponent(caseKey)}`, { method: "PUT", body: { note: String(text ?? ""), ...(typeof from === "string" ? { base: from } : {}) } }).then(
        () => notePresses.get(caseKey) === press && HOF.toast("Görüşme notu kaydedildi; tüm bilgisayarlarda görünür.", { type: "success" }), // yanıt beklenirken yeniden basıldıysa sonucu son basış söyler
        error => {
          const other = error?.data?.code === "case-note-stale" ? error.data : null;
          if (other && [...press.known].some(text => plainNote(text) === plainNote(other.note))) return send(other.note); // kendi gördüğü ya da yazdığı not (yoldaki önceki basışı düşmüş olabilir): başkasınınki ezilmiyor, sorulmaz
          if (other) return notePresses.get(caseKey) === press ? mergeNote(caseKey, press, other) : void (press.failed = true);
          press.failed = true;
          if (notePresses.get(caseKey) === press) HOF.toast(`Not merkezi sunucuya kaydedilemedi: ${error.message}`, { type: "error", timeout: 6000 });
        },
      );
    send(base);
  };

  function installStorageBridge() {
    proto.setItem = function setItem(key, value) {
      if (this !== storage) return rawSet.call(this, key, value);
      const previous = rawGet.call(this, key);
      rawSet.call(this, key, value);
      if (key in SETTING_KEYS && String(value) !== previous) pushSetting(SETTING_KEYS[key], String(value), previous);
    };
    proto.removeItem = function removeItem(key) {
      if (this !== storage) return rawRemove.call(this, key);
      const previous = rawGet.call(this, key);
      rawRemove.call(this, key);
      if (key in SETTING_KEYS && previous) pushSetting(SETTING_KEYS[key], "", previous);
    };
  }

  // Diğer bilgisayarlardaki değişiklikleri düzenli aralıkla alır.
  async function poll() {
    if (document.hidden) return;
    try {
      const state = await HOF.api("/api/workspace/client-state");
      if (!isClientState(state)) return;
      // Sunucu arada güncellendiyse (bakım ekranı görülmeden bile) eski arayüzle çalışmamak için yenileme öner.
      const bootVersion = HOF.user?.product?.version;
      if (state.appVersion && bootVersion && state.appVersion !== bootVersion) {
        showReloadBanner(`DestekOfis ${state.appVersion} sürümüne güncellendi. Yenilikleri görmek için sayfayı yenileyin.`);
      }
      if (state.version !== clientVersion) {
        const wasEmpty = !HOF.settings.sheetUrl;
        const sourceChanged = (state.settings.sheetUrl || "") !== (HOF.settings.sheetUrl || "");
        HOF.applyClientState(state);
        // Boş ekrandayken yönetici veri yüklediyse kaybedilecek bir şey yok: sayfa kendiliğinden açılır.
        if (sourceChanged && appLoaded && wasEmpty && !HOF.hasOpenModal()) location.reload();
        else if (sourceChanged && appLoaded) showReloadBanner("Veri kaynağı değiştirildi. Güncel tabloyu görmek için yenileyin.");
      }
      const notes = await HOF.api(`/api/workspace/case-notes?since=${encodeURIComponent(notesCursor)}`);
      const list = notesOf(notes);
      if (!list) return;
      // İmleç boşsa (açılışta notlar okunamadı) yanıt bütün notlardır: tarayıcıdaki eski liste birleştirilmez, yerine yazılır.
      if (list.length || !notesCursor) {
        const map = notesCursor ? parseNotes(localGet(NOTES_KEY)) : {};
        for (const item of list) map[item.caseKey] = item.note;
        localSet(NOTES_KEY, JSON.stringify(map));
      }
      notesCursor = notes.serverTime || notesCursor;
    } catch (error) {
      if (error.status !== 401 && !leaving) console.warn("[DestekOfis] Eşitleme", error.message);
    }
  }

  // Canlı kanal (hof-live.js): sürüm değişikliği, başka bilgisayarlardaki değişiklikler ve yeniden bağlanma.
  let syncTimer = 0;
  let refreshTimer = 0;
  HOF.syncNow = () => {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(poll, 400);
  };
  const refreshTableSoon = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => HOF.refreshData(), 800);
  };
  HOF.on("live:hello", data => {
    const bootVersion = HOF.user?.product?.version;
    if (data?.version && bootVersion && data.version !== bootVersion) showReloadBanner(`DestekOfis ${data.version} sürümüne güncellendi. Yenilikleri görmek için sayfayı yenileyin.`);
  });
  HOF.on("live:workspace.changed", change => {
    if (!change) return;
    if (change.kind === "records") refreshTableSoon();
    // Çalışma verisi içeri alındı/kaldırıldı/eşitlendi: veri adı, bağlantı ve boş/dolu durumu da değişmiş olabilir.
    if (change.kind === "note" || change.kind === "source" || change.dataset) HOF.syncNow();
  });
  HOF.on("live:resync", () => {
    HOF.syncNow();
    refreshTableSoon();
  });

  function showReloadBanner(message) {
    if (document.getElementById("hof-reload-banner")) return;
    const node = HOF.el("div", { id: "hof-reload-banner", class: "hof-banner", role: "status" }, `<span>${HOF.esc(message)}</span><button type="button" class="hof-button hof-button-small">Yenile</button>`);
    node.querySelector("button").onclick = () => location.reload();
    document.body.appendChild(node);
  }
  HOF.showReloadBanner = showReloadBanner;

  // ---------- Açılış ----------
  // Yetki sınıfları (hof-can-*): [data-requires] öğeleri CSS ile gizlenir. v2.0.10: yetki değişince (yönetici rolü ya da
  // kişiye özel yetkiyi değiştirdi) eski sınıflar silinip yenileri yazılır; ekran yeniden açılmaz.
  const applyRoleClasses = user => {
    html.dataset.hofRole = user.role;
    for (const name of [...html.classList]) if (name.startsWith("hof-can-")) html.classList.remove(name);
    for (const permission of user.permissions) html.classList.add(`hof-can-${permission.replace(/\./g, "-")}`);
  };
  HOF.applyPermissions = applyRoleClasses;

  const wrapFetch = () => {
    let notified = false;
    window.fetch = async (...args) => {
      if (typeof args[0] === "string") args[0] = HOF.apiUrl(args[0]);
      const target = String(args[0] && args[0].url ? args[0].url : args[0]);
      const pending = HOF.nativeFetch(...args);
      if (target.includes("/api/trpc/sheets.getRows")) HOF.trackRowsRequest(pending);
      const response = await pending;
      if (response.status === 401 && target.includes("/api/") && !notified) {
        notified = true;
        HOF.emit("unauthorized");
      } else if (response.status === 503 && target.includes("/api/")) {
        // 2.5.2 D5 TUR 1: devir / Devri Geri Al bakım kapısı (küçük harfli kod, dört alanlı ileti; hof-devir.js) — güncelleme bakımı (MAINTENANCE) aynen.
        response.clone().json().then(payload => (payload.code === "MAINTENANCE" ? HOF.emit("maintenance", payload) : payload.code === "maintenance" && HOF.emit("devir-maintenance", payload)), () => {});
      } else if (response.status === 403 && target.includes("/api/")) {
        // Lisans salt okunurken arayüz paketinin kendi yazma istekleri de açıklanır (hof-license.js). 2.5.2 D5 TUR 1: arşivde yazma reddi de (hof-devir.js).
        response.clone().json().then(payload => (payload.code === "LICENSE_READ_ONLY" ? HOF.emit("license-read-only", payload) : payload.code === "archive-read-only" && HOF.emit("archive-read-only", payload)), () => {});
      }
      return response;
    };
  };


  // İndirme bağlantıları (PDF/Excel) ve yeni pencerede açılan belgeler de sayfanın şirketinden gelir (v2.0.21).
  // Orta tık, sağ tık ("yeni sekmede aç", "bağlantıyı kaydet") ve sürükleme de yakalanır; Yönetim sayfasına giden
  // bağlantı bu pencerenin şirketini taşır (?sirket=).
  const withCompany = href => {
    const next = HOF.apiUrl(href);
    if (next !== href || !HOF.companyId) return next;
    try {
      const url = new URL(href, location.href);
      if (url.origin !== location.origin || url.pathname !== "/admin.html" || url.searchParams.has("sirket")) return href;
      url.searchParams.set("sirket", HOF.companyId);
      return `${url.pathname}${url.search}${url.hash}`;
    } catch {
      return href;
    }
  };
  const bindCompanyLinks = () => {
    const rewrite = event => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link) return;
      const next = withCompany(link.getAttribute("href"));
      if (next !== link.getAttribute("href")) link.setAttribute("href", next);
    };
    for (const type of ["click", "auxclick", "contextmenu", "dragstart"]) document.addEventListener(type, rewrite, true);
    const open = window.open.bind(window);
    window.open = (url, ...rest) => open(typeof url === "string" ? withCompany(url) : url, ...rest);
  };

  HOF.on("unauthorized", () => {
    if (appLoaded) HOF.showLogin("Oturumunuz sona erdi. Lütfen tekrar giriş yapın.");
  });
  HOF.on("password-required", () => HOF.changePassword({ forced: true }).then(done => done && location.reload()));

  // 2.5.6: açılış perdesi tablo (ya da ilk kurulum / Boş Sayfa) ve renkli kutular yerleşince kalkar; yarım ekran ve "eşleşen kayıt bulunamadı" yazısı
  // bir an görünmez. Gelmeyen parça ekranı bekletmez: en çok 1,2 sn.
  function revealWhenFilled() {
    if (!HOF.home) return hideSplash();
    const end = Date.now() + 1200;
    const shown = selector => document.querySelector(selector)?.checkVisibility?.();
    const filled = () => (shown(".dynamic-table tbody tr") || shown("#hof-start") || shown("#hof-free")) && (!HOF.can("overview.view") || document.getElementById("hof-pulse"));
    const timer = setInterval(() => {
      if (!filled() && Date.now() < end) return;
      clearInterval(timer);
      hideSplash();
    }, 40);
  }

  async function loadApp() {
    const bundle = document.querySelector('meta[name="hof-app-bundle"]')?.content;
    if (!bundle) throw new Error("Arayüz paketi bulunamadı.");
    await import(bundle);
    appLoaded = true;
    const root = document.getElementById("root");
    const reveal = () => {
      if (root.childElementCount) {
        revealWhenFilled();
        return true;
      }
      return false;
    };
    if (!reveal()) {
      const watcher = new MutationObserver(() => reveal() && watcher.disconnect());
      watcher.observe(root, { childList: true });
      setTimeout(hideSplash, 4000);
    }
  }

  function showFatal(message) {
    hideSplash();
    const node = HOF.el("div", { class: "hof-auth" }, `<section class="hof-auth-card">${HOF.brandHtml}<h1>Sunucuya bağlanılamadı</h1><p class="hof-auth-help">${HOF.esc(message)}</p><button type="button" class="hof-button hof-button-wide">Tekrar Dene</button></section>`);
    node.querySelector("button").onclick = () => location.reload();
    document.body.appendChild(node);
  }

  // 2.5.5 E12: yetkili olduğu şirketlerin hepsi silinmiş kullanıcı (sunucu 403 company-none verir; program hiçbir şirketi açmaz).
  function showNoCompany() {
    hideSplash();
    const node = HOF.el("div", { class: "hof-auth", "data-no-company": "" }, `<section class="hof-auth-card">${HOF.brandHtml}<h1>Şirket Yetkisi Yok</h1><p class="hof-auth-help">Yetkili olduğunuz şirket yok; yöneticinize başvurun.</p><div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-logout>Çıkış Yap</button><button type="button" class="hof-button" data-retry>Tekrar Dene</button></div></section>`);
    node.querySelector("[data-retry]").onclick = () => location.reload();
    node.querySelector("[data-logout]").onclick = () => HOF.logout();
    document.body.appendChild(node);
  }

  function showArchiveFatal(error) {
    hideSplash();
    const ileti = error.data?.ileti;
    const text = ileti?.neOldu ? [ileti.neOldu, ileti.neden, ...(ileti.neYapmali || [])].filter(Boolean).join(" ") : error.message;
    const node = HOF.el("div", { class: "hof-auth", "data-archive-fatal": "" }, `<section class="hof-auth-card">${HOF.brandHtml}<h1>${HOF.esc(HOF.archiveYear)} Arşivi Açılamadı</h1><p class="hof-auth-help">${HOF.esc(text)}</p><div class="hof-actions"><button type="button" class="hof-button hof-button-ghost" data-retry>Tekrar Dene</button><a class="hof-button" href="/" data-working-year>Çalışma Yılına Dön</a></div></section>`);
    node.querySelector("[data-retry]").onclick = () => location.reload();
    document.body.appendChild(node);
  }

  async function boot() {
    html.classList.add("hof-booting");
    let me;
    try {
      me = await HOF.api("/api/auth/me");
    } catch (error) {
      if (leaving) return;
      if (error.status === 401) return HOF.showLogin();
      if (error.status === 503 && error.data.code === "MAINTENANCE") {
        hideSplash();
        return HOF.showMaintenance(error.data);
      }
      return showFatal(error.status ? error.message : "Merkezi sunucuya ulaşılamadı. Sunucu bilgisayarın açık olduğundan emin olun.");
    }
    // 2.5.2 D5 TUR 1 (arşiv kipi, d5-tasarim.md §4): arşivde kişinin yetkileri yalnız okuma yetkilerine iner (yazma düğmeleri görünmez); tam liste Nereye ve şirket seçicinin arşiv satırları için.
    if (HOF.archiveYear) {
      HOF.permissionsFull = [...(me.permissions || [])];
      me.permissions = HOF.archivePermissions(me.permissions);
      html.classList.add("hof-archive");
    }
    HOF.user = me;
    // 2.5.2 D5 TUR 2: arşiv / düzeltme oturumu adresi şirketi taşıyorsa pencere o şirkette çalışır (başka penceredeki seçim değişse de; sunucu erişimi yine denetler).
    HOF.companyId = (HOF.archiveYear && HOF.archiveCompany) || me.company?.id || "";
    applyRoleClasses(me);
    if (me.mustChangePassword) {
      hideSplash();
      const changed = await HOF.changePassword({ forced: true });
      if (changed) location.reload();
      return;
    }
    if (Array.isArray(me.companies) && !me.companies.length) {
      html.classList.remove("hof-booting");
      return showNoCompany();
    }
    try {
      setSplashText("Çalışma alanı hazırlanıyor…");
      await loadClientState();
      installStorageBridge();
      wrapFetch();
      bindCompanyLinks();
      HOF.isReady = true;
      HOF.emit("ready", me);
      await loadApp();
      const pending = sessionStorage.getItem("hof-flash");
      if (pending) {
        sessionStorage.removeItem("hof-flash");
        HOF.toast(pending, { type: "success", timeout: 6000 });
      }
      setInterval(poll, 60_000);
      document.addEventListener("visibilitychange", () => !document.hidden && poll());
    } catch (error) {
      if (leaving) return;
      console.error(error);
      // 2.5.2 D5 TUR 1: arşiv açılamadı (bulunamadı / değişmiş / bakımda / şema) — sunucunun cümlesi ve "Çalışma Yılına Dön" (Tekrar Dene aynı arşivi açar; çıkmaz yok).
      if (HOF.archiveYear && error.status) return showArchiveFatal(error);
      showFatal(error.message || "Uygulama başlatılamadı.");
    } finally {
      html.classList.remove("hof-booting");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
