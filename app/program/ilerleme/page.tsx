import type { Metadata } from "next";
import { Suspense } from "react";

import { ProgramIlerlemesiEkrani } from "@/features/program-ilerlemesi/ProgramIlerlemesiEkrani";

export const metadata: Metadata = {
  title: "Program İlerlemesi · Program İzleme Sistemi",
};

// Sprint seçimi adresten okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/ilerleme">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Ilerleme searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Ilerleme({
  searchParams,
}: Pick<PageProps<"/program/ilerleme">, "searchParams">) {
  return <ProgramIlerlemesiEkrani parametreler={await searchParams} />;
}
