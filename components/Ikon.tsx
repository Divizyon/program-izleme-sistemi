import type { ReactNode } from "react";

/** Ekranlarda kullanılan çizgi ikonlar (24×24). Ad → çizgiler. */
const CIZGILER = {
  bilgi: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </>
  ),
  yenile: (
    <>
      <path d="M21 12a9 9 0 0 1-15.36 6.36L3 16" />
      <path d="M3 21v-5h5" />
      <path d="M3 12a9 9 0 0 1 15.36-6.36L21 8" />
      <path d="M21 3v5h-5" />
    </>
  ),
  filtre: <path d="M3 5h18l-7 8.5V19l-4 2v-7.5L3 5Z" />,
  tik: <path d="m5 12 5 5 9-10" />,
  sirala: (
    <>
      <path d="m7 15 5 5 5-5" />
      <path d="m7 9 5-5 5 5" />
    </>
  ),
  ayar: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  arama: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  takvim: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="3" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  kapat: <path d="M18 6 6 18M6 6l12 12" />,
  zil: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </>
  ),
  ok: <path d="M5 12h14m-6-6 6 6-6 6" />,
  yukari: <path d="m7 14 5-5 5 5" />,
  asagi: <path d="m7 10 5 5 5-5" />,
  ekip: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  ampul: (
    <>
      <path d="M9 18h6M10 22h4" />
      <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V18h6v-1.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z" />
    </>
  ),
  etiket: (
    <>
      <path d="M3 12V3h9l9 9-9 9-9-9Z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </>
  ),
  unlem: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6" />
      <path d="M12 16.5h.01" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IkonAdi = keyof typeof CIZGILER;

/** Süs ikonu; anlamı yanındaki metin ya da düğmenin aria-label'ı taşır. */
export function Ikon({
  ad,
  className = "size-4",
}: {
  ad: IkonAdi;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {CIZGILER[ad]}
    </svg>
  );
}
