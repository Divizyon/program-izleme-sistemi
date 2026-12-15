import {
  formatDegisim,
  YON_IKONLARI,
  type DegisimSonucu,
  type DegisimYonu,
} from "@/lib/degisim";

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
  /** Verilirse değişim rozeti çizilir (sprint görünümü, T-34.1). */
  degisim?: DegisimSonucu | null;
}

/**
 * Grafiğin altındaki dönem listesi (deneme/ui-ux): tablo yerine alt alta
 * satırlar. Her satırda solda dönemin sıra numarası, dönem adı ve tarih
 * aralığı; sağda ortalama devam (ve varsa önceki döneme göre değişim); altında
 * oran kadar dolu ilerleme çubuğu. Devam eden dönem "(devam ediyor)" rozetiyle.
 */
export function DevamTablosu({
  baslik,
  satirlar,
}: {
  /** Listenin erişilebilir adı. */
  baslik: string;
  /** Eski tablo başlığı; liste görünümünde kullanılmıyor. */
  ilkSutun?: string;
  satirlar: readonly DevamTablosuSatiri[];
}) {
  return (
    <ul aria-label={baslik} className="flex flex-col gap-1">
      {satirlar.map((s, i) => (
        <li
          key={s.anahtar}
          style={{ animationDelay: `${Math.min(i, 20) * 40}ms` }}
          className="group/satir flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors duration-200 ease-out hover:bg-muted motion-safe:animate-belir motion-reduce:transition-none"
        >
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-krem font-heading text-label text-foreground tabular-nums transition-colors duration-200 group-hover/satir:bg-card"
          >
            {i + 1}
          </span>

          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-heading text-body-md font-semibold text-foreground">
                  {s.ad}
                </span>
                {s.devamEdiyor && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-label text-muted-foreground group-hover/satir:bg-card">
                    (devam ediyor)
                  </span>
                )}
                <span className="text-label whitespace-nowrap text-muted-foreground">
                  {s.aralik}
                </span>
              </span>

              <span className="flex items-center gap-2 whitespace-nowrap">
                {s.degisim !== undefined &&
                  (s.degisim ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-label text-foreground ${DEGISIM_ZEMINI[s.degisim.yon]}`}
                    >
                      <span aria-hidden="true">
                        {YON_IKONLARI[s.degisim.yon]}
                      </span>
                      <span className="tabular-nums">
                        {formatDegisim(s.degisim)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-body-sm text-muted-foreground">
                      {formatDegisim(null)}
                    </span>
                  ))}
                <span
                  className={
                    s.oran === null
                      ? "text-body-sm text-muted-foreground"
                      : "font-heading text-body-md font-semibold text-foreground tabular-nums"
                  }
                >
                  {s.oranMetni}
                </span>
              </span>
            </span>

            <span
              aria-hidden="true"
              className="h-1.5 overflow-hidden rounded-full bg-muted group-hover/satir:bg-card"
            >
              {s.oran !== null && (
                <span
                  className="block h-full origin-left rounded-full bg-brand motion-safe:animate-dolum"
                  style={{
                    width: `${Math.max(0, Math.min(100, s.oran))}%`,
                  }}
                />
              )}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
