import Link from "next/link";

import { Ikon } from "@/components/Ikon";
import { oturumuOku } from "@/lib/oturum";
import { panelMenusu } from "@/lib/panel-menusu";
import { EKRANLAR, programIzlemeyeGirebilir } from "@/lib/yetki";

import { CikisButonu } from "./CikisButonu";
import { MenuIkonu } from "./MenuIkonu";

// Ana sayfa kartları (deneme/ui-ux): menü grupları alt alta, uçları tam
// yuvarlak (silindir) kartlar. Üzerine gelince kart hafifçe yükselir ve
// başlığın zeminine soldan sağa yavaşça kayan turuncu bir geçiş gelir. Ok
// düğmesine (başlığın tamamına) basınca grubun ekranları açılır; açık başlık
// koyu. <details> ile, JavaScript gerektirmez; klavyede Enter / boşluk açar.
const KART =
  "group/kart rounded-4xl border border-border bg-card shadow-card transition-[translate,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-safe:animate-belir motion-reduce:transition-none";

const BASLIK =
  "relative isolate flex cursor-pointer list-none items-center gap-4 rounded-4xl px-5 py-3.5 text-foreground transition-colors duration-200 ease-out before:absolute before:inset-0 before:-z-10 before:rounded-4xl before:bg-linear-to-r before:from-brand/5 before:via-brand/30 before:to-brand/5 before:opacity-0 before:transition-opacity before:duration-300 before:ease-out before:zemin-genis hover:before:opacity-100 motion-safe:hover:before:animate-parilti group-open/kart:bg-foreground group-open/kart:text-background group-open/kart:before:hidden motion-reduce:transition-none [&::-webkit-details-marker]:hidden";

const IKON_KUTUSU =
  "flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground transition-colors duration-200 group-open/kart:bg-background/15 group-open/kart:text-background";

const OK_DUGMESI =
  "flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors duration-200 group-hover/kart:border-muted-foreground group-open/kart:border-background/30 group-open/kart:bg-background/10 group-open/kart:text-background";

const ALT_BASLIK =
  "group/alt flex items-center gap-3 rounded-2xl px-4 py-3 transition-colors duration-200 ease-out hover:bg-primary/10";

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
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-1 motion-safe:animate-belir">
        <h1 className="font-heading text-heading-lg">Program İzleme Sistemi</h1>
        <p className="text-body-md text-muted-foreground">
          Direktörlük olarak giriş yaptınız.
        </p>
      </header>
      <section
        aria-label="Ekranlar"
        className="flex w-full max-w-3xl flex-col gap-3"
      >
        {gruplar.map((grup, sira) => (
          <details
            key={grup.baslik}
            style={{ animationDelay: `${sira * 60}ms` }}
            className={KART}
          >
            <summary className={BASLIK}>
              <span aria-hidden="true" className={IKON_KUTUSU}>
                <MenuIkonu baslik={grup.baslik} />
              </span>
              {/* <summary> içinde başlık doğrudan durur (span içine giremez). */}
              <h2 className="min-w-0 flex-1 font-heading text-heading-md">
                {grup.baslik}
              </h2>
              <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-body-sm text-muted-foreground tabular-nums transition-colors duration-200 group-open/kart:bg-background/15 group-open/kart:text-background">
                {grup.ogeler.length} ekran
              </span>
              <span aria-hidden="true" className={OK_DUGMESI}>
                <Ikon
                  ad="asagi"
                  className="size-5 transition-transform duration-300 ease-out group-open/kart:rotate-180 motion-reduce:transition-none"
                />
              </span>
            </summary>
            <ul className="grid gap-1.5 p-3 sm:grid-cols-2 motion-safe:animate-belir">
              {grup.ogeler.map((oge) => (
                <li key={oge.ekran}>
                  <Link href={oge.adres} className={ALT_BASLIK}>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-body-md font-semibold text-foreground">
                        {oge.ad}
                      </span>
                      <span className="text-body-sm text-muted-foreground">
                        {EKRANLAR[oge.ekran].ad}
                      </span>
                    </span>
                    <Ikon
                      ad="ok"
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-hover/alt:translate-x-1 group-hover/alt:text-foreground motion-reduce:transition-none"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>
    </main>
  );
}
