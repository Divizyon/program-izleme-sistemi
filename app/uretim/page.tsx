import type { Metadata } from "next";
import { Suspense } from "react";

import { UretimUrunleriEkrani } from "@/features/uretim-urunleri/UretimUrunleriEkrani";
import { UrunlerIskeleti } from "@/features/uretim-urunleri/UrunlerIskeleti";

export const metadata: Metadata = {
  title: "Ürünler · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<UrunlerIskeleti />}>
      <UretimUrunleriEkrani />
    </Suspense>
  );
}
