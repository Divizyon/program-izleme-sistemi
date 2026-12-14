import Link from "next/link";

import { Ikon } from "@/components/Ikon";
import {
  kartAciklamasiniAyristir,
  type KartAciklamasi,
} from "@/lib/kart-aciklamasi";
import { oturumuOku } from "@/lib/oturum";

import { GECIKMIS } from "./bekleyen";
import { ekipListesiErisimi } from "./erisim";
import {
  donusBilgisiniOku,
  ACIKLAMA_OKUNAMADI,
  ACIKLAMA_YOK,
  KOSUL_YOK,
  KART_BULUNAMADI,
  kartDetayi,
  listeyeDonusAdresi,
} from "./kart-detayi";
import { seciliProgram } from "./liste";
import { ekipListesiVerisiniOku, kartAciklamasiniOku } from "./veri";

type Parametre = string | string[] | undefined;

// Bölüm kartı: yuvarlak köşe, hafif gölge; açılışta aşağıdan yükselerek belirir.
const KART =
  "flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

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
  const hamAciklama = detay ? await kartAciklamasiniOku(detay.id) : null;
  const aciklama =
    hamAciklama === "hata" ? "hata" : kartAciklamasiniAyristir(hamAciklama);

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <Link
        href={donusAdresi}
        className="group/geri inline-flex w-fit items-center gap-1.5 rounded-full py-1 text-body-sm text-muted-foreground transition-colors duration-200 hover:text-foreground motion-reduce:transition-none"
      >
        <Ikon
          ad="ok"
          className="size-4 rotate-180 transition-transform duration-200 ease-out group-hover/geri:-translate-x-0.5 motion-reduce:transition-none"
        />
        {donus.liste === "bekleyen" ? "Bekleyen" : "Tamamlanan"} işlere dön
      </Link>

      <header className="flex flex-col gap-2 motion-safe:animate-belir">
        <h1 className="font-heading text-heading-lg text-foreground">
          {detay ? detay.baslik : "Kart detayı"}
        </h1>
        {detay && (
          <p className="flex flex-wrap items-center gap-2 text-body-sm text-foreground">
            <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 font-mono">
              {detay.id}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5">
              <Ikon ad="ekip" className="size-3.5 text-muted-foreground" />
              {detay.ekipAdi}
            </span>
            {detay.sprintAdi && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5">
                <Ikon ad="takvim" className="size-3.5 text-muted-foreground" />
                {detay.sprintAdi}
              </span>
            )}
          </p>
        )}
      </header>

      {veri === null ? (
        <section className={KART}>
          <p className="text-body-md text-muted-foreground">
            Kart verisi okunamadı. Sayfayı yenileyip tekrar deneyin.
          </p>
        </section>
      ) : detay === null ? (
        <section className={KART}>
          <p className="text-body-md text-muted-foreground">
            {KART_BULUNAMADI}
          </p>
        </section>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:max-w-2xl">
            <div
              style={{ animationDelay: "0ms" }}
              className="bento-kart relative flex flex-col items-start gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-card motion-safe:animate-belir"
            >
              <dt className="rounded-full bg-brand px-2.5 py-0.5 font-heading text-heading-sm text-primary-foreground">
                Durum
              </dt>
              <dd className="font-heading text-heading-md text-foreground">
                {detay.durumMetni}
              </dd>
            </div>
            <div
              style={{ animationDelay: "60ms" }}
              className="bento-kart relative flex flex-col items-start gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-card motion-safe:animate-belir"
            >
              <dt className="rounded-full bg-brand px-2.5 py-0.5 font-heading text-heading-sm text-primary-foreground">
                {detay.tarihEtiketi}
              </dt>
              <dd className="flex flex-wrap items-center gap-2 font-heading text-heading-md text-foreground tabular-nums">
                {detay.tarihMetni}
                {detay.gecikmis && (
                  <span className="inline-flex items-center rounded-full bg-destructive-subtle px-2.5 py-0.5 font-sans text-body-sm font-medium text-foreground nokta-destructive">
                    {GECIKMIS}
                  </span>
                )}
              </dd>
            </div>
          </dl>

          <section style={{ animationDelay: "120ms" }} className={KART}>
            <h2 className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary">
              Hikâye ve kabul kriterleri
            </h2>
            <AciklamaBolumu aciklama={aciklama} />
          </section>
        </>
      )}
    </main>
  );
}

/** Hikâye, AC'ler ve "Tamamlanma koşulu" satırlarının doğrulama sonucu (T-54.2). */
function AciklamaBolumu({
  aciklama,
}: {
  aciklama: KartAciklamasi | null | "hata";
}) {
  if (aciklama === "hata") {
    return (
      <p
        role="alert"
        className="text-body-md text-foreground nokta-destructive"
      >
        {ACIKLAMA_OKUNAMADI}
      </p>
    );
  }
  if (aciklama === null) {
    return <p className="text-body-md text-muted-foreground">{ACIKLAMA_YOK}</p>;
  }
  return (
    <>
      {(aciklama.hikaye || aciklama.acler) && (
        <dl className="grid gap-x-6 gap-y-3 text-body-md sm:grid-cols-[max-content_1fr]">
          {aciklama.hikaye && (
            <>
              <dt className="font-heading text-heading-sm text-foreground">
                Hikâye
              </dt>
              <dd className="rounded-xl bg-krem px-3.5 py-2.5 text-foreground">
                {aciklama.hikaye}
              </dd>
            </>
          )}
          {aciklama.acler && (
            <>
              <dt className="font-heading text-heading-sm text-foreground">
                Karşıladığı AC&apos;ler
              </dt>
              <dd className="text-foreground">{aciklama.acler}</dd>
            </>
          )}
        </dl>
      )}

      <h3 className="border-t border-border pt-4 font-heading text-heading-sm text-foreground">
        Tamamlanma koşulları
        {aciklama.ozet &&
          ` · ${aciklama.ozet.karsilanan}/${aciklama.ozet.toplam} karşılandı`}
      </h3>
      {aciklama.kosullar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">{KOSUL_YOK}</p>
      ) : (
        <ul className="flex flex-col gap-2 text-body-md">
          {aciklama.kosullar.map((k, i) => (
            <li
              key={i}
              className="flex items-start gap-3 rounded-xl border border-border px-3.5 py-2.5"
            >
              <span
                className={
                  k.karsilandi
                    ? "inline-flex shrink-0 items-center rounded-full bg-success-subtle px-2.5 py-0.5 text-body-sm font-medium text-foreground nokta-success"
                    : "inline-flex shrink-0 items-center rounded-full bg-muted px-2.5 py-0.5 text-body-sm font-medium text-foreground"
                }
              >
                {k.karsilandi ? "Karşılandı" : "Bekliyor"}
              </span>
              <span className="text-foreground">{k.metin}</span>
            </li>
          ))}
        </ul>
      )}

      <details className="group/detay text-body-md">
        <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none [&::-webkit-details-marker]:hidden">
          Açıklamanın tamamı
          <span className="transition-transform duration-200 ease-out group-open/detay:rotate-180 motion-reduce:transition-none">
            <Ikon ad="asagi" className="size-3.5" />
          </span>
        </summary>
        <p className="mt-3 rounded-xl bg-muted p-4 whitespace-pre-wrap text-muted-foreground">
          {aciklama.metin}
        </p>
      </details>
    </>
  );
}
