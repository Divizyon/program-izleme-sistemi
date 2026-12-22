import { IskeletDuzeni } from "@/components/EkranIskeleti";

/** Ekip özeti yüklenirken düzeni: düğme satırı, kartlar, grafik, tablo. */
export function EkipOzetiIskeleti() {
  return (
    <IskeletDuzeni
      ustBosluk={false}
      gruplar={[
        [{ kutular: [36], duz: true }],
        [{ kutular: [467] }],
        [{ kutular: [430] }],
        [{ kutular: [336] }],
      ]}
    />
  );
}
