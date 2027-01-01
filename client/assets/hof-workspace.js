/* DestekOfis — operasyon merkezi: kenar çubuğu kartı, kullanıcı menüsü, dosya işlemleri ve işlem geçmişi. */
(() => {
  "use strict";
  const HOF = window.HOF;
  const { esc } = HOF;
  let users = [];
  let activityKey = "";
  let activityRequest = 0;

  const loadUsers = async () => {
    try {
      users = await HOF.api("/api/workspace/users");
    } catch {
      users = [];
    }
    return users;
  };
  // Atanacak kişi (v2.0.10): tüm aktif kullanıcılar, rolüyle; görev kişiye kimliğiyle bağlanır (aynı adlı iki kullanıcı
  // karışmaz). Önceden ad önerisi (datalist) kutudaki adla süzüldüğü için yalnız yönetici görünüyordu.
  const assigneeOptions = () =>
    users.map(user => ({ value: user.id, label: `${user.name}${user.id === HOF.user?.id ? " (siz)" : ""} · ${user.roleLabel || HOF.roleLabels?.[user.role] || user.role}` }));
  const priorityLabel = { normal: "Normal", high: "Yüksek", urgent: "Acil" };

  // Metindeki WhatsApp numaraları, wa.me biçiminde ve metindeki sırayla. Türk cepleri (90XXXXXXXXXX) 2.5.3'teki gibi okunur; "+" ve ülke koduyla yazılmış
  // yurt dışı numara (2.5.4) rakamlarıyla olduğu gibi (8–15 hane) eklenir. "+" olmayan yazı 2.5.3'teki gibi okunur: "00" ile yazılmış yurt dışı
  // numara kartta tanınmaz (kullanıcı 22.12.2026). `strict`: bitişiğinde başka rakam olan yazı ("0500 111 22 333") numara sayılmaz (seçilen resimler penceresi).
  // Tek numaralık alanların kuralı sunucuda: lib/whatsapp/alici.mjs; ikisini test/numara-kurali-254.test.mjs tutar.
  const turkishPhone = sign => String.raw`(?:${sign}90[\s().-]*)?0?(5\d{2})[\s().-]*(\d{3})[\s().-]*(\d{2})[\s().-]*(\d{2})`;
  // Yurt dışı numaranın okuyucusu: BASLA … BITIS arası sunucudakiyle (lib/whatsapp/alici.mjs) AYNI metindir, kutu (hof-doc-share.js numaraOku) da bunu çağırır (test/numara-kurali-254).
  /* YURTDISI-BASLA */
  const PHONE_GAP = String.raw`(?:[^\S\r\n]|[().\-\u00AD\u200B-\u200F\u202A-\u202E\u2060\uFEFF])*`;
  const FULL_PHONE = String.raw`(?:90${PHONE_GAP})?(?:0${PHONE_GAP})?[2-5]\d{2}${PHONE_GAP}\d{3}${PHONE_GAP}\d{2}${PHONE_GAP}\d{2}`;
  const NEXT_THING = new RegExp(String.raw`^(?:00[1-9](?:${PHONE_GAP}\d){7}|(?:${FULL_PHONE}|\d{1,2}:\d{2}|\d{1,2}\.\d{1,2}\.\d{4}|\d{1,3}(?:\.\d{3})*,\d{2})(?!\d))`);
  const FORGOTTEN_90 = new RegExp(String.raw`[^\S\r\n(]{0,2}\(?(5\d{2})${PHONE_GAP}(\d{3})${PHONE_GAP}(\d{2})${PHONE_GAP}(\d{2})(?!\d)`, "y");
  const plainDashes = value => String(value ?? "").replace(/[\u2010-\u2015\u2212\uFE63\uFF0D]/g, "-");
  const wholeLength = digits => (/^(?:3[26]|4[57]|53|65|354|372|96[01])/.test(digits) ? 10 : /^(?:4[39]|5[245]|62|86|22[59]|234|358|856|880|964|977)/.test(digits) ? 12 : 11);
  // Boyu hiç değişmeyen ülkeler (ABD / Kanada, Rusya, Hollanda, Fransa, İspanya, Polonya; Danimarka, Norveç): numara o hanede biter.
  const FIXED_LENGTH = /^(?:[17]\d{10}|(?:3[134]|48)\d{9}|4[57]\d{8})$/;
  // "+" işaretinden sonraki numara: { end, number }; number "" = nerede bittiği belli değil (WhatsApp açılmaz); null = numara değil.
  function phoneAfterPlus(source, start) {
    const trunkZero = /([^\S\r\n(]{0,2}\(?(?!39(?!\d))[1-9]\d{0,2}[^\S\r\n]*\)?[^\S\r\n]*)\(0\)/y;
    trunkZero.lastIndex = start;
    const zero = trunkZero.exec(source);
    const text = zero ? `${source.slice(0, start)}${zero[1]}   ${source.slice(trunkZero.lastIndex)}` : source;
    // Öbek: [1] ayraç, [2] tanınmayan işaret ("·", "'", "/", ","; harf, "+", "#" ve köşeli ayraç numarayı bitirir), [3] rakamlar.
    const group = new RegExp(String.raw`(${PHONE_GAP})([^\d\s\p{L}[\]{}#+:*]${PHONE_GAP})?(\d+)`, "uy");
    const after = () => text.slice(group.lastIndex);
    const room = () => /^(?:\+|[^\S\r\n]\+[^\S\r\n])\d(?!\d)/.exec(after());
    const next = part => NEXT_THING.test(text.slice(group.lastIndex - part[3].length));
    const spacedDash = part => /[^\S\r\n]-[^\S\r\n]/.test(part[1]);
    FORGOTTEN_90.lastIndex = start;
    const mobile = FORGOTTEN_90.exec(text);
    if (mobile) {
      group.lastIndex = FORGOTTEN_90.lastIndex;
      const more = group.exec(text);
      const other = mobile[1][1] === "9";   // 59x gerçek ülke kodudur (593, 595): iki haneli öbek numaranın devamıdır
      if (/^5[1-8]/.test(mobile[1]) || !more || next(more) || (other ? more[3].length === 1 && room() : more[2] || spacedDash(more) || more[3].length <= 2))
        return { end: FORGOTTEN_90.lastIndex, number: `90${mobile.slice(1).join("")}` };
    }
    let digits = "", first = "", last = "", end = start, dashed = false;
    // true: numara bitti; false: öbek numaranın; null: belli değil.
    const over = part => {
      const [, gap, sign, block] = part, n = digits.length, short = block.length;
      if (short === 1 && !sign && room()) return true;
      if (sign && (next(part) || /^[,;|]/.test(sign)) && n < 8) return true;
      if (n < 8) return false;
      const size = wholeLength(digits), whole = n >= size, block6 = n >= 11 && last.length >= 6;   // block6: abone no'su tek parça yazılmış ("+43 664 123456")
      if (FIXED_LENGTH.test(digits) || next(part)) return true;
      if (n + short > 15) return whole && (sign || /[-(]/.test(gap) || short <= 2) ? true : null;   // fazla haneli
      if (sign) {
        // Arkada yedi ya da daha çok rakam varsa ayrı numaradır; boşluklu işaret ancak bitmiş görünen numaradan sonra nottur.
        const many = after().match(new RegExp(String.raw`^(?:${PHONE_GAP}\d)*`))[0].replace(/\D/g, "").length + short >= 7;
        if (whole) return true;
        if (/\s/.test(gap + sign)) return many || block6 || /^[,;|]/.test(sign) ? true : null;
        return n < 10 ? (many ? null : false) : many ? true : null;
      }
      if (/\([^\S\r\n]*$/.test(gap) && (n >= 10 || (short === 1 && /^[^\S\r\n]*\)/.test(after())))) return true;
      if (short <= 2 && n > size) return true;   // ülkesinin boyunu aşmış numaranın arkasındaki bir iki hane
      if (short <= 2 && room()) {
        if (block > 20) return whole ? null : false;   // oda sayısı olamaz ("67+2 kişi"): numaranın son öbeğidir
        const tight = after()[0] === "+";   // "10+2"
        return whole || (block6 && tight && !gap.includes("-")) ? true : block6 || (n >= 10 && tight) ? null : false;
      }
      if (short <= 2 && spacedDash(part) && !dashed && n >= 10) return whole ? true : null;   // tek boşluklu tire: not ("- 2. hat") ya da son öbek
      if (gap.includes("-") && (short <= 5 || spacedDash(part))) return whole ? true : block6 && short <= 5 ? null : false;
      return (short === 1 || (whole && short === 2)) && /^[^\S\r\n]*\p{L}/u.test(after()) ? null : false;   // "2 kişi"
    };
    group.lastIndex = start;
    for (let part = group.exec(text); part; part = group.exec(text)) {
      const done = over(part);
      if (done) break;
      if (done === null || digits.length + part[3].length > 15) return digits.startsWith("90") ? null : { end: group.lastIndex, number: "" };
      first ||= part[3];
      last = part[3];
      digits += last;
      dashed ||= spacedDash(part);
      end = group.lastIndex;
    }
    if (digits.length < 8 || digits.startsWith("90")) return null;
    if (/^5[1-8]\d$/.test(first) && digits.length !== 10) return { end, number: "" };   // böyle ülke kodu yok: 90'ı unutulmuş cep, hanesi tutmuyor
    return { end, number: digits.length === 10 && digits[0] === "5" && first.length !== 2 ? `90${digits}` : digits };
  }
  /* YURTDISI-BITIS */
  // Rakama bitişik "+" ülke kodu değildir ("3+1"). Boşlukla ayrılmış "+": oda sayısı ("3 + 1", "3 +1") ve enerji sınıfı ("A+ 500 …") da sayılmaz.
  const notCountryCode = (before, after) => {
    const spaced = /^[^\S\r\n]/.test(after);
    return /\d[^\S\r\n]+$/.test(before) ? spaced || /^\d(?!\d)/.test(after) : spaced && /\p{L}$/u.test(before);
  };
  const extractPhones = (value, { strict = false } = {}) => {
    const found = [];
    // Web sayfalarının özel tireleri olağan tiredir (S-258-84).
    let text = plainDashes(value);
    const plus = /(?<!\d)\+(?=[^\S\r\n(]{0,2}\(?[1-9])/g;
    let from = 0;
    for (let match = plus.exec(text); match; match = plus.exec(text)) {
      const phone = notCountryCode(text.slice(from, match.index), text.slice(plus.lastIndex)) ? null : phoneAfterPlus(text, plus.lastIndex);
      if (!phone) continue;
      if (phone.number) found.push({ at: match.index, number: phone.number });
      from = plus.lastIndex = phone.end;
      // Okunan numara yazıdan çıkar (aynı uzunlukta), içinden ayrıca Türk numarası aranmaz.
      text = `${text.slice(0, match.index)}${"x".repeat(phone.end - match.index)}${text.slice(phone.end)}`;
    }
    const turkish = strict ? `(?<!\\d)${turkishPhone(String.raw`(?:\+|00)?`)}(?!\\d)` : turkishPhone(String.raw`\+?`);
    for (const match of text.matchAll(new RegExp(turkish, "g"))) found.push({ at: match.index, number: `90${match.slice(1).join("")}` });
    return [...new Set(found.sort((a, b) => a.at - b.at).map(item => item.number))];
  };
  const openWhatsApp = number => window.open(`https://wa.me/${number}`, "_blank", "noopener");

  // 2.4.4 (E8; kullanıcı 21.10.2026: "orta tablodaki Excel'deki kayıttan taksit olmasın, cariye kaydedip oradan yapsın; kasa hareketlerini, fatura, rapor
  // gibi kısımları bozar, muhasebe mantığını kaybeder"): kayıttan Kasa'ya doğrudan tahsilat penceresi ("Tahsilat İşle") ve içindeki "Taksit planı oluşturun"
  // kısa yolu kalktı. Tahsilat kaydın carisine (ya da taksit kartına) girilir: actions.payment aşağıda. 2.4.5 madde 1 (K1): sunucu ucu (POST cases/:key/payments)
  // ve eski kayıt tahsilatının düzeltmesi (PUT payments/:id) 410 "case-payments-closed"; eski tahsilatlar İşlem Geçmişi'nde ve Kasa'da görünür, yalnız silinir
  // (Silinenler'den geri yüklenir). editPayment eski satıra artık sunulmaz (kod sonraki sürümde silinir).

  // Kayda bağlı carisi olmayan kayıt: tahsilat cariye yazılır, önce cari açılır (ad, telefon ve Kayıt Tarihi kayıttan gelir; cari bu kayda bağlanır);
  // kaydedince tahsilat formu açılır (açıklama takvim kaleminden; tutar BOŞ — 2.4.5 madde 3). Cari açma yetkisi olmayana yol söylenir.
  function accountFirst(selected, target, preset) {
    const row = (HOF.data?.rows || []).find(item => item.__hofKey === selected.key) || null;
    const plans = HOF.plans || {};
    const name = (row && plans.personOf ? plans.personOf(row) : "") || target?.person || (selected.plainTitle ?? selected.title) || "";
    const phone = (row && plans.phoneOf ? plans.phoneOf(row) : "") || target?.phone || "";
    const caseTitle = row && plans.recordLabel ? plans.recordLabel(row) : selected.title || name;
    const registeredOn = row && plans.recordDay ? plans.recordDay(row) || "" : "";
    // 2.4.5 madde 3 (ürün sahibi: "tablo verisinden hiçbir para kaydı, borç tutarı, açılış bakiyesi doğmaz"): Açılış Bakiyesi BOŞ gelir — tablonun sezgisel
    // "Kalan Borç"u (target.debt) yazılmaz; borcu kullanıcı kendisi yazar (2.4.4 5b'deki ön dolum kalktı).
    if (!HOF.accounts?.newFor || !HOF.can("accounts.manage")) {
      HOF.toast(`Tahsilat carinin hesabına yazılır; “${name || selected.title}” kaydının carisi yok. Cari açmak yönetici, uzman ve muhasebe yetkisidir: yöneticinizden bu kişiye cari açıp kayda bağlamasını isteyin.`, { type: "error" });
      return;
    }
    HOF.accounts.newFor(
      { name, phone, caseKey: selected.key, caseTitle, registeredOn },
      {
        intro: "Önce cari açın: tahsilat carinin hesabına yazılır, bu kaydın carisi yok. Ad, telefon ve Kayıt Tarihi kayıttan geldi; cari bu kayda bağlanır, kaydedince tahsilat formu açılır. Kişinin borcu varsa Açılış Bakiyesi'ne yazın (yoksa tahsilat carinin alacağı olur). Carisi zaten varsa yeni cari açmayın; o carinin kartında Tablodaki Kayıt alanından bu kayda bağlayın.",
        onSaved: account => {
          if (!account?.id) return;
          afterCaseChange();
          if (HOF.can("accounts.collect")) setTimeout(() => HOF.accounts.collect(account.id, preset), 150);
        },
      },
    );
  }

  // ---------- Kayda bağlı taksit planı (v2.0.6) ----------
  const ITEM_STATE = { paid: "Ödendi", partial: "Kısmen", overdue: "Gecikti", today: "Bugün", upcoming: "Yaklaşıyor", open: "Bekliyor", closed: "Kapalı" };
  const itemState = item => (item.state === "overdue" && item.days < 0 ? `${-item.days} gün gecikti` : ITEM_STATE[item.state] || item.state);
  // Tahsilat penceresi: kaydın açık kartlarındaki taksitler; "Tahsil et" o taksite, serbest tutar en eski açık taksite.
  function openPlanCollect(selected, plans, linked) {
    const money = HOF.formatMoney;
    const canCollect = Boolean(linked.canCollect) && HOF.can("plans.collect");
    // Birleşik tur 8 (S129 = A): satırların Ödenen / Kalan'ı ve kartın toplamları kart penceresiyle aynı (kuyruk görünümü — sunucu forCase); "Tahsil Et" düğmesi ve serbest tutarın
    // hedefi kartın KENDİ kalanından (S118 = B — kart penceresindeki ₺ düğmesiyle aynı kural).
    const ownLeft = item => item.ownRemaining ?? item.remaining;
    const block = plan => {
      const openItems = plan.items.filter(item => ownLeft(item) > 0.005);
      const rows = plan.items
        .map(item => `<tr class="is-${esc(item.state)}${item.remaining > 0.005 ? "" : " is-paid"}"><td>${item.no}.</td><td>${esc(HOF.formatDate(item.dueDate))}<small>${esc(itemState(item))}</small></td><td class="num">${esc(money(item.amount))}</td><td class="num">${esc(money(item.paid))}</td><td class="num${item.remaining > 0.005 ? " hof-cash-out" : ""}">${esc(money(item.remaining))}</td><td class="hof-right">${canCollect && ownLeft(item) > 0.005 ? `<button type="button" class="hof-button hof-button-small" data-collect="${esc(item.id)}" data-plan="${esc(plan.id)}">Tahsil Et</button>` : ""}</td></tr>`)
        .join("");
      return `<section class="hof-plan-collect" data-plan-block="${esc(plan.id)}"><header><div><b>${esc(plan.name)}</b><small>${esc([plan.groupName, plan.subgroupName].filter(Boolean).join(" › ") || "Taksit kartı")}${plan.refNo ? ` · No ${esc(plan.refNo)}` : ""}</small></div><div class="hof-plan-collect-sums"><span>Toplam<b>${esc(money(plan.totals.total))}</b></span><span>Ödenen<b class="hof-cash-in">${esc(money(plan.totals.paid))}</b></span>${plan.totals.returned > 0.005 ? `<span>İade / Değersiz<b>${esc(money(plan.totals.returned))}</b></span>` : ""}${plan.totals.discount > 0.005 ? `<span>İndirim<b>${esc(money(plan.totals.discount))}</b></span>` : ""}${plan.totals.nettedNote - (plan.totals.discount || 0) > 0.005 ? `<span>Alacak Yaz<b>${esc(money(plan.totals.nettedNote - (plan.totals.discount || 0)))}</b></span>` : ""}${plan.totals.nettedBuy > 0.005 ? `<span>Alış<b>${esc(money(plan.totals.nettedBuy))}</b></span>` : ""}<span>Kalan<b class="hof-cash-out">${esc(money(plan.totals.remaining))}</b></span>${plan.next ? `<span>Sıradaki<b>${plan.next.no}. taksit · ${esc(HOF.formatDate(plan.next.dueDate))}</b></span>` : ""}</div></header>
        ${plan.items.length ? `<div class="hof-cash-list"><table class="hof-table hof-cash-table hof-plan-items"><thead><tr><th>No</th><th>Vade</th><th class="num">Tutar</th><th class="num">Ödenen</th><th class="num">Kalan</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="hof-empty">Bu kartta taksit kurulmamış; tahsilat kalan tutardan düşer.</p>'}
        <div class="hof-plan-collect-tools">${canCollect ? `<button type="button" class="hof-button hof-button-small hof-button-ghost" data-collect="" data-plan="${esc(plan.id)}">${openItems.length ? "Serbest Tutar (en eski açık taksite)" : "Tahsilat Gir"}</button>` : ""}<button type="button" class="hof-button hof-button-small hof-button-ghost" data-open-plan="${esc(plan.id)}">Taksit Kartını Aç</button></div></section>`;
    };
    const modal = HOF.modal({
      title: "Tahsilat",
      eyebrow: selected.title,
      size: "wide",
      // 2.4.4 (E8): "Plansız Tahsilat Kaydet" (kaydın kendi defterine, Kasa'ya doğrudan) kalktı; taksit dışı tahsilat kartın carisinden girilir.
      body: `<p class="hof-modal-text">Bu kaydın taksit planı var. Taksitin yanındaki <b>Tahsil Et</b> tutarı o taksite yazar; Kasa'ya tek tahsilat olarak düşer, makbuzu alınır. Taksit dışı tahsilat kartın carisinden girilir.</p>${plans.map(block).join("")}<div class="hof-actions"><button type="button" class="hof-button" data-close>Kapat</button></div>`,
    });
    modal.dialog.classList.add("hof-plan-collect-modal");
    modal.dialog.addEventListener("click", event => {
      const button = event.target.closest("[data-collect], [data-open-plan], [data-close]");
      if (!button) return;
      if ("close" in button.dataset) return modal.close();
      if (button.dataset.openPlan) {
        modal.close();
        return HOF.plans.open(button.dataset.openPlan);
      }
      const plan = plans.find(item => item.id === button.dataset.plan);
      const item = plan?.items.find(row => row.id === button.dataset.collect) || null;
      modal.close();
      if (plan) HOF.plans.collect(plan, item);
    });
  }
  // Kişinin kartındaki "Taksit planı" bölümü: kartın hemen altında; taksitler, ödenen, kalan, sıradaki vade.
  let casePlanKey = "";
  let casePlanStamp = 0;
  let casePlans = [];
  function casePlanHtml(plan, data) {
    const money = HOF.formatMoney;
    const t = plan.totals;
    const share = t.total > 0 ? Math.max(0, Math.min(100, Math.round((t.paid / t.total) * 100))) : 0;
    const canCollect = Boolean(data.canCollect) && HOF.can("plans.collect");
    // Birleşik tur 8 (S129 = A): bölümün sayıları kart penceresiyle aynı (kuyruk görünümü); ₺ düğmesi kartın KENDİ kalanından (S118 = B).
    const ownLeft = item => item.ownRemaining ?? item.remaining;
    const rows = plan.items
      .map(item => `<tr class="is-${esc(item.state)}${item.remaining > 0.005 ? "" : " is-paid"}"><td>${item.no}.</td><td>${esc(HOF.formatDate(item.dueDate))}</td><td class="num">${esc(money(item.amount))}</td><td class="num${item.remaining > 0.005 ? " hof-cash-out" : ""}">${esc(money(item.remaining))}</td><td><span class="hof-chip hof-chip-${esc(item.state)}">${esc(itemState(item))}</span></td><td class="hof-right">${canCollect && ownLeft(item) > 0.005 ? `<button type="button" class="hof-mini" data-case-collect="${esc(item.id)}" data-plan="${esc(plan.id)}" title="Bu taksite tahsilat gir" aria-label="Bu taksite tahsilat gir">₺</button>` : ""}</td></tr>`)
      .join("");
    return `<div class="hof-case-plan-head"><h3>Taksit Planı</h3><span>${esc(plan.name)}${plan.refNo ? ` · No ${esc(plan.refNo)}` : ""}${t.overdueCount ? ` · <b class="is-late">${t.overdueCount} taksit gecikti</b>` : ""}</span></div>
      <div class="hof-case-plan-kpis"><div><b>${esc(money(t.total))}</b><span>Taksitlendirilen Tutar</span></div><div><b class="hof-cash-in">${esc(money(t.paid))}</b><span>Ödenen · %${share}${t.returned > 0.005 ? ` · iade / değersiz ile kapanan ${esc(money(t.returned))}` : ""}${t.discount > 0.005 ? ` · indirim ${esc(money(t.discount))}` : ""}${t.nettedNote - (t.discount || 0) > 0.005 ? ` · Alacak Yaz ${esc(money(t.nettedNote - (t.discount || 0)))}` : ""}${t.nettedBuy > 0.005 ? ` · Alış ${esc(money(t.nettedBuy))}` : ""}</span></div><div><b class="hof-cash-out">${esc(money(t.remaining))}</b><span>Güncel Bakiye</span></div><div><b>${plan.next ? `${plan.next.no}. taksit` : "—"}</b><span>${plan.next ? `${esc(HOF.formatDate(plan.next.dueDate))} · ${esc(money(plan.next.remaining))}` : "Sıradaki taksit yok"}</span></div></div>
      <span class="hof-plan-progress" aria-hidden="true"><i style="width:${share}%"></i></span>
      ${plan.items.length ? `<div class="hof-case-plan-list"><table class="hof-table hof-cash-table"><thead><tr><th>No</th><th>Vade</th><th class="num">Tutar</th><th class="num">Kalan</th><th>Durum</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="hof-empty">Taksit kurulmamış; tahsilat kalan tutardan düşer.</p>'}
      <div class="hof-case-plan-tools">${canCollect ? `<button type="button" class="hof-button hof-button-small" data-case-collect="" data-plan="${esc(plan.id)}">+ Tahsilat</button>` : ""}<button type="button" class="hof-button hof-button-small hof-button-ghost" data-open-plan="${esc(plan.id)}">Taksit Kartını Aç</button></div>`;
  }
  async function renderCasePlan(force = false) {
    const selected = HOF.selectedCase();
    const panel = HOF.detailPanel();
    let box = document.getElementById("hof-case-plan");
    if (!selected || !panel || !HOF.plans?.forCase || !HOF.can("plans.view")) {
      if (box) box.hidden = true;
      casePlanKey = "";
      return;
    }
    // v2.0.14: sıra sabit — işlem düğmeleri → denetim bölümü (#hof-checks) → taksit/cari bölümü. Önceden iki bölüm de
    // "düğmelerin hemen altı"nı istiyor, her DOM değişiminde birbirinin yerini alıyordu; her taşınma bölümdeki odağı
    // düşürüyor, tıklama sırasında taşınınca düğme (Cari Kartı) tepki vermiyordu.
    const anchor = panel.querySelector("#hof-checks") || panel.querySelector("#hof-missing-note") || panel.querySelector(".hof-case-actions");
    if (!box) {
      box = HOF.el("section", { id: "hof-case-plan", class: "hof-case-plan", "data-hof-ui": "", "aria-label": "Taksit planı" });
      box.addEventListener("click", onCasePlanClick, true);
    }
    if (!box.innerHTML) box.hidden = true;
    if (anchor && anchor.nextSibling !== box && !box.contains(document.activeElement)) anchor.after(box);
    if (!force && casePlanKey === selected.key) return;
    // Başka kayda geçildiyse önceki kaydın planı bir an bile görünmez: bölüm hemen boşaltılır, sonuç geldiğinde
    // seçili kayıt hâlâ aynıysa yazılır (yarış koruması: damga + kayıt anahtarı).
    if (casePlanKey !== selected.key) {
      box.hidden = true;
      box.innerHTML = "";
      casePlans = [];
    }
    casePlanKey = selected.key;
    box.dataset.caseKey = selected.key;
    const stamp = ++casePlanStamp;
    // 2.0.18 (kullanıcı kararı): detay kartında CARİ kutusu / Cari Kartı pili yok; yalnız kayda bağlı taksit kartları.
    const data = await HOF.plans.forCase(selected.key).catch(() => ({ plans: [] }));
    if (stamp !== casePlanStamp || HOF.selectedCase()?.key !== selected.key || box.dataset.caseKey !== selected.key) return;
    casePlans = (data.plans || []).filter(plan => plan.status === "active" && plan.caseKey === selected.key);
    if (!casePlans.length) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    box.innerHTML = casePlans.map(plan => casePlanHtml(plan, data)).join("");
    box.hidden = false;
  }
  // v2.0.14: dinleyici bölümün kendi üstünde ve yakalama aşamasında — panelin başka bir dinleyicisi (React, eklenti)
  // tıklamayı yutsa da "+ Tahsilat" ve "Taksit Kartını Aç" çalışır (müşteri: Cari Kartı düğmesi tepki vermiyordu).
  function onCasePlanClick(event) {
    const button = event.target.closest("[data-case-collect], [data-open-plan]");
    if (!button || !event.currentTarget.contains(button)) return;
    event.preventDefault();
    event.stopPropagation();
    if (button.dataset.openPlan) {
      if (!HOF.plans?.open) return HOF.toast("Taksit modülü yüklenemedi; sayfayı yenileyin.", { type: "error" });
      return HOF.plans.open(button.dataset.openPlan);
    }
    const plan = casePlans.find(item => item.id === button.dataset.plan);
    if (!plan || plan.caseKey !== HOF.selectedCase()?.key) return;
    HOF.plans.collect(plan, plan.items.find(item => item.id === button.dataset.caseCollect) || null);
  }

  const requireCase = () => {
    const selected = HOF.selectedCase();
    if (!selected) HOF.toast(`Önce tablodan bir ${HOF.vocab.record} seçin.`, { type: "error" });
    return selected;
  };
  const caseUrl = (key, suffix) => `/api/workspace/cases/${encodeURIComponent(key)}/${suffix}`;
  const afterCaseChange = () => {
    activityKey = "";
    renderActivity();
    HOF.emit("case-activity");
  };

  // ---------- Dosya işlem pencereleri ----------
  const actions = {
    note() {
      const selected = requireCase();
      if (!selected) return;
      HOF.formModal({
        title: "Not Ekle",
        eyebrow: selected.title,
        fields: [{ name: "note", label: "Not", type: "textarea", required: true, maxlength: 5000, placeholder: "Yapılan son işlemi yazın…" }],
        submitLabel: "Notu Kaydet",
        onSubmit: async data => {
          await HOF.api(caseUrl(selected.key, "notes"), { method: "POST", body: data });
          HOF.toast("Not kaydedildi.", { type: "success" });
          afterCaseChange();
        },
      });
    },
    // Telefon (v2.0.4): kayıttaki numaralar (tablodaki telefon kolonu + programda eklenenler) ara/WhatsApp
    // düğmeleriyle listelenir; altında yeni numara ekleme formu. Önceden düğme yalnız "numara ekle" formu açıyordu;
    // kullanıcı tabloya yazdığı numarayı burada göremiyordu.
    phone() {
      const selected = requireCase();
      if (!selected) return;
      const numbers = extractPhones(selected.panel.innerText);
      const pretty = number => !/^90\d{10}$/.test(number) ? `+${number}` : `0${number.slice(2, 5)} ${number.slice(5, 8)} ${number.slice(8, 10)} ${number.slice(10)}`;
      const list = numbers.length
        ? `<ul class="hof-phone-list">${numbers.map(number => `<li><strong>${HOF.esc(pretty(number))}</strong><span><a class="hof-button hof-button-small" href="tel:+${number}">Ara</a><button type="button" class="hof-button hof-button-small hof-whatsapp" data-wa="${number}">WhatsApp</button></span></li>`).join("")}</ul>`
        : '<p class="hof-modal-text">Bu kayıtta telefon numarası yok. Aşağıdan ekleyin; numara kartta ve WhatsApp düğmesinde kullanılır.</p>';
      HOF.formModal({
        title: "Telefon",
        eyebrow: selected.title,
        introHtml: list,
        fields: [
          { name: "phone", label: "Telefon", type: "tel", required: true, inputmode: "tel", placeholder: "05xx xxx xx xx" },
          { name: "label", label: "Etiket", placeholder: "Cep / iş / vekil", list: ["Cep", "İş", "Ev", "Vekil", "Yakını"] },
        ],
        submitLabel: "Yeni Numara Ekle",
        onOpen: dialog => dialog.addEventListener("click", event => {
          const button = event.target.closest("[data-wa]");
          if (button) openWhatsApp(button.dataset.wa);
        }),
        onSubmit: async data => {
          await HOF.api(caseUrl(selected.key, "phones"), { method: "POST", body: data });
          HOF.toast("Telefon bilgisi kaydedildi.", { type: "success" });
          afterCaseChange();
        },
      });
    },
    // target: kayan ödeme şeridinden ya da bildirimden gelinince { key, title, person, phone, amount, note } (kayıt seçili olmasa da).
    // 2.4.4 (E8; kullanıcı kararı 21.10.2026 "önerilerin uygun"): tahsilat CARİ'ye gider, kayıttan Kasa'ya doğrudan yazılmaz.
    //   1. kayda bağlı cari varsa o carinin tahsilatı — cari "+ Tahsilat" ile aynı yol (açık taksit kartı varsa Taksite Yaz / Taksit Dışı Tahsilat,
    //      Kapatılacak Fatura); takvim kaleminin açıklaması forma gelir, TUTAR BOŞ (2.4.5 madde 3: tablo tutarı para formuna yazılmaz; kullanıcı girer);
    //   2. carisi yoksa kayda bağlı açık taksit kartı (kart da bir cariye aittir; tahsilat taksitten düşer);
    //   3. ikisi de yoksa "önce cari açın" + ad/telefonu kayıttan dolu "+ Yeni Cari" (kaydedince tahsilat formu).
    // Takvim kalemi (ödeme sözü, taksit, kira) carinin ya da taksitin tahsilatıyla kapanır (sunucu lib/insight/case-collections.mjs).
    async payment(target) {
      const selected = target && target.key ? target : requireCase();
      if (!selected) return;
      // 2.4.5 madde 3: tablo kaydından açılan tahsilat formunda tutar boş (kalemin tutarı tablonun sezgisi; yazılmaz); kişi ve not dolu.
      const preset = target && target.note ? { amount: null, note: target.note } : null;
      if (HOF.accounts?.forCase && HOF.can("accounts.view")) {
        let linked = null;
        try {
          linked = await HOF.accounts.forCase(selected.key);
        } catch (error) {
          // Bağ okunamadıysa tahsilat başka yere yazılmaz (önceden Kasa'ya düşüyordu).
          return HOF.toastError(error);
        }
        if (linked?.account?.id) {
          if (!HOF.can("accounts.collect")) return HOF.toast("Tahsilat bu kaydın carisine yazılır; Cariden Tahsilat Girme yetkiniz yok.", { type: "error" });
          return HOF.accounts.collect(linked.account.id, preset);
        }
      }
      if (HOF.plans?.forCase && HOF.can("plans.view")) {
        let linked = null;
        try {
          linked = await HOF.plans.forCase(selected.key);
        } catch (error) {
          return HOF.toastError(error);
        }
        const active = (linked?.plans || []).filter(plan => plan.status === "active");
        if (active.length) return openPlanCollect(selected, active, linked);
      }
      accountFirst(selected, target, preset);
    },
    lien() {
      const selected = requireCase();
      if (!selected) return;
      HOF.formModal({
        title: "Haciz Kaydı",
        eyebrow: selected.title,
        intro: "Sistem haczin bir yıl sonraki düşüm tarihini hesaplar ve son 7 gün kala uyarır.",
        fields: [
          { name: "title", label: "Haciz Başlığı", required: true, list: ["Araç haczi", "Taşınmaz Haczi", "Banka haczi", "Maaş haczi", "Menkul haczi"] },
          { name: "placedAt", label: "Konulduğu Tarih", type: "date", required: true },
        ],
        submitLabel: "Haczi Kaydet",
        onSubmit: async data => {
          const result = await HOF.api(caseUrl(selected.key, "liens"), { method: "POST", body: data });
          HOF.toast(`Haciz kaydedildi. Düşüm tarihi: ${HOF.formatDate(result.expiresAt)}`, { type: "success" });
          afterCaseChange();
          refreshBadges();
        },
      });
    },
    // onSaved(id): yalnız Görevler penceresi verir (liste yeni görevle yenilenir); kayıt kartı ve Hızlı Arama vermez.
    // fromCard: kaydın kendi kartından; yalnız orada kayda bağlama kutusu işaretli gelir. Görevler penceresi ve Hızlı Arama'da seçili kayıt görevle ilgisiz olabilir.
    async task({ onSaved, fromCard = false } = {}) {
      if (!HOF.can("tasks.create")) {
        HOF.toast(`Görev atama yalnızca yönetici ve ${HOF.roleLabels.avukat.toLocaleLowerCase("tr-TR")} hesaplarında kullanılabilir.`, { type: "error" });
        return;
      }
      const selected = HOF.selectedCase();
      // Aynı Dosya No iki sekmede olabilir: görev, kartın açıldığı sekmeyle kaydedilir.
      const openTab = HOF.activeTab?.() || "";
      const caseTab = selected ? ((HOF.data?.rows || []).some(row => row.__hofKey === selected.key && row.__sheet === openTab) ? openTab : HOF.tabOfKey(selected.key) || "") : "";
      await loadUsers();
      HOF.formModal({
        title: "Görev Ata",
        eyebrow: selected ? selected.title : "OPERASYON",
        fields: [
          { name: "title", label: "Görev", required: true, maxlength: 300, placeholder: HOF.modules.haciz ? "Örn. haciz yenileme evrakını kontrol et" : "Örn. eksik belgeleri tamamla ve bilgi ver" },
          { name: "assigneeId", label: "Atanacak Kişi", type: "select", options: assigneeOptions(), value: HOF.user.id },
          { name: "dueDate", label: "Son Tarih", type: "date" },
          { name: "priority", label: "Öncelik", type: "select", value: "normal", options: [{ value: "normal", label: "Normal" }, { value: "high", label: "Yüksek" }, { value: "urgent", label: "Acil" }] },
          ...(selected ? [{ name: "linkCase", label: `Görevi "${selected.title}" kaydına bağla`, type: "checkbox", value: fromCard }] : []),
        ],
        submitLabel: "Görevi Ata",
        onSubmit: async data => {
          const person = users.find(user => user.id === data.assigneeId);
          const body = { title: data.title, assigneeId: data.assigneeId, assignee: person?.name || "", dueDate: data.dueDate, priority: data.priority, caseKey: selected && data.linkCase ? selected.key : "", caseTab };
          const saved = await HOF.api("/api/workspace/tasks", { method: "POST", body });
          HOF.toast("Görev atandı.", { type: "success" });
          refreshBadges();
          if (body.caseKey) afterCaseChange();
          onSaved?.(saved.id);
        },
      });
    },
    whatsapp() {
      // 2.5.4 MI-2: kartta ya da Belgeler penceresinde resim tikliyse o resimler hazırlanır; tikli resim yoksa aşağısı eskisi gibi.
      if (pickedImageCount()) return HOF.docShare.open();
      const selected = requireCase();
      if (!selected) return;
      const number = extractPhones(selected.panel.innerText)[0];
      if (!number) return HOF.toast("Bu kayıtta cep telefonu bulunamadı.", { type: "error" });
      openWhatsApp(number);
    },
  };

  // ---------- Tahsilat düzeltme ve silme (v2.0.1) ----------
  // Herkes kendi girdiği tahsilatı; kasa yetkisi olanlar (yönetici, muhasebe) tüm tahsilatları düzeltip silebilir.
  const canEditPayment = item => HOF.can("cash.manage") || (HOF.can("payments.create") && item.actorId === HOF.user?.id);
  const isoDate = value => String(value || "").slice(0, 10);
  const AMOUNT_FORMAT = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const amountText = value => AMOUNT_FORMAT.format(Number(value) || 0);

  function editPayment(item, { title = "", after } = {}) {
    const requestId = HOF.requestId();
    HOF.formModal({
      title: "Tahsilatı Düzelt",
      eyebrow: title || "TAHSİLAT",
      intro: "Düzeltme kasaya da yansır. Eski ve yeni değer işlem kayıtlarında saklanır.",
      fields: [
        { name: "amount", label: "Tutar (₺)", required: true, inputmode: "decimal", value: amountText(item.amount) },
        { name: "date", label: "Tahsilat Tarihi", type: "date", required: true, max: "today", value: isoDate(item.date) },
        HOF.methodField(item.method || "cash", { incoming: true }),
        { name: "note", label: "Açıklama", maxlength: 500, value: item.note ?? item.description ?? "" },
      ],
      submitLabel: "Düzeltmeyi Kaydet",
      onOpen: dialog => {
        // 2.7: düzeltilen tahsilat seçilen hesabın bakiyesinde zaten var (original): "İşlemden Sonra" yeni − eski.
        // 2.2.0 (İz 3.2): POS'lu tahsilatın POS'u, taksit sayısı, provizyonu ve son 4 hanesi satırın POS kaydından gelir.
        if (HOF.bank?.attachPicker) HOF.bank.attachPicker(dialog.querySelector("form"), { methodName: "method", value: item.finRef || "", keepLabel: item.method === "bank" && !item.finRef ? "Atanmamış (Eski Hareket)" : "", pos: { value: item.method === "card" ? item.finRef || "" : "", row: `payments:${item.id}` }, direction: "in", original: item.method === "bank" && item.finRef ? { ref: item.finRef, amount: item.amount, date: isoDate(item.date) } : null });
      },
      onSubmit: async data => {
        const body = { ...data };
        if (HOF.bank?.accountBody) HOF.bank.accountBody(body, data.method);
        else if (data.method !== "bank") delete body.bankAccountId;
        const send = flags => HOF.api(`/api/workspace/payments/${encodeURIComponent(item.id)}`, { method: "PUT", body: { ...body, ...flags }, requestId });
        await (HOF.bank?.withConfirms ? HOF.bank.withConfirms(send) : send({}));
        HOF.toast("Tahsilat düzeltildi.", { type: "success" });
        HOF.emit("payment-saved", { key: item.caseKey || "" });
        after?.();
      },
    });
  }

  async function deletePayment(item, { title = "", after } = {}) {
    const ok = await HOF.confirm({
      title: "Tahsilatı Sil",
      message: `${HOF.formatMoney(item.amount)} tutarındaki tahsilat${title ? ` (${title})` : ""} silinecek ve kasadan düşülecek. Silme işlem kayıtlarında saklanır.`,
      confirmLabel: "Sil",
      danger: true,
    });
    if (!ok) return;
    try {
      const path = `/api/workspace/payments/${encodeURIComponent(item.id)}`;
      const send = flags => HOF.api(flags.negativeOk ? `${path}?negativeOk=1` : path, { method: "DELETE" });
      await (HOF.bank?.withConfirms ? HOF.bank.withConfirms(send) : send({}));
      HOF.toast("Tahsilat silindi.", { type: "success" });
      HOF.emit("payment-saved", { key: item.caseKey || "" });
      after?.();
    } catch (error) {
      HOF.toastError(error);
    }
  }

  // ---------- Kasa (v2.0.1) ----------
  const pad2 = value => String(value).padStart(2, "0");
  const dayText = date => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  const PERIODS = [
    { id: "month", label: "Bu Ay" },
    { id: "last", label: "Geçen Ay" },
    { id: "year", label: "Bu Yıl" },
    { id: "all", label: "Tümü" },
    // "Aralık" aynı zamanda ay adı (December); karışmasın diye "Tarih aralığı".
    { id: "range", label: "Tarih Aralığı" },
  ];
  // "01.09–27.09" (bu yıl içinde), yoksa yıllarıyla "01.09.2025–27.09.2026".
  const rangeText = ({ from, to }) => {
    const short = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
    const full = iso => `${short(iso)}.${iso.slice(0, 4)}`;
    const year = String(new Date().getFullYear());
    if (!from || !to) return "Tarih aralığı";
    return from.startsWith(year) && to.startsWith(year) ? `${short(from)}–${short(to)}` : `${full(from)}–${full(to)}`;
  };
  const periodRange = (id, custom) => {
    const today = new Date();
    if (id === "range") return custom;
    if (id === "month") return { from: dayText(new Date(today.getFullYear(), today.getMonth(), 1)), to: dayText(new Date(today.getFullYear(), today.getMonth() + 1, 0)) };
    if (id === "last") return { from: dayText(new Date(today.getFullYear(), today.getMonth() - 1, 1)), to: dayText(new Date(today.getFullYear(), today.getMonth(), 0)) };
    if (id === "year") return { from: `${today.getFullYear()}-01-01`, to: `${today.getFullYear()}-12-31` };
    return { from: "", to: "" };
  };
  let cashModal = null;
  // v2.0.17 (müşteri): Kasa penceresi YALNIZ NAKİT. Havale/EFT, POS ve kredi kartı hareketleri Raporlar → Banka ve POS
  // Hareketleri'nde; Kasa ile banka arasındaki para geçişi Aktar / Yatır (transfer). Yol seçici kalktı.
  const cashView = { method: "cash" };
  const methodTag = entry => (entry.method && entry.method !== "cash" ? ` · <span class="hof-method-tag is-${esc(entry.method)}">${esc(HOF.methodLabel(entry.method, entry.kind))}</span>` : "");
  const TRANSFER_TITLE = { "to-cash": "Bankadan Kasaya Aktar", "to-bank": "Kasadan Bankaya Yatır" };
  /**
   * Transfer formunun açıklaması: account — banka hesabı tanımlı mı (seçici var mı); none — "Hesapsız (Açılıştan Önce)" seçili (11.10.2026: hareket
   * hiçbir hesaba yazılmaz, Hesabı Atanmamış Eski Hareketler'de kalır; önceden yine "seçilen banka hesabına girer" yazıyordu).
   */
  const transferIntro = (toCash, account, none = false) => {
    const bank = none ? `banka hesabının açılışından önceki hareket olduğu için banka tarafı hiçbir ${toCash ? "hesaptan çıkmaz" : "hesaba girmez"}, Hesabı Atanmamış Eski Hareketler'de kalır` : account ? (toCash ? "seçilen banka hesabından aynı tutar çıkar (Banka → Hareketler)" : "seçilen banka hesabına aynı tutar girer (Banka → Hareketler)") : "banka hesabı tanımlanmadığı için banka tarafı Hesabı Atanmamış Eski Hareketler'e yazılır";
    return toCash ? `Bankadan çekilen nakit Kasa'ya girer; ${bank}.` : `Kasadaki nakit bankaya yatırılır; ${bank}. Nakit Kasa yetmiyorsa program sorar.`;
  };

  // Kasa ↔ Banka transferi: tek işlemde Kasa'da nakit giriş/çıkış + banka tarafında karşı hareket.
  // v2.1.0 Aşama 6: banka tarafının hesabı (Banka Hesabı; tek hesapta gizli, hiç hesap yoksa bugünkü görünüm), istek kimliği (aynı gönderim
  // ikinci kez yazılmaz), Benzer İşlem ve banka hesabının eksi bakiye sorusu (HOF.bank.withConfirms).
  function transferForm(direction, after) {
    const toCash = direction === "to-cash";
    const requestId = HOF.requestId();
    HOF.formModal({
      title: TRANSFER_TITLE[direction] || "Transfer",
      eyebrow: "KASA",
      // m4 (10.10.2026): banka tarafı artık seçilen banka hesabına yazılır (Banka → Hareketler); hesap tanımlanmamışsa Hesabı Atanmamış Eski Hareketler'e.
      // Önceki metin "Raporlar → Banka ve POS Hareketleri" diyordu (banka modülünden önceki yer).
      intro: transferIntro(toCash, true),
      fields: [
        { name: "amount", label: "Tutar (₺)", required: true, inputmode: "decimal", placeholder: "Örn. 5.000,00", autofocus: true },
        { name: "date", label: "Tarih", type: "date", required: true, max: "today", value: dayText(new Date()) },
        { name: "description", label: "Açıklama", maxlength: 300, placeholder: toCash ? "Ör. ATM'den nakit çekildi" : "Ör. Günlük hasılat bankaya" },
      ],
      submitLabel: toCash ? "Kasaya Aktar" : "Bankaya Yatır",
      onOpen: dialog => {
        const form = dialog.querySelector("form");
        // 2.7: seçicide banka hesabının bakiyesi ve tutarın altında Nakit Kasa bakiyesi (Yatır'da Kasa'dan çıkar, Aktar'da girer).
        Promise.resolve(HOF.bank?.attachPicker?.(form, { anchor: form.querySelector('[name="amount"]')?.closest(".hof-field"), label: toCash ? "Çekilen Banka Hesabı" : "Yatırılan Banka Hesabı", direction: toCash ? "out" : "in", cash: toCash ? "in" : "out" }))
          .then(mode => {
            const intro = dialog.querySelector(".hof-modal-text");
            if (intro && mode === "none") intro.textContent = transferIntro(toCash, false);
            // 2.4.3 (keşif A7): hiç banka hesabı yokken aktarım kaydedilmez (önceden onaysız yazılıp "Hesabı Atanmamış Eski Hareketler"e düşüyor,
            // hiçbir toplama girmiyordu). Form "Banka Hesabı Tanımla" yolunu gösterir (yetkisizde "tanımlı değil, yöneticinize başvurun").
            if (mode === "define") {
              if (intro) intro.textContent = `Banka hesabı tanımlı değil. ${toCash ? "Bankadan kasaya aktarım" : "Kasadan bankaya yatırma"} tanımlı bir banka hesabına yazılır; önce aşağıdan banka hesabını tanımlayın, form kapanmaz.`;
              form.querySelector("[data-bank-define-box] .hof-bank-pick-note")?.remove();
            }
          })
          .catch(() => null);
        form.addEventListener("change", event => {
          if (event.target.name !== "bankAccountId") return;
          const intro = dialog.querySelector(".hof-modal-text");
          if (intro) intro.textContent = transferIntro(toCash, true, event.target.value === "none");
        });
        // Tanımlanan hesap seçiciye gelince açıklama hesaplı metne döner.
        form.addEventListener("hof-bank-defined", () => {
          const intro = dialog.querySelector(".hof-modal-text");
          if (intro) intro.textContent = transferIntro(toCash, true);
        });
      },
      onSubmit: async (data, modal) => {
        if (modal?.dialog?.querySelector("form [data-bank-define-box]")) throw new Error("Banka hesabı tanımlı değil. Önce “Banka Hesabı Tanımla” ile hesabı tanımlayın; aktarım o hesaba yazılır.");
        const send = flags => HOF.api("/api/workspace/cash/transfer", { method: "POST", body: { ...data, direction, ...flags }, requestId });
        const result = HOF.bank?.withConfirms ? await HOF.bank.withConfirms(send) : await send({});
        HOF.toast(result?.replayed ? "Bu transfer zaten kaydedildi; ikinci kez yazılmadı." : toCash ? "Bankadan kasaya aktarım yazıldı." : "Kasadan bankaya yatırma yazıldı.", { type: result?.replayed ? "info" : "success" });
        HOF.emit("cash-changed");
        after?.();
      },
    });
  }

  function editCashEntry(entry, kind, after) {
    const incoming = (entry?.kind || kind) === "in";
    const transfer = Boolean(entry?.transferId);
    // v2.0.17: yol seçilmez — Kasa'ya yalnız nakit. Eski (2.0.16 öncesi) nakit dışı kayıt düzeltilirken yolu salt okunur.
    const methodText = transfer ? `Nakit (${entry.kind === "in" ? "bankadan kasaya aktarım" : "kasadan bankaya yatırma"})` : HOF.methodName(entry?.method || "cash", incoming ? "in" : "out");
    // Hakem K3 (plan §3.10/1): istek kimliği form açılışında üretilir; yanıt gecikip yeniden Kaydet'e basılırsa (ya da ağ isteği yinelerse) sunucu
    // ikinci kez yazmaz. Başarılı kayıttan sonra form kapanır; yeni form yeni kimlik alır.
    const requestId = HOF.requestId();
    HOF.formModal({
      title: transfer ? "Transferi Düzelt" : entry ? (incoming ? "Tahsilatı Düzelt" : "Ödemeyi Düzelt") : incoming ? "Kasaya Tahsilat Ekle" : "Kasadan Ödeme Ekle",
      eyebrow: "KASA",
      intro: incoming ? "Bir kayda bağlı olmayan tahsilatlar için (ör. danışmanlık ücreti). Kayda bağlı tahsilatı detay kartındaki Tahsilat düğmesiyle girin; kasaya kendiliğinden düşer." : "Kira, fatura, maaş, masraf gibi kasadan çıkan ödemeler.",
      fields: [
        { name: "amount", label: "Tutar (₺)", required: true, inputmode: "decimal", placeholder: "Örn. 1.250,00", value: entry ? amountText(entry.amount) : "" },
        { name: "date", label: "Tarih", type: "date", required: true, max: "today", value: entry ? isoDate(entry.date) : dayText(new Date()) },
        { name: "description", label: "Açıklama", required: true, maxlength: 300, placeholder: incoming ? "Kimden / ne için" : "Kime / ne için", value: entry?.description || "", list: incoming ? [] : ["Kira", "Elektrik Faturası", "Su faturası", "İnternet", "Maaş", "Kırtasiye", "Vergi", "Masraf", "Bankaya Yatırılan", "Bankadan Çekilen"] },
        { name: "methodLabel", label: incoming ? "Tahsilat Yolu" : "Ödeme Yolu", value: methodText, readonly: true, help: transfer ? "Düzeltme banka tarafındaki karşı hareketi de günceller." : "Kasa'ya yalnız nakit girilir. Havale/EFT ve POS hareketleri cari, fatura, taksit, stok ve çek/senet ekranlarından girilir." },
      ],
      submitLabel: entry ? "Düzeltmeyi Kaydet" : incoming ? "Tahsilatı Ekle" : "Ödemeyi Ekle",
      // v2.1.0 Aşama 6: transferin banka hesabı değiştirilebilir ("Değiştirme" = mevcut hesap; hesabı atanmamış eski transferde tutar ya da tarih
      // değişirse program hesap ister).
      onOpen: dialog => {
        if (!transfer) return;
        const form = dialog.querySelector("form");
        HOF.bank?.attachPicker?.(form, { anchor: form.querySelector('[name="methodLabel"]')?.closest(".hof-field"), keepLabel: "Değiştirme (Mevcut Hesap)", label: "Banka Hesabı" });
      },
      onSubmit: async data => {
        const { methodLabel: _ignored, ...rest } = data;
        // 2.5.0 BİRLEŞİK TUR 2 (iyimser kilit; sunucu lib/row-version.mjs): düzeltmede formun AÇILDIĞI andaki hareketin sürümü (updatedAt; hiç düzeltilmemişse
        // ""; transferde açılan bacağınki — öbür bacaktan yapılan düzeltme bu bacağı da günceller). Arada başka biri düzelttiyse 409 cash-entry-stale: formdaki
        // eski tutar öbür kişinin düzeltmesini sessizce ezmez. İleti formda kalır, Kasa listesi yenilenir; form kendiliğinden yeniden göndermez.
        const body = { ...rest, kind: entry?.kind || kind, ...(entry ? { updatedAt: entry.updatedAt || "" } : {}) };
        let result;
        try {
          if (entry && transfer) result = await HOF.bank.withConfirms(flags => HOF.api(`/api/workspace/cash/${encodeURIComponent(entry.id)}`, { method: "PUT", body: { ...body, ...flags }, requestId }));
          else if (entry) result = await HOF.api(`/api/workspace/cash/${encodeURIComponent(entry.id)}`, { method: "PUT", body, requestId });
          else result = await HOF.api("/api/workspace/cash", { method: "POST", body, requestId });
        } catch (error) {
          if (entry && ((error?.status === 409 && error?.data?.code === "cash-entry-stale") || error?.status === 404)) after?.();
          throw error;
        }
        if (result?.replayed) HOF.toast(`Bu işlem zaten kaydedildi${result.no ? ` (${result.no})` : ""}; ikinci kez yazılmadı.`, { type: "info" });
        else HOF.toast(entry ? "Kasa hareketi düzeltildi." : incoming ? "Tahsilat kasaya eklendi." : "Ödeme kasaya işlendi.", { type: "success" });
        HOF.emit("cash-changed");
        after?.();
      },
    });
  }

  // Kasa açılışı / devir (2.2.0 İz 1.3): Kasa'ya devreden nakit bir kez girilir, buradan düzeltilir; yalnız yönetici. Gelir değildir (Ana
  // Defter'de açılış ve devir bakiyeleri, banka hesabı açılışı gibi). Tarihi Kasa'nın ilk hareketinin günü ya da öncesi.
  async function cashOpeningForm(after) {
    let state;
    try {
      state = await HOF.api("/api/workspace/cash/opening");
    } catch (error) {
      HOF.toastError(error);
      return;
    }
    const current = state.opening;
    const first = state.firstMovement || "";
    const requestId = HOF.requestId();
    HOF.formModal({
      title: current ? "Kasa Açılış Bakiyesini Düzelt" : "Kasa Açılış Bakiyesi",
      eyebrow: "KASA",
      intro: `Programa başlarken kasada bulunan (devreden) nakit. Bir kez girilir; yanlışsa buradan düzeltilir. Gelir sayılmaz, açılış ve devir bakiyesi olarak yazılır.${first ? ` Tarihi Kasa'nın ilk hareketinin günü (${HOF.formatDate(first)}) ya da öncesi olmalıdır.` : ""}`,
      fields: [
        { name: "amount", label: "Tutar (₺)", required: true, inputmode: "decimal", placeholder: "Örn. 25.000,00", value: current ? amountText(current.amount) : "", autofocus: true },
        { name: "date", label: "Tarih", type: "date", required: true, max: "today", value: current ? isoDate(current.date) : first ? isoDate(first) : dayText(new Date()) },
      ],
      submitLabel: current ? "Düzeltmeyi Kaydet" : "Açılışı Kaydet",
      onSubmit: async data => {
        // 2.5.0 BİRLEŞİK TUR 3 (YAN-A; iyimser kilit, sunucu lib/row-version.mjs): formun AÇILDIĞI andaki açılış — kimliği ("" = açılış yoktu) ve sürümü (updatedAt;
        // hiç düzeltilmemişse ""). Arada başka yönetici açılışı girdiyse, düzelttiyse ya da sildiyse 409 cash-opening-stale: formdaki eski tutar / tarih öbür kişinin
        // kaydını sessizce ezmez. İleti formda kalır, Kasa listesi yenilenir; form kendiliğinden yeniden göndermez (formu kapatıp yeniden açınca güncel açılış gelir).
        const body = { ...data, openingId: current?.id || "", updatedAt: current ? current.updatedAt || "" : "" };
        let result;
        try {
          result = await HOF.api("/api/workspace/cash/opening", { method: "POST", body, requestId });
        } catch (error) {
          if (error?.status === 409 && error?.data?.code === "cash-opening-stale") after?.();
          throw error;
        }
        HOF.toast(result?.unchanged ? "Açılış bakiyesi aynı; değişiklik yok." : current ? "Kasa açılış bakiyesi düzeltildi." : "Kasa açılış bakiyesi kaydedildi.", { type: result?.unchanged ? "info" : "success" });
        HOF.emit("cash-changed");
        after?.();
      },
    });
  }

  async function deleteCashEntry(entry, after) {
    const ok = await HOF.confirm({ title: entry.transferId ? "Transferi Sil" : "Kasa Hareketini Sil", message: entry.transferId ? `${HOF.formatMoney(entry.amount)} tutarındaki transfer (${entry.description}) iki tarafıyla birlikte silinecek: Kasa'daki nakit hareket ve banka tarafındaki karşı hareket. ${HOF.trashHint()}` : `${HOF.formatMoney(entry.amount)} tutarındaki ${entry.kind === "in" ? "tahsilat" : "ödeme"} (${entry.description}) silinecek. Silme işlem kayıtlarında saklanır.`, confirmLabel: "Sil", danger: true });
    if (!ok) return;
    try {
      const path = `/api/workspace/cash/${encodeURIComponent(entry.id)}`;
      const send = flags => HOF.api(flags.negativeOk ? `${path}?negativeOk=1` : path, { method: "DELETE" });
      await (HOF.bank?.withConfirms ? HOF.bank.withConfirms(send) : send({}));
      HOF.toast("Kasa hareketi silindi.", { type: "success" });
      HOF.emit("cash-changed");
      after?.();
    } catch (error) {
      HOF.toastError(error);
    }
  }

  // Kasa dökümü PDF: sunucu hazırlar (Türkçe harfler gömülü yazı tipiyle), tarayıcı dosyayı indirir.
  async function downloadCashPdf(range, invalid, button) {
    if (invalid) return HOF.toast(invalid, { type: "error" });
    button.disabled = true;
    button.classList.add("is-busy");
    try {
      const query = new URLSearchParams({ from: range.from, to: range.to, download: "1", method: "cash" });
      const response = await HOF.nativeFetch(HOF.apiUrl(`/api/workspace/cash.pdf?${query}`), { credentials: "same-origin" });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "PDF hazırlanamadı.");
      }
      const blob = await response.blob();
      const header = response.headers.get("content-disposition") || "";
      const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)?.[1];
      let name = "Kasa-dokumu.pdf";
      try {
        name = encoded ? decodeURIComponent(encoded) : /filename="([^"]+)"/i.exec(header)?.[1] || name;
      } catch {
        // ad çözülemezse varsayılan ad kullanılır
      }
      const url = URL.createObjectURL(blob);
      const link = HOF.el("a", { href: url, download: name, hidden: true });
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      HOF.toast(`Kasa dökümü indirildi: ${name}`, { type: "success" });
    } catch (error) {
      HOF.toastError(error);
    } finally {
      button.disabled = false;
      button.classList.remove("is-busy");
    }
  }

  /** gunler ({ from, to }): "Tarih Aralığı" o günlerle açılır (rapor satırındaki Kayda Git); Kasa zaten açıksa o günlerle, en üstte. Verilmezse Bu Ay; açıksa olduğu gibi kalır. */
  function openCash(gunler = null) {
    if (!HOF.can("cash.view")) return HOF.toast(`Kasayı yalnızca yönetici, ${HOF.roleLabels.avukat.toLocaleLowerCase("tr-TR")} ve muhasebe hesapları görebilir.`, { type: "error" });
    const wanted = gunler?.from && gunler?.to ? gunler : null;
    if (cashModal) {
      if (!wanted) return;
      // Pencere yığınında öne almanın yolu yeniden açmaktır; odak, kapanınca basılan düğmeye dönsün diye korunur.
      const pressed = document.activeElement;
      cashModal.modal.close();
      pressed?.focus?.({ preventScroll: true });
    }
    let period = wanted ? "range" : "month";
    let data = null;
    const today = new Date();
    // "Tarih aralığı": ör. 01.09.2026 – 25.09.2026; ilk açılışta bu ayın başından bugüne.
    const custom = wanted ? { from: wanted.from, to: wanted.to } : { from: dayText(new Date(today.getFullYear(), today.getMonth(), 1)), to: dayText(today) };
    const manage = HOF.can("cash.manage");
    const modal = HOF.modal({
      title: "Kasa",
      eyebrow: "OPERASYON",
      size: "wide",
      body: `<div class="hof-kpis hof-cash-kpis" data-kpis></div>
        <div class="hof-cash-bar"><div class="hof-tabs" role="group" aria-label="Dönem">${PERIODS.map(item => `<button type="button" data-period="${item.id}">${item.label}</button>`).join("")}</div>
        <div class="hof-cash-add">${HOF.outputButton({ kind: "pdf", label: "Kasa Dökümü - PDF", tip: "Seçili dönemin nakit kasa hareketlerini PDF olarak indir", attrs: "data-pdf" })}${manage ? `<button type="button" class="hof-button hof-button-small" data-add="in">+ Tahsilat</button><button type="button" class="hof-button hof-button-small hof-button-ghost" data-add="out">− Ödeme</button>${HOF.can("bank.transfer") ? '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-transfer="to-cash" title="Bankadan çekilen nakit kasaya girer">Bankadan Kasaya Aktar</button><button type="button" class="hof-button hof-button-small hof-button-ghost" data-transfer="to-bank" title="Kasadaki nakit bankaya yatırılır">Kasadan Bankaya Yatır</button>' : ""}${HOF.can("tax.manage") ? '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-tax title="Ödenecek vergiyi (KDV, muhtasar, diğer) Kasa\'dan nakit öder; gider değil, 360\'ı kapatır">Vergi Ödemesi</button>' : ""}` : ""}${HOF.can("system.manage") ? '<button type="button" class="hof-button hof-button-small hof-button-ghost" data-opening title="Kasaya devreden nakit; bir kez girilir, buradan düzeltilir">Açılış Bakiyesi</button>' : ""}</div>
        <div class="hof-cash-range" data-range hidden><label><span>Başlangıç</span><input type="date" data-from value="${custom.from}"></label><span aria-hidden="true">–</span><label><span>Bitiş</span><input type="date" data-to value="${custom.to}"></label></div></div>
        <div class="hof-cash-list" data-list><p class="hof-empty">Yükleniyor…</p></div>
        <p class="hof-edit-meta">Kasa'da yalnız nakit hareketler görünür. Havale/EFT, POS ve kredi kartıyla yapılan tahsilat ve ödemeler cari, fatura, taksit, stok ve çek/senet ekranlarından girilir ve Raporlar → Banka ve POS Hareketleri'nde izlenir. Bankayla para geçişi için Bankadan Kasaya Aktar / Kasadan Bankaya Yatır kullanılır. Hareketler eskiden yeniye sıralıdır; en yeni en altta.</p>
        <div class="hof-actions"><button type="button" class="hof-button" data-close>Kapat</button></div>`,
      onClose: () => {
        cashModal = null;
        cashView.method = "cash";
      },
    });
    // Canlı yenileme (v2.0.11): seçili dönem ve tarih aralığı korunur; kullanıcı listeyi yukarı kaydırdıysa yeri de.
    cashModal = { modal, reload: () => load({ keepScroll: true }) };
    const kpis = modal.dialog.querySelector("[data-kpis]");
    const list = modal.dialog.querySelector("[data-list]");
    const row = entry => {
      const payment = entry.source === "payment";
      const plan = entry.source === "plan";
      // Cari ve stok hareketleri (v2.0.6) kendi kartlarından düzeltilir; buradan kart açılır.
      // Çek / senet (v2.0.7): tahsil edilen alınan evrak ve ödenen verilen evrak; evrak kartından geri alınır.
      if (entry.source === "cheque") {
        return `<tr data-kind="${esc(entry.kind)}"><td>${esc(HOF.formatDate(entry.date))}</td><td><b>${esc(entry.description)}</b><small>Çek / senet kartından · ${esc(entry.actorName || "—")}${methodTag(entry)}</small></td><td class="num hof-cash-in">${entry.kind === "in" ? esc(HOF.formatMoney(entry.amount)) : ""}</td><td class="num hof-cash-out">${entry.kind === "out" ? esc(HOF.formatMoney(entry.amount)) : ""}</td><td class="num"><b>${esc(HOF.formatMoney(entry.balance))}</b></td><td class="hof-cash-actions"><button type="button" class="hof-mini" data-cheque="${esc(entry.chequeId)}" title="Çek / senet kartını aç" aria-label="Çek / senet kartını aç">↗</button></td></tr>`;
      }
      // Fatura (v2.0.15): peşin tahsilat / ödeme faturadan gelir; fatura kartından iptal edilir ya da iade kesilir.
      if (entry.source === "invoice") {
        const open = `${HOF.can("invoices.view") ? `<button type="button" class="hof-mini hof-mini-text" data-invoice="${esc(entry.invoiceId)}" title="Faturayı aç">Fatura</button>` : ""}<button type="button" class="hof-mini" data-account="${esc(entry.accountId)}" title="Cari kartını aç" aria-label="Cari kartını aç">↗</button>`;
        return `<tr data-kind="${esc(entry.kind)}"><td>${esc(HOF.formatDate(entry.date))}</td><td><b>${esc(entry.description)}</b><small>Faturadan · ${esc(entry.actorName || "—")}${methodTag(entry)}</small></td><td class="num hof-cash-in">${entry.kind === "in" ? esc(HOF.formatMoney(entry.amount)) : ""}</td><td class="num hof-cash-out">${entry.kind === "out" ? esc(HOF.formatMoney(entry.amount)) : ""}</td><td class="num"><b>${esc(HOF.formatMoney(entry.balance))}</b></td><td class="hof-cash-actions">${open}</td></tr>`;
      }
      if (entry.source === "account" || entry.source === "stock") {
        const account = entry.source === "account";
        const label = account ? `${entry.kind === "in" ? "Cari Tahsilat" : "Cariye Ödeme"} · ${entry.accountName}${entry.description ? ` · ${entry.description}` : ""}` : entry.description;
        const open = account ? `<button type="button" class="hof-mini" data-account="${esc(entry.accountId)}" title="Cari kartını aç" aria-label="Cari kartını aç">↗</button>` : `<button type="button" class="hof-mini" data-stock="${esc(entry.itemId)}" title="Stok kartını aç" aria-label="Stok kartını aç">↗</button>`;
        return `<tr data-kind="${esc(entry.kind)}"><td>${esc(HOF.formatDate(entry.date))}</td><td><b>${esc(label)}</b><small>${account ? "Cari kartından" : "Stok hareketinden"} · ${esc(entry.actorName || "—")}${methodTag(entry)}</small></td><td class="num hof-cash-in">${entry.kind === "in" ? esc(HOF.formatMoney(entry.amount)) : ""}</td><td class="num hof-cash-out">${entry.kind === "out" ? esc(HOF.formatMoney(entry.amount)) : ""}</td><td class="num"><b>${esc(HOF.formatMoney(entry.balance))}</b></td><td class="hof-cash-actions">${open}</td></tr>`;
      }
      const title = payment ? entry.caseTitle || (String(entry.caseKey).startsWith("satir:") ? "" : entry.caseKey) : "";
      const text = payment ? `Tahsilat${title ? ` · ${title}` : ""}${entry.description ? ` · ${entry.description}` : ""}` : plan ? `${entry.kind === "in" ? "Taksit Tahsilatı" : "Taksit Ödemesi / İadesi"}${entry.planName ? ` · ${entry.planName}` : ""}${entry.description ? ` · ${entry.description}` : ""}` : entry.description;
      const origin = payment ? "Detay kartından" : plan ? "Taksit kartından" : entry.transferId ? (entry.kind === "in" ? "Bankadan kasaya aktarım" : "Kasadan bankaya yatırma") : entry.opening ? "Kasa açılışı (devreden nakit)" : entry.kind === "in" ? "Kasaya elle" : "Ödeme";
      // Taksit kartı hareketleri (v2.0.4) kartın kendisinden düzeltilir; buradan kart açılır.
      // 2.4.5 madde 1: eski kayıt tahsilatı (payment) Kasa'dan da düzeltilmez (sunucu 410), yalnız silinir. Vergi Ödemesi de (sunucu 409).
      const actions = plan
        ? !HOF.can("plans.view") ? "" : `<button type="button" class="hof-mini" data-plan="${esc(entry.planId)}" title="Taksit kartını aç" aria-label="Taksit kartını aç">↗</button>`
        : entry.editable ? `${entry.tax ? "" : `${payment ? "" : `<button type="button" class="hof-mini" data-edit="${esc(entry.id)}" title="Düzelt" aria-label="Düzelt">✎</button>`}`}<button type="button" class="hof-mini hof-mini-danger" data-delete="${esc(entry.id)}" title="${entry.tax ? "Sil (Vergi Ödemesi düzeltilmez; silip doğru tutarla yeniden girin)" : "Sil"}" aria-label="Sil">×</button>` : "";
      return `<tr data-kind="${esc(entry.kind)}"><td>${esc(HOF.formatDate(entry.date))}</td><td><b>${esc(text)}</b><small>${esc(origin)} · ${esc(entry.actorName || "—")}${methodTag(entry)}</small></td><td class="num hof-cash-in">${entry.kind === "in" ? esc(HOF.formatMoney(entry.amount)) : ""}</td><td class="num hof-cash-out">${entry.kind === "out" ? esc(HOF.formatMoney(entry.amount)) : ""}</td><td class="num"><b>${esc(HOF.formatMoney(entry.balance))}</b></td><td class="hof-cash-actions">${actions}</td></tr>`;
    };
    const render = () => {
      modal.dialog.querySelectorAll("[data-period]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.period === period)));
      rangeBox.hidden = period !== "range";
      if (!data) return;
      // Göstergelerde dönemin adı; tarih aralığında tarihlerin kendisi (ör. 01.09–27.09).
      const label = period === "range" ? rangeText(custom) : PERIODS.find(item => item.id === period)?.label || "";
      kpis.innerHTML = `<div class="hof-cash-balance ${data.totals.balance < 0 ? "is-late" : ""}" title="Nakit kasanın tüm hareketlerden hesaplanan bakiyesi"><strong>${esc(HOF.formatMoney(data.totals.balance))}</strong><span>Nakit Kasa</span></div><div><strong>${esc(HOF.formatMoney(data.period.in))}</strong><span>Tahsilat · ${esc(label)}</span></div><div><strong>${esc(HOF.formatMoney(data.period.out))}</strong><span>Ödeme · ${esc(label)}</span></div><div><strong>${esc(HOF.formatMoney(data.period.net))}</strong><span>Fark · ${esc(label)}</span></div>`;
      const opening = period !== "all" ? `<tr class="hof-cash-opening"><td></td><td><b>Devreden Kasa</b><small>Dönem başındaki bakiye</small></td><td></td><td></td><td class="num"><b>${esc(HOF.formatMoney(data.opening))}</b></td><td></td></tr>` : "";
      list.innerHTML = data.entries.length || opening
        ? `<table class="hof-table hof-cash-table"><thead><tr><th>Tarih</th><th>Açıklama</th><th class="num">Tahsilat</th><th class="num">Ödeme</th><th class="num">Kasa</th><th></th></tr></thead><tbody>${opening}${data.entries.map(row).join("")}</tbody></table>${data.entries.length ? "" : '<p class="hof-empty">Bu dönemde kasa hareketi yok.</p>'}`
        : '<p class="hof-empty">Henüz kasa hareketi yok. Detay kartında tahsilat girildiğinde ya da yukarıdan tahsilat/ödeme eklendiğinde burada görünür.</p>';
      if (keep == null) list.scrollTop = list.scrollHeight; // en yeni hareket en altta: listeyi oraya kaydır
      else list.scrollTop = keep;
      keep = null;
    };
    const rangeBox = modal.dialog.querySelector("[data-range]");
    const rangeError = () => {
      if (period !== "range") return "";
      if (!custom.from || !custom.to) return "Başlangıç ve bitiş tarihini seçin.";
      if (custom.from > custom.to) return "Başlangıç tarihi bitiş tarihinden sonra olamaz.";
      return "";
    };
    // 2.5.2 BKT-1 (kullanıcı 30.11.2026; komşu taraması): elle yazılırken ara yıllarda (0002, 0020, 0202) Kasa istenmez — tam tarihte, Enter'da ya da kutudan çıkınca.
    HOF.dateEntry(rangeBox, "input[data-from], input[data-to]", input => {
      custom[input.matches("[data-from]") ? "from" : "to"] = input.value;
      load();
    });
    // keep: canlı yenilemede kaydırma yeri (en alttaysa en altta kalır, yeni hareket görünür).
    let keep = null;
    async function load({ keepScroll = false } = {}) {
      keep = keepScroll && list.scrollHeight - list.scrollTop - list.clientHeight > 4 ? list.scrollTop : null;
      const range = periodRange(period, custom);
      const invalid = rangeError();
      if (invalid) {
        list.innerHTML = `<p class="hof-empty">${esc(invalid)}</p>`;
        return;
      }
      try {
        data = await HOF.api(`/api/workspace/cash?from=${range.from}&to=${range.to}&method=cash`);
        render();
        // 2.5.2 D5 TUR 2: Kasa'nın dönemi devredilmiş yıla düşerse 'bu dönem arşivde' notu (ortak yardımcı hof-devir.js; devirsiz dosyada hiçbir şey eklemez).
        HOF.devirArsiv?.not(list, { from: range.from || "", to: range.to || "" });
      } catch (error) {
        list.innerHTML = `<p class="hof-empty">${esc(error.message)}</p>`;
      }
    }
    const byId = id => data?.entries.find(entry => entry.id === id);
    const afterChange = () => {
      load();
      refreshActivity();
    };
    modal.dialog.addEventListener("click", event => {
      const target = event.target.closest("button");
      if (!target) return;
      if (target.dataset.transfer) transferForm(target.dataset.transfer, load);
      // 2.4.3 MM3: Kasa'dan nakit Vergi Ödemesi (hof-tax.js).
      else if ("tax" in target.dataset) HOF.taxPayment?.({ way: "cash", onDone: afterChange });
      else if ("opening" in target.dataset) cashOpeningForm(load);
      else if (target.dataset.period) {
        period = target.dataset.period;
        render();
        load();
      } else if ("pdf" in target.dataset) downloadCashPdf(periodRange(period, custom), rangeError(), target);
      else if (target.dataset.add) editCashEntry(null, target.dataset.add, load);
      else if (target.dataset.plan) HOF.plans?.open(target.dataset.plan);
      else if (target.dataset.account) HOF.accounts?.open(target.dataset.account);
      else if (target.dataset.stock) HOF.stock?.open(target.dataset.stock);
      else if (target.dataset.cheque) HOF.cheques?.open({ id: target.dataset.cheque });
      else if (target.dataset.invoice) HOF.invoices?.openDoc(target.dataset.invoice);
      else if (target.dataset.edit) {
        const entry = byId(target.dataset.edit);
        if (!entry) return;
        if (entry.source === "payment") editPayment({ ...entry, note: entry.description }, { title: entry.caseTitle, after: afterChange });
        else if (entry.opening) cashOpeningForm(load);
        else editCashEntry(entry, entry.kind, load);
      } else if (target.dataset.delete) {
        const entry = byId(target.dataset.delete);
        if (!entry) return;
        if (entry.source === "payment") deletePayment(entry, { title: entry.caseTitle, after: afterChange });
        else deleteCashEntry(entry, load);
      } else if ("close" in target.dataset) modal.close();
    });
    render();
    load();
  }

  // ---------- Operasyon pencereleri ----------
  // Görevin bağlı olduğu kayıt (2.5.5 E13): Dosya No'suz kaydın iç kodu ("satir:…", "case-…") yazılmaz, kayıt açık tablodaysa etiketi yazılır ve kayda gidilir.
  // Görevin sayfası ve sekmesi (task.place; 2.5.7) kayıtlıysa düğme o sayfadaki kaydı açar; sayfa silinmişse düğme yerine bu yazılır.
  // F4: sayfası yazılmamış eski görevde aynı Dosya No başka yerde başka kişinin olabilir. Dosya No'lu eski görevde düğme yalnız tek çalışma sayfası varken ve o sayfada numara tek
  // satırdaysa çizilir (recordsByKey).
  const taskRecord = (task, records, singlePage) => {
    if (!task.caseKey) return "";
    const own = /^(?:satir:|case-)/.test(task.caseKey);
    const place = task.place;
    const foreign = Boolean(place) && place.session !== HOF.datasetKey;
    const row = foreign ? null : place?.tab ? (HOF.data?.rows || []).find(item => item.__hofKey === task.caseKey && String(item.__sheet || "") === place.tab) : records.get(task.caseKey);
    const opens = place ? !place.deleted && !place.missing && (foreign ? HOF.sessions.pages().some(page => page.key === place.session) : Boolean(row)) : Boolean(row) && (own || singlePage);
    // Kişinin adı yalnız görevin kaydı kesinse; yoksa Dosya No: sayfası yazılmamış ya da başka sekmeye geçmiş (place.from; Kayda Git de sorar) numara bugün başka kişinin olabilir.
    const sure = own || (opens && place && !place.from);
    const name = (row && sure && HOF.plans?.recordLabel?.(row)) || (own ? "" : task.caseKey);
    const go = opens ? ` <button type="button" class="hof-link-button" data-go="${esc(task.caseKey)}"${place ? ` data-go-page="${esc(place.session)}" data-go-tab="${esc(place.tab || "")}" data-go-from="${esc(place.from || "")}"` : ""}>Kayda Git</button>` : "";
    return ` · ${esc(HOF.vocab.record)}${name ? ` ${esc(name)}` : ""}${place?.deleted ? " · sayfası silinmiş" : go}`;
  };
  /** Anahtar → açık tablodaki satırı; anahtar birden çok satırdaysa (çok sekmeli Excel) null. */
  const recordsByKey = rows => {
    const out = new Map();
    for (const row of rows) out.set(row.__hofKey, out.has(row.__hofKey) ? null : row);
    return out;
  };
  // Tek çalışma sayfası mı? Liste henüz okunmadıysa okunması beklenir; okunamazsa "tek" sayılmaz.
  const hasSinglePage = async () => {
    try {
      if (!HOF.sessions.pages().length) await HOF.sessions.load();
      return HOF.sessions.pages().length === 1;
    } catch {
      return false;
    }
  };
  async function openTasks(initial = "mine", { focus = "" } = {}) {
    let view = initial;
    // Herkesin görevlerini yalnızca avukat ve yönetici görür; diğerleri kendi görevlerini (sunucu da süzer).
    const everyone = HOF.can("tasks.viewAll");
    const creates = HOF.can("tasks.create");
    const tabs = everyone
      ? '<button type="button" data-view="mine">Bana Atananlar</button><button type="button" data-view="open">Tüm Açık Görevler</button><button type="button" data-view="completed">Tamamlananlar</button>'
      : `<button type="button" data-view="mine">Açık Görevlerim</button>${creates ? '<button type="button" data-view="given">Verdiğim Görevler</button>' : ""}<button type="button" data-view="completed">Tamamladıklarım</button>`;
    const modal = HOF.modal({ title: "Görevler", eyebrow: "OPERASYON", size: "wide", body: `<div class="hof-tabs hof-task-bar"><div class="hof-task-views" role="group" aria-label="Görev filtresi">${tabs}</div>${creates ? '<button type="button" data-new>+ Görev Ata</button>' : ""}</div><div class="hof-list" data-list><p class="hof-empty">Yükleniyor…</p></div><div class="hof-actions"><button type="button" class="hof-button" data-close>Kapat</button></div>` });
    const list = modal.dialog.querySelector("[data-list]");
    let opening = false;
    const render = async () => {
      modal.dialog.querySelectorAll("[data-view]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.view === view)));
      list.innerHTML = '<p class="hof-empty">Yükleniyor…</p>';
      try {
        const query = view === "mine" ? "status=open&mine=1" : view === "given" ? "status=open&given=1" : `status=${view}`;
        const [tasks, singlePage] = await Promise.all([HOF.api(`/api/workspace/tasks?${query}`), hasSinglePage()]);
        const records = recordsByKey(HOF.data?.rows || []);
        list.innerHTML = tasks.length
          ? tasks.map(task => `<article class="hof-list-item${task.status === "open" && task.priority !== "normal" ? ` is-${esc(task.priority)}` : ""}${focus && task.id === focus ? " is-highlight" : ""}"${focus && task.id === focus ? ' data-task-focus="1"' : ""}><header><b>${task.status === "open" && task.priority === "urgent" ? '<span class="hof-urgent-mark" aria-hidden="true">!</span>' : ""}${esc(task.title)}</b><span class="hof-chip ${task.priority !== "normal" ? `hof-chip-${esc(task.priority)}` : ""}">${esc(priorityLabel[task.priority] || task.priority)}</span></header><small>${esc(task.assignee)}${task.dueDate ? ` · son tarih ${esc(HOF.formatDate(task.dueDate))}` : ""}${taskRecord(task, records, singlePage)} · ${esc(task.actorName)} tarafından</small>${task.status === "open" && HOF.can("tasks.complete") ? `<div class="hof-actions"><button type="button" class="hof-button hof-button-small" data-complete="${esc(task.id)}">Tamamlandı</button></div>` : task.completedAt ? `<small>✓ ${esc(task.completedByName || "")} · ${esc(HOF.formatDateTime(task.completedAt))}</small>` : ""}</article>`).join("")
          : `<p class="hof-empty">${view === "mine" ? "Size atanmış açık görev yok." : "Görev bulunmuyor."}</p>`;
        // Kayıt detay kartındaki "Kayda Git" (eleştirmen E13): ilgili görev vurgulanır ve görünür alana getirilir.
        list.querySelector("[data-task-focus]")?.scrollIntoView?.({ block: "center" });
      } catch (error) {
        list.innerHTML = `<p class="hof-empty">${esc(error.message)}</p>`;
      }
    };
    modal.dialog.addEventListener("click", async event => {
      const target = event.target.closest("button");
      if (!target) return;
      if (target.dataset.view) {
        view = target.dataset.view;
        render();
      } else if (target.dataset.go) {
        modal.close();
        const { go, goPage, goTab, goFrom } = target.dataset;
        if (goPage && goPage !== HOF.datasetKey) HOF.sessions?.select?.(goPage, { reveal: { caseKey: go, tab: goTab, from: goFrom, gone: "Görevin sayfası silinmiş." } });
        else HOF.revealRecord?.(go, { tab: goTab || "", from: goFrom || "" });
      } else if (target.dataset.complete) {
        target.disabled = true;
        try {
          await HOF.api(`/api/workspace/tasks/${encodeURIComponent(target.dataset.complete)}/complete`, { method: "POST" });
          HOF.toast("Görev tamamlandı.", { type: "success" });
          refreshBadges();
          HOF.emit("task-completed", target.dataset.complete);
          render();
        } catch (error) {
          HOF.toastError(error);
          target.disabled = false;
        }
      } else if ("new" in target.dataset) {
        // Form listenin üstünde açılır (2.5.4); kaydedince liste yeni görevi vurgulayarak yenilenir, Vazgeç / Esc listeye döner.
        if (opening) return;
        opening = true;
        actions
          .task({
            onSaved: id => {
              focus = id;
              view = everyone ? "open" : "given";
              render();
            },
          })
          .finally(() => (opening = false));
      } else if ("close" in target.dataset) modal.close();
    });
    render();
  }

  // Eski "Mesajlar" penceresinin yerini sağdan açılan sohbet paneli aldı (hof-chat.js).
  const openMessages = () => HOF.chat?.open();

  // Personel Performans Özeti (görev, not, telefon, tahsilat, işlem): reports.view. Personel Özlük yetkisi olan (staff.view) Personel Raporu'nu
  // çalışan kartlarıyla açar (hof-staff.js); performans orada "Performans Özeti" sekmesidir.
  async function performanceHtml() {
    const result = await HOF.api("/api/workspace/reports");
    const rows = result.report.map(item => `<tr><td>${esc(item.userName)}<br><small>${esc(item.roleLabel || HOF.roleLabels[item.role] || item.role)}</small></td><td class="num">${item.tasksCompleted}</td><td class="num">${item.notes}</td><td class="num">${item.calls}</td><td class="num">${esc(HOF.formatMoney(item.collections))}</td><td class="num">${item.dataEntries}</td></tr>`).join("");
    return `<div class="hof-kpis"><div><strong>${result.totals.tasks}</strong><span>Toplam Görev</span></div><div><strong>${result.totals.completedTasks}</strong><span>Tamamlanan</span></div><div><strong>${result.totals.notes}</strong><span>Not</span></div><div><strong>${esc(HOF.formatMoney(result.totals.payments))}</strong><span>Tahsilat</span></div></div><div style="overflow:auto"><table class="hof-table"><thead><tr><th>Personel</th><th>Görev</th><th>Not</th><th>Telefon</th><th>Tahsilat</th><th>İşlem</th></tr></thead><tbody>${rows || '<tr><td colspan="6">Henüz işlem yok.</td></tr>'}</tbody></table></div><p class="hof-edit-meta">Oluşturulma: ${esc(HOF.formatDateTime(result.generatedAt))}</p>`;
  }

  async function openReports() {
    if (HOF.can("staff.view") && HOF.staff) return HOF.staff.open({ performance: HOF.can("reports.view") ? performanceHtml : null });
    try {
      HOF.modal({ title: "Personel Performans Özeti", eyebrow: "RAPOR", size: "wide", body: await performanceHtml() });
    } catch (error) {
      HOF.toastError(error);
    }
  }

  async function openLiens() {
    try {
      const result = await HOF.api("/api/workspace/liens?days=30");
      const urgent = result.upcoming.filter(item => new Date(item.expiresAt).getTime() - Date.now() <= 7 * 86_400_000);
      const list = result.upcoming.map(item => {
        const days = Math.max(0, Math.ceil((new Date(item.expiresAt).getTime() - Date.now()) / 86_400_000));
        return `<article class="hof-list-item ${days <= 7 ? "is-highlight" : ""}"><header><b>${esc(item.title)} · ${esc(item.caseKey)}</b><span class="hof-chip ${days <= 7 ? "hof-chip-urgent" : "hof-chip-high"}">${days} gün</span></header><small>Düşüm: ${esc(HOF.formatDate(item.expiresAt))} · kaydı giren ${esc(item.actorName || "—")}</small></article>`;
      }).join("");
      HOF.modal({ title: "Yaklaşan Haciz Düşümleri", eyebrow: "UYARI", body: `<div class="hof-alert">Bir yılını dolduracak aktif hacizler. ${urgent.length ? `${urgent.length} haciz 7 gün içinde düşüyor.` : "Önümüzdeki 7 gün içinde düşecek haciz yok."}</div><div class="hof-list">${list || '<p class="hof-empty">Önümüzdeki 30 gün içinde düşecek haciz yok.</p>'}</div>` });
    } catch (error) {
      HOF.toastError(error);
    }
  }

  function openProfile() {
    HOF.formModal({
      title: "Profilim",
      eyebrow: HOF.user.roleLabel || HOF.roleLabels[HOF.user.role] || HOF.user.role,
      intro: "Bu ad not, tahsilat, görev ve mesaj kayıtlarında görünür. Rolünüzü yalnızca yönetici değiştirebilir.",
      fields: [{ name: "name", label: "Ad Soyad", required: true, value: HOF.user.name, maxlength: 120 }],
      submitLabel: "Kaydet",
      onSubmit: async data => {
        const result = await HOF.api("/api/workspace/profile", { method: "POST", body: data });
        HOF.user.name = result.name;
        renderUser();
        HOF.toast("Profiliniz güncellendi.", { type: "success" });
      },
    });
  }

  // ---------- Kenar çubuğu ----------
  // 2.5.6: yeni ana ekranda kalemin karakteri yerine çizgi simge (rengi hof-home.css'te, data-action'a göre); ad sığmazsa "…" ile kısalır, tamamı ipucunda.
  const svg = paths => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const SIDE_SVG = {
    tasks: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="m8.2 12.2 2.7 2.7 5-5.5"/>',
    messages: '<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-7l-4.5 3.6V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5Z"/><path d="M8 9h8M8 12h5"/>',
    accounts: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3.2 19c.5-3.4 2.9-5 5.8-5s5.3 1.6 5.8 5"/><path d="M15.6 5.5a3.2 3.2 0 0 1 0 6M17.4 14.3c2 .7 3.1 2.3 3.4 4.7"/>',
    cash: '<rect x="3" y="6.5" width="18" height="12" rx="2.2"/><circle cx="12" cy="12.5" r="2.7"/><path d="M6.5 10v.01M17.5 15v.01"/>',
    stock: '<path d="M12 3.6 20 8v8.4l-8 4.4-8-4.4V8Z"/><path d="M4.2 8.1 12 12.4l7.8-4.3M12 12.4v8.2"/>',
    invoices: '<path d="M6 3.8h12v16.6l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3Z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
    cheques: '<rect x="3" y="6.5" width="18" height="11.5" rx="2"/><path d="M6.2 10.3h6.6M6.2 14.3h3.6"/><path d="m13 14.9 1.5-2.5 1.5 1.7 1.9-1.9"/>',
    plans: '<rect x="3.8" y="5.2" width="16.4" height="15" rx="2.4"/><path d="M3.8 10h16.4M8.2 3.4v3.4M15.8 3.4v3.4"/><path d="M8 13.7h.01M12 13.7h.01M16 13.7h.01M8 16.9h.01M12 16.9h.01"/>',
    bank: '<path d="M4 9.3 12 4.5l8 4.8v1.3H4Z"/><path d="M6.3 10.6V17M10.1 10.6V17M13.9 10.6V17M17.7 10.6V17M4 19.6h16"/>',
    offers: '<path d="M12.4 3.8h7.8v7.8l-8.6 8.6-7.8-7.8Z"/><path d="M16 8h.01"/>',
    liens: '<path d="M12 4.3 21 19.5H3Z"/><path d="M12 10v4.3M12 16.9v.01"/>',
    analytics: '<path d="M4 4.5v15h16"/><path d="M8.4 16v-4.5M12.4 16V8M16.4 16V9.7"/>',
    reports: '<rect x="3.2" y="5.5" width="17.6" height="13.5" rx="2.3"/><circle cx="8.8" cy="10.8" r="1.9"/><path d="M5.9 15.7c.4-1.6 1.5-2.3 2.9-2.3s2.5.7 2.9 2.3M14.4 10h3.5M14.4 13.6h3.5"/>',
    table: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 9.8h17M9 9.8V19M3.5 14.4h17"/>',
    guide: '<path d="M12 6.4C10.2 5 7.6 4.6 4 4.8v13c3.6-.2 6.2.2 8 1.6 1.8-1.4 4.4-1.8 8-1.6v-13c-3.6-.2-6.2.2-8 1.6Z"/><path d="M12 6.4v13"/>',
  };
  HOF.sideIcon = action => (SIDE_SVG[action] ? svg(SIDE_SVG[action]) : "");
  const sideItem = (action, icon, label, badge = "", requires = "") => `<button type="button" class="hof-side-item" data-action="${action}" ${requires ? `data-requires="${requires}"` : ""}${HOF.home ? ` title="${label}"` : ""}><span class="hof-side-icon" aria-hidden="true">${HOF.home ? HOF.sideIcon(action) : icon}</span><span class="hof-side-text">${label}</span><span class="hof-badge ${badge === "warn" ? "hof-badge-warn" : ""}" data-badge="${action}"></span></button>`;
  // Operasyon merkezi düğmeleri. Adları yönetici kartın köşesindeki kalemle değiştirebilir (ofis geneli, v2.0.1).
  const SIDE_ITEMS = [
    { action: "tasks", icon: "✓", key: "side.tasks", label: () => "Görevler" },
    { action: "messages", icon: "✉", key: "side.messages", label: () => "Mesajlar" },
    // 2.5.4 (müşteri, EK-6): "Görev Ata" menüden kalktı; Görevler penceresinin içindedir (Hızlı Arama'da ayrı kaydı var).
    // v2.0.15 (müşteri): "Yeni Kayıt" menüden kalktı; tablo başlığında "Dışa Aktar"ın yanında (hof-export.js).
    // Finans düğmeleri alt alta ve müşterinin istediği sırayla (02.10.2026): Cari, Kasa, Stok, Fatura, Çek / Senet, Taksitler.
    // Cari ve Stok (v2.0.6): müşteri/tedarikçi kartları (taksitler cariye bağlı) ve Kasa mantığıyla stok.
    { action: "accounts", icon: "☰", key: "side.accounts", label: () => "Cari", requires: "accounts.view" },
    { action: "cash", icon: "₺", key: "side.cash", label: () => "Kasa", requires: "cash.view" },
    { action: "stock", icon: "▦", key: "side.stock", label: () => "Stok", requires: "stock.view", badge: "warn" },
    // Fatura (v2.0.15): satış, alış, iade, serbest meslek makbuzu; rozet = vadesi geçmiş satış faturası sayısı.
    { action: "invoices", icon: "≡", key: "side.invoices", label: () => "Fatura", requires: "invoices.view", badge: "warn" },
    // Çek / Senet (v2.0.7): alınan portföy ve verilen evrak; rozet = vadesi geçen ve bugün vadesi gelen açık evrak.
    { action: "cheques", icon: "✎", key: "side.cheques", label: () => "Çek / Senet", requires: "cheques.view", badge: "warn" },
    // Taksitler (v2.0.4): grup › alt grup, taksit kartı, tahsilat, gecikme uyarısı (hof-plans.js).
    { action: "plans", icon: "▤", key: "side.plans", label: () => "Taksitler", requires: "plans.view", badge: "warn" },
    // Banka (v2.1.0, kullanıcı kararı: Taksitler'in hemen altında): hesaplar, açılış, Kurulum Sihirbazı, Ayarlar (hof-bank.js); rozet =
    // Hesabı Belirsiz Yeni Hareketler (eski sürümün yazdığı, hesabı belli olmayan banka hareketi).
    { action: "bank", icon: "▣", key: "side.bank", label: () => "Banka", requires: "bank.view", badge: "warn" },
    // Teklif (2.5.8, kullanıcı kararı: Banka'nın hemen altında): teklif ve siparişler (hof-teklif.js); Fatura penceresinin üstünden de açılır.
    { action: "offers", icon: "▥", key: "side.offers", label: () => "Teklif", requires: "offers.view", keywords: ["Teklifler", "Fiyat Teklifi", "Proforma"] },
    { action: "liens", icon: "!", key: "side.liens", label: () => "Haciz Uyarıları", badge: "warn", module: "haciz" },
    // Raporlar (v2.0.9): ANLIK DURUM'daki "Rapor Al" ile aynı pencere (Cari ekstre, Vade takip, Nakit akış, Çek/Senet,
    // modül raporları, Tablo raporları). Rapor yetkisi ya da kişiye verilen ANLIK DURUM yetkisiyle görünür.
    { action: "analytics", icon: "▤", key: "side.analytics", label: () => "Raporlar", requires: "reports.any" },
    // Personel Raporu: performans özeti (reports.view) ya da Personel Özlük (staff.view, 2.4.4; varsayılan yalnız yönetici) yetkisiyle görünür.
    { action: "reports", icon: "↗", key: "side.reports", label: () => "Personel Raporu", requires: "reports.staff" },
    { action: "guide", icon: "?", key: "side.guide", label: () => "Kullanım Kılavuzu" },
  ];
  const sideTitle = () => HOF.uiLabel?.("side.title", "OPERASYON MERKEZİ") || "OPERASYON MERKEZİ";
  const sideLabel = item => HOF.uiLabel?.(item.key, item.label()) || item.label();
  // 2.3.0 İz 5.5 Hızlı Arama (hof-palette.js): Operasyon Merkezi düğmeleri SIDE_ITEMS'tan (yöneticinin verdiği adla; varsayılan ad eş
  // ad olarak aranır), tablo başlığındaki Yeni Kayıt, kenar çubuğundaki Ayarlar ve Yönetim panelinin sekmeleri (admin.html; yetkiye göre).
  const ADMIN_SECTIONS = [
    ["users", "Kullanıcılar ve Yetkiler", "users.manage"],
    ["backups", "Yedekler", "system.manage"],
    ["audit", "Değişiklik Geçmişi", "audit.view"],
    // 2.4.3 (uzman UX7): Silinenler yönetim panelindedir; panel yalnız yöneticiye açılır (silme yetkisi olan ikinci rol "Bu sayfa
    // yöneticiler içindir" sayfasına düşüyordu).
    ["trash", "Silinenler", "users.manage"],
    ["companies", "Şirketler", "system.manage"],
    ["system", "Sistem Ayarları", "system.manage"],
    ["license", "Lisans", "license.manage"],
  ];
  HOF.search?.register(() => [
    ...SIDE_ITEMS.filter(item => (!item.module || HOF.modules[item.module]) && (!item.requires || (item.requires === "reports.staff" ? HOF.can("reports.view") || HOF.can("staff.view") : HOF.can(item.requires)))).map(item => ({
      group: "Sayfa",
      label: sideLabel(item),
      path: item.action === "guide" ? "PDF" : "",
      keywords: [item.label(), ...(item.keywords || []), item.action === "analytics" ? "Rapor Merkezi" : "", item.action === "liens" ? "Haciz Düşümü" : ""],
      run: () => document.querySelector(`#hof-sidecard [data-action="${item.action}"]`)?.click(),
    })),
    ...(HOF.can("tasks.create") ? [{ group: "İşlem", create: { order: 100, icon: "tasks" }, label: "Görev Ata", path: "Görevler", keywords: ["Yeni Görev"], run: () => actions.task() }] : []),
    ...(document.getElementById("hof-toolbar-new") && HOF.can("records.create") ? [{ group: "İşlem", create: { order: 10, icon: "table" }, label: "Yeni Kayıt", path: "Tablo", keywords: ["Kişi Ekle", "Satır Ekle"], run: () => document.getElementById("hof-toolbar-new")?.click() }] : []),
    ...(document.getElementById("hof-side-settings") ? [{ group: "Ayar", label: "Ayarlar", path: "Veri Kaynağı ve Görünüm", keywords: ["Excel", "Google Sheets", "Sektör", "Eşitleme"], run: () => document.getElementById("hof-side-settings")?.click() }] : []),
    ...ADMIN_SECTIONS.filter(([, , permission]) => HOF.can(permission)).map(([tab, label]) => ({ group: "Ayar", label, path: "Yönetim", keywords: ["Yönetim Paneli"], run: () => window.location.assign(`/admin.html#${tab}`) })),
  ]);
  const PENCIL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';

  function renderSideLabels() {
    const card = document.getElementById("hof-sidecard");
    if (!card) return;
    const title = card.querySelector(".hof-sidecard-label");
    if (title && title.textContent !== sideTitle()) title.textContent = sideTitle();
    for (const item of SIDE_ITEMS) {
      const text = card.querySelector(`[data-action="${item.action}"] .hof-side-text`);
      const value = sideLabel(item);
      if (text && text.textContent !== value) text.textContent = value;
      if (text && HOF.home && text.parentNode.title !== value) text.parentNode.title = value;
    }
    paintSideHead(card);
  }
  // 2.5.6: başlığın yeni ekranda yeri yok; ofis onu DEĞİŞTİRMİŞSE markanın çizgisi altında tek satır görünür. Alt başlığın tamamı ipucundadır.
  function paintSideHead(card = document.getElementById("hof-sidecard")) {
    if (!HOF.home) return;
    if (card) {
      const title = sideTitle();
      const named = title !== "OPERASYON MERKEZİ";
      if (card.classList.contains("has-title") !== named) card.classList.toggle("has-title", named);
      const label = named ? title : "Operasyon Merkezi";
      if (card.getAttribute("aria-label") !== label) card.setAttribute("aria-label", label);
      card.querySelector(".hof-sidecard-label")?.setAttribute("title", label);
    }
    const subtitle = document.querySelector(".sidebar .brand-subtitle");
    const text = subtitle?.textContent.trim() || "";
    if (subtitle && subtitle.title !== text) subtitle.title = text;
  }

  // Kalem: kartın başlığı ve düğme adları tek pencerede. Boş bırakılan ya da varsayılana eşit alan varsayılana döner.
  function openSideEditor() {
    if (!HOF.can("profile.manage")) return;
    const items = SIDE_ITEMS.filter(item => !item.module || HOF.modules[item.module]);
    const rows = [{ key: "side.title", label: "Kartın Başlığı", fallback: "OPERASYON MERKEZİ" }, ...items.map(item => ({ key: item.key, label: item.label(), fallback: item.label(), icon: item.icon }))];
    const current = HOF.profile?.()?.labels || {};
    const modal = HOF.formModal({
      title: "Operasyon Merkezini Düzenle",
      eyebrow: "GÖRÜNÜM",
      size: "wide",
      intro: "Düğmelerin adlarını ofisinize göre değiştirin (ör. <b>Kasa</b> yerine <b>Vezne</b>). Değişiklik tüm bilgisayarlarda görünür; boş bırakılan ad varsayılana döner.",
      fields: rows.map((row, index) => ({
        name: `l${index}`,
        label: row.icon ? `${row.icon}  ${row.fallback}` : row.label,
        value: current[row.key] || "",
        placeholder: row.fallback,
        maxlength: row.key === "side.title" ? 40 : 32,
        autofocus: index === 1,
      })),
      extraHtml: '<div class="hof-side-editor-reset"><button type="button" class="hof-button hof-button-small hof-button-ghost" data-reset-all>Tümünü Varsayılana Döndür</button></div>',
      submitLabel: "Adları Kaydet",
      onSubmit: async data => {
        const labels = {};
        rows.forEach((row, index) => {
          const value = String(data[`l${index}`] || "").replace(/\s+/g, " ").trim();
          const normalized = value.toLocaleLowerCase("tr-TR") === row.fallback.toLocaleLowerCase("tr-TR") ? "" : value;
          if ((current[row.key] || "") !== normalized) labels[row.key] = normalized;
        });
        if (!Object.keys(labels).length) return;
        const next = await HOF.api("/api/workspace/labels/batch", { method: "PUT", body: { labels } });
        HOF.applyProfile?.(next);
        renderSideLabels();
        HOF.toast("Operasyon merkezi güncellendi; tüm bilgisayarlarda görünür.", { type: "success" });
      },
    });
    modal.dialog.classList.add("hof-side-editor");
    modal.dialog.querySelector("[data-reset-all]")?.addEventListener("click", () => {
      modal.dialog.querySelectorAll('.hof-form input[name^="l"]').forEach(input => (input.value = ""));
      modal.dialog.querySelector('.hof-form input[name^="l"]')?.focus();
    });
  }

  function renderUser() {
    const target = document.querySelector("#hof-sidecard .hof-user");
    if (!target || !HOF.user) return;
    if (HOF.home) return renderUserMenu(target);
    target.innerHTML = `<span class="hof-user-avatar" aria-hidden="true">${esc(HOF.initials(HOF.user.name))}</span><span class="hof-user-info"><strong title="${esc(HOF.user.name)}">${esc(HOF.user.name)}</strong><span>${esc(HOF.user.roleLabel || HOF.roleLabels[HOF.user.role] || HOF.user.role)}</span></span><span class="hof-user-menu"><button type="button" data-action="profile">Profil</button><button type="button" data-action="password">Parola</button>${HOF.can("users.manage") ? '<a href="/admin.html">Yönetim</a>' : ""}<button type="button" data-action="logout">Çıkış</button></span>`;
  }

  // 2.5.6: sol menünün altında tek düğme (baş harfler + rol); Profil … Çıkış onun açılan kutusunda. Açık / kapalı sınıfı .hof-user'ın
  // kendisindedir: içi yetki ya da profil değişince yeniden yazılır, Başlarken'i hof-getting-started.js ekler.
  const USER_SVG = {
    profile: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 19.5c.6-3.6 3.4-5.4 7-5.4s6.4 1.8 7 5.4"/>',
    password: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2"/>',
    admin: '<path d="M12 3l7.5 3v5.2c0 4.6-3.1 8-7.5 9.8-4.4-1.8-7.5-5.2-7.5-9.8V6z"/><path d="M9 12l2.2 2.2L15.3 10"/>',
    gettingStarted: '<path d="M5.5 21V4M5.5 4.5h11.8l-2.4 4 2.4 4H5.5"/>',
    logout: '<path d="M10 4.5H5.5v15H10M14.5 8l4 4-4 4M18 12H9.5"/>',
  };
  HOF.userIcon = action => svg(USER_SVG[action] || "");
  let userMenu = null;
  function renderUserMenu(target) {
    const name = esc(HOF.user.name);
    const role = esc(HOF.user.roleLabel || HOF.roleLabels[HOF.user.role] || HOF.user.role);
    const avatar = `<span class="hof-user-avatar" aria-hidden="true">${esc(HOF.initials(HOF.user.name))}</span>`;
    const entry = (action, label) => `<button type="button" role="menuitem" data-action="${action}">${HOF.userIcon(action)}${label}</button>`;
    HOF.swap(
      target,
      `<button type="button" class="hof-user-toggle" data-menu-toggle aria-haspopup="menu" aria-expanded="${Boolean(userMenu?.isOpen())}" aria-controls="hof-user-menu" aria-label="${role}: ${name}, Kullanıcı Menüsü" title="${name}">${avatar}<span class="hof-user-role">${role}</span></button>
      <div class="hof-user-panel"><div class="hof-user-card">${avatar}<span class="hof-user-info"><strong title="${name}">${name}</strong><span>${role}</span></span></div>
      <div class="hof-user-menu" id="hof-user-menu" role="menu" aria-label="Kullanıcı Menüsü">${entry("profile", "Profil")}${entry("password", "Parola")}${HOF.can("users.manage") ? `<a href="/admin.html" role="menuitem">${HOF.userIcon("admin")}Yönetim</a>` : ""}${entry("logout", "Çıkış")}</div></div>`,
    );
    userMenu ||= HOF.popupMenu?.(target, { items: ".hof-user-menu > *" });
  }

  // ---------- Üst satırda tarih ve saat (2.5.6): "28 Aralık 2026 Pazartesi, 10:24" ----------
  // Dakika başında yazılır; bilgisayar uyanınca ya da sekmeye dönülünce de yenilenir. Kap data-hof-ui: yazmak ortak gözlemciyi uyandırmaz.
  let clockNode = null;
  function paintClock() {
    const now = new Date();
    const format = options => new Intl.DateTimeFormat("tr-TR", options).format(now);
    const parts = [format({ day: "numeric", month: "long", year: "numeric" }), `${format({ weekday: "long" })}, ${format({ hour: "2-digit", minute: "2-digit" })}`];
    parts.forEach((text, index) => {
      if (clockNode.children[index].textContent !== text) clockNode.children[index].textContent = text;
    });
  }
  function installClock() {
    const slot = HOF.home?.slot("top-date");
    if (!slot || clockNode?.parentNode === slot) return;
    if (!clockNode) {
      clockNode = HOF.el("p", { class: "hof-home-clock" }, "<span></span> <span></span>");
      const tick = () => {
        paintClock();
        setTimeout(tick, 60_000 - (Date.now() % 60_000) + 40);
      };
      tick();
      document.addEventListener("visibilitychange", () => document.hidden || paintClock());
      window.addEventListener("focus", paintClock);
    }
    slot.append(clockNode);
  }

  function installSidebar() {
    if (!HOF.user || document.getElementById("hof-sidecard")) return;
    const sidebar = document.querySelector(".sidebar");
    if (!sidebar) return;
    const head = `<div class="hof-sidecard-head"><p class="hof-sidecard-label">${esc(sideTitle())}</p><button type="button" class="hof-sidecard-edit" data-action="editSide" data-requires="profile.manage" title="Düğme adlarını değiştir" aria-label="Operasyon merkezindeki düğme adlarını değiştir">${PENCIL}</button></div>`;
    // 2.5.6: kalem klavye sırasında Görevler'den önce gelmez: başlık DOM'da en sonda, yerini (üstte) CSS verir.
    const card = HOF.el(
      "div",
      { id: "hof-sidecard", class: "hof-sidecard", ...(HOF.home ? { role: "navigation" } : {}) },
      `${HOF.home ? "" : head}
      ${SIDE_ITEMS.map(item => sideItem(item.action, item.icon, esc(sideLabel(item)), item.badge || "", item.requires || "")).join("")}
      <div class="hof-user"></div>${HOF.home ? head : ""}`,
    );
    const bottom = sidebar.querySelector(".sidebar-bottom");
    if (bottom && bottom.parentNode === sidebar) sidebar.insertBefore(card, bottom);
    else sidebar.appendChild(card);
    // Hızlı Arama kutusu kartın hemen üstünde (2.3.0 İz 5.5).
    HOF.search?.mount(card);
    renderUser();
    paintSideHead(card);
    card.addEventListener("click", event => {
      const action = event.target.closest("[data-action]")?.dataset.action;
      if (!action) return;
      if (action === "tasks") openTasks();
      else if (action === "messages") HOF.chat ? HOF.chat.toggle() : openMessages();
      else if (action === "liens") openLiens();
      else if (action === "cash") openCash();
      else if (action === "plans") HOF.plans?.open();
      else if (action === "accounts") HOF.accounts?.open();
      else if (action === "stock") HOF.stock?.open();
      else if (action === "cheques") HOF.cheques?.open();
      else if (action === "bank") HOF.bank?.open();
      else if (action === "offers") HOF.offers?.open({ kind: "offer" });
      else if (action === "invoices") HOF.invoices?.open({ account: {} });
      else if (action === "editSide") openSideEditor();
      else if (action === "guide") window.open("/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf", "_blank", "noopener");
      else if (action === "reports") openReports();
      else if (action === "analytics") HOF.overview?.openReports();
      else if (action === "profile") openProfile();
      else if (action === "password") HOF.changePassword();
      else if (action === "logout") HOF.logout();
    });
    refreshBadges();
  }

  // Bu ekrandaki işlemden sonra rozetler hemen; başka bilgisayardaki değişiklikte en sık 3 sn'de bir (HOF.refresher).
  function refreshBadges() {
    badges.now();
  }
  async function loadBadges() {
    const setBadge = (name, value) => {
      const node = document.querySelector(`[data-badge="${name}"]`);
      if (node) node.textContent = value ? String(value) : "";
    };
    const background = { background: true };
    try {
      const [tasks, liens, plans, cheques, invoices, bank] = await Promise.all([
        HOF.api("/api/workspace/tasks?status=open&mine=1", background),
        HOF.api("/api/workspace/liens?days=7", background),
        HOF.can("plans.view") ? HOF.api("/api/workspace/plans?status=overdue&count=1", background).catch(() => null) : null,
        HOF.can("cheques.view") ? HOF.api("/api/workspace/cheques?status=open&limit=1", background).catch(() => null) : null,
        HOF.can("invoices.view") ? HOF.api("/api/workspace/invoices?tab=sale&pay=overdue&limit=1", background).catch(() => null) : null,
        HOF.can("bank.view") ? HOF.api("/api/workspace/bank/badge?count=1", background).catch(() => null) : null,
      ]);
      // Banka rozeti (v2.1.0): Hesabı Belirsiz Yeni Hareketler ve vadesi gelen Planlı İşlemler sayısı.
      if (bank) setBadge("bank", bank.count);
      // Fatura rozeti (v2.0.15): vadesi geçmiş, tahsil edilmemiş satış faturası sayısı (geçen yıldan devredenler dahil).
      if (invoices) setBadge("invoices", invoices.total + (invoices.carried?.count || 0));
      // Çek / Senet rozeti: vadesi geçmiş ya da bugün vadesi gelen açık evrak sayısı (v2.0.7).
      if (cheques) setBadge("cheques", cheques.summary.in.overdue.count + cheques.summary.in.today.count + cheques.summary.out.overdue.count + cheques.summary.out.today.count);
      setBadge("tasks", tasks.length);
      myTasks = tasks;
      HOF.home?.side.refresh("tasks");
      // Açık acil görev varsa Görevler rozeti kırmızıdır (v2.0.5).
      document.querySelector('[data-badge="tasks"]')?.classList.toggle("hof-badge-danger", tasks.some(task => task.priority === "urgent"));
      setBadge("liens", liens.total);
      // Taksitler rozeti: geciken taksiti olan kart sayısı (v2.0.22: sunucu yalnız sayıyı gönderir — count=1).
      setBadge("plans", plans ? (plans.total ?? plans.plans.length) : 0);
      HOF.emit("badges", { invoices, cheques, plans }); // ana ekranın kutuları aynı yanıtı okur (hof-overview.js)
      HOF.stock?.refreshAlerts?.();
    } catch {
      HOF.emit("badges", {});
      // Rozetler kritik değil; bir sonraki turda yeniden denenir.
      if (myTasks) return;
      tasksUnreadable = true;
      HOF.home?.side.refresh("tasks");
    }
  }
  const badges = HOF.refresher(loadBadges, { delay: 600, gap: 3000 });

  // ---------- Sağ sütunun "Görevler" sekmesi (2.5.6 K14) ----------
  // Bana Atananlar: rozetin zaten okuduğu yanıt (ek istek yok). Satıra basınca Görevler penceresi o görevde açılır; tamamlama orada yapılır.
  let myTasks = null; // null: henüz okunmadı
  let tasksUnreadable = false;
  const taskPriority = { urgent: "Acil", high: "Yüksek" };
  function taskRow(task) {
    const late = task.dueDate && new Date(`${String(task.dueDate).slice(0, 10)}T23:59:59`) < new Date();
    const chip = taskPriority[task.priority] ? `<span class="hof-chip hof-chip-${esc(task.priority)}">${esc(taskPriority[task.priority])}</span>` : "";
    const facts = [task.dueDate ? `Son tarih ${HOF.formatDate(task.dueDate)}` : "", task.actorName ? `${task.actorName} tarafından` : ""].filter(Boolean).join(" · ");
    return `<li><button type="button" class="hof-day-row${late ? " is-overdue" : ""}" data-task-row="${esc(task.id)}" data-day-kind="task" aria-haspopup="dialog">
        <span class="hof-day-icon" aria-hidden="true"></span>
        <span class="hof-day-text"><b>${esc(task.title)}</b><small>${esc(facts)}</small></span>
        <span class="hof-day-side">${chip}</span>
      </button></li>`;
  }
  function tasksHtml() {
    if (!myTasks) return `<p class="hof-day-empty">${tasksUnreadable ? "Görevler okunamadı. Bağlantı gelince kendiliğinden yenilenir." : "Yükleniyor…"}</p>`;
    const all = '<button type="button" class="hof-day-all" data-task-all>Tümünü Aç</button>';
    const list = myTasks.length ? `<ul>${myTasks.map(taskRow).join("")}</ul>` : '<p class="hof-day-empty">Size atanmış açık görev yok.</p>';
    return `<section class="hof-day-group" data-day-group="tasks" aria-label="Bana Atananlar"><h3>Bana Atananlar<span>${myTasks.length}</span>${all}</h3>${list}</section>`;
  }
  HOF.home?.side.register({
    id: "tasks",
    label: "Görevler",
    order: 40,
    count: () => myTasks?.length || "",
    render: panel => {
      if (!panel.hofTasks) {
        panel.hofTasks = true;
        panel.addEventListener("click", event => {
          const row = event.target.closest("[data-task-row]");
          if (row) openTasks("mine", { focus: row.dataset.taskRow });
          else if (event.target.closest("[data-task-all]")) openTasks();
        });
      }
      const html = tasksHtml();
      if (panel.hofHtml === html && panel.firstChild) return;
      panel.hofHtml = html;
      HOF.swap(panel, html);
    },
  });

  // ---------- Detay paneli: işlem düğmeleri ve geçmiş ----------
  const ACTIVITY_ICONS = { note: "✎", phone: "☎", payment: "₺", "plan-entry": "₺", "account-entry": "₺", lien: "⚖", task: "✓" };
  const describe = item => {
    if (item.type === "note") return esc(item.text);
    if (item.type === "phone") return `${esc(item.label)}: ${esc(item.phone)}`;
    if (item.type === "payment") return `${esc(HOF.formatMoney(item.amount))} tahsilat${item.note ? ` · ${esc(item.note)}` : ""} (${esc(HOF.formatDate(item.date))})`;
    // Kayda bağlı taksit kartının hareketi (v2.0.6): Kasa'ya kart üzerinden düşmüştür, burada ayrıca sayılmaz.
    if (item.type === "plan-entry")
      return item.kind === "in"
        ? `${esc(HOF.formatMoney(item.amount))} ${item.opening ? "açılış (devir; Excel'de ödenmiş, Kasa'da yok)" : "taksit tahsilatı"}${item.itemNo ? ` · ${esc(item.itemNo)}. taksit` : ""}${item.note ? ` · ${esc(item.note)}` : ""}${item.receiptNo ? ` · Makbuz No ${esc(item.receiptNo)}` : ""} (${esc(HOF.formatDate(item.date))})`
        : `${esc(HOF.formatMoney(item.amount))} taksit ödemesi / iadesi${item.note ? ` · ${esc(item.note)}` : ""} (${esc(HOF.formatDate(item.date))})`;
    // 2.4.3 (keşif A2): kayda bağlı carinin tahsilat / ödemesi (kayıt kartından girilen tahsilat cari defterine yazılır).
    if (item.type === "account-entry") return `${esc(HOF.formatMoney(item.amount))} ${item.kind === "in" ? "cari tahsilatı" : "cariye ödeme"}${item.method && item.method !== "cash" ? ` (${esc(HOF.methodLabel(item.method, item.kind, { cardRefund: item.cardRefund === true }))})` : ""} · ${item.accountRefNo ? `No ${esc(item.accountRefNo)} ` : ""}${esc(item.accountName || "")}${item.note ? ` · ${esc(item.note)}` : ""}${item.receiptNo ? ` · Makbuz No ${esc(item.receiptNo)}` : ""} (${esc(HOF.formatDate(item.date))})`;
    if (item.type === "lien") return `${esc(item.title)} · düşüm ${esc(HOF.formatDate(item.expiresAt))}`;
    if (item.type === "task") return `${item.priority === "urgent" && item.status !== "completed" ? '<span class="hof-chip hof-chip-urgent">Acil</span> ' : item.priority === "high" && item.status !== "completed" ? '<span class="hof-chip hof-chip-high">Yüksek</span> ' : ""}Görev: ${esc(item.title)} → ${esc(item.assignee)}${item.status === "completed" ? " ✓" : ""}`;
    return "";
  };

  let activityItems = new Map();
  // 2.3.0 İz 5.6 (müşteri talebi 6): geçmişte ilk 3 satır (en yeniler) görünür, "Daha Fazla Göster (n)" tamamını açar; tercih kart
  // kapanınca ya da başka kayıt seçilince sıfırlanır.
  let activityExpanded = false;
  const ACTIVITY_SHOWN = 3;
  // İşlem geçmişindeki düzelt/sil/Kayda Git/Daha Fazla düğmeleri (liste her çizimde yenilendiği için tek dinleyici).
  document.addEventListener("click", event => {
    const button = event.target.closest("#hof-activity [data-edit], #hof-activity [data-delete], #hof-activity [data-goto], #hof-activity [data-more]");
    if (!button) return;
    if (button.dataset.more !== undefined) {
      activityExpanded = true;
      activityKey = "";
      renderActivity();
      return;
    }
    const item = activityItems.get(button.dataset.edit || button.dataset.delete || button.dataset.goto);
    if (!item) return;
    const title = HOF.selectedCase()?.title || "";
    if (button.dataset.goto !== undefined) return gotoActivityRecord(item);
    if (item.type === "payment") {
      if (button.dataset.edit !== undefined) editPayment(item, { title, after: afterCaseChange });
      else deletePayment(item, { title, after: afterCaseChange });
      return;
    }
    if (button.dataset.edit !== undefined) editHistoryItem(item, title);
    else deleteHistoryItem(item, title);
  });
  // Not / telefon / haciz düzeltme ve silme (sunucu: PUT/DELETE /api/workspace/notes|phones|liens/:id; silinen Silinenler'e gider).
  const HISTORY_PATH = { note: "notes", phone: "phones", lien: "liens" };
  const HISTORY_LABEL = { note: "Not", phone: "Telefon", lien: "Haciz" };
  const canEditHistory = item => Boolean(HISTORY_PATH[item.type]) && HOF.can("records.edit") && HOF.can(item.type === "note" ? "notes.write" : item.type === "phone" ? "phones.create" : "liens.create");
  function editHistoryItem(item, title = "") {
    const fields =
      item.type === "note"
        ? [{ name: "note", label: "Not", type: "textarea", required: true, maxlength: 5000, value: item.text || "" }]
        : item.type === "phone"
          ? [
              { name: "phone", label: "Telefon", type: "tel", required: true, inputmode: "tel", value: item.phone || "" },
              { name: "label", label: "Etiket", value: item.label || "", list: ["Cep", "İş", "Ev", "Vekil", "Yakını"] },
            ]
          : [
              { name: "title", label: "Haciz Başlığı", required: true, value: item.title || "", list: ["Araç haczi", "Taşınmaz Haczi", "Banka haczi", "Maaş haczi", "Menkul haczi"] },
              { name: "placedAt", label: "Konulduğu Tarih", type: "date", required: true, value: isoDate(item.placedAt) },
            ];
    HOF.formModal({
      title: `${HISTORY_LABEL[item.type]} Düzelt`,
      eyebrow: title || "İŞLEM GEÇMİŞİ",
      intro: item.type === "lien" ? "Düşüm tarihi konulduğu tarihten bir yıl sonrası olarak yeniden hesaplanır; Haciz Uyarıları buna göre güncellenir." : "",
      fields,
      submitLabel: "Kaydet",
      onSubmit: async data => {
        const result = await HOF.api(`/api/workspace/${HISTORY_PATH[item.type]}/${encodeURIComponent(item.id)}`, { method: "PUT", body: data });
        HOF.toast(item.type === "lien" ? `Haciz düzeltildi. Düşüm tarihi: ${HOF.formatDate(result.expiresAt)}` : `${HISTORY_LABEL[item.type]} düzeltildi.`, { type: "success" });
        afterCaseChange();
        if (item.type === "lien") refreshBadges();
      },
    });
  }
  async function deleteHistoryItem(item, title = "") {
    const what = item.type === "note" ? `“${String(item.text || "").slice(0, 80)}${String(item.text || "").length > 80 ? "…" : ""}” notu` : item.type === "phone" ? `${item.label}: ${item.phone} telefonu` : `“${item.title}” haczi`;
    const ok = await HOF.confirm({
      title: `${HISTORY_LABEL[item.type]} Sil`,
      message: `${what}${title ? ` (${title})` : ""} işlem geçmişinden silinecek. ${HOF.trashHint()} Silme işlem kayıtlarında saklanır.`,
      confirmLabel: "Sil",
      danger: true,
    });
    if (!ok) return;
    try {
      await HOF.api(`/api/workspace/${HISTORY_PATH[item.type]}/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      HOF.toast(`${HISTORY_LABEL[item.type]} silindi.`, { type: "success" });
      afterCaseChange();
      if (item.type === "lien") refreshBadges();
    } catch (error) {
      HOF.toastError(error);
    }
  }
  // Taksit hareketi ve görev kendi modülünde düzenlenir: satırdaki "Kayda Git" kartı / görev listesini açar.
  function gotoActivityRecord(item) {
    if (item.type === "plan-entry") return item.planId && HOF.plans?.open ? HOF.plans.open(item.planId) : HOF.toast("Taksit kartı bulunamadı.", { type: "error" });
    if (item.type === "task") return openTasks(item.status === "completed" ? "completed" : HOF.can("tasks.viewAll") ? "open" : "mine", { focus: item.id });
    if (item.type === "account-entry") return item.accountId && HOF.accounts?.open ? HOF.accounts.open(item.accountId) : HOF.toast("Cari bulunamadı.", { type: "error" });
    return null;
  }

  async function renderActivity() {
    const selected = HOF.selectedCase();
    const panel = HOF.detailPanel();
    let box = document.getElementById("hof-activity");
    if (!selected || !panel) {
      if (box) box.hidden = true;
      activityExpanded = false;
      return;
    }
    if (!box) {
      box = HOF.el("section", { id: "hof-activity", class: "hof-activity", "aria-live": "polite" });
      panel.appendChild(box);
      // 2.5.8 (T3-50): kayıt seçili değilken React kartın alanlarını kaldırır, kayıt seçilince panelin SONUNA ekler (başlık yerinde kalır). Geçmiş yine onların altına iner; Belgeler onu izler (hof-documents.js section).
    } else if (box.parentNode !== panel || box.compareDocumentPosition(panel.querySelector(".dynamic-detail-grid") || box) & Node.DOCUMENT_POSITION_FOLLOWING) panel.appendChild(box);
    box.hidden = false;
    if (activityKey === selected.key) return;
    activityKey = selected.key;
    const request = ++activityRequest;
    // v2.1.0: aynı kaydın geçmişi yeniden yüklenirken (kendi notu, başka bilgisayardaki işlem — canlı olay) eski liste
    // yeni liste gelene kadar yerinde kalır; kutu bir an boşalıp "Yükleniyor…" yazmaz (titreme). Kayıt değişince boşalır.
    if (box.dataset.hofKey !== selected.key) {
      box.innerHTML = '<div class="hof-activity-head"><h3>İşlem Geçmişi</h3></div><p class="hof-empty">Yükleniyor…</p>';
      activityExpanded = false;
    }
    box.dataset.hofKey = selected.key;
    try {
      const result = await HOF.api(caseUrl(selected.key, "activity"));
      if (request !== activityRequest) return;
      // 2.4.4 (E8): kartta Tahsilat düğmesi yok (CSS) → boş geçmiş metni yalnız karttaki düğmeleri sayar.
      const tools = ["not", "telefon", HOF.modules.haciz ? "haciz" : ""].filter(Boolean);
      const toolsText = `${tools.slice(0, -1).join(", ")} veya ${tools[tools.length - 1]}`;
      // Eskiden yeniye (v2.0.1): yeni eklenen işlem en altta. 2.3.0 İz 5.6: ilk 3 satır (en yeniler) görünür; "Daha Fazla Göster (n)"
      // tamamını açar.
      const shown = activityExpanded ? result.items : result.items.slice(-ACTIVITY_SHOWN);
      const hidden = result.items.length - shown.length;
      activityItems = new Map(shown.map(item => [item.id, item]));
      const tool = (attr, id, label, danger = false) => `<button type="button" class="hof-mini${danger ? " hof-mini-danger" : ""}" ${attr}="${esc(id)}" title="${esc(label)}" aria-label="${esc(label)}">${danger ? "×" : "✎"}</button>`;
      const itemActions = item => {
        // 2.4.5 madde 1: eski kayıt tahsilatı düzeltilmez (sunucu 410), yalnız silinir (Silinenler'den geri yüklenir).
        if (item.type === "payment") return canEditPayment(item) ? `<span class="hof-activity-tools">${tool("data-delete", item.id, "Tahsilatı sil", true)}</span>` : "";
        if (HISTORY_PATH[item.type]) return canEditHistory(item) ? `<span class="hof-activity-tools">${tool("data-edit", item.id, `${HISTORY_LABEL[item.type]} düzelt`)}${tool("data-delete", item.id, `${HISTORY_LABEL[item.type]} sil`, true)}</span>` : "";
        // Taksit hareketi ve görev kendi modülünden düzenlenir: "Kayda Git".
        if (item.type === "plan-entry")
          return `<span class="hof-activity-tools">${item.kind === "in" && !item.opening ? `<a class="hof-mini hof-mini-text" href="/api/workspace/plans/${encodeURIComponent(item.planId)}/entries/${encodeURIComponent(item.id)}/makbuz.pdf" target="_blank" rel="noopener" title="Makbuz PDF">Makbuz</a>` : ""}${item.planId && HOF.can("plans.view") ? `<button type="button" class="hof-mini hof-mini-text" data-goto="${esc(item.id)}" title="Taksit kartını aç">Kayda Git</button>` : ""}</span>`;
        if (item.type === "task") return `<span class="hof-activity-tools"><button type="button" class="hof-mini hof-mini-text" data-goto="${esc(item.id)}" title="Görevler listesini aç">Kayda Git</button></span>`;
        // Cari hareketi cari kartından düzeltilir: Makbuz + "Kayda Git" (cari kartı).
        if (item.type === "account-entry")
          return `<span class="hof-activity-tools"><a class="hof-mini hof-mini-text" href="/api/workspace/accounts/${encodeURIComponent(item.accountId)}/entries/${encodeURIComponent(item.id)}/makbuz.pdf" target="_blank" rel="noopener" title="Makbuz PDF">Makbuz</a>${HOF.accounts?.open ? `<button type="button" class="hof-mini hof-mini-text" data-goto="${esc(item.id)}" title="Cari kartını aç">Kayda Git</button>` : ""}</span>`;
        return "";
      };
      const edited = item => (item.updatedAt ? ` · düzeltildi${item.updatedByName ? ` (${esc(item.updatedByName)})` : ""}` : "");
      // Aynı Dosya No başka sayfada başka birinin: eski satırın kime yazıldığı bilinmiyor (S-258-21).
      const unsure = item => (item.unsure ? ` · <span title="Bu Dosya No birden çok sayfada kullanılmış; satırın hangi kişiye yazıldığı bilinmiyor">kime ait olduğu belli değil</span>` : "");
      const more = hidden ? `<p class="hof-activity-more"><button type="button" class="hof-link-button" data-more>Daha Fazla Göster (${hidden})</button></p>` : "";
      box.innerHTML = `<div class="hof-activity-head"><h3>İşlem Geçmişi</h3>${result.paidTotal ? `<span>Toplam Tahsilat ${esc(HOF.formatMoney(result.paidTotal))}</span>` : ""}</div>${result.items.length ? `${more}<ol>${shown.map(item => `<li data-type="${esc(item.type)}" data-id="${esc(item.id)}"${item.type === "task" && item.priority === "urgent" && item.status !== "completed" ? ' data-urgent=""' : ""}><span class="hof-activity-icon" aria-hidden="true">${ACTIVITY_ICONS[item.type] || "•"}</span><span class="hof-activity-main"><b>${describe(item)}</b><small>${esc(item.actorName || "—")} · ${esc(HOF.formatDateTime(item.createdAt))}${edited(item)}${unsure(item)}</small></span>${itemActions(item)}</li>`).join("")}</ol>` : `<p class="hof-empty">Bu kayıtta henüz işlem yok. Yukarıdaki düğmelerle ${toolsText} ekleyebilirsiniz.</p>`}`;
    } catch (error) {
      if (request === activityRequest) box.innerHTML = `<p class="hof-empty">${esc(error.message)}</p>`;
    }
  }

  // 2.5.4 MI-2: tikli resim varken düğme "WhatsApp (N Resim)" yazar.
  const pickedImageCount = () => (HOF.docShare && HOF.documents?.selectedImages ? HOF.documents.selectedImages().length : 0);
  const labelWhatsApp = () => {
    const button = HOF.detailPanel()?.querySelector('.hof-case-actions [data-case-action="whatsapp"]');
    const count = pickedImageCount();
    const label = count ? `WhatsApp (${count} Resim)` : "WhatsApp";
    if (button && button.textContent !== label) button.textContent = label;
    button?.classList.toggle("is-picked", count > 0);
  };
  HOF.on("documents-selection", labelWhatsApp);

  function installDetailActions() {
    const panel = HOF.detailPanel();
    const header = panel?.querySelector(".detail-header");
    if (!header) return;
    let row = panel.querySelector(".hof-case-actions");
    if (!row) {
      row = HOF.el("div", { class: "hof-case-actions", role: "toolbar", "aria-label": "Kayıt işlemleri" }, `<button type="button" class="hof-whatsapp" data-case-action="whatsapp">WhatsApp</button><button type="button" data-case-action="note" data-requires="notes.write">Not</button><button type="button" data-case-action="phone" data-requires="phones.create">Telefon</button><button type="button" data-case-action="task" data-requires="tasks.create">Görev</button><button type="button" data-case-action="lien" data-requires="liens.create">Haciz</button>`);
      row.addEventListener("click", event => {
        const action = event.target.closest("[data-case-action]")?.dataset.caseAction;
        if (action && actions[action]) actions[action](action === "task" ? { fromCard: true } : undefined);
      });
    }
    if (header.nextSibling !== row) header.after(row);
    labelWhatsApp();
  }

  // ---------- Kart Özeti'nin görünüş işaretleri (2.5.6 K16) ----------
  // React'in kartına yalnız öznitelik yazılır, metnine ve düğümlerine dokunulmaz; görünüşü hof-home.css verir. Adın baş harfleri ve kaydın durumu başlıkta,
  // kolon türünün simgesi alanda; Toplam / Ödenen / Kalan üçlüsü ancak üçünün de anlamı kesinse şerit olur. Rakamlar hücrenin kendi yazısıdır.
  const MONEY_NAMES = {
    total: /^(toplam|toplam tutar|genel toplam|toplam bedel|toplam ucret|toplam borc)$/,
    paid: /^(odenen|odenen tutar|toplam odenen|tahsil edilen|tahsil edilen tutar|alinan|alinan tutar)$/,
    rest: /^(kalan|kalan tutar|kalan borc|kalan odeme|kalan bakiye)$/,
  };
  /** Anlamı kesin tutar kolonları: { total, paid, rest }; biri yoksa ya da iki aday varsa null. */
  function moneyColumns(names) {
    const sure = new Set((HOF.insight?.()?.columns || []).filter(item => item.role === "money" && item.kind === "amount" && item.certainty === "kesin" && !item.warning).map(item => item.column));
    const out = {};
    for (const [part, pattern] of Object.entries(MONEY_NAMES)) {
      const found = names.filter(name => sure.has(name) && pattern.test(HOF.fold(name)));
      if (found.length !== 1) return null;
      out[part] = found[0];
    }
    return out;
  }
  // Yalnız çubuğun boyu için: "68.500", "₺1.250,50", "1250.5".
  const amountIn = text => {
    const digits = String(text || "").replace(/[^\d.,-]/g, "");
    const plain = digits.includes(",") ? digits.replace(/\./g, "").replace(",", ".") : /^-?\d{1,3}(\.\d{3})+$/.test(digits) ? digits.replace(/\./g, "") : digits;
    return plain && plain !== "-" ? Number(plain) : NaN;
  };
  const mark = (node, name, value) => {
    if (!node) return;
    if (value) {
      if (node.dataset[name] !== value) node.dataset[name] = value;
    } else if (name in node.dataset) delete node.dataset[name];
  };
  function dressCard() {
    const panel = HOF.home && HOF.selectedCase()?.panel;
    const header = panel?.querySelector(".detail-header");
    const grid = panel?.querySelector(".dynamic-detail-grid");
    if (!header || !grid) return;
    HOF.table?.paintMoney?.(); // şeridin puntosu görünen yazının boyuna göre
    const insight = HOF.insight?.();
    const roles = new Map((insight?.columns || []).map(item => [item.column, item.role]));
    const cells = [...grid.children].map(node => ({ node, column: HOF.columnOf(node.querySelector(".detail-label")), text: node.querySelector(".detail-value")?.textContent.trim() || "" }));
    const title = header.querySelector(".detail-title")?.textContent.trim() || "";
    mark(header, "homeInitials", /^\p{L}/u.test(title) ? HOF.initials(title) : "");
    const status = cells.find(cell => cell.column && cell.column === insight?.primary?.status) || cells.find(cell => roles.get(cell.column) === "status");
    const label = status && /\p{L}/u.test(status.text) && status.text.length <= 24 ? status.text : "";
    mark(header, "homeStatus", label);
    mark(header, "homeTone", label ? HOF.chips?.tone(label) || "" : "");
    const money = moneyColumns(cells.map(cell => cell.column));
    for (const { node, column } of cells) {
      mark(node, "homeRole", roles.get(column) || "text");
      mark(node, "homeMoney", money ? Object.keys(money).find(part => money[part] === column) || "" : "");
    }
    const widest = money ? Math.max(...cells.filter(cell => Object.values(money).includes(cell.column)).map(cell => (cell.node.querySelector(".hof-money-text")?.textContent || cell.text).length)) : 0;
    mark(grid, "homeMoneySize", widest > 10 ? "long" : widest > 8 ? "mid" : "");
    const amount = part => (money ? amountIn(cells.find(cell => cell.column === money[part])?.text) : NaN);
    const [total, paid] = [amount("total"), amount("paid")];
    // Çubuk: ödenenin toplama oranı (0–1). Hiç ödeme yoksa boş çubuk; tutarlardan biri okunamıyorsa çubuk yok.
    const share = total > 0 && paid >= 0 ? Math.min(1, paid / total).toFixed(3) : "";
    mark(grid, "homeMoneyBar", share && (Number(share) ? "paid" : "none"));
    if (grid.style.getPropertyValue("--home-odenen") !== share) grid.style.setProperty("--home-odenen", share);
  }
  HOF.on("insight", dressCard);

  let selectedAtPress = "";
  document.addEventListener("pointerdown", () => (selectedAtPress = HOF.selectedCase()?.key || ""), true);
  // Tablo veya detaydaki telefon hücresine tıklayınca WhatsApp açılır.
  document.addEventListener("click", event => {
    const target = event.target.closest(".dynamic-table td, .dynamic-detail-grid > div");
    if (!target || event.target.closest("button, a, [data-hof-ui]")) return;
    const cell = target.closest("td");
    // Tabloda ilk tıklama satırı seçer; WhatsApp yalnızca zaten seçili olan satırın telefonuna tıklanınca açılır
    // (v2.0.1). Seçim, tıklama başlamadan önceki hâlinden okunur (arayüz seçimi tıklama sırasında günceller).
    if (cell) {
      const row = cell.closest("tr");
      const key = row?.dataset.hofKey || HOF.rowKey?.(row) || "";
      if (!key || selectedAtPress !== key) return;
    }
    const header = cell ? HOF.tableHeaders(cell.closest("table"))[cell.cellIndex] || "" : "";
    const label = HOF.columnOf(target.querySelector?.(".detail-label"));
    if (!/(telefon|tel\b|gsm|cep)/i.test(`${header} ${label}`)) return;
    const number = extractPhones((target.querySelector?.(".detail-value") || target).textContent)[0]; // kartta ham değer: tutarın görünen yazısıyla birleşince numaraya benzer
    if (!number) return;
    event.preventDefault();
    openWhatsApp(number);
    HOF.toast("WhatsApp açılıyor…");
  });

  // Açık dosyanın işlem geçmişini yeniden çeker (başka bir bilgisayar not/işlem eklediğinde).
  function refreshActivity() {
    activityKey = "";
    renderActivity();
    HOF.emit("activity-changed");
  }

  // ---------- Canlı değişiklikler (hof-live.js) ----------
  // Acil görevin kırmızı bildirimi görev tamamlanınca kalkar (uzunu kendiliğinden kapanmaz, tamamlanan görevi acil göstermeyi sürdürüyordu).
  const taskToasts = new Map();
  HOF.on("task-completed", id => {
    taskToasts.get(id)?.remove();
    taskToasts.delete(id);
  });
  HOF.on("live:workspace.changed", change => {
    if (!change) return;
    if (change.kind === "task") {
      refreshBadges();
      // Kişiye kimliğiyle bağlı görevde kimlik, serbest yazılmış görevde ad karşılaştırılır.
      const mine = change.assigneeId ? change.assigneeId === HOF.user?.id : Boolean(change.assignee) && HOF.normalize(change.assignee) === HOF.normalize(HOF.user?.name || "");
      if (mine && change.priority === "urgent") {
        // Acil görev: kırmızı ve uzun süre görünen bildirim (sağ alttaki kırmızı "ACİL GÖREV" uyarısı da gelir).
        taskToasts.set(change.taskId, HOF.toast(`ACİL GÖREV · ${change.actorName || "Bir kullanıcı"} size acil görev atadı: ${change.title || ""}`, { type: "error", action: { label: "Görevler", onClick: () => openTasks("mine") }, timeout: 15000 }));
      } else if (mine) {
        HOF.toast(`${change.actorName || "Bir kullanıcı"} size görev atadı: ${change.title || ""}`, { action: { label: "Görevler", onClick: () => openTasks("mine") }, timeout: 8000 });
      }
    }
    if ((change.kind === "activity" || change.kind === "task") && change.caseKey && HOF.selectedCase()?.key === change.caseKey) refreshActivity();
    // v2.0.22: yalnız bilgi düzeltmesi (cari notu, adresi…) taksit bölümünü ve rozetleri değiştirmez.
    if (change.info) return;
    if (change.kind === "plans" || change.kind === "accounts" || (change.kind === "activity" && change.caseKey && HOF.selectedCase()?.key === change.caseKey)) casePlanSoon();
    if (change.kind === "plans" || change.kind === "cash" || change.kind === "bank") badges();
  });
  HOF.on("plans-changed", refreshBadges);
  // v2.1.0 Aşama 4: banka yazımı (fiş, ters kayıt, planlı işlem) menüdeki Banka rozetini (vadesi gelen planlı işlemler) hemen yeniler.
  HOF.on("bank-changed", refreshBadges);
  // Detay kartındaki taksit bölümü: başka bilgisayardaki değişiklikte birleştirilerek (kayıt seçiliyse) yenilenir.
  const casePlanSoon = HOF.refresher(() => (HOF.selectedCase() ? renderCasePlan(true) : null));
  // v2.0.11: Kasa'ya yazan her kaynak (Kasa, detay kartı tahsilatı, cari, taksit, stok, çek/senet, geri yükleme) değişince
  // açık Kasa penceresi yenilenir — işlem bu ekranda (ör. Kasa'dan açılan çek kartında) ya da başka bilgisayarda yapılmış olsun.
  // v2.0.22: bu ekrandaki işlemde hemen, başka bilgisayardakinde birleştirilerek (en sık 1,5 sn'de bir).
  const cashSoon = HOF.refresher(() => cashModal?.reload());
  HOF.onLedger(["cash", "cheques", "accounts", "plans", "stock"], detail => (detail?.local ? cashSoon.now() : cashSoon()));
  HOF.on("plans-changed", () => renderCasePlan(true));
  HOF.on("accounts-changed", () => renderCasePlan(true));
  HOF.on("payment-saved", detail => {
    if (!detail?.planId) return;
    afterCaseChange();
    renderCasePlan(true);
  });
  HOF.on("live:resync", () => {
    badges();
    refreshActivity();
  });
  // v2.0.10: yönetici bu kişinin rolünü ya da kişiye özel yetkisini değiştirdi → menü, düğmeler ve kartlar yeniden
  // açmadan güncellenir. Başka kullanıcının adı değişti ya da silindi → sohbet listesi yenilenir.
  HOF.on("live:workspace.changed", async change => {
    if (change?.kind === "users") {
      loadUsers();
      return HOF.chat?.refresh?.();
    }
    if (change?.kind !== "permissions") return;
    try {
      const me = await HOF.api("/api/auth/me");
      // 2.5.2 D5 TUR 1: arşiv kipinde yenilenen yetkiler de yalnız okumaya iner (hof-core.js HOF.archivePermissions; arşivsiz sayfada aynen).
      HOF.user = { ...HOF.user, ...me, permissions: HOF.archivePermissions ? HOF.archivePermissions(me.permissions) : me.permissions };
      HOF.applyPermissions?.(HOF.user);
      renderUser();
      HOF.emit("user-changed", HOF.user);
      HOF.toast("Yöneticiniz yetkilerinizi güncelledi; ekranınız buna göre düzenlendi.", { timeout: 6000 });
    } catch {
      // oturum düştüyse giriş ekranı zaten açılır
    }
  });
  // Sektör değişince (bu veya başka bir bilgisayarda) kenar çubuğu ve işlem geçmişi yeni dili kullanır.
  HOF.on("profile", () => {
    renderSideLabels();
    renderUser();
    refreshActivity();
  });

  // Kurtarma anahtarı hatırlatması (v2.0.10): yöneticinin anahtarı yoksa 3 günde bir kısa bildirim; "Oluştur" Yönetim'e götürür.
  // Açık bir pencere (Excel analizi, ön izleme, form) varken hatırlatma çıkmaz: kullanıcının o anki işiyle yarışmaz ve
  // pencerenin altında kalıp sönmez. Pencere kapanana kadar 20 sn arayla (en çok 30 kez) yeniden bakılır.
  async function nudgeRecovery(attempt = 0) {
    if (!HOF.can("users.manage")) return;
    if (document.querySelector(".hof-modal-backdrop.is-visible, .hof-modal")) {
      if (attempt < 30) setTimeout(() => nudgeRecovery(attempt + 1), 20_000);
      return;
    }
    const key = `hof.recovery.nudge.${HOF.user?.id || ""}`;
    try {
      if (Date.now() - Number(localStorage.getItem(key) || 0) < 3 * 86_400_000) return;
    } catch {
      return;
    }
    try {
      const status = await HOF.api("/api/admin/recovery");
      if (status.exists) return;
      localStorage.setItem(key, String(Date.now()));
      HOF.toast("Yönetici parolanızı unutursanız programa kurtarma anahtarıyla girersiniz. Henüz oluşturmadınız.", { timeout: 15000, action: { label: "Oluştur", onClick: () => location.assign("/admin.html#recovery") } });
    } catch {
      // hatırlatma yardımcıdır
    }
  }
  // 2.4.3 (keşif A17): klavyeyle gezen kullanıcı için sayfanın en başında "Tabloya Atla" ve "Menüye Atla" (yalnız odaklanınca görünür);
  // önceden Tab ana alanın üstünden başlıyor, sol menüye ve kayıt tablosuna onlarca duraktan sonra ulaşılıyordu.
  function installSkipLinks() {
    if (document.getElementById("hof-skip")) return;
    const nav = HOF.el("nav", { id: "hof-skip", class: "hof-skip", "aria-label": "Hızlı Geçiş", "data-hof-ui": "" }, '<a href="#" data-skip="table">Tabloya Atla</a><a href="#" data-skip="menu">Menüye Atla</a>');
    nav.addEventListener("click", event => {
      const link = event.target.closest("[data-skip]");
      if (!link) return;
      event.preventDefault();
      const target =
        link.dataset.skip === "menu"
          ? document.querySelector("#hof-sidecard [data-action]") || document.querySelector(".sidebar a, .sidebar button")
          : document.querySelector(".cases-panel .search-field input") || document.querySelector(".dynamic-table tbody tr") || document.querySelector(".dynamic-table");
      if (!target) return;
      if (!target.matches("a, button, input, select, textarea, [tabindex]")) target.tabIndex = -1;
      target.focus();
    });
    document.body.prepend(nav);
  }
  HOF.whenReady(() => {
    loadUsers();
    setTimeout(() => nudgeRecovery(), 6000);
    installSkipLinks();
    HOF.onDom(() => {
      installSidebar();
      installClock();
      paintSideHead();
      installDetailActions();
      dressCard();
      renderActivity();
      renderCasePlan();
    });
    setInterval(() => badges(), 120_000);
  });
  HOF.workspace = { openTasks, openMessages, openReports, performanceHtml, openLiens, openCash, refreshBadges, badgesSoon: () => badges(), refreshActivity, extractPhones, phoneAfterPlus, plainDashes, payment: target => actions.payment(target) };
})();
