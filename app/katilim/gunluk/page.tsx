import type { Metadata } from "next";
import { Suspense } from "react";

import { GunlukAktiflikEkrani } from "@/features/gunluk-aktiflik/GunlukAktiflikEkrani";

export const metadata: Metadata = {
  title: "Günlük aktifliği · Program İzleme Sistemi",
};

// Filtreler adresten okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/katilim/gunluk">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Aktiflik searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Aktiflik({
  searchParams,
}: Pick<PageProps<"/katilim/gunluk">, "searchParams">) {
  return <GunlukAktiflikEkrani parametreler={await searchParams} />;
}
