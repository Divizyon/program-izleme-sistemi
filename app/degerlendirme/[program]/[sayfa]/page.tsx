import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Degerlendirme360Ekrani } from "@/features/degerlendirme-360/Degerlendirme360Ekrani";
import { Degerlendirme360Iskeleti } from "@/features/degerlendirme-360/Degerlendirme360Iskeleti";
import {
  DEGERLENDIRME_SAYFALARI,
  degerlendirmeAdresiniCoz,
} from "@/lib/degerlendirme-sayfalari";

type Props = PageProps<"/degerlendirme/[program]/[sayfa]">;

export async function generateMetadata({
  params,
}: Pick<Props, "params">): Promise<Metadata> {
  const { program, sayfa } = await params;
  const cozulen = degerlendirmeAdresiniCoz(program, sayfa);
  const ad = DEGERLENDIRME_SAYFALARI.find((s) => s.kod === cozulen?.sayfa)?.ad;
  return { title: `${ad ?? "Değerlendirme"} · Program İzleme Sistemi` };
}

// Değerlendirme sonuçlarının dört sayfası, üç programın menüsünden (Sıla
// Ergezen, 23 Ara). Ekran oturuma bağlı; istek anında Suspense içinde çizilir.
export default function Page(props: Props) {
  return (
    <Suspense fallback={<Degerlendirme360Iskeleti />}>
      <Degerlendirme params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Degerlendirme({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const [{ program, sayfa }, { geri }] = await Promise.all([
    params,
    searchParams,
  ]);
  const cozulen = degerlendirmeAdresiniCoz(program, sayfa);
  if (!cozulen) notFound();
  return <Degerlendirme360Ekrani geri={geri} {...cozulen} />;
}
