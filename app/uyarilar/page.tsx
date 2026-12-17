import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { UyarilarEkrani } from "@/features/uyarilar/UyarilarEkrani";

export const metadata: Metadata = {
  title: "Uyarılar · Program İzleme Sistemi",
};

// Süzme adresten (?tur=, ?ekip=, ?konu=, ?karar=) okunur; ekran oturuma
// bağlıdır ve her açılışta hesaplamayı çalıştırır. Bu yüzden istek anında,
// Suspense içinde çizilir.
export default function Page(props: PageProps<"/uyarilar">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="kartli-tablo" />}>
      <Liste searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Liste({
  searchParams,
}: Pick<PageProps<"/uyarilar">, "searchParams">) {
  const { tur, ekip, konu, karar } = await searchParams;
  return <UyarilarEkrani tur={tur} ekip={ekip} konu={konu} karar={karar} />;
}
