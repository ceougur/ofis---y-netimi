// ET-56: hazır güncelleme + bekleyen devir işareti; sahte denetleyici (test/guncelleme-217 biçimi). node e56.mjs <kök>
const { createUpdateOrchestrator } = await import(`${process.argv[2]}/server/lib/update-orchestrator.mjs`);
for (const bekleyen of [true, false]) {
  const iz = []; let isaret = bekleyen; let surum = "9.0.0"; let calisiyor = false;
  const found = { version: "9.1.0", status: "available", manifest: { package: { size: 1 } }, zipPath: "/x.zip" };
  const updater = { config: () => ({ enabled: true, channel: "stable" }), state: () => ({ failed: {}, history: [], prepared: { version: "9.1.0" } }), check: async () => found, loadPrepared: () => ({ ok: true, found }), prepare: async () => {}, discardPrepared() {}, addHistory() {}, download: async () => "/x.zip", stage: () => "/y", activate() {}, confirm() {}, recordFailure() {}, rollback() {} };
  const controller = { appDir: () => "/a", appVersion: () => surum, setPhase() {}, busy: () => false, isRunning: () => calisiyor, stopping: () => false, waitReady: async () => {}, stop: async () => { calisiyor = false; iz.push("dur " + surum); }, start: async () => { calisiyor = true; iz.push(`aç ${surum}${isaret ? " · devir uygulandı" : ""}`); isaret = false; }, startTrial: async () => { calisiyor = true; iz.push(`deneme aç 9.1.0${isaret ? " · DEVİR DÜŞTÜ" : ""}`); isaret = false; surum = "9.1.0"; return true; }, probe: async () => ({ ok: true }), release() {}, setAppDir() {}, schemaVersion: () => 70, backupDatabase: () => ({ name: "y" }) };
  const o = createUpdateOrchestrator({ updater, controller, appsDir: "/tmp/yok-e56", runningVersion: "9.0.0", log: { info() {}, warn() {}, error: (...x) => iz.push(String(x[0])) }, periodicCheckMs: 0, quietTime: () => true, waitingSwap: () => isaret });
  await o.startup(); await new Promise(r => setTimeout(r, 100)); await o.idle(); console.log("bekleyen devir", bekleyen, "→", iz.join(" | ")); o.stop();
}
process.exit(0);
