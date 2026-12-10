import type { Metadata } from "next";
import { Suspense } from "react";

import { KartDetayiEkrani } from "@/features/ekip-listesi/KartDetayiEkrani";

export const metadata: Metadata = {
  title: "Kart detayı · Program İzleme Sistemi",
};

// Kart kimliği ve dönüş filtreleri adresten (?liste=&program=&ekip=&sprint=&ara=)
// okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu okumanın bir Suspense
// sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/kart/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Detay params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

/** Adres parçası kodlanmış gelebilir; bozuk kodlamada olduğu gibi kullanılır. */
function cozulmusKimlik(id: string): string {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

async function Detay({
  params,
  searchParams,
}: Pick<PageProps<"/program/kart/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const { liste, program, ekip, sprint, ara } = await searchParams;
  return (
    <KartDetayiEkrani
      id={cozulmusKimlik(id)}
      liste={liste}
      program={program}
      ekip={ekip}
      sprint={sprint}
      ara={ara}
    />
  );
}
