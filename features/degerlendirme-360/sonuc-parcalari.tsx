import type { ReactNode } from "react";

import { Ikon } from "@/components/Ikon";

// Değerlendirme sonuçları sayfalarının ortak parçaları (PO tasarımı, direktör
// V2). Renk ve köşeler app/globals.css'teki sonuc-* token'larından; yalnız bu
// ekranda kullanılır (DESIGN_RULES §13 istisnası).

/** Sayfaların başlık satırı; sayfanın süzgeçleri "Filtrele"nin içine girer. */
export type BaslikYaz = (p?: {
  filtreler?: ReactNode;
  /** Varsayılandan farklı süzgeç sayısı. */
  etkin?: number;
}) => ReactNode;

/** Dış kutu: siyah zemin, ince çizgi. */
export const KART =
  "min-w-0 rounded-sonuc border border-sonuc-cizgi bg-sonuc-zemin p-5";
/** Başlık ve özet kutusu: turuncu çizgili. */
export const VURGU_KART =
  "min-w-0 rounded-sonuc border border-sonuc-vurgu-cizgi bg-sonuc-zemin px-5 py-4";
export const IC_KUTU = "ic-kutu rounded-sonuc-ic border border-sonuc-cizgi";
export const KART_BASLIGI =
  "font-heading text-heading-md font-extrabold text-foreground";
export const SAYI = "font-mono tabular-nums";
export const SOLUK = "text-label font-normal text-sonuc-soluk";
export const TABLO =
  "w-full border-separate border-spacing-0 text-left text-body-sm";
export const BASLIK =
  "border-b border-sonuc-cizgi px-1.5 py-2 align-bottom text-label font-medium text-sonuc-soluk 2xl:px-3";
export const HUCRE = "border-b border-sonuc-cizgi px-1.5 py-2.5 2xl:px-3";
export const AD_HUCRESI = `${HUCRE} font-bold whitespace-nowrap text-foreground`;

export const ARTI = "text-sonuc-olumlu";
export const EKSI = "text-sonuc-olumsuz";

export const isaretRengi = (n: number | null) => {
  const y = n === null ? 0 : Math.round(n * 100);
  return y > 0 ? ARTI : y < 0 ? EKSI : "text-foreground";
};

