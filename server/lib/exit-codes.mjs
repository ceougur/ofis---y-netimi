// Uygulama sürecinin çıkış kodları: server.mjs yazar, servis yöneticisi (supervisor.mjs) okur. Eski sürümün servis yöneticisi bu kodu tanımaz, eskisi gibi davranır.
/** 2.5.5: verilen port, uygulama açılmadan başka bir programca alınmış — sürümde kusur yok, yeni portla açılır. */
export const PORT_BUSY_EXIT = 98;
