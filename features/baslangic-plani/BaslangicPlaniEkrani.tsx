import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { planOzeti, type PlanBolumu } from "@/lib/baslangic-plani-ozeti";
import { oturumuOku } from "@/lib/oturum";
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
import { planEkraniVerisiniOku } from "./veri";

type Parametre = string | string[] | undefined;

const SECIM_SINIFI =
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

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
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Başlangıç planı</h1>
        <p className="text-body-md text-muted-foreground">
          Sprint başında teslimi planlanan epic kartları, seçilen haftada ve
          bugüne kadar beklenen teslimler ve kartların teslim durumu.
        </p>
        {veri.durum === "tamam" && veri.sprint && (
          <p className="text-body-md text-muted-foreground">
            {veri.sprint.ad} · {formatGun(veri.sprint.baslangic)} –{" "}
            {formatGun(veri.sprint.bitis)}
          </p>
        )}
      </header>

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
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Tarih (hafta ve karşılama oranı)
            <input
              type="date"
              name="hafta"
              defaultValue={veri.haftaGunu}
              className={SECIM_SINIFI}
            />
          </label>
          <button
            type="submit"
            className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover font-medium"
          >
            Göster
          </button>
        </FiltreFormu>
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
              <PlanKarsilamaKarti
                sonuc={karsilama}
                secilenGun={veri.haftaGunu}
              />
              {ozet.durum === "var" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Bolum
                    baslik={`Seçilen hafta · ${gun(ozet.hafta.baslangic)} – ${gun(ozet.hafta.bitis)}`}
                    bolum={ozet.hafta}
                    ekipAdi={ekipAdi}
                  />
                  <Bolum
                    baslik={`Bugüne kadar · ${gun(ozet.buguneKadar.bitis)}`}
                    bolum={ozet.buguneKadar}
                    ekipAdi={ekipAdi}
                  />
                  {ozet.tarihiEksik.length > 0 && (
                    <Kutu>
                      <h2 className="text-heading-sm">
                        Teslim tarihi eksik ({ozet.tarihiEksik.length})
                      </h2>
                      <KartListesi
                        kartlar={ozet.tarihiEksik}
                        ekipAdi={ekipAdi}
                      />
                    </Kutu>
                  )}
                </div>
              )}

              <Kutu>
                <h2 className="text-heading-sm">Teslim durumu</h2>
                <table className="w-full text-body-md">
                  <thead>
                    <tr className="border-b border-border text-left text-label text-muted-foreground">
                      <th scope="col" className="px-3 py-2">
                        Epic
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        Kart
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        Kapanan
                      </th>
                      <th scope="col" className="px-3 py-2">
                        En geç ilk teslim
                      </th>
                      <th scope="col" className="px-3 py-2">
                        Teslim
                      </th>
                    </tr>
                  </thead>
                  {gruplar.map((g) => (
                    <tbody key={g.anahtar}>
                      <tr className="border-t border-border">
                        <th
                          scope="row"
                          className="px-3 py-2 text-left font-medium"
                        >
                          {g.anahtar}
                        </th>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {g.kartSayisi}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {g.kapananSayisi}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {gun(g.enGecIlkTeslim)}
                        </td>
                        <td className="px-3 py-2">
                          {teslimToplamiMetni(g.teslimToplami)}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={5} className="px-3 pb-3">
                          {/* PO (Sıla Aktaş, 8 Aralık 22:07): epic satırı görünür,
                              kartlar "Kartları görüntüle" ile açılır. Detay ekranı
                              (T-54.2) gelene kadar kart ClickUp'ta açılır. */}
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
                                    {ekipAdi(k.ekip)} · ilk teslim{" "}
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
              </Kutu>
            </>
          );
        })()
      )}

      <Link
        href="/program"
        className="text-body-sm text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
      >
        ← Ekip listesine dön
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

function Bolum({
  baslik,
  bolum,
  ekipAdi,
}: {
  baslik: string;
  bolum: PlanBolumu;
  ekipAdi: (ekip: string | null) => string;
}) {
  return (
    <Kutu>
      <h2 className="text-heading-sm">{baslik}</h2>
      <p className="font-heading text-display tabular-nums">{bolum.sayi}</p>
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
  return (
    <ul className="flex flex-col gap-1 text-body-md">
      {kartlar.map((k) => (
        <li key={k.id}>
          {k.ad} · {ekipAdi(k.ekip)} · {gun(k.ilkTeslimTarihi)}
        </li>
      ))}
    </ul>
  );
}
