import {
  ekipKirilimi,
  katilimToplamlari,
  OZET_METINLERI as M,
  type OzetEtkinligi,
} from "@/lib/etkinlik-katilim-ozeti";
import { yuzdeMetni } from "@/lib/etkinlik-katilimi";

// Etkinlik katılım özeti (E10-T05 · US-10.2.2, US-10.2.4). Kurallar
// lib/etkinlik-katilim-ozeti.ts'te; burada yalnızca çizilir. Değerler seçili
// filtrenin etkinliklerinden gelir, filtre değişince güncellenir.

/** "Düşük katılım" etiketi (DESIGN_RULES §8 durum rozeti: tonlu zemin + nokta + yazı). */
export function DusukKatilimEtiketi() {
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-sm bg-warning-subtle px-2 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground nokta-warning">
      {M.dusukKatilim}
    </span>
  );
}

function Sayi({ etiket, deger }: { etiket: string; deger: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-label text-muted-foreground">{etiket}</dt>
      <dd className="font-heading text-heading-md tabular-nums">{deger}</dd>
    </div>
  );
}

/** Toplamlar ve sprint etkinliklerinde ekip kırılımı. */
export function KatilimOzeti({
  etkinlikler,
  ekipAdlari,
}: {
  etkinlikler: readonly OzetEtkinligi[];
  ekipAdlari: Readonly<Record<string, string>>;
}) {
  const t = katilimToplamlari(etkinlikler);
  const kirilim = ekipKirilimi(
    etkinlikler,
    new Map(Object.entries(ekipAdlari)),
  );

  return (
    <section
      aria-label="Katılım özeti"
      aria-live="polite"
      className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card"
    >
      <h2 className="font-heading text-heading-sm">Katılım özeti</h2>

      {!t.gerceklesenVar ? (
        <p className="text-body-md text-muted-foreground">{M.gerceklesenYok}</p>
      ) : (
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          <Sayi etiket={M.toplamKatilan} deger={String(t.toplamKatilan)} />
          <Sayi etiket={M.sprintKatilan} deger={String(t.sprintKatilan)} />
          <Sayi
            etiket={M.sprintDisiKatilan}
            deger={String(t.sprintDisiKatilan)}
          />
          <Sayi
            etiket={`${M.toplamKayit} (sprint dışı)`}
            deger={t.genelOran === null ? "—" : String(t.sprintDisiKayit)}
          />
          <Sayi
            etiket={M.genelOran}
            deger={t.genelOran === null ? "—" : yuzdeMetni(t.genelOran)}
          />
        </dl>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-label text-muted-foreground">{M.ekipKirilimi}</h3>
        {kirilim.durum === "sprint_yok" ? (
          <p className="text-body-md text-muted-foreground">{M.sprintYok}</p>
        ) : kirilim.satirlar.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            {M.gerceklesenYok}
          </p>
        ) : (
          <table className="w-full max-w-md text-left text-body-md">
            <caption className="sr-only">
              Sprint etkinliklerinde ekip başına katılan kişi sayısı
            </caption>
            <thead className="text-label text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-3 py-2">
                  Ekip
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Katılan
                </th>
              </tr>
            </thead>
            <tbody>
              {kirilim.satirlar.map((s) => (
                <tr key={s.ekipId ?? "yok"} className="border-b border-border">
                  <th
                    scope="row"
                    className={`px-3 py-2 font-normal ${s.ekipId === null ? "text-muted-foreground" : ""}`}
                  >
                    {s.ad}
                  </th>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {s.katilan}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="px-3 py-2 font-semibold">
                  Toplam
                </th>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">
                  {kirilim.toplam}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </section>
  );
}
