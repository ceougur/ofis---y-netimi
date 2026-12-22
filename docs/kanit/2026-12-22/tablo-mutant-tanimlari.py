import sys
m={
'M1':('server/lib/dataset.mjs','for (const name of item.base) full[name] = row[name] ?? "";','for (const name of item.order) full[name] = row[name] ?? "";'),
'M2':('server/lib/insight/columns.mjs','(item.source || item.stats).uniqueness * 1e6 + (item.source || item.stats).nonEmpty','item.stats.uniqueness * 1e6 + item.stats.nonEmpty'),
'M3':('server/lib/dataset.mjs','      pinOrder(plan, user.id);\n',''),
'M4':('server/lib/dataset.mjs','if (Array.isArray(expected) && !same(expected, item.order))','if (false)'),
'M5':('server/lib/dataset.mjs','if (!field || patch[field] === undefined) return applyPatch(base, patch);','return applyPatch(base, patch);'),
'M6':('server/lib/insight/columns.mjs','Object.hasOwn(row, column) && !(row.__hofRecord && row[column] === "" && !row.__hofBlank?.includes(column))','Object.hasOwn(row, column)'),
'M7':('client/assets/hof-workspace.js','      if (digits.length === 10 && digits[0] === "5" && first.length !== 2) continue;\n',''),
'M8':('server/lib/dataset.mjs','      item.full = placeMissing(entry.order || [], item.natural,','      item.full = placeMissing((entry.order || []).filter(name => item.natural.includes(name)), item.natural,'),
'M9':('server/lib/dataset.mjs',' && !entry?.order?.length && !entry?.name) delete layout[tab];',') delete layout[tab];'),
'M10':('server/lib/dataset.mjs','if (target && from && target !== from) moveNames(','if (false) moveNames('),
}[sys.argv[1]]
s=open(m[0],encoding='utf8').read(); assert s.count(m[1])==1,(sys.argv[1],s.count(m[1])); open(m[0],'w',encoding='utf8').write(s.replace(m[1],m[2]))
