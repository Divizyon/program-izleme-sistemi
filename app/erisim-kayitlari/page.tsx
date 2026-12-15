import type { Metadata } from "next";
import { Suspense } from "react";

import { ErisimKayitlariEkrani } from "@/features/erisim-kayitlari/ErisimKayitlariEkrani";

export const metadata: Metadata = {
  title: "Erişim kayıtları · Program İzleme Sistemi",
};

// Süzgeç adresten (?baslangic=&bitis=&katilimci=&sayfa=) okunduğu için sayfa
// isteğe göre oluşur; Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/erisim-kayitlari">) {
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
}: Pick<PageProps<"/erisim-kayitlari">, "searchParams">) {
  return <ErisimKayitlariEkrani parametreler={await searchParams} />;
}
