import type { Metadata } from "next";
import { Suspense } from "react";

import { Degerlendirme360Ekrani } from "@/features/degerlendirme-360/Degerlendirme360Ekrani";
import { Degerlendirme360Iskeleti } from "@/features/degerlendirme-360/Degerlendirme360Iskeleti";

export const metadata: Metadata = {
  title: "Değerlendirme Sonuçları · Program İzleme Sistemi",
};

// Ekran oturuma bağlı ve her açılışta görünümleri okur; istek anında
// Suspense içinde çizilir.
export default function Page(props: PageProps<"/degerlendirme">) {
  return (
    <Suspense fallback={<Degerlendirme360Iskeleti />}>
      <Degerlendirme searchParams={props.searchParams} />
    </Suspense>
  );
}

// Adres yalnızca "Özete dön" için okunur (?geri=, E8-T10); ekranda süzgeç yok.
// Eski adres: Yazılım Programı › Değerlendirme Sonuçları'nı açar (23 Ara).
async function Degerlendirme({
  searchParams,
}: Pick<PageProps<"/degerlendirme">, "searchParams">) {
  const { geri } = await searchParams;
  return <Degerlendirme360Ekrani geri={geri} program="yazilim" sayfa="genel" />;
}
