import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { EkipUyeleri360Ekrani } from "@/features/degerlendirme-360/EkipUyeleri360Ekrani";

export const metadata: Metadata = {
  title: "Ekip Detayı · Program İzleme Sistemi",
};

// Ekip kimliği ve sprint (?sprint=) adresten okunduğu için sayfa isteğe göre
// oluşur; Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/ilerleme/ekip/[id]">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="detay" />}>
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
