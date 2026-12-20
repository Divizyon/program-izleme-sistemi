import Link from "next/link";

import { KUTU } from "@/components/gorunum";
import type { Sprint } from "@/lib/program-secimi";
import { formatGunAraligi } from "@/lib/tarih";

// Sprint planı V1 (tuval, Sıla Aktaş 19.12 02.30): her squad için bir şerit;
// solda squad, sağda programın haftaları. Haftaya basınca o sprintin planı
// açılır (?sprint=). Sprint takvimi programındır, squad'a göre değişmez; bu
// yüzden şeritlerde aynı haftalar görünür.

// Tuvaldeki hafta çizgisi sırası: ilk hafta kehribar, sonra squad paleti.
const CIZGI = [
  "bg-kehribar",
  "bg-squad-1",
  "bg-squad-2",
  "bg-squad-3",
  "bg-squad-4",
] as const;
const kod = (id: number) => String(id).padStart(2, "0");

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
    <div className="flex flex-col gap-3">
      {ekipler.map((e, k) => (
        <section
          key={e.id}
          aria-label={`${e.ad} sprint planı`}
          style={{
            animationDelay: `${k * 60}ms`,
            gridTemplateColumns: `230px repeat(${sprintler.length}, minmax(0, 1fr))`,
          }}
          className={`${KUTU} grid min-h-32 overflow-x-auto p-0!`}
        >
          <div className="relative flex min-w-0 flex-col justify-center gap-1.5 border-r border-border px-5 py-4">
            <i
              aria-hidden="true"
              className="absolute inset-x-0 top-0 block h-1 origin-left bg-kehribar motion-safe:animate-cubuk-dol"
            />
            <span className="sp-ust text-foreground">SQUAD {kod(e.id)}</span>
            <span className="truncate font-heading text-heading-sm font-extrabold text-foreground">
              {e.ad}
            </span>
          </div>
          {sprintler.map((s, i) => {
            const secili = s.id === seciliId;
            return (
              <Link
                key={s.id}
                href={`?sprint=${s.id}`}
                aria-current={secili ? "page" : undefined}
                className={`relative flex min-w-0 flex-col justify-center gap-1.5 border-r border-border px-3 py-4 transition-colors duration-150 last:border-r-0 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring ${secili ? "bg-menu-secili" : ""}`}
              >
                <i
                  aria-hidden="true"
                  style={{ animationDelay: `${i * 100}ms` }}
                  className={`absolute inset-x-0 top-0 block h-1 origin-left motion-safe:animate-cubuk-dol ${CIZGI[i % CIZGI.length]}`}
                />
                <span
                  className={`truncate font-heading font-bold text-foreground ${sprintler.length > 5 ? "text-body-sm" : "text-body-md"}`}
                >
                  {s.ad}
                </span>
                <span className="truncate text-body-sm font-semibold text-menu-secili-yazi tabular-nums">
                  {formatGunAraligi(s.baslangic, s.bitis)}
                </span>
              </Link>
            );
          })}
        </section>
      ))}
    </div>
  );
}
