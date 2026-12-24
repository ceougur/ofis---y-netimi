import sys
Y='/root/destek-ortam/ana-yk/z8-yedek/'
def yama(yol, ciftler):
    p=Y+yol; t=open(p,encoding='utf-8',newline='').read()
    for a,b in ciftler:
        n=t.count(a)
        assert n==1,(yol,n,a[:90])
        t=t.replace(a,b)
    open(p,'w',encoding='utf-8',newline='').write(t); print(yol,'tamam',len(ciftler))
yama('server/routes/devir.mjs',[
# tek yardımcı: üç devir işi de zorunlu yedeği buradan alır
('''  async function runApply(entry, { company, target, admin, job, stamp, dataDir }) {
''','''  // Yedek alınamadığında iletiye giden kısa neden (createDevirBackup'ın Türkçe iletisinden; iç kod yok).
  const backupFailureText = error => {
    const match = /alınamadı: ([^.]+)\\./.exec(String(error?.message || ""));
    return match ? match[1] : "";
  };
  // Devir, Devri Geri Al ve Devri Yenile'nin ZORUNLU yedeği. Alınamaması işin kendi nedenidir (DEVİR NEDEN DURDU, kullanıcı 27.11.2026): yedek yazanın Türkçe nedeni iletiye girer, 'beklenmeyen'
  // denmez; iç neden yalnız günlüğe. field: nedenin okunduğu alan (devirNeden | geriAlNeden | yenileNeden).
  async function requiredBackup(company, options, field) {
    try {
      return await backups.createDevirBackupFor(company, options);
    } catch (error) {
      log?.warn?.(`Zorunlu devir yedeği alınamadı (${company.code}, ${options.label}): ${error?.extra?.cause || error?.stack || error}`);
      throw Object.assign(error, { [field]: "yedek-alinamadi", ayrinti: { neden: backupFailureText(error) } });
    }
  }

  async function runApply(entry, { company, target, admin, job, stamp, dataDir }) {
'''),
('''      const backup = await backups.createDevirBackupFor(company, { label: `devir-oncesi-${year}`, year, runId: entry.runId, by: admin });
''','''      const backup = await requiredBackup(company, { label: `devir-oncesi-${year}`, year, runId: entry.runId, by: admin }, "devirNeden");
'''),
('''  // Yedek alınamadığında iletiye giden kısa neden (createDevirBackup'ın Türkçe iletisinden; iç kod yok).
  const backupFailureText = error => {
    const match = /alınamadı: ([^.]+)\\./.exec(String(error?.message || ""));
    return match ? match[1] : "";
  };
  const lockedError =''','''  const lockedError ='''),
('''      try {
        const backup = await backups.createDevirBackupFor(company, { label: `devri-geri-al-oncesi-${year}`, year, runId: entry.devirRunId, by: admin });
        entry.yedek = backup?.name || "";
      } catch (error) {
        throw Object.assign(error, { geriAlNeden: "yedek-alinamadi", ayrinti: { neden: backupFailureText(error) } });
      }
''','''      const backup = await requiredBackup(company, { label: `devri-geri-al-oncesi-${year}`, year, runId: entry.devirRunId, by: admin }, "geriAlNeden");
      entry.yedek = backup?.name || "";
'''),
('''      const backup = await backups.createDevirBackupFor(company, { label: `devri-yenile-oncesi-${year}`, year, runId: entry.runId, by: admin });
''','''      const backup = await requiredBackup(company, { label: `devri-yenile-oncesi-${year}`, year, runId: entry.runId, by: admin }, "yenileNeden");
'''),
])
