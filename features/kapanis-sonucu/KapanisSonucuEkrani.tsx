import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { FiltreFormu } from "@/components/FiltreFormu";
import { GosterSatiri } from "@/components/GosterSatiri";
import { Ikon } from "@/components/Ikon";
import { TekliSecimListesi } from "@/components/TekliSecimListesi";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { oturumuOku } from "@/lib/oturum";
import { KAPANIS_DURUM_METINLERI } from "@/lib/sprint-kapanis";
import { devirMetni, type SonucBolumu } from "@/lib/sprint-sonucu";
import { formatGun, formatTarih } from "@/lib/tarih";

import { kapanisSonucuErisimi } from "./erisim";
import { kapanisEkrani, MESAJLAR } from "./gorunum";
import { kapanisEkraniVerisiniOku } from "./veri";

type Parametre = string | string[] | undefined;

const KART =
  "kart flex flex-col gap-4 border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

const BOLUM_BASLIGI =
  "flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:shrink-0 before:bg-primary";

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";

// Tek şerit başlık: krem bant, uçları yuvarlak.
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground";

/** Kartın ClickUp adresi; kart detay ekranı (T-54.2) gelince oraya bağlanır. */
function clickupKartAdresi(kartId: string): string {
  return `https://app.clickup.com/t/${encodeURIComponent(kartId)}`;
}

/**
 * Kapanmış sprint sonucu (T-45.2, US-45). Kapanış anındaki kayıt (T-45.1)
 * başlangıç planıyla (T-41.1) karşılaştırılır: plandan teslim edilen,
 * teslim edilmeyen, sonradan eklenip teslim edilen ve sonradan eklenip açık
 * kalan kartlar epic'e göre gruplu; açık kalanlarda kapanıştaki durum ve
 * devredildiği sprint.
 * Rol sunucuda kontrol edilir.
 */
