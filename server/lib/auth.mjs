// Oturum yönetimi, giriş deneme sınırı ve yetki denetimi.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import os from "node:os";
import { traceRequest } from "./audit.mjs";
import { HttpError, REMOTE_SESSION, clientIp, isRemoteRequest, parseCookies } from "./http.mjs";
import { DEFAULT_ADMIN_PASSWORD } from "./config.mjs";
import { DUMMY_HASH, hashPassword, passwordProblem, verifyPassword } from "./passwords.mjs";
import { canUser, grantsOf, permissionsForUser } from "./permissions.mjs";

const USER_COLUMNS = "u.id, u.username, u.display_name, u.role, u.role_key, u.active, u.deleted_at, u.must_change_password, u.grants_json";

export const SESSION_COOKIE = "hof_session";
const hashToken = token => createHash("sha256").update(token).digest("hex");
const LOCAL_ADDRESSES = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1", "localhost"]);
export const isLocalAddress = ip => LOCAL_ADDRESSES.has(String(ip || "").trim());
const urlOfHost = host => {
  try {
    return new URL(`http://${host}`);
  } catch {
    return null;
  }
};
const hostName = host => (urlOfHost(host)?.hostname || "").replace(/^\[|\]$/g, "");
/** Adres çubuğundaki ad bu bilgisayarın mı: IP, localhost ya da bilgisayarın kendi adı (ağdaki .local biçimi dahil). */
export function isOwnHost(host, machine = os.hostname()) {
  const name = hostName(host);
  const own = hostName(machine);
  return isIP(name) !== 0 || name === "localhost" || (own !== "" && (name === own || name === `${own}.local`));
}
const now = () => new Date().toISOString();

// Kullanıcı adı + IP başına 15 dakikada 5 hatalı deneme; IP başına 20 deneme.
export function createRateLimiter({ windowMs = 15 * 60_000, maxPerUser = 5, maxPerIp = 20, lockMs = 15 * 60_000 } = {}) {
  const entries = new Map();
  const bucket = key => {
    const current = Date.now();
    let entry = entries.get(key);
    if (!entry || (current - entry.first > windowMs && entry.lockedUntil < current)) {
      entry = { fails: 0, first: current, lockedUntil: 0 };
      entries.set(key, entry);
    }
    return entry;
  };
  const cleanup = setInterval(() => {
    const current = Date.now();
    for (const [key, entry] of entries) if (current - entry.first > windowMs && entry.lockedUntil < current) entries.delete(key);
  }, windowMs);
  cleanup.unref();
  return {
    check(ip, username) {
      const current = Date.now();
      for (const entry of [bucket(`ip:${ip}`), bucket(`user:${ip}|${username}`)]) {
        if (entry.lockedUntil > current) return Math.ceil((entry.lockedUntil - current) / 1000);
      }
      return 0;
    },
    fail(ip, username) {
      const userEntry = bucket(`user:${ip}|${username}`);
      const ipEntry = bucket(`ip:${ip}`);
      userEntry.fails += 1;
      ipEntry.fails += 1;
      if (userEntry.fails >= maxPerUser) userEntry.lockedUntil = Date.now() + lockMs;
      if (ipEntry.fails >= maxPerIp) ipEntry.lockedUntil = Date.now() + lockMs;
    },
    success(ip, username) {
      entries.delete(`user:${ip}|${username}`);
    },
    // Yönetici parolayı sıfırlayınca bu kullanıcı adının tüm bilgisayarlardaki kilidi kalkar.
    clearUser(username) {
      const suffix = `|${String(username || "").trim().toLocaleLowerCase("tr-TR")}`;
      for (const key of [...entries.keys()]) if (key.startsWith("user:") && key.endsWith(suffix)) entries.delete(key);
    },
    stop: () => clearInterval(cleanup),
  };
}

