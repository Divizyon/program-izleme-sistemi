import type { Metadata } from "next";
import { Suspense } from "react";

import { GirisEkrani } from "@/features/oturum/GirisEkrani";

export const metadata: Metadata = {
  title: "Giriş · Program İzleme Sistemi",
};

// Dönüş adresi sorgu parametresinden okunur; istek anında çizilir.
export default function Page(props: PageProps<"/giris">) {
  return (
    <Suspense
      fallback={
        <main
          data-giris
          className="flex flex-1 items-center justify-center p-6"
        >
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <GirisEkrani searchParams={props.searchParams} />
    </Suspense>
  );
}
