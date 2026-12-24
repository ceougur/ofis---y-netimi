# Dar yol (fren sorusunun önerisi): S-255-19 kolaylığı çıkar (2.5.4 metinleri ve reddi), S-255-7 düzeltmesi kalır (yalnız kilidin kestiği kısım). Kök: çalışma klasörü. TABAN etiketi: t255-taban.
import subprocess,re
def oku(p): return open(p,encoding='utf-8',newline='').read()
def yaz(p,s): open(p,'w',encoding='utf-8',newline='').write(s)
def taban(p): return subprocess.run(['git','show','t255-taban:'+p],capture_output=True,check=True).stdout.decode('utf-8')
def d(p,e,y,n=1):
    s=oku(p); assert s.count(e)==n,(p,s.count(e),e[:110]); yaz(p,s.replace(e,y))
def satir(kaynak,parca):
    r=[l for l in kaynak.split('\n') if parca in l]; assert len(r)==1,(parca,len(r)); return r[0]
# 1. çekirdek
Q='server/lib/obligation-queue.mjs'; s=oku(Q)
i=s.index('  // Bağın faturaya yazamadığı kısım (kuruş): tahsilatta tamamı'); j=s.index('  const mine = net.items.filter(',i)
s=s[:i]+'  // Kilidin faturaya yazdırmadığı kısım (kuruş; S-255-7 = A). Faturanın açığını aşan kısım burada YOK: 2.5.4\'teki gibi 120\'de kalır, normal borç yetmiyorsa kayıt reddedilir (S181 = B).\n'+s[j:]
i=s.find('  const bonded = net.items.reduce(')
if i>=0: s=s[:i]+s[s.index('\n',i)+1:]
s=re.sub(r"  out\.loose = .*\n","  out.lockCut = total(item => item.lockCut);\n",s,count=1)
s=re.sub(r"amount: satırın tutarı; loose: bağının(\s*\n \* )faturaya yazamadığı ve bağsız para gibi sıradaki borca giden kısmı;", lambda m: "amount: satırın tutarı; lockCut: kilidin"+m.group(1)+"faturaya yazdırmadığı ve bağsız para gibi sıradaki borca giden kısmı;", s, count=1)
assert 'out.loose' not in s and 'loose: bağının' not in s, 'loose kaldı'; yaz(Q,s)
D='server/lib/bank/doubtful.mjs'; s=oku(D)
i=s.index('    // Bağın faturaya yazamadığı kısım 120\'de kalır (S181 = B;'); j=s.index('    const sum = rows =>',i)
s=s[:i]+'''    // Kilidin faturaya yazdırmadığı kısım (S-255-7 = A; kilitsiz eşiyle aynı sonuç) önce carinin normal borcundan, yetmezse EKSİK kadarı en eski açık kayıttan düşer (kaydın kalanını aşmaz).
    // Önceden 120 eksiye düşüyor, şüpheli tutar geri çıkıyordu. Faturayı aşan kısım bu kurala girmez: 2.5.4'te yazılmış kayıt aynı kalır.
'''+s[j:]
assert s.count('held.loose || 0')==1; s=s.replace('held.loose || 0','held.lockCut || 0'); yaz(D,s)
# 2. metinler 2.5.4'teki gibi
A='server/routes/accounts.mjs'; t=taban(A)
s=oku(A)
for parca in ["tahsilatın ${tl(roundMoney(shareMinor / 100))}'si","İletinin ilk yarısı: bağlı tahsilatta 120'ye düşecek KISIM"]:
    s=s.replace(satir(s,parca),satir(t,parca))
yeni=satir(s,'"tahsilat carinin borcundan fazla"'); eski=[l for l in t.split('\n') if 'fazlası şüpheli alacaktan düşmek zorunda. Tutarı ${tl(most)}' in l]; assert len(eski)==1
s=s.replace(yeni,eski[0]); x=satir(s,'const debtMinor = room.roomMinor + room.openMinor'); s=s.replace(x+'\n',''); assert 'debtMinor' not in s; yaz(A,s)
I='server/routes/invoices.mjs'; t=taban(I); s=oku(I)
for parca in ['artık şüpheli alacaktan düşüyor (faturayla bağı kalktı;','şu an normal cari hesaba işli (cari şüpheli alacakta;']:
    s=s.replace(satir(s,parca),satir(t,parca))
