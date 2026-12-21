import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { CubukGrafik } from "@/components/CubukGrafik";
import { GosterSatiri } from "@/components/GosterSatiri";
import { Ikon } from "@/components/Ikon";
import { TekliSecimListesi } from "@/components/TekliSecimListesi";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, TABLO_BASLIK } from "@/components/tablo";

import { planOzeti, type PlanBolumu } from "@/lib/baslangic-plani-ozeti";
import { oturumuOku } from "@/lib/oturum";
import { sprintSec } from "@/lib/program-secimi";
import {
  planEpicleri,
  planiEpicKartlarinaSuz,
  teslimToplamiMetni,
} from "@/lib/plan-epicleri";
import { planKarsilamaOrani } from "@/lib/plan-karsilama-orani";
import type { PlanEpigi } from "@/lib/sprint-baslangic-plani";
import { formatGun, formatTarih } from "@/lib/tarih";

import { baslangicPlaniErisimi } from "./erisim";
import { ekranGorunumu, MESAJLAR } from "./gorunum";
import { PlanKarsilamaKarti } from "./PlanKarsilamaKarti";
import { SprintSeritleri } from "./SprintSeritleri";
import { planEkraniVerisiniOku } from "./veri";
import { AC_KAPA_OZET } from "@/components/ac-kapa";
import { BOLUM_BASLIGI, KUTU, SAYFA } from "@/components/gorunum";

type Parametre = string | string[] | undefined;

// Filtre kutusundaki tarih alanı (TarihAraligiSecici ile aynı görünüm).
const SECIM_SINIFI =
  "h-9 w-full border border-border bg-muted px-3 text-body-md text-foreground tabular-nums transition-colors duration-200 hover:bg-muted-hover focus-visible:border-ring focus-visible:bg-card";

/** Liste kartlarında ilk görünen kart sayısı (deneme/ui-ux). */
const ILK_GORUNEN = 3;

const KART = `${KUTU} flex flex-col gap-4`;

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";

// Tek şerit başlık: krem bant, uçları yuvarlak.
const BASLIK = TABLO_BASLIK;

// Epic satırı ve altındaki kart satırı birlikte vurgulanır (tbody grubu).
// Bu tabloda satır hover zemini yok (deneme/ui-ux): genel tbody tr:hover
// zemini de kapatılır.
const GRUP_SATIRI = "hover:bg-transparent";

const BAGLANTI_SINIFI =
  "text-body-md text-foreground underline decoration-gri-dolgu underline-offset-2 hover:decoration-2";

const gun = (g: string | null) => (g === null ? "—" : formatGun(g));

/** Kartın ClickUp adresi; kart detay ekranı (T-54.2) gelince oraya bağlanır. */
export function clickupKartAdresi(kartId: string): string {
  return `https://app.clickup.com/t/${encodeURIComponent(kartId)}`;
}

/**
 * Sprint başlangıç planı ve teslimler (T-41.2 · T-42.1, US-41 · US-42).
 * Plan kaydı (T-41.1) sprint başında alınır; burada seçilen haftanın ve
 * bugüne kadarki planı ayrı sayılarla, altında epic'lere göre gruplu teslim
 * durumu görünür. Yalnızca epic etiketli kartlar (lib/plan-epicleri.ts).
 * Rol sunucuda kontrol edilir.
 */
