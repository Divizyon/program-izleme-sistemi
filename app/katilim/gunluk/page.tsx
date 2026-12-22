import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletDuzeni } from "@/components/EkranIskeleti";

import { GunlukAktiflikEkrani } from "@/features/gunluk-aktiflik/GunlukAktiflikEkrani";

const DUZEN: React.ComponentProps<typeof IskeletDuzeni>["gruplar"] = [
  [{ kutular: [1379] }],
];

export const metadata: Metadata = {
  title: "Günlük aktifliği · Program İzleme Sistemi",
};

// Filtreler adresten okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/katilim/gunluk">) {
  return (
    <Suspense fallback={<IskeletDuzeni gruplar={DUZEN} />}>
      <Aktiflik searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Aktiflik({
  searchParams,
}: Pick<PageProps<"/katilim/gunluk">, "searchParams">) {
  return <GunlukAktiflikEkrani parametreler={await searchParams} />;
}
