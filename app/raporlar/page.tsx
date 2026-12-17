import type { Metadata } from "next";
import { Suspense } from "react";

import { RaporlarEkrani } from "@/features/raporlar/RaporlarEkrani";

export const metadata: Metadata = {
  title: "Raporlar · Program İzleme Sistemi",
};

// Ay (?ay=) ve sprint (?sprint=) adresten okunur ve ekran oturuma bağlıdır; bu yüzden istek
// anında, Suspense içinde çizilir.
export default function Page(props: PageProps<"/raporlar">) {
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
}: Pick<PageProps<"/raporlar">, "searchParams">) {
  const { ay, sprint } = await searchParams;
  return <RaporlarEkrani ay={ay} sprint={sprint} />;
}