// role: yerleşik rol (özel rolde "personel"); roleKey: özel rolün kimliği ya da yerleşik rol; roleLabel: özel rolün adı
// (yerleşik rollerin adı arayüzde sektöre göre verilir: HOF.roleLabels).
export function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    name: user.display_name,
    role: user.role,
    roleKey: user.roleKey || user.role,
    roleLabel: user.roleLabel || "",
    mustChangePassword: Boolean(user.must_change_password),
    permissions: permissionsForUser(user),
    grants: grantsOf(user),
  };
}

export function createAuth({ store, config, audit, access = null }) {
  // Etkin yetkiler (rol + kişiye eklenen − kaldırılan) istek başına bir kez çözülür.
  const resolve = user => {
    if (!user) return user;
    if (access) {
      access.attach(user);
      user.roleKey = access.roleKeyOf(user);
      user.roleLabel = access.labelOf(user);
    }
    return user;
  };
  const limiter = createRateLimiter();
  // 2.4.7 M2: parola değişince / kurtarılınca kişinin uzak (mobil) oturumları da kapanır (tablo göç v38'de; eski şemada yoksa atlanır).
  const closeRemoteSessions = userId => {
    if (store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'mobile_sessions'")) store.run("DELETE FROM mobile_sessions WHERE user_id = ?", userId);
  };
  const cookie = (token, maxAge) => `${SESSION_COOKIE}=${token ? encodeURIComponent(token) : ""}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Lax`;

  const sessionToken = req => parseCookies(req.headers.cookie || "")[SESSION_COOKIE] || "";

  function currentUser(req) {
    // 2.4.7 M2: uzak istek (ayrı dinleyici) yerel oturum çerezini (hof_session) KULLANMAZ; yalnız kapının (lib/mobile-remote.mjs) doğruladığı cihaza bağlı
    // uzak oturum. Yerel dinleyicide uzak oturum hiç okunmaz (ayrı tablo).
    if (isRemoteRequest(req)) {
      const remote = req[REMOTE_SESSION];
      if (!remote?.userId) return null;
      const row = store.get(`SELECT ${USER_COLUMNS} FROM users u WHERE u.id = ?`, remote.userId);
      if (!row || !row.active || row.deleted_at) return null;
      return traceRequest(resolve(row), clientIp(req, config.trustProxy));
    }
    const token = sessionToken(req);
    if (!token) return null;
    const row = store.get(
      `SELECT ${USER_COLUMNS}, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`,
      hashToken(token),
    );
    if (!row || !row.active || row.deleted_at || new Date(row.expires_at) <= new Date()) return null;
    return traceRequest(resolve(row), clientIp(req, config.trustProxy));
  }

  function startSession(res, userId) {
    const token = randomBytes(32).toString("base64url");
    const expires = new Date(Date.now() + config.sessionDays * 86_400_000).toISOString();
    store.run("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", hashToken(token), userId, expires, now());
    res.setHeader("set-cookie", cookie(token, config.sessionDays * 86_400));
    return token;
  }

  function login(req, res, usernameInput, passwordInput) {
    // Uzak dinleyiciden yerel giriş yok (yol beyaz listesi zaten kapatır; savunma derinliği): uzak giriş cihaza bağlıdır (lib/mobile-remote.mjs).
    if (isRemoteRequest(req)) throw new HttpError(404, "Bu adres uzaktan erişime açık değil.", { code: "remote-path" });
    const username = String(usernameInput || "").trim();
    const password = String(passwordInput || "");
    const ip = clientIp(req, config.trustProxy);
    const key = username.toLocaleLowerCase("tr-TR");
    const wait = limiter.check(ip, key);
    if (wait) throw new HttpError(429, `Çok fazla hatalı deneme yapıldı. ${Math.ceil(wait / 60)} dakika sonra tekrar deneyin veya yöneticinizden parolanızı sıfırlamasını isteyin.`, { retryAfter: wait });
    if (!username || !password) throw new HttpError(400, "Kullanıcı adı ve parola gerekli.");
    const found = store.get(`SELECT ${USER_COLUMNS}, u.password_hash FROM users u WHERE u.username = ? COLLATE NOCASE`, username);
    // Silinen hesap (v2.0.10) hiç yokmuş gibi davranır.
    const user = found && !found.deleted_at ? found : null;
    const valid = verifyPassword(password, user ? user.password_hash : DUMMY_HASH);
    if (!user || !valid || !user.active) {
      limiter.fail(ip, key);
      audit({ id: "anonymous", display_name: username || "bilinmiyor" }, "auth.login_failed", user?.id || "unknown", { ip });
      throw new HttpError(401, !user || !valid ? "Kullanıcı adı veya parola hatalı." : "Bu hesap pasif durumda. Yöneticinize başvurun.");
    }
    // Varsayılan parola hâlâ geçerliyken ilk giriş yalnızca sunucu bilgisayarının kendisinden yapılabilir;
    // böylece kurulumla ilk giriş arasında ağdaki biri yönetici hesabını ele geçiremez.
    // Bilgisayarın kendi adıyla da açılmış olmalı (IP, localhost, bilgisayar adı); parola değişince bu koşul kalkar.
    if (user.must_change_password && password === DEFAULT_ADMIN_PASSWORD) {
      const local = isLocalAddress(ip);
      if (!local || !isOwnHost(req.headers.host)) {
        audit(user, "auth.login_blocked_remote_default", user.id, { ip });
        const way = local
          ? `İlk girişi bu bilgisayarda tarayıcıya http://127.0.0.1:${urlOfHost(req.headers.host)?.port || 80} yazarak yapın ve yeni parola belirleyin.`
          : "Güvenlik için ilk girişi sunucu bilgisayarından (bu programın kurulu olduğu bilgisayar) yapın ve yeni parola belirleyin.";
        throw new HttpError(403, `İlk kurulum henüz tamamlanmadı. ${way}`, { code: "FIRST_LOGIN_LOCAL_ONLY" });
      }
    }
    limiter.success(ip, key);
    startSession(res, user.id);
    store.run("UPDATE users SET last_login_at = ? WHERE id = ?", now(), user.id);
    audit(user, "auth.login", user.id, { ip });
    return publicUser(resolve(user));
  }

  // Yönetici parolası kurtarma (v2.0.10; lib/recovery.mjs): kurtarma anahtarı ya da sunucu kodu eski parolanın yerini
  // tutar. Yalnız aktif yönetici hesabı kurtarılır; giriş gibi deneme sınırına tabidir. Başarılı olunca eski oturumlar
  // kapanır, kişi yeni parolasıyla doğrudan içeri alınır (parola değiştirme ekranı çıkmaz; parolayı kendisi seçti).
  function recover(req, res, { username: usernameInput, code, newPassword }, recovery) {
    const ip = clientIp(req, config.trustProxy);
    const wanted = String(usernameInput || "").trim();
    const key = `kurtarma|${wanted.toLocaleLowerCase("tr-TR")}`;
    const wait = limiter.check(ip, key);
    if (wait) throw new HttpError(429, `Çok fazla hatalı deneme yapıldı. ${Math.ceil(wait / 60)} dakika sonra tekrar deneyin.`, { retryAfter: wait });
    const admins = store.all(`SELECT ${USER_COLUMNS}, u.password_hash FROM users u WHERE u.role = 'admin' AND u.active = 1 AND u.deleted_at IS NULL`);
    if (!wanted && admins.length > 1) throw new HttpError(400, "Bu ofiste birden çok yönetici var; kullanıcı adınızı yazın.");
    // Girişteki gibi (SQLite COLLATE NOCASE) büyük/küçük harf farkı yok sayılır; Türkçe kuralında "ADMIN" → "admın" olur,
    // bu yüzden hem ASCII hem Türkçe küçük harfe çevrilmiş hali denenir.
    const same = (a, b) => a.toLowerCase() === b.toLowerCase() || a.toLocaleLowerCase("tr-TR") === b.toLocaleLowerCase("tr-TR");
    const user = wanted ? admins.find(item => same(item.username, wanted)) : admins[0];
    const problem = passwordProblem(newPassword, { username: user?.username || wanted });
    if (problem) throw new HttpError(400, problem);
    const kind = recovery?.match(code) || null;
    if (!user || !kind) {
      limiter.fail(ip, key);
      audit({ id: "anonymous", display_name: wanted || "bilinmiyor" }, "auth.recovery_failed", user?.id || "unknown", { ip });
      throw new HttpError(400, "Kurtarma kodu ya da kullanıcı adı hatalı. Kodu tireleriyle ya da tiresiz, olduğu gibi yazın.");
    }
    const timestamp = now();
    store.tx(() => {
      store.run("UPDATE users SET password_hash = ?, must_change_password = 0, password_changed_at = ?, updated_at = ? WHERE id = ?", hashPassword(newPassword), timestamp, timestamp, user.id);
      store.run("DELETE FROM sessions WHERE user_id = ?", user.id);
      closeRemoteSessions(user.id);
    });
    limiter.success(ip, key);
    limiter.clearUser(user.username);
    const newKey = recovery.consume(kind, user);
    startSession(res, user.id);
    store.run("UPDATE users SET last_login_at = ? WHERE id = ?", timestamp, user.id);
    audit(user, "auth.recovered", user.id, { ip, method: kind === "key" ? "kurtarma anahtarı" : "sunucu kodu" });
    return { user: publicUser(resolve({ ...user, must_change_password: 0 })), newKey, method: kind };
  }

  function logout(req, res) {
    const token = sessionToken(req);
    if (token) store.run("DELETE FROM sessions WHERE token_hash = ?", hashToken(token));
    res.setHeader("set-cookie", cookie("", 0));
  }

  function changePassword(req, user, currentPassword, newPassword) {
    const stored = store.get("SELECT password_hash FROM users WHERE id = ?", user.id);
    if (!verifyPassword(String(currentPassword || ""), stored.password_hash)) throw new HttpError(400, "Mevcut parola hatalı.");
    if (String(currentPassword) === String(newPassword)) throw new HttpError(400, "Yeni parola mevcut paroladan farklı olmalı.");
    const problem = passwordProblem(newPassword, { username: user.username });
    if (problem) throw new HttpError(400, problem);
    const timestamp = now();
    store.tx(() => {
      store.run("UPDATE users SET password_hash = ?, must_change_password = 0, password_changed_at = ?, updated_at = ? WHERE id = ?", hashPassword(newPassword), timestamp, timestamp, user.id);
      // Diğer cihazlardaki oturumlar kapatılır; mevcut oturum açık kalır.
      store.run("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?", user.id, hashToken(sessionToken(req)));
      closeRemoteSessions(user.id);
    });
    audit(user, "profile.password_changed", user.id);
  }

  function requireUser(req, { allowPasswordChange = false } = {}) {
    const user = currentUser(req);
    if (!user) throw new HttpError(401, "Oturum gerekli.", { code: "UNAUTHORIZED" });
    if (user.must_change_password && !allowPasswordChange) throw new HttpError(403, "Devam etmeden önce parolanızı değiştirmeniz gerekiyor.", { code: "PASSWORD_CHANGE_REQUIRED" });
    return user;
  }

  function requirePermission(req, permission) {
    const user = requireUser(req);
    if (!canUser(user, permission)) throw new HttpError(403, "Bu işlem için yetkiniz yok.", { code: "FORBIDDEN", permission });
    return user;
  }

  function purgeExpiredSessions() {
    return store.run("DELETE FROM sessions WHERE expires_at <= ?", now()).changes;
  }

  const clearLoginLocks = username => limiter.clearUser(username);
  // Canlı olay kanalı: bağlantı hangi oturuma aitse o oturum kapanınca (çıkış, parola değişikliği, pasifleştirme) düşer.
  const sessionHash = req => {
    const token = sessionToken(req);
    return token ? hashToken(token) : "";
  };
  const sessionAlive = hash => Boolean(hash && store.get("SELECT 1 AS found FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1 AND u.deleted_at IS NULL", hash, now()));
  return { currentUser, login, logout, recover, changePassword, requireUser, requirePermission, purgeExpiredSessions, startSession, limiter, clearLoginLocks, sessionHash, sessionAlive, newId: prefix => `${prefix}-${randomUUID()}` };
}
