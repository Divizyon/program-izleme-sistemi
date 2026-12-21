import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { UrunDetayiEkrani } from "@/features/uretim-urunleri/UrunDetayiEkrani";

export const metadata: Metadata = {
  title: "Ürün detayı · Program İzleme Sistemi",
};

// Ekran adrese ve oturuma bağlı; istek anında Suspense içinde çizilir.
export default function Page(props: PageProps<"/uretim/[id]">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="detay" />}>
      <UrunDetayiEkrani params={props.params} />
    </Suspense>
  );
}
