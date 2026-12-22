import type { CSSProperties, ReactNode } from "react";

/**
 * Menü başlığı ikonları (195, tuval "Üst bar ile sayfa"). Dolu ve iki
 * renkli: koyu kısım yazı rengi (currentColor; gece açık), vurgu kehribar
 * (gece de aynı). Delikler kabuk renginde.
 *
 * Hareket: ikon sağa sola yavaşça döner (rotateY, hafif rotateX); beş katman
 * arka arkaya dizilip koyulaşarak derinlik verir. İkonlar aynı anda değil,
 * menüdeki sırasıyla (--sira) gecikmeli döner. Hareketi azaltma açıkken
 * sabit, hafif yan duruşta kalır (globals.css .menu-ikonu).
 */
const CIZIMLER: Readonly<Record<string, ReactNode>> = {
  "Direktörlük Özeti": (
    <>
      <rect
        x="3"
        y="3"
        width="8"
        height="10"
        rx="2.5"
        className="fill-current"
      />
      <rect
        x="13"
        y="3"
        width="8"
        height="6"
        rx="2.5"
        className="fill-kehribar"
      />
      <rect
        x="13"
        y="11"
        width="8"
        height="10"
        rx="2.5"
        className="fill-current"
      />
      <rect
        x="3"
        y="15"
        width="8"
        height="6"
        rx="2.5"
        className="fill-current"
        opacity=".35"
      />
    </>
  ),
  Katılımcılar: (
    <>
      <circle cx="16.5" cy="8" r="3" className="fill-kehribar" />
      <path d="M12 20c0-3 2-5 4.5-5S21 17 21 20z" className="fill-kehribar" />
      <circle cx="9" cy="8" r="3.5" className="fill-current" />
      <path
        d="M2.5 21c0-3.6 2.8-6 6.5-6s6.5 2.4 6.5 6z"
        className="fill-current"
      />
    </>
  ),
  Etkinlikler: (
    <>
      <rect
        x="3"
        y="4"
        width="18"
        height="17"
        rx="4"
        className="fill-current"
      />
      <path
        d="M3 10V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v2z"
        className="fill-kehribar"
      />
      <rect
        x="7.5"
        y="2"
        width="2"
        height="4"
        rx="1"
        className="fill-current"
      />
      <rect
        x="14.5"
        y="2"
        width="2"
        height="4"
        rx="1"
        className="fill-current"
      />
      <circle cx="8" cy="15" r="1.4" className="fill-kabuk" />
      <circle cx="12" cy="15" r="1.4" className="fill-kabuk" />
      <circle cx="16" cy="15" r="1.4" className="fill-kabuk" />
    </>
  ),
  "Yazılım Programı": (
    <>
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="none"
        strokeWidth="3"
        opacity=".25"
        className="stroke-current"
      />
      <path
        d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-kehribar"
      />
      <circle cx="12" cy="12" r="2.2" className="fill-current" />
    </>
  ),
  // Ekran ve oynat simgesi.
  "Yeni Medya Programı": (
    <>
      <rect
        x="2.5"
        y="3.5"
        width="19"
        height="14"
        rx="4"
        className="fill-current"
      />
      <path d="M10 7.2l6 3.3-6 3.3z" className="fill-kehribar" />
      <rect
        x="7.5"
        y="19"
        width="9"
        height="2.2"
        rx="1.1"
        className="fill-current"
        opacity=".55"
      />
    </>
  ),
  // Film klaketi.
  "Animasyon Programı": (
    <>
      <path d="M3 7.6l16.4-4.4 1 3.6L4 11.2z" className="fill-kehribar" />
      <rect
        x="3"
        y="11.5"
        width="18"
        height="9.5"
        rx="2.5"
        className="fill-current"
      />
      <circle cx="12" cy="16.2" r="2" className="fill-kabuk" />
    </>
  ),
  Ürünler: (
    <>
      <path d="M12 2.5l8.5 4.5-8.5 4.5L3.5 7z" className="fill-kehribar" />
      <path d="M3.5 8.2l8 4.2v9.1l-8-4.2z" className="fill-current" />
      <path
        d="M20.5 8.2l-8 4.2v9.1l8-4.2z"
        className="fill-current"
        opacity=".55"
      />
    </>
  ),
  Raporlar: (
    <>
      <path
        d="M6 2.5h8l5 5V19a2.5 2.5 0 0 1-2.5 2.5h-10A2.5 2.5 0 0 1 4 19V5A2.5 2.5 0 0 1 6 2.5z"
        className="fill-current"
      />
      <path d="M14 2.5l5 5h-3a2 2 0 0 1-2-2z" className="fill-kehribar" />
      <rect x="7.5" y="14" width="2" height="4" rx="1" className="fill-kabuk" />
      <rect
        x="11"
        y="11.5"
        width="2"
        height="6.5"
        rx="1"
        className="fill-kabuk"
      />
      <rect
        x="14.5"
        y="13"
        width="2"
        height="5"
        rx="1"
        className="fill-kabuk"
      />
    </>
  ),
  "Talep ve Destek": (
    <>
      <path
        d="M5 3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-5 4v-4H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z"
        className="fill-current"
      />
      <circle cx="8" cy="10" r="1.5" className="fill-kehribar" />
      <circle cx="12" cy="10" r="1.5" className="fill-kehribar" />
      <circle cx="16" cy="10" r="1.5" className="fill-kehribar" />
    </>
  ),
};

/** Çizgi ikon (aç/kapa düğmesi, ok); menü ikonu değil. */
export function Ikon({
  children,
  className = "size-5",
}: {
  children: ReactNode;
  className?: string;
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
    >
      {children}
    </svg>
  );
}

/** Derinlik katmanları: arkadan öne (globals.css .menu-ikonu-katman). */
const KATMANLAR = [0, 1, 2, 3, 4] as const;

/** `sira`: menüdeki yeri; dönüş bu sırayla gecikmeli başlar. */
export function MenuIkonu({
  baslik,
  sira = 0,
}: {
  baslik: string;
  sira?: number;
}) {
  const cizim = CIZIMLER[baslik] ?? (
    <circle cx="12" cy="12" r="8" className="fill-current" />
  );
  return (
    <span
      aria-hidden="true"
      className="menu-ikonu-cerceve flex size-9 shrink-0 items-center justify-center"
    >
      <span
        className="menu-ikonu relative block size-6.5 motion-safe:animate-donus"
        style={{ "--sira": sira } as CSSProperties}
      >
        {KATMANLAR.map((k) => (
          <svg
            key={k}
            viewBox="0 0 24 24"
            className="menu-ikonu-katman absolute inset-0 size-6.5"
          >
            {cizim}
          </svg>
        ))}
      </span>
    </span>
  );
}
