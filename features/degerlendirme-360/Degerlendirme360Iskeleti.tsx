import { IskeletDuzeni } from "@/components/EkranIskeleti";

/** 360° sonuçları yüklenirken düzeni (yazısız): 1. sayfanın kutuları. */
export function Degerlendirme360Iskeleti() {
  return (
    <IskeletDuzeni
      ustBosluk={false}
      gruplar={[
        [{ kutular: [321] }],
        [
          {
            kutular: [691, 691],
            izgara: "min-[90rem]:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]",
          },
        ],
        [{ kutular: [149] }],
        [{ kutular: [95] }],
      ]}
    />
  );
}
