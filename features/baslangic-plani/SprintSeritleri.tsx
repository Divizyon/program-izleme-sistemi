import Link from "next/link";

import { KUTU } from "@/components/gorunum";
import type { Sprint } from "@/lib/program-secimi";
import { formatGunAraligi } from "@/lib/tarih";

// Program Planı · ekip yol haritaları (Sıla Ergezen'in yol haritası görseli,
// 22 Aralık): her ekip için bir kutu; üstte "<ekip> Yol Haritası", altında
// çizgi üzerinde programın iterasyonları. İterasyona basınca o dönemin planı
// altta açılır (?sprint=). Takvim programındır, ekibe göre değişmez; bu yüzden
// kutularda aynı iterasyonlar görünür.

// Nokta ve seçili halkası: squad paleti, ekip sırasıyla.
const RENK = [
  { nokta: "bg-squad-1", halka: "ring-squad-1" },
  { nokta: "bg-squad-2", halka: "ring-squad-2" },
  { nokta: "bg-squad-3", halka: "ring-squad-3" },
  { nokta: "bg-squad-4", halka: "ring-squad-4" },
] as const;

export function SprintSeritleri({
  ekipler,
  sprintler,
  seciliId,
}: {
  ekipler: readonly { id: number; ad: string }[];
  sprintler: readonly Sprint[];
  seciliId: number | null;
}) {
  if (ekipler.length === 0 || sprintler.length === 0) return null;
  return (
    // Seçim yokken kutular ekranı eşit paylaşır, hepsi kaydırmadan görünür;
    // plan açılınca kendi yüksekliklerine iner.
    <div className={`flex flex-col gap-2 ${seciliId === null ? "flex-1" : ""}`}>
      {ekipler.map((e, k) => {
        const renk = RENK[k % RENK.length] ?? RENK[0];
        return (
          <section
            key={e.id}
            aria-label={`${e.ad} yol haritası`}
            style={{ animationDelay: `${k * 60}ms` }}
            className={`${KUTU} flex flex-1 flex-col justify-evenly gap-2 px-6! py-2!`}
          >
            <h2 className="ps-2.5 font-heading text-heading-lg font-extrabold text-foreground">
              {e.ad} Yol Haritası
            </h2>
            <div className="overflow-x-auto">
              <div className="relative min-w-180 pt-1.5">
                <span
                  aria-hidden="true"
                  className="absolute start-3 end-0 top-2.75 h-0.5 bg-accent"
                />
                <ol className="flex gap-2">
                  {sprintler.map((s) => {
                    const secili = s.id === seciliId;
                    return (
                      <li key={s.id} className="relative min-w-0 flex-1">
                        <Link
                          href={`?sprint=${s.id}`}
                          aria-current={secili ? "page" : undefined}
                          className="group/adim flex flex-col gap-1.5 focus-visible:-outline-offset-2"
                        >
                          <i
                            aria-hidden="true"
                            className={`ms-2.5 block size-3 rounded-full ${renk.nokta} ${secili ? `ring-2 ring-offset-2 ring-offset-card ${renk.halka}` : "ring-4 ring-card"}`}
                          />
                          <span
                            className={`flex flex-col px-2.5 py-1 transition-colors duration-150 group-hover/adim:bg-uzerine ${secili ? "bg-menu-secili" : ""}`}
                          >
                            <span className="truncate font-heading text-heading-md font-bold text-foreground italic">
                              {s.ad}
                            </span>
                            <span className="truncate text-body-sm font-semibold text-muted-foreground tabular-nums">
                              {formatGunAraligi(s.baslangic, s.bitis)}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
