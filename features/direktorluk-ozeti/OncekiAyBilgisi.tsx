import type { OncekiAyModeli } from "./onceki-ay";

/**
 * Kartın altındaki önceki ay alanı (E8-T07, E8-T08). Yön ok ve "iyi/kötü
 * yönde" metniyle yazılır; renk tek başına anlam taşımaz.
 */
export function OncekiAyBilgisi({
  model,
  not,
}: {
  model: OncekiAyModeli;
  /** Gelişim kartı: "Bu ay yeni 360° dönemi yok." */
  not?: string | null;
}) {
  return (
    <div
      data-onceki-ay
      className="mt-auto flex flex-col gap-1 border-t border-border pt-3 text-body-sm text-muted-foreground"
    >
      <p className="text-label">{model.buAyEtiketi}</p>
      {model.durum === "mesaj" ? (
        <p>{model.mesaj}</p>
      ) : (
        <>
          <p>
            {model.oncekiAyEtiketi}
            {model.oncekiDeger !== null && (
              <>
                :{" "}
                <span className="text-foreground tabular-nums">
                  {model.oncekiDeger}
                </span>
              </>
            )}
            {model.kismiEtiketi && <> · {model.kismiEtiketi}</>}
          </p>
          {model.farkMetni && (
            <p data-onceki-ay-fark>
              {model.isaret && <span aria-hidden="true">{model.isaret} </span>}
              <span className="text-foreground tabular-nums">
                {model.farkMetni}
              </span>
              {model.anlamMetni && <> · {model.anlamMetni}</>}
              {model.aciklama && (
                <span className="sr-only"> {model.aciklama}</span>
              )}
            </p>
          )}
        </>
      )}
      {not && <p data-onceki-ay-not>{not}</p>}
    </div>
  );
}
