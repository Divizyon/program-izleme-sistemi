import type { Metadata } from "next";
import { Suspense } from "react";

import { EslesmeyenKayitlarEkrani } from "@/features/eslesmeyen-kayitlar/EslesmeyenKayitlarEkrani";

export const metadata: Metadata = {
  title: "Eşleşmeyen kayıtlar · Program İzleme Sistemi",
};

// Süzme adresten (?kaynak=, ?alan=) okunduğu ve ekran oturuma bağlı olduğu
// için sayfa istek anında, Suspense içinde çizilir.
export default function Page(props: PageProps<"/eslesmeyen-kayitlar">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Liste searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Liste({
  searchParams,
}: Pick<PageProps<"/eslesmeyen-kayitlar">, "searchParams">) {
  const { kaynak, alan } = await searchParams;
  return <EslesmeyenKayitlarEkrani kaynak={kaynak} alan={alan} />;
}