export async function KapanisSonucuEkrani({ sprint }: { sprint: Parametre }) {
  const erisim = kapanisSonucuErisimi(await oturumuOku());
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

  const veri = await kapanisEkraniVerisiniOku(sprint);
  const ekran = kapanisEkrani(
    veri.durum === "hata"
      ? veri
      : {
          durum: "tamam",
          programVar: veri.program !== null,
          kapanmisSprintSayisi: veri.kapanmislar.length,
          kapanis: veri.kapanis,
          plan: veri.plan,
          sonraki: veri.sonraki
            ? {
                ad: veri.sonraki.ad,
                plan: veri.sonrakiPlan,
                kapanis: veri.sonrakiKapanis,
              }
            : null,
          etiketler: veri.etiketler,
        },
  );
  const ekipAdi = (ekip: string | null) =>
    ekip === null
      ? "Ekibi yok"
      : veri.durum === "tamam"
        ? (veri.ekipAdlari.get(ekip) ?? ekip)
        : ekip;

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Sprint sonucu"
          aciklama={[
            "Kapanmış sprintte plandan teslim edilen, teslim edilmeyen, sonradan eklenip teslim edilen ve sonradan eklenip açık kalan kartlar; kapanış anındaki kayıtla.",
          ]}
        />
        {veri.durum === "tamam" && veri.sprint && (
          <p className="inline-flex h-9 items-center gap-1.5 border border-border bg-card px-3.5 text-body-sm text-muted-foreground tabular-nums">
            <Ikon ad="takvim" className="size-4" />
            {veri.sprint.ad} · {formatGun(veri.sprint.baslangic)} –{" "}
            {formatGun(veri.sprint.bitis)}
          </p>
        )}
      </header>

      {veri.durum === "tamam" && veri.kapanmislar.length > 0 && (
        // Filtre (deneme/ui-ux, ortak filtre kavramı): "Filtrele" kutusunda
        // kapanmış sprint listesi; "Göster" adrese ?sprint= yazar.
        <FiltreFormu className="motion-safe:animate-belir">
          <AcilirFiltre
            // Varsayılan: son kapanan sprint (kapanmisSprintSec).
            etkinSayisi={
              veri.sprint &&
              veri.sprint.id !==
                veri.kapanmislar[veri.kapanmislar.length - 1].id
                ? 1
                : 0
            }
            sol={
              <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                Gösterilen:{" "}
                <span className="inline-flex items-center gap-1.5 bg-muted px-3 py-1 text-body-sm font-medium text-foreground">
                  <Ikon
                    ad="takvim"
                    className="size-3.5 text-muted-foreground"
                  />
                  {veri.sprint ? veri.sprint.ad : "—"}
                </span>
              </p>
            }
          >
            <div className="flex flex-col gap-2 divide-y divide-border">
              <fieldset className="flex flex-col gap-2 pb-2">
                <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
                  Kapanmış sprint
                  <span className="font-sans text-body-sm font-normal text-muted-foreground">
                    {veri.kapanmislar.length} sprint
                  </span>
                </legend>
                <TekliSecimListesi
                  name="sprint"
                  secili={veri.sprint ? String(veri.sprint.id) : ""}
                  secenekler={veri.kapanmislar.map((s) => ({
                    deger: String(s.id),
                    etiket: s.ad,
                  }))}
                />
              </fieldset>
              <GosterSatiri />
            </div>
          </AcilirFiltre>
        </FiltreFormu>
      )}

      {ekran.tur === "mesaj" ? (
        <Kutu>
          <p className="text-body-md text-muted-foreground">{ekran.metin}</p>
        </Kutu>
      ) : (
        <>
          <p className="text-body-sm text-muted-foreground">
            Kapanış kaydı: {formatTarih(ekran.kapanis.kayit.kapanisZamani)} ·{" "}
            {KAPANIS_DURUM_METINLERI.tamamlanan}{" "}
            {ekran.kapanis.tamamlananSayisi} ·{" "}
            {KAPANIS_DURUM_METINLERI.bekleyen} {ekran.kapanis.bekleyenSayisi}
          </p>

          {ekran.bolumler === null ? (
            <Kutu>
              <p className="text-body-md text-muted-foreground">
                {MESAJLAR.planYok}
              </p>
            </Kutu>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {ekran.bolumler.map((b, i) => (
                <Bolum key={b.grup} sira={i} bolum={b} ekipAdi={ekipAdi} />
              ))}
            </div>
          )}

          <Kutu>
            <h2 className={BOLUM_BASLIGI}>Ekiplere göre kapanış</h2>
            <div className="-mx-1 overflow-x-auto px-1">
              <table className={TABLO}>
                <thead>
                  <tr className="bg-krem">
                    <th scope="col" className={BASLIK}>
                      Ekip
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      {KAPANIS_DURUM_METINLERI.tamamlanan}
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      {KAPANIS_DURUM_METINLERI.bekleyen}
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      Toplam
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ekran.kapanis.ekipSayilari.map((e, i) => (
                    <tr
                      key={e.ekip ?? "ekipsiz"}
                      style={{ animationDelay: `${120 + i * 45}ms` }}
                      className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3`}
                    >
                      <td className={ILK_HUCRE}>
                        <span
                          className={`flex items-center gap-3 ${ILK_HUCRE_ICERIK}`}
                        >
                          <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center bg-muted font-heading text-heading-sm text-foreground transition-colors duration-200 group-hover/satir:bg-primary group-hover/satir:text-primary-foreground"
                          >
                            {ekipAdi(e.ekip).charAt(0).toLocaleUpperCase("tr")}
                          </span>
                          <span className="font-medium text-foreground">
                            {ekipAdi(e.ekip)}
                          </span>
                        </span>
                      </td>
                      <td className="text-right tabular-nums">
                        <span className="text-body-sm text-foreground">
                          {e.tamamlanan}
                        </span>
                      </td>
                      <td className="text-right tabular-nums">
                        <span className="text-body-sm text-foreground">
                          {e.bekleyen}
                        </span>
                      </td>
                      <td className="text-right font-heading text-heading-sm text-foreground tabular-nums">
                        {e.toplam}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Kutu>
        </>
      )}
    </main>
  );
}

function Kutu({
  children,
  sira = 0,
}: {
  children: React.ReactNode;
  /** Birden çok kart sırayla belirir (sira × 60 ms). */
  sira?: number;
}) {
  return (
    <section style={{ animationDelay: `${sira * 60}ms` }} className={KART}>
      {children}
    </section>
  );
}

function Bolum({
  sira,
  bolum,
  ekipAdi,
}: {
  sira: number;
  bolum: SonucBolumu;
  ekipAdi: (ekip: string | null) => string;
}) {
  return (
    <Kutu sira={sira}>
      <h2 className={BOLUM_BASLIGI}>{bolum.ad}</h2>
      <p className="font-heading text-display text-foreground tabular-nums">
        {bolum.sayi}
      </p>
      {bolum.epicler.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kart yok.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {bolum.epicler.map((e) => (
            <li
              key={e.anahtar}
              className="flex flex-col items-start gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0"
            >
              <span className="font-medium text-foreground">
                {e.anahtar} · {e.kartlar.length} kart
              </span>
              {/* PO düzeni (8 Aralık 22:07): epic satırı görünür, kartlar
                  "Kartları görüntüle" ile açılır. */}
              <details className="group/detay">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 bg-muted px-3 py-1 text-body-sm font-medium text-foreground transition-colors duration-200 hover:bg-muted-hover motion-reduce:transition-none">
                  Kartları görüntüle
                  <span className="transition-transform duration-200 ease-out group-open/detay:rotate-180 motion-reduce:transition-none">
                    <Ikon ad="asagi" className="size-3.5" />
                  </span>
                </summary>
                <ul className="mt-3 flex flex-col gap-2 border-s-2 border-border ps-4">
                  {e.kartlar.map((k) => (
                    <li key={k.id} className="flex flex-col gap-0.5">
                      <a
                        href={clickupKartAdresi(k.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-body-md text-foreground underline decoration-gri-dolgu underline-offset-2 hover:decoration-2"
                      >
                        {k.ad}
                      </a>
                      <span className="text-body-sm text-muted-foreground">
                        {ekipAdi(k.ekip)} · {k.kapanisDurumu}
                        {k.devir ? ` · ${devirMetni(k.devir)}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Kutu>
  );
}
