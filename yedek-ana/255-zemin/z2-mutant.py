import io,sys
K='/root/destek-ortam/ana-yk/kucuk-taban/'
M={
 'm1':('server/routes/devir.mjs',[('      if (gocEder) migrateWorkCopy(taban, { company, log, now });\n','')]),
 'm2':('server/routes/devir.mjs',[('      if (gocEder) migrateWorkCopy(taban, { company, log, now });\n      copyFileSync(taban, path.join(job.workDir, "yenile-kaynak.sqlite"));\n','      copyFileSync(taban, path.join(job.workDir, "yenile-kaynak.sqlite"));\n      if (gocEder) migrateWorkCopy(taban, { company, log, now });\n')]),
 'm3':('server/routes/devir.mjs',[('      const source = openDatabase(base.file, { readOnly: true });\n      try {\n        source.exec(`VACUUM INTO \'${taban','      if (gocEder) migrateWorkCopy(base.file, { company, log, now });\n      const source = openDatabase(base.file, { readOnly: true });\n      try {\n        source.exec(`VACUUM INTO \'${taban')]),
 'm4':('server/routes/devir.mjs',[('const RENEW_MIN_SCHEMA = 68;','const RENEW_MIN_SCHEMA = 67;')]),
 'm5':('server/lib/devir/apply.mjs',[('export const isDiskFull = error => ','export const isDiskFull = () => false; export const eskiDiskFull = error => ')]),
 'm6':('server/routes/devir.mjs',[('{ yenileNeden: "disk-dolu", ayrinti: { gerekBayt: need, bosBayt: space.free } }','{ yenileNeden: "beklenmeyen" }')]),
}
yol,d=M[sys.argv[1]]
s=io.open(K+yol,encoding='utf-8',newline='').read()
for a,b in d:
    assert s.count(a)==1,(sys.argv[1],s.count(a)); s=s.replace(a,b)
io.open(K+yol,'w',encoding='utf-8',newline='').write(s)
