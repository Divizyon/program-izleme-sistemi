import type { Metadata } from "next";
import { Suspense } from "react";

import { GunlukTaleplerEkrani } from "@/features/gunluk-aktiflik/GunlukTaleplerEkrani";

export const metadata: Metadata = {
  title: "Talepler · Program İzleme Sistemi",
};

// Filtreler adresten okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/katilim/gunluk/talepler">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Talepler searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Talepler({
  searchParams,
}: Pick<PageProps<"/katilim/gunluk/talepler">, "searchParams">) {
  return <GunlukTaleplerEkrani parametreler={await searchParams} />;
}
