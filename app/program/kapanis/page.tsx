import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { KapanisSonucuEkrani } from "@/features/kapanis-sonucu/KapanisSonucuEkrani";

export const metadata: Metadata = {
  title: "Sprint sonucu · Program İzleme Sistemi",
};

// Sprint adresten (?sprint=) okunduğu için sayfa isteğe göre oluşur;
// Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/kapanis">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="tablo" />}>
      <Sonuc searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Sonuc({
  searchParams,
}: Pick<PageProps<"/program/kapanis">, "searchParams">) {
  const { sprint } = await searchParams;
  return <KapanisSonucuEkrani sprint={sprint} />;
}