export async function BaslangicPlaniEkrani({
  sprint,
  hafta,
}: {
  sprint: Parametre;
  hafta: Parametre;
}) {
  const erisim = baslangicPlaniErisimi(await oturumuOku());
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

  const veri = await planEkraniVerisiniOku({ sprint, hafta });
  const gorunum = ekranGorunumu(
    veri.durum === "hata"
      ? veri
      : {
          durum: "tamam",
          programVar: veri.program !== null,
          sprintSayisi: veri.sprintler.length,
          sprintSecili: veri.sprint !== null,
          plan: veri.plan,
        },
  );
  const ekipAdi = (ekip: string | null) =>
    ekip === null
      ? "—"
      : veri.durum === "tamam"
        ? (veri.ekipAdlari.get(ekip) ?? ekip)
        : ekip;

  return (
    <main className={SAYFA}>
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Sprint Planı"
          aciklama={[
            "Sprint başında teslimi planlanan epic kartları, seçilen haftada ve bugüne kadar beklenen teslimler ve kartların teslim durumu.",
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

      {veri.durum === "tamam" && (
        <SprintSeritleri
          ekipler={veri.ekipler}
          sprintler={veri.sprintler}
          seciliId={veri.sprint?.id ?? null}
        />
      )}

      {veri.durum === "tamam" && veri.sprintler.length > 0 && (
        // Filtre (deneme/ui-ux, ortak filtre kavramı): "Filtrele" kutusunda
        // sprint listesi ve tarih; "Göster" adrese ?sprint= ve ?hafta= yazar.
        <section aria-label="Filtreler" className="motion-safe:animate-belir">
          <FiltreFormu>
            <AcilirFiltre
              etkinSayisi={
                (veri.sprint &&
                veri.sprint.id !==
                  sprintSec(veri.sprintler, undefined, veri.bugun)?.id
                  ? 1
                  : 0) + (veri.haftaGunu !== veri.bugun ? 1 : 0)
              }
              sol={
                <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                  Gösterilen:{" "}
                  <span className="inline-flex items-center gap-1.5 py-1 text-body-sm font-medium text-foreground">
                    <Ikon
                      ad="takvim"
                      className="size-3.5 text-muted-foreground"
                    />
                    {veri.sprint ? veri.sprint.ad : "Sprint seçilmedi"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 py-1 text-body-sm font-medium text-foreground tabular-nums">
                    {formatGun(veri.haftaGunu)}
                  </span>
                </p>
              }
            >
              <div className="flex flex-col gap-2 divide-y divide-border">
                <fieldset className="flex flex-col gap-2 pb-2">
                  <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
                    Sprint
                    <span className="font-sans text-body-sm font-normal text-muted-foreground">
                      {veri.sprintler.length} sprint
                    </span>
                  </legend>
                  <TekliSecimListesi
                    name="sprint"
                    secili={veri.sprint ? String(veri.sprint.id) : ""}
                    secenekler={[
                      ...(!veri.sprint
                        ? [{ deger: "", etiket: "Sprint seçin" }]
                        : []),
                      ...veri.sprintler.map((s) => ({
                        deger: String(s.id),
                        etiket: s.ad,
                      })),
                    ]}
                  />
                </fieldset>
                <div className="pt-2 pb-2">
                  <label className="flex flex-col gap-1 px-3 text-label text-muted-foreground">
                    Tarih (hafta ve karşılama oranı)
                    <input
                      type="date"
                      lang="tr"
                      name="hafta"
                      defaultValue={veri.haftaGunu}
                      className={SECIM_SINIFI}
                    />
                  </label>
                </div>
                <GosterSatiri />
              </div>
            </AcilirFiltre>
          </FiltreFormu>
        </section>
      )}

      {gorunum.tur === "mesaj" || veri.durum === "hata" ? (
        <Kutu>
          <p className="text-body-md text-muted-foreground">
            {gorunum.tur === "mesaj" ? gorunum.metin : MESAJLAR.hata}
          </p>
        </Kutu>
      ) : (
        (() => {
          const plan = planiEpicKartlarinaSuz(gorunum.kayit, veri.etiketler);
          if (plan.epicler.length === 0) {
            return (
              <Kutu>
                <p className="text-body-md text-muted-foreground">
                  {MESAJLAR.epicYok}
                </p>
              </Kutu>
            );
          }
          const ozet = planOzeti(plan, veri.haftaGunu, veri.bugun);
          const karsilama = planKarsilamaOrani(
            { kayit: plan, guncelDurumlar: veri.guncelDurumlar },
            veri.haftaGunu,
          );
          const gruplar = planEpicleri(
            gorunum.kayit,
            veri.etiketler,
            veri.guncelDurumlar,
          );
          return (
            <>
              <p className="text-body-sm text-muted-foreground">
                Plan kaydı: {formatTarih(gorunum.kayit.kayitZamani)}
              </p>
              {/* Oran kartı ekranın tamamına yayılmaz (deneme/ui-ux); altında
                  Teslim durumu tablosu, liste kartları tablonun altında. */}
              <div className="md:max-w-xl">
                <PlanKarsilamaKarti
                  sonuc={karsilama}
                  secilenGun={veri.haftaGunu}
                />
              </div>

              <Kutu>
                <h2 className={BOLUM_BASLIGI}>Teslim durumu</h2>
                <CubukGrafik
                  ad="Epic bazında zamanında, geç ve gecikmiş teslim"
                  seriler={["Zamanında", "Geç", "Gecikmiş"]}
                  satirlar={gruplar.map((g) => ({
                    ad: g.anahtar,
                    degerler: [
                      g.teslimToplami.zamaninda,
                      g.teslimToplami.gec,
                      g.teslimToplami.gecikmis,
                    ],
                  }))}
                  bicim={(d) => `${d} kart`}
                  aciklama="Kart sayıları aşağıdaki tablonun Teslim sütunuyla aynı; bugün teslim, açık ve doğrulanamayan kartlar grafikte yok."
                />
                <div className="-mx-1 overflow-x-auto px-1">
                  <table className={TABLO}>
                    <thead>
                      <tr className="bg-krem">
                        <th scope="col" className={BASLIK}>
                          Epic
                        </th>
                        <th scope="col" className={`${BASLIK} text-right`}>
                          Kart
                        </th>
                        <th scope="col" className={`${BASLIK} text-right`}>
                          Kapanan
                        </th>
                        <th scope="col" className={BASLIK}>
                          En geç ilk teslim
                        </th>
                        <th scope="col" className={BASLIK}>
                          Teslim
                        </th>
                      </tr>
                    </thead>
                    {gruplar.map((g, i) => (
                      <tbody
                        key={g.anahtar}
                        style={{ animationDelay: `${120 + i * 45}ms` }}
                        className="group/satir motion-safe:animate-belir"
                      >
                        <tr
                          className={`${GRUP_SATIRI} [&>*]:px-3 [&>*]:pt-3 [&>*]:pb-1`}
                        >
                          <th
                            scope="row"
                            className={`text-left font-medium text-foreground ${ILK_HUCRE}`}
                          >
                            <span className={`flex ${ILK_HUCRE_ICERIK}`}>
                              {g.anahtar}
                            </span>
                          </th>
                          <td className="text-right tabular-nums">
                            {g.kartSayisi}
                          </td>
                          <td className="text-right tabular-nums">
                            {g.kapananSayisi}
                          </td>
                          <td className="whitespace-nowrap tabular-nums">
                            {gun(g.enGecIlkTeslim)}
                          </td>
                          <td className="text-muted-foreground">
                            {teslimToplamiMetni(g.teslimToplami)}
                          </td>
                        </tr>
                        <tr className={GRUP_SATIRI}>
                          <td
                            colSpan={5}
                            className="border-b border-border px-3 pt-1 pb-3 whitespace-normal"
                          >
                            {/* PO (Sıla Aktaş, 8 Aralık 22:07): epic satırı görünür,
                              kartlar "Kartları görüntüle" ile açılır. Detay ekranı
                              (T-54.2) gelene kadar kart ClickUp'ta açılır. */}
                            <details className="group/detay">
                              <summary className={AC_KAPA_OZET}>
                                Kartları görüntüle ({g.kartSayisi})
                                <span className="transition-transform duration-200 ease-out group-open/detay:rotate-180 motion-reduce:transition-none">
                                  <Ikon ad="asagi" className="size-3.5" />
                                </span>
                              </summary>
                              <ul className="mt-3 flex flex-col gap-2 border-s-2 border-border ps-4">
                                {g.kartlar.map((k) => (
                                  <li
                                    key={k.id}
                                    className="flex flex-col gap-0.5"
                                  >
                                    <a
                                      href={clickupKartAdresi(k.id)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={BAGLANTI_SINIFI}
                                    >
                                      {k.ad}
                                    </a>
                                    <span className="text-body-sm text-muted-foreground">
                                      <span className="font-mono">{k.id}</span>{" "}
                                      · {ekipAdi(k.ekip)} · ilk teslim{" "}
                                      {gun(k.hedefGun)}
                                      {k.kapanisZamani
                                        ? ` · kapanış ${formatTarih(k.kapanisZamani)}`
                                        : ""}{" "}
                                      · {k.metin}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </details>
                          </td>
                        </tr>
                      </tbody>
                    ))}
                  </table>
                </div>
              </Kutu>

              {/* Liste kartları tablonun altında, ekranı eşit iki sütunda
                  kaplar (deneme/ui-ux). */}
              <div className="grid items-start gap-4 md:grid-cols-2">
                {ozet.durum === "var" && (
                  <>
                    <Bolum
                      sira={0}
                      baslik={`Seçilen hafta · ${gun(ozet.hafta.baslangic)} – ${gun(ozet.hafta.bitis)}`}
                      bolum={ozet.hafta}
                      ekipAdi={ekipAdi}
                    />
                    <Bolum
                      sira={1}
                      baslik={`Bugüne kadar · ${gun(ozet.buguneKadar.bitis)}`}
                      bolum={ozet.buguneKadar}
                      ekipAdi={ekipAdi}
                    />
                    {ozet.tarihiEksik.length > 0 && (
                      <Kutu sira={2}>
                        <h2 className={BOLUM_BASLIGI}>
                          Teslim tarihi eksik ({ozet.tarihiEksik.length})
                        </h2>
                        <KartListesi
                          kartlar={ozet.tarihiEksik}
                          ekipAdi={ekipAdi}
                        />
                      </Kutu>
                    )}
                  </>
                )}
              </div>
            </>
          );
        })()
      )}

      <Link
        href="/program"
        className="inline-flex w-fit items-center gap-1.5 py-1 text-body-sm text-muted-foreground transition-colors duration-200 hover:text-foreground motion-reduce:transition-none"
      >
        ← Ekip listesine dön
      </Link>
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
  baslik,
  bolum,
  ekipAdi,
}: {
  sira: number;
  baslik: string;
  bolum: PlanBolumu;
  ekipAdi: (ekip: string | null) => string;
}) {
  return (
    <Kutu sira={sira}>
      <h2 className={BOLUM_BASLIGI}>{baslik}</h2>
      <p className="font-heading text-display text-foreground tabular-nums">
        {bolum.sayi}
      </p>
      {bolum.bosMetni ? (
        <p className="text-body-md text-muted-foreground">{bolum.bosMetni}</p>
      ) : (
        <KartListesi kartlar={bolum.epicler} ekipAdi={ekipAdi} />
      )}
    </Kutu>
  );
}

function KartListesi({
  kartlar,
  ekipAdi,
}: {
  kartlar: readonly PlanEpigi[];
  ekipAdi: (ekip: string | null) => string;
}) {
  const satir = (k: PlanEpigi) => (
    <li key={k.id} className="text-foreground">
      {k.ad} · {ekipAdi(k.ekip)} · {gun(k.ilkTeslimTarihi)}
    </li>
  );
  const ilk = kartlar.slice(0, ILK_GORUNEN);
  const kalan = kartlar.slice(ILK_GORUNEN);
  return (
    <div className="flex flex-col gap-1.5">
      <ul className="flex flex-col gap-1.5 border-s-2 border-border ps-4 text-body-md">
        {ilk.map(satir)}
      </ul>
      {/* İlk üç kart görünür; kalanı "Daha fazla göster" ile açılır
          (deneme/ui-ux). JavaScript gerektirmez. Düğme listenin altında
          kalsın diye özet en sona dizilir. */}
      {kalan.length > 0 && (
        <details className="group flex flex-col gap-1.5">
          <summary className={`order-last ${AC_KAPA_OZET}`}>
            <span className="group-open:hidden">
              Daha fazla göster ({kalan.length})
            </span>
            <span className="hidden group-open:inline">Daha az göster</span>
            <Ikon
              ad="asagi"
              className="size-3.5 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <ul className="flex flex-col gap-1.5 border-s-2 border-border ps-4 text-body-md">
            {kalan.map(satir)}
          </ul>
        </details>
      )}
    </div>
  );
}
