import Link from "next/link";

import { oturumuOku } from "@/lib/oturum";
import { EKRANLAR, programIzlemeyeGirebilir } from "@/lib/yetki";

import { CikisButonu } from "./CikisButonu";

/**
 * Panelin giriş sayfası. Rol sunucuda kontrol edilir: rolü olmayan hesaba
 * panel gösterilmez ("403 Yetkisiz Erişim"). Oturumu olmayan istek buraya
 * gelmeden proxy.ts tarafından girişe yönlendirilir.
 */
export async function PanelAnaSayfasi() {
  const oturum = await oturumuOku();

  if (oturum === null) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="text-heading-md text-destructive">
          Bu ekranı görmek için{" "}
          <Link href="/giris" className="text-primary underline">
            giriş yapın
          </Link>
          .
        </p>
      </main>
    );
  }

  if (!programIzlemeyeGirebilir(oturum.rol)) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <p role="alert" className="text-heading-md text-destructive">
          403 Yetkisiz Erişim
        </p>
        <CikisButonu />
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-serif text-heading-lg">Program İzleme Sistemi</h1>
          <p className="text-body-md text-muted-foreground">
            Direktörlük olarak giriş yaptınız.
          </p>
        </div>
        <CikisButonu />
      </header>
      <nav aria-label="Ekranlar">
        <ul className="flex flex-col gap-2">
          <li>
            <Link
              href={EKRANLAR.csv_yukleme.adres}
              className="text-body-md text-primary hover:text-primary-hover"
            >
              {EKRANLAR.csv_yukleme.ad}
            </Link>
          </li>
          <li>
            <Link
              href={EKRANLAR.manuel_katilim.adres}
              className="text-body-md text-primary hover:text-primary-hover"
            >
              {EKRANLAR.manuel_katilim.ad}
            </Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}
