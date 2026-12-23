# mutant-son.py <ağaç> <mutant|liste|denetle> — son düzeltme turunun (eşit vadede kalemin kendi günü; kart payı) mutantları: tek yer bozulur
import io,sys
Q="server/lib/obligation-queue.mjs"; L="server/lib/devir/plan.mjs"; Y="server/lib/devir/apply.mjs"
D={
# (1) eşit vadede sıra
"gun-yok":(Q,"byVade(a, b) || byDay(a, b) || (b.lead || 0)","byVade(a, b) || (b.lead || 0)"),
"pay-gunden-once":(Q,"byVade(a, b) || byDay(a, b) || (b.lead || 0) - (a.lead || 0) ||","byVade(a, b) || (b.lead || 0) - (a.lead || 0) || byDay(a, b) ||"),
"pay-onceligi-yok":(Q,"byDay(a, b) || (b.lead || 0) - (a.lead || 0) ||","byDay(a, b) ||"),
"vade-satirdan":(Q,"    const vade = dueDates.get(line.id) || line.date;","    const vade = line.dueDate || line.date;"),
"fold-vade-satirdan":(Q,"vade: dueDates.get(line.id) || line.date, left:","vade: line.dueDate || line.date, left:"),
"fold-vade-yok":(Q,"text(y.vade, x.vade) || text(y.line.id, x.line.id)","text(y.line.id, x.line.id)"),
"fold-sira-ters":(Q,"text(y.vade, x.vade) || text(y.line.id, x.line.id)","text(x.vade, y.vade) || text(x.line.id, y.line.id)"),
"hareket-gunu-yok":(Q,"movementDayOf(line.note) || vade : cardDay.get(id)","vade : cardDay.get(id)"),
"kart-gunu-yok":(Q,"movementDayOf(line.note) || vade : cardDay.get(id)","movementDayOf(line.note) || vade : \"\""),
"onceki-payin-gunu-yok":(Q,"own || lastShareDay.get(vade) || \"\"","own || \"\""),
"kalem-gunu-yok":(Q,"      if (year) line.devirDay = `${year}-${month}-${day}`;\n",""),
"fatura-payi-gunu-tasinmaz":(Q,"if (share || line.devirLead) lastShareDay","if (share) lastShareDay"),
"ayni-gun-sarti-yok":(Q,"next.vade === inst.vade && next.date === inst.date && ","next.vade === inst.vade && "),
"vadeye-bakilmaz":(Q,"next?.lead && next.vade === inst.vade && ","next?.lead && "),
"en-eskiden-konur":(Q,"const newestFirst = [...sorted].reverse();","const newestFirst = [...sorted];"),
"tek-kart-kurali-yok":(Q,"  if (oneCard || room === lost","  if (room === lost"),
# (4) kart payı
"havuz-yok":(Q,"const pooled = shareLines.length > 0 && shareLines.every(line => line.sourceId);","const pooled = false;"),
"havuz-biri-yeter":(Q,"shareLines.every(line => line.sourceId)","shareLines.some(line => line.sourceId)"),
"kart-okunmaz":(Q,"cardOfItem.get(part.item) || part.line.sourceId || \"\"","cardOfItem.get(part.item) || \"\""),
"sinirda-pay-yok":(Q,"cents(card.devirShare) + (own.get(card.planId) || 0)","cents(card.devirShare)"),
"net-fazla-eksilir":(Q,"net -= total(kept) - total(own);","net -= total(kept);"),
"tutulan-dusulmez":(Q,"piece.amount - (piece.kept || 0)]","piece.amount]"),
"kart-yazilmaz":(Y,"next, text, piece.kart || \"\"","next, text, \"\""),
"kart-parcada-yok":(L,"push(head.gun, head.vade, take, head.tag, head.kart);","push(head.gun, head.vade, take, head.tag);"),
"sinir-paysiz":(L,"const own = card => shares.get(card.id) || 0;","const own = () => 0;"),
"sinir-havuzsuz":(L,"const pool = Math.max(0, netByParty.get(party) || 0) + list.reduce((sum, card) => sum + own(card), 0);","const pool = Math.max(0, netByParty.get(party) || 0);"),
"eski-parca-kartli":(L,"...(card && !kept ? { kart: item.planId } : {})","...(card ? { kart: item.planId } : {})"),
}
A,m=sys.argv[1:3]
if m=="liste": print(*D); sys.exit()
if m=="denetle":
    for k,(p,a,b) in D.items():
        n=io.open(f"{A}/{p}",encoding="utf-8").read().count(a); print("TAMAM" if n==1 else f"SAYI {n}",k)
    sys.exit()
p,a,b=D[m]; s=io.open(f"{A}/{p}",encoding="utf-8").read(); assert s.count(a)==1,(m,s.count(a)); io.open(f"{A}/{p}","w",encoding="utf-8").write(s.replace(a,b))
