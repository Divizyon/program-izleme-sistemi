import type { GelisimProgrami } from "@/lib/gelisim-programi";
import { ornekMi } from "@/lib/ornek-program-verisi";

/** Programın sayıları gerçek değilse "Örnek veri" yazar. */
export function OrnekVeriEtiketi({
  program,
}: {
  program: GelisimProgrami | null;
}) {
  if (!program || !ornekMi(program)) return null;
  return (
    <span className="ms-2 inline-block rounded-sm border border-border bg-muted px-1.5 py-0.5 text-label font-semibold tracking-normal whitespace-nowrap text-foreground normal-case">
      Örnek veri
    </span>
  );
}
