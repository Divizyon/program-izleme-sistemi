import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { UrunHedefiEkrani } from "@/features/urun-hedefi/UrunHedefiEkrani";

export const metadata: Metadata = {
  title: "Ürün hedefi · Program İzleme Sistemi",
};

// Program dönemi adresten (?program=) ve oturum çerezden okunduğu için sayfa isteğe göre
// oluşur; Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/urun-hedefi">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="kartli-tablo" />}>
      <Hedef searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Hedef({
  searchParams,
}: Pick<PageProps<"/program/urun-hedefi">, "searchParams">) {
  const { program, geri } = await searchParams;
  return <UrunHedefiEkrani program={program} geri={geri} />;
}
