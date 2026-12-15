import Link from "next/link";
import type { ReactNode } from "react";

import { oturumuOku } from "@/lib/oturum";
import { programIzlemeyeGirebilir } from "@/lib/yetki";

import { CikisButonu } from "./CikisButonu";

/**
 * Panelin giriş sayfası. Rol sunucuda kontrol edilir: rolü olmayan hesaba
 * panel gösterilmez ("403 Yetkisiz Erişim"). Oturumu olmayan istek buraya
 * gelmeden proxy.ts tarafından girişe yönlendirilir.
 *
 * Sayfanın içeriği (pano, deneme/ui-ux) app/'ten `children` olarak gelir ve
 * yalnızca rol kontrolünden geçen hesaba çizilir. Özellikler birbirini içe
 * aktaramadığı için pano burada değil, app/_ana-sayfa'da kurulur.
 */
export async function PanelAnaSayfasi({
  children,
  baslikSag,
}: {
  children?: ReactNode;
  /** Başlığın sağında, aynı satırda (ör. aktif sprint rozeti); app/'ten gelir. */
  baslikSag?: ReactNode;
}) {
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

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-4 motion-safe:animate-belir">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-heading-lg">
            Program İzleme Sistemi
          </h1>
          <p className="text-body-md text-muted-foreground">
            Direktörlük olarak giriş yaptınız.
          </p>
        </div>
        {baslikSag}
      </header>
      {children}
    </main>
  );
}
