import type { Metadata } from "next";
import { Suspense } from "react";

import { KapanisSonucuEkrani } from "@/features/kapanis-sonucu/KapanisSonucuEkrani";

export const metadata: Metadata = {
  title: "Sprint sonucu · Program İzleme Sistemi",
};

// Sprint adresten (?sprint=) okunduğu için sayfa isteğe göre oluşur;
// Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/kapanis">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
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
