// Ölçek araçlarının ortak parçası (tools/olcek-210.mjs yük, tools/olcek-veri.mjs parçalı veri üretimi, tools/olcek-olcum.mjs tek kullanıcılı ölçüm):
// ayrı süreçteki sunucu (tools/olcek-sunucu.mjs), istemci, para satırı sayımı, disk / bellek okuma. Tasarım: docs/devir/2.5.5-DEVAM/olcek-tasarim.md.
// Ürün kodu değişmez; lisans servisine ulaşılmaz (ders 30): sunucu süreci her zaman ölü adresle açılır.
import { fork } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, readFileSync, readdirSync, statfsSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PASS = "Olcek-210-Yonetici!";
export const STAFF_PASS = "Olcek-210-Personel!";
export const SCREEN_USERS = ["ekran1", "ekran2", "ekran3"];
export const staffName = index => `olcek${String(index + 1).padStart(2, "0")}`;
export const log = (...items) => console.log(...items);
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export const r0 = value => (value === null || value === undefined ? null : Math.round(value));
export const pct = (list, p) => {
  const sorted = list.filter(Number.isFinite).slice().sort((a, b) => a - b);
  return sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] : null;
};
export const tl = cents => `${(cents / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const amountText = cents => `${Math.trunc(cents / 100)},${String(cents % 100).padStart(2, "0")}`;
export const unwrap = response => (response.data && typeof response.data === "object" && "ok" in response.data ? (response.data.ok ? response.data.data : response.data) : response.data);
export const at = (url, companyId) => (companyId ? `${url}${url.includes("?") ? "&" : "?"}hofCompany=${encodeURIComponent(companyId)}` : url);
export const cents = text => Math.round(Number(String(text).replace(/\./g, "").replace(",", ".")) * 100);

/** Komut satırı: --ad değer; değer yoksa ortam değişkeni, o da yoksa varsayılan. */
export function options(argv) {
  const opt = (name, fallback, env = "") => {
    const index = argv.indexOf(`--${name}`);
    if (index >= 0 && argv[index + 1] !== undefined && !argv[index + 1].startsWith("--")) return argv[index + 1];
    return env && process.env[env] ? process.env[env] : fallback;
  };
  opt.has = name => argv.includes(`--${name}`);
  return opt;
}
/** İş günü + n gün, sabah 06.00 (yerel): sahte saat akar, koşu gece yarısını geçmez (ders 22). */
export function dayStart(day, plus = 0) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d + plus, 6, 0, 0, 0).getTime();
}
export function addDays(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Tarayıcının takvimi sunucunun iş saatiyle aynı olsun (sahte iş gününde formun varsayılan tarihi "ileri tarih" olmasın). Yalnız Date kaydırılır; zamanlayıcılar ve
 * performance.now gerçek kalır (süre ölçümü bozulmaz). context: Playwright bağlamı.
 */
export const tarayiciSaati = (context, now) =>
  context.addInitScript(kayma => {
    const Gercek = Date;
    window.Date = class extends Gercek {
      constructor(...args) {
        if (args.length) super(...args);
        else super(Gercek.now() + kayma);
      }
      static now() {
        return Gercek.now() + kayma;
      }
    };
  }, now - Date.now());

/** Sunucunun ayarları. Gerçek kurulumdan farkları tasarım notu §4'te tek tek yazılıdır. */
export function baseOptions(dataDir, extra = {}) {
  return {
    dataDir,
    backupDir: path.join(path.dirname(dataDir), "backups"),
    logLevel: "silent",
    scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" },
    license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false,
    ...extra,
  };
}

export function companyFiles(dataDir) {
  const registry = JSON.parse(readFileSync(path.join(dataDir, "sirketler.json"), "utf8"));
  return registry.companies.filter(company => !company.deletedAt).map(company => ({ id: company.id, code: String(company.code), file: path.join(company.dir ? path.join(dataDir, company.dir) : dataDir, "destekofis.sqlite") }));
}
/** Para satırı sayısı (moneyLines'ın kaynak tabloları; programın kendi tanımı) — salt okunur bağlantıyla. */
export async function countMoney(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(row => row.name));
    const { MONEY_SOURCES, moneyWhere } = await import(pathToFileURL(path.join(ROOT, "server", "lib", "bank", "money-lines.mjs")).href);
    let money = 0;
    const by = {};
    for (const table of new Set(MONEY_SOURCES.map(source => source.table))) {
      if (!tables.has(table)) continue;
      const n = db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${moneyWhere(table)}`).get().n;
      by[table] = n;
      money += n;
    }
    return { money, by };
  } finally {
    db.close();
  }
}

