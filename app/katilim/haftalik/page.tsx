import type { Metadata } from "next";
import { Suspense } from "react";

import { gorunumuOku } from "@/features/haftalik-grafik/gorunum";
import { HaftalikGrafikEkrani } from "@/features/haftalik-grafik/HaftalikGrafikEkrani";

export const metadata: Metadata = {
  title: "Haftalık devam · Program İzleme Sistemi",
};

// Oturum çerezden, görünüm (?gorunum=sprint, T-34.1) adresten okunduğu için
// sayfa isteğe göre oluşur; Next.js 16 bu okumanın bir Suspense sınırı
// içinde olmasını ister.
export default function Page(props: PageProps<"/katilim/haftalik">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Ekran searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Ekran({
  searchParams,
}: Pick<PageProps<"/katilim/haftalik">, "searchParams">) {
  const { gorunum } = await searchParams;
  return <HaftalikGrafikEkrani gorunum={gorunumuOku(gorunum)} />;
}
