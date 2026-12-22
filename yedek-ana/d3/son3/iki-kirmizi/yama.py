# İki senaryonun beklemesi SÜREYE değil DURUMA bağlanır (2.5.4 test düzeni önerisi; burada yalnız ayrı kopyada).
import sys
k=sys.argv[1]
p=k+'/test/e2e/senaryo-210.mjs'; s=open(p,encoding='utf-8',newline='').read()
a='''      await admin.evaluate(() => document.activeElement?.blur());
      await admin.waitForTimeout(100);
'''
b='''      await admin.evaluate(() => document.activeElement?.blur());
      await admin.waitForFunction(sel => document.querySelector(sel)?.getAnimations().length === 0, `${modal} input[type="search"]`);
'''
assert s.count(a)==1,s.count(a); open(p,'w',encoding='utf-8',newline='').write(s.replace(a,b))
p=k+'/test/e2e/senaryo-is-akisi-248.mjs'; s=open(p,encoding='utf-8',newline='').read()
a='''    if (c.optOut) ok(row.optOut === 1, "veri tabanında İstemiyor 1");
    await closeAll();
'''
b='''    if (c.optOut) ok(row.optOut === 1, "veri tabanında İstemiyor 1");
    await page.waitForFunction(sel => !document.querySelector(`${sel} form input[name="openingBalance"]`), TOP); // kaydın yanıtı ekrana ulaştı
    await closeAll();
'''
assert s.count(a)==1,s.count(a); open(p,'w',encoding='utf-8',newline='').write(s.replace(a,b))
print('iki yama uygulandı')
