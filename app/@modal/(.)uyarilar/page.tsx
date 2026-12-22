import { Suspense } from "react";

import { SayfaPenceresi } from "@/components/SayfaPenceresi";

import { UyarilarEkrani } from "@/features/uyarilar/UyarilarEkrani";
import { UyarilarIskeleti } from "@/features/uyarilar/UyarilarIskeleti";

// Zildeki "Tüm uyarılar"a basınca Uyarılar ayrı sayfa değil, pencerede açılır
// (yakalanan rota; 22 Aralık). Adres doğrudan açılınca app/uyarilar çizilir.
export default function Page(props: PageProps<"/uyarilar">) {
  return (
    <SayfaPenceresi ad="Uyarılar">
      <Suspense fallback={<UyarilarIskeleti />}>
        <Liste searchParams={props.searchParams} />
      </Suspense>
    </SayfaPenceresi>
  );
}

async function Liste({
  searchParams,
}: Pick<PageProps<"/uyarilar">, "searchParams">) {
  const { tur, ekip, konu, karar } = await searchParams;
  return <UyarilarEkrani tur={tur} ekip={ekip} konu={konu} karar={karar} />;
}
