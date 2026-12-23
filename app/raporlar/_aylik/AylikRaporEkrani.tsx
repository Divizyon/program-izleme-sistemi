import { BaslikIpucu } from "@/components/BaslikIpucu";
import { KUTU, SAYFA } from "@/components/gorunum";

import { RAPOR_BASLIGI } from "./dugmeler";
import { KatilimSeyriGrafigi } from "./KatilimSeyriGrafigi";
import { turGrubuBilgisi } from "@/lib/etkinlik-turu";
import { oturumuOku } from "@/lib/oturum";
import { formatGun } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

import { raporlarErisimi } from "@/features/raporlar/erisim";

import { EtkinlikDokumu } from "./EtkinlikDokumu";
import { AktifKatilimciGrafigi, PlanHalkasi, PROGRAM_RENGI } from "./grafikler";
import { ArsivPenceresi, type ArsivOgesi } from "./ArsivPenceresi";
import {
  ayAdi,
  arsivAylari,
  ayiOku,
  aylikRaporModeli,
  type AylikRaporModeli,
} from "./model";
import { PdfOnizleme } from "./PdfOnizleme";
import { aylikRaporVerisiniOku } from "./veri";

const RAPORLAR_ACIKLAMASI =
  "Aylık rapor; geçmiş aylar Rapor arşivi'nden açılır. Tarih ve saatler Türkiye saatine göredir.";

/**
 * Yetkisiz ya da oturumsuz istekte gösterilen metin; null ise erişim var.
 * Program Raporu kendi ekranının kuralını verir.
 */
export async function erisimMesaji(
  erisimi: typeof raporlarErisimi,
): Promise<string | null> {
  const erisim = erisimi(await oturumuOku());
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
}: {
  ay: string | string[] | undefined;
}) {
  const mesaj = await erisimMesaji(raporlarErisimi);
  if (mesaj) return <ErisimMesaji metin={mesaj} />;

  const veri = await aylikRaporVerisiniOku();
  const buAy = veri.bugun.slice(0, 7);
  const ilkAy = (
    veri.programlar?.yazilim.programBaslangic ??
    veri.aktiflik?.[0]?.gun ??
    [...(veri.etkinlikler ?? [])].map((e) => e.gun).sort()[0] ??
    veri.bugun
  ).slice(0, 7);
  const aralik = { ilk: ilkAy < buAy ? ilkAy : buAy, son: buAy };
  const ay = ayiOku(ayParametresi, aralik);
  const model = aylikRaporModeli({ ...veri, ay });
  const arsiv: ArsivOgesi[] = arsivAylari(aralik).map((a) => ({
    anahtar: a,
    ad: ayAdi(a),
    href: `${EKRANLAR.raporlar.adres}?ay=${a}`,
    guncel: a === buAy,
    secili: a === ay,
  }));

  return (
    <main className={SAYFA}>
      <header className="motion-safe:animate-belir">
        <BaslikIpucu baslik="Raporlar" aciklama={[RAPORLAR_ACIKLAMASI]} />
      </header>

      <div className="flex flex-col gap-5">
        {/* Başlık, ay ve alt çizgi kalktı (Sıla Aktaş, 23 Aralık); yalnız
            arşivden açılan ayın adı yazar, bu ayla karışmasın. */}
        <section
          aria-label="Rapor dönemi"
          className="flex flex-wrap items-center gap-x-4 gap-y-3"
        >
          {ay !== buAy && <h2 className={RAPOR_BASLIGI}>{model.baslik}</h2>}
          <p className="ml-auto text-label text-muted-foreground">
            Hazırlanma tarihi{" "}
            <b className="font-bold text-foreground tabular-nums">
              {formatGun(veri.bugun)}
            </b>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <RaporAraclari
              model={model}
              hazirlanma={formatGun(veri.bugun)}
              arsiv={arsiv}
            />
          </div>
        </section>
        {model.veriVar ? (
          <AylikRaporIcerigi model={model} />
        ) : (
          <section className={`${KUTU} py-16 text-center`}>
            <p className="text-body-md text-muted-foreground">
              {model.baslik} için hazırlanmış rapor yok.
            </p>
          </section>
        )}
      </div>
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
      {/* Sayı kartları ve Ekip karşılaştırması kalktı (Sıla Aktaş, 23 Aralık);
          kartlar yalnız PDF'in ilk sayfasında. */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="katilim-seyri"
          className={`${KUTU} flex min-w-0 flex-col gap-4`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="katilim-seyri" className={`${RAPOR_BASLIGI} grow`}>
              Katılım seyri
            </h2>
            {model.seyir && (
              <ul
                aria-label="Seriler"
                className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-muted-foreground"
              >
                {model.seyir.programlar.map((p) => (
                  <li key={p.kod} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`h-1 w-3.5 ${PROGRAM_RENGI[p.kod].zemin}`}
                    />
                    {p.ad}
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
            <KatilimSeyriGrafigi seyir={model.seyir} />
          ) : (
            <p className="py-10 text-center text-body-md text-muted-foreground">
              Veri yok
            </p>
          )}
        </section>

        <section
          aria-labelledby="aktif-katilimci"
          className={`${KUTU} flex min-w-0 flex-col gap-3`}
        >
          <h2 id="aktif-katilimci" className={RAPOR_BASLIGI}>
            Aktif katılımcı
          </h2>
          {model.aktif ? (
            <AktifKatilimci aktif={model.aktif} />
          ) : (
            <p className="py-10 text-center text-body-md text-muted-foreground">
              Veri yok
            </p>
          )}
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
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
                <span aria-hidden="true" className="size-2.5 bg-grafik" />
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

function AktifKatilimci({
  aktif,
}: {
  aktif: NonNullable<AylikRaporModeli["aktif"]>;
}) {
  const son = aktif.haftalar.at(-1);
  return (
    <>
      {son && (
        <p className="font-heading text-heading-lg text-foreground tabular-nums">
          {son.kisi}{" "}
          <span className="text-heading-sm text-muted-foreground">
            / {son.payda}
          </span>
        </p>
      )}
      <AktifKatilimciGrafigi aktif={aktif} />
    </>
  );
}
