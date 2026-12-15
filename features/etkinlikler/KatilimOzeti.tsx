import { SayacKarti } from "@/components/SayacKarti";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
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
    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-warning-subtle px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground nokta-warning">
      {M.dusukKatilim}
    </span>
  );
}

const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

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
      className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
    >
      <h2 className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary">
        Katılım özeti
      </h2>

      {!t.gerceklesenVar ? (
        <p className="text-body-md text-muted-foreground">{M.gerceklesenYok}</p>
      ) : (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <SayacKarti
            sira={0}
            etiket={M.toplamKatilan}
            deger={String(t.toplamKatilan)}
          />
          <SayacKarti
            sira={1}
            etiket={M.sprintKatilan}
            deger={String(t.sprintKatilan)}
          />
          <SayacKarti
            sira={2}
            etiket={M.sprintDisiKatilan}
            deger={String(t.sprintDisiKatilan)}
          />
          <SayacKarti
            sira={3}
            etiket={`${M.toplamKayit} (sprint dışı)`}
            deger={t.genelOran === null ? "—" : String(t.sprintDisiKayit)}
          />
          <SayacKarti
            sira={4}
            etiket={M.genelOran}
            deger={t.genelOran === null ? "—" : yuzdeMetni(t.genelOran)}
          />
        </dl>
      )}

      <div className="flex flex-col gap-3">
        <h3 className="font-heading text-heading-sm text-foreground">
          {M.ekipKirilimi}
        </h3>
        {kirilim.durum === "sprint_yok" ? (
          <p className="text-body-md text-muted-foreground">{M.sprintYok}</p>
        ) : kirilim.satirlar.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            {M.gerceklesenYok}
          </p>
        ) : (
          <div className="-mx-1 max-w-md overflow-x-auto px-1">
            <table className="w-full border-separate border-spacing-0 text-left text-body-md">
              <caption className="sr-only">
                Sprint etkinliklerinde ekip başına katılan kişi sayısı
              </caption>
              <thead>
                <tr className="bg-krem">
                  <th scope="col" className={BASLIK}>
                    Ekip
                  </th>
                  <th scope="col" className={`${BASLIK} text-right`}>
                    Katılan
                  </th>
                </tr>
              </thead>
              <tbody>
                {kirilim.satirlar.map((s, i) => (
                  <tr
                    key={s.ekipId ?? "yok"}
                    style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
                    className={`${SATIR} motion-safe:animate-belir [&>*]:border-b [&>*]:border-border [&>*]:px-3 [&>*]:py-3`}
                  >
                    <th
                      scope="row"
                      className={`text-left font-normal ${ILK_HUCRE} ${s.ekipId === null ? "text-muted-foreground" : "text-foreground"}`}
                    >
                      <span
                        className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}
                      >
                        {s.ad}
                      </span>
                    </th>
                    <td className="text-right tabular-nums">{s.katilan}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th
                    scope="row"
                    className="px-3 py-3 text-left font-heading text-heading-sm text-foreground"
                  >
                    Toplam
                  </th>
                  <td className="px-3 py-3 text-right font-heading text-heading-sm text-foreground tabular-nums">
                    {kirilim.toplam}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
