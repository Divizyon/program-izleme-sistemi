import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import {
  ILK_HUCRE,
  ILK_HUCRE_ICERIK,
  SATIR,
  TABLO_BASLIK,
} from "@/components/tablo";
import { formatOran } from "@/lib/devam";

import { YorumAlani } from "./DirektorYorumu";
import { gunMetni, type SayiKarti, type SprintRaporuModeli } from "./model";
import { DURUM_ZEMINI, EKIP_DURUMU, KART_SERIDI, ekipZemini } from "./renkler";

// Raporlar · Sprint raporu V1'in ekrandaki bölümleri (PO-S tuvali). PDF
// sayfaları aynı modelden SprintPdfOnizleme'de çizilir.

function Kartlar({
  kartlar,
  sutun,
}: {
  kartlar: SayiKarti[];
  /** Geniş ekrandaki sütun sınıfı. */
  sutun: string;
}) {
  return (
    <dl className={`grid gap-3 sm:grid-cols-2 ${sutun}`}>
      {kartlar.map((k) => (
        <div
          key={k.etiket}
          className={`flex min-w-0 flex-col gap-0.5 rounded-md border border-l-4 border-border bg-card px-3.5 py-2.5 ${KART_SERIDI[k.renk]}`}
        >
          <dt className="text-body-sm text-muted-foreground">{k.etiket}</dt>
          <dd className="font-heading text-heading-lg text-foreground tabular-nums">
            {k.deger ?? "Veri yok"}
            {k.deger !== null && k.ek && (
              <span className="ms-1 text-body-sm font-semibold text-muted-foreground">
                {k.ek}
              </span>
            )}
          </dd>
          <dd className="truncate text-body-sm text-muted-foreground">
            {k.alt}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Bolum({
  id,
  baslik,
  ek,
  children,
}: {
  id: string;
  baslik: string;
  ek?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={`${KUTU} flex min-w-0 flex-col gap-4`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id={id} className={`${BOLUM_BASLIGI} grow`}>
          {baslik}
        </h2>
        {ek && <span className="text-body-sm text-muted-foreground">{ek}</span>}
      </div>
      {children}
    </section>
  );
}

function Ilerleme({ oran, zemin }: { oran: number | null; zemin: string }) {
  return (
    <span aria-hidden="true" className="block h-2 w-full bg-muted">
      {oran !== null && oran > 0 && (
        <span
          className={`block h-full ${zemin}`}
          style={{ width: `${Math.min(oran, 100)}%` }}
        />
      )}
    </span>
  );
}

export function SprintRaporuIcerigi({ model }: { model: SprintRaporuModeli }) {
  return (
    <>
      <Bolum id="sprint-plan" baslik="Sprint hedefi ve plan">
        <Kartlar kartlar={model.plan} sutun="xl:grid-cols-5" />
      </Bolum>

      <Bolum id="sprint-tamamlanma" baslik="Tamamlanma durumu">
        <Kartlar kartlar={model.tamamlanma} sutun="lg:grid-cols-3" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-3">
            <h3 className="font-heading text-body-md font-bold text-foreground">
              Durum dağılımı · {model.toplam} kart
            </h3>
            <div
              role="img"
              aria-label={`Durum dağılımı: ${model.durumlar
                .map((d) => `${d.ad} ${d.sayi}`)
                .join(", ")}`}
              className="flex h-5 gap-0.5 overflow-hidden rounded-md bg-card"
            >
              {model.durumlar.map((d) => (
                <span
                  key={d.ad}
                  title={`${d.ad}: ${d.sayi}`}
                  className={`block h-full ${DURUM_ZEMINI[d.renk]}`}
                  style={{ flexGrow: d.sayi, flexBasis: 0 }}
                />
              ))}
            </div>
            <ul className="grid gap-x-7 gap-y-2 sm:grid-cols-2">
              {model.durumlar.map((d) => (
                <li
                  key={d.ad}
                  className="flex items-center gap-2 text-body-sm text-muted-foreground"
                >
                  <span
                    aria-hidden="true"
                    className={`size-2.5 shrink-0 ${DURUM_ZEMINI[d.renk]}`}
                  />
                  <span className="min-w-0 flex-1 truncate">{d.ad}</span>
                  <b className="font-heading text-foreground tabular-nums">
                    {d.sayi}
                  </b>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex min-w-0 flex-col gap-2.5">
            <h3 className="font-heading text-body-md font-bold text-foreground">
              Epic bazında ve toplam ilerleme
            </h3>
            {model.epicler.length === 0 && (
              <p className="text-body-sm text-muted-foreground">
                Epic etiketli kart yok.
              </p>
            )}
            <ul className="flex flex-col gap-2.5">
              {model.epicler.map((e) => {
                const oran =
                  e.toplam === 0 ? null : (e.kapanan / e.toplam) * 100;
                return (
                  <li key={e.anahtar} className="flex flex-col gap-1">
                    <span className="flex items-center gap-2 text-body-sm">
                      <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                        {e.ad}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {e.kapanan} / {e.toplam}
                      </span>
                      <b className="w-14 text-end font-heading text-foreground tabular-nums">
                        {formatOran(oran)}
                      </b>
                    </span>
                    <Ilerleme oran={oran} zemin={ekipZemini(e.ekipSirasi)} />
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-col gap-1 border-t border-border pt-2">
              <span className="flex items-center gap-2 text-body-sm">
                <span className="flex-1 font-bold text-foreground">Toplam</span>
                <span className="text-muted-foreground tabular-nums">
                  {model.tamamlanan} / {model.toplam}
                </span>
                <b className="w-14 text-end font-heading text-foreground tabular-nums">
                  {formatOran(model.ilerleme)}
                </b>
              </span>
              <Ilerleme oran={model.ilerleme} zemin="bg-foreground" />
            </div>
          </div>
        </div>
      </Bolum>

      <Bolum
        id="sprint-zaman"
        baslik="Zaman performansı"
        ek={
          model.ortalamaGecikme === null
            ? "Geciken iş yok"
            : `Ortalama gecikme ${gunMetni(model.ortalamaGecikme)}`
        }
      >
        <Kartlar kartlar={model.zaman} sutun="lg:grid-cols-3 2xl:grid-cols-6" />
      </Bolum>

      <div className="grid gap-5 xl:grid-cols-2">
        <Bolum id="sprint-risk" baslik="Risk ve engeller">
          <div className="overflow-x-auto">
            <table className="w-full text-body-md">
              <thead>
                <tr className="bg-krem">
                  <th scope="col" className={`${TABLO_BASLIK} text-start`}>
                    Dış bağımlılık
                  </th>
                  <th scope="col" className={`${TABLO_BASLIK} text-start`}>
                    Bağımlı olunan taraf
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td
                    colSpan={2}
                    className="px-3 py-8 text-center text-body-md text-muted-foreground"
                  >
                    Dış bağımlılık kaydı henüz tutulmuyor.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Bolum>

        <Bolum id="sprint-ekip" baslik="Ekip görünümü">
          <EkipTablosu model={model} />
          {model.geride.length > 0 && (
            <div className="flex flex-col gap-1.5 rounded-md border border-destructive bg-destructive-subtle px-3.5 py-2.5">
              <h3 className="font-heading text-body-md font-bold text-foreground">
                Geride kalan ekipler
              </h3>
              <ul className="flex flex-col gap-1">
                {model.geride.map((g) => (
                  <li key={g.ad} className="text-body-sm text-foreground">
                    <b className="font-heading">{g.ad}</b> · {g.aciklama}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Bolum>
      </div>

      <Bolum id="sprint-kapanis" baslik="Sprint kapanışı">
        <Kartlar kartlar={model.kapanis} sutun="xl:grid-cols-4" />
        <YorumAlani />
      </Bolum>
    </>
  );
}

function EkipTablosu({ model }: { model: SprintRaporuModeli }) {
  if (model.ekipler.length === 0)
    return (
      <p className="py-8 text-center text-body-md text-muted-foreground">
        Bu sprintte ekip yok.
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-body-md">
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={`${TABLO_BASLIK} text-start`}>
              Ekip
            </th>
            <th scope="col" className={`${TABLO_BASLIK} text-end`}>
              US
            </th>
            <th scope="col" className={`${TABLO_BASLIK} text-start`}>
              İlerleme
            </th>
            <th scope="col" className={`${TABLO_BASLIK} text-end`}>
              Devam
            </th>
            <th scope="col" className={`${TABLO_BASLIK} text-start`}>
              Durum
            </th>
          </tr>
        </thead>
        <tbody>
          {model.ekipler.map((e, i) => (
            <tr key={e.anahtar} className={`${SATIR} border-b border-border`}>
              <th
                scope="row"
                className={`${ILK_HUCRE} px-3 py-2.5 text-start font-normal`}
              >
                <span className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}>
                  <span
                    aria-hidden="true"
                    className={`size-2.5 shrink-0 ${ekipZemini(i)}`}
                  />
                  {e.ad}
                </span>
              </th>
              <td className="px-3 py-2.5 text-end whitespace-nowrap text-muted-foreground tabular-nums">
                {e.kapanan} / {e.toplam}
              </td>
              <td className="px-3 py-2.5">
                <span className="flex min-w-28 items-center gap-2">
                  <Ilerleme oran={e.ilerleme} zemin={ekipZemini(i)} />
                  <b className="w-12 shrink-0 text-end text-body-sm text-foreground tabular-nums">
                    {formatOran(e.ilerleme)}
                  </b>
                </span>
              </td>
              <td className="px-3 py-2.5 text-end font-semibold text-foreground tabular-nums">
                {formatOran(e.devam)}
              </td>
              <td className="px-3 py-2.5">
                <span
                  className={`inline-flex items-center px-2 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground ${EKIP_DURUMU[e.durum].rozet}`}
                >
                  {e.durum}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-foreground">
            <th scope="row" className="px-3 py-2.5 text-start font-semibold">
              Program ortalaması
            </th>
            <td className="px-3 py-2.5 text-end whitespace-nowrap text-muted-foreground tabular-nums">
              {model.tamamlanan} / {model.toplam}
            </td>
            <td className="px-3 py-2.5 font-semibold text-foreground tabular-nums">
              {formatOran(model.ilerleme)}
            </td>
            <td className="px-3 py-2.5 text-end font-semibold text-foreground tabular-nums">
              {formatOran(model.programDevam)}
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
