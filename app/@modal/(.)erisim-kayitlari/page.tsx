import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";
import { SayfaPenceresi } from "@/components/SayfaPenceresi";

import { ErisimKayitlariEkrani } from "@/features/erisim-kayitlari/ErisimKayitlariEkrani";

// Ayarlar → Veri'den açılınca Erişim kayıtları pencerede açılır (yakalanan
// rota). Rol kontrolü ve açılışın erişim kaydına yazılması ekranın kendisinde;
// pencerede de aynen çalışır. Adres doğrudan açılınca app/erisim-kayitlari çizilir.
export default function Page(props: PageProps<"/erisim-kayitlari">) {
  return (
    <SayfaPenceresi ad="Erişim kayıtları">
      <Suspense fallback={<EkranIskeleti tur="tablo" />}>
        <Liste searchParams={props.searchParams} />
      </Suspense>
    </SayfaPenceresi>
  );
}

async function Liste({
  searchParams,
}: Pick<PageProps<"/erisim-kayitlari">, "searchParams">) {
  return <ErisimKayitlariEkrani parametreler={await searchParams} />;
}
