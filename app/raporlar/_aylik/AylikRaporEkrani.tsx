import { BaslikIpucu } from "@/components/BaslikIpucu";
import { KUTU, SAYFA } from "@/components/gorunum";

import { AYLIK_KART_RENGI, RAPOR_BASLIGI } from "./dugmeler";
import { EkipSeyriGrafigi } from "./EkipSeyriGrafigi";
import { SATIR, TABLO_BASLIK } from "@/components/tablo";
import { formatOran } from "@/lib/devam";
import { turGrubuBilgisi } from "@/lib/etkinlik-turu";
import { oturumuOku } from "@/lib/oturum";
import { formatGun } from "@/lib/tarih";

import { raporlarErisimi } from "@/features/raporlar/erisim";

import { EtkinlikDokumu } from "./EtkinlikDokumu";
import { AktifKatilimciGrafigi, ekipRengi, PlanHalkasi } from "./grafikler";
import { ArsivPenceresi, type ArsivOgesi } from "./ArsivPenceresi";
import {
  ayAdi,
  arsivAylari,
  ayiOku,
  aylikRaporModeli,
  type AylikRaporModeli,
} from "./model";
import { PdfOnizleme } from "./PdfOnizleme";
import { raporAdresi, RaporSeridi } from "./RaporSeridi";
import { RaporGecisi } from "./gecis";
import { aylikRaporVerisiniOku } from "./veri";

export const RAPORLAR_ACIKLAMASI =
  "Aylık rapor ve sprint raporu; geçmiş dönemler Rapor arşivi'nden açılır. Tarih ve saatler Türkiye saatine göredir.";

/** Yetkisiz ya da oturumsuz istekte gösterilen metin; null ise erişim var. */
export async function raporlarErisimMesaji(): Promise<string | null> {
  const erisim = raporlarErisimi(await oturumuOku());
  if (erisim === 200) return null;
  return erisim === 401
    ? "Bu ekranı görmek için giriş yapın."
    : "403 Yetkisiz Erişim";
}

export function ErisimMesaji({ metin }: { metin: string }) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <p
        role="alert"
        className="text-heading-md text-foreground nokta-destructive"
      >
        {metin}
      </p>
    </main>
  );
}

/**
 * Raporlar · Aylık rapor V1. Rol sunucuda kontrol edilir; yetkisi olmayan
 * role ekran ve veri hiç render edilmez. Ay adresten (?ay=YYYY-AA) okunur;
 * seçilebilir aylar programın başladığı aydan bulunulan aya kadardır.
 * Sayılar Direktörlük Özeti ve Etkinlikler ekranının okumalarından gelir.
 */
export async function AylikRaporEkrani({
  ay: ayParametresi,
  sprint,
}: {
  ay: string | string[] | undefined;
  /** Sprint raporuna dönüşte seçili sprint korunur. */
  sprint: string | string[] | undefined;
}) {
  const mesaj = await raporlarErisimMesaji();
  if (mesaj) return <ErisimMesaji metin={mesaj} />;

  const veri = await aylikRaporVerisiniOku();
  const buAy = veri.bugun.slice(0, 7);
  const ilkAy = (
    veri.ekip?.programBaslangic ??
    veri.aktiflik?.[0]?.gun ??
    [...(veri.etkinlikler ?? [])].map((e) => e.gun).sort()[0] ??
    veri.bugun
  ).slice(0, 7);
  const aralik = { ilk: ilkAy < buAy ? ilkAy : buAy, son: buAy };
  const ay = ayiOku(ayParametresi, aralik);
  const model = aylikRaporModeli({ ...veri, ay });
  const seciliSprint =
    typeof sprint === "string" && /^[1-9]\d*$/.test(sprint)
      ? Number(sprint)
      : null;
  const arsiv: ArsivOgesi[] = arsivAylari(aralik).map((a) => ({
    anahtar: a,
    ad: ayAdi(a),
    href: raporAdresi("aylik", { ay: a, sprint: seciliSprint }),
    guncel: a === buAy,
    secili: a === ay,
  }));

  return (
    <main className={SAYFA}>
      <header className="motion-safe:animate-belir">
        <BaslikIpucu baslik="Raporlar" aciklama={[RAPORLAR_ACIKLAMASI]} />
      </header>

      <RaporGecisi gorunum="aylik">
        <RaporSeridi
          gorunum="aylik"
          ust="DİVİZYON · PROGRAM İZLEME"
          baslik="Aylık rapor"
          alt={model.baslik}
          tarih={formatGun(veri.bugun)}
          gecisAdresi={raporAdresi("sprint", { ay, sprint: seciliSprint })}
          araclar={
            <RaporAraclari
              model={model}
              hazirlanma={formatGun(veri.bugun)}
              arsiv={arsiv}
            />
          }
        />
        {model.veriVar ? (
          <AylikRaporIcerigi model={model} />
        ) : (
          <section className={`${KUTU} py-16 text-center`}>
            <p className="text-body-md text-muted-foreground">
              {model.baslik} için hazırlanmış rapor yok.
            </p>
          </section>
        )}
      </RaporGecisi>
    </main>
  );
}

