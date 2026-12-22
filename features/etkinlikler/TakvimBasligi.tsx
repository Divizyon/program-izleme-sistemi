import { Ikon } from "@/components/Ikon";

import { ayBasligi, ayKaydir } from "./etkinlikler";

const OK =
  "inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";

/**
 * Takvim kartının başlığı: program adı, ay ve ay geçişi. Direktörlük Özeti ve
 * Etkinlikler ekranında aynı.
 */
export function TakvimBasligi({
  program,
  ay,
  aySec,
}: {
  /** Programın adı (başlığın üstündeki etiket). */
  program: string;
  /** Gösterilen ayın ilk günü. */
  ay: string;
  aySec: (ay: string) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        {/* tasarim-kurallari-yoksay: kartın üst etiketi kehribar (PO tasarımı, 21 Aralık). */}
        <p className="text-label font-semibold tracking-wider text-vurgu-yazi uppercase">
          {program}
        </p>
        {/* tasarim-kurallari-yoksay: kart başlığı çizgisiz (Direktörlük Özeti, PO tasarımı 21 Aralık). */}
        <h2
          className="mt-0.5 font-heading text-heading-md text-foreground"
          aria-live="polite"
        >
          Etkinlik takvimi · {ayBasligi(ay)}
        </h2>
      </div>
      <div className="flex gap-1.5">
        <button
          type="button"
          className={OK}
          aria-label="Önceki ay"
          onClick={() => aySec(ayKaydir(ay, -1))}
        >
          <span className="rotate-180">
            <Ikon ad="asagi" className="size-4 -rotate-90" />
          </span>
        </button>
        <button
          type="button"
          className={OK}
          aria-label="Sonraki ay"
          onClick={() => aySec(ayKaydir(ay, 1))}
        >
          <Ikon ad="asagi" className="size-4 -rotate-90" />
        </button>
      </div>
    </div>
  );
}
