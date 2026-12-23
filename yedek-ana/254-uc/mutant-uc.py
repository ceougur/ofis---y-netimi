# mutant-uc.py <ağaç> <mutant|liste|denetle> — 2.5.4 son üç küçük düzeltmenin (BM-254-UC-DUZELTME) mutantları: tek yer bozulur
import io,sys
Q="server/lib/obligation-queue.mjs"; O="server/lib/devir/open-items.mjs"; C="server/routes/cheques.mjs"; A_="server/routes/accounts.mjs"
D={
"kart-sirasi-yok":(Q,"  if ([...cards.values()].some(card => card.places)) cardOrder([...cards.values()].flatMap(card => card.installments));\n",""),
"yer-tasinmaz":(Q,"Object.assign(inst, { lead: next.lead, place: next.place });","Object.assign(inst, { lead: next.lead });"),
"yer-hep-sonrakinin":(Q," && !(inst.lead && byPlace(inst.place, next.place) < 0)",""),
"vadeye-bakilmaz":(Q,"next?.lead && next.vade === inst.vade && ","next?.lead && "),
"one-alma-yok":(Q,"byVade(a, b) || (b.lead || 0) - (a.lead || 0) || byPlace(a.place","byVade(a, b) || byPlace(a.place"),
"toplam-kurali-yok":(Q,"  if (oneCard || room === lost.reduce((sum, part) => sum + part.left, 0)) for","  if (oneCard) for"),
"toplam-yeter":(Q,"oneCard || room === lost.reduce","oneCard || room >= lost.reduce"),
"tek-kart-kurali-yok":(Q,"  if (oneCard || room === lost","  if (room === lost"),
"duran-payin-artani-yersiz":(Q,"  for (const part of rest) for (const piece of newestFirst) if (piece.planId === cardOfItem.get(part.item)) lay(part, piece);\n",""),
"en-eskiden-konur":(Q,"const newestFirst = [...sorted].reverse();","const newestFirst = [...sorted];"),
"neden-hep-eski":(O,"  if (!year) return \"\";\n","  return \"\";\n"),
"kalem-bakilmaz":(O,"return store.get(\"SELECT 1 AS found FROM account_entries WHERE id = ?\", id) ? held : `","return `"),
"kalem-ters":(O,"return store.get(\"SELECT 1 AS found FROM account_entries WHERE id = ?\", id) ? held : `","return !store.get(\"SELECT 1 AS found FROM account_entries WHERE id = ?\", id) ? held : `"),
"yil-sabit":(O,"`31.12.${year} itibarıyla","`31.12.2025 itibarıyla"),
"evrakta-yok":(C,"const why = dropped.devir ? dropped.devir : !dropped.status","const why = !dropped.status"),
"harekette-yok":(A_,"const why = devir ? devir : !dropped","const why = !dropped"),
}
A,m=sys.argv[1:3]
if m=="liste": print(*D); sys.exit()
if m=="denetle":
    for k,(p,a,b) in D.items():
        n=io.open(f"{A}/{p}",encoding="utf-8").read().count(a); print("TAMAM" if n==1 else f"SAYI {n}",k)
    sys.exit()
p,a,b=D[m]; s=io.open(f"{A}/{p}",encoding="utf-8").read(); assert s.count(a)==1,(m,s.count(a)); io.open(f"{A}/{p}","w",encoding="utf-8").write(s.replace(a,b))
