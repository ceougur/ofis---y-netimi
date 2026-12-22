# EH-3 denemesi (ürün kodu değil)
import sys
p=sys.argv[1]+"/server/lib/whatsapp/alici.mjs"; s=open(p,encoding="utf-8").read()
a='''  let digits = (String(phone || "").split(/[,;/|\\n]/).find(part => /\\d/.test(part)) || "").replace(/\\D/g, "");
  if (!digits) return { wa: "", valid: false, reason: "Telefon yok" };
  if (digits.startsWith("00")) digits = digits.slice(2);
'''
b='''  const part = String(phone || "").split(/[,;/|\\n]/).find(piece => /\\d/.test(piece)) || "";
  let digits = part.replace(/\\D/g, "");
  if (!digits) return { wa: "", valid: false, reason: "Telefon yok" };
  // "+" ya da "00" ve hemen ardından 1–9: numara ülke koduyla yazılmıştır. Tek istisna 90'ı unutulmuş Türk cebi (+500 111 22 33): 5 ile başlayan tam on hane, ilk öbek iki hane değil (+53 5001 1122 Küba'dır).
  const abroad = /^[^\\d+]*(?:\\+|00)([1-9]\\d*)/.exec(part);
  if (abroad) {
    digits = digits.replace(/^00/, "");
    if (digits.length === 10 && digits.startsWith("5") && abroad[1].length !== 2) digits = `90${digits}`;
    else if (!digits.startsWith("90")) return digits.length >= 8 && digits.length <= 15 ? { wa: digits, valid: true, reason: "" } : { wa: digits, valid: false, reason: "Numara biçimi tanınmadı" };
  } else if (digits.startsWith("00")) digits = digits.slice(2);
'''
assert s.count(a)==1,s.count(a); s=s.replace(a,b); open(p,"w",encoding="utf-8").write(s)
