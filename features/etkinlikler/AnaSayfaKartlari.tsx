import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import {
  DUSUK_KATILIM_ESIGI,
  OZET_METINLERI as M,
} from "@/lib/etkinlik-katilim-ozeti";
import { yuzdeMetni } from "@/lib/etkinlik-katilimi";
import { formatKisaGun } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

import { anaSayfaEtkinlikleri } from "./ana-sayfa";
import { ayBasligi } from "./etkinlikler";

/**
 * Ana sayfadaki "Etkinlikler" kartı (deneme/ui-ux). Etkinlikler ekranının
 * açılış filtresiyle (bulunulan ay) iki bölüm tek kutuda:
 * - Plan özeti (T10.2): plan uyumu, gerçekleşen / planlanan.
 * - Katılım özeti (E10-T05): genel katılım oranı (sprint dışı etkinliklerde
 *   katılan ÷ kayıt), katılan sayıları ve düşük katılımlı etkinlik sayısı.
 * Altta sıradaki etkinlikler.
 */
export async function EtkinliklerKarti({ sira = 0 }: { sira?: number }) {
  const veri = await anaSayfaEtkinlikleri();
  if (veri.durum === "yetkisiz") return null;

  return (
    <PanoKarti
      baslik="Etkinlikler"
      adres={EKRANLAR.etkinlikler.adres}
      sira={sira}
      sag={
        veri.durum === "tamam" ? (
          <span className="text-body-sm text-muted-foreground">
            {ayBasligi(veri.filtre.baslangic)}
          </span>
        ) : null
      }
    >
      {veri.durum === "hata" ? (
        <PanoMesaji hata>Etkinlik verisi alınamadı.</PanoMesaji>
      ) : (
        <>
          {veri.plan.planlanan === 0 ? (
            <PanoMesaji>Bu ay planlanan etkinlik yok.</PanoMesaji>
          ) : (
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-heading text-display text-foreground tabular-nums">
                {veri.plan.uyumYuzdesi === null
                  ? "—"
                  : `%${veri.plan.uyumYuzdesi}`}
              </span>
              <span className="text-body-sm text-muted-foreground">
                plan uyumu · {veri.plan.gerceklesen} / {veri.plan.planlanan}{" "}
                gerçekleşti
              </span>
            </p>
          )}

          <section
            aria-labelledby="etkinlik-katilim-baslik"
            className="flex flex-col gap-3 border-t border-border pt-4"
          >
            <h3
              id="etkinlik-katilim-baslik"
              className="font-heading text-heading-sm text-foreground"
            >
              Etkinliklere katılım oranı
            </h3>
            {!veri.katilim.gerceklesenVar ? (
              <PanoMesaji>{M.gerceklesenYok}.</PanoMesaji>
            ) : (
              <>
                {veri.katilim.genelOran === null ? (
                  <p className="text-body-sm text-muted-foreground">
                    Genel oran için kaydı olan ve verisi kesinleşmiş sprint dışı
                    etkinlik yok.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-heading text-heading-lg text-foreground tabular-nums">
                        {yuzdeMetni(veri.katilim.genelOran)}
                      </span>
                      <span className="text-body-sm text-muted-foreground">
                        {M.genelOran.toLocaleLowerCase("tr")}
                      </span>
                    </p>
                    <div
                      aria-hidden="true"
                      className="h-2 overflow-hidden rounded-full bg-muted"
                    >
                      <span
                        className="block h-full origin-left rounded-full bg-brand motion-safe:animate-dolum"
                        style={{
                          width: `${Math.min(100, veri.katilim.genelOran)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
                <dl className="grid grid-cols-3 gap-2">
                  <Sayi
                    etiket={M.toplamKatilan}
                    deger={veri.katilim.toplamKatilan}
                  />
                  <Sayi etiket="Sprint" deger={veri.katilim.sprintKatilan} />
                  <Sayi
                    etiket="Sprint dışı"
                    deger={veri.katilim.sprintDisiKatilan}
                  />
                </dl>
                {veri.dusukKatilimli > 0 && (
                  <p className="w-fit rounded-full bg-warning-subtle px-2.5 py-0.5 text-body-sm text-foreground nokta-warning">
                    {veri.dusukKatilimli} düşük katılımlı etkinlik (%
                    {DUSUK_KATILIM_ESIGI} altı)
                  </p>
                )}
              </>
            )}
          </section>

          {veri.yaklasanlar.length > 0 && (
            <section
              aria-labelledby="etkinlik-siradaki-baslik"
              className="flex flex-col gap-2 border-t border-border pt-4"
            >
              <h3
                id="etkinlik-siradaki-baslik"
                className="font-heading text-heading-sm text-foreground"
              >
                Sıradaki
              </h3>
              <ul className="flex flex-col gap-1.5">
                {veri.yaklasanlar.map((e) => (
                  <li
                    key={e.id}
                    className="flex items-center gap-3 rounded-2xl bg-muted px-3 py-2"
                  >
                    <span className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-card py-1 text-label text-foreground tabular-nums">
                      {formatKisaGun(e.gun)}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-body-md font-medium text-foreground">
                        {e.ad}
                      </span>
                      <span className="text-body-sm text-muted-foreground">
                        {e.turAdi} · {e.baslangicSaati}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </PanoKarti>
  );
}

function Sayi({ etiket, deger }: { etiket: string; deger: number }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl bg-muted px-3 py-2">
      <dt className="text-label text-muted-foreground">{etiket}</dt>
      <dd className="font-heading text-heading-md text-foreground tabular-nums">
        {deger}
      </dd>
    </div>
  );
}
