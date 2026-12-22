import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";
import { SayfaPenceresi } from "@/components/SayfaPenceresi";

import { UyariAyarlariEkrani } from "@/features/uyarilar/UyariAyarlariEkrani";

// Ayarlar'dan açılınca Uyarı ayarları pencerede açılır (yakalanan rota).
// Adres doğrudan açılınca app/uyari-ayarlari çizilir.
export default function Page() {
  return (
    <SayfaPenceresi ad="Uyarı Ayarları">
      <Suspense fallback={<EkranIskeleti tur="tablo" />}>
        <UyariAyarlariEkrani />
      </Suspense>
    </SayfaPenceresi>
  );
}
