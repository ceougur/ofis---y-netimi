// 2.5.4 EH-3 (eski hata; 2.5.2'de de var): toplu WhatsApp'ın numara kuralı, ülke koduyla yazılmış yurt dışı numarayı ya başka birinin Türk numarasına çeviriyor
// (+53 5001 1122 → 905350011122) ya da geçersiz sayıp listeden düşürüyordu (+47 912 34 567). Beklenen numaralar elle yazıldı: "+" ya da "00"dan sonraki rakamlar
// aynen; 90'ı unutulmuş Türk cebi (+500 111 22 33) bugünkü gibi Türk numarası kalır. Numaralar uydurmadır.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { e164Of, waNumber } from "../server/lib/whatsapp/alici.mjs";
import { startWa, URLS } from "./whatsapp-248-ortak.mjs";

const TURK = "905001112233";
const valid = (text, digits) => {
  assert.deepEqual(waNumber(text), { wa: digits, valid: true, reason: "" }, text);
  assert.deepEqual(e164Of(text), { e164: `+${digits}`, valid: true, reason: "" }, text);
};

describe("2.5.4 EH-3 — ülke koduyla yazılmış numara", () => {
  it("yurt dışı numara rakamı rakamına okunur; başkasının Türk numarasına dönüşmez, geçersiz sayılmaz", () => {
    valid("+53 5001 1122", "5350011122"); // Küba: 5 ile başlayan on hane, ilk öbek iki hane
    valid("0053 5001 1122", "5350011122");
    valid("+53 5 123 45 67", "5351234567");
    valid("(+53) 5001 1122", "5350011122");
    valid("+47 912 34 567", "4791234567"); // Norveç, Danimarka, Peru, Şili, İzlanda: on ya da on bir hane
    valid("0047 912 34 567", "4791234567");
    valid("+47-912-34-567", "4791234567");
    valid("Tel: +47 912 34 567", "4791234567");
    valid("+45 20 12 34 56", "4520123456");
    valid("+51 987 654 321", "51987654321");
    valid("+56 9 8765 4321", "56987654321");
    valid("+354 612 3456", "3546123456");
    valid("+290 22345", "29022345"); // en kısa ülke kodlu numara: sekiz hane (Saint Helena)
    valid("+500 22345", "50022345"); // Falkland: 5 ile başlar ama on hane değil, 90'ı unutulmuş Türk cebi sayılmaz
  });

  it("90'ı unutulmuş Türk cebi Türk numarası kalır (artı ya da 00 yazılmış olsa da)", () => {
    for (const text of ["+500 111 22 33", "+5001112233", "+(500) 111 22 33", "+5 001 112 233", "+0500 111 22 33", "00500 111 22 33"]) valid(text, TURK);
    for (const text of ["+90 500 111 22 33", "+905001112233", "0090 500 111 22 33", "90 500 111 22 33", "0500 111 22 33", "500 111 22 33", "0 (500) 111 22 33"]) valid(text, TURK);
  });

  it("öbür yazılışlar bugünkü gibi: iki numaralı hücrede ilki, sabit hat, eksik hane, boş", () => {
    valid("0500 111 22 33 / +49 1512 3456789", TURK); // ikincinin artısı birinciye sayılmaz
    valid("+44 7500 123456 / 0500 111 22 33", "447500123456");
    valid("+44 (0)7500 123456 / 0500 111 22 33", "447500123456"); // 2.5.5 E5
    valid("+90 (0) 500 111 22 33", TURK);
    valid("Tel: +49 (0) 1512 3456789", "4915123456789");
    valid("+49 1512 3456789", "4915123456789");
    valid("4915123456789", "4915123456789");
    valid("+1 (505) 123-4567", "15051234567");
    for (const text of ["0212 555 44 33", "+90 212 555 44 33"]) {
      assert.deepEqual(waNumber(text), { wa: "902125554433", valid: false, reason: "Sabit hat (WhatsApp cep numarası değil)" }, text);
      assert.equal(e164Of(text).e164, "+902125554433", text);
    }
    for (const [text, wa, reason] of [
      ["0500 111 22", "9050011122", "Numara eksik ya da fazla haneli"],
      ["+90 500 111 22", "9050011122", "Numara eksik ya da fazla haneli"],
      ["", "", "Telefon yok"],
      ["+", "", "Telefon yok"],
      ["+12 345", "12345", "Numara biçimi tanınmadı"],
      ["+1234567", "1234567", "Numara biçimi tanınmadı"],
      ["+1234567890123456", "1234567890123456", "Numara biçimi tanınmadı"],
      ["912 34 567", "91234567", "Numara biçimi tanınmadı"],
    ]) {
      assert.deepEqual(waNumber(text), { wa, valid: false, reason }, text || "(boş)");
      assert.deepEqual(e164Of(text), { e164: "", valid: false, reason }, text || "(boş)");
    }
  });
});

describe("2.5.4 EH-3 — gönderim uçtan uca (sahte Meta)", () => {
  it("elle gönderim listesi ve otomatik kuyruk iletiyi kişinin kendi numarasına yollar", async () => {
    const ctx = await startWa();
    try {
      const people = [
        ["Küba Müşterisi", "+53 5001 1122", "5350011122"],
        ["Norveç Müşterisi", "+47 912 34 567", "4791234567"],
        ["Kodu Unutan", "+500 111 22 33", TURK],
        ["Türk Müşteri", "0500 444 55 66", "905004445566"],
      ];
      const ids = [];
      for (const [name, phone] of people) ids.push((await ctx.account(name, phone, 800)).id);

      const targets = await ctx.api.post("/api/workspace/whatsapp/targets", { ids, preset: "thisMonth" });
      assert.equal(targets.status, 200, JSON.stringify(targets.data));
      const listed = new Map(targets.data.data.recipients.map(item => [item.id, item]));
      assert.deepEqual(ids.map(id => [listed.get(id)?.valid, listed.get(id)?.wa]), people.map(([, , digits]) => [true, digits]));

      const batch = await ctx.batch({ kind: "statement", ids, preset: "thisMonth" });
      assert.equal(batch.status, 200, JSON.stringify(batch.data));
      // Eski sürümün açtığı, gönderimi bekleyen iş: numara o günkü yanlış okunuşla yazılı. Gönderim anında karttan yeniden okunur, ileti yabancıya gitmez.
      ctx.store.run("UPDATE wa_jobs SET phone_e164 = '+905350011122' WHERE account_id = ?", ids[0]);
      await ctx.drain();
      assert.deepEqual(ctx.messages().map(item => `+${String(item.to).replace(/^\+/, "")}`).sort(), people.map(([, , digits]) => `+${digits}`).sort());
      assert.deepEqual((await ctx.jobs(batch.data.data.batch.id)).map(job => job.phone).sort(), people.map(([, , digits]) => `+${digits}`).sort());
    } finally {
      await ctx.close();
    }
  });

  it("'Kendime Deneme Gönder' yurt dışı numarayla da çalışır", async () => {
    const ctx = await startWa();
    try {
      const res = await ctx.api.post(`${URLS.conn}/self-test`, { to: "+47 912 34 567" });
      assert.equal(res.status, 200, JSON.stringify(res.data));
      assert.deepEqual(ctx.messageRequests().map(item => String(item.body?.to).replace(/^\+/, "")), ["4791234567"]);
    } finally {
      await ctx.close();
    }
  });
});
