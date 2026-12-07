import type { Metadata } from "next";
import { Suspense } from "react";

import { KatilimciDetayiEkrani } from "@/features/katilimci-detayi/KatilimciDetayiEkrani";

export const metadata: Metadata = {
  title: "Katılımcı detayı · Program İzleme Sistemi",
};

// Ekran adrese ve oturuma bağlı; istek anında Suspense içinde çizilir.
export default function Page(props: PageProps<"/katilim/katilimcilar/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <KatilimciDetayiEkrani params={props.params} />
    </Suspense>
  );
}
