import type { CSSProperties, ReactNode } from "react";

/**
 * Menü başlığı ikonları (24×24, çizgi ikon). 195: iki renkli; `ana` çizgiler
 * yazı rengini (currentColor: gündüz koyu, gece açık) alır, `vurgu` çizgiler
 * ürünün sarısını (stroke-brand; gece de aynı). Metalik sarı zeminli (açık ya
 * da üzerine gelinmiş) başlıkta sarı vurgu kaybolacağı için vurgu da yazı
 * rengine döner.
 */
type IkonCizimi = { ana: ReactNode; vurgu: ReactNode };

const OZET: IkonCizimi = {
  ana: (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ),
  vurgu: <rect x="14" y="3" width="7" height="5" rx="1.5" />,
};

const KATILIM: IkonCizimi = {
  ana: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
    </>
  ),
  vurgu: (
    <>
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
};

const ETKINLIK: IkonCizimi = {
  ana: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="3" />
      <path d="M3 10h18" />
    </>
  ),
  vurgu: <path d="M16 2v4M8 2v4M8 15h3" />,
};

const SPRINT: IkonCizimi = {
  ana: (
    <>
      <path d="m2 12 10 5 10-5" />
      <path d="m2 17 10 5 10-5" />
    </>
  ),
  vurgu: <path d="m12 2 10 5-10 5L2 7Z" />,
};

const URUN: IkonCizimi = {
  ana: <path d="M21 8 12 3 3 8v8l9 5 9-5Z" />,
  vurgu: <path d="m3 8 9 5 9-5M12 13v8" />,
};

const RAPOR: IkonCizimi = {
  ana: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
    </>
  ),
  vurgu: <path d="M8 18v-3M12 18v-6M16 18v-2" />,
};

const DESTEK: IkonCizimi = {
  ana: (
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
  ),
  vurgu: <path d="M8 8h8M8 12h5" />,
};

const UYARI: IkonCizimi = {
  ana: <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />,
  vurgu: <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />,
};

const DEGERLENDIRME: IkonCizimi = {
  ana: <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />,
  vurgu: <path d="M21 3v5h-5" />,
};

const VERI: IkonCizimi = {
  ana: (
    <>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </>
  ),
  vurgu: <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />,
};

/** Bugünkü ve 195'teki yeni başlık adları aynı ikonu paylaşır. */
const CIZIMLER: Readonly<Record<string, IkonCizimi>> = {
  Özet: OZET,
  "Direktörlük Özeti": OZET,
  Katılım: KATILIM,
  Katılımcılar: KATILIM,
  Etkinlik: ETKINLIK,
  Etkinlikler: ETKINLIK,
  Program: SPRINT,
  Sprint: SPRINT,
  Üretim: URUN,
  Ürünler: URUN,
  Raporlar: RAPOR,
  "Talep ve Destek": DESTEK,
  Uyarılar: UYARI,
  "360°": DEGERLENDIRME,
  Veri: VERI,
};

export function Ikon({
  children,
  className = "size-5",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      style={style}
    >
      {children}
    </svg>
  );
}

/**
 * `sira`: menüdeki yeri. İkonlar sağa sola yavaşça salınır, aynı anda değil
 * sırayla (globals.css .menu-ikonu, --animate-salinim). Hareketi azaltma
 * açıkken durur (motion-safe).
 * `zeminli`: başlık metalik sarı zeminde; vurgu sarısı yazı rengine döner.
 * `vurguSinifi`: zemin yalnız üzerine gelince sarıysa (group-hover) verilir.
 */
export function MenuIkonu({
  baslik,
  sira = 0,
  zeminli = false,
  vurguSinifi = "",
}: {
  baslik: string;
  sira?: number;
  zeminli?: boolean;
  vurguSinifi?: string;
}) {
  const cizim = CIZIMLER[baslik];
  return (
    <Ikon
      className="menu-ikonu size-5 motion-safe:animate-salinim"
      style={{ "--sira": sira } as CSSProperties}
    >
      {cizim ? (
        <>
          {cizim.ana}
          <g
            className={`transition-colors duration-200 ease-out motion-reduce:transition-none ${
              zeminli ? "stroke-current" : `stroke-brand ${vurguSinifi}`
            }`}
          >
            {cizim.vurgu}
          </g>
        </>
      ) : (
        <circle cx="12" cy="12" r="8" />
      )}
    </Ikon>
  );
}
