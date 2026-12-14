import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { PlanSekmeleri } from "@/components/PlanSekmeleri";
import type { IlkGuncelKart, Kapsam } from "@/lib/ilk-guncel-plan";
import { oturumuOku } from "@/lib/oturum";
import { formatGun, formatTarih } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

import { ilkGuncelPlanErisimi } from "./erisim";
import { ekranGorunumu } from "./gorunum";
import { ilkGuncelPlanVerisiniOku } from "./veri";

type Parametre = string | string[] | undefined;

const SECIM_SINIFI =
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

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
  "ml-2 inline-flex items-center rounded-sm px-2 py-0.5 text-label text-foreground";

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
    sinif: "bg-muted nokta-notr",
  },
  "kapsamdan-cikarildi": {
    metin: "Kapsamdan çıkarıldı",
    sinif: "bg-destructive-subtle nokta-destructive",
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
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Plan ve gerçekleşme</h1>
        <p className="text-body-md text-muted-foreground">
          Sprint başında planlanan epic kartlarının ilk teslim tarihi, bugünkü
          teslim tarihi ve teslim tarihi değişen kart sayısı.
        </p>
        {veri.durum === "tamam" && veri.sprint && (
          <p className="text-body-sm text-muted-foreground">
            {veri.program ? `${veri.program.ad} · ` : ""}
            {veri.sprint.ad} · {formatGun(veri.sprint.baslangic)} –{" "}
            {formatGun(veri.sprint.bitis)}
          </p>
        )}
      </header>

      <PlanSekmeleri aktif="ilk_guncel" />

      {veri.durum === "tamam" && veri.sprintler.length > 0 && (
        <FiltreFormu className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Sprint
            <select
              name="sprint"
              defaultValue={veri.sprint ? String(veri.sprint.id) : ""}
              className={SECIM_SINIFI}
            >
              {!veri.sprint && <option value="">Sprint seçin</option>}
              {veri.sprintler.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.ad}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover font-medium"
          >
            Göster
          </button>
        </FiltreFormu>
      )}

      {gorunum.tur === "mesaj" ? (
        <Kutu>
          <p className="text-body-md text-muted-foreground">{gorunum.metin}</p>
        </Kutu>
      ) : (
        <>
          <p className="text-body-sm text-muted-foreground">
            Plan kaydı: {formatTarih(gorunum.kayitZamani)} · Teslim tarihi
            değişen: {gorunum.plan.degisenSayisi} / {gorunum.plan.kartSayisi}{" "}
            kart · Sonradan eklenen: {gorunum.plan.eklenenSayisi} · Kapsamdan
            çıkarılan: {gorunum.plan.cikarilanSayisi} · Ek kapsamdan teslim:{" "}
            {gorunum.plan.ekTeslimSayisi}
          </p>
          <p className="text-body-sm text-muted-foreground">{EK_KAPSAM_NOTU}</p>
          <Kutu>
            <table className="w-full text-body-md">
              <thead>
                <tr className="border-b border-border text-left text-label text-muted-foreground">
                  <th scope="col" className="px-3 py-2">
                    Epic
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    Kart
                  </th>
                  <th scope="col" className="px-3 py-2">
                    İlk plan tarihi
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Güncel plan tarihi
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    Değişen kart
                  </th>
                </tr>
              </thead>
              {gorunum.plan.epicler.map((g) => (
                <tbody key={g.anahtar}>
                  <tr className="border-t border-border">
                    <th scope="row" className="px-3 py-2 text-left font-medium">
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
                    </th>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {g.kartSayisi}
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      {gun(g.enGecIlkTarih)}
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      {gun(g.enGecGuncelTarih)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {g.degisenSayisi}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={5} className="px-3 pb-3">
                      {/* Plan ekranındaki düzen: epic satırı, altında kartlar.
                          Kart ClickUp'ta açılır (T-54.2 gelene kadar). */}
                      <details>
                        <summary className="cursor-pointer text-body-sm text-foreground underline decoration-primary underline-offset-2 hover:decoration-2">
                          Kartları görüntüle ({g.kartSayisi})
                        </summary>
                        <ul className="mt-2 flex flex-col gap-2">
                          {g.kartlar.map((k) => (
                            <li key={k.id} className="flex flex-col">
                              <a
                                href={clickupKartAdresi(k.id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-body-md text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
                              >
                                {k.ad}
                              </a>
                              <span className="text-body-sm text-muted-foreground">
                                <span className="font-mono">{k.id}</span> ·{" "}
                                {ekipAdi(k.ekip)} · ilk plan {gun(k.ilkTarih)} ·
                                güncel plan {guncelTarihMetni(k)}
                                {k.degisti && (
                                  <span
                                    className={`${ROZET} bg-warning-subtle nokta-warning`}
                                  >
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
                                  <span
                                    className={`${ROZET} bg-success-subtle nokta-success`}
                                  >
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
          </Kutu>
        </>
      )}

      <Link
        href={EKRANLAR.plan_ozeti.adres}
        className="text-body-sm text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
      >
        ← Plan ve gerçekleşme özetine dön
      </Link>
    </main>
  );
}

function Kutu({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
      {children}
    </section>
  );
}
