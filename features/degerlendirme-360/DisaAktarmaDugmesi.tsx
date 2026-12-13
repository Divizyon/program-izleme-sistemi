"use client";

import {
  csvMetni,
  DISA_AKTARMA_METINLERI as M,
  dosyaAdi,
  type DisaAktarmaGirdisi,
} from "./disa-aktarma";

/**
 * "CSV indir" (E5-T08). Dosya tarayıcıda, ekranda zaten olan veriden üretilir:
 * sunucuya yeni istek gitmez ve dosya ekranda seçili dönemi izler. Kişi
 * düzeyindeki veri dosyaya girmez (disa-aktarma.ts).
 */
export function DisaAktarmaDugmesi({
  girdi,
}: {
  girdi: Omit<DisaAktarmaGirdisi, "disaAktarmaAni">;
}) {
  function indir() {
    const an = new Date();
    const blob = new Blob([csvMetni({ ...girdi, disaAktarmaAni: an })], {
      type: "text/csv;charset=utf-8",
    });
    const adres = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = adres;
    a.download = dosyaAdi(girdi.donemAdi, an);
    a.click();
    URL.revokeObjectURL(adres);
  }

  return (
    <button
      type="button"
      onClick={indir}
      className="inline-flex h-8 items-center justify-center rounded-sm bg-muted px-3 text-body-md font-medium text-foreground hover:bg-muted-hover"
    >
      {M.dugme}
    </button>
  );
}
