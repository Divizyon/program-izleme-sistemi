// e2e sunucusunun portu boş mu? Doluysa açık bir hatayla çıkar (T-0.12).
// playwright.config.ts testler başlamadan önce çalıştırır; e2e hiçbir zaman
// açık kalmış eski bir sunucuya bağlanmaz.
//
//   node scripts/e2e-port-kontrolu.mjs 3100

import { connect, createServer } from "node:net";

const port = Number(process.argv[2]);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.error(`Geçersiz e2e portu: ${process.argv[2] ?? "(boş)"}`);
  process.exit(2);
}

/** Bu adreste portu dinleyen biri var mı? */
function baglanilabilir(adres) {
  return new Promise((coz) => {
    const soket = connect({ port, host: adres });
    soket.setTimeout(1000);
    soket.once("connect", () => {
      soket.destroy();
      coz(true);
    });
    soket.once("timeout", () => {
      soket.destroy();
      coz(false);
    });
    soket.once("error", () => coz(false));
  });
}

/** Port bu süreçte dinlenebiliyor mu? */
function dinlenebilir() {
  return new Promise((coz) => {
    const sunucu = createServer();
    sunucu.once("error", () => coz(false));
    sunucu.listen(port, () => sunucu.close(() => coz(true)));
  });
}

const dolu =
  (await baglanilabilir("127.0.0.1")) ||
  (await baglanilabilir("::1")) ||
  !(await dinlenebilir());

if (dolu) {
  console.error(
    `${port} dolu: eski bir sunucu açık, kapat. (Bulmak için: lsof -i :${port})`,
  );
  process.exit(1);
}