/** Klasördeki bütün dosyalar (göreli yol). */
export function walk(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join("/")];
  });
}
export async function sha256(file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file, { highWaterMark: 4 << 20 })) hash.update(chunk);
  return hash.digest("hex");
}
export const freeGB = dir => {
  const s = statfsSync(dir);
  return +((s.bavail * s.bsize) / 1e9).toFixed(1);
};
export function machine(dir) {
  const read = file => {
    try {
      return readFileSync(file, "utf8");
    } catch {
      return "";
    }
  };
  const memory = Number(/MemAvailable:\s+(\d+)/.exec(read("/proc/meminfo"))?.[1] || 0);
  return { yuk: read("/proc/loadavg").trim() || "okunmadı", bosBellekGB: memory ? +(memory / 1e6).toFixed(1) : null, bosDiskGB: freeGB(dir) };
}

/**
 * HTTP istemcisi (test/helpers.mjs createClient ile aynı yüz): bağlantılar açık tutulur ve ZAMAN AŞIMI YOKTUR. fetch 300 sn'de yanıt başlığı
 * gelmezse bağlantıyı keser; 1.000.000 satırda dakikalarca süren iş "koptu" sanılırdı. Bağlantı gerçekten koparsa istek hata verir.
 * Tek istisna, tarayıcının da yaptığı: sunucunun boşta diye kapattığı ESKİ bağlantıya denk gelen istek (yanıtın tek baytı gelmeden ECONNRESET) yeni bağlantıyla bir
 * kez yinelenir; yazımlar istek kimliği taşır, çift kayıt olsaydı iz denetimi (D2) yakalar. Sayısı baglanti.yinelenen'de, sonuca yazılır.
 */
export const baglanti = { yinelenen: 0 };
export function createClient(base, { sockets = 64 } = {}) {
  const agent = new http.Agent({ keepAlive: true, maxSockets: sockets });
  const origin = new URL(base);
  let cookie = "";
  const send = (method, url, body, headers = {}, ikinci = false) =>
    new Promise((resolve, reject) => {
      const request = http.request({ agent, host: origin.hostname, port: origin.port, method, path: url, headers: { ...headers, ...(cookie ? { cookie } : {}), ...(body === undefined ? {} : { "content-length": Buffer.byteLength(body) }) } }, response => {
        const chunks = [];
        response.on("data", chunk => chunks.push(chunk));
        response.on("error", reject);
        response.on("end", () => {
          const set = response.headers["set-cookie"]?.[0];
          if (set) cookie = set.split(";")[0].endsWith("=") ? "" : set.split(";")[0];
          resolve({ status: response.statusCode, buffer: Buffer.concat(chunks), type: response.headers["content-type"] || "", headers: new Headers(Object.entries(response.headers).map(([key, value]) => [key, String(value)])) });
        });
      });
      request.on("error", error => {
        if (ikinci || !request.reusedSocket || error.code !== "ECONNRESET" || request.res) return reject(error);
        baglanti.yinelenen += 1;
        send(method, url, body, headers, true).then(resolve, reject);
      });
      request.end(body);
    });
  const json = async (method, url, body, extra = {}) => {
    const payload = body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body);
    const { status, buffer, type, headers } = await send(method, url, payload, { ...(payload === undefined ? {} : { "content-type": "application/json" }), ...extra });
    const text = buffer.toString("utf8");
    return { status, data: type.includes("json") ? JSON.parse(text) : text, headers, bytes: buffer.length };
  };
  return {
    raw: async (method, url, { body, headers = {} } = {}) => {
      const got = await send(method, url, body, headers);
      return { status: got.status, buffer: got.buffer, data: got.type.includes("json") ? JSON.parse(got.buffer.toString("utf8")) : null, headers: got.headers };
    },
    get: (url, headers) => json("GET", url, undefined, headers),
    post: (url, body = {}, headers) => json("POST", url, body, headers),
    put: (url, body = {}, headers) => json("PUT", url, body, headers),
    patch: (url, body = {}, headers) => json("PATCH", url, body, headers),
    del: (url, headers) => json("DELETE", url, undefined, headers),
    login: (username, password) => json("POST", "/api/auth/login", { username, password }),
    get cookie() {
      return cookie;
    },
    close: () => agent.destroy(),
  };
}
/** Aynı oturumla başka şirkete bakan istemci. */
export const scoped = (client, id) => ({ ...client, get: url => client.get(at(url, id)), post: (url, body) => client.post(at(url, id), body), put: (url, body) => client.put(at(url, id), body), patch: (url, body) => client.patch(at(url, id), body), del: url => client.del(at(url, id)) });