/**
 * Aylık raporun düğmeleri: Rapor arşivi ve PDF indir (önizleme). Veri yoksa
 * PDF indir yok; arşivden başka ay seçilebilir.
 */
export function RaporAraclari({
  model,
  hazirlanma,
  arsiv,
}: {
  model: AylikRaporModeli;
  hazirlanma: string;
  arsiv: ArsivOgesi[];
}) {
  return (
    <>
      <ArsivPenceresi altBaslik="Geçmiş aylık raporlar" ogeler={arsiv} />
      {model.veriVar && <PdfOnizleme model={model} hazirlanma={hazirlanma} />}
    </>
  );
}

export function AylikRaporIcerigi({ model }: { model: AylikRaporModeli }) {
  return (
    <>
      {/* PDF'in ilk sayfasındaki kartlar: üstte renkli çizgi, etiket, değer. */}
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {model.kartlar.map((k, i) => (
          <div
            key={k.etiket}
            style={{ animationDelay: `${i * 60}ms` }}
            className={`${KUTU} relative flex flex-col gap-1 overflow-hidden p-4! pt-5!`}
          >
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-1 ${AYLIK_KART_RENGI[i] ?? "bg-chart-1"}`}
            />
            <dt className="text-body-sm text-muted-foreground">{k.etiket}</dt>
            <dd className="flex flex-col gap-1">
              <span className="font-heading text-display font-extrabold text-foreground tabular-nums">
                {k.deger ?? "Veri yok"}
                {k.ek && (
                  <span className="ms-2 text-heading-md text-muted-foreground">
                    {k.ek}
                  </span>
                )}
              </span>
              {k.alt && (
                <span className="text-body-sm text-muted-foreground">
                  {k.alt}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="ekip-seyri"
          className={`${KUTU} flex min-w-0 flex-col gap-4`}
        >
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 grow">
              <h2 id="ekip-seyri" className={RAPOR_BASLIGI}>
                Ekip katılım seyri
              </h2>
              <p className="mt-1 text-body-sm text-muted-foreground">
                Ekiplerin toplam etkinlik katılımı · son{" "}
                {model.seyir?.etiketler.length ?? 0} hafta
                {model.seyir?.sonDevamEdiyor ? " (son hafta sürüyor)" : ""}
              </p>
            </div>
            {model.seyir && (
              <ul
                aria-label="Seriler"
                className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-muted-foreground"
              >
                {model.seyir.ekipler.map((e, i) => (
                  <li key={e.id} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`h-1 w-3.5 ${ekipRengi(i).zemin}`}
                    />
                    {e.ad}
                  </li>
                ))}
                <li className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="w-3.5 border-t-2 border-dashed border-muted-foreground"
                  />
                  Program ortalaması
                </li>
              </ul>
            )}
          </div>
          {model.seyir ? (
            <EkipSeyriGrafigi seyir={model.seyir} />
          ) : (
            <p className="py-10 text-center text-body-md text-muted-foreground">
              Veri yok
            </p>
          )}
        </section>

        <section
          aria-labelledby="ekip-karsilastirma"
          className={`${KUTU} flex min-w-0 flex-col gap-3`}
        >
          <div>
            <h2 id="ekip-karsilastirma" className={RAPOR_BASLIGI}>
              Ekip karşılaştırması
            </h2>
            {model.karsilastirma && (
              <p className="mt-1 text-body-sm text-muted-foreground">
                {model.karsilastirma.son} haftası · bir önceki haftaya göre
              </p>
            )}
          </div>
          {model.karsilastirma ? (
            <KarsilastirmaTablosu k={model.karsilastirma} />
          ) : (
            <p className="py-10 text-center text-body-md text-muted-foreground">
              Veri yok
            </p>
          )}
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,0.9fr)_minmax(0,1.5fr)]">
        <section
          aria-labelledby="aktif-katilimci"
          className={`${KUTU} flex min-w-0 flex-col gap-3`}
        >
          <h2 id="aktif-katilimci" className={RAPOR_BASLIGI}>
            Aktif katılımcı
          </h2>
          {model.aktif ? (
            <>
              <p className="font-heading text-heading-lg text-foreground tabular-nums">
                {model.aktif.son.kisi}{" "}
                <span className="text-heading-sm text-muted-foreground">
                  / {model.aktif.son.payda}
                </span>
              </p>
              <AktifKatilimciGrafigi aktif={model.aktif} />
            </>
          ) : (
            <p className="py-10 text-center text-body-md text-muted-foreground">
              Veri yok
            </p>
          )}
        </section>

        <section
          aria-labelledby="plan-gerceklesen"
          className={`${KUTU} flex min-w-0 flex-col gap-3`}
        >
          <div>
            <h2 id="plan-gerceklesen" className={RAPOR_BASLIGI}>
              Planlanan ve gerçekleşen
            </h2>
            <p className="mt-1 text-body-sm text-muted-foreground">
              {model.plan.not}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <PlanHalkasi
              gerceklesen={model.plan.gerceklesen}
              planlanan={model.plan.planlanan}
            />
            <dl className="flex min-w-0 flex-1 flex-col gap-1.5 text-body-sm">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 bg-chart-1" />
                <dt className="flex-1 text-muted-foreground">Gerçekleşen</dt>
                <dd className="font-semibold text-foreground tabular-nums">
                  {model.plan.gerceklesen}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 bg-muted" />
                <dt className="flex-1 text-muted-foreground">Planlanan</dt>
                <dd className="font-semibold text-foreground tabular-nums">
                  {model.plan.planlanan}
                </dd>
              </div>
            </dl>
          </div>
          <h3 className="text-label font-medium text-muted-foreground">
            Türe göre
          </h3>
          <ul className="flex flex-col gap-2.5">
            {model.plan.turler.map((t) => {
              const renk = turGrubuBilgisi(t.kod).zemin;
              const doluluk =
                t.planlanan === 0 ? 0 : (t.gerceklesen / t.planlanan) * 100;
              return (
                <li key={t.kod} className="flex flex-col gap-1">
                  <span className="flex items-center gap-2 text-body-sm text-foreground">
                    <span
                      aria-hidden="true"
                      className={`size-2.5 shrink-0 ${renk}`}
                    />
                    <span className="flex-1">{t.ad}</span>
                    <span className="font-semibold tabular-nums">
                      {t.gerceklesen} / {t.planlanan}
                    </span>
                  </span>
                  <span aria-hidden="true" className="h-1.5 w-full bg-muted">
                    {doluluk > 0 && (
                      <span
                        className={`block h-full ${renk}`}
                        style={{ width: `${doluluk}%` }}
                      />
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <EtkinlikDokumu satirlar={model.dokum} />
      </div>
    </>
  );
}

function Fark({ deger }: { deger: number | null }) {
  if (deger === null) return <span className="text-muted-foreground">—</span>;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground ${
        deger > 0
          ? "bg-success-subtle nokta-success"
          : deger < 0
            ? "bg-destructive-subtle nokta-destructive"
            : "bg-muted nokta-notr"
      }`}
    >
      {deger > 0 ? `▲ +${deger}` : deger < 0 ? `▼ ${deger}` : "0"} puan
    </span>
  );
}

function KarsilastirmaTablosu({
  k,
}: {
  k: NonNullable<AylikRaporModeli["karsilastirma"]>;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-body-md">
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={`${TABLO_BASLIK} text-start`}>
              Ekip
            </th>
            <th scope="col" className={`${TABLO_BASLIK} text-end`}>
              {k.onceki}
            </th>
            <th scope="col" className={`${TABLO_BASLIK} text-end`}>
              {k.son}
            </th>
            <th scope="col" className={`${TABLO_BASLIK} text-start`}>
              Fark
            </th>
          </tr>
        </thead>
        <tbody>
          {k.satirlar.map((s, i) => (
            <tr key={s.id} className={`${SATIR} border-b border-border`}>
              <th scope="row" className="px-3 py-2.5 text-start font-normal">
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`size-2.5 shrink-0 ${ekipRengi(i).zemin}`}
                  />
                  {s.ad}
                </span>
              </th>
              <td className="px-3 py-2.5 text-end text-muted-foreground tabular-nums">
                {formatOran(s.onceki)}
              </td>
              <td className="px-3 py-2.5 text-end font-semibold text-foreground tabular-nums">
                {formatOran(s.son)}
              </td>
              <td className="px-3 py-2.5">
                <Fark deger={s.fark} />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-foreground">
            <th scope="row" className="px-3 py-2.5 text-start font-semibold">
              Program ortalaması
            </th>
            <td className="px-3 py-2.5 text-end text-muted-foreground tabular-nums">
              {formatOran(k.program.onceki)}
            </td>
            <td className="px-3 py-2.5 text-end font-semibold text-foreground tabular-nums">
              {formatOran(k.program.son)}
            </td>
            <td className="px-3 py-2.5">
              <Fark deger={k.program.fark} />
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
