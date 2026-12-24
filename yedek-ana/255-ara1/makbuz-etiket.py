# Makbuzda uzun etiket tutarın üstüne biniyordu (ekran yürüyüşünde görüldü): etiket kolonu o makbuzun en uzun etiketine göre. Test: PDF'teki yazıların yeri ölçülür.
K='/root/destek-ortam/ana-yk/aday9-255/'
def yaz(ad, degisim):
    t=open(K+ad,encoding='utf-8').read()
    for a,b in degisim:
        assert t.count(a)==1,(ad,t.count(a),a[:90]); t=t.replace(a,b)
    open(K+ad,'w',encoding='utf-8').write(t)
yaz('server/lib/plan-report.mjs',[
 ('  const V = M + P + 84; // değer kolonu\n',
  '  // Değer kolonu: etiketler sığacak kadar sağda ("İade / değersiz ile kapanan" tutarın üstüne biniyordu); kapanan tutarı olmayan makbuz eskisi gibi.\n'
  '  const closed = plan.balanceOnly ? [] : closedOtherwise(plan.totals);\n'
  '  const V = L + Math.max(84, ...closed.map(([label]) => doc.measure(label, "regular", 8) + 10));\n'),
 ('    for (const [label, value] of closedOtherwise(plan.totals)) row(label, tl(value));\n','    for (const [label, value] of closed) row(label, tl(value));\n')])
yaz('test/banka-210-ortak.mjs',[
 ('export function pdfText(buffer) {\n','/** PDF\'in yazıları yerleriyle: [{ text, font, size, x, y }] (pdf-write.mjs her yazıyı kendi konumuyla basar). */\nexport function pdfYazilar(buffer) {\n'),
 ('    for (const [, font, glyphs] of stream(body).matchAll(/\\/(\\w+) [\\d.]+ Tf [^<]*<([0-9A-F]*)> Tj/g)) out.push((glyphs.match(/.{4}/g) || []).map(gid => fonts.get(font)?.get(gid) ?? "?").join(""));\n  }\n  return out.join("\\n");\n}\n',
  '    for (const [, font, size, yer, glyphs] of stream(body).matchAll(/\\/(\\w+) ([\\d.]+) Tf ([^<]*)<([0-9A-F]*)> Tj/g)) {\n'
  '      const [, x, y] = /1 0 0 1 (-?[\\d.]+) (-?[\\d.]+) Tm/.exec(yer) || [];\n'
  '      out.push({ text: (glyphs.match(/.{4}/g) || []).map(gid => fonts.get(font)?.get(gid) ?? "?").join(""), font, size: Number(size), x: Number(x), y: Number(y) });\n'
  '    }\n  }\n  return out;\n}\nexport const pdfText = buffer => pdfYazilar(buffer).map(({ text }) => text).join("\\n");\n')])
yaz('test/kart-kalan-sinir-255.test.mjs',[
 ('import { boot, pdfText } from "./banka-210-ortak.mjs";\n','import { PdfDocument, loadFont } from "../server/lib/pdf-write.mjs";\nimport { boot, pdfText, pdfYazilar } from "./banka-210-ortak.mjs";\n'),
 ('  it("L4 Alacak Yaz, bağsız tahsilat ve alış ayrı göstergelerde", async () => {\n',
  '  // Ekran yürüyüşü (24.12.2026): makbuzda "İade / değersiz ile kapanan" tutarın üstüne biniyor, "Alacak Yaz ile kapanan" tutara bitişik duruyordu (ilki 2.5.4\'te de).\n'
  '  it("makbuz ve Taksit Ekstresi: aynı satırdaki yazılar birbirine binmez (üç kapanış birden, büyük tutar)", async () => {\n'
  '    const font = ad => loadFont(fileURLToPath(new URL(`../server/assets/fonts/LiberationSans-${ad}.ttf`, import.meta.url)));\n'
  '    const olcu = new PdfDocument({ fonts: { regular: font("Regular"), bold: font("Bold") } });\n'
  '    const C = await cari("Yazı yeri");\n'
  '    const id = await yeniBorc(C, 1234567, 12);\n'
  '    await alacakYaz(C, 123456);\n'
  '    await alis(C, 98765);\n'
  '    await stoktanIade(C, 1000);\n'
  '    await p.karttan(C, 345678, ileri(), id);\n'
  '    await bekle(id, [1234567, 345678, 1000, 123456, 98765, 665668], "yazı yeri");\n'
  '    const makbuzNo = (await kartOku(id)).entries.find(row => row.kind === "in").id;\n'
  '    for (const url of [`plans/${id}/entries/${makbuzNo}/makbuz.pdf`, `plans/${id}/ekstre.pdf`]) {\n'
  '      const { status, buffer } = await p.api.raw("GET", p.w(url));\n'
  '      assert.equal(status, 200, url);\n'
  '      const satirlar = Map.groupBy(pdfYazilar(buffer).filter(({ text }) => text.trim()), ({ y }) => y);\n'
  '      assert.ok([...satirlar.values()].flat().some(({ text }) => /^İade \\/ değersiz ile kapanan/.test(text)), `${url}: iade satırı`);\n'
  '      for (const yazilar of satirlar.values()) {\n'
  '        yazilar.sort((a, b) => a.x - b.x);\n'
  '        for (const [sirasi, { text, font: ad, size, x }] of yazilar.slice(0, -1).entries()) {\n'
  '          const anahtar = Object.keys(olcu.fonts).find(key => olcu.fonts[key].resource === ad);\n'
  '          const bosluk = yazilar[sirasi + 1].x - (x + olcu.measure(text, anahtar, size));\n'
  '          assert.ok(bosluk >= 4, `${url}: "${text}" ile "${yazilar[sirasi + 1].text}" arası ${bosluk.toFixed(1)}`);\n'
  '        }\n'
  '      }\n'
  '    }\n'
  '  });\n'
  '  it("L4 Alacak Yaz, bağsız tahsilat ve alış ayrı göstergelerde", async () => {\n')])
t=open(K+'test/kart-kalan-sinir-255.test.mjs',encoding='utf-8').read()
if 'fileURLToPath' not in t.split('describe(')[0]:
    t=t.replace('import { after, before, describe, it } from "node:test";\n','import { after, before, describe, it } from "node:test";\nimport { fileURLToPath } from "node:url";\n',1)
    open(K+'test/kart-kalan-sinir-255.test.mjs','w',encoding='utf-8').write(t)
print('tamam')
