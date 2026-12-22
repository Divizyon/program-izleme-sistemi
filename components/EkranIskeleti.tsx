import type React from "react";

import { KUTU, SAYFA } from "./gorunum";

/**
 * Ekran yüklenirken gösterilen iskelet (Suspense yedeği). Kural (Selçuk,
 * 17 Aralık): iskelette yazı ve giriş animasyonu yoktur; yalnız ekranın
 * düzenini taklit eden kutu ve çubuk şekilleri hafifçe nabız atar. Veri
 * gelince ekran kendi animasyonuyla bir kez ve tamamen görünür (başlık iki
 * kez belirmez). Kabuğun parçası olduğu için menüden tıklayınca hemen görünür
 * (Partial Prefetching). Ekran okuyucuya yalnız "Yükleniyor" söylenir.
 *
 * Ana ekranların iskeleti kendi özellik klasöründe (ör.
 * features/uyarilar/UyarilarIskeleti.tsx) aşağıdaki parçalarla, ekranın
 * yerleşimine göre kurulur; diğer ekranlar genel `EkranIskeleti`ni kullanır.
 */

const PARCA = "rounded-md bg-muted motion-safe:animate-pulse";

/** Kutu: KUTU ile aynı görünüm, giriş animasyonu olmadan. */
export const ISKELET_KUTU = KUTU.replace(" motion-safe:animate-belir", "");

/** Nabız gibi atan çubuk (yazı, değer, düğme yerine). */
export function IskeletCubugu({
  className,
  style,
}: {
  className: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={`block ${PARCA} ${className}`}
      style={style}
    />
  );
}

/** Ekran iskeletinin kabuğu: ekranla aynı yerleşim, ekran okuyucuya "Yükleniyor". */
export function IskeletSayfasi({ children }: { children: React.ReactNode }) {
  return (
    <main className={SAYFA} aria-busy="true">
      <p role="status" className="sr-only">
        Yükleniyor…
      </p>
      <div aria-hidden="true" className="contents">
        {children}
      </div>
    </main>
  );
}

/** Sayfa başlığı ve altındaki kısa açıklama yerine. */
export function IskeletSayfaBasligi() {
  return (
    <div className="flex flex-col gap-2">
      <IskeletCubugu className="h-8 w-64 max-w-full" />
      <IskeletCubugu className="h-4 w-96 max-w-full" />
    </div>
  );
}

/** Bölüm başlığı yerine. */
export function IskeletBaslik({ className = "w-48" }: { className?: string }) {
  return <IskeletCubugu className={`h-6 ${className}`} />;
}

/** Düğme yerine (Yenile, Filtrele…); düğmeyle aynı yükseklik. */
export function IskeletDugme({ className = "w-28" }: { className?: string }) {
  return <IskeletCubugu className={`h-9 ${className}`} />;
}

/** Bir satırdaki hücrelerin çubuk genişlikleri; sabit, sayfa zıplamaz. */
const HUCRE = [
  "w-3/4",
  "w-1/2",
  "w-2/3",
  "w-5/6",
  "w-1/3",
  "w-2/3",
  "w-1/2",
  "w-2/5",
];

/**
 * Tablo: gerçek tablolar gibi krem başlık şeridi ve kenarlıklı satırlar;
 * sütun sayısı ekranın tablosuyla aynı verilir.
 */