yaz(I,s)
H='client/assets/hof-accounts.js'
d(H,' Carinin şüpheli dışı borcu yetmezse tahsilatın kalan kısmı da şüpheli alacaktan düşer.','')
# 3. testler: iki dosya 2.5.4 hâline
for p in ['test/supheli-degersiz-m2t3-251.test.mjs','test/supheli-kuyruk-defter-250.test.mjs']: yaz(p,taban(p))
T='test/bagli-fazla-tahsilat-255.test.mjs'; s=oku(T)
i=s.index('import assert from'); s='''// 2.5.5 — ŞÜPHELİ MÜŞTERİDE FATURAYI AŞAN BAĞLI TAHSİLAT 2.5.4'TEKİ GİBİDİR (S181 = B): aşan kısım carinin normal borcundan (120) düşer; normal borç yetmiyorsa kayıt alınmaz ve ne yapılacağı yazılır.
// "Kayıt alınsın, fazlası öbür faturadan düşsün" kolaylığı (S-255-19) bu sürümden ÇIKTI: 2.5.4'te yazılmış, tarihi geriye alınmış tahsilatın şüpheli tutarını değiştiriyordu (500 → 300; Değersiz yazılmışsa Mutabakat
// kırmızı). Kilidin faturaya yazdırmadığı kısım (S-255-7) test/devir-gecmis-255.test.mjs P24 / P25'te. Beklenen sayılar ELLE; fatura Kalan'ları kuyruktan, 128 kayıtlardan, 120 = bakiye − 128.
// DERS 59: aşan kısmı şüpheliden düşen kod → RET hücreleri (200) ve 2.5.4 verisinin 'geriye tarihli' carileri (300, Mutabakat kırmızı) · normal borcu tahsilatın GÜNÜNDEN ölçen → yine onlar.
'''+s[i:]
s=s.replace('describe("2.5.5 — şüpheli müşteride faturayı aşan bağlı tahsilat (S-255-19 = A)"','describe("2.5.5 — şüpheli müşteride faturayı aşan bağlı tahsilat (S181 = B, 2.5.4\'teki gibi)"')
# KABUL'den çıkan hücreler RET'e
cik=['1 — ','2 — ','3 — ','5 — ','6 — ','10 — ','11 — ','9 — ']
satirlar=s.split('\n'); tut=[]; asan=[]
for l in satirlar:
    m=re.match(r'  "(\d+ — )',l)
    (asan if m and m.group(1) in cik else tut).append(l)
