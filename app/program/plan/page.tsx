import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { BaslangicPlaniEkrani } from "@/features/baslangic-plani/BaslangicPlaniEkrani";

export const metadata: Metadata = {
  title: "Başlangıç planı · Program İzleme Sistemi",
};

// Sprint ve hafta adresten (?sprint=&hafta=) okunduğu için sayfa isteğe göre
// oluşur; Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/plan">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="tablo" />}>
      <Plan searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Plan({
  searchParams,
}: Pick<PageProps<"/program/plan">, "searchParams">) {
  const { sprint, hafta, tarih } = await searchParams;
  return <BaslangicPlaniEkrani sprint={sprint} hafta={hafta ?? tarih} />;
}
