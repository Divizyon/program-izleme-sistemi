import type { Metadata } from "next";
import { Suspense } from "react";

import { UrunDetayiEkrani } from "@/features/uretim-urunleri/UrunDetayiEkrani";

export const metadata: Metadata = {
  title: "Ürün detayı · Program İzleme Sistemi",
};

// Ekran adrese ve oturuma bağlı; istek anında Suspense içinde çizilir.
export default function Page(props: PageProps<"/uretim/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <UrunDetayiEkrani params={props.params} />
    </Suspense>
  );
}
