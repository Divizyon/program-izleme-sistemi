import type { Metadata } from "next";
import { Suspense } from "react";

import { Degerlendirme360Ekrani } from "@/features/degerlendirme-360/Degerlendirme360Ekrani";

export const metadata: Metadata = {
  title: "360° değerlendirme sonuçları · Program İzleme Sistemi",
};

// Ekran oturuma bağlı ve her açılışta görünümleri okur; istek anında
// Suspense içinde çizilir.
export default function Page(props: PageProps<"/degerlendirme">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Degerlendirme searchParams={props.searchParams} />
    </Suspense>
  );
}

// Adres yalnızca "Özete dön" için okunur (?geri=, E8-T10); ekranda süzgeç yok.
async function Degerlendirme({
  searchParams,
}: Pick<PageProps<"/degerlendirme">, "searchParams">) {
  const { geri } = await searchParams;
  return <Degerlendirme360Ekrani geri={geri} />;
}
