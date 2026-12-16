import Link from "next/link";
import type { ReactNode } from "react";

import { UstSeritBasligi } from "@/components/UstSeritBasligi";
import { oturumuOku } from "@/lib/oturum";
import { programIzlemeyeGirebilir } from "@/lib/yetki";

import { CikisButonu } from "./CikisButonu";
import { SAYFA } from "@/components/gorunum";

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
  /** Üst şeritte başlığın sağında (ör. aktif sprint rozeti); app/'ten gelir. */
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
            className="text-foreground underline decoration-gri-dolgu underline-offset-2 hover:decoration-2"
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
    <main className={SAYFA}>
      {/* Başlık ve sağındaki öğe (ör. sprint rozeti) üst şeritte
          (deneme/ui-ux); pano doğrudan en üstten başlar. */}
      <UstSeritBasligi>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
          <div className="flex min-w-0 items-baseline gap-3">
            <h1 className="truncate font-heading text-heading-sm text-foreground">
              Program İzleme Sistemi
            </h1>
            <p className="hidden truncate text-body-sm text-muted-foreground sm:block">
              Direktörlük olarak giriş yaptınız.
            </p>
          </div>
          {baslikSag && (
            <div className="hidden shrink-0 md:block">{baslikSag}</div>
          )}
        </div>
      </UstSeritBasligi>
      {children}
    </main>
  );
}