export function IskeletTablo({
  sutun,
  satir = 6,
  hucreSinifi = "px-3 py-3",
}: {
  sutun: number;
  satir?: number;
  hucreSinifi?: string;
}) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-0 text-left">
        <thead>
          <tr className="bg-krem">
            {Array.from({ length: sutun }, (_, j) => (
              <th key={j} className="px-3 py-3">
                <IskeletCubugu className="h-4 w-20 max-w-full bg-card" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: satir }, (_, i) => (
            <tr key={i}>
              {Array.from({ length: sutun }, (_, j) => (
                <td key={j} className={`border-b border-border ${hucreSinifi}`}>
                  <IskeletCubugu
                    className={`h-4 ${HUCRE[(i + j) % HUCRE.length]} max-w-full`}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "Son başarılı güncelleme … · Yenile" satırı yerine (OrtakYenileme). */
export function IskeletYenilemeSatiri() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <IskeletCubugu className="h-4 w-72 max-w-full" />
      <IskeletDugme className="w-24" />
    </div>
  );
}

/** "Gösterilen … · Filtrele" satırı yerine (AcilirFiltre). */
export function IskeletFiltreSatiri({
  sol = true,
  sag = 1,
}: {
  sol?: boolean;
  /** Sağdaki düğme sayısı (Filtrele, Kritik filtresi, CSV…). */
  sag?: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {sol ? <IskeletCubugu className="h-6 w-56 max-w-full" /> : <span />}
      <div className="flex items-center gap-2">
        {Array.from({ length: sag }, (_, i) => (
          <IskeletDugme key={i} />
        ))}
      </div>
    </div>
  );
}

/** Bir sıra kutu: yükseklikleri (px, 1440'ta gerçek ekrandan ölçüldü). */
export interface IskeletSirasi {
  kutular: readonly number[];
  /** Kutular yan yanaysa sıranın sütunları (ekranın kendi ızgarası). */
  izgara?: string;
  /** Kutu değil düz çubuk: düğme, sekme ve süzgeç satırı. */
  duz?: boolean;
}

/** Kutunun içi: başlık çubuğu ve kalan yüksekliği dolduran alan. */
export function IskeletAlani({ yukseklik }: { yukseklik: number }) {
  return (
    <div
      className={`${ISKELET_KUTU} flex min-w-0 flex-col gap-4 overflow-hidden`}
      style={{ height: yukseklik }}
    >
      <IskeletBaslik className="w-40 max-w-full shrink-0" />
      {yukseklik > 100 && (
        <IskeletCubugu className="min-h-0 w-full flex-1 opacity-60" />
      )}
    </div>
  );
}

/**
 * Gerçek ekranla aynı boyda iskelet: veri gelince sayfa zıplamaz (Sıla Aktaş,
 * 22 Aralık). Ekranın düzeni değişince yükseklikler de güncellenir. Gruplar
 * arası 20 px, grup içi 12 px. `ustBosluk`: başlığı üst şeride taşınan
 * ekranlarda sayfada kalan boş başlığın payı.
 */
export function IskeletDuzeni({
  gruplar,
  ustBosluk = true,
}: {
  gruplar: readonly (readonly IskeletSirasi[])[];
  ustBosluk?: boolean;
}) {
  return (
    <IskeletSayfasi>
      {ustBosluk && <div />}
      {gruplar.map((grup, i) => (
        <div key={i} className="flex flex-col gap-3">
          {grup.map((sira, j) => (
            <div key={j} className={`grid gap-3 ${sira.izgara ?? ""}`}>
              {sira.kutular.map((y, k) =>
                sira.duz ? (
                  <span key={k} style={{ height: y }}>
                    <IskeletCubugu className="h-full w-48 max-w-full" />
                  </span>
                ) : (
                  <IskeletAlani key={k} yukseklik={y} />
                ),
              )}
            </div>
          ))}
        </div>
      ))}
    </IskeletSayfasi>
  );
}

// ---------------------------------------------------------------------------
// Genel iskelet: ana ekranların dışındaki ekranlar.

export type IskeletTuru = "ozet" | "tablo" | "kartli-tablo" | "detay" | "form";

function GostergeKartlari() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className={`${ISKELET_KUTU} flex flex-col gap-3`}>
          <IskeletCubugu className="h-4 w-24" />
          <IskeletCubugu className="h-8 w-20" />
          <IskeletCubugu className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

function Ozet() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className={`${ISKELET_KUTU} flex min-h-40 flex-col gap-3`}>
          <IskeletBaslik className="w-28" />
          <IskeletCubugu className="h-9 w-32" />
          <IskeletCubugu className="h-3 w-40" />
        </div>
      ))}
    </div>
  );
}

function Detay() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[22rem_1fr]">
      <div className={`${ISKELET_KUTU} flex flex-col gap-3`}>
        <IskeletBaslik className="w-40" />
        {["w-11/12", "w-10/12", "w-full", "w-9/12", "w-8/12"].map((g) => (
          <IskeletCubugu key={g} className={`h-4 ${g}`} />
        ))}
      </div>
      <div className="flex flex-col gap-4">
        <IskeletCubugu className="h-64" />
        <div className={ISKELET_KUTU}>
          <IskeletTablo sutun={4} satir={4} />
        </div>
      </div>
    </div>
  );
}

function Form() {
  return (
    <div className={`${ISKELET_KUTU} flex max-w-2xl flex-col gap-4`}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <IskeletCubugu className="h-4 w-32" />
          <IskeletCubugu className="h-10 w-full" />
        </div>
      ))}
      <IskeletDugme />
    </div>
  );
}

export function EkranIskeleti({ tur }: { tur: IskeletTuru }) {
  return (
    <IskeletSayfasi>
      <IskeletSayfaBasligi />
      {tur === "ozet" && <Ozet />}
      {(tur === "tablo" || tur === "kartli-tablo") && <IskeletFiltreSatiri />}
      {tur === "kartli-tablo" && <GostergeKartlari />}
      {(tur === "tablo" || tur === "kartli-tablo") && (
        <div className={ISKELET_KUTU}>
          <IskeletTablo sutun={6} satir={8} />
        </div>
      )}
      {tur === "detay" && <Detay />}
      {tur === "form" && <Form />}
    </IskeletSayfasi>
  );
}
