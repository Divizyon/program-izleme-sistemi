import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { IlkGuncelPlanEkrani } from "@/features/ilk-guncel-plan/IlkGuncelPlanEkrani";

export const metadata: Metadata = {
  title: "İlk ve güncel plan · Program İzleme Sistemi",
};

// Seçili sprint adresten (?sprint=) okunduğu için sayfa isteğe göre oluşur;
// Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/ozet/plan-degisimi">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="tablo" />}>
      <IlkGuncelPlan searchParams={props.searchParams} />
    </Suspense>
  );
}

async function IlkGuncelPlan({
  searchParams,
}: Pick<PageProps<"/program/ozet/plan-degisimi">, "searchParams">) {
  const { sprint } = await searchParams;
  return <IlkGuncelPlanEkrani sprint={sprint} />;
}
