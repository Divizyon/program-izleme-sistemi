import {
  ekipHaftalikDevam,
  type EkipHaftalikGirdisi,
} from "@/lib/ekip-haftalik-devam";

import { EkipKarsilastirmaGrafigi } from "./EkipKarsilastirmaGrafigi";

/** Verinin durumuna göre boş durum ya da grafik (test edilebilsin diye ayrı). */
export function KarsilastirmaIcerigi({
  veri,
}: {
  veri: EkipHaftalikGirdisi | null;
}) {
  if (veri === null) {
    return (
      <p className="text-body-md text-muted-foreground">
        Katılım verisi henüz bağlı değil.
      </p>
    );
  }
  const seriler = ekipHaftalikDevam(veri);
  if (seriler.length === 0) {
    return (
      <p className="text-body-md text-muted-foreground">
        Henüz aktif ekip yok.
      </p>
    );
  }
  if (!seriler.some((s) => s.noktalar.some((n) => n.oran !== null))) {
    return (
      <p className="text-body-md text-muted-foreground">
        Henüz devam verisi yok.
      </p>
    );
  }
  return <EkipKarsilastirmaGrafigi seriler={seriler} />;
}
