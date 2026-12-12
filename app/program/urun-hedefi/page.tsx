import type { Metadata } from "next";
import { Suspense } from "react";

import { UrunHedefiEkrani } from "@/features/urun-hedefi/UrunHedefiEkrani";

export const metadata: Metadata = {
  title: "Ürün hedefi · Program İzleme Sistemi",
};

// Dönem adresten (?donem=) ve oturum çerezden okunduğu için sayfa isteğe göre
// oluşur; Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/urun-hedefi">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Hedef searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Hedef({
  searchParams,
}: Pick<PageProps<"/program/urun-hedefi">, "searchParams">) {
  const { donem } = await searchParams;
  return <UrunHedefiEkrani donem={donem} />;
}
