import type { Metadata } from "next";
import { Suspense } from "react";

import { TamamlananIslerEkrani } from "@/features/ekip-listesi/TamamlananIslerEkrani";

export const metadata: Metadata = {
  title: "Tamamlanan işler · Program İzleme Sistemi",
};

// Program, ekip, sprint ve arama adresten (?program=&ekip=&sprint=&ara=) okunduğu
// için sayfa isteğe göre oluşur; Next.js 16 bu okumanın bir Suspense sınırı
// içinde olmasını ister.
export default function Page(props: PageProps<"/program/tamamlanan">) {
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
}: Pick<PageProps<"/program/tamamlanan">, "searchParams">) {
  const { program, ekip, sprint, ara } = await searchParams;
  return (
    <TamamlananIslerEkrani
      program={program}
      ekip={ekip}
      sprint={sprint}
      ara={ara}
    />
  );
}
