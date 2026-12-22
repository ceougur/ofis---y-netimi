import sys
r,k=sys.argv[1:]
def s(f,a,b,n=1):
    p=r+"/"+f; t=open(p,encoding="utf-8").read(); assert t.count(a)>=1,(f,a); open(p,"w",encoding="utf-8").write(t.replace(a,b))
if k=="1": s("server/lib/receivable-aging.mjs","(?:k|t\\.[^:]+)$/","t$/")
if k=="5": s("server/lib/devir/apply.mjs","link.tur !== \"acik-kalem\"","link.tur === \"acik-kalem\"")
if k=="2":
    import re
    p=r+"/server/routes/plans.mjs"; t=open(p,encoding="utf-8").read(); i=t.index("function trimCovers("); j=t.index("{\n",i); t=t[:j+2]+"    return [];\n"+t[j+2:]; open(p,"w",encoding="utf-8").write(t)
if k=="3": s("server/lib/obligation-queue.mjs","born(line) <= at","true")
if k=="4": s("client/assets/hof-plans.js","const ownTotalLeft = plan.totals.collectLeft ??","const ownTotalLeft = plan.collectLeftYok ??")
