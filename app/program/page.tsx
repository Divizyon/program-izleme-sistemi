import type { Metadata } from "next";
import { Suspense } from "react";

import { EkipListesiEkrani } from "@/features/ekip-listesi/EkipListesiEkrani";

export const metadata: Metadata = {
  title: "Ekipler · Program İzleme Sistemi",
};

// Program seçimi adresten (?program=) okunduğu için sayfa isteğe göre oluşur;
// Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program">) {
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
}: Pick<PageProps<"/program">, "searchParams">) {
  const { program } = await searchParams;
  return <EkipListesiEkrani program={program} />;
}
