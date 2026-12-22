import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { KatilimciDetayiEkrani } from "@/features/katilimci-detayi/KatilimciDetayiEkrani";

export const metadata: Metadata = {
  title: "Katılımcı Detayı · Program İzleme Sistemi",
};

// Ekran adrese ve oturuma bağlı; istek anında Suspense içinde çizilir.
export default function Page(props: PageProps<"/katilim/katilimcilar/[id]">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="detay" />}>
      <KatilimciDetayiEkrani params={props.params} />
    </Suspense>
  );
}
