import { IskeletDuzeni } from "@/components/EkranIskeleti";

/** Ekip özeti yüklenirken düzeni: sekme, açıklama, kartlar, grafik, tablo. */
export function EkipOzetiIskeleti() {
  return (
    <IskeletDuzeni
      ustBosluk={false}
      gruplar={[
        [
          { kutular: [58], duz: true },
          { kutular: [18], duz: true },
        ],
        [{ kutular: [467] }],
        [{ kutular: [430] }],
        [{ kutular: [336] }],
      ]}
    />
  );
}
