/* DestekOfis — yönetim paneli: kullanıcılar, yedekler, değişiklik geçmişi ve sistem durumu. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  const $ = selector => document.querySelector(selector);
  let me = null;

  const EVENT_LABELS = {
    "auth.login": "Giriş yaptı",
    "auth.login_failed": "Hatalı giriş denemesi",
    "profile.updated": "Profilini güncelledi",
    "profile.password_changed": "Parolasını değiştirdi",
    "user.created": "Kullanıcı oluşturdu",
    "user.updated": "Kullanıcıyı güncelledi",
    "user.password_reset": "Parola sıfırladı",
    "user.sessions_revoked": "Oturumları kapattı",
    "user.renamed": "Kullanıcının adını düzeltti",
    "user.deleted": "Kullanıcıyı sildi",
    "user.restored": "Silinen kullanıcıyı geri aldı",
    // 2.4.7 M2: mobil cihaz eşleme.
    "mobile.access.granted": "Uzaktan bağlanma izni verdi",
    "mobile.access.revoked": "Uzaktan bağlanma iznini kaldırdı",
    "mobile.code.created": "Mobil eşleme karekodu oluşturdu",
    "mobile.device.paired": "Mobil cihaz eşledi",
    "mobile.device.revoked": "Mobil cihazı sildi",
    "mobile.login": "Mobil cihazdan giriş yaptı",
    "mobile.login_failed": "Mobil cihazdan hatalı giriş denemesi",
    // 2.4.8 W1: WhatsApp Business API bağlantısı (belirteç işlem geçmişine yazılmaz).
    "whatsapp.connection.saved": "WhatsApp bağlantısını kaydetti",
    "whatsapp.connection.removed": "WhatsApp bağlantısını kaldırdı",
    "whatsapp.connection.tested": "WhatsApp bağlantısını sınadı",
    "whatsapp.selftest.sent": "WhatsApp deneme iletisi gönderdi",
    "whatsapp.selftest.failed": "WhatsApp deneme iletisi gönderilemedi",
    "whatsapp.prepared": "WhatsApp gönderim listesi hazırladı",
    "role.created": "Rol oluşturdu",
    "role.updated": "Rolü düzenledi",
    "role.deleted": "Rolü sildi",
    "source.row.created": "Yeni kayıt ekledi",
    "source.row.deleted": "Kayıt sildi",
    "source.row.restored": "Silinen kaydı geri aldı",
    "source.tab.renamed": "Sekmeyi yeniden adlandırdı",
    "source.tab.hidden": "Sekmeyi sildi",
    "source.tab.restored": "Sekmeyi geri yükledi",
    "source.column.added": "Tabloya sütun ekledi",
    "source.column.hidden": "Tablodan sütun sildi",
    "source.column.restored": "Sütunu geri yükledi",
    "source.cell.updated": "Hücre düzeltti",
    "source.excel.uploaded": "Excel tablosu yükledi",
    "dataset.imported": "Veri içeri aldı",
    "dataset.removed": "Veriyi kaldırdı",
    // 2.4.4 31e: yükleme/eşitlemede kayda bağlı veriler (tahsilat, not, düzeltme, "Ödendi Say", cari bağı…).
    "dataset.bonds.moved": "Kayıt bağlarını yeni satırlara taşıdı",
    "dataset.bonds.unmatched": "Eşleşmeyen kayıt bağlarını onayladı",
    "dataset.unlinked": "Sheet bağlantısını kaldırdı",
    "dataset.missing.remove": "Sheet'te olmayan kayıtları kaldırdı",
    "dataset.missing.keep": "Sheet'te olmayan kayıtları tuttu",
    "dataset.exported": "Tabloyu Excel'e aktardı",
    "dataset.session.created": "Yeni sayfa açtı",
    "dataset.session.renamed": "Sayfanın adını değiştirdi",
    "dataset.session.deleted": "Sayfayı sildi",
    "company.selected": "Şirket seçti",
    "company.created": "Yeni şirket açtı",
    "company.updated": "Şirketin adını/kodunu değiştirdi",
    "company.deleted": "Şirketi sildi",
    "company.access": "Şirket yetkisini değiştirdi",
    "company.reset": "Şirket verisini sıfırladı",
    // 2.4.4 Personel Özlük (KVKK): yalnız değişen alanların adları gösterilir; değer işlem geçmişine yazılmaz.
    "staff.created": "Personel kartı ekledi",
    "staff.updated": "Personel kartını düzeltti",
    "staff.deleted": "Personel kartını sildi",
    "case.document.created": "Belge ekledi",
    "case.document.deleted": "Belgeyi sildi",
    "case.document.restored": "Belgeyi geri yükledi",
    "case.document.exported": "Belgeleri dışa aktardı (.zip)",
    "case.payment.restored": "Tahsilatı geri yükledi",
    "cash.entry.restored": "Kasa hareketini geri yükledi",
    "free.sheet.deleted": "Serbest sayfayı sildi",
    "free.sheet.restored": "Serbest sayfayı geri yükledi",
    "free.row.deleted": "Serbest sayfada satır sildi",
    "free.row.restored": "Serbest sayfada satırı geri yükledi",
    "free.column.deleted": "Serbest sayfada kolon sildi",
    "free.column.restored": "Serbest sayfada kolonu geri yükledi",
    "profile.sector": "Sektörü değiştirdi",
    "profile.sector.custom.created": "Kendi sektörünü oluşturdu",
    "profile.sector.custom.updated": "Kendi sektörünü düzenledi",
    "profile.sector.custom.deleted": "Kendi sektörünü sildi",
    "profile.label": "Başlığı değiştirdi",
    "profile.labels.reset": "Başlıkları varsayılana döndürdü",
    "case.note.created": "Not ekledi",
    "case.phone.created": "Telefon ekledi",
    "case.payment.created": "Tahsilat işledi",
    "case.payment.updated": "Tahsilatı düzeltti",
    "case.payment.deleted": "Tahsilatı sildi",
    "cash.entry.created": "Kasaya hareket ekledi",
    "cash.opening.entered": "Kasa açılış bakiyesini girdi",
    "cash.opening.corrected": "Kasa açılış bakiyesini düzeltti",
    "cash.exported": "Kasa dökümünü PDF indirdi",
    "dues.settled": "Tahsilat kalemini ödendi saydı",
    "dues.cancelled": "Ödeme sözünü iptal etti",
    "dues.reopened": "Tahsilat kalemini yeniden açtı",
    "cash.entry.updated": "Kasa hareketini düzeltti",
    "cash.entry.deleted": "Kasa hareketini sildi",
    // Banka (v2.1.0): hesaplar, açılış, Kurulum Sihirbazı, Hesabı Atanmamış Eski Hareketler, Banka Ayarları.
    "bank.account.created": "Banka hesabı açtı",
    "bank.account.updated": "Banka hesabını düzeltti",
    "bank.account.passive": "Banka hesabını pasife aldı",
    "bank.account.active": "Banka hesabını etkinleştirdi",
    "bank.account.deleted": "Banka hesabını sildi",
    "bank.account.opening.entered": "Banka açılış bakiyesini girdi",
    "bank.account.opening.corrected": "Banka açılış bakiyesini düzeltti",
    // 2.5.0 Ç5-A: Açılış Olabilir Kayıtlar kararları (routes/opening-review.mjs).
    "account.opening.confirmed": "Açılış Olabilir kaydını açılış saydı",
    "account.opening.rejected": "Açılış Olabilir kaydını açılış saymadı",
    "account.opening.reopened": "Açılış Olabilir kaydının kararını geri aldı",
    "bank.legacy.assigned": "Eski banka hareketini hesaba atadı",
    "bank.legacy.reclassed": "Hesabı atanmamış POS / kart bakiyesini aktardı",
    "bank.setup": "Banka Kurulum Sihirbazı'nı çalıştırdı",
    "bank.setup.undone": "Banka kurulumunu geri aldı",
    "bank.settings.updated": "Banka ayarlarını değiştirdi",
    "bank.settings.reset": "Banka ayarlarını varsayılana döndürdü",
    // Aşama 4 (Banka Hareketleri): Banka Fişi, Ters Kaydet, Düzelt, açıklama ve Planlı İşlemler.
    "bank.voucher.created": "Banka fişi kaydetti",
    "bank.transfer.created": "Bankalar arası transfer yaptı",
    "bank.voucher.reversed": "Banka fişini ters kaydetti",
    "bank.voucher.corrected": "Banka fişini düzeltti",
    "bank.event.info": "Banka işleminin açıklamasını düzeltti",
    "bank.plan.created": "Planlı banka işlemi ekledi",
    "bank.plan.executed": "Planlı banka işlemini gerçekleştirdi",
    "bank.plan.skipped": "Planlı banka işleminin bu dönemini atladı",
    "bank.plan.cancelled": "Planlı banka işlemini sildi",
    "case.lien.created": "Haciz kaydetti",
    "case.status_note.updated": "Kayıt notunu güncelledi",
    "case.status_note.imported": "Yerel notları aktardı",
    "task.created": "Görev atadı",
    "task.completed": "Görevi tamamladı",
    "message.created": "Mesaj gönderdi",
    "settings.client.updated": "Ofis ayarını değiştirdi",
    "settings.office.updated": "Ofis adını değiştirdi",
    // 2.5.0 Ç4 dar kontrol DÜŞÜK: Fatura Ayarları'nın yazdığı üç tür (server/routes/invoices.mjs) ham anahtar görünüyordu; üçü "Ayarlar" süzgecinde de (admin.mjs AUDIT_GROUPS).
    "invoice.settings.updated": "Fatura Ayarları'nı değiştirdi",
    "office.report_header.updated": "Tabela Adı / Rapor ve Ekstre Başlığı'nı değiştirdi",
    "accounting.book_type.updated": "Defter Türü'nü değiştirdi",
    "system.backup_created": "Yedek aldı",
    "system.backup_downloaded": "Yedek indirdi",
    "system.backup_restored": "Yedekten geri yükledi",
    "system.backup_restore_staged": "Yedekten geri yüklemeyi başlattı",
    "system.backup_restore_cancelled": "Bekleyen geri yüklemeden vazgeçti",
    "system.backup_restore_failed": "Yedekten geri yükleme yapılamadı",
    // Drive'a yedek 2.1.0'da kaldırıldı; eski sürümlerde yazılmış kayıtlar işlem geçmişinde okunur kalır.
    "system.cloud_backup_set": "Drive yedeğini bağladı (eski sürüm)",
    "system.cloud_backup_cleared": "Drive yedeğini kaldırdı (eski sürüm)",
    "system.update_checked": "Güncellemeleri denetledi",
    "system.update_requested": "Güncellemeyi başlattı",
    "system.update_settings": "Güncelleme ayarını değiştirdi",
    "system.network_settings": "Vekil sunucu ayarını değiştirdi",
    "license.trial_started": "Ücretsiz deneme başladı",
    "license.activated": "Lisansı etkinleştirdi",
    "license.code_applied": "Etkinleştirme kodu uyguladı",
    "license.assigned": "Lisans servisten tanımlandı",
    "license.contact_sent": "Firma bilgilerini gönderdi",
    "license.checked": "Lisansı doğruladı",
    "license.state_changed": "Lisans durumu değişti",
    "license.transition_started": "Lisans geçiş dönemi başladı",
    "license.tamper": "Lisans kaydında değişiklik fark edildi",
  };

  const formatSize = bytes => {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / 1024 ** index).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} ${units[index]}`;
  };
  const strongPassword = () => {
    const alphabet = "ABCDEFGHJKLMNPRSTUVYZabcdefghijkmnoprstuvyz23456789";
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    let value = [...bytes].map(byte => alphabet[byte % alphabet.length]).join("");
    if (!/\d/.test(value)) value = `${value.slice(0, -1)}7`;
    return `${value.slice(0, 4)}-${value.slice(4, 8)}-${value.slice(8)}`;
  };
  // 2.4.3 (uzman UX22): parola alanı önceden doldurulmaz — dolu alana tıklayıp yazan yönetici üretilmiş parolanın SONUNA ekliyordu (kaydedilen
  // parola "JNrA-DpdB-Y3atAyse-2026-Parola" oldu, kullanıcı giremedi). Alan boş gelir; "Parola Üret" güçlü bir parola yazar ve tamamını seçer
  // (üstüne yazılırsa yerine geçer).
  const wirePasswordMaker = dialog => {
    const input = dialog.querySelector('input[name="password"]');
    if (!input) return;
    const button = HOF.el("button", { type: "button", class: "hof-button hof-button-small hof-button-ghost", "data-make-password": "" }, "Parola Üret");
    input.after(button);
    button.addEventListener("click", () => {
      input.value = strongPassword();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
      input.select();
    });
  };

  // ---------- Kullanıcılar (v2.0.10: ✎ ad/kullanıcı adı, yetki paneli, özel roller, silme/geri alma) ----------
  let users = [];
  let roles = { builtIn: [], custom: [], groups: [], adminOnly: [] };
  let openPanelFor = "";
  const ROLE_NOTES = {
    admin: "Her şey: veri yükleme, sektör ve başlıklar, kullanıcılar ve roller, yedek, sistem ve lisans. ANLIK DURUM kartı yalnız bu rolde.",
    avukat: "Tüm kayıt işlemleri ve silme, görev atama ve herkesin görevleri, Kasa, Cari, Taksit, Stok, Çek/Senet yönetimi, tablo ve personel raporları. Veri yükleyemez.",
    personel: "Yeni kayıt, düzeltme, not, telefon, tahsilat; kendi görevleri. Silme, görev atama, Kasa ve raporlar yok.",
    // 2.4.3 (uzman UX11; kullanıcı kararı H9, 18.10.2026): Finans Raporları muhasebede varsayılan açık (permissions.mjs overview.view).
    muhasebe: "Personelin yaptıkları + Kasa, Cari, Taksit, Stok, Çek/Senet, Banka ve Fatura yönetimi; Finans Raporları (mizan, cari ekstre, Rapor Merkezi, Vade Takip). Görev atama ve personel raporu yok.",
  };
  const PENCIL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const LOCK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const allRoles = () => [...roles.builtIn, ...roles.custom];
  const roleOf = key => allRoles().find(role => role.key === key) || null;
  const roleLabel = key => roleOf(key)?.label || HOF.roleLabels[key] || key;
  const rolePermissions = key => new Set(roleOf(key)?.permissions || []);
  const lockedSet = () => new Set(roles.adminOnly || []);
  const permissionCount = () => roles.groups.reduce((sum, group) => sum + group.items.length, 0);
  const roleOptions = selected =>
    `${roles.builtIn.map(role => `<option value="${esc(role.key)}" ${role.key === selected ? "selected" : ""}>${esc(role.label)}</option>`).join("")}${
      roles.custom.length ? `<optgroup label="Ofisin rolleri">${roles.custom.map(role => `<option value="${esc(role.key)}" ${role.key === selected ? "selected" : ""}>${esc(role.label)}</option>`).join("")}</optgroup>` : ""
    }`;

  // Yetki havuzu: gruplu onay kutuları. base verilirse (kişiye özel ayar) rolden farklı olanlar "eklendi / kaldırıldı" diye
  // işaretlenir. Yönetime özgü yetkiler kilitli (yalnız yönetici rolünde). full: yönetici — tümü işaretli ve kapalı.
  function permGrid({ checked, base = null, full = false, readOnly = false }) {
    const locked = lockedSet();
    return `<div class="adm-perm-grid">${roles.groups
      .map(group => {
        const items = group.items
          .map(item => {
            const isLocked = locked.has(item.key);
            const on = full || (!isLocked && checked.has(item.key));
            const state = full || isLocked || !base ? "" : on && !base.has(item.key) ? "is-added" : !on && base.has(item.key) ? "is-removed" : "";
            return `<label class="adm-perm ${state} ${isLocked ? "is-locked" : ""}" title="${esc(item.help)}"><input type="checkbox" data-perm="${esc(item.key)}" ${on ? "checked" : ""} ${full || readOnly || isLocked ? "disabled" : ""}><span class="adm-perm-text"><b>${esc(item.label)}</b><small>${esc(item.help)}</small></span>${isLocked ? `<em class="adm-perm-tag is-lock is-icon" title="Yalnız yönetici" aria-label="Yalnız yönetici">${LOCK}</em>` : '<em class="adm-perm-tag" aria-hidden="true"></em>'}</label>`;
          })
          .join("");
        const allLocked = group.items.every(item => locked.has(item.key));
        return `<fieldset class="adm-perm-group"><legend><span>${esc(group.label)}</span>${full || readOnly || allLocked ? "" : `<button type="button" class="adm-perm-all" data-perm-all title="Bu gruptaki tüm yetkileri seç ya da kaldır">Tümü</button>`}</legend>${items}</fieldset>`;
      })
      .join("")}</div>`;
  }
  const checkedIn = root => new Set([...root.querySelectorAll("[data-perm]:checked:not(:disabled)")].map(input => input.dataset.perm));
  // Onay kutusu değişince "eklendi / kaldırıldı" etiketi ve özet satırı yenilenir.
  function refreshTags(root, base) {
    if (!base) return;
    let added = 0;
    let removed = 0;
    for (const input of root.querySelectorAll("[data-perm]:not(:disabled)")) {
      const label = input.closest(".adm-perm");
      const isAdded = input.checked && !base.has(input.dataset.perm);
      const isRemoved = !input.checked && base.has(input.dataset.perm);
      label.classList.toggle("is-added", isAdded);
      label.classList.toggle("is-removed", isRemoved);
      label.querySelector(".adm-perm-tag").textContent = isAdded ? "eklendi" : isRemoved ? "kaldırıldı" : "";
      added += isAdded ? 1 : 0;
      removed += isRemoved ? 1 : 0;
    }
    const summary = root.querySelector("[data-summary]");
    if (summary) summary.textContent = added || removed ? `Rolden farklı: ${added ? `${added} eklendi` : ""}${added && removed ? " · " : ""}${removed ? `${removed} kaldırıldı` : ""}` : "Rolün varsayılan yetkileri";
  }
  function wireGrid(root, base = null) {
    root.addEventListener("click", event => {
      const all = event.target.closest("[data-perm-all]");
      if (!all) return;
      const inputs = [...all.closest(".adm-perm-group").querySelectorAll("[data-perm]:not(:disabled)")];
      const next = !inputs.every(input => input.checked);
      inputs.forEach(input => {
        input.checked = next;
      });
      refreshTags(root, base);
    });
    root.addEventListener("change", event => {
      if (event.target.matches("[data-perm]")) refreshTags(root, base);
    });
    refreshTags(root, base);
  }
  // 2.5.5 E19, F1: ekranda kutusu olmayan yetkiyi (bu sürümde olmayan özellikler) kaydetmek değiştirmez: kişinin kayıtlı farkı (saved) eklenmişse
  // eklenmiş, çıkarılmışsa çıkarılmış kalır; kayıtlı fark yoksa rolünki geçerlidir.
  const shownKeys = () => new Set(roles.groups.flatMap(group => group.items.map(item => item.key)));
  const grantsFrom = (checked, base, saved = null) => {
    const shown = shownKeys();
    const hidden = list => (list || []).filter(key => !shown.has(key));
    return {
      add: [...[...checked].filter(key => !base.has(key)), ...hidden(saved?.add)],
      remove: [...[...base].filter(key => shown.has(key) && !checked.has(key) && !lockedSet().has(key)), ...hidden(saved?.remove)],
    };
  };
  // Ekranda söylenen fark yalnız kutusu olan yetkileri sayar (listedeki hap, paneldeki özet ve kaydetme bildirimi aynı sayı).
  const shownDiff = grants => {
    const shown = shownKeys();
    const count = list => (list || []).filter(key => shown.has(key)).length;
    return { added: count(grants?.add), removed: count(grants?.remove) };
  };

  function userRow(user) {
    const self = user.id === me.id;
    const admin = user.roleKey === "admin";
    const total = permissionCount();
    const { added, removed } = shownDiff(user.grants);
    const pill = admin
      ? '<span class="adm-perm-pill is-full" title="Yönetici tüm yetkilere sahiptir">Tam Yetki</span>'
      : `<button type="button" class="adm-perm-pill ${openPanelFor === user.id ? "is-open" : ""}" data-perms aria-expanded="${openPanelFor === user.id}" title="Yetkileri gör ve kişiye özel ekle/çıkar">Yetkiler <b>${user.permissions.length}</b><span>/ ${total}</span>${added || removed ? `<i class="adm-perm-diff">${added ? `+${added}` : ""}${added && removed ? " " : ""}${removed ? `−${removed}` : ""}</i>` : ""}<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`;
    return `<tr data-id="${esc(user.id)}" class="${user.active ? "" : "is-passive"}">
      <td><span class="adm-inline" data-inline="name"><b>${esc(user.name)}</b><button type="button" class="adm-pencil" data-edit="name" title="Adı düzelt" aria-label="${esc(user.name)} adını düzelt">${PENCIL}</button></span>${self ? ' <span class="hof-chip">siz</span>' : ""}${user.mustChangePassword ? ' <span class="hof-chip hof-chip-high">parola bekliyor</span>' : ""}</td>
      <td><span class="adm-inline" data-inline="username"><code>${esc(user.username)}</code><button type="button" class="adm-pencil" data-edit="username" title="Kullanıcı adını (giriş adı) düzelt" aria-label="${esc(user.name)} kullanıcı adını düzelt">${PENCIL}</button></span></td>
      <td><select class="adm-role" aria-label="${esc(user.name)} rolü" ${self ? "disabled" : ""}>${roleOptions(user.roleKey)}</select></td>
      <td><button type="button" class="adm-status ${user.active ? "is-active" : ""}" data-toggle ${self ? 'disabled title="Kendi hesabınızı pasife alamazsınız"' : 'title="Aktif / pasif"'}>${user.active ? "Aktif" : "Pasif"}</button></td>
      <td>${pill}</td>
      <td>${user.lastLoginAt ? `${esc(HOF.formatDateTime(user.lastLoginAt))}` : '<span class="adm-muted">Hiç giriş yapmadı</span>'}</td>
      <td class="adm-right adm-row-actions"><button type="button" class="hof-button hof-button-ghost hof-button-small" data-reset>Parola Sıfırla</button><button type="button" class="hof-button hof-button-ghost hof-button-small" data-sessions ${self ? 'disabled title="Kendi oturumunuzu Çıkış ile kapatın"' : 'title="Bu kullanıcının bütün girişlerini kapatır"'}>Oturumları Kapat</button><button type="button" class="hof-button hof-button-small adm-delete" data-delete ${self ? 'disabled title="Kendi hesabınızı silemezsiniz"' : 'title="Kullanıcıyı sil (geçmişi korunur)"'}>Sil</button></td>
    </tr>${openPanelFor === user.id && !admin ? permRow(user) : ""}`;
  }
  function permRow(user) {
    const base = rolePermissions(user.roleKey);
    return `<tr class="adm-perm-row" data-perm-for="${esc(user.id)}"><td colspan="7"><div class="adm-perm-panel" role="group" aria-label="${esc(user.name)} yetkileri">
      <div class="adm-perm-head"><div><b>${esc(user.name)} · Yetkiler</b><small>Rol: <b>${esc(roleLabel(user.roleKey))}</b> — rolün verdiği ${base.size} yetki işaretli gelir. İşaret ekleyip kaldırarak bu kişiye özel ayarlayın; rolü değiştirmek diğer kişileri etkilemez.</small></div><div class="adm-perm-legend"><span class="is-added">eklendi</span><span class="is-removed">kaldırıldı</span><span class="is-lock">${LOCK}yalnız yönetici</span></div></div>
      ${permGrid({ checked: new Set(user.permissions), base })}
      <div class="adm-perm-foot"><span class="adm-perm-summary" data-summary></span><button type="button" class="hof-button hof-button-ghost hof-button-small" data-perm-reset>Rol Varsayılanına Dön</button><button type="button" class="hof-button hof-button-ghost hof-button-small" data-perm-cancel>Vazgeç</button><button type="button" class="hof-button hof-button-small" data-perm-save>Yetkileri Kaydet</button></div>
    </div></td></tr>`;
  }
  function renderUsers() {
    const body = $("#adm-users");
    body.innerHTML = users.length ? users.map(userRow).join("") : '<tr><td colspan="7">Kullanıcı yok.</td></tr>';
    const panel = body.querySelector(".adm-perm-panel");
    if (panel) wireGrid(panel, rolePermissions(users.find(user => user.id === openPanelFor)?.roleKey));
  }
  function renderRoles() {
    const card = role => {
      const note = role.builtIn ? ROLE_NOTES[role.key] || "" : role.description || "";
      const count = role.key === "admin" ? "Tüm yetkiler" : `${role.permissions.length} yetki`;
      return `<article class="adm-role-card ${role.builtIn ? "is-builtin" : "is-custom"}" data-role="${esc(role.key)}">
        <header><b>${esc(role.label)}</b><span class="hof-chip ${role.builtIn ? "" : "hof-chip-accent"}">${role.builtIn ? "Yerleşik" : "Ofisin rolü"}</span></header>
        <p class="adm-role-meta">${count} · ${role.users} kullanıcı</p>
        ${note ? `<p class="adm-role-note">${esc(note)}</p>` : ""}
        <div class="adm-role-actions">${role.builtIn ? `<button type="button" class="hof-button hof-button-ghost hof-button-small" data-role-view>Yetkileri Gör</button>${role.key === "admin" ? "" : '<button type="button" class="hof-button hof-button-ghost hof-button-small" data-role-copy>Bundan Yeni Rol</button>'}` : `<button type="button" class="hof-button hof-button-ghost hof-button-small" data-role-edit>Düzenle</button><button type="button" class="hof-button hof-button-small adm-delete" data-role-delete ${role.users ? `title="${role.users} kullanıcıda kullanılıyor"` : ""}>Sil</button>`}</div>
      </article>`;
    };
    $("#adm-role-list").innerHTML = allRoles().map(card).join("");
  }
  async function loadDeleted() {
    try {
      const list = await HOF.api("/api/admin/users/deleted");
      $("#adm-deleted").hidden = !list.length;
      $("#adm-deleted-count").textContent = String(list.length);
      $("#adm-deleted-body").innerHTML = list
        .map(item => `<tr data-deleted="${esc(item.id)}"><td><b>${esc(item.name)}</b></td><td><code>${esc(item.username)}</code></td><td>${esc(item.roleLabel || HOF.roleLabels[item.roleKey] || item.roleKey)}</td><td>${esc(HOF.formatDateTime(item.deletedAt))}${item.deletedByName ? ` · ${esc(item.deletedByName)}` : ""}</td><td class="adm-right"><button type="button" class="hof-button hof-button-ghost hof-button-small" data-restore>Geri Al</button></td></tr>`)
        .join("");
    } catch {
      $("#adm-deleted").hidden = true;
    }
  }
  // Yönetici parolası kurtarma anahtarı (v2.0.10): yoksa uyarı görünümünde; yenilenince eskisi geçersiz olur.
  let recoveryStatus = null;
  async function loadRecovery() {
    const card = $("#adm-recovery");
    try {
      recoveryStatus = await HOF.api("/api/admin/recovery");
    } catch {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    card.classList.toggle("is-missing", !recoveryStatus.exists);
    $("#adm-recovery-status").innerHTML = recoveryStatus.exists
      ? `<b>Kurtarma anahtarı hazır</b> (oluşturulma: ${esc(HOF.formatDateTime(recoveryStatus.createdAt))}${recoveryStatus.createdByName ? ` · ${esc(recoveryStatus.createdByName)}` : ""}). Yönetici parolası unutulursa giriş ekranında <b>Parolamı Unuttum</b> ile bu anahtarla yeni parola belirlenir. Anahtar kaybolduysa yenileyin (eskisi geçersiz olur). Anahtar da yoksa: sunucu bilgisayarında giriş ekranı → <b>Parolamı Unuttum</b> → <b>Sunucu Kodu Oluştur</b>.`
      : "<b>Kurtarma anahtarı oluşturulmadı.</b> Yönetici parolanızı unutursanız programa bu anahtarla girersiniz; üyelik ve internet gerekmez. Oluşturun, yazdırın ve kasada saklayın.";
    $("#adm-recovery-create").textContent = recoveryStatus.exists ? "Kurtarma Anahtarını Yenile" : "Kurtarma Anahtarı Oluştur";
  }
  $("#adm-recovery-create").addEventListener("click", async () => {
    if (recoveryStatus?.exists && !(await HOF.confirm({ title: "Kurtarma anahtarı yenilensin mi?", message: "Yeni anahtar oluşturulunca eski anahtar (yazdırdığınız kâğıt) geçersiz olur. Yenisini yazdırıp saklayın.", confirmLabel: "Yenile" }))) return;
    try {
      const result = await HOF.api("/api/admin/recovery", { method: "POST", body: {} });
      await HOF.showRecoveryKey(result.key, { office: me.office?.name || "" });
      HOF.toast("Kurtarma anahtarı kaydedildi.", { type: "success" });
    } catch (error) {
      HOF.toastError(error);
    }
    loadRecovery();
  });

  async function loadUsers() {
    const body = $("#adm-users");
    loadRecovery();
    try {
      [users, roles] = await Promise.all([HOF.api("/api/admin/users"), HOF.api("/api/admin/roles")]);
      for (const role of roles.builtIn) HOF.roleLabels[role.key] = role.label;
      if (openPanelFor && !users.some(user => user.id === openPanelFor)) openPanelFor = "";
      renderUsers();
      renderRoles();
      loadDeleted();
    } catch (error) {
      body.innerHTML = `<tr><td colspan="7">${esc(error.message)}</td></tr>`;
    }
  }

  // Yeni kullanıcı: rol seçilir; "Yetkileri özelleştir" açılırsa rolün yetkileri işaretli gelir, kişiye özel ayarlanır.
  function newUser() {
    let base = rolePermissions("personel");
    const gridHtml = key => (key === "admin" ? `<p class="adm-muted">Yönetici tüm yetkilere sahiptir; ayrıca ayarlanmaz.</p>${permGrid({ checked: new Set(), full: true })}` : permGrid({ checked: rolePermissions(key), base: rolePermissions(key) }));
    HOF.formModal({
      title: "Yeni Kullanıcı",
      eyebrow: "KULLANICI YÖNETİMİ",
      size: "wide",
      fields: [
        { name: "name", label: "Ad Soyad", required: true, autofocus: true, maxlength: 120 },
        { name: "username", label: "Kullanıcı Adı", required: true, maxlength: 60, help: "Harf, rakam, nokta, tire; en az 3 karakter. Girişte büyük/küçük harf fark etmez." },
        { name: "role", label: "Rol", type: "select", value: "personel", options: allRoles().map(role => ({ value: role.key, label: role.builtIn ? role.label : `${role.label} (ofisin rolü)` })) },
        { name: "password", label: "İlk Parola", required: true, value: "", help: "Kullanıcıya ileteceğiniz parolayı yazın ya da Parola Üret'e basın." },
        { name: "mustChangePassword", label: "Kullanıcı ilk girişte parolasını değiştirsin (önerilir)", type: "checkbox", value: true },
      ],
      extraHtml: `<details class="adm-perm-details"><summary>Yetkileri Özelleştir <small>isteğe bağlı · seçilen rolün yetkileri işaretli gelir; ekleyip kaldırabilirsiniz</small></summary><div class="adm-perm-panel is-embedded"><div class="adm-perm-foot is-top"><span class="adm-perm-summary" data-summary></span></div><div data-grid>${gridHtml("personel")}</div></div></details>`,
      submitLabel: "Kullanıcıyı Oluştur",
      onOpen: dialog => {
        wirePasswordMaker(dialog);
        const panel = dialog.querySelector(".adm-perm-panel");
        wireGrid(panel, base);
        dialog.querySelector('select[name="role"]').addEventListener("change", event => {
          base = rolePermissions(event.target.value);
          panel.querySelector("[data-grid]").innerHTML = gridHtml(event.target.value);
          refreshTags(panel, event.target.value === "admin" ? null : base);
          if (event.target.value === "admin") panel.querySelector("[data-summary]").textContent = "";
        });
      },
      onSubmit: async (data, modal) => {
        const body = { ...data };
        if (data.role !== "admin") body.grants = grantsFrom(checkedIn(modal.dialog.querySelector("[data-grid]")), base);
        await HOF.api("/api/admin/users", { method: "POST", body });
        HOF.toast(`${data.name} oluşturuldu. İlk parola: ${data.password}`, { type: "success", timeout: 12000 });
        loadUsers();
      },
    });
  }

  // Rol düzenleyici: ad, açıklama ve havuzdan yetkiler. Yerleşik roller yalnız görüntülenir ya da kopyalanır.
  function roleEditor(role = null, { copyFrom = "" } = {}) {
    const start = role ? new Set(role.permissions) : copyFrom ? rolePermissions(copyFrom) : new Set();
    HOF.formModal({
      title: role ? `Rolü düzenle · ${role.label}` : "Yeni Rol",
      eyebrow: "ROLLER",
      size: "wide",
      intro: role ? `Bu rol ${role.users} kullanıcıda. Kaydedince hepsinin yetkileri hemen değişir (kişiye özel eklenen/kaldırılanlar korunur).` : "Rolün adını yazın ve bu roldeki kişilerin yapabileceklerini işaretleyin. Kullanıcı, sistem ve lisans yönetimi ile ANLIK DURUM kartı yalnız yönetici rolündedir.",
      fields: [
        { name: "name", label: "Rol Adı", required: true, autofocus: !role, maxlength: 60, value: role?.label || "", placeholder: "Örn. Veznedar, Sekreter, Stajyer" },
        { name: "description", label: "Kısa Açıklama", maxlength: 200, value: role?.description || "", placeholder: "İsteğe bağlı" },
      ],
      extraHtml: `${role ? "" : `<label class="hof-field adm-role-start"><span>Başlangıç</span><select data-role-start><option value="">Boş (hiç yetki yok)</option>${roles.builtIn.filter(item => item.key !== "admin").map(item => `<option value="${esc(item.key)}" ${item.key === copyFrom ? "selected" : ""}>${esc(item.label)} yetkileriyle başla</option>`).join("")}${roles.custom.map(item => `<option value="${esc(item.key)}">${esc(item.label)} yetkileriyle başla</option>`).join("")}</select></label>`}<div class="adm-perm-panel is-embedded"><div class="adm-perm-foot is-top"><span class="adm-perm-summary" data-count></span></div><div data-grid>${permGrid({ checked: start })}</div></div>`,
      submitLabel: role ? "Rolü Kaydet" : "Rolü Oluştur",
      onOpen: dialog => {
        const panel = dialog.querySelector(".adm-perm-panel");
        const count = () => {
          panel.querySelector("[data-count]").textContent = `${checkedIn(panel).size} yetki seçili`;
        };
        wireGrid(panel);
        panel.addEventListener("change", count);
        panel.addEventListener("click", () => setTimeout(count));
        count();
        dialog.querySelector("[data-role-start]")?.addEventListener("change", event => {
          panel.querySelector("[data-grid]").innerHTML = permGrid({ checked: rolePermissions(event.target.value) });
          count();
        });
      },
      onSubmit: async (data, modal) => {
        const permissions = [...checkedIn(modal.dialog.querySelector("[data-grid]"))];
        const body = { name: data.name, description: data.description, permissions };
        if (role) await HOF.api(`/api/admin/roles/${encodeURIComponent(role.key)}`, { method: "PATCH", body });
        else await HOF.api("/api/admin/roles", { method: "POST", body });
        // v2.0.13 (simülasyon bulgusu): rol listesi yenilenmeden bildirim verilirse hemen açılan "+ Yeni Kullanıcı"
        // penceresinde yeni rol görünmüyordu. Önce liste yenilenir, sonra "seçebilirsiniz" denir.
        await loadUsers();
        HOF.toast(role ? `“${data.name}” rolü kaydedildi.` : `“${data.name}” rolü oluşturuldu. Kullanıcının rol listesinden seçebilirsiniz.`, { type: "success" });
      },
    });
  }
  function viewRole(role) {
    HOF.modal({
      title: `${role.label} · Yetkiler`,
      eyebrow: "YERLEŞİK ROL",
      size: "wide",
      body: `<p class="hof-modal-text">${esc(ROLE_NOTES[role.key] || "")} Yerleşik roller değiştirilemez; kişiye özel yetki için kullanıcının “Yetkiler” düğmesini, farklı bir rol için “Bundan yeni rol”ü kullanın.</p><div class="adm-perm-panel is-embedded">${permGrid({ checked: new Set(role.permissions), full: role.key === "admin", readOnly: true })}</div>`,
    });
  }

  // Satır içi ✎ düzeltme (sitedeki operatör merkezi gibi): Enter kaydeder, Esc vazgeçer.
  function startInline(row, field) {
    const user = users.find(item => item.id === row.dataset.id);
    const holder = row.querySelector(`[data-inline="${field}"]`);
    if (!user || !holder || holder.querySelector("form")) return;
    const value = field === "name" ? user.name : user.username;
    holder.innerHTML = `<form class="adm-edit-form"><input value="${esc(value)}" maxlength="${field === "name" ? 120 : 60}" aria-label="${field === "name" ? "Görünen Ad" : "Kullanıcı Adı"}" ${field === "username" ? 'autocomplete="off" spellcheck="false"' : ""}><button type="submit" class="adm-inline-ok" title="Kaydet" aria-label="Kaydet">✓</button><button type="button" class="adm-inline-cancel" data-inline-cancel title="Vazgeç" aria-label="Vazgeç">✕</button></form>${field === "username" ? '<small class="adm-inline-help">Giriş adı değişir; kişi yeni adla girer. Açık oturumu kapanmaz.</small>' : ""}`;
    const form = holder.querySelector("form");
    const input = form.querySelector("input");
    input.focus();
    input.select();
    form.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        renderUsers();
      }
    });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const next = input.value.trim();
      if (!next || next === value) return renderUsers();
      form.querySelector(".adm-inline-ok").disabled = true;
      try {
        await HOF.api(`/api/admin/users/${encodeURIComponent(user.id)}`, { method: "PATCH", body: { [field]: next } });
        HOF.toast(field === "name" ? `Ad düzeltildi: ${next}` : `Kullanıcı adı düzeltildi: ${next}. Kişi artık bu adla giriş yapar.`, { type: "success", timeout: field === "name" ? 5000 : 9000 });
        if (user.id === me.id && field === "name") {
          me.name = next;
          $("#adm-user").textContent = `${me.name} · ${HOF.roleLabels[me.role] || me.role}`;
        }
        loadUsers();
      } catch (error) {
        form.querySelector(".adm-inline-ok").disabled = false;
        HOF.toastError(error);
        input.focus();
      }
    });
  }

  // Silme: geçmiş korunur; açık görev varsa kime devredileceği sorulur. "Geri al" ile ya da Silinen kullanıcılar'dan döner.
  async function deleteUser(user) {
    const text = `${user.name} giriş yapamayacak ve listelerden çıkacak. Yaptığı işlemler, notlar, tahsilatlar ve mesajlar geçmişte adıyla kalır. Kullanıcı adı ve ad yeni bir hesaba verilebilir. Aşağıdaki “Silinen kullanıcılar” bölümünden geri alınabilir.`;
    const remove = async reassignTo => {
      const result = await HOF.api(`/api/admin/users/${encodeURIComponent(user.id)}${reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : ""}`, { method: "DELETE" });
      HOF.toast(`${user.name} silindi.${result.reassigned ? ` ${result.reassigned} açık görev devredildi.` : ""}`, {
        type: "success",
        timeout: 9000,
        action: {
          label: "Geri Al",
          onClick: async () => {
            try {
              await HOF.api(`/api/admin/users/${encodeURIComponent(user.id)}/restore`, { method: "POST", body: {} });
              HOF.toast(`${user.name} geri alındı.${result.reassigned ? " Devredilen görevler yeni kişide kalır." : ""}`, { type: "success" });
            } catch (error) {
              HOF.toastError(error);
            }
            loadUsers();
          },
        },
      });
      if (openPanelFor === user.id) openPanelFor = "";
      loadUsers();
    };
    if (user.openTasks) {
      const heirs = users.filter(item => item.id !== user.id && item.active);
      HOF.formModal({
        title: `${user.name} silinsin mi?`,
        eyebrow: "KULLANICIYI SİL",
        intro: text,
        fields: [
          {
            name: "reassignTo",
            label: `Açık ${user.openTasks} görevi kime devredilsin?`,
            type: "select",
            value: me.id,
            options: [...heirs.map(item => ({ value: item.id, label: `${item.name}${item.id === me.id ? " (siz)" : ""} · ${item.roleLabel || roleLabel(item.roleKey)}` })), { value: "keep", label: "Devretme — görevler silinen kişide kalsın" }],
          },
        ],
        submitLabel: "Kullanıcıyı Sil",
        onOpen: dialog => dialog.querySelector('button[type="submit"]').classList.add("hof-button-danger"),
        onSubmit: data => remove(data.reassignTo),
      });
      return;
    }
    if (!(await HOF.confirm({ title: `${user.name} silinsin mi?`, message: text, confirmLabel: "Kullanıcıyı Sil", danger: true }))) return;
    try {
      await remove("");
    } catch (error) {
      HOF.toastError(error);
    }
  }
  // Geri alma: eski kullanıcı adı ya da ad artık başka hesaptaysa yenisi sorulur.
  async function restoreUser(id, row) {
    const name = row.querySelector("b").textContent;
    const username = row.querySelector("code").textContent;
    const done = () => {
      HOF.toast(`${name} geri alındı; eski parolasıyla giriş yapabilir.`, { type: "success" });
      loadUsers();
    };
    try {
      await HOF.api(`/api/admin/users/${encodeURIComponent(id)}/restore`, { method: "POST", body: {} });
      return done();
    } catch (error) {
      if (!["USERNAME_TAKEN", "NAME_TAKEN"].includes(error.data?.code)) return HOF.toastError(error);
      HOF.formModal({
        title: `${name} geri alınıyor`,
        eyebrow: "SİLİNEN KULLANICI",
        intro: error.message,
        fields: [
          { name: "name", label: "Görünen Ad", required: true, maxlength: 120, value: error.data.code === "NAME_TAKEN" ? `${name} (2)` : name },
          { name: "username", label: "Kullanıcı Adı", required: true, maxlength: 60, value: `${username}2` },
        ],
        submitLabel: "Geri Al",
        onSubmit: async data => {
          await HOF.api(`/api/admin/users/${encodeURIComponent(id)}/restore`, { method: "POST", body: data });
          done();
        },
      });
    }
  }

  $("#adm-users").addEventListener("change", async event => {
    if (!event.target.classList.contains("adm-role")) return;
    const row = event.target.closest("tr");
    const user = users.find(item => item.id === row.dataset.id);
    const next = event.target.value;
    if (next === "admin" && !(await HOF.confirm({ title: "Yönetici yapılsın mı?", message: `${user.name} yönetici olunca kullanıcıları, yedekleri, sistemi ve lisansı yönetir; ANLIK DURUM kartını görür. Kişiye özel yetki ayarları yöneticiye uygulanmaz.`, confirmLabel: "Yönetici Yap" }))) return renderUsers();
    try {
      await HOF.api(`/api/admin/users/${encodeURIComponent(row.dataset.id)}`, { method: "PATCH", body: { role: next } });
      HOF.toast(`${user.name}: rol “${roleLabel(next)}” oldu.`, { type: "success" });
    } catch (error) {
      HOF.toastError(error);
    }
    loadUsers();
  });

  $("#adm-users").addEventListener("click", async event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const permRowNode = button.closest(".adm-perm-row");
    if (permRowNode) {
      const user = users.find(item => item.id === permRowNode.dataset.permFor);
      const panel = permRowNode.querySelector(".adm-perm-panel");
      const base = rolePermissions(user.roleKey);
      if ("permCancel" in button.dataset) {
        openPanelFor = "";
        return renderUsers();
      }
      if ("permReset" in button.dataset) {
        panel.querySelectorAll("[data-perm]:not(:disabled)").forEach(input => {
          input.checked = base.has(input.dataset.perm);
        });
        return refreshTags(panel, base);
      }
      if ("permSave" in button.dataset) {
        button.disabled = true;
        try {
          const grants = grantsFrom(checkedIn(panel), base, user.grants);
          const { added, removed } = shownDiff(grants);
          await HOF.api(`/api/admin/users/${encodeURIComponent(user.id)}`, { method: "PATCH", body: { grants } });
          HOF.toast(`${user.name}: yetkiler kaydedildi${added || removed ? ` (${added} eklendi, ${removed} kaldırıldı)` : " (rolün varsayılanı)"}. Açık ekranı hemen güncellenir.`, { type: "success" });
          openPanelFor = "";
          loadUsers();
        } catch (error) {
          button.disabled = false;
          HOF.toastError(error);
        }
      }
      return;
    }
    const row = button.closest("tr");
    if (!row?.dataset.id) return;
    const id = row.dataset.id;
    const user = users.find(item => item.id === id);
    const name = user?.name || "";
    if ("inlineCancel" in button.dataset) return renderUsers();
    if (button.dataset.edit) return startInline(row, button.dataset.edit);
    if ("perms" in button.dataset) {
      openPanelFor = openPanelFor === id ? "" : id;
      renderUsers();
      document.querySelector(".adm-perm-panel")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return;
    }
    if ("delete" in button.dataset) return deleteUser(user);
    try {
      if ("toggle" in button.dataset) {
        const activate = !button.classList.contains("is-active");
        if (!activate && !(await HOF.confirm({ title: "Kullanıcıyı Pasifleştir", message: `${name} artık giriş yapamayacak ve açık oturumları kapanacak. Kayıtları silinmez; yeniden aktifleştirebilirsiniz.`, confirmLabel: "Pasifleştir", danger: true }))) return;
        await HOF.api(`/api/admin/users/${encodeURIComponent(id)}`, { method: "PATCH", body: { active: activate } });
        HOF.toast(activate ? `${name} aktifleştirildi.` : `${name} pasifleştirildi.`, { type: "success" });
      } else if ("reset" in button.dataset) {
        HOF.formModal({
          title: "Parola Sıfırla",
          eyebrow: name,
          intro: "Kullanıcının tüm açık oturumları kapanır.",
          onOpen: dialog => wirePasswordMaker(dialog),
          fields: [
            { name: "password", label: "Yeni Geçici Parola", required: true, value: "", help: "Kullanıcıya ileteceğiniz parolayı yazın ya da Parola Üret'e basın." },
            { name: "mustChangePassword", label: "İlk girişte değiştirsin", type: "checkbox", value: true },
          ],
          submitLabel: "Parolayı Sıfırla",
          onSubmit: async data => {
            await HOF.api(`/api/admin/users/${encodeURIComponent(id)}/reset-password`, { method: "POST", body: data });
            HOF.toast(`${name} için yeni parola: ${data.password}`, { type: "success", timeout: 12000 });
            loadUsers();
          },
        });
        return;
      } else if ("sessions" in button.dataset) {
        const result = await HOF.api(`/api/admin/users/${encodeURIComponent(id)}/logout-all`, { method: "POST" });
        HOF.toast(`${result.removed} oturum kapatıldı.`, { type: "success" });
      }
    } catch (error) {
      HOF.toastError(error);
    }
    loadUsers();
  });

  $("#adm-role-list").addEventListener("click", async event => {
    const button = event.target.closest("button");
    const card = button?.closest("[data-role]");
    if (!card) return;
    const role = roleOf(card.dataset.role);
    if (!role) return;
    if ("roleView" in button.dataset) return viewRole(role);
    if ("roleCopy" in button.dataset) return roleEditor(null, { copyFrom: role.key });
    if ("roleEdit" in button.dataset) return roleEditor(role);
    if ("roleDelete" in button.dataset) {
      if (role.users) return HOF.toast(`“${role.label}” rolü ${role.users} kullanıcıda kullanılıyor. Önce o kullanıcıları başka bir role geçirin.`, { type: "error", timeout: 8000 });
      if (!(await HOF.confirm({ title: `“${role.label}” rolü silinsin mi?`, message: "Rol listeden kalkar. Bu rolü kullanan kimse yok.", confirmLabel: "Rolü Sil", danger: true }))) return;
      try {
        await HOF.api(`/api/admin/roles/${encodeURIComponent(role.key)}`, { method: "DELETE" });
        HOF.toast(`“${role.label}” rolü silindi.`, { type: "success" });
      } catch (error) {
        HOF.toastError(error);
      }
      loadUsers();
    }
  });
  $("#adm-deleted-body").addEventListener("click", event => {
    const button = event.target.closest("[data-restore]");
    if (!button) return;
    const row = button.closest("tr");
    restoreUser(row.dataset.deleted, row);
  });

  // ---------- Yedekler (v2.0.20: bütün şirketler, her biri kendi klasöründe) ----------
  let backupFolders = null;
  let backupRows = [];
  // Uzun yolu kısaltır: "C:\DestekOfis\backups\001 - Şirket 1" → "…\backups\001 - Şirket 1" (tam yol üzerine gelince).
  const shortFolder = full => {
    const value = String(full || "");
    const sep = value.includes("\\") ? "\\" : "/";
    const parts = value.split(/[\\/]/).filter(Boolean);
    return parts.length > 2 ? `…${sep}${parts.slice(-2).join(sep)}` : value;
  };
  function renderBackupFolders(info) {
    const where = $("#adm-backup-where");
    if (where) {
      const list = info?.companies || [];
      where.innerHTML = list.length
        ? `Her şirketin yedeği kendi klasöründe: ${list.map(item => `<code title="${esc(item.folder)}">${esc(shortFolder(item.folder))}</code>`).join(" ")}`
        : "";
    }
    const pending = $("#adm-backup-pending");
    if (pending) {
      const last = info?.lastRestore;
      pending.hidden = !info?.pending && !last;
      pending.innerHTML = info?.pending
        ? `<p class="adm-warn"><b>Geri Yükleme Bekliyor:</b> ${esc(info.pending.name)} — ilk şirket (001) sunucu yeniden açılınca bu yedeğe döner.${info.pending.byName ? ` Başlatan: ${esc(info.pending.byName)}.` : ""}</p><div class="adm-actions"><button type="button" class="hof-button hof-button-ghost hof-button-small" id="adm-restore-cancel">Geri Yüklemeden Vazgeç</button></div>`
        : last
          ? last.ok
            ? `<p class="adm-ok"><b>Geri Yüklendi:</b> ilk şirket (001) ${esc(HOF.formatDateTime(last.at))} tarihinde ${esc(last.name)} yedeğine döndü.${last.safety ? ` Önceki veri ${esc(last.safety)} adıyla yedeklendi.` : ""}</p>`
            : `<p class="adm-warn"><b>Geri Yükleme Yapılamadı:</b> ${esc(last.name || "")} — ${esc(last.error || "bilinmeyen hata")}. İlk şirketin verisi değişmedi; yeniden deneyin.</p>`
          : "";
    }
  }
  async function loadBackups() {
    const body = $("#adm-backups");
    try {
      const [backups, folders] = await Promise.all([HOF.api("/api/admin/backups"), HOF.api("/api/admin/backups/folders")]);
      backupFolders = folders;
      backupRows = backups;
      renderBackupFolders(folders);
      body.innerHTML = backups.length
        ? backups
            .map(
              (item, index) => `<tr data-backup="${index}">
                <td><b>${esc(item.company || "")}</b>${item.legacy ? '<br><small class="adm-muted" title="2.0.19 ve önceki sürümlerin yedek yeri">eski yerde</small>' : ""}</td>
                <td><code title="${esc(item.folder || "")}">${esc(item.name)}</code></td>
                <td>${esc(HOF.formatDateTime(item.createdAt))}</td>
                <td class="adm-right">${esc(formatSize(item.size))}</td>
                <td class="adm-right adm-row-actions"><a class="hof-button hof-button-ghost hof-button-small" href="/api/admin/backups/${encodeURIComponent(item.name)}?company=${encodeURIComponent(item.companyId || "")}" download>İndir</a><button type="button" class="hof-button hof-button-ghost hof-button-small" data-backup-restore>Geri Yükle</button></td>
              </tr>`,
            )
            .join("")
        : '<tr><td colspan="5">Henüz yedek yok.</td></tr>';
    } catch (error) {
      body.innerHTML = `<tr><td colspan="5">${esc(error.message)}</td></tr>`;
    }
  }
  async function takeBackup(body) {
    const result = await HOF.api("/api/admin/backups", { method: "POST", body, timeoutMs: 180000 });
    const count = result.backups?.length || 1;
    HOF.toast(count > 1 ? `${count} şirketin yedeği alındı; her biri kendi klasöründe.` : `Yedek alındı: ${result.name}`, { type: "success" });
    if (result.failed?.length) HOF.toast(`Yedeği alınamayan şirket: ${result.failed.map(item => `${item.company} (${item.error})`).join("; ")}`, { type: "error", timeout: 8000 });
    loadBackups();
  }
  // Yedekleri Denetle (v2.0.21): her şirketin yedekleri kendi adını taşıyan klasörde ve içlerindeki kimlik o şirketin mi?
  // Yalnız okur; hiçbir dosyaya dokunmaz.
  $("#adm-backup-audit").addEventListener("click", async event => {
    const button = event.currentTarget;
    const out = $("#adm-backup-audit-out");
    button.disabled = true;
    try {
      const result = await HOF.api("/api/admin/backups/audit");
      const rows = result.companies
        .map(item => `<tr><td><b>${esc(item.code)} · ${esc(item.name)}</b></td><td><code>${esc(item.folder)}</code>${item.exists ? "" : ' <span class="adm-muted">(henüz yedek yok)</span>'}</td><td class="adm-right">${item.count.toLocaleString("tr-TR")}</td><td>${item.files.some(file => file.state === "baska-sirket") ? '<span class="adm-error">Başka Şirketin Yedeği Var</span>' : item.files.some(file => file.state === "kimliksiz") ? '<span class="adm-warn">Eski (Kimliksiz) Yedek Var</span>' : '<span class="adm-ok">Doğru</span>'}</td></tr>`)
        .join("");
      const list = (items, cls) => (items.length ? `<ul class="adm-hints ${cls}">${items.map(item => `<li>${esc(item)}</li>`).join("")}</ul>` : "");
      out.innerHTML = `<h2>Yedek Denetimi</h2>
        <p class="${result.ok ? "adm-ok" : "adm-error"}"><b>${result.ok ? "Her şirketin yedekleri kendi klasöründe ve kendi kimliğiyle." : "Sorun bulundu: aşağıdaki yedekler yanlış yerde."}</b> ${esc(HOF.formatDateTime(result.checkedAt))} · <code>${esc(result.backupRoot)}</code></p>
        <div class="adm-table-wrap"><table class="hof-table"><thead><tr><th>Şirket</th><th>Yedek Klasörü</th><th class="adm-right">Yedek</th><th>Durum</th></tr></thead><tbody>${rows}</tbody></table></div>
        ${list(result.errors, "adm-error")}${list(result.warnings, "adm-warn")}${list(result.notes, "adm-muted")}`;
      out.hidden = false;
      out.scrollIntoView({ block: "nearest" });
    } catch (error) {
      HOF.toastError(error);
    } finally {
      button.disabled = false;
    }
  });
  $("#adm-backup-now").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const folders = backupFolders || (await HOF.api("/api/admin/backups/folders"));
      const list = folders.companies || [];
      const current = list.find(item => item.id === (HOF.companyId || folders.current)) || list[0];
      // Tek şirket varsa sorulmaz; birden çoksa: Tüm Şirketler (varsayılan) ya da Yalnız seçili şirket.
      if (list.length <= 1 || !current) {
        await takeBackup({ scope: "all" });
        return;
      }
      HOF.formModal({
        title: "Yedek Al",
        eyebrow: "YEDEKLER",
        intro: "Her şirketin yedeği kendi klasörüne alınır; dosya adında şirket kodu bulunur.",
        fields: [
          {
            name: "scope",
            label: "Hangi Şirketler",
            type: "select",
            value: "all",
            options: [
              { value: "all", label: `Tüm Şirketler (${list.length})` },
              { value: "one", label: `Yalnız ${current.label}` },
            ],
          },
        ],
        submitLabel: "Yedek Al",
        onSubmit: async values => takeBackup(values.scope === "one" ? { scope: "one", companyId: current.id } : { scope: "all" }),
      });
    } catch (error) {
      HOF.toastError(error);
    } finally {
      button.disabled = false;
    }
  });
  // Onay alanları (2.0.25, müşteri: "isim kısmına admin atmasın, şirketin kodunu atsın"): kutu şirket koduyla dolu gelir,
  // odak parolada. Tarayıcının parola yöneticisi kayıtlı kullanıcı adını parola alanının hemen üstündeki kutuya yazıyordu;
  // görünmeyen kullanıcı adı alanı (autocomplete="username") o işi üstlenir, onay kutusuna dokunulmaz.
  const confirmFields = code => [
    { name: "confirm", label: `Onay: şirket kodunu (${code}) ya da adını yazın`, required: true, value: code, autocomplete: "off" },
    // Kod kutusu dolu geldiği için tek koruma paroladır: tarayıcı kayıtlı parolayı kendiliğinden doldurmasın
    // ("one-time-code" alanı parola yöneticisince doldurulmaz). Görünmeyen alan, yine de doldurmaya kalkan tarayıcının
    // kullanıcı adını onay kutusu yerine üstlenir.
    { name: "username", type: "username-hidden" },
    { name: "password", label: "Parolanız", type: "password", required: true, autofocus: true, autocomplete: "one-time-code" },
  ];
  function restoreBackup(item) {
    const root = (backupFolders?.companies || []).find(company => company.id === item.companyId)?.root;
    const code = item.companyCode || "";
    HOF.formModal({
      title: `Yedekten Geri Yükle · ${item.company}`,
      eyebrow: "YEDEKLER",
      intro: `${esc(item.name)} yedeği yalnız kendi şirketine (${esc(item.company)}) geri yüklenir. Şirketin bugünkü verisi önce yedeklenir, sonra bu yedekteki hâline döner; yedekten sonra girilen kayıtlar geri yüklenen veride olmaz (bugünkü veri yedekte kalır). Lisans, kullanıcılar ve öbür şirketler etkilenmez.${root ? " İlk şirket sunucu yeniden açılırken geri yüklenir; bağlantı birkaç saniye kesilir." : ""}`,
      fields: [
        ...confirmFields(code),
      ],
      submitLabel: "Geri Yükle",
      onSubmit: async values => {
        const result = await HOF.api("/api/admin/backups/restore", { method: "POST", body: { name: item.name, company: item.companyId, confirm: values.confirm, password: values.password }, timeoutMs: 180000 });
        if (result.restored) {
          HOF.toast(`“${result.company}” yedekten geri yüklendi. Önceki veri yedeklendi: ${result.safety || "—"}`, { type: "success", timeout: 8000 });
          loadBackups();
        } else if (result.restarting) {
          HOF.toast("Geri yükleme hazırlandı; sunucu yeniden başlatılıyor. Sayfa birkaç saniye içinde yenilenecek.", { type: "success", timeout: 10000 });
          setTimeout(() => location.reload(), 8000);
        } else {
          HOF.toast("Geri yükleme hazırlandı; sunucu yeniden başlatılınca uygulanacak (Hizmetler → DestekOfis Sunucu → Yeniden Başlat).", { type: "success", timeout: 12000 });
          loadBackups();
        }
      },
    });
  }
  $("#adm-backups").addEventListener("click", event => {
    const button = event.target.closest("[data-backup-restore]");
    if (!button) return;
    const item = backupRows[Number(button.closest("[data-backup]")?.dataset.backup)];
    if (item) restoreBackup(item);
  });
  $("#adm-backup-pending")?.addEventListener("click", async event => {
    if (!event.target.closest("#adm-restore-cancel")) return;
    if (!(await HOF.confirm({ title: "Geri Yüklemeden Vazgeçilsin mi?", message: "Bekleyen geri yükleme iptal edilir; ilk şirketin verisi olduğu gibi kalır.", confirmLabel: "Vazgeç ve Kaldır" }))) return;
    try {
      await HOF.api("/api/admin/backups/restore", { method: "DELETE" });
      HOF.toast("Bekleyen geri yükleme kaldırıldı.", { type: "success" });
      loadBackups();
    } catch (error) {
      HOF.toastError(error);
    }
  });

  // ---------- Değişiklik geçmişi ----------
  const detail = event => {
    const payload = event.payload || {};
    const parts = [];
    if (event.type === "user.renamed" || (event.type === "user.updated" && (payload.previousName || payload.previousUsername))) {
      if (payload.previousName) parts.push(`Ad: "${payload.previousName}" → "${payload.name}"`);
      if (payload.previousUsername) parts.push(`Kullanıcı adı: ${payload.previousUsername} → ${payload.username}`);
      if (event.type === "user.renamed") return parts.join(" · ");
    }
    if (event.type === "user.deleted") return [`${payload.name} (${payload.username})`, payload.openTasks ? `${payload.openTasks} açık görev${payload.reassignedTo ? ` → ${payload.reassignedTo}` : " kişide kaldı"}` : ""].filter(Boolean).join(" · ");
    if (event.type === "user.restored") return `${payload.name} (${payload.username})`;
    if (event.type.startsWith("role.")) return [payload.name, payload.permissions ? `${payload.permissions.length} yetki` : ""].filter(Boolean).join(" · ");
    if (event.type === "user.updated" && payload.grants) parts.push(`Kişiye özel: ${payload.grants.add?.length || 0} eklendi, ${payload.grants.remove?.length || 0} kaldırıldı`);
    if (payload.caseKey) parts.push(`Kayıt ${payload.caseKey}`);
    if (payload.field) parts.push(`${payload.field}: "${payload.previousValue ?? ""}" → "${payload.value ?? ""}"`);
    if (payload.username && !payload.previousUsername) parts.push(`${payload.username}${payload.role ? ` (${HOF.roleLabels[payload.role] || payload.role})` : ""}`);
    else if (!payload.username && payload.role && event.type === "user.updated") parts.push(`Rol: ${HOF.roleLabels[payload.role] || payload.role}${payload.active === false ? " · pasif" : ""}`);
    if (payload.fileName) parts.push(`${payload.fileName} · ${payload.rows} kayıt`);
    if (event.type === "dataset.imported") {
      const modes = { initial: "ilk yükleme", merge: "devamı olarak", replace: "yerine koyarak" };
      parts.push(`${payload.label || ""} · ${modes[payload.mode] || payload.mode} · ${payload.rows} kayıt (${payload.added || 0} yeni, ${payload.updated || 0} güncellendi${payload.removed ? `, ${payload.removed} kaldırıldı` : ""})`);
    }
    if (event.type === "dataset.removed") parts.push(`${payload.removed} kayıt`);
    if (event.type.startsWith("dataset.bonds.")) {
      const list = payload.moves || payload.unmatched || [];
      const names = [...new Set(list.map(item => item.name).filter(Boolean))];
      parts.push(`${payload.count} kayıt${names.length ? `: ${names.slice(0, 12).join(", ")}${names.length > 12 ? "…" : ""}` : ""}`);
    }
    if (event.type.startsWith("profile.sector.custom")) parts.push(payload.name || "");
    if (event.type === "profile.sector") parts.push(`${payload.name}${payload.source === "confirmed" ? " (analiz önerisi onaylandı)" : ""}`);
    if (event.type === "profile.label") parts.push(`${payload.name}: "${payload.previous || "varsayılan"}" → "${payload.value || "varsayılan"}"`);
    if (event.type.startsWith("dataset.missing.")) parts.push(`${payload.rows} kayıt`);
    if (payload.amount) parts.push(HOF.formatMoney(payload.amount));
    if (payload.title) parts.push(payload.title);
    if (payload.recipient) parts.push(`Alıcı: ${payload.recipient}`);
    if (payload.key && event.type.startsWith("settings.")) parts.push(payload.key);
    // Ekran adları sunucudan (admin.mjs → lib/book-type.mjs bookTypeLabel; tek yardımcı).
    if (event.type === "accounting.book_type.updated") parts.push(`${payload.fromLabel || payload.from || ""} → ${payload.toLabel || payload.to || ""}`);
    if (payload.ip) parts.push(`IP ${payload.ip}`);
    if (event.type.startsWith("staff.") && Array.isArray(payload.fields) && payload.fields.length) parts.push(`Alanlar: ${payload.fields.join(", ")}`);
    return parts.join(" · ");
  };
  async function loadAudit() {
    const body = $("#adm-audit");
    const type = $("#adm-audit-type").value;
    try {
      const events = await HOF.api(`/api/admin/audit?limit=300&type=${encodeURIComponent(type)}`);
      body.innerHTML = events.length
        ? events.map(item => `<tr><td>${esc(HOF.formatDateTime(item.createdAt))}</td><td>${esc(item.actorName)}</td><td>${esc(EVENT_LABELS[item.type] || item.type)}</td><td class="adm-detail">${esc(detail(item))}</td></tr>`).join("")
        : '<tr><td colspan="4">Kayıt yok.</td></tr>';
    } catch (error) {
      body.innerHTML = `<tr><td colspan="4">${esc(error.message)}</td></tr>`;
    }
  }
  $("#adm-audit-type").addEventListener("change", loadAudit);

  // ---------- Silinenler (v2.0.2) ----------
  // 2.3.0 İz 5.6: işlem geçmişinden silinen not / telefon / haciz ayrı süzgeçte.
  const TRASH_GROUPS = { row: ["row", "tab", "column"], document: ["document"], free: ["free-sheet", "free-row", "free-column"], money: ["payment", "cash", "plan", "plan-entry"], invoice: ["invoice"], history: ["note", "phone", "lien"] };
  let trashItems = [];
  function renderTrash() {
    const body = $("#adm-trash");
    const group = TRASH_GROUPS[$("#adm-trash-kind").value];
    const items = group ? trashItems.filter(item => group.includes(item.kind)) : trashItems;
    body.innerHTML = items.length
      ? items
          .map(
            item => `<tr data-id="${esc(item.id)}"><td>${esc(HOF.formatDateTime(item.deletedAt))}</td><td>${esc(item.actorName || "—")}</td><td><span class="adm-kind">${esc(item.kindLabel)}</span></td><td class="adm-detail"><b>${esc(item.title || "—")}</b>${item.detail ? `<small>${esc(item.detail)}</small>` : ""}<small class="adm-trash-note${item.restorable ? "" : " is-blocked"}">${esc(item.note || "")}</small></td><td class="adm-right">${item.restorable ? '<button type="button" class="hof-button hof-button-small" data-restore>Geri Yükle</button>' : ""}</td></tr>`,
          )
          .join("")
      : `<tr><td colspan="5">${trashItems.length ? "Bu türde silinen yok." : "Silinen bir şey yok."}</td></tr>`;
  }
  async function loadTrash() {
    try {
      trashItems = await HOF.api("/api/admin/trash");
      renderTrash();
    } catch (error) {
      $("#adm-trash").innerHTML = `<tr><td colspan="5">${esc(error.message)}</td></tr>`;
    }
  }
  $("#adm-trash-kind").addEventListener("change", renderTrash);
  $("#adm-trash").addEventListener("click", async event => {
    const button = event.target.closest("[data-restore]");
    if (!button) return;
    const id = button.closest("tr").dataset.id;
    button.disabled = true;
    try {
      const send = (extra = {}) => HOF.api("/api/admin/trash/restore", { method: "POST", body: { id, ...extra } });
      let result;
      try {
        result = await send();
      } catch (error) {
        // Yargıç K2 (plan §3.8, §3.9 K7): banka hesabını eksiye düşüren geri yükleme Uyar'daki hesapta sorulur ("Yine de Geri Yükle" →
        // negativeOk). Engelle (cash-blocked), pasif hesap ve yetki engeli sorulmaz; nedeni bildirilir. Hakem K5: banka hesabının reddi
        // cash-negative + accountId (plan §7).
        if (error?.data?.code !== "cash-negative" || !error.data.accountId) throw error;
        const go = await HOF.confirm({ title: "Eksi Bakiye", message: String(error.message || "").replace(/Yine de kaydedilsin mi\?\s*$/, "Yine de geri yüklensin mi?"), confirmLabel: "Yine de Geri Yükle", cancelLabel: "Vazgeç", danger: true });
        if (!go) throw new HOF.ApiError("Geri yüklenmedi: işlem banka hesabının bakiyesini eksiye düşürüyor.", 409, { code: "bank-negative-cancelled" });
        result = await send({ negativeOk: true });
      }
      HOF.toast(result.message || "Geri yüklendi.", { type: "success" });
      loadTrash();
    } catch (error) {
      button.disabled = false;
      HOF.toastError(error);
    }
  });

  // ---------- Sistem ----------
  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Yerel ağda (http) tarayıcı pano iznini vermeyebilir; eski yöntem denenir.
      const area = HOF.el("textarea", { text: value, readonly: true });
      area.style.cssText = "position:fixed;opacity:0;pointer-events:none";
      document.body.append(area);
      area.select();
      const done = document.execCommand("copy");
      area.remove();
      return done;
    }
  }

  function renderAddresses(info) {
    const list = $("#adm-addresses");
    const items = [...(info.addresses || [])];
    if (info.hostname) items.push(`http://${info.hostname}:${info.port}`);
    list.innerHTML = items.length
      ? items.map(url => `<li><code>${esc(url)}</code><button type="button" class="hof-button hof-button-ghost hof-button-small" data-copy="${esc(url)}">Kopyala</button></li>`).join("")
      : '<li class="adm-muted">Ağ bağlantısı bulunamadı. Sunucu bilgisayarın ağa bağlı olduğundan emin olun.</li>';
  }
  $("#adm-addresses").addEventListener("click", async event => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;
    if (await copyText(button.dataset.copy)) HOF.toast("Adres kopyalandı.");
    else HOF.toast("Kopyalanamadı; adresi seçip elle kopyalayın.", { type: "error" });
  });

  // 2.5.5 E11: Ofis Adı, Eksi Bakiye ve Ağ formunun Kaydet düğmesi, kayıtlı değer kutuya İLK kez yazılınca açılır (önce basılırsa boş / varsayılan değer
  // kaydediliyordu). Bir kez okunduktan sonra yenileme düşerse düğme kapanmaz.
  const savedValueRead = (form, ok) => {
    const note = $(`${form} [data-okunan]`);
    if (note.hidden) return;
    if (!ok) {
      note.textContent = "Kayıtlı değer okunamadı; sayfayı yenileyin.";
      return;
    }
    note.hidden = true;
    $(`${form}-save`).disabled = false;
  };
  $("#adm-office").addEventListener("submit", async event => {
    event.preventDefault();
    const input = $("#adm-office-name");
    const button = $("#adm-office-save");
    button.disabled = true;
    try {
      const result = await HOF.api("/api/admin/office", { method: "PUT", body: { name: input.value.trim() } });
      input.value = result.name;
      HOF.toast(result.name ? "Ofis adı kaydedildi." : "Ofis adı kaldırıldı.");
    } catch (error) {
      HOF.toastError(error);
    } finally {
      button.disabled = false;
    }
  });

  // ---------- Dönem kilidi ve mutabakat ----------
  const dayText = iso => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");
  // 2.5.0 Ç3 tur 2: kilit ucu kilitli dönemin defterinin UZUN dondurulmasını beklemez (en çok 5 sn; büyük şirkette dakikalar); dondurma sunucuda arkada sürer. Kart durumu
  // GET /api/workspace/ledger/lock → freeze ile yazar (pending: bekleyen koşu, active: süren iş) ve sürerken ARKA PLAN isteğiyle yoklar; bitince durur.
  const FREEZE_FIRST_POLL_MS = 500;
  const FREEZE_POLL_MS = 1500;
  const FREEZE_POLL_FAILURES = 5;
  let freezeTimer = null;
  let freezeLong = false; // bir yoklama dondurmayı sürerken gördü (kısa dondurmada "donduruldu" bildirimi çıkmaz)
  let freezeFailures = 0;
  // Ç3 tur 3: dondurma ya da önceki dönemin defter temizliği (kilit geri çekilince; büyük şirkette dakikalar) sürerken Kilitle PASİF, nedeni düğmenin altında görünür yazı
  // (kalıcı ürün kararı: pasif düğmenin nedeni görünür). Sunucu da korur: aynı güne yinelenen kilit süren dondurmanın satırlarına dokunmaz, temizlik sürerken yeni kilit 409.
  let lockBusy = "";
  let lockSaving = false;
  // 2.5.4 (devir 3.7): lockView son okunan kilit görünümü (ret gelince İSTEKSİZ yeniden çizilir); lockTurn her kilit isteğinde artar — istekten önce yola çıkan okuma sonucu yazılmaz;
  // lockUnread: belirsiz istekten sonra kilit hiç okunamadı (eski gün yazılmaz, üç denetim kapalı); lockMissed: istek sürerken atlanan kart yenilemesi var.
  let lockView = null;
  let lockTurn = 0;
  let lockUnread = false;
  let lockMissed = false;
  const freezing = freeze => Boolean(freeze?.pending && freeze.active);
  const cleaning = freeze => Boolean(freeze?.cleanup?.running) && !freezing(freeze);
  function freezeText(freeze) {
    if (!freeze?.pending) return "";
    if (freeze.active) return `Kilitli dönemin defteri donduruluyor${freeze.phase === "yazım" && freeze.done ? ` (${Number(freeze.done).toLocaleString("tr-TR")} satır yazıldı)` : ""}… Bu sırada çalışmaya devam edebilirsiniz.`;
    if (freeze.error && freeze.run === freeze.pending.no) return `Kilitli dönemin defteri dondurulamadı (${freeze.error}). Kilit yerinde; kilidi yeniden kaydedin ya da programı yeniden açın, dondurma yeniden denenir.`;
    return "Kilitli dönemin defteri dondurulmayı bekliyor; kilidi yeniden kaydedin ya da programı yeniden açın.";
  }
  const cleanupText = freeze => (cleaning(freeze) ? `Önceki dönemin defter temizliği sürüyor${freeze.cleanup.removed ? ` (${Number(freeze.cleanup.removed).toLocaleString("tr-TR")} satır silindi)` : ""}…` : "");
  const busyReason = freeze => (freezing(freeze) ? "Kilitle, kilitli dönemin defteri dondurulurken kullanılamaz; dondurma bitince açılır." : cleaning(freeze) ? "Kilitle, önceki dönemin defter temizliği sürerken kullanılamaz; temizlik bitince açılır." : "");
  function syncLockButton() {
    const save = $("#adm-period-save");
    save.disabled = lockSaving || lockUnread || Boolean(lockBusy);
    save.title = lockBusy;
    $("#adm-period-date").disabled = lockSaving || lockUnread;
    $("#adm-period-clear").disabled = lockSaving || lockUnread || Boolean(unlockReason(lockView));
    let note = $("#adm-period-busy");
    if (!note && lockBusy) {
      note = document.createElement("p");
      note.className = "adm-muted";
      note.id = "adm-period-busy";
      $("#adm-period-status").before(note);
    }
    if (note) {
      note.textContent = lockBusy;
      note.hidden = !lockBusy || lockSaving;
    }
  }
  // 2.5.1 KİLİT PAKETİ — S-KD2-3 = A: etkin Kural Farkı Düzeltme Fişi varken Kilidi Kaldır pasif; nedeni (sunucunun dört alanlı cümlesi) düğmenin altında görünür yazı (kalıcı
  // ürün kararı: pasif düğmenin nedeni görünür). Sunucu PUT'ta da reddeder (kilidi daha erken güne almak dahil — ret iletisi bildirimde).
  const unlockReason = view => (view?.lockedUntil && view.unlock?.allowed === false ? String(view.unlock.reason || "") : "");
  function renderUnlock(view) {
    const clear = $("#adm-period-clear");
    const reason = unlockReason(view);
    clear.title = reason;
    let note = $("#adm-period-unlock-note");
    if (!note && reason) {
      note = document.createElement("p");
      note.className = "adm-muted adm-warn-text";
      note.id = "adm-period-unlock-note";
      $("#adm-period-status").before(note);
    }
    if (note) {
      note.textContent = reason ? `Kilidi Kaldır kullanılamıyor: ${reason}` : "";
      note.hidden = !reason || refusedShown;
    }
  }
  // 2.5.2 KİLİT TUR 4a (S-KLDK-1 = A): reddedilen geri almanın iletisi (fişin düzelttiği dönem, kilidin fiş yerinde kalarak inebileceği en erken gün ve adımlar) kartta görünür
  // yazı olarak kalır — bildirim birkaç saniyede kaybolur, adımlar okunamaz. Kart yeniden yüklenince (kilit kaydedildi, fiş ters kaydedildi) silinir.
  // 2.5.3 P3b (B 186 (a)): ret yazısı ile Kilidi Kaldır'ın pasif nedeni aynı kilit rehberinden gelir (birbirine çok benzeyen iki uzun paragraf alt alta duruyordu) — ret yazısı
  // görünürken Kilidi Kaldır'ın nedeni AYRI paragraf olarak gizlenir, ret yazısı tek paragrafta 'Kilidi Kaldır da aynı nedenle kullanılamıyor' der; ret yazısı silinince neden geri gelir.
  let refusedShown = false;
  function renderLockRefused(text) {
    let note = $("#adm-period-refused");
    if (!note && text) {
      note = document.createElement("p");
      note.className = "adm-muted adm-warn-text";
      note.id = "adm-period-refused";
      $("#adm-period-status").before(note);
    }
    if (note) {
      note.textContent = text;
      note.hidden = !text;
    }
    refusedShown = Boolean(text);
    const unlockNote = $("#adm-period-unlock-note");
    if (unlockNote) unlockNote.hidden = refusedShown || !unlockNote.textContent;
  }
  // Yanıtı gelmeyen kilit isteği (belirsiz sonuç): kalıcı yazı; yeni istekte ve kart yeniden okununca silinir.
  function renderLockUncertain(text) {
    let note = $("#adm-period-belirsiz");
    if (!note && text) {
      note = document.createElement("p");
      note.className = "adm-muted adm-warn-text";
      note.id = "adm-period-belirsiz";
      $("#adm-period-status").before(note);
    }
    if (note) {
      note.textContent = text;
      note.hidden = !text;
    }
  }
  function renderLock({ lockedUntil, freeze }) {
    const status = $("#adm-period-status");
    const extra = lockedUntil ? freezeText(freeze) : "";
    const base = lockedUntil ? `${dayText(lockedUntil)} ve öncesi kilitli.` : "Kilitli dönem yok; tüm geçmiş tarihlere hareket girilebilir.";
    status.textContent = [base, extra, cleanupText(freeze)].filter(Boolean).join(" ");
    status.classList.toggle("adm-warn-text", Boolean(extra) && !freeze?.active);
    lockBusy = busyReason(freeze);
    syncLockButton();
  }
  // view: GET /api/workspace/ledger/lock. "Donduruldu" bildirimi yalnız kilit varken ve kapsam = kilit iken (Ç3 tur 3 DÜŞÜK-1: kilit kaldırılınca da çıkıyordu).
  function watchFreeze(view, delay = FREEZE_FIRST_POLL_MS) {
    const freeze = view?.freeze;
    clearTimeout(freezeTimer);
    freezeTimer = null;
    if (!(freezing(freeze) || cleaning(freeze))) {
      if (freezeLong) {
        freezeLong = false;
        if (!freeze?.pending && view?.lockedUntil && view.frozenThrough === view.lockedUntil) HOF.toast("Kilitli dönemin defteri donduruldu.", { type: "success" });
      }
      return;
    }
    const turn = lockTurn;
    freezeTimer = setTimeout(async () => {
      freezeTimer = null;
      try {
        const next = await HOF.periodLock.view();
        if (turn !== lockTurn) return; // bu arada kilit isteği başladı: kartı o istek çizer
        freezeFailures = 0;
        if (freezing(next.freeze)) freezeLong = true;
        if (next.lockedUntil === lockView?.lockedUntil) {
          lockView = next;
          renderLock(next);
        } else {
          renderLockUncertain("");
          showPeriod(next);
        }
        watchFreeze(next, FREEZE_POLL_MS);
      } catch {
        if (turn !== lockTurn) return;
        // Yoklama düştü (ağ, oturum): birkaç tur yeniden denenir, sonra durur (kart yeniden açılınca sürer).
        freezeFailures += 1;
        if (freezeFailures < FREEZE_POLL_FAILURES) watchFreeze(view, FREEZE_POLL_MS);
      }
    }, delay);
  }
  /** Okunan kilit durumunu karta çizer. keepDate: yazılan gün silinmez (ret). */
  function showPeriod(view, { keepDate = false } = {}) {
    lockView = view;
    lockUnread = false;
    const input = $("#adm-period-date");
    input.max = view.today || "";
    if (!keepDate && document.activeElement !== input) input.value = view.lockedUntil || "";
    $("#adm-period-clear").hidden = !view.lockedUntil;
    renderUnlock(view);
    renderLock(view);
  }
  async function loadLock({ keepDate = false } = {}) {
    // Kilit isteği sürerken (sekme dönüşü, kural farkı bildirimi) bekleme yazısına dokunulmaz; kart istek bitince yenilenir.
    if (lockSaving) {
      lockMissed = true;
      return;
    }
    const turn = lockTurn;
    try {
      const view = await HOF.api("/api/workspace/ledger/lock");
      if (turn !== lockTurn) return;
      showPeriod(view, { keepDate });
      renderLockRefused("");
      renderLockUncertain("");
      freezeFailures = 0;
      watchFreeze(view);
    } catch (error) {
      if (turn === lockTurn) $("#adm-period-status").textContent = error.message;
    }
  }
  async function loadPeriod() {
    await loadLock();
    if (!lockSaving) await loadIntegrity();
  }
  async function loadIntegrity() {
    const health = $("#adm-integrity-status");
    try {
      const result = await HOF.api("/api/workspace/ledger/integrity");
      const rolled = (result.log || []).filter(row => row.action === "rolled-back").length;
      // v2.0.26 (2. gözden geçirme İ8): yalnız eski sürümden kalan satır varsa (yeni işlem engellenmez) kırmızı hata değil sarı uyarı
      // ve ne yapılacağı (sunucunun hint'i, ör. çek/senette Düzenle ile alış tarihini gerçek güne çekmek).
      const legacyOnly = item => item.legacy && item.legacy >= item.count;
      // 2.5.0 Ç5-K tur 2 (dar kontrol ORTA-1; S20 = A "Mutabakat Testi uyarı verir"): sunucunun "uyarı" işaretli denetimi (notice; Kasa Açılışından Önce Tarihli Hareket)
      // sapma değildir — sarı, ne yapılacağı (hint) yazılı; başka sapma yoksa "N denetim tamam" bilgisi aynen kalır (uyarı ayrı cümle). Gerçek sapma varsa yine kırmızı.
      const notices = (result.failures || []).filter(item => item.notice);
      // 2.5.0 Ç5-A tur 2 İş 0 (EY-1; D 12.11 15:57 (4)): "Kural Değişikliği Farkı" (ledger:rule-diff) tasarım gereği UYARIDIR (tur 1d: sapma kümesinin dışında) — sapma
      // cümlesine ve kırmızıya girmez; ne yapılacağını söyleyen ayrı cümle (Kural Farkı Düzeltme). Gerçek sapma ve eski sürümden kalan satır eskisi gibi, ayrı görünür.
      const ruleDiffs = (result.failures || []).filter(item => !item.notice && item.code === "ledger:rule-diff");
      const failures = (result.failures || []).filter(item => !item.notice && item.code !== "ledger:rule-diff");
      const clean = !failures.length;
      const onlyLegacy = !clean && failures.every(legacyOnly);
      const noticeText = notices.length ? ` Uyarı (yeni işlemleri engellemez): ${notices.map(item => `${item.name} — ${item.count} hareket. ${item.hint || ""}`).join(" ")}`.replace(/\s+/g, " ").trimEnd() : "";
      // Ç5-A tur 2b İş 2: Kural Farkı Düzeltme Fişi farkı kapattıysa öğe ok (Mutabakat Testi uyarısız) ve adı "… — Düzeltildi (Fiş …)" — bilgi cümlesi; fiş fazla kaldıysa
      // (kilit kaldırıldı / yeniden kilitlendi) ya da farkın bir kısmı kaldıysa sunucunun ipucu.
      const corrected = (result.checks || []).filter(item => item.ok && item.code === "ledger:rule-diff" && item.corrected);
      const ruleDiffText = ruleDiffs.map(item => (item.relock ? ` Uyarı (yeni işlemleri engellemez): ${item.name} — ${item.count} madde${item.difference ? `, fark ${HOF.formatMoney(item.difference)}` : ""}. ${item.hint}` : item.correction?.over
        ? ` Uyarı (yeni işlemleri engellemez): ${item.hint || item.name}`
        : ` Uyarı (yeni işlemleri engellemez): ${item.name} — ${item.count} madde${item.difference ? `, fark ${HOF.formatMoney(item.difference)}` : ""}. Kilitli dönemin raporları donmuş defterden okunur, değişmez; ${item.correction?.vouchers?.length ? `${item.correction.remainderMinor ? "kalan fark" : "alt defter hesabı farkı fişle düzeltilmez (Kilidi Aç → Yeniden Kilitle);"} ${item.correction.remainderMinor ? "Yönetim › Kural Farkı Düzeltme ile ilk açık güne alınır." : `düzeltme fişi: ${item.correction.vouchers.join(", ")}.`}` : "fark Yönetim › Kural Farkı Düzeltme ile ilk açık güne alınır."}`)).join("") + corrected.map(item => ` Bilgi: ${item.name}; kilitli dönemin farkı ilk açık güne alındı.`).join("");
      health.textContent = (clean
        ? `Mutabakat: ${result.checks.length - notices.length - ruleDiffs.length} denetim tamam — ana defter ile Kasa, Cari, Stok ve Taksit kuruşu kuruşuna tutarlı.${rolled ? ` Son kayıtlarda ${rolled} işlem sapma yaratacağı için geri alındı (Raporlar › Mutabakat Günlüğü).` : ""}`
        : onlyLegacy
          ? `Mutabakat: ${failures.length} denetimde eski sürümden kalan satır var; yeni işlemler engellenmez (${failures.map(item => `${item.name}: ${item.legacy} satır`).join(", ")}). ${failures.map(item => item.hint || "").filter(Boolean).join(" ")} Raporlar › Defter Mutabakatı'nda ayrıntıyı görün.`.replace(/\s+/g, " ")
          : `Mutabakat: ${failures.length} denetimde sapma var (${failures.map(item => (legacyOnly(item) ? `${item.name} — eski sürümden kalan ${item.legacy} satır; yeni işlemler engellenmez` : item.name)).join(", ")}). ${failures.filter(item => !legacyOnly(item)).map(item => item.hint || "").filter(Boolean).join(" ")} Raporlar › Defter Mutabakatı'nda ayrıntıyı görün.`.replace(/\s+/g, " ")) + ruleDiffText.replace(/\s+/g, " ").trimEnd() + noticeText;
      health.classList.toggle("adm-error-text", !clean && !onlyLegacy);
      health.classList.toggle("adm-warn-text", clean ? notices.length + ruleDiffs.length > 0 : onlyLegacy);
    } catch (error) {
      // Ç3 tur 3 (Ç3 küçük işler (c)): Mutabakat Testi çalışamazsa satır sessizce boşalmaz — neden görünür (ders 4: okunamayan boş değildir).
      health.textContent = `Mutabakat Testi çalıştırılamadı: ${error?.message || String(error)}`;
      health.classList.add("adm-error-text");
      health.classList.remove("adm-warn-text");
    }
  }
  async function savePeriod(value) {
    if (lockSaving) return;
    lockSaving = true;
    lockTurn += 1;
    lockMissed = false;
    clearTimeout(freezeTimer);
    freezeTimer = null;
    renderLockUncertain("");
    syncLockButton();
    const status = $("#adm-period-status");
    status.textContent = HOF.periodLock.bekleme(value);
    status.classList.remove("adm-warn-text");
    const saved = async lockedUntil => {
      HOF.toast(lockedUntil ? `${dayText(lockedUntil)} ve öncesi kilitlendi.` : "Dönem kilidi kaldırıldı.", { type: "success" });
      // Kilit durumu okununca denetimler açılır; okunamazsa sunucunun döndürdüğü gün yazılır.
      const view = await HOF.periodLock.view().catch(() => ({ ...lockView, lockedUntil, freeze: null, unlock: null }));
      lockSaving = false;
      showPeriod(view);
      renderLockRefused("");
      freezeFailures = 0;
      watchFreeze(view);
      loadIntegrity(); // beklenmez: büyük dosyada uzun sürer
    };
    try {
      await saved((await HOF.periodLock.save(value)).lockedUntil);
    } catch (error) {
      if (!HOF.periodLock.reddedildi(error)) {
        const { durum, view } = await HOF.periodLock.sonucuOku(value);
        if (durum === "tamam") return await saved(view.lockedUntil);
        lockSaving = false;
        renderLockRefused("");
        if (durum === "eski") {
          showPeriod(view);
          renderLockUncertain(HOF.periodLock.BELIRSIZ);
          freezeFailures = 0;
          watchFreeze(view);
          return;
        }
        lockUnread = true;
        $("#adm-period-date").value = "";
        status.textContent = HOF.periodLock.OKUNAMADI;
        status.classList.add("adm-warn-text");
        return;
      }
      HOF.toastError(error);
      lockSaving = false;
      // Temizlik sürüyor (409 ledger-cleanup-running): kart ilerlemeyi gösterir, Kilitle temizlik bitince açılır.
      if (error?.data?.code === "ledger-cleanup-running" || lockMissed || !lockView) {
        await loadLock({ keepDate: true });
        loadIntegrity();
      } else {
        showPeriod(lockView, { keepDate: true });
        watchFreeze(lockView);
      }
      // 2.5.3 P3b (B 190 (d)): başka türde bir hata (geçersiz / gelecek tarih, devir tabanı, temizlik) gelince önceki ret yazısı kartta KALMAZ — yalnız kendi reddi yazılır.
      const unlockText = $("#adm-period-unlock-note")?.textContent || "";
      if (error?.data?.code === "rule-diff-correction-active") renderLockRefused(`${value ? `Kilit ${dayText(value)} gününe alınamadı` : "Kilit kaldırılamadı"}${value && unlockText ? " (Kilidi Kaldır da aynı nedenle kullanılamıyor)" : ""}: ${error.message}`);
      else renderLockRefused("");
    } finally {
      lockSaving = false;
      syncLockButton();
    }
  }
  // Ç5-A tur 2b İş 2: Kural Farkı Düzeltme penceresi (hof-kural-farki.js) fiş yazınca / ters kaydedince Mutabakat satırı yenilenir.
  // 2.5.1 S-KD2-3: fiş yazılınca / ters kaydedilince Kilidi Kaldır'ın durumu da değişir — kart (kilit + Mutabakat satırı) yenilenir.
  document.addEventListener("hof:rule-diff-changed", () => loadPeriod());
  $("#adm-period").addEventListener("submit", event => {
    event.preventDefault();
    if (lockBusy) return HOF.toast(lockBusy, { type: "error" });
    const value = $("#adm-period-date").value;
    if (!value) return HOF.toast("Kilitlenecek son günü seçin.", { type: "error" });
    savePeriod(value);
  });
  $("#adm-period-clear").addEventListener("click", async () => {
    const go = await HOF.confirm({ title: "Dönem Kilidini Kaldır", message: "Kapalı dönemdeki hareketler yeniden değiştirilebilir olur. Düzeltmeden sonra yeniden kilitlemeyi unutmayın.", confirmLabel: "Kilidi Kaldır", danger: true });
    if (!go) return;
    savePeriod("");
  });

  // ---------- Eksi bakiye denetimi ----------
  async function loadNegative() {
    try {
      const policy = await HOF.api("/api/admin/negative-policy");
      // v2.0.17: Banka modülü gelene kadar yalnız Nakit Kasa denetlenir (banka/POS ayarı yok).
      $("#adm-negative-cash").value = policy.cash;
      savedValueRead("#adm-negative", true);
    } catch (error) {
      savedValueRead("#adm-negative", false);
      HOF.toastError(error);
    }
  }
  $("#adm-negative").addEventListener("submit", async event => {
    event.preventDefault();
    const button = $("#adm-negative-save");
    button.disabled = true;
    try {
      const body = { cash: $("#adm-negative-cash").value };
      await HOF.api("/api/admin/negative-policy", { method: "PUT", body });
      HOF.toast("Eksi bakiye denetimi kaydedildi.", { type: "success" });
    } catch (error) {
      HOF.toastError(error);
    } finally {
      button.disabled = false;
    }
  });

  // ---------- Güncellemeler ----------
  let updateStatus = null;
  let updateTimer = null;
  const CHANNEL_LABELS = { stable: "Kararlı", beta: "Deneme (beta)" };
  const describeCheck = check => {
    if (!check) return "henüz denetlenmedi";
    const when = HOF.formatDateTime(check.at);
    if (check.status === "available") return `${when} — ${check.version} sürümü bulundu`;
    if (check.status === "up-to-date") return `${when} — sistem güncel`;
    if (check.status === "incompatible") return `${when} — kurulum dosyası gerekiyor`;
    return `${when} — denetlenemedi`;
  };

  function renderUpdate(status) {
    updateStatus = status;
    const summary = $("#adm-update-summary");
    const body = $("#adm-update-body");
    const checkButton = $("#adm-update-check");
    const applyButton = $("#adm-update-apply");
    const settings = $("#adm-update-settings");
    if (!status.enabled) {
      summary.textContent = status.reason || "Otomatik güncelleme kullanılamıyor.";
      body.innerHTML = "";
      checkButton.hidden = applyButton.hidden = settings.hidden = true;
      return;
    }
    const busy = status.state !== "idle";
    // Güncelleme bittiğinde (bakım ekranı görülmese bile) sayfa yeni sürümün arayüzüyle yeniden yüklenir.
    const pageVersion = me?.product?.version;
    if (!busy && pageVersion && status.currentVersion && status.currentVersion !== pageVersion && !renderUpdate.reloading) {
      renderUpdate.reloading = true;
      HOF.toast(`DestekOfis ${status.currentVersion} sürümüne güncellendi. Sayfa yenileniyor…`, { type: "success" });
      setTimeout(() => location.reload(), 1500);
    }
    summary.textContent = `Kurulu sürüm ${status.currentVersion} · ${CHANNEL_LABELS[status.channel] || status.channel} kanal · Son denetim: ${describeCheck(status.lastCheck)}`;
    const parts = [];
    if (status.state === "checking") parts.push('<p class="adm-update-note">Denetleniyor…</p>');
    if (status.state === "downloading" && status.progress) {
      const percent = status.progress.total ? Math.floor((status.progress.received / status.progress.total) * 100) : 0;
      parts.push(`<div class="adm-update-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div><p class="adm-update-note">Yeni sürüm indiriliyor · %${percent} (${formatSize(status.progress.received)} / ${formatSize(status.progress.total)})</p>`);
    }
    if (status.state === "installing" || status.state === "switching") parts.push('<p class="adm-update-note">Kuruluyor… Sistem birazdan kısa bir süreliğine yeniden başlayacak.</p>');
    if (status.available && !busy) {
      const date = status.available.releasedAt ? ` · ${HOF.formatDateTime(status.available.releasedAt)}` : "";
      parts.push(`<div class="adm-update-available"><strong>Yeni sürüm hazır: DestekOfis ${esc(status.available.version)}</strong><small>${formatSize(status.available.size)}${esc(date)}${!status.autoUpdate ? " · Kendiliğinden kurulum kapalı; kurmak için Şimdi Güncelle." : status.prepared?.version === status.available.version ? " · Kullanıcılar çalışırken bulundu; indirildi ve doğrulandı. Sunucu bir sonraki açılışta (uygulama açılmadan önce) kendiliğinden kurar; açık kalırsa hiçbir bilgisayarda DestekOfis açık değilken (sunucuya 15 dakika istek gelmeyince) ya da mesai dışında (hafta içi 20:00–07:00, hafta sonu) kurar. Hemen kurmak için Şimdi Güncelle." : status.preparing === status.available.version ? " · Kullanıcılar çalışırken bulundu; arka planda indiriliyor ve doğrulanıyor (sistem çalışmaya devam eder)." : status.deferred ? " · Kullanıcılar çalışırken bulundu, kurulmadı. Sunucu bir sonraki açılışta, ya da hiçbir bilgisayarda DestekOfis açık değilken (sunucuya 15 dakika istek gelmeyince) veya mesai dışında (hafta içi 20:00–07:00, hafta sonu) kendiliğinden kurar; saatte bir bakılır. Hemen kurmak için Şimdi Güncelle." : " · Sunucu boşta ya da mesai dışındayken kendiliğinden kurulur; hemen kurmak için Şimdi Güncelle."}</small>${status.available.notes ? `<pre class="adm-update-notes">${esc(status.available.notes)}</pre>` : ""}</div>`);
    }
    if (status.incompatible) parts.push(`<p class="adm-update-warn">${esc(status.incompatible.reason)}</p>`);
    if (status.skippedVersions?.length && !busy) parts.push(`<p class="adm-update-warn">${esc(status.skippedVersions.join(", "))} sürümü daha önce açılamadığı için atlandı. <button type="button" class="hof-button hof-button-ghost hof-button-small" id="adm-update-retry">Yine de Kur</button></p>`);
    const last = status.lastResult;
    if (last?.outcome === "success") parts.push(`<p class="adm-update-ok">✓ ${esc(last.version)} sürümüne güncellendi · ${esc(HOF.formatDateTime(last.at))}</p>`);
    else if (last?.outcome === "rolled-back") parts.push(`<p class="adm-update-warn">${esc(last.version)} sürümü açılamadı; ${esc(last.previous || "önceki")} sürümüne dönüldü. ${esc(last.reason || "")}</p>`);
    else if (last?.outcome === "withdrawn") parts.push(`<p class="adm-update-warn">${esc(last.version)} sürümü yayından kaldırıldığı için kurulmadı; hazırdaki paket silindi.</p>`);
    else if (last?.outcome === "failed") parts.push(`<p class="adm-update-warn">Güncelleme tamamlanamadı: ${esc(last.reason || "")}</p>`);
    if (status.lastError && !status.available && !busy) parts.push(`<p class="adm-update-warn">Son denetim başarısız: ${esc(status.lastError)}</p>`);
    body.innerHTML = parts.join("");
    checkButton.hidden = false;
    checkButton.disabled = busy;
    applyButton.hidden = !status.available || busy;
    settings.hidden = false;
    $("#adm-update-auto").checked = Boolean(status.autoUpdate);
    $("#adm-update-channel").value = status.channel;
    clearTimeout(updateTimer);
    if (busy && !document.querySelector('[data-panel="system"]').hidden) updateTimer = setTimeout(loadUpdate, 1500);
  }

  async function loadUpdate() {
    try {
      renderUpdate(await HOF.api("/api/admin/update"));
    } catch (error) {
      if (error.status !== 503) $("#adm-update-summary").textContent = error.message;
    }
  }

  async function applyUpdate(retryFailed = false) {
    const version = retryFailed ? updateStatus?.skippedVersions?.[0] : updateStatus?.available?.version;
    const ok = await HOF.confirm({
      title: "Güncelleme kurulsun mu?",
      message: `DestekOfis ${version || "yeni"} sürümüne güncellenecek. Önce veritabanının yedeği alınır; geçiş sırasında sistem yaklaşık 1 dakika kullanılamaz ve açık ekranlar kendiliğinden yenilenir. Yeni sürüm açılamazsa önceki sürüme kendiliğinden dönülür.`,
      confirmLabel: "Şimdi Güncelle",
    });
    if (!ok) return;
    try {
      renderUpdate(await HOF.api("/api/admin/update/apply", { method: "POST", body: retryFailed ? { retryFailed: true } : {}, timeoutMs: 95_000 }));
      HOF.toast("Güncelleme başladı. Sistem hazır olunca sayfa kendiliğinden yenilenecek.");
      clearTimeout(updateTimer);
      updateTimer = setTimeout(loadUpdate, 1000);
    } catch (error) {
      HOF.toastError(error);
    }
  }

  $("#adm-update-check").addEventListener("click", async () => {
    const button = $("#adm-update-check");
    button.disabled = true;
    $("#adm-update-body").insertAdjacentHTML("afterbegin", '<p class="adm-update-note">Denetleniyor…</p>');
    try {
      const status = await HOF.api("/api/admin/update/check", { method: "POST", timeoutMs: 95_000 });
      renderUpdate(status);
      if (status.available) HOF.toast(`Yeni sürüm bulundu: ${status.available.version}`);
      else if (status.lastCheck?.status === "up-to-date") HOF.toast("Sistem güncel.", { type: "success" });
    } catch (error) {
      HOF.toastError(error);
      loadUpdate();
    }
  });
  $("#adm-update-apply").addEventListener("click", () => applyUpdate(false));
  $("#adm-update-body").addEventListener("click", event => {
    if (event.target.closest("#adm-update-retry")) applyUpdate(true);
  });
  const saveUpdateSettings = async changes => {
    try {
      renderUpdate(await HOF.api("/api/admin/update/settings", { method: "PUT", body: changes }));
      HOF.toast("Güncelleme ayarı kaydedildi.", { type: "success" });
    } catch (error) {
      HOF.toastError(error);
      loadUpdate();
    }
  };
  $("#adm-update-auto").addEventListener("change", event => saveUpdateSettings({ autoUpdate: event.target.checked }));
  $("#adm-update-channel").addEventListener("change", event => saveUpdateSettings({ channel: event.target.value }));

  // ---------- Ağ Bağlantısı (Vekil Sunucu) ----------
  const NETWORK_SOURCES = { manual: "elle yazılan vekil sunucu", env: "ortam değişkenindeki vekil sunucu", windows: "Windows'un vekil sunucu ayarı", none: "doğrudan (vekil sunucu kapalı)", direct: "doğrudan" };
  const networkForm = $("#adm-network");
  const describeNetworkState = state => {
    const via = state.effective;
    const where = via.address ? `${NETWORK_SOURCES[via.source] || via.source} (${via.address})` : NETWORK_SOURCES[via.source] || "doğrudan";
    const win = state.windows ? `Windows ayarı: ${state.windows.address}` : "Windows'ta makine geneli vekil sunucu ayarı yok";
    return `Şu an internete ${where} üzerinden çıkılıyor. ${win}.`;
  };
  const syncNetworkMode = () => {
    const mode = networkForm.querySelector('input[name="mode"]:checked')?.value || "auto";
    $("#adm-network-manual").hidden = mode !== "manual";
    $("#adm-network-bypass").disabled = mode === "none";
  };
  function renderNetwork(state) {
    $("#adm-network-summary").textContent = describeNetworkState(state);
    for (const input of networkForm.querySelectorAll('input[name="mode"]')) input.checked = input.value === state.mode;
    $("#adm-network-address").value = state.manual.address || "";
    $("#adm-network-username").value = state.manual.username || "";
    $("#adm-network-password").value = "";
    $("#adm-network-password").placeholder = state.manual.hasPassword ? "Kayıtlı parola korunur; değiştirmek için yazın" : "Gerekmiyorsa boş bırakın";
    $("#adm-network-bypass").value = state.manual.bypass || "";
    syncNetworkMode();
  }
  async function loadNetwork() {
    try {
      renderNetwork(await HOF.api("/api/admin/network"));
      savedValueRead("#adm-network", true);
    } catch (error) {
      savedValueRead("#adm-network", false);
      $("#adm-network-summary").textContent = error.message;
    }
  }
  networkForm.addEventListener("change", event => {
    if (event.target.name === "mode") syncNetworkMode();
  });
  networkForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = $("#adm-network-save");
    button.disabled = true;
    try {
      const body = {
        mode: networkForm.querySelector('input[name="mode"]:checked')?.value || "auto",
        address: $("#adm-network-address").value,
        username: $("#adm-network-username").value,
        password: $("#adm-network-password").value,
        bypass: $("#adm-network-bypass").value,
      };
      renderNetwork(await HOF.api("/api/admin/network", { method: "PUT", body }));
      $("#adm-network-result").textContent = "";
      HOF.toast("Vekil sunucu ayarı kaydedildi.", { type: "success" });
    } catch (error) {
      HOF.toastError(error);
    } finally {
      button.disabled = false;
    }
  });
  $("#adm-network-test").addEventListener("click", async () => {
    const button = $("#adm-network-test");
    const result = $("#adm-network-result");
    button.disabled = true;
    result.className = "adm-muted";
    result.textContent = "Deneniyor… (kaydedilmiş ayarla)";
    try {
      const outcome = await HOF.api("/api/admin/network/test", { method: "POST", timeoutMs: 30_000 });
      const via = outcome.via?.address ? ` (${outcome.via.address} üzerinden)` : " (doğrudan)";
      result.className = outcome.ok ? "adm-network-ok" : "adm-network-warn";
      result.textContent = outcome.ok ? `✓ Güncelleme sunucusuna ulaşıldı${via} · ${outcome.ms} ms` : `Güncelleme sunucusuna ulaşılamadı${via}: ${outcome.error || `yanıt ${outcome.status}`}`;
    } catch (error) {
      result.className = "adm-network-warn";
      result.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  async function loadSystem() {
    loadUpdate();
    loadNetwork();
    loadPeriod();
    loadNegative();
    const target = $("#adm-system");
    try {
      const info = await HOF.api("/api/admin/system");
      const nameInput = $("#adm-office-name");
      // İlk okumada kutu seçiliyken de yazılır (kullanıcı yazmaya başlamadıysa); yoksa düğme boş kutuyla açılırdı.
      const firstRead = !$("#adm-office [data-okunan]").hidden;
      if (document.activeElement !== nameInput || (firstRead && !nameInput.value)) nameInput.value = info.officeName || "";
      savedValueRead("#adm-office", true);
      renderAddresses(info);
      const tile = (label, value, hint = "") => `<div class="adm-card adm-tile"><span>${esc(label)}</span><strong>${esc(value)}</strong>${hint ? `<small>${esc(hint)}</small>` : ""}</div>`;
      const hours = Math.floor(info.uptimeSeconds / 3600);
      target.innerHTML = [
        tile("Sürüm", `${info.product} ${info.version}`, `Node.js ${info.node}`),
        tile("Çalışma biçimi", info.supervised ? "Windows Servisi" : "Doğrudan", info.supervised ? "Bilgisayar açılınca oturum açılmadan başlar; çökerse kendiliğinden yeniden başlar." : "Sunucu bir komut penceresinden çalışıyor."),
        tile("Çalışma süresi", hours ? `${hours} saat` : `${Math.round(info.uptimeSeconds / 60)} dakika`, `Başlangıç ${HOF.formatDateTime(info.startedAt)}`),
        tile("Veritabanı", formatSize(info.dbSize), `Şema sürümü ${info.schemaVersion}`),
        tile("Son yedek", info.lastBackup ? HOF.formatDateTime(info.lastBackup.createdAt) : "Henüz yok", info.lastBackup ? formatSize(info.lastBackup.size) : "Yedekler sekmesinden hemen alabilirsiniz"),
        tile("Aktif kullanıcı", String(info.users)),
        tile("Veri klasörü", info.dataDir, `Yedekler: ${info.backupDir}`),
        info.chatArchive ? tile("Mesaj arşivi", info.chatArchive.files ? `${info.chatArchive.files} dosya · ${formatSize(info.chatArchive.bytes)}` : "Henüz yok", `${info.chatArchive.days} günden eski sohbet mesajları programdan kaldırılır ve buraya ay ay metin dosyası olarak yazılır (Not Defteri ile açılır): ${info.chatArchive.dir}. Kişiler kendi yazışmalarının arşivini sohbet penceresinden de indirebilir.`) : "",
      ].join("");
    } catch (error) {
      savedValueRead("#adm-office", false);
      target.innerHTML = `<div class="adm-card">${esc(error.message)}</div>`;
    }
  }

  // ---------- Lisans ----------
  const STATE_LABELS = { none: "Etkinleştirilmedi", transition: "Geçiş Dönemi", trial: "Deneme", licensed: "Lisanslı", expired: "Süresi doldu", blocked: "Engellendi", verify: "Doğrulanamadı", clock: "Saat Hatası" };
  function renderLicense(status) {
    const tone = !status.writable ? "error" : status.severity === "warn" ? "warn" : "ok";
    const row = (label, value) => (value ? `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>` : "");
    const lastCheck = status.lastCheck ? `${HOF.formatDateTime(status.lastCheck.at)} · ${status.lastCheck.ok ? "başarılı" : `başarısız (${status.lastCheck.message || "bilinmeyen hata"})`}` : "";
    $("#adm-license-status").className = `adm-card adm-license-status is-${tone}`;
    $("#adm-license-status").innerHTML = `
      <div class="adm-license-head">
        <div><span class="adm-license-badge">${esc(STATE_LABELS[status.state] || status.state)}</span><h2 data-sentence>${esc(status.title)}</h2><p>${esc(status.message)}</p></div>
        ${status.kind && !status.offline ? '<button type="button" class="hof-button hof-button-ghost" id="adm-license-check">Şimdi Doğrula</button>' : ""}
      </div>
      <dl class="adm-license-facts">
        ${row("Tür", status.kind === "trial" ? "Ücretsiz deneme" : status.kind === "license" ? (status.offline ? "Lisans (internetsiz)" : "Lisans") : "")}
        ${row("Lisans sahibi", status.customer)}
        ${row("Lisans no", status.licenseId)}
        ${row("Bitiş", status.expiresAt ? HOF.formatDate(status.expiresAt) : status.kind === "license" ? "Süresiz" : "")}
        ${row("Kalan", status.daysLeft != null && status.writable ? `${status.daysLeft} gün` : "")}
        ${row("Geçiş dönemi sonu", status.state === "transition" ? HOF.formatDate(status.transitionEndsAt) : "")}
        ${row("Son doğrulama", lastCheck)}
        ${row("İnternetsiz çalışma sınırı", status.graceUntil && status.writable ? HOF.formatDateTime(status.graceUntil) : "")}
      </dl>
      ${status.autoTrial?.lastError ? `<p class="adm-update-warn">Deneme kendiliğinden başlatılamadı (${esc(status.autoTrial.lastError)}). Program birkaç dakikada bir yeniden dener; internet bağlantısını kontrol edin veya aşağıdaki “Denemeyi şimdi başlat” düğmesine basın.</p>` : ""}
      ${status.tampered ? '<p class="adm-update-warn">Lisans kaydında elle değişiklik fark edildi; lisans servisiyle doğrulanana kadar en sıkı kurallar uygulanıyor.</p>' : ""}`;
    $("#adm-install-code").textContent = status.installCode || "—";
    // v2.0.8: kimliğin kaynağı; işletim sistemi kimliği okunamadıysa (dosya) uyarı.
    const sourceNode = $("#adm-install-source");
    if (sourceNode) {
      sourceNode.textContent = status.machineSourceText ? `Kimlik kaynağı: ${status.machineSourceText}.` : "";
      sourceNode.classList.toggle("adm-update-warn", ["file", "fallback"].includes(status.machineSource));
    }
    // Deneme yalnızca hiç etkinleştirilmemiş kurulumda anlamlıdır; süresi dolmuş deneme ikinci kez verilmez.
    $("#adm-license-trial").hidden = !status.canStartTrial;
  }
  async function loadLicense() {
    try {
      renderLicense(await HOF.api("/api/license"));
    } catch (error) {
      $("#adm-license-status").innerHTML = `<p class="adm-update-warn">${esc(error.message)}</p>`;
    }
  }
  const licenseAction = async (form, path, body, success) => {
    const button = form?.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    try {
      const status = await HOF.api(path, { method: "POST", body, timeoutMs: 45_000 });
      renderLicense(status);
      HOF.toast(success(status), { type: status.writable ? "success" : "info", timeout: 6000 });
      form?.reset();
      return status;
    } catch (error) {
      HOF.toastError(error);
      if (error.data?.license) renderLicense({ ...error.data.license, installCode: $("#adm-install-code").textContent });
      else loadLicense();
      return null;
    } finally {
      if (button) button.disabled = false;
    }
  };
  $("#adm-license-trial").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    licenseAction(form, "/api/license/trial", data, status => (status.state === "trial" ? `Ücretsiz deneme başladı: ${status.daysLeft} gün.` : status.title));
  });
  $("#adm-license-key").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const key = form.elements.key.value.trim();
    if (!key) return HOF.toast("Lisans anahtarını yazın.", { type: "error" });
    licenseAction(form, "/api/license/activate", { key }, status => `Lisans etkinleştirildi${status.customer ? `: ${status.customer}` : ""}.`);
  });
  $("#adm-license-code").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const code = form.elements.code.value.trim();
    if (!code) return HOF.toast("Etkinleştirme kodunu yapıştırın.", { type: "error" });
    licenseAction(form, "/api/license/code", { code }, status => status.title);
  });
  $("#adm-license-status").addEventListener("click", event => {
    if (event.target.closest("#adm-license-check")) licenseAction(null, "/api/license/check", {}, status => (status.writable ? "Lisans doğrulandı." : status.title));
  });
  $("#adm-install-copy").addEventListener("click", async () => {
    const value = $("#adm-install-code").textContent.trim();
    if (value && value !== "—" && (await copyText(value))) HOF.toast("Kurulum kodu kopyalandı.", { type: "success" });
  });

  // ---------- Sekmeler ----------
  // ---------- Şirketler (v2.0.17) ----------
  let companyData = null;
  // 2.4.4 (madde 30c G5): Başlarken'deki "Şirket Adını Yaz" admin.html#companies/rename açar — liste yüklenince açık şirketin ad penceresi
  // kendiliğinden açılır; kaydedilince ana ekrana (Başlarken) dönülür. Vazgeçilirse Şirketler sekmesinde kalınır.
  let renameFromStart = false;
  async function loadCompanies() {
    const body = $("#adm-companies");
    try {
      const [data, access] = await Promise.all([HOF.api("/api/companies"), HOF.api("/api/companies/access")]);
      companyData = data;
      // Şirket sınırı (kullanıcı kararı: en fazla 2): sınırdayken düğme hiç görünmez; nedeni kısa bilgi satırında.
      const full = data.limit && !data.limit.canCreate;
      $("#adm-company-new").hidden = Boolean(full);
      $("#adm-company-limit").textContent = full ? data.limit.reason : "";
      $("#adm-company-limit").hidden = !full;
      const list = data.all || data.companies;
      body.innerHTML = list
        .map(
          item => `<tr data-company="${esc(item.id)}">
            <td><b>${esc(item.code)}</b></td>
            <td>${esc(item.name)}</td>
            <td>${item.current ? '<span class="hof-chip">Şu An Açık</span>' : ""}${item.root ? '<span class="adm-muted"> İlk Şirket (mevcut veri)</span>' : ""}</td>
            <td class="adm-right adm-row-actions">
              ${item.current ? "" : '<button type="button" class="hof-button hof-button-ghost hof-button-small" data-c-select>Bu Şirkete Geç</button>'}
              <button type="button" class="hof-button hof-button-ghost hof-button-small" data-c-edit>Adını / Kodunu Değiştir</button>
              <button type="button" class="hof-button hof-button-ghost hof-button-small" data-c-reset>Verisini Sıfırla</button>
              ${item.root ? "" : '<button type="button" class="hof-button hof-button-danger hof-button-small" data-c-delete>Sil</button>'}
            </td>
          </tr>`,
        )
        .join("") || '<tr><td colspan="4" class="adm-muted">Şirket yok.</td></tr>';
      if (renameFromStart) {
        renameFromStart = false;
        const current = list.find(item => item.current);
        if (current) editCompany(current, { backToStart: true });
      }
      renderCompanyConflicts(data.conflicts || []);
      renderCompanyAccess(access);
      renderCompanyReportPick(data.companies);
      loadCompanyStorage();
    } catch (error) {
      body.innerHTML = `<tr><td colspan="4">${esc(error.message)}</td></tr>`;
    }
  }
  // Aynı veri dosyasını kullanan şirketler (v2.0.21): 2.0.17–2.0.19'da "kod değiştir + eski kodla yeni şirket aç" sırasını
  // yaşamış kurulum. Dosyayı koruyan şirket yerinde kalır; öbürü "Ayır" ile kendi klasörüne alınır (önce yedek, kayıt silinmez).
  function renderCompanyConflicts(groups) {
    const box = $("#adm-company-conflicts");
    if (!box) return;
    box.hidden = !groups.length;
    box.innerHTML = groups.length
      ? `<h2>Aynı Veri Dosyasını Kullanan Şirketler</h2>${groups
          .map(group => {
            const keeper = group.companies.find(item => item.keeper);
            const others = group.companies.filter(item => !item.keeper && !item.hidden);
            return `<p><b>${group.companies.map(item => esc(item.label)).join(" ve ")}</b> aynı veri dosyasını kullanıyor: birine girilen kayıt öbüründe de görünüyor. ${esc(keeper?.label || "")} dosyayı korur; öbürünü “Ayır” ile kendi klasörüne alın. Ayırma anındaki kayıtlar iki şirkette de kalır; sonra her şirkette ona ait olmayan kayıtları silin: önce o carinin hareketlerini (tahsilat, ödeme, fatura…) silin; hareketi kalmayan cari silinir (Silinenler'den geri alınabilir). Pasife Al öbür şirketin tutarlarını bu şirketin Kasa'sından çıkarmaz.</p>
              <div class="adm-actions">${others.map(item => `<button type="button" class="hof-button hof-button-small" data-c-separate="${esc(item.id)}">Ayır: ${esc(item.label)}</button>`).join("")}</div>`;
          })
          .join("")}`
      : "";
  }
  function separateCompany(item) {
    HOF.formModal({
      title: `Şirketi Ayır · ${item.code} · ${item.name}`,
      eyebrow: "ŞİRKET",
      intro: "Önce ortak veri dosyasının yedeği alınır. Sonra bu şirket, ortak verinin bugünkü kopyasıyla kendi klasörüne taşınır; bundan sonra öbür şirketle hiçbir kayıt paylaşmaz. Hiçbir kayıt silinmez. Onay için şirket kodunu ve parolanızı yazın.",
      fields: [
        ...confirmFields(item.code),
      ],
      submitLabel: "Şirketi Ayır",
      onSubmit: async values => {
        const result = await HOF.api(`/api/companies/${encodeURIComponent(item.id)}/separate`, { method: "POST", body: { confirm: values.confirm, password: values.password } });
        HOF.toast(`“${item.code} · ${item.name}” ayrıldı; artık kendi veri dosyasını kullanıyor. Ayırma öncesi yedek: ${result.backup || "—"}`, { type: "success", timeout: 10000 });
        loadCompanies();
      },
    });
  }
  $("#adm-company-conflicts")?.addEventListener("click", event => {
    const id = event.target.closest("[data-c-separate]")?.dataset.cSeparate;
    const item = id ? companyRow(id) : null;
    if (item) separateCompany(item);
  });
  // Veri ve yedek klasörleri (v2.0.20): veri dosyası, boyutu, cari/kayıt sayısı, son yedek ve yedek klasörü.
  async function loadCompanyStorage() {
    const body = $("#adm-company-storage");
    if (!body) return;
    const count = value => (value === null || value === undefined ? "—" : Number(value).toLocaleString("tr-TR"));
    try {
      const info = await HOF.api("/api/companies/storage");
      body.innerHTML =
        info.companies
          .map(
            item => `<tr>
              <td><b>${esc(item.label)}</b></td>
              <td><code>${esc(item.dataFile)}</code>${item.dataExists ? "" : '<br><small class="adm-muted">henüz dosya yok</small>'}</td>
              <td class="adm-right">${esc(formatSize(item.dataSize))}</td>
              <td class="adm-right">${esc(count(item.accounts))}</td>
              <td class="adm-right">${esc(count(item.records))}</td>
              <td>${item.lastBackup ? `${esc(HOF.formatDateTime(item.lastBackup.createdAt))}<br><small class="adm-muted">${esc(String(item.backupCount))} yedek</small>` : '<small class="adm-muted">henüz yedek yok</small>'}</td>
              <td><code>${esc(item.backupFolder)}</code></td>
            </tr>`,
          )
          .join("") || '<tr><td colspan="7" class="adm-muted">Şirket yok.</td></tr>';
    } catch (error) {
      body.innerHTML = `<tr><td colspan="7">${esc(error.message)}</td></tr>`;
    }
  }
  function renderCompanyAccess(access) {
    const table = $("#adm-company-access");
    const head = `<thead><tr><th>Kullanıcı</th>${access.companies.map(item => `<th>${esc(item.code)} · ${esc(item.name)}</th>`).join("")}</tr></thead>`;
    const rows = access.users
      .map(user => {
        const all = user.companies === "*";
        const cells = access.companies
          .map(item => `<td>${all ? "✓" : `<label class="hof-check"><input type="checkbox" data-access-user="${esc(user.id)}" value="${esc(item.id)}" ${user.companies.includes(item.id) ? "checked" : ""}><span></span></label>`}</td>`)
          .join("");
        return `<tr><td><b>${esc(user.name)}</b> <span class="adm-muted">${esc(user.username)}${all ? " · yönetici, hepsini görür" : ""}</span></td>${cells}</tr>`;
      })
      .join("");
    table.innerHTML = `${head}<tbody>${rows || '<tr><td class="adm-muted">Kullanıcı yok.</td></tr>'}</tbody>`;
  }
  function renderCompanyReportPick(list) {
    $("#adm-company-report-pick").innerHTML = list.map(item => `<label class="hof-check"><input type="checkbox" data-report-company value="${esc(item.id)}" checked><span>${esc(item.label)}</span></label>`).join("");
    syncCompanyReportLinks();
  }
  const chosenReportIds = () => [...document.querySelectorAll("[data-report-company]:checked")].map(input => input.value);
  function syncCompanyReportLinks() {
    const query = `?ids=${encodeURIComponent(chosenReportIds().join(","))}`;
    $("#adm-company-report-pdf").href = `/api/companies/report.pdf${query}&inline=1`;
    $("#adm-company-report-xlsx").href = `/api/companies/report.xlsx${query}`;
  }
  async function showCompanyReport() {
    const out = $("#adm-company-report-out");
    out.innerHTML = '<p class="adm-muted">Hesaplanıyor…</p>';
    try {
      const report = await HOF.api(`/api/companies/report?ids=${encodeURIComponent(chosenReportIds().join(","))}`);
      // v2.1.0 (K10): banka sütunları yetkisi olmayana boş (null) gelir; "—" yazılır.
      const cell = (value, index) => (index ? `<td class="adm-right">${value === null || value === undefined ? "—" : esc(HOF.formatMoney(value))}</td>` : `<td><b>${esc(value)}</b></td>`);
      out.innerHTML = `<table class="adm-table"><thead><tr>${report.headers.map(header => `<th>${esc(header)}</th>`).join("")}</tr></thead>
        <tbody>${report.table.map(row => `<tr>${row.map(cell).join("")}</tr>`).join("")}</tbody>
        <tfoot><tr>${report.totals.map(cell).join("")}</tr></tfoot></table>`;
    } catch (error) {
      out.innerHTML = `<p class="adm-muted">${esc(error.message)}</p>`;
    }
  }
  function companyRow(id) {
    return (companyData?.all || companyData?.companies || []).find(item => item.id === id) || null;
  }
  function newCompany() {
    if (companyData?.limit && !companyData.limit.canCreate) return HOF.toast(companyData.limit.reason, { type: "error" });
    HOF.formModal({
      title: "Yeni Şirket",
      eyebrow: "ŞİRKET",
      intro: "Yeni şirket sıfırdan açılır: cari, Kasa, stok, taksit, çek/senet, fatura ve sayfalar boştur. Lisans ve kullanıcılar ortaktır.",
      fields: [
        { name: "code", label: "Şirket Kodu", value: companyData?.nextCode || "", maxlength: 3, required: true, help: "Üç hane (001, 002…); seçicide ve raporlarda “kod · unvan” olarak görünür." },
        { name: "name", label: "Unvan", maxlength: 120, required: true, autofocus: true },
      ],
      submitLabel: "Şirketi Aç",
      onSubmit: async values => {
        const result = await HOF.api("/api/companies", { method: "POST", body: { code: values.code, name: values.name } });
        HOF.toast(`“${result.company.label}” şirketi açıldı.`, { type: "success" });
        loadCompanies();
      },
    });
  }
  function editCompany(item, { backToStart = false } = {}) {
    HOF.formModal({
      title: "Şirketin Adı ve Kodu",
      eyebrow: "ŞİRKET",
      intro: "Kod değişse de veri aynı şirkette kalır.",
      fields: [
        { name: "code", label: "Şirket Kodu", value: item.code, maxlength: 3, required: true },
        { name: "name", label: "Unvan", value: item.name, maxlength: 120, required: true, autofocus: true },
      ],
      submitLabel: "Kaydet",
      onSubmit: async values => {
        await HOF.api(`/api/companies/${encodeURIComponent(item.id)}`, { method: "PUT", body: { code: values.code, name: values.name } });
        HOF.toast("Şirket bilgisi güncellendi.", { type: "success" });
        if (backToStart) return window.location.assign("/");
        loadCompanies();
      },
    });
  }
  // 2.5.2 D5 TUR 2 (BM-DKA1213-1): sıfırlamadan önce ve sonra şirketin dönem kilidi okunur; ileti kilidin SON hâlini söyler (cümle hof-devir.js sifirlaKilitCumlesi). Devirli
  // dosyada kilit devir tabanında kalır (sunucu) — giriş metni bunu söyler. Okunamazsa giriş metni ve ileti bugünkü gibi.
  const kilitOku = id => HOF.api(`/api/workspace/ledger/lock?hofCompany=${encodeURIComponent(id)}`).catch(() => null);
  async function resetCompany(item) {
    const once = await kilitOku(item.id);
    const devirBase = String(once?.devirBase || "");
    const kilitGiris = devirBase
      ? `Dönem kilidi devir tabanına (${devirBase.split("-").reverse().join(".")}) iner, devredilmiş yıl kapalı kalır; sonraki kapatılmış dönemin hareketleri de silinir, yeniden girdikten sonra kilidi yeniden koyun.`
      : "Dönem kilidi varsa o da kaldırılır; kapatılmış dönemin hareketleri de silinir, yeniden girdikten sonra kilidi yeniden koyun.";
    HOF.formModal({
      title: `Şirket Verisini Sıfırla · ${item.code} · ${item.name}`,
      eyebrow: "ŞİRKET",
      intro: `Önce zorunlu yedek alınır (Yedekler'den geri yüklenebilir). Lisans, kullanıcılar ve öbür şirketler etkilenmez. ${kilitGiris} Geri alınamaz; onay için şirket kodunu ve parolanızı yazın.`,
      fields: [
        { name: "mode", label: "Ne Silinsin", type: "select", value: "movements", options: [{ value: "movements", label: "Tüm Hareketleri Sil (cari/stok kartları, Kasa hesapları ve ayarlar kalır; bakiyeler sıfır)" }, { value: "all", label: "Tümünü Sıfırla (şirket ilk açıldığı gibi boş; ad/kod, unvan/VKN/logo, Tabela Adı, Defter Türü ve fatura serisi kalır)" }] },
        // 2.4.4 (madde 30c G6): kutu yalnız tahsilat makbuzu sayacını (plans.receiptSeq, app.mjs) siler; fatura/fiş serileri kutudan bağımsız baştan başlar
        // (faturalar ve invoice.numberFloor silinir) — ad buna göre, fatura numaralarının durumu açıklamada.
        // 31f U11: kararın tek cümlesi kutunun ALTINDA (önceden giriş paragrafındaydı).
        { name: "resetNumbers", label: "Tahsilat Makbuzu Numaraları da Sıfırlansın", type: "checkbox", value: true, help: "Fatura ve fiş numaraları seride baştan başlar; e-Belge gönderdiyseniz yeniden göndermeden önce Fatura Ayarları → Numaralar'dan sıradaki numarayı ileri alın." },
        ...confirmFields(item.code),
      ],
      submitLabel: "Veriyi Sıfırla",
      // 31f U11: geri alınamaz eylem — programın öbür yıkıcı onayları gibi kırmızı (Kullanıcıyı Sil ile aynı kalıp).
      onOpen: dialog => dialog.querySelector('button[type="submit"]').classList.add("hof-button-danger"),
      onSubmit: async values => {
        const result = await HOF.api(`/api/companies/${encodeURIComponent(item.id)}/reset`, { method: "POST", body: { mode: values.mode, confirm: values.confirm, password: values.password, resetNumbers: Boolean(values.resetNumbers) } });
        const sonra = once ? await kilitOku(item.id) : null;
        const cumle = once && sonra && HOF.devirSaf?.sifirlaKilitCumlesi ? HOF.devirSaf.sifirlaKilitCumlesi({ once: once.lockedUntil, sonra: sonra.lockedUntil, devirBase: sonra.devirBase || devirBase }) : null;
        const unlocked = cumle !== null ? (cumle ? ` ${cumle}` : "") : result.unlocked && !devirBase ? ` Dönem kilidi (${result.unlocked.split("-").reverse().join(".")}) kaldırıldı.` : "";
        HOF.toast(`“${item.code} · ${item.name}” verisi sıfırlandı. Yedek: ${result.backup || "—"}.${unlocked}`, { type: "success", timeout: 8000 });
        loadCompanies();
      },
    });
  }
  function deleteCompany(item) {
    HOF.formModal({
      title: `Şirketi Sil · ${item.code} · ${item.name}`,
      eyebrow: "ŞİRKET",
      intro: "Şirketin bütün verisi (cari, Kasa, stok, taksit, çek/senet, fatura, sayfalar) kaldırılır. Önce yedek alınır ve klasör “silinen-sirketler” altında saklanır. Onay için şirket kodunu ve parolanızı yazın.",
      fields: [
        ...confirmFields(item.code),
      ],
      submitLabel: "Şirketi Sil",
      // Ana oturum kararı (31f ek): geri alınamaz eylem — Veriyi Sıfırla ve Kullanıcıyı Sil gibi kırmızı; onay akışı aynı.
      // 2.4.9 UI tur A (D4, ders 34): pencerede kaydedilecek veri yok (yalnız onay kodu ve parola) — Esc / × "Kaydedilmemiş Değişiklik" sormaz
      // (Yedeksiz Sil'den Vazgeç'ten sonra da); alanlar taslak izleyicisine girmez (data-nodirty).
      onOpen: dialog => {
        dialog.querySelector('button[type="submit"]').classList.add("hof-button-danger");
        dialog.querySelector("form")?.setAttribute("data-nodirty", "");
      },
      onSubmit: async values => {
        const url = `/api/companies/${encodeURIComponent(item.id)}`;
        let result;
        try {
          result = await HOF.api(url, { method: "DELETE", body: { confirm: values.confirm, password: values.password } });
        } catch (error) {
          // 2.4.9 S1 (kullanıcı kararı 03.11.2026): veri dosyası bozuk şirkette yedek alınamaz; ikinci, açık onayla yedeksiz silinir (aynı kod ve parola).
          // Vazgeçilirse ilk pencere açık kalır, nedeni altta yazar.
          if (error?.data?.code !== "backup-failed") throw error;
          const reason = error.data.reason || error.message;
          const yes = await HOF.confirm({
            title: `Yedeksiz Sil · ${item.code} · ${item.name}`,
            message: `Yedek alınamadı (${reason}). Veri klasörü silinmez; silinen-sirketler klasöründe saklanır (destek ile geri getirilebilir). Şirket yedek alınmadan silinsin mi?`,
            confirmLabel: "Yedeksiz Sil",
            danger: true,
          });
          if (!yes) throw error;
          result = await HOF.api(url, { method: "DELETE", body: { confirm: values.confirm, password: values.password, withoutBackup: true } });
        }
        HOF.toast(result.withoutBackup ? `“${item.code} · ${item.name}” yedek alınmadan silindi; veri klasörü silinen-sirketler altında.` : `“${item.code} · ${item.name}” silindi. Yedek: ${result.backup || "—"}`, { type: "success", timeout: 8000 });
        loadCompanies();
      },
    });
  }
  $("#adm-company-new").addEventListener("click", newCompany);
  $("#adm-company-report").addEventListener("click", showCompanyReport);
  $("#adm-company-report-pick").addEventListener("change", syncCompanyReportLinks);
  $("#adm-companies").addEventListener("click", async event => {
    const button = event.target.closest("button");
    const id = button?.closest("[data-company]")?.dataset.company;
    const item = id ? companyRow(id) : null;
    if (!button || !item) return;
    if (button.hasAttribute("data-c-select")) {
      await HOF.api("/api/companies/select", { method: "POST", body: { id } }).then(() => {
        HOF.toast(`“${item.label}” şirketine geçildi; ana ekran bu şirketi gösterir.`, { type: "success" });
        loadCompanies();
      }, HOF.toastError);
    } else if (button.hasAttribute("data-c-edit")) editCompany(item);
    else if (button.hasAttribute("data-c-reset")) resetCompany(item);
    else if (button.hasAttribute("data-c-delete")) deleteCompany(item);
  });
  $("#adm-company-access").addEventListener("change", async event => {
    const input = event.target.closest("[data-access-user]");
    if (!input) return;
    const userId = input.dataset.accessUser;
    const ids = [...document.querySelectorAll(`[data-access-user="${CSS.escape(userId)}"]:checked`)].map(box => box.value);
    try {
      await HOF.api(`/api/companies/access/${encodeURIComponent(userId)}`, { method: "PUT", body: { companies: ids } });
      HOF.toast("Şirket yetkisi kaydedildi.", { type: "success" });
    } catch (error) {
      input.checked = !input.checked;
      HOF.toastError(error);
    }
  });

  // 2.4.7 M2: Mobil Cihazlar (hof-mobile-devices.js).
  // 2.4.8 W1: WhatsApp (hof-whatsapp-ayar.js).
  // 2.5.2 D5 TUR 1: Yıl Sonu Devri (hof-devir.js).
  const loaders = { users: loadUsers, backups: loadBackups, audit: loadAudit, trash: loadTrash, companies: loadCompanies, system: loadSystem, license: loadLicense, mobile: () => HOF.mobileDevices?.load(), whatsapp: () => HOF.whatsappSettings?.load(), devir: () => HOF.devirEkrani?.yukle() };
  function selectTab(name) {
    document.querySelectorAll(".adm-tabs [data-tab]").forEach(button => button.setAttribute("aria-selected", String(button.dataset.tab === name)));
    document.querySelectorAll(".adm-panel").forEach(panel => {
      panel.hidden = panel.dataset.panel !== name;
    });
    loaders[name]?.();
    history.replaceState(null, "", `#${name}`);
  }
  document.querySelector(".adm-tabs").addEventListener("click", event => {
    const tab = event.target.closest("[data-tab]");
    if (tab) selectTab(tab.dataset.tab);
  });
  $("#adm-new-user").addEventListener("click", newUser);
  $("#adm-new-role").addEventListener("click", () => roleEditor());
  $("#adm-logout").addEventListener("click", () => HOF.logout());
  $("#adm-password").addEventListener("click", () => HOF.changePassword());

  async function boot() {
    try {
      me = await HOF.api("/api/auth/me");
    } catch (error) {
      if (error.status === 401) return HOF.showLogin();
      document.getElementById("hof-splash")?.remove();
      return HOF.toastError(error);
    }
    HOF.user = me;
    // Bu sayfanın şirketi (v2.0.21, gözden geçirme bulgusu): ana ekrandan gelirken o pencerenin şirketi (?sirket=), yoksa
    // seçili şirket. Şirkete özgü ayarlar (unvan, dönem kilidi, eksi bakiye, Silinenler, işlem geçmişi) o şirkete yazılır
    // ve o şirketten okunur; başka pencerede şirket değişse de bu sayfa etkilenmez.
    const asked = new URLSearchParams(location.search).get("sirket") || "";
    const page = (me.companies || []).find(item => item.id === asked) || me.company || null;
    HOF.companyId = page?.id || "";
    // Rol adları ofisin sektörüne göre (ör. "Avukat", "Hekim", "Emlak danışmanı"; sektörsüz "Uzman").
    if (me.profile?.roleLabels) Object.assign(HOF.roleLabels, me.profile.roleLabels);
    document.querySelectorAll("[data-role-label]").forEach(node => {
      node.textContent = HOF.roleLabels[node.dataset.roleLabel] || node.textContent;
    });
    for (const permission of me.permissions) document.documentElement.classList.add(`hof-can-${permission.replace(/\./g, "-")}`);
    document.getElementById("hof-splash")?.remove();
    if (me.mustChangePassword) {
      if (await HOF.changePassword({ forced: true })) location.reload();
      return;
    }
    $("#adm-user").textContent = `${me.name} · ${HOF.roleLabels[me.role] || me.role}`;
    if (page) {
      const chip = $("#adm-company");
      chip.textContent = `Şirket: ${page.label || `${page.code} · ${page.name}`}`;
      chip.hidden = false;
    }
    // v2.0.10: Yönetim paneli yalnız yönetici rolündedir (kullanıcı ve rol yönetimi yönetime özgüdür).
    if (!HOF.can("users.manage")) {
      // 2.4.3 (keşif A19): İşlem Geçmişi yolu yalnız onu görebilen kişiye söylenir (personelin menüsünde Raporlar yok).
      const audit = $("#adm-denied-audit");
      if (audit) audit.hidden = !HOF.can("audit.view");
      $("#adm-denied").hidden = false;
      return;
    }
    $("#adm-app").hidden = false;
    const visible = [...document.querySelectorAll(".adm-tabs [data-tab]")].filter(button => getComputedStyle(button).display !== "none").map(button => button.dataset.tab);
    const [hashTab, hashIntent] = location.hash.slice(1).split("/");
    const requested = hashTab === "recovery" ? "users" : hashTab;
    renameFromStart = hashTab === "companies" && hashIntent === "rename" && visible.includes("companies");
    // Lisans etkinleştirilmemiş veya salt okunurken yönetici önce Lisans sekmesini görür.
    const needsLicense = me.license && !me.license.writable && visible.includes("license");
    selectTab(visible.includes(requested) ? requested : needsLicense ? "license" : visible[0]);
    // 2.5.0 Ç5-A tur 2c İş 3: zildeki "Açılış Olabilir Kayıtlar" bildirimi (#system/acilis-olabilir) pencereyi açar (client/assets/hof-acilis-olabilir.js).
    if (hashTab === "system" && hashIntent === "acilis-olabilir" && visible.includes("system")) document.dispatchEvent(new CustomEvent("hof:opening-review-open"));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
