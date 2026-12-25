import subprocess,os,re
M='/root/destek-ortam/kucuk-e/mutant/'
L=[
('M1 erişim: kimlik varken de 001','server/lib/companies.mjs','return allowed.length || ids.length ? allowed','return allowed.length ? allowed'),
('M2 erişim: boş kutulu kullanıcı da dışarıda','server/lib/companies.mjs','return allowed.length || ids.length ? allowed : [ROOT_COMPANY_ID];','return allowed.length || raw ? allowed : [ROOT_COMPANY_ID];'),
('M3 403 yok','server/app.mjs','if (user && !selected) {','if (false) {'),
('M4 sınır süzgeçten önce','server/routes/workspace.mjs','personal ? -1 : TASK_LIST_LIMIT','TASK_LIST_LIMIT'),
('M5 sınır hiç yok','server/routes/workspace.mjs','ok(res, shown.slice(0, TASK_LIST_LIMIT));','ok(res, shown);'),
('M6 given okunmaz','server/routes/workspace.mjs','given ? rows.filter(row => row.actorId === user.id) : visibleTasks','visibleTasks'),
('M7 sunucuda her parantezli 0','server/lib/whatsapp/alici.mjs','\\(0\\)/;','\\(0/;'),
('M8 kartta bütün (0)lar','client/assets/hof-workspace.js','const text = zero ?','const text = source.includes("(0)") ? source.replaceAll("(0)", "   ") : zero ?'),
('M9 kapanış ters','client/assets/hof-whatsapp.js','person.balance > 0.005 ? " Ödemeniz','person.balance !== 0 ? " Ödemeniz'),
('M10 silinen sütun source','server/routes/workspace.mjs','changed(user, "records", { column });','changed(user, "source", { column });'),
('M11 kilit adımında o anki gün','server/lib/period.mjs','"Düzeltmeyi yapın ve Bitir\'e basın; Bitir, kilidi oturumdan önceki gününe kendisi geri alır"','`Düzeltmeyi yapın ve Bitir\'e basın; Bitir, kilidi ${dayText(lock)} gününe alır`'),
]
env=dict(os.environ,HUKUK_LICENSE_URL='http://127.0.0.1:9',TMPDIR='/root/destek-ortam/kucuk-e/tmp')
for ad,f,a,b in L[3:]:
    p=M+f; s=open(p,encoding='utf8',newline='').read()
    if s.count(a)!=1: print(ad,'UYGULANMADI',s.count(a)); continue
    open(p,'w',encoding='utf8',newline='').write(s.replace(a,b))
    try:
        r=subprocess.run(['timeout','-k','5','200','node','--test','test/kucuk-255.test.mjs','test/numara-kurali-254.test.mjs'],cwd=M,env=env,capture_output=True,text=True)
        o=r.stdout; n=lambda k:re.search(r'^# '+k+r' (\d+)',o,re.M)
        dus=[x.strip()[:90] for x in re.findall(r'^\s+not ok \d+ - (.*)$',o,re.M)]
        print(f"{ad} · çıkış {r.returncode} · {'YAKALANDI' if n('fail') and int(n('fail')[1])>0 else 'YAŞADI'} · {dus}",flush=True)
    finally: open(p,'w',encoding='utf8',newline='').write(s)
