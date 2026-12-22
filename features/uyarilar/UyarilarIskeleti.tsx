import { IskeletDuzeni } from "@/components/EkranIskeleti";

/** Uyarılar yüklenirken düzeni (yazısız): düğmeler, açık uyarılar, ayarlar, geçmiş. */
export function UyarilarIskeleti() {
  return (
    <IskeletDuzeni
      gruplar={[
        [{ kutular: [36], duz: true }],
        [{ kutular: [605] }],
        [{ kutular: [307] }],
        [{ kutular: [640] }],
      ]}
    />
  );
}
