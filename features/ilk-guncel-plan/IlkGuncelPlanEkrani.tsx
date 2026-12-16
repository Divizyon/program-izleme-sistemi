import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { GosterSatiri } from "@/components/GosterSatiri";
import { Ikon } from "@/components/Ikon";
import { PlanSekmeleri } from "@/components/PlanSekmeleri";
import { TekliSecimListesi } from "@/components/TekliSecimListesi";
import { ILK_HUCRE, ILK_HUCRE_ICERIK } from "@/components/tablo";
import type { IlkGuncelKart, Kapsam } from "@/lib/ilk-guncel-plan";
import { istanbulGunu } from "@/lib/devam";
import { oturumuOku } from "@/lib/oturum";
import { sprintSec } from "@/lib/program-secimi";
import { formatGun, formatTarih } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

import { ilkGuncelPlanErisimi } from "./erisim";
import { ekranGorunumu } from "./gorunum";
import { ilkGuncelPlanVerisiniOku } from "./veri";

type Parametre = string | string[] | undefined;

const KART =
  "kart flex flex-col gap-4 border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";

// Tek şerit başlık: krem bant, uçları yuvarlak.
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground";

// Epic satırı ve altındaki kart satırı birlikte vurgulanır (tbody grubu).
// Bu tabloda satır hover'ı yok (deneme/ui-ux): genel tbody tr:hover zemini de
// kapatılır.
const GRUP_SATIRI = "hover:bg-transparent";

const BAGLANTI_SINIFI =
  "text-body-md text-foreground underline decoration-gri-dolgu underline-offset-2 hover:decoration-2";

const gun = (g: string | null) => (g === null ? "—" : formatGun(g));

/** Kartın ClickUp adresi; kart detay ekranı (T-54.2) gelince oraya bağlanır. */
function clickupKartAdresi(kartId: string): string {
  return `https://app.clickup.com/t/${encodeURIComponent(kartId)}`;
}

/** Kartın güncel tarih hücresindeki metin. */
export function guncelTarihMetni(kart: IlkGuncelKart): string {
  if (kart.kartYok) return "Kart ClickUp'ta yok";
  return gun(kart.guncelTarih);
}

const ROZET =
  "ml-2 inline-flex items-center text-body-sm font-normal text-foreground";

/** Sonradan eklenip kapanan kartın rozeti (T-44.2). */
export const EK_KAPSAMDAN_TESLIM = "Ek kapsamdan teslim";

/** Teslim açığıyla ilişki (T-44.2): plan karşılama oranı ilk plana göredir. */
export const EK_KAPSAM_NOTU =
  "Kapsamdan çıkarılan epic ilk planın teslim açığında kalır; ek kapsamdan teslim edilen epic plan karşılama oranına girmez.";

/** Kapsam rozeti (T-44.2); planlı kartta rozet yok. */
export const KAPSAM_ROZETI: Record<
  Exclude<Kapsam, "planli">,
  { metin: string; sinif: string }
> = {
  "sonradan-eklendi": {
    metin: "Sonradan eklendi",
    sinif: "nokta-notr",
  },
  "kapsamdan-cikarildi": {
    metin: "Kapsamdan çıkarıldı",
    sinif: "nokta-destructive",
  },
};

/**
 * İlk ve güncel plan (T-44.1, US-44): plan ve gerçekleşmenin alt sekmesi.
 * Seçilen sprintte, sprint başı planındaki teslim tarihi (ilk) ile kartın
 * bugünkü teslim tarihi (güncel) epic'lere göre gruplu; her epic'te teslim
 * tarihi değişen kart sayısı. Değişikliğin zamanı gösterilmez (ekran görev
 * geçmişini okumaz). Kural lib/ilk-guncel-plan.ts'te. Rol sunucuda kontrol
 * edilir.
 */
