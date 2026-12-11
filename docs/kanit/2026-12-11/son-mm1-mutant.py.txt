import sys
CATCH = "      if (reopen) await clearRenewOutputs(job, ops).catch(cleanError => log?.warn?.(`Devir yenileme çıktıları silinemedi (${job.workDir}): ${cleanError.message}; bir sonraki Bitir'de yeniden denenir.`));\n"
M = {
 # m1 durmada çalışma klasörü yine silinir
 "m1": ("server/routes/devir.mjs", CATCH + "      else if (!st.swapped) await removeRenewWork(job);", "      if (!st.swapped) await removeRenewWork(job);"),
 # m2 iş 'stopped' kalır
 "m2": ("server/routes/devir.mjs", "      if (reopen) {\n        reopenRenew(job);\n        st.reopened = true;\n      } else job.state = st.swapped ? \"done\" : \"stopped\";", "      job.state = st.swapped ? \"done\" : \"stopped\";"),
 # m3 oturum süresi yeniden başlamaz
 "m3": ("server/routes/devir.mjs", "    clearTimeout(job.timer);\n    job.timer = setTimeout(() => cancelRenew(job, \"sure-doldu\").catch(error => log?.warn?.(`Devir düzeltme oturumu süre aşımında kapatılamadı: ${error.message}`)), limitMs);\n    job.timer.unref?.();\n  }", "    clearTimeout(job.timer);\n  }"),
 # m4 Yenile iletisi devrin cümlesine döner
 "m4": ("server/routes/devir.mjs", "        else if (error?.devirNeden && error.devirNeden !== \"kesinti\") job.nedenler.push(...devirYenileDurmaIletileri(error.devirNeden, ayrinti, { adim: yenileAdimi }));", "        else if (error?.devirNeden === \"on-denetim\") job.nedenler.push(devirUygulamaIletisi(\"on-denetim\", { adet: (ayrinti.iletiler || []).length }), ...(ayrinti.iletiler || []));\n        else if (error?.devirNeden && error.devirNeden !== \"kesinti\") job.nedenler.push(devirUygulamaIletisi(error.devirNeden, ayrinti));"),
 # m5 başlık sayısı özet satırını sayar
 "m5": ("client/assets/hof-devir.js", "<span class=\"hof-devir-sayi\">${sayi(list.length)}</span>", "<span class=\"hof-devir-sayi\">${sayi(all.length)}</span>"),
 # m6 takas aşamasındaki durma da oturumu açık bırakır
 "m6": ("server/routes/devir.mjs", "const reopen = !st.takas && !st.swapped && renewFilesKept(job);", "const reopen = !st.swapped && renewFilesKept(job);"),
 # m7 (ek) çıktı silme hatası yutulmaz
 "m7": ("server/routes/devir.mjs", CATCH, "      if (reopen) await clearRenewOutputs(job, ops);\n"),
 # m8 (ek) çıktılar hiç silinmez (iki çağrı da etkisiz)
 "m8": ("server/routes/devir.mjs", "  async function clearRenewOutputs(job, ops = FILE_OPS) {\n    if (!existsSync(job.workDir)) return;", "  async function clearRenewOutputs(job, ops = FILE_OPS) {\n    return;"),
}
root, name = sys.argv[1], sys.argv[2]
f, old, new = M[name]
p = f"{root}/{f}"
s = open(p, encoding="utf8").read()
assert s.count(old) == 1, f"{name}: eşleşme {s.count(old)}"
open(p, "w", encoding="utf8").write(s.replace(old, new))
print(f"{name} uygulandı: {f}")
