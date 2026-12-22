import type { Metadata } from "next";
import { Suspense } from "react";

import { EkipOzetiEkrani } from "@/features/ekip-ozeti/EkipOzetiEkrani";
import { EkipOzetiIskeleti } from "@/features/ekip-ozeti/EkipOzetiIskeleti";

export const metadata: Metadata = {
  title: "Ekip Özeti · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/katilim">) {
  return (
    <Suspense fallback={<EkipOzetiIskeleti />}>
      <Ozet searchParams={props.searchParams} />
    </Suspense>
  );
}

// Geri adresi adresten okunur (?geri=, E8-T10).
async function Ozet({
  searchParams,
}: Pick<PageProps<"/katilim">, "searchParams">) {
  return <EkipOzetiEkrani parametreler={await searchParams} />;
}