const bicim = (ek: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat("tr-TR", ek);
const iki = bicim({ maximumFractionDigits: 2 });
const ikiIsaretli = bicim({
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const ondalikli = bicim({
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

/** Burada hesaplanan ortalama: en çok iki ondalık. */
export const ortYaz = (n: number | null) => (n === null ? "—" : iki.format(n));
export const farkYaz = (n: number | null) =>
  n === null ? "—" : ikiIsaretli.format(n);
/** 360'ın verdiği puan: tuvaldeki gibi en çok iki ondalık. */
export const puanYaz = ortYaz;
/** Aynı puan, tabloda hizalı dursun diye "5,0". */
export const puanYazOndalikli = (n: number | null) =>
  n === null ? "–" : ondalikli.format(n);
/** "05" */
export const ikiHane = (n: number) => String(n).padStart(2, "0");

/** Hap biçimli seçim düğmeleri; seçili olan turuncu. */
export function Secimler<T extends string>({
  ad,
  secenekler,
  secili,
  sec,
  bicim = "hap",
}: {
  ad: string;
  secenekler: readonly { deger: T; ad: string; sayi?: number }[];
  secili: T;
  sec: (deger: T) => void;
  /** hap: dolu · cerceve: yalnız çizgili · bolum: tek şerit içinde. */
  bicim?: "hap" | "cerceve" | "bolum";
}) {
  const temel =
    "inline-flex items-center gap-1.5 text-label whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none";
  const sinif = {
    hap: (s: boolean) =>
      `h-7 rounded-hap border px-3 font-bold ${
        s
          ? "border-transparent bg-sonuc-dolu text-sonuc-dolu-yazi"
          : "border-sonuc-cizgi bg-sonuc-ic text-foreground hover:border-sonuc-vurgu-cizgi"
      }`,
    cerceve: (s: boolean) =>
      `h-7 rounded-sm border px-3 ${
        s
          ? "border-foreground font-bold text-foreground"
          : "border-sonuc-cizgi font-medium text-sonuc-soluk hover:text-foreground"
      }`,
    bolum: (s: boolean) =>
      `h-8 rounded-sm px-3 ${
        s
          ? "bg-sonuc-dolu font-bold text-sonuc-dolu-yazi"
          : "font-medium text-sonuc-soluk hover:text-foreground"
      }`,
  }[bicim];
  return (
    <div
      role="group"
      aria-label={ad}
      className={
        bicim === "bolum"
          ? "inline-flex flex-wrap items-center gap-1 rounded-sonuc-ic border border-sonuc-cizgi bg-sonuc-ic p-1"
          : "flex flex-wrap gap-1.5"
      }
    >
      {secenekler.map((s) => (
        <button
          key={s.deger}
          type="button"
          aria-pressed={s.deger === secili}
          onClick={() => sec(s.deger)}
          className={`${temel} ${sinif(s.deger === secili)}`}
        >
          {s.ad}
          {s.sayi !== undefined && (
            <span className="font-medium tabular-nums opacity-60">
              {s.sayi}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

const ROZET = {
  olumsuz: "bg-sonuc-olumsuz/15 text-sonuc-olumsuz",
  olumlu: "bg-sonuc-olumlu/15 text-sonuc-olumlu",
  vurgu: "bg-sonuc-vurgu/15 text-sonuc-vurgu",
  soluk: "bg-sonuc-vurgu/10 text-sonuc-vurgu opacity-80",
  oz: "bg-sonuc-oz/20 text-sonuc-oz",
  notr: "bg-sonuc-gelismeli/50 text-sonuc-soluk",
} as const;

export function Rozet({
  tur,
  children,
}: {
  tur: keyof typeof ROZET;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-hap px-2 py-0.5 text-label font-bold whitespace-nowrap ${ROZET[tur]}`}
    >
      {children}
    </span>
  );
}

/** "i" düğmesi: üzerine gelince ya da klavyeyle gelince açıklama açılır. */
export function Bilgi({ ad, children }: { ad: string; children: ReactNode }) {
  return (
    <span
      tabIndex={0}
      aria-label={`${ad} nedir? ${children}`}
      className="group/bilgi relative inline-flex cursor-help items-center self-center text-sonuc-soluk hover:text-sonuc-vurgu focus-visible:text-sonuc-vurgu"
    >
      <Ikon ad="bilgi" className="size-3.5" />
      <span
        aria-hidden="true"
        className="pointer-events-none invisible absolute bottom-full left-0 z-30 mb-2 w-60 rounded-sonuc-ic border border-sonuc-cizgi bg-sonuc-ic p-3 text-left font-sans text-label font-semibold whitespace-normal text-foreground opacity-0 shadow-md transition-opacity duration-200 group-hover/bilgi:visible max-sm:fixed max-sm:inset-x-4 max-sm:bottom-4 max-sm:mb-0 max-sm:w-auto group-hover/bilgi:opacity-100 group-focus-visible/bilgi:visible group-focus-visible/bilgi:opacity-100 motion-reduce:transition-none"
      >
        {children}
      </span>
    </span>
  );
}

/** "Filtrele" kutusundaki bir seçim: adı ve altında seçenekleri. */
export function FiltreAlani({
  ad,
  children,
}: {
  ad: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 p-2">
      <span className="text-body-sm font-bold text-foreground">{ad}</span>
      {children}
    </div>
  );
}

const SAYFA_DUGMESI =
  "inline-flex h-7 min-w-8 items-center justify-center rounded-hap border px-3 text-label font-bold transition-colors duration-200 disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none";
const SAYFA_NOTR =
  "border-sonuc-cizgi bg-sonuc-ic text-foreground hover:border-sonuc-vurgu-cizgi";

/** Tablo altı: solda satır özeti, sağda önceki / numaralar / sonraki. */
export function Sayfalama({
  sayfa,
  sayfaSayisi,
  git,
  children,
}: {
  sayfa: number;
  sayfaSayisi: number;
  git: (sayfa: number) => void;
  children: ReactNode;
}) {
  return (
    <nav
      aria-label="Sayfalar"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <span className={SOLUK}>{children}</span>
      {sayfaSayisi > 1 && (
        <span className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={sayfa === 1}
            onClick={() => git(sayfa - 1)}
            className={`${SAYFA_DUGMESI} ${SAYFA_NOTR}`}
          >
            ‹ Önceki
          </button>
          {Array.from({ length: sayfaSayisi }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n}. sayfa`}
              aria-current={n === sayfa ? "page" : undefined}
              onClick={() => git(n)}
              className={`${SAYFA_DUGMESI} ${
                n === sayfa
                  ? "border-transparent bg-sonuc-dolu text-sonuc-dolu-yazi"
                  : SAYFA_NOTR
              }`}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            disabled={sayfa === sayfaSayisi}
            onClick={() => git(sayfa + 1)}
            className={`${SAYFA_DUGMESI} ${SAYFA_NOTR}`}
          >
            Sonraki ›
          </button>
        </span>
      )}
    </nav>
  );
}

export function Bos({ children }: { children: ReactNode }) {
  return <p className="text-body-md text-muted-foreground">{children}</p>;
}

export function AramaKutusu({
  deger,
  degisti,
  className = "",
}: {
  deger: string;
  degisti: (deger: string) => void;
  className?: string;
}) {
  return (
    <label
      className={`flex h-9 items-center gap-2 rounded-sonuc-ic border border-sonuc-cizgi bg-sonuc-ic px-3 text-sonuc-soluk focus-within:border-sonuc-vurgu-cizgi ${className}`}
    >
      <Ikon ad="arama" className="size-3.5" />
      <input
        type="search"
        value={deger}
        onChange={(e) => degisti(e.target.value)}
        placeholder="Katılımcı ara"
        aria-label="Katılımcı ara"
        className="w-full min-w-0 bg-transparent text-body-sm text-foreground placeholder:text-sonuc-soluk"
      />
    </label>
  );
}

/** Yatay taşan tablo kabı. */
export function TabloKabi({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className={TABLO}>{children}</table>
    </div>
  );
}
