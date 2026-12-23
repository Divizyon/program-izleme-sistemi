import { IskeletDuzeni } from "@/components/EkranIskeleti";

/** Ekip özeti yüklenirken düzeni: kartlar, grafik. */
export function EkipOzetiIskeleti() {
  return (
    <IskeletDuzeni
      ustBosluk={false}
      gruplar={[[{ kutular: [467] }], [{ kutular: [430] }]]}
    />
  );
}
