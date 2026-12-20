import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import { formatGun } from "@/lib/tarih";

import {
  HAFTA_GUNLERI,
  HAFTA_GUNLERI_KISA,
  type HaftaninEtkinligi,
} from "./etkinlikler";

/**
 * Haftalık sprint katılımı (tasarım: Etkinlikler V1). Tasarımdaki örnek
 * satırlar yerine bu haftanın gerçek etkinlikleri: her satır bir etkinlik,
 * çubuk etkinliğin günündedir. Gerçekleşenin katılanı yazar.
 */
export function HaftaKarti({
  baslangic,
  bitis,
  satirlar,
}: {
  baslangic: string;
  bitis: string;
  satirlar: readonly HaftaninEtkinligi[];
}) {
  return (
    <section
      aria-labelledby="hafta-karti"
      className={`${KUTU} flex flex-col gap-3`}
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="hafta-karti" className={BOLUM_BASLIGI}>
          Haftalık sprint katılımı
        </h2>
        <span className="text-body-sm text-muted-foreground">
          {formatGun(baslangic)} – {formatGun(bitis)}
        </span>
      </div>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          Bu hafta etkinlik yok
        </p>
      ) : (
        <div className="grid grid-cols-[8rem_repeat(7,minmax(0,1fr))] items-center gap-y-2 text-body-sm">
          <span />
          {HAFTA_GUNLERI.map((g, i) => (
            <abbr
              key={g}
              title={g}
              className="truncate text-center font-medium text-muted-foreground no-underline"
            >
              {HAFTA_GUNLERI_KISA[i]}
            </abbr>
          ))}
          {satirlar.map((s) => {
            const ipucu =
              s.durum === "gerceklesti"
                ? s.katilan === null
                  ? "Katılım verisi yok"
                  : `${s.katilan} kişi katıldı`
                : "Planlandı";
            return (
              <div key={s.id} className="contents">
                <span
                  className="truncate pr-2 font-medium text-foreground"
                  title={s.ad}
                >
                  {s.ad}
                </span>
                {HAFTA_GUNLERI.map((g, i) => (
                  <span
                    key={g}
                    className="flex h-6 items-center border-l border-dashed border-border px-1.5"
                  >
                    {i === s.gunSirasi && (
                      <span
                        title={ipucu}
                        aria-label={`${s.ad}, ${g}: ${ipucu}`}
                        className={`flex h-4 w-full items-center justify-center text-label ${
                          s.durum === "gerceklesti"
                            ? "bg-chart-1 text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {s.durum === "gerceklesti" && s.katilan !== null
                          ? s.katilan
                          : ""}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
