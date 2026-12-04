/* DestekOfis — canlı bağlantı (Server-Sent Events).
 * Sunucudan gelen olayları HOF olaylarına çevirir: live:hello, live:presence, live:chat.message, live:chat.read,
 * live:workspace.changed. Bağlantı koparsa tarayıcı kendisi yeniden bağlanır; sunucu güncellenirken gelen "bakım"
 * yanıtında bağlantı kapanır, bu betik artan beklemeyle (2 sn → 30 sn) yeniden dener.
 * Sayfa bir dakikadan uzun arka planda kalırsa bağlantı kapatılır (tarayıcının sunucu başına bağlantı sınırı
 * dolmasın), sayfaya dönülünce yeniden açılır. Sunucu bağlantıyı belirli aralıklarla kendisi yeniler; her yeniden
 * bağlanışta son alınan olayın kimliği gönderilir ve arada kaçanlar sunucudan gelir ("resumed"). Kaçanlar artık
 * sunucuda yoksa (uzun kopukluk, sunucu güncellendi) tek seferlik eşitleme yapılır (live:resync).
 * 2.5.2 BKT-3: bir ekranın okuması (GET) ağ hatası / 5xx ile düştüyse (hof-core.js sendApi → loadFailed; başarılı okuma loadOk ile siler) kaldığı yerden süren
 * yeniden bağlanmada da TEK eşitleme yapılır — olay alınmış ama ekran yüklenememişti, kaçırılan olay gelmez. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const TYPES = ["chat.message", "chat.read", "workspace.changed", "license.changed", "alerts.refresh", "overview.changed", "whatsapp.changed"];
  let source = null;
  let retry = 0;
  let retryTimer = 0;
  let hiddenTimer = 0;
  let downTimer = 0;
  let connected = false;
  let everConnected = false;
  let lastId = "";
  let online = new Set();
  // 2.5.2 BKT-3 (BKT-2 dar kontrolü ORTA-1; BM-DKBKT2-1 (1)): yüklemesi başarısız olan yollar (anahtar: yolun "?" öncesi). Bağlanışta doluysa boşaltılır ve eşitlenir.
  const stale = new Set();
  const keyOf = path => String(path || "").split("?")[0];

  const parse = event => {
    try {
      return JSON.parse(event.data);
    } catch {
      return null;
    }
  };

  function connect() {
    if (source || !HOF.user || document.hidden) return;
    clearTimeout(retryTimer);
    try {
      source = new EventSource(HOF.apiUrl(`/api/events${lastId ? `?last=${encodeURIComponent(lastId)}` : ""}`));
    } catch {
      schedule();
      return;
    }
    source.addEventListener("hello", event => {
      const data = parse(event) || {};
      retry = 0;
      connected = true;
      clearTimeout(downTimer);
      online = new Set(data.online || []);
      // Kopuklukta düşen yükleme (olay alınmış, ekran yüklenememiş) varsa kaldığı yerden süren bağlanışta da eşitlenir (BKT-3); işaretler eşitlemeyle silinir (kapanmış
      // pencerenin yolu kalıp her planlı yenilemede eşitleme açmasın). Yoksa bugünkü gibi: resumed → hiçbir şey (sessiz ofiste istek 0).
      const failed = stale.size > 0;
      stale.clear();
      HOF.emit("live:hello", data);
      HOF.emit("live:presence", [...online]);
      // Yeniden bağlanıldıysa (ağ kopması, sunucu güncellemesi, arka plan) ve sunucu kaçırılanları gönderemediyse eşitle.
      if ((everConnected && !data.resumed) || failed) HOF.emit("live:resync");
      everConnected = true;
    });
    // 2.5.2 BKT-2 F2: sunucunun imleci (her bağlanışta, hello ve kaçırılanlardan sonra) — sessiz ofiste de "son alınan olay" bilinir; planlı yenileme
    // kaldığı yerden sürer (resumed), ekranlar boşuna yenilenmez.
    source.addEventListener("cursor", event => {
      if (event.lastEventId) lastId = event.lastEventId;
    });
    source.addEventListener("presence", event => {
      online = new Set(parse(event)?.online || []);
      HOF.emit("live:presence", [...online]);
    });
    for (const type of TYPES) {
      source.addEventListener(type, event => {
        if (event.lastEventId) lastId = event.lastEventId;
        const data = parse(event);
        // Başka bir sayfanın (v2.0.1 "veri oturumu") tablo değişikliği bu ekranın TABLOSUNU ilgilendirmez; ama 2.0.17'den beri takvim,
        // zil, sağ alt bildirimler ve sayfa şeridi şirketin bütün sayfalarını kapsar → ayrı olay (10.10.2026: önceden hiç iletilmiyordu,
        // başka sayfaya eklenen son tarih açık pencereye sayfa seçimi değişene kadar gelmiyordu).
        if (type === "workspace.changed" && data?.datasetKey && HOF.datasetKey && data.datasetKey !== HOF.datasetKey) {
          HOF.emit("live:page.changed", data);
          return;
        }
        HOF.emit(`live:${type}`, data);
      });
    }
    source.onerror = () => {
      connected = false;
      // Sunucunun planlı bağlantı yenilemesi yarım saniye sürer; "bağlantı bekleniyor" ancak kopukluk sürerse gösterilir.
      clearTimeout(downTimer);
      downTimer = setTimeout(() => !connected && HOF.emit("live:disconnected"), 3000);
      // CLOSED: sunucu 200 dışında yanıt verdi (bakım, oturum sonu); tarayıcı artık kendisi denemez.
      if (source && source.readyState === EventSource.CLOSED) {
        source = null;
        // Oturum sunucuda sona erdiyse (yönetici oturumları kapattı, hesap pasifleşti) giriş ekranı beklemeden
        // gelsin: 401 yanıtı "unauthorized" olayını tetikler. Bakım yanıtında (503) yalnızca yeniden denenir.
        HOF.api("/api/auth/me").catch(() => {});
        schedule();
      }
    };
  }

  function disconnect() {
    clearTimeout(retryTimer);
    if (source) source.close();
    source = null;
    connected = false;
  }

  function schedule() {
    clearTimeout(retryTimer);
    const delay = Math.min(30_000, 2000 * 2 ** retry) + Math.random() * 1000;
    retry = Math.min(retry + 1, 5);
    retryTimer = setTimeout(connect, delay);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(hiddenTimer);
      hiddenTimer = setTimeout(disconnect, 60_000);
    } else {
      clearTimeout(hiddenTimer);
      if (!source) {
        retry = 0;
        connect();
      }
    }
  });
  window.addEventListener("online", () => {
    if (!source) {
      retry = 0;
      connect();
    }
  });
  HOF.on("unauthorized", disconnect);

  HOF.whenReady(() => connect());
  HOF.live = {
    isOnline: userId => online.has(userId),
    online: () => [...online],
    connected: () => connected,
    // hof-core.js sendApi: okumanın sonucu (yalnız GET; 403 / 4xx ve çağıranın iptali bildirilmez).
    loadFailed: path => stale.add(keyOf(path)),
    loadOk: path => stale.delete(keyOf(path)),
    stale: () => [...stale],
    reconnect: () => {
      disconnect();
      retry = 0;
      connect();
    },
  };
})();
