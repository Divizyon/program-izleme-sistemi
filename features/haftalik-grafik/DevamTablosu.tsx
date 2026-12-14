import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import {
  formatDegisim,
  YON_IKONLARI,
  type DegisimSonucu,
  type DegisimYonu,
} from "@/lib/degisim";

// Başlık: krem tek şerit, büyük ve koyu Montserrat, uçları yuvarlak (diğer
// tablolarla aynı). globals.css'teki thead taban stilinin yerine geçer.
const BASLIK =
  "border-b-0 px-4 py-3 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

const DEGISIM_ZEMINI: Record<DegisimYonu, string> = {
  artis: "bg-success-subtle",
  dusus: "bg-destructive-subtle",
  degismedi: "bg-muted",
};

export interface DevamTablosuSatiri {
  anahtar: string;
  ad: string;
  aralik: string;
  oran: number | null;
  oranMetni: string;
  devamEdiyor: boolean;
  /** Verilirse "Değişim" sütunu çizilir (sprint görünümü, T-34.1). */
  degisim?: DegisimSonucu | null;
}

/**
 * Grafiğin altındaki tablo (deneme/ui-ux): dönem, tarih aralığı, ortalama
 * devam (yanında ince çubuk) ve varsa önceki döneme göre değişim. Devam eden
 * dönem "sürüyor" rozetiyle.
 */
export function DevamTablosu({
  baslik,
  ilkSutun,
  satirlar,
}: {
  /** Tablonun erişilebilir başlığı (caption). */
  baslik: string;
  ilkSutun: string;
  satirlar: readonly DevamTablosuSatiri[];
}) {
  const degisimVar = satirlar.some((s) => s.degisim !== undefined);
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-0 text-left text-body-md">
        <caption className="sr-only">{baslik}</caption>
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={BASLIK}>
              {ilkSutun}
            </th>
            <th scope="col" className={BASLIK}>
              Tarih aralığı
            </th>
            <th scope="col" className={BASLIK}>
              Ortalama devam
            </th>
            {degisimVar && (
              <th scope="col" className={`${BASLIK} text-right`}>
                Değişim
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((s, i) => (
            <tr
              key={s.anahtar}
              style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
              className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-4 [&>td]:py-3`}
            >
              <td className={ILK_HUCRE}>
                <span
                  className={`flex items-center gap-2 font-medium whitespace-nowrap text-foreground ${ILK_HUCRE_ICERIK}`}
                >
                  {s.ad}
                  {s.devamEdiyor && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-label text-muted-foreground">
                      (devam ediyor)
                    </span>
                  )}
                </span>
              </td>
              <td className="whitespace-nowrap text-muted-foreground">
                {s.aralik}
              </td>
              <td>
                <span className="flex min-w-40 items-center gap-3">
                  <span
                    className={`w-16 shrink-0 tabular-nums ${s.oran === null ? "text-muted-foreground" : "font-medium text-foreground"}`}
                  >
                    {s.oranMetni}
                  </span>
                  {s.oran !== null && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 max-w-48 flex-1 overflow-hidden rounded-full bg-muted"
                    >
                      <span
                        className="block h-full origin-left rounded-full bg-brand motion-safe:animate-dolum"
                        style={{
                          width: `${Math.max(0, Math.min(100, s.oran))}%`,
                        }}
                      />
                    </span>
                  )}
                </span>
              </td>
              {degisimVar && (
                <td className="text-right">
                  {s.degisim ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-body-sm whitespace-nowrap text-foreground ${DEGISIM_ZEMINI[s.degisim.yon]}`}
                    >
                      <span aria-hidden="true">
                        {YON_IKONLARI[s.degisim.yon]}
                      </span>
                      <span className="tabular-nums">
                        {formatDegisim(s.degisim)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      {formatDegisim(null)}
                    </span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
