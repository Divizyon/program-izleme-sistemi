import { IskeletDuzeni } from "@/components/EkranIskeleti";

/** 360° sonuçları yüklenirken düzeni (yazısız): 1. sayfanın kutuları. */
export function Degerlendirme360Iskeleti() {
  return (
    <IskeletDuzeni gruplar={[[{ kutular: [277] }], [{ kutular: [475] }]]} />
  );
}
