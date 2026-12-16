import type { Metadata } from "next";
import { Suspense } from "react";

import { EkipUyeleri360Ekrani } from "@/features/degerlendirme-360/EkipUyeleri360Ekrani";

export const metadata: Metadata = {
  title: "Ekip detayı · Program İzleme Sistemi",
};

// Ekip kimliği ve sprint (?sprint=) adresten okunduğu için sayfa isteğe göre
// oluşur; Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/ilerleme/ekip/[id]">) {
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

async function Detay({
  params,
  searchParams,
}: Pick<PageProps<"/program/ilerleme/ekip/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const { sprint } = await searchParams;
  return <EkipUyeleri360Ekrani ekip={id} sprint={sprint} />;
}
