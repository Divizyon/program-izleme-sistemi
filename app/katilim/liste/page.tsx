import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletDuzeni } from "@/components/EkranIskeleti";

import { KatilimciTumListesiEkrani } from "@/features/katilim-listesi/KatilimciTumListesiEkrani";

const DUZEN: React.ComponentProps<typeof IskeletDuzeni>["gruplar"] = [
  [{ kutular: [743] }],
];

export const metadata: Metadata = {
  title: "Katılımcı listesi · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<IskeletDuzeni gruplar={DUZEN} />}>
      <KatilimciTumListesiEkrani />
    </Suspense>
  );
}
