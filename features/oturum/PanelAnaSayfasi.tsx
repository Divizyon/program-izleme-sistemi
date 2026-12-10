import Link from "next/link";

import { oturumuOku } from "@/lib/oturum";
import { panelMenusu } from "@/lib/panel-menusu";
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
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          Bu ekranı görmek için{" "}
          <Link
            href="/giris"
            className="text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
          >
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
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          403 Yetkisiz Erişim
        </p>
        <CikisButonu />
      </main>
    );
  }

  // Kenar menüdeki ekranların aynısı, ekranların açıklamasıyla (T-0.7).
  const gruplar = panelMenusu(oturum.rol);
  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Program İzleme Sistemi</h1>
        <p className="text-body-md text-muted-foreground">
          Direktörlük olarak giriş yaptınız.
        </p>
      </header>
      <section aria-label="Ekranlar" className="grid gap-4 md:grid-cols-2">
        {gruplar.map((grup) => (
          <div
            key={grup.baslik}
            className="flex flex-col gap-3 rounded-md border border-border border-t-2 border-t-primary bg-card p-4 shadow-card"
          >
            <h2 className="text-heading-sm">{grup.baslik}</h2>
            <ul className="flex flex-col gap-2">
              {grup.ogeler.map((oge) => (
                <li key={oge.ekran} className="flex flex-col">
                  <Link
                    href={oge.adres}
                    className="text-body-md font-semibold text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
                  >
                    {oge.ad}
                  </Link>
                  <span className="text-body-sm text-muted-foreground">
                    {EKRANLAR[oge.ekran].ad}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
