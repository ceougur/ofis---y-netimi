// CIK (2.5.2): Windows'ta yavaş FlushFileBuffers benzetimi — fsync / fdatasync çağrısından sonra YAVAS_FSYNC_MS kadar uyur (çağıran iş parçacığı bekler).
// Ayrıca YAVAS_FSYNC_SAY dosyasına çağrı sayısı yazılır (süreç çıkarken). Yalnız test aracı; ürüne girmez.
#define _GNU_SOURCE
#include <dlfcn.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>
#include <stdatomic.h>

static atomic_long sayac = 0;
static long gecikme_ms(void) {
  const char *v = getenv("YAVAS_FSYNC_MS");
  return v ? atol(v) : 0;
}
static void uyu(void) {
  long ms = gecikme_ms();
  if (ms <= 0) return;
  struct timespec ts = { ms / 1000, (ms % 1000) * 1000000L };
  nanosleep(&ts, NULL);
}
__attribute__((destructor)) static void yaz(void) {
  const char *f = getenv("YAVAS_FSYNC_SAY");
  if (!f) return;
  FILE *o = fopen(f, "a");
  if (!o) return;
  fprintf(o, "pid %d fsync+fdatasync %ld\n", getpid(), (long)atomic_load(&sayac));
  fclose(o);
}
int fsync(int fd) {
  static int (*gercek)(int) = NULL;
  if (!gercek) gercek = dlsym(RTLD_NEXT, "fsync");
  atomic_fetch_add(&sayac, 1);
  int r = gercek(fd);
  uyu();
  return r;
}
int fdatasync(int fd) {
  static int (*gercek)(int) = NULL;
  if (!gercek) gercek = dlsym(RTLD_NEXT, "fdatasync");
  atomic_fetch_add(&sayac, 1);
  int r = gercek(fd);
  uyu();
  return r;
}
