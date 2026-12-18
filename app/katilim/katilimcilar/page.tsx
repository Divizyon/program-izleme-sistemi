import type { Metadata } from "next";
import { Suspense } from "react";

import { KatilimcilarEkrani } from "@/features/katilim-listesi/KatilimcilarEkrani";
import { KatilimcilarIskeleti } from "@/features/katilim-listesi/KatilimcilarIskeleti";

export const metadata: Metadata = {
  title: "Katılımcılar · Program İzleme Sistemi",
};

// Filtre adresten (?ekip=A&ekip=B, ortak filtre) okunduğu için sayfa isteğe göre oluşur; Next.js 16
// bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/katilim/katilimcilar">) {
  return (
    <Suspense fallback={<KatilimcilarIskeleti />}>
      <Liste searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Liste({
  searchParams,
}: Pick<PageProps<"/katilim/katilimcilar">, "searchParams">) {
  return <KatilimcilarEkrani parametreler={await searchParams} />;
}
