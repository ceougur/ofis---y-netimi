# Ortak numara kuralının mutantları: python3 -I mutant.py <küçük kopya> <asıl ağaç>
import io, subprocess, sys
M, K = sys.argv[1], sys.argv[2]
W, S = "client/assets/hof-workspace.js", "server/lib/whatsapp/alici.mjs"
L = [
 ("m1 rakama bitişik + ülke kodu", W, r"/(?:(?<!\d)\+|(?<!\d)(?<!\d[,.:])00)(?=", r"/(?:\+|(?<!\d)(?<!\d[,.:])00)(?="),
 ("m2 boşluklu oda sayısı denetlenmez", W, 'if (match[0] === "+" && notCountryCode(', 'if (false && notCountryCode('),
 ("m3 yeni numara başlangıcı aranmaz", W, "NEXT_PHONE.test(text.slice(group.lastIndex - part[2].length))", "false"),
 ("m4 numaradan sonraki oda sayısı katılır", W, r"(\\d{3,}|\\d{1,2}(?!\\d|\\+\\d(?!\\d)|[^\\S\\r\\n]\\+[^\\S\\r\\n]\\d(?!\\d)))".replace("\\\\", "\\"), r"(\d+)"),
 ("m5 90'ı unutulmuş numara yabancı", W, 'const forgotten = digits.length === 10 && digits[0] === "5" && first.length !== 2;', "const forgotten = false;"),
 ("m6 +53 de Türk cebi", W, 'digits[0] === "5" && first.length !== 2;\n      return', 'digits[0] === "5";\n      return'),
 ("m7 strict yok", W, "const scan = new RegExp(strict ? ", "const scan = new RegExp(false ? "),
 ("m8 enerji sınıfı ülke kodu", W, r": spaced && /\p{L}$/u.test(before)", ": false"),
 ("m9 saat / tutar 00'ı ülke kodu", W, r"(?<!\d)(?<!\d[,.:])00", "00"),
 ("m10 boşluklu tire bitirmez", W, "(dash || NEXT_PHONE", "(false || NEXT_PHONE"),
 ("m11 satır sonunu geçer", W, r"const PHONE_GAP = String.raw`(?:[^\S\r\n]|[().-])*`;", r"const PHONE_GAP = String.raw`(?:\s|[().-])*`;"),
 ("m12 en az 8 hane yok", W, "if (digits.length < 8 || digits.startsWith", "if (digits.startsWith"),
 ("m13 sunucu: on haneli hep Türk", S, 'digits.startsWith("5") && coded[1].length !== 2', 'digits.startsWith("5")'),
 ("m14 sunucu: ülke kodu okunmaz", S, "const coded = COUNTRY_CODED.exec(first);", "const coded = null;"),
]
o = y = 0
for ad, d, a, b in L:
    s = io.open(f"{K}/{d}", encoding="utf-8", newline="").read()
    if s.count(a) != 1: print("UYGULANAMADI", ad, s.count(a)); y += 1; continue
    io.open(f"{M}/{d}", "w", encoding="utf-8", newline="").write(s.replace(a, b))
    r = subprocess.run(["node", "--test", "test/numara-kurali-254.test.mjs"], cwd=M, capture_output=True, text=True)
    ilk = next((l.strip() for l in r.stdout.split("\n") if "error:" in l), "")
    print("ÖLDÜ " if r.returncode else "YAŞADI", ad, "|", ilk[:120]); o += 1 if r.returncode else 0; y += 0 if r.returncode else 1
    io.open(f"{M}/{d}", "w", encoding="utf-8", newline="").write(s)
print(f"mutant {len(L)} · öldü {o} · yaşadı / uygulanamadı {y}")
