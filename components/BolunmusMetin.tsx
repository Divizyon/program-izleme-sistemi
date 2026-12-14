import type { CSSProperties } from "react";

/**
 * Başlık metnini kelimelere bölüp her kelimeyi alttan, maskenin içinden
 * sırayla yükseltir (deneme/ui-ux; split text reveal). Animasyon yalnızca
 * CSS'te (globals.css · .kelime); hareketi azaltma tercihinde metin düz
 * görünür.
 *
 * Ekran okuyucu ve testler metnin tamamını tek parça okur (sr-only); bölünmüş
 * kopya yalnızca görseldir (aria-hidden).
 */
export function BolunmusMetin({
  metin,
  gecikmeMs = 0,
}: {
  metin: string;
  /** İlk kelimenin gecikmesi (kartlar sırayla belirirken). */
  gecikmeMs?: number;
}) {
  const kelimeler = metin.split(" ");
  return (
    <>
      <span className="sr-only">{metin}</span>
      <span
        aria-hidden="true"
        style={{ "--gecikme": `${gecikmeMs}ms` } as CSSProperties}
      >
        {kelimeler.map((k, i) => (
          <span key={`${i}-${k}`}>
            <span className="kelime-kap">
              <span className="kelime" style={{ "--k": i } as CSSProperties}>
                {k}
              </span>
            </span>
            {i < kelimeler.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </>
  );
}