s='\n'.join(tut)
s=s.replace('const RET = {','''// Son adımı 2.5.4'teki gibi reddedilenler: ad → [adımlar, son adımdan önceki hâl, önerilen tutar].
const ASAN = {
  "1 — iki fatura da şüpheli: ilkine 800": [[f(600, "01"), f(500, "02"), supheli(1100, "06"), para(800, 0)], [1100, [1100], [600, 500]], "600,00"],
  "2 — aynı düzende ikinciye 800": [[f(600, "01"), f(500, "02"), supheli(1100, "06"), para(800, 1)], [1100, [1100], [600, 500]], "500,00"],
  "3 — şüpheli yalnız eski faturada: yenisine 800": [[f(500, "01"), f(600, "02"), supheli(500, "06"), para(800, 1)], [1100, [500], [500, 600]], "600,00"],
  "11 — normal borcu kısmen yetiyor": [[f(500, "01"), f(600, "02"), supheli(500, "06"), f(100, "08"), para(800, 1)], [1200, [500], [500, 600, 100]], "700,00"],
};
const RET = {''')
s=s.replace('''/1\\.300,00 TL tahsilatın 500,00 TL'si şüpheli alacaktan düşüyor\\).*tahsilat carinin borcundan fazla\\. Tutarı 1\\.100,00 TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\\./''','''/şüpheli dışı borç bakiyesini \\(600,00 TL\\) aşıyor; fazlası şüpheli alacaktan düşmek zorunda\\. Tutarı 600,00 TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\\./''')
s=s.replace('''...Object.keys(RET).map(ad => [ad, taban]), ["düzelt", [f(600, "01"), f(500, "02"), supheli(1100, "06"), para(800, 0)]], ["gecmis", [f(500, "01"), supheli(500, "02"), f(600, "05"), f(400, "06"), { ...para(400, 2), gun: EKIM("20") }]]];''','''...Object.keys(RET).map(ad => [ad, taban]), ...Object.entries(ASAN).map(([ad, [adimlar]]) => [ad, adimlar])];''')
i=s.index('  it("BİLİNEN SINIR: geriye tarihli tahsilat,'); j=s.index('''});

// 2.5.4'ün GERÇEK koduyla yazılmış aynı kayıtlar''')
s=s[:i]+'''  for (const [ad, [, once, tutar]] of Object.entries(ASAN)) {
    it(`RET 2.5.4'teki gibi: ${ad}`, async () => {
      assert.equal(cariler[ad].yanit.at(-1), 409);
      assert.deepEqual(await oku(cariler[ad]), once, "hiçbir şey yazılmadı");
      const [adimlar] = ASAN[ad];
      const yanit = await yaz(cariler[ad], adimlar.at(-1));
      assert.match(String(yanit.error || yanit.data?.error), new RegExp(`fazlası şüpheli alacaktan düşmek zorunda\\\\. Tutarı ${tutar} TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\\\\.`));
      // Cümlenin önerdiği tutar alınır.
      assert.equal((await yaz(cariler[ad], { ...adimlar.at(-1), tutar: Number(tutar.replace(".", "").replace(",", ".")) })).status, 200);
    });
  }
'''+s[j:]
s=s.replace("Kuralı geniş yazan kod: 'aşan' 381,48, 'kesilen' 0; Değersiz yazılmışında Mutabakat kırmızı.","Kuralı geniş yazan kod: 'aşan' 381,48, 'kesilen' 0, 'geriye tarihli' 300; Değersiz yazılmışında Mutabakat kırmızı.")
# Y1: geriye tarihli bağlı tahsilat (normal borç tahsilattan SONRA doğmuş) ve geriye tarihli Şüpheliye Al
s=s.replace('''      await degersiz(kesilen[1]);\n''','''      // Y1 (bağımsız göz, 24.12.2026): 20.10'da girilen, 10.10 tarihli 800 — normal borç 400 tahsilatın gününden sonra doğmuş; 2.5.4 kabul eder. Sonuncusu: tahsilat gününde, Şüpheliye Al geriye tarihli.
      const geri = [await kur("Geriye Tarihli", 600, "2026-10-01"), await kur("Geriye Tarihli Değersiz", 600, "2026-10-01")];
      for (const cari of geri) {
        await kayit(cari.id, "debt", 500, "2026-10-02");
        cari.supheli = (await must("şüpheli", api.post(`${W}/accounts/${cari.id}/doubtful`, { amount: "1100", date: "2026-10-06", reason: "lawsuit" }))).record.id;
        await kayit(cari.id, "debt", 400, "2026-10-20");
        await kayit(cari.id, "in", 800, "2026-10-10", { invoiceId: cari.fatura });
      }
      await must("Değersiz", api.post(`${W}/accounts/${geri[1].id}/doubtful/${geri[1].supheli}/write-off`, { amount: "500", date: "2026-10-20" }));
      await degersiz(kesilen[1]);\n''')
s=s.replace('for (const cari of [...kesilen, ...asan]) cariler.push','for (const cari of [...kesilen, ...asan, ...geri]) cariler.push')
s=s.replace('[[2800, [500]], [2300, [0]], [3281.48, [500]], [2781.48, [0]]]','[[2800, [500]], [2300, [0]], [3281.48, [500]], [2781.48, [0]], [700, [500]], [200, [0]]]')
yaz(T,s)
G='test/devir-gecmis-255.test.mjs'; s=oku(G)
s=re.sub(r'    // S-255-19 = A \(KULLANICI\).*\n','',s,count=1)
s=re.sub(r'    \["P25b".*\n','',s)
s=re.sub(r"  const P25B = .*\n",'',s,count=1)
s=s.replace('kilidin kestiği ve faturayı aşan bağlı tahsilat (S-255-7, S-255-19)','kilidin kestiği bağlı tahsilat (S-255-7)')
yaz(G,s)
print('dar yol yazıldı')
