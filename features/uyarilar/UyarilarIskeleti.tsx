import { IskeletDuzeni } from "@/components/EkranIskeleti";

/** Uyarılar yüklenirken düzeni (yazısız): düğmeler ve tek liste. */
export function UyarilarIskeleti() {
  return (
    <IskeletDuzeni
      gruplar={[[{ kutular: [36], duz: true }], [{ kutular: [640] }]]}
    />
  );
}
