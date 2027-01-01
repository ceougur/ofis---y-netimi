// W1 test düzeneği: yerel SAHTE Meta Graph sunucusu (yalnız 127.0.0.1; testler gerçek Meta'ya GİTMEZ — ders 30, test/whatsapp-meta-izolasyon.test.mjs).
// Kapsamı W1: GET /<WABA>/phone_numbers, GET /<PHONE_NUMBER_ID>?fields=whatsapp_business_manager_messaging_limit, GET /<WABA>/message_templates,
// POST /<PHONE_NUMBER_ID>/messages. Yanıt biçimleri Meta belgelerinin örneklerinden (embedded-signup "phone numbers", messaging-limits,
// template-management, send-messages, support/error-codes). UYARI: bu düzenek programı yazan elden çıkmıştır; kâhin DEĞİLDİR (ders 5) —
// bağımsız sahte Meta K0'da (kodu görmeyen ajan) yazılır.
//
// startFakeGraph({ token, phoneNumberId, wabaId, appId }) → { url, requests, set(patch), close() }
//   requests: { method, path, version, query, auth, body, bytes, headers }[]
//   set({ tier, numbers, templates, failNext: { match, status, body | raw }, delayMs, echoToken,
//         W5: createStatus, forceCategory, hideFromList, rejectDetailFields })
// 2.4.8 W5 eklentisi (yine programı yazan elden; kâhin değildir): POST /<APP_ID>/uploads (Resumable Upload oturumu), POST /upload:<oturum>
// ("OAuth" başlığı, file_offset: 0, ikili gövde → { h }), POST /<WABA>/message_templates (ad kuralı, aynı ad + dil 100/2388024, belge başlığında
// bilinen tanıtıcı, alt satır ≤ 60, gövde ≤ 1024). Kayıtlar state.uploads / state.handles / state.templates'te.
// 2.4.8 W2/W3/W9 ekleri (aynı el — kâhin DEĞİL): POST /<PNID>/media (çok parçalı; state.media), DELETE /<MEDIA_ID>, POST /<WABA>/subscribed_apps
// (state.subscriptions), ileti isteğinde belge başlığının medya kimliği ve şablonun değişken sayısı (template.params) denetimi, state.messages (gelen ileti
// istekleri), alıcıya özgü hata (recipientErrors: { "+90…": { status, body } }), yanıtsız istek (hang: RegExp → yanıt hiç gelmez; dropAfter: RegExp → istek
// işlenir, bağlantı yanıtsız kesilir), failQueue: [{ match, status, body }] sırayla.
import http from "node:http";

const metaError = (code, message, extra = {}) => ({ error: { message, type: "OAuthException", code, error_data: { messaging_product: "whatsapp", details: extra.details || message }, fbtrace_id: "AbCdEfGhIjKlMnOp", ...(extra.subcode ? { error_subcode: extra.subcode } : {}) } });

