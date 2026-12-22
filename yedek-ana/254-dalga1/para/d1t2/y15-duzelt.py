# D2 / Y15 yarışı: Bitir kilidi geri koyarken bekleyen isteğin yanıtı, geri koymanın SONUCUNU bekler (server/routes/ledger.mjs)
import io,sys
p=sys.argv[1]+'/server/routes/ledger.mjs'
s=io.open(p,encoding='utf-8',newline='').read()
def d(a,b):
    global s
    if s.count(a)!=1: raise SystemExit(f'{s.count(a)} eşleşme: {a[:80]!r}')
    s=s.replace(a,b)
d('''  // bitis: Bitir'in kesinleştirdiği kilit ({ kilit }); Bitir başlayamazsa boşalır.
''','''  // bitis: Bitir'in kesinleştirdiği kilit ({ kilit, geriKoyma: süren geri koyma işi }); Bitir başlayamazsa boşalır.
''')
d('''    bitis = { kilit: period.lockedUntil() || "" };
    if (!target || bitis.kilit >= target) return false;
    const started = performance.now();
    try {
      bitis.kilit = (await changeLock({ user, value: target, force: true, budget: () => Math.max(0, LOCK_WAIT_MS - (performance.now() - started)), own: true })).lockedUntil;
      return true;
    } catch (error) {
      bitis = null;
      throw error;
    }
  }
''','''    const son = { kilit: period.lockedUntil() || "", geriKoyma: null };
    bitis = son;
    if (!target || son.kilit >= target) return false;
    const started = performance.now();
    son.geriKoyma = changeLock({ user, value: target, force: true, budget: () => Math.max(0, LOCK_WAIT_MS - (performance.now() - started)), own: true }).then(
      ({ lockedUntil }) => {
        son.kilit = lockedUntil;
      },
      error => {
        bitis = null;
        throw error;
      },
    );
    await son.geriKoyma;
    return true;
  }
''')
d('''    await settleWithin(afterLock(lockedUntil).job, budget());
    // Beklerken oturum bitirildiyse dosya kapanmıştır (okunmaz): kilit bu isteğin gününde kaldıysa yanıt başarı, Bitir geri koyduysa 409.
''','''    await settleWithin(afterLock(lockedUntil).job, budget());
    // Bitir kilidi tam bu sırada geri koyuyorsa (bu isteğin dondurmasını o durdurdu) önce sonucu beklenir: yanıt kilidin kesinleşen gününe göre verilir.
    await bitis?.geriKoyma?.catch(() => {});
    // Beklerken oturum bitirildiyse dosya kapanmıştır (okunmaz): kilit bu isteğin gününde kaldıysa yanıt başarı, Bitir geri koyduysa 409.
''')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('tamam')
