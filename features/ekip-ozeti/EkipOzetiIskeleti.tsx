import { IskeletDuzeni } from "@/components/EkranIskeleti";

/** Ekip özeti yüklenirken düzeni: kartlar, grafik. */
export function EkipOzetiIskeleti() {
  return (
    <IskeletDuzeni gruplar={[[{ kutular: [467] }], [{ kutular: [430] }]]} />
  );
}
