import type { Metadata } from "next";
import { Suspense } from "react";

import { IlkGuncelPlanEkrani } from "@/features/ilk-guncel-plan/IlkGuncelPlanEkrani";

export const metadata: Metadata = {
  title: "İlk ve güncel plan · Program İzleme Sistemi",
};

// Seçili sprint adresten (?sprint=) okunduğu için sayfa isteğe göre oluşur;
// Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/ozet/plan-degisimi">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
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
