import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { UretimUrunleriEkrani } from "@/features/uretim-urunleri/UretimUrunleriEkrani";

export const metadata: Metadata = {
  title: "Ürünler · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="kartli-tablo" />}>
      <UretimUrunleriEkrani />
    </Suspense>
  );
}
