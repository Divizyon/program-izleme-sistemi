import type { Metadata } from "next";
import { Suspense } from "react";

import { KatilimciListesiEkrani } from "@/features/katilim-listesi/KatilimciListesiEkrani";

export const metadata: Metadata = {
  title: "Katılımcı devam listesi · Program İzleme Sistemi",
};

// Filtre adresten (?ekip=A&ekip=B, ortak filtre) okunduğu için sayfa isteğe göre oluşur; Next.js 16
// bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/katilim/katilimcilar">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Liste searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Liste({
  searchParams,
}: Pick<PageProps<"/katilim/katilimcilar">, "searchParams">) {
  return <KatilimciListesiEkrani parametreler={await searchParams} />;
}