export async function IlkGuncelPlanEkrani({ sprint }: { sprint: Parametre }) {
  const erisim = ilkGuncelPlanErisimi(await oturumuOku());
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

  const veri = await ilkGuncelPlanVerisiniOku(sprint);
  const gorunum = ekranGorunumu(
    veri.durum === "hata"
      ? veri
      : {
          durum: "tamam",
          programVar: veri.program !== null,
          sprintSayisi: veri.sprintler.length,
          sprintSecili: veri.sprint !== null,
          plan: veri.plan,
          etiketler: veri.etiketler,
          guncelTarihler: veri.guncelTarihler,
          guncelKartlar: veri.guncelKartlar,
        },
  );
  const ekipAdi = (ekip: string | null) =>
    ekip === null
      ? "—"
      : veri.durum === "tamam"
        ? (veri.ekipAdlari.get(ekip) ?? ekip)
        : ekip;

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Plan ve gerçekleşme"
          aciklama={[
            "Sprint başında planlanan epic kartlarının ilk teslim tarihi, bugünkü teslim tarihi ve teslim tarihi değişen kart sayısı.",
          ]}
        />
        {veri.durum === "tamam" && veri.sprint && (
          <p className="inline-flex h-9 items-center gap-1.5 border border-border bg-card px-3.5 text-body-sm text-muted-foreground tabular-nums">
            <Ikon ad="takvim" className="size-4" />
            {veri.program ? `${veri.program.ad} · ` : ""}
            {veri.sprint.ad} · {formatGun(veri.sprint.baslangic)} –{" "}
            {formatGun(veri.sprint.bitis)}
          </p>
        )}
      </header>

      <div className="flex flex-wrap items-end justify-between gap-3 motion-safe:animate-belir">
        <PlanSekmeleri aktif="ilk_guncel" />

        {veri.durum === "tamam" && veri.sprintler.length > 0 && (
          // Filtre (deneme/ui-ux, ortak filtre kavramı): "Filtrele" kutusunda
          // sprint listesi; "Göster" adrese ?sprint= yazar.
          <FiltreFormu>
            <AcilirFiltre
              etkinSayisi={
                veri.sprint &&
                veri.sprint.id !==
                  sprintSec(veri.sprintler, undefined, istanbulGunu(new Date()))
                    ?.id
                  ? 1
                  : 0
              }
              sol={null}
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
                <GosterSatiri />
              </div>
            </AcilirFiltre>
          </FiltreFormu>
        )}
      </div>

      {gorunum.tur === "mesaj" ? (
        <Kutu>
          <p className="text-body-md text-muted-foreground">{gorunum.metin}</p>
        </Kutu>
      ) : (
        <>
          <div className="flex flex-col gap-1.5 motion-safe:animate-belir">
            <p className="text-body-sm text-muted-foreground">
              Plan kaydı: {formatTarih(gorunum.kayitZamani)} · Teslim tarihi
              değişen: {gorunum.plan.degisenSayisi} / {gorunum.plan.kartSayisi}{" "}
              kart · Sonradan eklenen: {gorunum.plan.eklenenSayisi} · Kapsamdan
              çıkarılan: {gorunum.plan.cikarilanSayisi} · Ek kapsamdan teslim:{" "}
              {gorunum.plan.ekTeslimSayisi}
            </p>
            <p className="text-body-sm text-muted-foreground">
              {EK_KAPSAM_NOTU}
            </p>
          </div>
          <Kutu>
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
                    <th scope="col" className={BASLIK}>
                      İlk plan tarihi
                    </th>
                    <th scope="col" className={BASLIK}>
                      Güncel plan tarihi
                    </th>
                    <th scope="col" className={`${BASLIK} text-right`}>
                      Değişen kart
                    </th>
                  </tr>
                </thead>
                {gorunum.plan.epicler.map((g, i) => (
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
                        <span
                          className={`flex flex-wrap items-center gap-y-1 ${ILK_HUCRE_ICERIK}`}
                        >
                          {g.anahtar}
                          {g.eklenenSayisi > 0 && (
                            <span
                              className={`${ROZET} ${KAPSAM_ROZETI["sonradan-eklendi"].sinif}`}
                            >
                              {g.eklenenSayisi} sonradan eklendi
                            </span>
                          )}
                          {g.cikarilanSayisi > 0 && (
                            <span
                              className={`${ROZET} ${KAPSAM_ROZETI["kapsamdan-cikarildi"].sinif}`}
                            >
                              {g.cikarilanSayisi} kapsamdan çıkarıldı
                            </span>
                          )}
                        </span>
                      </th>
                      <td className="text-right tabular-nums">
                        {g.kartSayisi}
                      </td>
                      <td className="whitespace-nowrap tabular-nums">
                        {gun(g.enGecIlkTarih)}
                      </td>
                      <td className="whitespace-nowrap tabular-nums">
                        {gun(g.enGecGuncelTarih)}
                      </td>
                      <td className="text-right tabular-nums">
                        <span
                          className={`text-body-sm ${g.degisenSayisi > 0 ? "text-foreground" : "text-muted-foreground"}`}
                        >
                          {g.degisenSayisi}
                        </span>
                      </td>
                    </tr>
                    <tr className={GRUP_SATIRI}>
                      <td
                        colSpan={5}
                        className="border-b border-border px-3 pt-1 pb-3 whitespace-normal"
                      >
                        {/* Plan ekranındaki düzen: epic satırı, altında kartlar.
                          Kart ClickUp'ta açılır (T-54.2 gelene kadar). */}
                        <details className="group/detay">
                          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 border border-border bg-card px-3 py-1 text-body-sm font-medium text-foreground transition-colors duration-200 hover:border-foreground motion-reduce:transition-none">
                            Kartları görüntüle ({g.kartSayisi})
                            <span className="transition-transform duration-200 ease-out group-open/detay:rotate-180 motion-reduce:transition-none">
                              <Ikon ad="asagi" className="size-3.5" />
                            </span>
                          </summary>
                          <ul className="mt-3 flex flex-col gap-2 border-s-2 border-border ps-4">
                            {g.kartlar.map((k) => (
                              <li key={k.id} className="flex flex-col gap-0.5">
                                <a
                                  href={clickupKartAdresi(k.id)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={BAGLANTI_SINIFI}
                                >
                                  {k.ad}
                                </a>
                                <span className="text-body-sm text-muted-foreground">
                                  <span className="font-mono">{k.id}</span> ·{" "}
                                  {ekipAdi(k.ekip)} · ilk plan {gun(k.ilkTarih)}{" "}
                                  · güncel plan {guncelTarihMetni(k)}
                                  {k.degisti && (
                                    <span className={`${ROZET} nokta-warning`}>
                                      Değişti
                                    </span>
                                  )}
                                  {k.kapsam !== "planli" && (
                                    <span
                                      className={`${ROZET} ${KAPSAM_ROZETI[k.kapsam].sinif}`}
                                    >
                                      {KAPSAM_ROZETI[k.kapsam].metin}
                                    </span>
                                  )}
                                  {k.ekKapsamdanTeslim && (
                                    <span className={`${ROZET} nokta-success`}>
                                      {EK_KAPSAMDAN_TESLIM}
                                    </span>
                                  )}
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
        </>
      )}

      <Link
        href={EKRANLAR.plan_ozeti.adres}
        className="inline-flex w-fit items-center gap-1.5 py-1 text-body-sm text-muted-foreground transition-colors duration-200 hover:text-foreground motion-reduce:transition-none"
      >
        ← Plan ve gerçekleşme özetine dön
      </Link>
    </main>
  );
}

function Kutu({ children }: { children: React.ReactNode }) {
  return <section className={KART}>{children}</section>;
}
