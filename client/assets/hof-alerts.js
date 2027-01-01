/* DestekOfis — sağ alt bildirimler ve bildirim listesi (v2.0.1).
 * Kaynaklar:
 *  - Tahsilat alınmadı: vadesi gelmiş/geçmiş ve ödenmemiş taksit, ödeme sözü, kira… (hof-promises.js → HOF.dues).
 *    Tarih yazılmışsa o günden, ay yazılmışsa ayın 1'inden itibaren; kim, hangi vade, ne kadar bekleniyor yazar.
 *  - Son günü yaklaşan işler (7 gün): tablodaki son tarih kolonları (yenileme, bitiş, teslim, duruşma, vade…),
 *    yaklaşan tahsilatlar ve size atanmış görevler.
 * Bildirimler ekranın sağ altından tek tek gelir, 20 saniye durur (üzerine gelinirse bekler) ve kaybolur; biri
 * kapanmadan diğeri açılmaz, ikisinin arasında 10 saniye boşluk olur, bir pencere açıkken beklenir (v2.0.2). Kısa
 * bildirimler (toast) açık bildirimin yüksekliği kadar yukarıda durur: hiçbir zaman üst üste binmez.
 * "Gerçekleştirildi" (v2.0.2): iş yapıldıysa uyarıya sebep olan hücreye "Gerçekleştirildi" yazılır (tarih korunur:
 * "Gerçekleştirildi · 15.10.2026") ve uyarı bir daha gelmez; her ay tekrarlayan ödeme gününde ayar hücresine
 * dokunulmaz, yalnızca o ayın kalemi kapanır; görevde görev tamamlanır. Hepsi "Geri al" ile geri alınır.
 * Tahsilat girilene (ya da kalem kapatılana), son tarih geçene ya da görev tamamlanana kadar
 * her 3 saatte bir yeniden gösterilir; bir turda çoksa ilk birkaçından (dar ekranda ilkinden; 2.4.3) sonra "… daha" özeti gelir. Üst çubuktaki zil düğmesi tüm listeyi açar ve sayıyı rozetle gösterir. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  const SHOW_MS = 20_000;
  const GAP_MS = 10_000; // iki bildirim arasında
  const LEAVE_MS = 260;
  // Turda ilk 5 bildirim tek tek, kalanı özetle (v2.0.2; senaryo-225-uyari). 2.4.3 (keşif A9): dar ekranda (genişlik < 1440 ya da yükseklik < 800;
  // ör. 1366×768 dizüstü) bildirim detay kartının alt kısmını örtüyor ve 5 bildirim 20 sn arayla dakikalarca dönüyordu — orada turda yalnız en
  // öncelikli bildirim tek başına gelir, kalanı tek özetle ("n bildirim daha var" · Tümünü Gör). Geniş ekranda davranış aynı.
  const WIDE_BATCH = 5;
  const firstBatch = () => (window.innerWidth < 1440 || window.innerHeight < 800 ? 1 : WIDE_BATCH);
  const TASK_AHEAD_DAYS = 7;
  const REPEAT_MS = 3 * 60 * 60 * 1000;

  let tasks = [];
  let queue = [];
  let showing = null;
  let timer = 0;
  let remaining = SHOW_MS;
  let startedAt = 0;
  let shownThisLoad = 0;
  let summaryNo = 0;
  let roundStart = 0;
  let lastHiddenAt = 0;
  let waitTimer = 0;

  const localDay = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const money = value => (value === null || value === undefined ? "" : HOF.formatMoney(value));
  // 2.4.3 (keşif A21): aynı adlı kişiler hof-promises.js ile aynı kuralla ayırt edilir (HOF.dues.who: Cari No / dosya no / telefon).
  const who = item => `${HOF.dues?.who ? HOF.dues.who(item) : item.person || item.caseNo || "Kayıt"}${item.foreign && item.pageName ? ` · ${item.pageName}` : ""}`;
  const storeKey = () => `hof-notices:${HOF.user?.id || "?"}`;
  const muteKey = () => `hof-notices-off:${HOF.user?.id || "?"}`;
  const read = key => {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* tarayıcı saklamaya izin vermiyor: bildirimler yine çalışır, yalnızca tekrar gösterilebilir */
    }
  };
  // Son 3 saatte gösterilenler (kimlik → zaman). Süresi dolan yeniden gösterilir.
  const shownMap = () => {
    const stored = read(storeKey());
    const map = stored && typeof stored.shown === "object" && stored.shown ? stored.shown : {};
    const now = Date.now();
    for (const [id, at] of Object.entries(map)) if (!(now - Number(at) < REPEAT_MS)) delete map[id];
    return map;
  };
  const seenRecently = () => new Set(Object.keys(shownMap()));
  const markSeen = ids => {
    const map = shownMap();
    const now = Date.now();
    for (const id of ids) map[id] = now;
    const entries = Object.entries(map).slice(-3000);
    write(storeKey(), { shown: Object.fromEntries(entries) });
  };
  const muted = () => read(muteKey()) === true;

  // ---------- Bildirim listesi ----------
  // Görevler: son tarihi 7 gün içinde olan ya da geçen görevler. Acil görev (v2.0.5) son tarihten bağımsız olarak
  // tamamlanana kadar kırmızı uyarı verir ve listenin en üstünde durur.
  function taskAlerts() {
    const today = new Date(`${localDay()}T00:00:00`);
    const out = [];
    for (const task of tasks) {
      const urgent = task.priority === "urgent";
      const due = task.dueDate ? new Date(`${String(task.dueDate).slice(0, 10)}T00:00:00`) : null;
      const dated = due && !Number.isNaN(due.getTime());
      if (!dated && !urgent) continue;
      const days = dated ? Math.round((due - today) / 86_400_000) : null;
      if (!urgent && (days > TASK_AHEAD_DAYS || days < -30)) continue;
      const dueText = !dated ? "" : days < 0 ? `${Math.abs(days)} GÜN GECİKTİ` : days === 0 ? "SON GÜN BUGÜN" : days === 1 ? "SON GÜN YARIN" : `SON GÜNE ${days} GÜN`;
      out.push({
        id: `task|${task.id}|${task.dueDate || ""}${urgent ? "|acil" : ""}`,
        type: "task",
        urgent,
        tone: urgent || days < 0 ? "late" : days <= 1 ? "soon" : "info",
        eyebrow: urgent ? `ACİL GÖREV${dueText ? ` · ${dueText}` : ""}` : days < 0 ? `GÖREV GECİKTİ · ${Math.abs(days)} GÜN` : days === 0 ? "GÖREVİN SON GÜNÜ BUGÜN" : `GÖREVİN SON GÜNÜNE ${days} GÜN`,
        title: task.title,
        when: !dated ? "Acil" : days < 0 ? `${Math.abs(days)} gün gecikti` : days === 0 ? "Bugün" : days === 1 ? "Yarın" : `${days} gün kaldı`,
        text: `${dated ? `Son tarih ${due.toLocaleDateString("tr-TR")}` : "Son tarih yok"}${task.actorName ? ` · veren ${task.actorName}` : ""}`,
        // S-258-48: görevin sayfası ve sekmesi biliniyorsa Kayda Git orayı açar; kaydı orada yoksa düğme çıkmaz (Görevler penceresi gibi).
        caseKey: task.place?.deleted || task.place?.missing ? "" : task.caseKey || "",
        tab: task.place?.tab || "",
        place: task.place || null,
        taskId: task.id,
        days: dated ? days : -9999,
        rank: urgent ? -1 : days < 0 ? 1 : 3,
      });
    }
    return out;
  }

  /** Kayda Git: kalemin ya da görevin sayfası açık değilse o sayfaya geçilir. Taksit kaleminde kartın sakladığı kayıt adı gider: numara başka kişideyse sorulur. */
  function goToRecord(alert) {
    const { place, item } = alert;
    const reveal = { caseKey: alert.caseKey, tab: alert.tab || "", title: item?.caseTitle || "", names: item ? [item.accountName, item.person] : [], from: place?.from || "", unsure: Boolean(alert.taskId) && !place };
    const page = place ? place.session : item?.foreign ? item.session : item?.caseSource || "";
    if (!page || page === HOF.datasetKey) return HOF.revealRecord?.(alert.caseKey, reveal);
    return HOF.sessions?.select?.(page, { reveal: place ? { ...reveal, gone: "Görevin sayfası silinmiş." } : item.foreign ? reveal : { ...reveal, gone: "Kartın bağlı olduğu sayfa silinmiş." } });
  }

  // Zil listesinden kaldırılanlar (kişiye özel, sunucuda; v2.0.2).
  let dismissed = new Set();
  async function loadDismissed() {
    try {
      dismissed = new Set((await HOF.api("/api/workspace/alerts/dismissed")).ids || []);
      updateBadge();
    } catch {
      // okunamazsa hiçbiri kaldırılmamış sayılır
    }
  }
  async function dismiss(item, undo = false) {
    if (undo) dismissed.delete(item.id);
    else dismissed.add(item.id);
    updateBadge();
    HOF.home?.side.refresh("today");
    try {
      const result = await HOF.api("/api/workspace/alerts/dismiss", { method: "POST", body: { id: item.id, undo } });
      dismissed = new Set(result.ids || []);
    } catch (error) {
      HOF.toastError(error);
    }
    updateBadge();
    if (!undo) {
      HOF.toast(`${item.title} bildirimi listenizden kaldırıldı.`, { action: { label: "Geri Al", onClick: () => dismiss(item, true) } });
    }
  }

  // 2.1.0: yöneticiye "yeni sürüm hazır" (Yönetim → Sistem → Güncellemeler ile aynı bilgi). Yalnız sistem yönetimi yetkisi
  // olanlara; sayfa açılışında ve takvim yenilendikçe en çok 30 dakikada bir sorulur (kendi zamanlayıcısı yok).
  let updateInfo = null;
  let updateAskedAt = 0;
  async function loadUpdate() {
    if (!HOF.user || !HOF.can("system.manage")) return;
    if (Date.now() - updateAskedAt < 30 * 60_000) return;
    updateAskedAt = Date.now();
    try {
      const info = await HOF.api("/api/admin/update");
      updateInfo = info?.available ? info : null;
    } catch {
      updateInfo = null;
    }
  }
  function updateAlerts() {
    const info = updateInfo;
    if (!info?.available || !HOF.can("system.manage")) return [];
    const version = info.available.version;
    const ready = info.prepared?.version === version;
    const text = !info.autoUpdate
      ? "Kendiliğinden kurulum kapalı; kurmak için Yönetim → Sistem → Şimdi Güncelle."
      : ready
        ? "İndirildi ve doğrulandı; sunucu bir sonraki açılışında kendiliğinden kurar. Hemen kurmak için Yönetim → Sistem → Şimdi Güncelle."
        : "Sunucu boşta ya da mesai dışındayken kendiliğinden kurar. Hemen kurmak için Yönetim → Sistem → Şimdi Güncelle.";
    return [{ id: `update|${version}`, type: "update", tone: "info", eyebrow: "YENİ SÜRÜM HAZIR", title: `DestekOfis ${version}`, when: ready ? "İndirildi" : "Hazır", text, admin: true, days: 0, rank: 5 }];
  }
  // 2.5.0 Ç5-A tur 2c İş 3 (S47 = A; C5-ACILIS-TASARIM §17.10): "Açılış Olabilir Kayıtlar"da onay bekleyen sayısı — ekran Yönetim › Sistem'de, yalnız sistem yönetimi yetkisine;
  // en çok 5 dakikada bir sorulur (yeni sürüm bildirimiyle aynı akış). Kimlik sayıyı taşır: kaldırılan bildirim sayı değişince yeniden görünür.
  let openingCount = 0;
  let openingAskedAt = 0;
  async function loadOpening() {
    if (!HOF.user || !HOF.can("system.manage") || Date.now() - openingAskedAt < 5 * 60_000) return;
    openingAskedAt = Date.now();
    try {
      openingCount = Number((await HOF.api("/api/workspace/opening-review?counts=1")).counts?.candidate) || 0;
    } catch {
      openingCount = 0;
    }
  }
  function openingAlerts() {
    if (!openingCount || !HOF.can("system.manage")) return [];
    const text = "Eski sürümden gelen, açıklaması 'Açılış…' ile başlayan Borç Yaz / Alacak Yaz kayıtları; açılış olup olmadığını seçin (Yönetim → Sistem → Açılış Olabilir Kayıtlar).";
    return [{ id: `opening-review|${openingCount}`, type: "opening", tone: "info", eyebrow: "AÇILIŞ OLABİLİR KAYITLAR", title: `${openingCount} kayıt onay bekliyor`, when: "Onay Bekliyor", text, admin: true, adminHash: "system/acilis-olabilir", days: 0, rank: 5 }];
  }

  function alerts() {
    // 2.5.3 P3a (B 233): salt okunur arşiv görünümünde (?arsiv=<yıl>; düzeltme oturumu değil) ödeme / tahsilat hatırlatması çıkmaz — arşivdeki kalem yeni yıla devredilmiştir, takibi
    // yeni yıldadır ('355 gün gecikti' gibi bant anlamsız ve yanıltıcı). Süreli uyarılar, görevler ve öbür bildirimler aynen.
    const data = HOF.dues?.data() || { items: [], deadlines: [] };
    const out = [];
    const readOnlyArchive = Boolean(HOF.archiveYear && !HOF.renewSession);
    for (const item of readOnlyArchive ? [] : data.items || []) {
      const due = item.state !== "upcoming";
      if (!due && item.days > 7) continue;
      const amount = item.amount ? `${money(item.amount)}${item.partial ? " (kalan)" : ""}` : "tutar yazılmamış";
      // Planlı banka işlemi: "tahsilat" değil, bankada yapılacak / yapılmış olması beklenen işlem (ödeme ya da tahsilat; transfer yönsüz).
      if (item.source === "bank") {
        out.push({
          id: `${due ? "unpaid" : "soon"}|${item.id}`,
          type: due ? "unpaid" : "upcoming",
          tone: due ? (item.state === "overdue" ? "late" : "soon") : "info",
          eyebrow: due ? (item.state === "overdue" ? `PLANLI BANKA İŞLEMİ GERÇEKLEŞTİRİLMEDİ · ${Math.abs(item.days)} GÜN GEÇTİ` : "PLANLI BANKA İŞLEMİ · BUGÜN") : item.days === 1 ? "YARIN PLANLI BANKA İŞLEMİ VAR" : `${item.days} GÜN SONRA PLANLI BANKA İŞLEMİ VAR`,
          title: who(item),
          when: item.state === "overdue" ? `${Math.abs(item.days)} gün geçti` : item.state === "today" ? "Bugün" : item.days === 1 ? "Yarın" : `${item.days} gün kaldı`,
          text: `${item.label} · tarih ${item.dueText} · ${amount}`,
          caseKey: "",
          tab: "",
          planId: "",
          due: item,
          item,
          days: item.days,
          rank: due ? 0 : 4,
        });
        continue;
      }
      // 2.4.6 (2.4.5 SONRAYA): ödeme kalemi (alış faturası, verilen çek, carinin alacağı) "TAHSİLAT ALINMADI" değil — başlık kalemin yönüne göre.
      const paying = item.direction === "out";
      const head = paying ? "ÖDEME YAPILMADI" : "TAHSİLAT ALINMADI";
      const lead = item.avans ? "KARŞILIĞI GİRİLMEDİ" : head; // 2.5.5 S-PG-6: verilen avans
      const soonWord = paying ? "ÖDEME" : "TAHSİLAT";
      out.push({
        id: `${due ? "unpaid" : "soon"}|${item.id}`,
        type: due ? "unpaid" : "upcoming",
        tone: due ? (item.state === "overdue" ? "late" : "soon") : "info",
        eyebrow: due
          ? item.state === "overdue"
            ? `${lead} · ${Math.abs(item.days)} GÜN GECİKTİ`
            : item.state === "month"
              ? `${lead} · BU AYIN ÖDEMESİ`
              : `${lead} · VADESİ BUGÜN`
          : item.days === 1
            ? `YARIN ${soonWord} VAR`
            : `${item.days} GÜN SONRA ${soonWord} VAR`,
        title: who(item),
        when: item.state === "overdue" ? `${Math.abs(item.days)} gün gecikti` : item.state === "month" ? "Bu ay" : item.state === "today" ? "Bugün" : item.days === 1 ? "Yarın" : `${item.days} gün kaldı`,
        text: `${item.caseNo && item.person ? `${item.caseNo} · ` : ""}${item.label}${item.note ? ` · ${item.note}` : ""} · ${item.kind === "month" ? item.dueText : `${/\(Ödeme Sözü\)$/.test(item.label || "") ? "söz günü" : "vade"} ${item.dueText}`} · ${amount}`,
        caseKey: item.caseKey,
        tab: item.tab,
        planId: item.planId || "",
        due: item,
        item,
        days: item.days,
        rank: due ? 0 : 4,
      });
    }
    for (const item of data.deadlines || []) {
      // Planlı tarih (randevu, duruşma, sınav, teslim): "son gün" değil, yaklaşan bir olaydır (v2.0.2).
      const planned = item.type === "event";
      const soon = item.days === 0 ? "BUGÜN" : item.days === 1 ? "YARIN" : `${item.days} GÜN SONRA`;
      out.push({
        id: `deadline|${item.id}`,
        type: planned ? "event" : "deadline",
        tone: item.days < 0 ? "late" : item.days <= 1 ? "soon" : "info",
        eyebrow: planned ? `${soon} · ${item.label.toLocaleUpperCase("tr-TR")}` : item.days < 0 ? `SÜRESİ GEÇTİ · ${Math.abs(item.days)} GÜN` : item.days === 0 ? "SON GÜN BUGÜN" : item.days === 1 ? "SON GÜN YARIN" : `SON GÜNE ${item.days} GÜN`,
        title: who(item),
        when: planned ? (item.days === 0 ? "Bugün" : item.days === 1 ? "Yarın" : `${item.days} gün sonra`) : item.days < 0 ? `Süresi ${Math.abs(item.days)} gün önce geçti` : item.days === 0 ? "Bugün" : item.days === 1 ? "Yarın" : `${item.days} gün kaldı`,
        text: `${item.caseNo && item.person ? `${item.caseNo} · ` : ""}${item.label} · ${item.dueText}`,
        caseKey: item.caseKey,
        tab: item.tab,
        item,
        days: item.days,
        rank: planned ? 3 : item.days < 0 ? 1 : 2,
      });
    }
    out.push(...taskAlerts());
    out.push(...updateAlerts());
    out.push(...openingAlerts());
    // Kişinin zil listesinden kaldırdıkları (v2.0.2) ne listede ne sağ altta görünür.
    for (let index = out.length - 1; index >= 0; index -= 1) if (dismissed.has(out[index].id)) out.splice(index, 1);
    // Önce alınmayan tahsilatlar (en çok gecikenden), sonra geciken görevler, son günler, yaklaşanlar.
    out.sort((a, b) => a.rank - b.rank || (a.rank === 0 ? a.days - b.days : a.days - b.days) || a.title.localeCompare(b.title, "tr"));
    return out;
  }

  // ---------- Sağ alt bildirim kuyruğu ----------
  function host() {
    let node = document.getElementById("hof-notices");
    if (!node) {
      node = HOF.el("div", { id: "hof-notices", class: "hof-notices", "aria-live": "polite", "aria-atomic": "false" });
      document.body.appendChild(node);
    }
    return node;
  }

  // Bir bildirim açıkken, iki bildirim arasındaki 10 saniye dolmadan ya da bir pencere (form, onay) açıkken yenisi
  // gelmez; akış kendiliğinden sürer.
  function schedule() {
    clearTimeout(waitTimer);
    waitTimer = 0;
    if (showing || !queue.length || muted() || document.hidden || !HOF.user) return;
    const wait = Math.max(lastHiddenAt ? GAP_MS - (Date.now() - lastHiddenAt) : 0, document.querySelector(".hof-modal-backdrop") ? 2_000 : 0);
    if (wait > 0) {
      waitTimer = setTimeout(schedule, wait);
      return;
    }
    show(queue.shift());
  }

  // 2.4.5 madde 6a: kalemin düğmeleri ve ne açtıkları Tahsilat Takvimi pil kartıyla AYNI yardımcıdan (hof-promises.js HOF.dues.actions): tablodaki kayıt carisine
  // (tutar boş, madde 3), taksit kartı, çek / senet kartı, faturanın kendi ödeme formu, Planlı İşlemler, carinin tahsilat / ödeme formu. Önceden zil fatura kalemini
  // tablo kaydı sayıp "Tahsilat Gir"de SEÇİLİ kaydın carisine fatura tutarıyla dolu form açıyordu (kullanıcı bulgusu 24.10.2026).
  const NO_ACTIONS = { kind: "", pay: null, go: null, settle: false, cancel: false };
  const actionsOf = item => (item && HOF.dues?.actions ? HOF.dues.actions(item) : NO_ACTIONS);
  // Kaydın kendisine (Kayda Git) ve taksit kartına (Taksit Kartı) zil kendi düğmeleriyle gider; öbür kaynaklarda kaynağın kartını açan düğme.
  const openAction = item => {
    const acts = actionsOf(item);
    return acts.kind && acts.kind !== "table" && acts.kind !== "plan" && acts.go?.allowed ? acts.go : null;
  };
  const canPay = item => Boolean(actionsOf(item).pay);
  const pay = item => actionsOf(item).pay?.run();

  // ---------- Gerçekleştirildi (v2.0.2) ----------
  const DONE_TEXT = "Gerçekleştirildi";
  const OPEN_MARK = /^(-|–|—|0|x|yok|ödenmedi|odenmedi|ödemedi|ödenmemiş|bekliyor|borç|borçlu|hayır|h)$/i;
  // Hücredeki bilgi kaybolmaz: "15.10.2026" → "Gerçekleştirildi · 15.10.2026"; boş ya da "ödenmedi" → "Gerçekleştirildi".
  const doneValue = original => {
    const text = String(original ?? "").trim();
    if (!text || OPEN_MARK.test(text)) return DONE_TEXT;
    if (/^gerçekleştiril/i.test(text)) return text;
    return `${DONE_TEXT} · ${text}`;
  };
  const rowOf = (key, tab) => {
    const rows = HOF.data?.rows || [];
    return rows.find(row => row.__hofKey === key && (!tab || row.__sheet === tab)) || rows.find(row => row.__hofKey === key) || null;
  };
  const canDone = alert => {
    if (alert.type === "task") return Boolean(alert.taskId) && HOF.can("tasks.complete");
    // Yalnız tablodaki kaydın kalemi ve son tarihi: kaynağı olan kalem (taksit, çek / senet, fatura, planlı banka, cari) para kaydıyla kapanır.
    if (!alert.item || !HOF.can("records.edit") || alert.item.source) return false;
    // Başka sayfanın kaydı (2.0.25): işaret açık sayfaya yazılırdı (yanlış sayfa, uyarı kapanmazdı); "Kayda Git" ile o
    // sayfaya geçilip orada işaretlenir.
    if (alert.item.foreign) return false;
    return alert.item.recurring ? String(alert.item.id || "").startsWith("due|") : Boolean(alert.item.column);
  };
  const doneHint = alert =>
    alert.type === "task"
      ? "Bu iş yapıldıysa tıklayın: görev tamamlandı olarak işaretlenir, bu uyarı tekrarlanmaz."
      : alert.item?.recurring
        ? "Bu işlem yapıldıysa tıklayın: bu ayın kalemi kapanır, bu uyarı tekrarlanmaz."
        : `Bu işlem yapıldıysa tıklayın: “${alert.item?.column || "ilgili"}” hücresine “Gerçekleştirildi” yazılır, bu uyarı tekrarlanmaz.`;

  async function markDone(alert) {
    try {
      let undo = null;
      let message = "";
      if (alert.type === "task") {
        await HOF.api(`/api/workspace/tasks/${encodeURIComponent(alert.taskId)}/complete`, { method: "POST" });
        tasks = tasks.filter(task => task.id !== alert.taskId);
        HOF.emit("task-completed", alert.taskId);
        message = `“${alert.title}” görevi tamamlandı.`;
      } else if (alert.item.recurring) {
        await HOF.api("/api/workspace/dues/settle", { method: "POST", body: { id: alert.item.id, reason: "paid" } });
        undo = () => HOF.api("/api/workspace/dues/settle", { method: "POST", body: { id: alert.item.id, undo: true } });
        message = `${alert.title} · ${alert.item.label} (${alert.item.dueText}) gerçekleştirildi olarak kapandı.`;
      } else {
        const field = alert.item.column;
        const row = rowOf(alert.caseKey, alert.tab);
        const original = row ? String(row[field] ?? "") : "";
        const value = doneValue(original);
        await HOF.api("/api/workspace/overrides", { method: "POST", body: { sourceName: HOF.sourceName(), caseKey: alert.caseKey, field, value, action: "alert.done" } });
        undo = () => HOF.api("/api/workspace/overrides", { method: "POST", body: { sourceName: HOF.sourceName(), caseKey: alert.caseKey, field, value: original, action: "alert.undone" } });
        message = `${alert.title} · “${HOF.columnLabel ? HOF.columnLabel(field) : field}” hücresine “${value}” yazıldı.`;
      }
      queue = queue.filter(item => item.id !== alert.id);
      markSeen([alert.id]);
      HOF.refreshData();
      HOF.dues?.reloadSoon?.(200);
      updateBadge(alerts().filter(item => item.id !== alert.id));
      HOF.toast(message, {
        type: "success",
        timeout: 7000,
        action: undo
          ? {
              label: "Geri Al",
              onClick: async () => {
                try {
                  await undo();
                  HOF.refreshData();
                  HOF.dues?.reloadSoon?.(200);
                } catch (error) {
                  HOF.toastError(error);
                }
              },
            }
          : undefined,
      });
      return true;
    } catch (error) {
      HOF.toastError(error);
      return false;
    }
  }

  // Kısa bildirimler (toast) açık bildirimin hemen üstünde durur: yükseklik değiştikçe boşluk da değişir.
  let noticeSize = null;
  const reserve = node => {
    const apply = () => document.body.style.setProperty("--hof-notice-space", `${Math.ceil(node.getBoundingClientRect().height) + 12}px`);
    apply();
    noticeSize?.disconnect();
    if (typeof ResizeObserver === "function") {
      noticeSize = new ResizeObserver(apply);
      noticeSize.observe(node);
    }
  };

  function show(alert) {
    showing = alert;
    const index = alert.summary ? "" : `${alert.position}/${alert.total}`;
    const payNow = alert.type === "unpaid" ? actionsOf(alert.due).pay : null;
    const source = alert.due ? openAction(alert.due) : null;
    const node = HOF.el(
      "div",
      { class: `hof-notice is-${alert.tone}`, role: alert.tone === "late" ? "alert" : "status" },
      `<span class="hof-notice-icon" aria-hidden="true">${alert.type === "unpaid" || alert.type === "upcoming" ? "₺" : alert.urgent ? "!" : alert.type === "task" ? "✓" : alert.type === "update" ? "↑" : alert.summary ? "🔔" : "⏰"}</span>
      <div class="hof-notice-body">
        <p class="hof-notice-eyebrow">${esc(alert.eyebrow)}</p>
        <b class="hof-notice-title">${esc(alert.title)}</b>
        <p class="hof-notice-text">${esc(alert.text)}</p>
        <div class="hof-notice-actions">
          ${payNow ? `<button type="button" data-act="pay">${esc(payNow.label)}</button>` : ""}
          ${canDone(alert) ? `<button type="button" class="is-done" data-act="done" title="${esc(doneHint(alert))}">✓ Gerçekleştirildi</button>` : ""}
          ${alert.caseKey ? '<button type="button" data-act="go">Kayda Git</button>' : ""}
          ${alert.planId ? '<button type="button" data-act="plan">Taksit Kartı</button>' : ""}
          ${source ? `<button type="button" data-act="open">${esc(source.label)}</button>` : ""}
          ${alert.summary ? '<button type="button" data-act="list">Tümünü Gör</button>' : ""}
          ${alert.type === "task" && !alert.caseKey ? '<button type="button" data-act="tasks">Görevler</button>' : ""}
          ${alert.admin ? '<button type="button" data-act="admin">Yönetim → Sistem</button>' : ""}
        </div>
        ${canDone(alert) ? `<p class="hof-notice-hint">${esc(doneHint(alert))}</p>` : ""}
      </div>
      <div class="hof-notice-side">
        <button type="button" class="hof-notice-close" data-act="close" aria-label="Bildirimi kapat">×</button>
        ${index ? `<span class="hof-notice-count">${index}</span>` : ""}
      </div>
      <span class="hof-notice-progress" aria-hidden="true"><i></i></span>`,
    );
    node.addEventListener("click", event => {
      const button = event.target.closest("[data-act]");
      if (!button) return;
      const act = button.dataset.act;
      if (act === "done") markDone(alert);
      else if (act === "pay") pay(alert.due);
      else if (act === "open") openAction(alert.due)?.run();
      else if (act === "go") goToRecord(alert);
      else if (act === "plan") HOF.plans?.open(alert.planId);
      else if (act === "list") openPanel();
      else if (act === "tasks") HOF.workspace?.openTasks?.();
      else if (act === "admin") window.location.assign(`/admin.html#${alert.adminHash || "system"}`);
      hide(node);
    });
    // Üzerine gelince ya da klavyeyle odaklanınca süre durur.
    const pause = () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = 0;
      remaining -= Date.now() - startedAt;
      node.classList.add("is-paused");
    };
    const resume = () => {
      if (timer || !node.isConnected) return;
      node.classList.remove("is-paused");
      startedAt = Date.now();
      timer = setTimeout(() => hide(node), Math.max(1200, remaining));
    };
    node.addEventListener("mouseenter", pause);
    node.addEventListener("mouseleave", resume);
    node.addEventListener("focusin", pause);
    node.addEventListener("focusout", event => {
      if (!node.contains(event.relatedTarget)) resume();
    });
    host().appendChild(node);
    node.style.setProperty("--hof-notice-ms", `${SHOW_MS}ms`);
    requestAnimationFrame(() => node.classList.add("is-visible"));
    reserve(node);
    document.body.classList.add("hof-notice-open");
    remaining = SHOW_MS;
    startedAt = Date.now();
    timer = setTimeout(() => hide(node), SHOW_MS);
    // Özet (10.10.2026): taşıdığı bildirimler ancak özet ekrana çıkınca "görüldü" olur; özet sırası gelmeden sayfa değişir ya da
    // kapanırsa bir sonraki açılışta yeniden gelirler (önceden kuyruğa girerken yazılıyordu, hiç gösterilmeden 3 saat susuyorlardı).
    markSeen(alert.summary ? alert.carried.map(item => item.id) : [alert.id]);
  }

  function hide(node) {
    clearTimeout(timer);
    timer = 0;
    if (!node.isConnected) return;
    node.classList.remove("is-visible");
    node.classList.add("is-leaving");
    setTimeout(() => {
      node.remove();
      showing = null;
      lastHiddenAt = Date.now();
      noticeSize?.disconnect();
      noticeSize = null;
      if (!document.querySelector(".hof-notice")) document.body.classList.remove("hof-notice-open");
      schedule();
    }, LEAVE_MS);
  }

  // Yeni (bugün gösterilmemiş) bildirimleri kuyruğa ekler. Sayfa açılışında çoksa ilk birkaçı ve bir özet gelir.
  let lastRefreshAt = Date.now();
  function enqueue() {
    if (!HOF.user || muted()) return;
    lastRefreshAt = Date.now();
    const all = alerts();
    updateBadge(all);
    // v2.0.10: kapanan kalemin (tahsilat girildi, çek ödendi, taksit alındı, başka bilgisayarda kapatıldı) bekleyen ve
    // ekrandaki bildirimi de düşer; program yeniden açılmayı beklemez.
    const current = new Set(all.map(item => item.id));
    queue = queue
      .map(item => (item.summary ? summaryItem(item.id, item.carried.filter(carried => current.has(carried.id))) : item))
      .filter(item => (item.summary ? item.carried.length : current.has(item.id)));
    if (showing && !showing.summary && !current.has(showing.id)) {
      const node = document.querySelector("#hof-notices .hof-notice.is-visible") || document.querySelector("#hof-notices .hof-notice");
      if (node) hide(node);
    }
    // Yeni tur (3 saatte bir): yine ilk birkaç bildirim ve bir özet.
    if (Date.now() - roundStart >= REPEAT_MS) {
      roundStart = Date.now();
      shownThisLoad = 0;
    }
    const seen = seenRecently();
    const queued = new Set(queue.flatMap(item => (item.summary ? item.carried.map(carried => carried.id) : [item.id])));
    const fresh = all.filter(item => !seen.has(item.id) && !queued.has(item.id) && item.id !== showing?.id && item.type !== "upcoming");
    const upcoming = all.filter(item => !seen.has(item.id) && !queued.has(item.id) && item.id !== showing?.id && item.type === "upcoming");
    // Acil görev (v2.0.5) tur sınırına takılmaz: kuyruğun başına girer ve sıradaki bildirim olarak gösterilir.
    const urgent = fresh.filter(item => item.urgent);
    if (urgent.length) {
      queue = [...urgent.map((item, index) => ({ ...item, position: index + 1, total: urgent.length })), ...queue];
    }
    const candidates = [...fresh.filter(item => !item.urgent), ...upcoming];
    if (!candidates.length) {
      if (urgent.length) schedule();
      return;
    }
    const room = Math.max(0, firstBatch() - shownThisLoad);
    const batch = candidates.slice(0, room);
    const rest = candidates.slice(room);
    const total = batch.length;
    batch.forEach((item, index) => queue.push({ ...item, position: index + 1, total }));
    shownThisLoad += batch.length;
    // Tura sığmayanlar özetle gelir; özet bekliyorsa ona eklenir, turun özeti gösterildiyse yenileri için yeni özet gelir.
    if (rest.length) {
      const pending = queue.findIndex(item => item.summary);
      if (pending >= 0) queue[pending] = summaryItem(queue[pending].id, [...queue[pending].carried, ...rest]);
      else queue.push(summaryItem(`summary|${roundStart}|${(summaryNo += 1)}`, rest));
    }
    schedule();
  }
  function summaryItem(id, carried) {
    const late = carried.filter(item => item.type === "unpaid").length + carried.filter(item => item.urgent).length;
    return { id, summary: true, carried, tone: late ? "late" : "info", type: "summary", eyebrow: "BİLDİRİMLER", title: `${carried.length} bildirim daha var`, text: late ? `${late} acil iş, alınmayan tahsilat ya da yapılmayan ödeme; diğerleri son günü yaklaşan işler.` : "Son günü yaklaşan işler, yaklaşan tahsilat ve ödemeler." };
  }

  // ---------- Zil: tüm liste ----------
  function bell() {
    return document.querySelector(".topbar .top-actions > .icon-button");
  }
  function updateBadge(list = alerts()) {
    const button = bell();
    if (!button) return;
    // 2.4.6 (2.4.5 gezinti B9): rozet zil listesindeki bildirim sayısıdır — 7 gün içindeki tahsilat / ödeme de (önceden 4 gün sonraki duruşma
    // sayılıyor, 2 gün sonraki ödeme sözü sayılmıyordu). Kırmızı rozet yine yalnız gecikmiş / acil kalemde.
    const count = list.length;
    button.setAttribute("aria-label", count ? `Bildirimler: ${count}` : "Bildirimler");
    button.title = count ? `${count} bildirim` : "Bildirim yok";
    let badge = button.querySelector(":scope > .hof-bell-badge");
    if (!count) {
      badge?.remove();
      return;
    }
    if (!badge) {
      badge = HOF.el("span", { class: "hof-bell-badge", "aria-hidden": "true" });
      button.appendChild(badge);
    }
    const text = count > 99 ? "99+" : String(count);
    if (badge.textContent !== text) badge.textContent = text;
    badge.classList.toggle("is-late", list.some(item => (item.type === "unpaid" && item.tone === "late") || item.urgent));
  }

  function openPanel() {
    const list = alerts();
    const groups = [
      ["Acil görevler", list.filter(item => item.urgent)],
      ["Tahsilat alınmadı", list.filter(item => item.type === "unpaid" && item.due?.direction !== "out" && !item.due?.avans)],
      // 2.5.5 S-PG-6: tedarikçiye / diğer cariye yapılmış, karşılığı girilmemiş ödeme.
      ["Karşılığı Girilmedi", list.filter(item => item.type === "unpaid" && item.due?.avans)],
      ["Ödeme yapılmadı", list.filter(item => item.type === "unpaid" && item.due?.direction === "out")],
      ["Son günü yaklaşan ya da geçen işler", list.filter(item => item.type === "deadline")],
      ["Yaklaşan randevu ve planlı tarihler", list.filter(item => item.type === "event")],
      ["Görevler", list.filter(item => item.type === "task" && !item.urgent)],
      ["Yaklaşan tahsilatlar (7 gün)", list.filter(item => item.type === "upcoming" && item.due?.direction !== "out")],
      ["Yaklaşan ödemeler (7 gün)", list.filter(item => item.type === "upcoming" && item.due?.direction === "out")],
      ["Sistem", list.filter(item => item.type === "update" || item.type === "opening")],
    ].filter(([, items]) => items.length);
    const body = groups.length
      ? groups
          .map(
            ([title, items]) => `<section class="hof-alert-group"><h3>${esc(title)} <span>${items.length}</span></h3><ul>${items
              .map(
                (item, index) => `<li class="is-${esc(item.tone)}"><span class="hof-alert-when">${esc(item.when || "")}</span><span class="hof-alert-main"><b>${esc(item.title)}</b><small>${esc(item.text)}</small></span><span class="hof-alert-buttons"><button type="button" class="hof-alert-dismiss" data-dismiss="${esc(title)}|${index}" title="Bu bildirimi listemden kaldır" aria-label="Bildirimi kaldır">✕</button>${canDone(item) ? `<button type="button" class="hof-button hof-button-small hof-button-done" data-done="${esc(title)}|${index}" title="${esc(doneHint(item))}">✓ Gerçekleştirildi</button>` : ""}${item.due && canPay(item.due) ? `<button type="button" class="hof-button hof-button-small" data-pay="${esc(title)}|${index}">${esc(actionsOf(item.due).pay.label)}</button>` : ""}${item.caseKey ? `<button type="button" class="hof-button hof-button-small hof-button-ghost" data-go="${esc(title)}|${index}">Kayda Git</button>` : ""}${item.planId ? `<button type="button" class="hof-button hof-button-small hof-button-ghost" data-plan="${esc(title)}|${index}">Taksit Kartı</button>` : ""}${item.due && openAction(item.due) ? `<button type="button" class="hof-button hof-button-small hof-button-ghost" data-open="${esc(title)}|${index}">${esc(openAction(item.due).label)}</button>` : ""}${item.admin ? `<a class="hof-button hof-button-small hof-button-ghost" href="/admin.html#${esc(item.adminHash || "system")}">Yönetim → Sistem</a>` : ""}</span></li>`,
              )
              .join("")}</ul></section>`,
          )
          .join("")
      : '<p class="hof-empty">Şu an bildirim yok. Vadesi gelen tahsilatlar, son günü yaklaşan işler ve görevler burada görünür.</p>';
    const modal = HOF.modal({
      title: "Bildirimler",
      eyebrow: "DESTEKOFİS",
      size: "wide",
      body: `<div class="hof-alert-list">${body}</div><label class="hof-check hof-alert-mute"><input type="checkbox" ${muted() ? "" : "checked"}><span>Sağ altta açılır bildirim göster (her biri 20 saniye, aralarında 10 saniye; tahsilat girilene ya da iş bitene kadar 3 saatte bir)</span></label>`,
    });
    modal.dialog.addEventListener("click", async event => {
      const button = event.target.closest("[data-go], [data-pay], [data-dismiss], [data-done], [data-plan], [data-open]");
      if (!button) return;
      const [title, index] = (button.dataset.go || button.dataset.pay || button.dataset.dismiss || button.dataset.done || button.dataset.plan || button.dataset.open).split("|");
      const item = groups.find(([name]) => name === title)?.[1][Number(index)];
      if (!item) return;
      if (button.dataset.dismiss || button.dataset.done) {
        if (button.dataset.done) {
          button.disabled = true;
          if (!(await markDone(item))) {
            button.disabled = false;
            return;
          }
        }
        const row = button.closest("li");
        row?.classList.add("is-leaving");
        setTimeout(() => {
          const list = row?.parentElement;
          row?.remove();
          const group = list?.closest(".hof-alert-group");
          if (group) {
            const left = group.querySelectorAll("li").length;
            if (!left) group.remove();
            else group.querySelector("h3 span").textContent = String(left);
          }
        }, 180);
        if (button.dataset.dismiss) dismiss(item);
        return;
      }
      modal.close();
      if (button.dataset.pay) pay(item.due);
      else if (button.dataset.open) openAction(item.due)?.run();
      else if (button.dataset.plan) HOF.plans?.open(item.planId);
      else goToRecord(item);
    });
    modal.dialog.querySelector(".hof-alert-mute input").addEventListener("change", event => {
      write(muteKey(), !event.target.checked);
      if (event.target.checked) enqueue();
    });
  }

  async function readTasks() {
    try {
      tasks = await HOF.api("/api/workspace/tasks?status=open&mine=1");
    } catch {
      tasks = [];
    }
  }
  async function loadTasks() {
    await readTasks();
    await loadUpdate();
    await loadOpening();
    enqueue();
  }
  const tasksSoon = (() => {
    let timer = 0;
    return () => {
      clearTimeout(timer);
      timer = setTimeout(loadTasks, 800);
    };
  })();

  // Zil düğmesi (paketin üst çubuğundaki, önceden işlevsiz düğme) bildirim listesini açar.
  document.addEventListener(
    "click",
    event => {
      const button = event.target.closest(".topbar .top-actions > .icon-button");
      if (!button) return;
      event.preventDefault();
      openPanel();
    },
    true,
  );
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) schedule();
  });

  HOF.whenReady(() => {
    // Açılışta ekran yerleşsin diye bir süre beklenir; takvim geldikçe yeni bildirimler kuyruğa girer.
    // Kaldırılanlar önce gelir; ilk bildirim kuyruğu kaldırılanları göstermesin. Zilin sayısı beklemez: görevler, yeni sürüm ve açılış kayıtları hemen okunur.
    loadDismissed().finally(async () => {
      setTimeout(loadTasks, 2500);
      await Promise.all([readTasks(), loadUpdate(), loadOpening()]);
      updateBadge();
    });
    HOF.on("dues", () => setTimeout(() => loadUpdate().then(loadOpening).finally(enqueue), 300));
    // Olay tabanlı akış (v2.0.2): gün dönümünde sunucu "alerts.refresh" gönderir; takvim yeniden alınır (sunucuda
    // parmak izi değiştiği için bir kez hesaplanır). Sekme uzun süre arka planda kaldıysa görünür olunca da yenilenir.
    HOF.on("live:alerts.refresh", () => {
      HOF.emit("dues:refresh");
      setTimeout(enqueue, 800);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || !HOF.user) return;
      if (Date.now() - lastRefreshAt > 10 * 60_000) HOF.emit("dues:refresh");
    });
    HOF.on("live:workspace.changed", change => {
      if (change?.kind === "task") tasksSoon();
    });
    // Canlı olay işi yapanın kendi ekranına gelmez: Görevler penceresinden tamamlanan görevin köşedeki bildirimi ve zildeki sayısı burada düşer.
    HOF.on("task-completed", id => {
      if (!tasks.some(task => task.id === id)) return;
      tasks = tasks.filter(task => task.id !== id);
      updateBadge(); // köşe bildirimi kapalıysa enqueue sayıyı yenilemez
      enqueue();
    });
    HOF.onDom(() => updateBadge());
    // Program açık kaldıkça 3 saati dolan bildirimler yeniden kuyruğa girer.
    // Yedek anket: olaylar kaçarsa (uzun kopukluk) 30 dakikada bir; olağan akış olaylarla yürür.
    setInterval(enqueue, 30 * 60_000);
  });
  HOF.alerts = { open: openPanel, list: alerts, enqueue, isDismissed: id => dismissed.has(id) };
})();