/**
 * Sunucuyu AYRI süreçte açar. Dönen nesne: base, ask(cmd), child, exited (kapat denmeden çıktıysa {code, signal}; tasarım D6), cpuSec() (işlemci süresi), peakRssMB() (süreçte görülen
 * en yüksek bellek, iş parçacıkları dahil; /proc yoksa null), close().
 */
export function startServer(dataDir, now, { extra = {}, execArgv = [], env = {} } = {}) {
  const child = fork(path.join(ROOT, "tools", "olcek-sunucu.mjs"), [], { env: { ...process.env, HUKUK_LICENSE_URL: "http://127.0.0.1:9", ...env, OLCEK_SUNUCU: JSON.stringify({ dataDir, now, extra }) }, stdio: ["ignore", "inherit", "inherit", "ipc"], execArgv: ["--disable-warning=ExperimentalWarning", ...execArgv] });
  const waiters = new Map();
  let closing = false;
  const server = { child, exited: null };
  child.on("message", message => waiters.get(message.cmd)?.shift()?.(message));
  child.once("exit", (code, signal) => {
    if (!closing) server.exited = { code, signal };
  });
  server.ask = (cmd, payload = {}) =>
    new Promise((resolve, reject) => {
      if (child.exitCode !== null || child.signalCode) return reject(new Error(`sunucu süreci kapalı (${child.exitCode ?? child.signalCode})`));
      const reply = cmd === "close" ? "closed" : cmd;
      child.once("exit", code => reject(new Error(`sunucu süreci çıktı (${code})`)));
      waiters.set(reply, [...(waiters.get(reply) || []), resolve]);
      if (cmd === "close") closing = true;
      child.send({ cmd, ...payload });
    });
  server.peakRssMB = () => {
    try {
      return Math.round(Number(/VmHWM:\s+(\d+)/.exec(readFileSync(`/proc/${child.pid}/status`, "utf8"))[1]) / 1024);
    } catch {
      return null;
    }
  };
  /** Sunucu sürecinin harcadığı işlemci süresi (sn; /proc yoksa null). */
  server.cpuSec = () => {
    try {
      const fields = readFileSync(`/proc/${child.pid}/stat`, "utf8").split(") ")[1].split(" ");
      return (Number(fields[11]) + Number(fields[12])) / 100;
    } catch {
      return null;
    }
  };
  server.close = async () => {
    const gone = new Promise(resolve => (child.exitCode !== null || child.signalCode ? resolve() : child.once("exit", resolve)));
    await server.ask("close");
    await gone;
  };
  child.setMaxListeners(0);
  return new Promise((resolve, reject) => {
    waiters.set("ready", [message => resolve(Object.assign(server, { port: message.port, base: `http://127.0.0.1:${message.port}` }))]);
    child.once("exit", code => reject(new Error(`sunucu süreci çıktı (${code})`)));
  });
}

/** Denetim listesi: sayılır, sonunda kanıt aracının tanıdığı özet satırı ("n denetim geçti, m başarısız"). */
export function checklist() {
  const items = [];
  return {
    items,
    check(ok, message) {
      items.push({ ok: Boolean(ok), message });
      log(`${ok ? "✓" : "✗"} ${message}`);
      return Boolean(ok);
    },
    finish() {
      const bad = items.filter(item => !item.ok).length;
      log(`${items.length - bad} denetim geçti, ${bad} başarısız`);
      if (bad) process.exitCode = 1;
      return bad;
    },
  };
}

/** Bir hesabın / kasanın programdaki bakiyeleri (kuruş): mizan 100 ve 102, banka hesapları. */
export async function programBalances(api) {
  const ledger = await api.get("/api/workspace/ledger");
  const accounts = await api.get("/api/workspace/bank/accounts?status=all");
  if (ledger.status !== 200 || accounts.status !== 200) throw new Error(`bakiye okunamadı: mizan ${ledger.status}, hesaplar ${accounts.status}`);
  const trial = Object.fromEntries(unwrap(ledger).trial.accounts.map(row => [row.code, Math.round(row.balance * 100)]));
  const banks = unwrap(accounts).accounts || [];
  return { cash: trial["100"] ?? 0, bank: trial["102"] ?? 0, banks, accounts: Object.fromEntries(banks.map(bank => [bank.id, Number(bank.balanceMinor)])) };
}
