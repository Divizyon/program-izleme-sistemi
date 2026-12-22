import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";
import { SayfaPenceresi } from "@/components/SayfaPenceresi";

import { KaynakDurumuEkrani } from "@/features/kaynak-durumu/KaynakDurumuEkrani";

// Ayarlar → Veri'den açılınca Kaynak durumu ayrı sayfa değil, pencerede
// açılır (yakalanan rota). Adres doğrudan açılınca app/kaynak-durumu çizilir.
export default function Page() {
  return (
    <SayfaPenceresi ad="Kaynak durumu">
      <Suspense fallback={<EkranIskeleti tur="tablo" />}>
        <KaynakDurumuEkrani />
      </Suspense>
    </SayfaPenceresi>
  );
}
