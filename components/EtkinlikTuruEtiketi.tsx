import {
  turGrubuBilgisi,
  type EtkinlikTuruGrupKodu,
} from "@/lib/etkinlik-turu";

/** Etkinlik türü: renk karesi + ad (renk tek başına bilgi taşımaz). */
export function EtkinlikTuruEtiketi({ kod }: { kod: EtkinlikTuruGrupKodu }) {
  const g = turGrubuBilgisi(kod);
  return (
    <span className="inline-flex items-center gap-2 text-body-sm font-medium whitespace-nowrap text-foreground">
      <span aria-hidden="true" className={`size-2.5 shrink-0 ${g.zemin}`} />
      {g.ad}
    </span>
  );
}