export async function startFakeGraph({ token, phoneNumberId, wabaId, appId = "1505264761663625", display = "+90 212 555 01 02", verifiedName = "Örnek Ticaret Ltd" } = {}) {
  const state = {
    token,
    tier: "TIER_250",
    numbers: [{ verified_name: verifiedName, code_verification_status: "VERIFIED", display_phone_number: display, quality_rating: "GREEN", platform_type: "CLOUD_API", throughput: { level: "STANDARD" }, id: phoneNumberId }],
    templates: [
      { name: "hello_world", language: "en_US", status: "APPROVED", category: "UTILITY", id: "900000000000001" },
      { name: "order_confirmation", language: "en_US", status: "APPROVED", category: "UTILITY", id: "900000000000002" },
    ],
    failNext: null,
    failQueue: [],
    delayMs: 0,
    hold: null,
    held: 0,
    echoToken: false,
    sent: 0,
    media: new Map(),
    deleted: [],
    messages: [],
    subscriptions: [],
    recipientErrors: {},
    hang: null,
    dropAfter: null,
    mediaSeq: 0,
    closeConnections: false,
    // W5
    uploads: [],
    handles: new Set(),
    createStatus: "PENDING",
    forceCategory: "",
    hideFromList: false,
    rejectDetailFields: false,
    created: 0,
    // 2.4.8 T2-5 (aynı el — kâhin DEĞİL): şablonun teslim süresi (message_send_ttl_seconds) açarken ve düzenlerken (POST /<TEMPLATE_ID>) kaydedilir;
    // ttlRange: [en az, en çok] verilirse dışındaki değer 100 ile reddedilir (D0-W5-8: izinli aralık belgede okunmadı). templateEdits: düzenleme istekleri.
    ttlRange: null,
    templateEdits: [],
    // 2.4.8 T2-3/4: Meta'da şu an kayıtlı alternatif kanca adresi (POST subscribed_apps yazar; GET okur).
    override: null,
  };
  // Çok parçalı gövdeden alanlar (ad → { value | filename, type, data }).
  const multipart = (raw, type) => {
    const boundary = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(type || "");
    const marker = boundary ? `--${boundary[1] || boundary[2]}` : null;
    const fields = {};
    if (!marker) return fields;
    const text = raw.toString("latin1");
    for (const part of text.split(marker).slice(1, -1)) {
      const cut = part.indexOf("\r\n\r\n");
      if (cut < 0) continue;
      const head = part.slice(0, cut);
      const body = part.slice(cut + 4, part.length - 2);
      const name = /name="([^"]+)"/.exec(head)?.[1];
      const filename = /filename="([^"]*)"/.exec(head)?.[1];
      const ctype = /content-type:\s*([^\r\n]+)/i.exec(head)?.[1] || "";
      if (!name) continue;
      fields[name] = filename !== undefined ? { filename: Buffer.from(filename, "latin1").toString("utf8"), type: ctype, data: Buffer.from(body, "latin1") } : { value: Buffer.from(body, "latin1").toString("utf8") };
    }
    return fields;
  };
  const requests = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", async () => {
      const raw = Buffer.concat(chunks);
      const rawBody = raw;
      const body = String(req.headers["content-type"] || "").startsWith("multipart/") ? "" : raw.length ? raw.toString("utf8") : "";
      const url = new URL(req.url, "http://127.0.0.1");
      const match = /^\/(v\d+\.\d+)\/(.*)$/.exec(url.pathname);
      const entry = { method: req.method, path: match ? `/${match[2]}` : url.pathname, version: match ? match[1] : "", query: Object.fromEntries(url.searchParams), auth: String(req.headers.authorization || ""), body: body ? (() => { try { return JSON.parse(body); } catch { return body; } })() : null, bytes: raw, headers: { ...req.headers } };
      requests.push(entry);
      const reply = (status, payload, raw = null) => {
        if (res.writableEnded) return;
        if (raw !== null) {
          res.writeHead(status, { "content-type": "text/html" });
          res.end(raw);
          return;
        }
        const text = JSON.stringify(payload);
        // closeConnections: her yanıttan sonra bağlantı kapanır (havuzda canlı soket kalmaz → offline() sonrası istek kesin ECONNREFUSED).
        res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(text), ...(state.closeConnections ? { connection: "close" } : {}) });
        res.end(text);
      };
      if (state.delayMs) await new Promise(resolve => setTimeout(resolve, state.delayMs));
      const line = `${req.method} ${entry.path}`;
      // 2.4.9 (CI #959 T35r, ders 20): hold { match, promise } — eşleşen istek (başarılı yanıt dahil) test sözü çözene dek KAPIDA tutulur, sonra olağan
      // işlenir; "istek Meta'dayken" ön koşulu makine hızına bağlı sabit gecikmeyle (delayMs) değil kapıyla kurulur. state.held: kapıda bekleyen istek sayısı.
      if (state.hold && state.hold.match.test(line)) {
        const gate = state.hold;
        state.held = (state.held || 0) + 1;
        try {
          await gate.promise;
        } finally {
          state.held -= 1;
        }
      }
      if (state.hang && state.hang.test(line)) return; // yanıt hiç gelmez (istemci zaman aşımı)
      const queued = state.failQueue.findIndex(item => !item.match || item.match.test(line));
      if (queued >= 0) {
        const [failure] = state.failQueue.splice(queued, 1);
        // 2.4.9 W-2: waitMs — bu yanıt (geliş anında seçilir, gecikmeyle döner): okuma sürerken başka isteğin bitmesini kurmak için.
        if (failure.waitMs) await new Promise(resolve => setTimeout(resolve, failure.waitMs));
        // 2.4.9 W düzeltme turu 1 (dar kontrol W DÜŞÜK-2): gate — yanıt, test bu sözü (Promise) çözene dek KAPIDA tutulur; yarışın ön koşulu makine hızına bağlı
        // sabit beklemeyle değil kapıyla kurulur (ders 20).
        if (failure.gate) await failure.gate;
        if (failure.destroy) return req.socket.destroy();
        return reply(failure.status || 400, failure.body || null, failure.raw ?? null);
      }
      if (state.failNext && (!state.failNext.match || state.failNext.match.test(`${req.method} ${entry.path}`))) {
        const failure = state.failNext;
        if (!failure.sticky) state.failNext = null;
        return reply(failure.status || 400, failure.body || null, failure.raw ?? null);
      }
      if (!match) return reply(404, metaError(100, "Unknown path components"));
      const parts = entry.path.split("/").filter(Boolean);
      // Resumable Upload 2. adım: kimlik başlığı "OAuth <belirteç>" (Graph kılavuzu); Bearer bu uçta kabul edilmez (sahte sunucunun sabitlediği varsayım — D0).
      // Oturum kimliği base64 "/" içerebilir: adres parçalara bölünmeden bütün olarak okunur.
      const uploadStep = req.method === "POST" && entry.path.startsWith("/upload:");
      const presented = (uploadStep ? /^OAuth (.+)$/ : /^Bearer (.+)$/).exec(entry.auth)?.[1] || "";
      // 2.5.8: accept(belirteç) verilirse geçerliliği o söyler (süreli belirteçler: test/whatsapp-yenileme-ortak.mjs); yoksa tek belirteç (state.token).
      if (state.accept ? !state.accept(presented) : presented !== state.token) {
        // echoToken: en kötü durum — Graph hata metni belirteci yankılar (program bunu ekrana/kayda taşımamalı).
        return reply(401, metaError(190, state.echoToken ? `Invalid OAuth access token - Cannot parse access token: ${presented}` : "Invalid OAuth access token - Cannot parse access token"));
      }
      if (uploadStep) {
        const session = state.uploads.find(item => item.id === `${entry.path.slice(1)}${url.searchParams.get("sig") ? `?sig=${url.searchParams.get("sig")}` : ""}`);
        if (!session) return reply(400, metaError(100, "Invalid upload session"));
        if (String(req.headers.file_offset ?? "") !== "0") return reply(400, metaError(100, "file_offset must be 0"));
        if (raw.length !== session.length) return reply(400, metaError(100, `Uploaded length ${raw.length} does not match ${session.length}`));
        session.bytes = raw;
        const h = `4::SAHTE${state.uploads.indexOf(session) + 1}${"a".repeat(20)}`;
        state.handles.add(h);
        return reply(200, { h });
      }
      if (req.method === "POST" && parts.length === 2 && parts[1] === "uploads") {
        if (parts[0] !== appId) return reply(400, metaError(100, `Unsupported post request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        const length = Number(url.searchParams.get("file_length"));
        if (!Number.isInteger(length) || length <= 0 || !url.searchParams.get("file_type")) return reply(400, metaError(100, "file_length and file_type are required"));
        const id = `upload:TVRwaGRIUmhZMmh0Wlc1MD${state.uploads.length + 1}+/=?sig=ARZsahte${state.uploads.length + 1}`;
        state.uploads.push({ id, name: url.searchParams.get("file_name"), type: url.searchParams.get("file_type"), length, bytes: null });
        return reply(200, { id });
      }
      if (req.method === "POST" && parts.length === 2 && parts[1] === "message_templates") {
        if (parts[0] !== wabaId) return reply(400, metaError(100, `Unsupported post request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        const sent = entry.body || {};
        if (!/^[a-z0-9_]{1,512}$/.test(String(sent.name || ""))) return reply(400, metaError(100, "Invalid parameter: name"));
        if (!["UTILITY", "MARKETING", "AUTHENTICATION"].includes(sent.category)) return reply(400, metaError(100, "Invalid parameter: category"));
        if (state.templates.some(item => item.name === sent.name && item.language === sent.language)) return reply(400, metaError(100, "Content in This Language Already Exists", { subcode: 2388024 }));
        const components = Array.isArray(sent.components) ? sent.components : [];
        const header = components.find(item => String(item.type).toUpperCase() === "HEADER");
        if (header && String(header.format).toUpperCase() === "DOCUMENT" && !state.handles.has(header.example?.header_handle?.[0])) return reply(400, metaError(100, "Invalid parameter: header_handle"));
        const footer = components.find(item => String(item.type).toUpperCase() === "FOOTER");
        if (footer && String(footer.text || "").length > 60) return reply(400, metaError(100, "Footer text too long"));
        const body = components.find(item => String(item.type).toUpperCase() === "BODY");
        if (!body || String(body.text || "").length > 1024) return reply(400, metaError(100, "Invalid parameter: body"));
        const ttl = sent.message_send_ttl_seconds;
        if (ttl !== undefined && (!Number.isInteger(ttl) || (state.ttlRange && (ttl < state.ttlRange[0] || ttl > state.ttlRange[1])))) return reply(400, metaError(100, "Invalid parameter: message_send_ttl_seconds"));
        state.created += 1;
        const made = { name: sent.name, language: sent.language, status: state.createStatus, category: state.forceCategory || sent.category, id: `91000000000${String(state.created).padStart(4, "0")}`, components, quality_score: { score: "UNKNOWN", date: 1761800000 }, ...(ttl !== undefined ? { message_send_ttl_seconds: ttl } : {}) };
        state.templates.push(made);
        return reply(200, { id: made.id, status: made.status, category: made.category });
      }
      if (req.method === "GET" && parts.length === 2 && parts[1] === "phone_numbers") {
        if (parts[0] !== wabaId) return reply(400, metaError(100, `Unsupported get request. Object with ID '${parts[0]}' does not exist, cannot be loaded due to missing permissions, or does not support this operation.`, { subcode: 33 }));
        return reply(200, { data: state.numbers });
      }
      if (req.method === "GET" && parts.length === 2 && parts[1] === "message_templates") {
        if (parts[0] !== wabaId) return reply(400, metaError(100, `Unsupported get request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        if (state.rejectDetailFields && /quality_score|rejected_reason|components/.test(entry.query.fields || "")) return reply(400, metaError(100, "(#100) Tried accessing nonexisting field (rejected_reason) on node type (WhatsAppBusinessHSM)"));
        return reply(200, { data: state.hideFromList ? [] : state.templates, paging: { cursors: { before: "QVFIUb", after: "QVFIUa" } } });
      }
      // 2.4.8 T2-5: mevcut şablonun düzenlenmesi (yalnız teslim süresi); APPROVED / REJECTED / PAUSED düzenlenebilir.
      if (req.method === "POST" && parts.length === 1 && state.templates.some(item => item.id === parts[0])) {
        const tpl = state.templates.find(item => item.id === parts[0]);
        const sent = entry.body || {};
        state.templateEdits.push({ id: parts[0], body: sent });
        if (!["APPROVED", "REJECTED", "PAUSED"].includes(String(tpl.status).toUpperCase())) return reply(400, metaError(100, "Template cannot be edited in its current status"));
        const ttl = sent.message_send_ttl_seconds;
        if (!Number.isInteger(ttl) || (state.ttlRange && (ttl < state.ttlRange[0] || ttl > state.ttlRange[1]))) return reply(400, metaError(100, "Invalid parameter: message_send_ttl_seconds"));
        tpl.message_send_ttl_seconds = ttl;
        return reply(200, { success: true });
      }
      if (req.method === "GET" && parts.length === 1) {
        if (parts[0] !== phoneNumberId) return reply(400, metaError(100, `Unsupported get request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        return reply(200, { whatsapp_business_manager_messaging_limit: state.tier, id: phoneNumberId });
      }
      if (req.method === "POST" && parts.length === 2 && parts[1] === "media") {
        if (parts[0] !== phoneNumberId) return reply(400, metaError(100, `Unsupported post request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        const fields = multipart(rawBody, req.headers["content-type"]);
        if (fields.messaging_product?.value !== "whatsapp" || !fields.file?.data?.length) return reply(400, metaError(100, "(#100) Param file must be a file with one of the following types"));
        if (fields.type?.value !== "application/pdf" || fields.file.type !== "application/pdf") return reply(400, metaError(131053, "(#131053) Media upload error"));
        state.mediaSeq += 1;
        const id = `77${String(state.mediaSeq).padStart(13, "0")}`;
        state.media.set(id, { id, filename: fields.file.filename, type: fields.file.type, data: fields.file.data });
        entry.media = { id, filename: fields.file.filename, size: fields.file.data.length };
        return reply(200, { id });
      }
      if (req.method === "DELETE" && parts.length === 1) {
        if (!state.media.has(parts[0])) return reply(400, metaError(100, `Unsupported delete request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        state.media.delete(parts[0]);
        state.deleted.push(parts[0]);
        return reply(200, { success: true });
      }
      if (req.method === "POST" && parts.length === 2 && parts[1] === "subscribed_apps") {
        if (parts[0] !== wabaId) return reply(400, metaError(100, `Unsupported post request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        state.subscriptions.push(entry.body || {});
        // Meta'da WABA + uygulama başına TEK alternatif adres (webhooks/override): son kayıt geçerlidir; gövdesiz abonelik adresi kaldırır.
        state.override = entry.body?.override_callback_uri || null;
        return reply(200, { success: true });
      }
      // 2.4.8 T2-3/4 (aynı el — kâhin DEĞİL): Meta'da kayıtlı adres (webhooks/override "Get Messaging account alternate callback" yanıt biçimi). Test state.override'ı
      // değiştirerek "Meta'daki adres değişti" durumunu kurar.
      if (req.method === "GET" && parts.length === 2 && parts[1] === "subscribed_apps") {
        if (parts[0] !== wabaId) return reply(400, metaError(100, `Unsupported get request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        if (!state.subscriptions.length && !state.override) return reply(200, { data: [] });
        return reply(200, { data: [{ whatsapp_business_api_data: { id: appId, link: `https://www.facebook.com/games/?app_id=${appId}`, name: "DestekOfis Mesaj" }, ...(state.override ? { override_callback_uri: state.override } : {}) }] });
      }
      // 2.5.0 W-2 (aynı el — kâhin DEĞİL): abonelik silme — DELETE /<WABA_ID>/subscribed_apps → { success: true } (Meta belgesi embedded-signup/webhooks "Unsubscribe").
      // Abonelik ve alternatif adres gider; state.unsubscribes silme isteklerini sayar.
      if (req.method === "DELETE" && parts.length === 2 && parts[1] === "subscribed_apps") {
        if (parts[0] !== wabaId) return reply(400, metaError(100, `Unsupported delete request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        (state.unsubscribes ||= []).push({ at: Date.now() });
        state.subscriptions = [];
        state.override = null;
        return reply(200, { success: true });
      }
      // 2.4.8 W7 (aynı el — kâhin DEĞİL): WhatsApp'ı Bağla sonrası numara kaydı (6 haneli PIN) ve birlikte kullanım eşitlemesi.
      if (req.method === "POST" && parts.length === 2 && (parts[1] === "register" || parts[1] === "smb_app_data")) {
        if (parts[0] !== phoneNumberId) return reply(400, metaError(100, `Unsupported post request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        const body = entry.body || {};
        if (parts[1] === "register" && !/^[0-9]{6}$/.test(String(body.pin || ""))) return reply(400, metaError(100, "(#100) Invalid parameter"));
        (state.embeddedSteps ||= []).push({ path: parts[1], body });
        return reply(200, { success: true });
      }
      if (req.method === "POST" && parts.length === 2 && parts[1] === "messages") {
        if (parts[0] !== phoneNumberId) return reply(400, metaError(100, `Unsupported post request. Object with ID '${parts[0]}' does not exist.`, { subcode: 33 }));
        const sent = entry.body || {};
        const template = state.templates.find(item => item.name === sent.template?.name && item.language === sent.template?.language?.code && item.status === "APPROVED");
        if (sent.type === "template" && !template) return reply(404, metaError(132001, "(#132001) Template name does not exist in the translation"));
        const components = Array.isArray(sent.template?.components) ? sent.template.components : [];
        const bodyParams = components.find(item => item.type === "body")?.parameters || [];
        if (Number.isInteger(template?.params) && bodyParams.length !== template.params) return reply(400, metaError(132000, "(#132000) Number of parameters does not match the expected number of params"));
        const doc = components.find(item => item.type === "header")?.parameters?.find(item => item.type === "document")?.document;
        if (template?.header === "DOCUMENT" && !doc) return reply(400, metaError(132012, "(#132012) Parameter format does not match format in the created template"));
        if (doc && !state.media.has(String(doc.id))) return reply(400, metaError(131053, "(#131053) Media upload error"));
        const custom = state.recipientErrors[sent.to];
        if (custom) return reply(custom.status || 400, custom.body);
        state.sent += 1;
        // 2.5.0 W-3 (aynı el — kâhin DEĞİL): wamidOf(to, n) verilirse ileti kimliği ondan (KVKK sızıntı testi: Meta'nın gerçek wamid'i gibi alıcının numarasını base64 taşır).
        const wamid = typeof state.wamidOf === "function" ? state.wamidOf(sent.to, state.sent) : `wamid.SAHTE${String(state.sent).padStart(4, "0")}`;
        state.messages.push({ to: sent.to, template: sent.template?.name, language: sent.template?.language?.code, params: bodyParams.map(item => item.text), document: doc ? { id: String(doc.id), filename: doc.filename } : null, opaque: sent.biz_opaque_callback_data || "", wamid });
        if (state.dropAfter && state.dropAfter.test(line)) return req.socket.destroy(); // işlendi, yanıt yok
        return reply(200, { messaging_product: "whatsapp", contacts: [{ input: sent.to, wa_id: String(sent.to || "").replace(/\D/g, "") }], messages: [{ id: wamid, message_status: "accepted" }] });
      }
      return reply(400, metaError(100, "Unsupported request"));
    });
  });
  // Boştaki bağlantıyı sunucu kapatmaz (Node varsayılanı 5 sn): test süreci 5 sn'den uzun donarsa program kapanmış bağlantıya yazar, ECONNRESET alır ve ileti
  // "bağlantı bekleniyor"a düşer (CI #1217). Kopan bağlantı yalnız bilerek kurulur (dropAfter, offline); close / offline açık bağlantıları kendisi kapatır.
  server.keepAliveTimeout = 0;
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  return {
    url: `http://127.0.0.1:${port}`,
    // 2.4.8 W2: "Meta'ya hiç ulaşılamadı" (bağlantı reddi, ECONNREFUSED): dinleyici kapanır; online() aynı kapıda yeniden açar.
    offline: () => new Promise(resolve => {
      server.closeAllConnections?.();
      server.close(() => resolve());
    }),
    online: () => new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", () => {
        server.off("error", reject);
        resolve();
      });
    }),
    requests,
    state,
    set: patch => Object.assign(state, patch),
    close: () => new Promise(resolve => {
      server.closeAllConnections?.();
      server.close(() => resolve());
    }),
  };
}

/**
 * 2.5.0 WhatsApp tur 2 (KULLANICI KARARI S63 = A; dar kontrol tur 1 betiği f2'nin vekili — aynı el, kâhin DEĞİL): AYNI WABA'ya İKİ Meta uygulaması (Elle Bağla = müşterinin
 * uygulaması, WhatsApp'ı Bağla = DestekOfis uygulaması). Meta'da alternatif adres (WABA, uygulama) başına tektir; bu vekil `/<WABA>/subscribed_apps`'i belirtece göre UYGULAMA
 * BAŞINA tutar, öbür istekleri programın sahte Graph'ına (backend; belirteç backendToken'a çevrilir) geçirir.
 *   listing "hepsi": GET WABA'ya abone BÜTÜN uygulamaları (alternatif adresleriyle) döndürür; "kendi": yalnız çağıran uygulamanın satırını. Meta'nın davranışı DOĞRULANMADI —
 *   testler iki modeli de koşar.
 * apps: { [belirteç]: { id, name } }. Dönüş: { url, subs: Map(uygulama kimliği → { override }), log: [{ method, app }], listing (değiştirilebilir), pathOf(appId), close() }.
 */
export async function startTwoAppProxy({ backend, backendToken, wabaId, apps, listing = "hepsi" }) {
  const subs = new Map();
  const log = [];
  const box = { listing };
  const appOf = req => apps[String(req.headers.authorization || "").replace(/^Bearer\s+/i, "")] || null;
  const proxy = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      const url = new URL(req.url, "http://x");
      const match = /^\/v\d+\.\d+\/([^/]+)\/subscribed_apps$/.exec(url.pathname);
      const app = appOf(req);
      if (match && match[1] === wabaId && app) {
        log.push({ method: req.method, app: app.id });
        const send = (status, payload) => {
          const text = JSON.stringify(payload);
          res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(text) });
          res.end(text);
        };
        if (req.method === "POST") {
          let parsed = {};
          try {
            parsed = body.length ? JSON.parse(body.toString("utf8")) : {};
          } catch {
            parsed = {};
          }
          subs.set(app.id, { override: parsed.override_callback_uri || null });
          return send(200, { success: true });
        }
        if (req.method === "GET") {
          const rows = [...subs]
            .filter(([id]) => box.listing === "hepsi" || id === app.id)
            .map(([id, sub]) => ({ whatsapp_business_api_data: { id, link: `https://www.facebook.com/games/?app_id=${id}`, name: Object.values(apps).find(item => item.id === id)?.name || id }, ...(sub.override ? { override_callback_uri: sub.override } : {}) }));
          return send(200, { data: rows });
        }
        if (req.method === "DELETE") {
          subs.delete(app.id);
          return send(200, { success: true });
        }
      }
      const headers = { ...req.headers, authorization: app ? `Bearer ${backendToken}` : req.headers.authorization || "", host: new URL(backend.url).host };
      const out = http.request(new URL(req.url, backend.url), { method: req.method, headers }, upstream => {
        res.writeHead(upstream.statusCode, upstream.headers);
        upstream.pipe(res);
      });
      out.on("error", () => {
        if (!res.headersSent) res.writeHead(502);
        res.end();
      });
      out.end(body);
    });
  });
  await new Promise(resolve => proxy.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${proxy.address().port}`,
    subs,
    log,
    get listing() {
      return box.listing;
    },
    set listing(value) {
      box.listing = value;
    },
    /** Uygulamanın Meta'daki alternatif adresinin gizli yolu (yoksa null). */
    pathOf: appId => (subs.get(appId)?.override ? new URL(subs.get(appId).override).pathname.split("/").pop() : null),
    close: () => new Promise(resolve => {
      proxy.closeAllConnections?.();
      proxy.close(() => resolve());
    }),
  };
}
