import type { Metadata } from "next";
import { Suspense } from "react";

import { GecikmisKartlarEkrani } from "@/features/ekip-listesi/GecikmisKartlarEkrani";

export const metadata: Metadata = {
  title: "Gecikmiş kartlar · Program İzleme Sistemi",
};

// Program, ekip ve listeye dönüş seçimleri adresten (?program=&ekip=&geri=) okunduğu için sayfa isteğe göre
// oluşur; Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/gecikmis">) {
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
}: Pick<PageProps<"/program/gecikmis">, "searchParams">) {
  const { program, ekip, geri } = await searchParams;
  return <GecikmisKartlarEkrani program={program} ekip={ekip} geri={geri} />;
}
