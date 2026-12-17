import type { ReactNode } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { FiltreFormu } from "@/components/FiltreFormu";
import { GosterSatiri } from "@/components/GosterSatiri";
import { TekliSecimListesi } from "@/components/TekliSecimListesi";

import { SPRINT_PARAMETRESI, TUM_EKIPLER, type IsinEkibi } from "./liste";

/**
 * Tamamlanan / Bekleyen işler ekranlarının araç satırı (deneme/ui-ux): solda
 * liste geçişi, sağda seçili filtreler ve "Filtrele". Filtrede ekip seçilir;
 * "Tüm ekipler" bütün ekiplerin işlerini gösterir. Program ve seçili sprint
 * gizli alanla korunur; Göster'e basınca aynı listede kalınır.
 */
export function EkipFiltresi({
  programId,
  sprintId,
  ekipler,
  secili,
  sol,
  sag,
}: {
  programId: number;
  sprintId: number | null;
  ekipler: readonly IsinEkibi[];
  /** Seçili ekip anahtarı; yoksa bütün ekipler. */
  secili: string | undefined;
  sol: ReactNode;
  sag?: ReactNode;
}) {
  return (
    <FiltreFormu>
      <input type="hidden" name="program" value={String(programId)} />
      {sprintId !== null && (
        <input
          type="hidden"
          name={SPRINT_PARAMETRESI}
          value={String(sprintId)}
        />
      )}
      <AcilirFiltre etkinSayisi={secili ? 1 : 0} sol={sol} sag={sag}>
        <div className="flex flex-col gap-2">
          <fieldset className="flex flex-col gap-2">
            <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
              Ekip
              <span className="font-sans text-body-sm font-normal text-muted-foreground">
                {ekipler.length} ekip
              </span>
            </legend>
            <TekliSecimListesi
              name="ekip"
              secili={secili ?? ""}
              secenekler={[
                { deger: "", etiket: TUM_EKIPLER },
                ...ekipler.map((e) => ({ deger: e.anahtar, etiket: e.ad })),
              ]}
            />
          </fieldset>
          <GosterSatiri />
        </div>
      </AcilirFiltre>
    </FiltreFormu>
  );
}
