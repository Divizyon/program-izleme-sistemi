import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";
import { SayfaPenceresi } from "@/components/SayfaPenceresi";

import { EslesmeyenKayitlarEkrani } from "@/features/eslesmeyen-kayitlar/EslesmeyenKayitlarEkrani";

// Ayarlar → Veri'den açılınca Eşleşmeyen kayıtlar pencerede açılır (yakalanan
// rota). Adres doğrudan açılınca app/eslesmeyen-kayitlar çizilir.
export default function Page(props: PageProps<"/eslesmeyen-kayitlar">) {
  return (
    <SayfaPenceresi ad="Eşleşmeyen Kayıtlar">
      <Suspense fallback={<EkranIskeleti tur="tablo" />}>
        <Liste searchParams={props.searchParams} />
      </Suspense>
    </SayfaPenceresi>
  );
}

async function Liste({
  searchParams,
}: Pick<PageProps<"/eslesmeyen-kayitlar">, "searchParams">) {
  const { kaynak, alan } = await searchParams;
  return <EslesmeyenKayitlarEkrani kaynak={kaynak} alan={alan} />;
}
