import type { Metadata } from "next";
import { Suspense } from "react";

import { KatilimGirisiEkrani } from "@/features/katilim-girisi/KatilimGirisiEkrani";

export const metadata: Metadata = {
  title: "Elle katılım girişi · Program İzleme Sistemi",
};

// Gün ve etkinlik adresten (?gun=, ?etkinlik=) okunduğu için sayfa isteğe göre
// oluşur; Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/katilim/giris">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Giris searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Giris({
  searchParams,
}: Pick<PageProps<"/katilim/giris">, "searchParams">) {
  const { gun, etkinlik } = await searchParams;
  return <KatilimGirisiEkrani gun={gun} etkinlik={etkinlik} />;
}
