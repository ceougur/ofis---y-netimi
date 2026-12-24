// DestekOfis merkezi sunucusu — komut satırı girişi.
// Tek başına: node --disable-warning=ExperimentalWarning server/server.mjs
// Servis yöneticisi (supervisor.mjs) altında: IPC kanalı üzerinden "hazır" bildirir ve kapat komutunu dinler.
import { createApp } from "./app.mjs";
import { PORT_BUSY_EXIT } from "./lib/exit-codes.mjs";

// e-Belge AÇIK; test VE canlı ortam AÇIK (kullanıcı kararı 16.10.2026: "hem testi hem canlıyı aç"). Önceki karar (aynı gün): yalnız test linki,
// "canlıyı da aç" denince edocLive. Canlıda firma kendi serisini seçer; TEF/TEA/TES test serileri canlıda kullanılamaz (invoices.mjs).
// e-SMM AÇIK (2.4.4 iş listesi 24; kullanıcı kararı 21.10.2026: "test ortamından kurup test edeceğiz; kullanıcı canlı için EDM'den üyelik alıp canlıdan
// önce deneme yapıp sonra kullanacak"): Entegratör Ayarları → Firma'da "e-SMM kullanıcısıyım" görünür; işaretlemeyen firmada serbest meslek makbuzu
// eskisi gibi kâğıt (SMM serisi) kalır, e-Fatura / e-Arşiv değişmez (test/esmm-acik-244.test.mjs). e-SMM adresi Servis Adresi'nden türetilir
// (…/EFaturaEDM.svc → …/ESmmEDM.svc); canlıda müşteri EDM'den ayrıca e-SMM siparişi verir.
// Testler bu dosyayı çalıştırmaz; kendi bayraklarını verir (test/helpers.mjs, varsayılan canlı kilitli, e-SMM kapalı). Denetim: test/edoc-uretim.test.mjs;
// gerçek EDM düzeneği (tools/edm-gercek.mjs) bayrakları bu satırdan okur.
// 2.4.7 M3: mobileKapi — şifreli özet kapıcıya (kapi.destekofis.net) yüklenir (lib/mobile-sync.mjs; lisans servisi ortam değişkeniyle değiştirilmişse kapalı).
// 2.4.8 W1: whatsappGraph — WhatsApp Business API istekleri gerçek Meta adresine (graph.facebook.com) gider (config.mjs; lisans servisi ortam değişkeniyle
// değiştirilmişse kapalı — ayrı süreçte açılan testler Meta'ya ulaşmaz).
const app = createApp({ edocEnabled: true, edocLive: true, esmmEnabled: true, mobileKapi: true, whatsappGraph: true });
const address = await app.listen().catch(error => {
  app.log.error(error.code === "EADDRINUSE" ? `Port ${app.config.port} kullanımda. Başka bir DestekOfis sunucusu çalışıyor olabilir.` : "Sunucu başlatılamadı", error);
  process.exit(error.code === "EADDRINUSE" ? PORT_BUSY_EXIT : 1);
});
app.log.info(`${app.config.productName} ${app.config.version} merkezi sunucusu http://${app.config.host}:${address.port}`);

let stopping = false;
const shutdown = async reason => {
  if (stopping) return;
  stopping = true;
  app.log.info(`${reason}: sunucu kapatılıyor…`);
  const force = setTimeout(() => process.exit(0), 5000);
  force.unref();
  await app.close();
  process.exit(0);
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGBREAK", () => shutdown("SIGBREAK"));
// Beklenmedik hatalar (v2.0.2): sahipsiz bir söz reddi günlüğe yazılır, sunucu çalışmayı sürdürür; yakalanmamış
// istisna ise süreç durumunu güvenilmez kılar — günlüğe yazılıp düzgün kapanılır, servis yöneticisi yeniden başlatır.
process.on("unhandledRejection", reason => {
  app.log.error("Sahipsiz söz reddi (istek sürüyor)", reason instanceof Error ? reason : new Error(String(reason)));
});
process.on("uncaughtException", error => {
  app.log.error("Yakalanmamış hata; sunucu yeniden başlatılmak üzere kapanıyor", error);
  if (stopping) return;
  stopping = true;
  const force = setTimeout(() => process.exit(1), 3000);
  force.unref();
  app.close().catch(() => {}).finally(() => process.exit(1));
});

if (process.send) {
  const report = () => process.send?.({ type: "info", ...app.info() });
  process.send({ type: "ready", port: address.port, ...app.info() });
  app.onInfoChange(report);
  // İlk şirketin (001) yedekten geri yüklenmesi (v2.0.20): uygulama düzgün kapanır, servis yöneticisi birkaç saniye içinde
  // yeniden açar; geri yükleme açılışta, veri tabanı açılmadan uygulanır.
  app.onRestartRequest(reason => shutdown(reason || "Yeniden başlatma istendi"));
  process.on("message", message => {
    if (message && message.type === "shutdown") shutdown("Servis yöneticisi kapatma istedi");
  });
  // Servis yöneticisi beklenmedik biçimde kapanırsa sunucu da kapanır (öksüz süreç kalmaz, veritabanı kilitli kalmaz).
  process.on("disconnect", () => shutdown("Servis yöneticisi bağlantısı koptu"));
}
