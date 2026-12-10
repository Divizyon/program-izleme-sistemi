import Link from "next/link";

import { oturumuOku } from "@/lib/oturum";

import { GECIKMIS } from "./bekleyen";
import { ekipListesiErisimi } from "./erisim";
import {
  donusBilgisiniOku,
  HIKAYE_HENUZ_YOK,
  KART_BULUNAMADI,
  kartDetayi,
  listeyeDonusAdresi,
} from "./kart-detayi";
import { seciliProgram } from "./liste";
import { ekipListesiVerisiniOku } from "./veri";

type Parametre = string | string[] | undefined;

/**
 * Kart detayı (T-54.2, US-54, AC-54.3). Tamamlanan ve bekleyen işler
 * listelerinden açılır; ekip listesinin parçasıdır, aynı veriyi okur ve aynı
 * erişim kuralını kullanır (yalnızca Direktörlük). Kişi gösterilmez.
 */
export async function KartDetayiEkrani({
  id,
  liste,
  program,
  ekip,
  sprint,
  ara,
}: {
  id: string;
  liste: Parametre;
  program: Parametre;
  ekip: Parametre;
  sprint: Parametre;
  ara: Parametre;
}) {
  const erisim = ekipListesiErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  const veri = await ekipListesiVerisiniOku();
  const secili = veri
    ? seciliProgram(program, veri.programlar, veri.bugun)
    : null;
  const donus = donusBilgisiniOku({ liste, program, ekip, sprint, ara });
  const donusAdresi = listeyeDonusAdresi({
    ...donus,
    programId: donus.programId ?? secili?.id ?? null,
  });
  const detay =
    veri && secili && donus.ekip
      ? kartDetayi(veri, secili.id, donus.ekip, id, donus.sprintId)
      : null;

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <Link
          href={donusAdresi}
          className="text-body-sm text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
        >
          ← {donus.liste === "bekleyen" ? "Bekleyen" : "Tamamlanan"} işlere dön
        </Link>
        <h1 className="font-heading text-heading-lg">
          {detay ? detay.baslik : "Kart detayı"}
        </h1>
        {detay && (
          <p className="text-body-md text-muted-foreground">
            <span className="font-mono text-body-sm">{detay.id}</span> ·{" "}
            {detay.ekipAdi}
            {detay.sprintAdi ? ` · ${detay.sprintAdi}` : ""}
          </p>
        )}
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        {veri === null ? (
          <p className="text-body-md text-muted-foreground">
            Kart verisi okunamadı. Sayfayı yenileyip tekrar deneyin.
          </p>
        ) : detay === null ? (
          <p className="text-body-md text-muted-foreground">
            {KART_BULUNAMADI}
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-body-md">
              <dt className="text-label text-muted-foreground">Durum</dt>
              <dd>{detay.durumMetni}</dd>
              <dt className="text-label text-muted-foreground">
                {detay.tarihEtiketi}
              </dt>
              <dd className="tabular-nums">
                {detay.tarihMetni}
                {detay.gecikmis && (
                  <span className="inline-flex items-center ml-2 rounded-sm bg-destructive-subtle px-2 py-0.5 text-label text-foreground nokta-destructive">
                    {GECIKMIS}
                  </span>
                )}
              </dd>
            </dl>

            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <h2 className="font-heading text-heading-md">
                Hikâye ve kabul kriterleri
              </h2>
              <p className="text-body-md text-muted-foreground">
                {HIKAYE_HENUZ_YOK}
              </p>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
