import { SayacKarti } from "@/components/SayacKarti";
import { formatOran } from "@/lib/devam";
import {
  ekipHaftalikDevam,
  type EkipHaftalikGirdisi,
} from "@/lib/ekip-haftalik-devam";

import { EkipKarsilastirmaGrafigi } from "./EkipKarsilastirmaGrafigi";
import { haftaOzeti, ozetCumlesi } from "./ozet";

/** Verinin durumuna göre boş durum ya da özet ve grafik (test edilebilsin diye ayrı). */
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
  const ozet = haftaOzeti(seriler);
  return (
    <>
      {ozet && (
        <section
          aria-label="Son biten haftanın özeti"
          className="flex flex-col gap-3"
        >
          <p className="text-body-md text-foreground">{ozetCumlesi(ozet)}</p>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SayacKarti
              sira={0}
              etiket={`En yüksek devam · ${ozet.hafta.no}. hafta`}
              deger={formatOran(ozet.enYuksek.oran)}
              ek={ozet.enYuksek.ekipler.join(" · ")}
            />
            <SayacKarti
              sira={1}
              etiket={`En düşük devam · ${ozet.hafta.no}. hafta`}
              deger={formatOran(ozet.enDusuk.oran)}
              ek={ozet.enDusuk.ekipler.join(" · ")}
            />
          </dl>
        </section>
      )}
      <EkipKarsilastirmaGrafigi seriler={seriler} />
    </>
  );
}
