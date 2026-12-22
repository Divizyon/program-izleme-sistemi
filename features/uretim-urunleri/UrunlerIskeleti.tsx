import { IskeletDuzeni } from "@/components/EkranIskeleti";

/** Ürünler yüklenirken düzeni (yazısız): seçim satırı ve ürün kutuları. */
export function UrunlerIskeleti() {
  return (
    <IskeletDuzeni
      ustBosluk={false}
      gruplar={[
        [{ kutular: [52], duz: true }],
        [{ kutular: [560, 560], izgara: "md:grid-cols-2" }],
      ]}
    />
  );
}
