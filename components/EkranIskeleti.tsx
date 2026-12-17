import type React from "react";

import { KUTU, SAYFA } from "./gorunum";

/**
 * Ekran yüklenirken gösterilen iskelet (Suspense yedeği). Ekranın gerçek
 * düzenini (başlık, filtre şeridi, gösterge kartları, tablo ya da kart
 * ızgarası) taklit eder; veri gelince yerini ekranın kendisi alır, sayfa
 * zıplamaz. Kabuğun parçası olduğu için menüden tıklayınca hemen görünür
 * (Partial Prefetching). Ekran okuyucuya yalnız "Yükleniyor" söylenir.
 *
 *   pano:  ana sayfa ızgarası (AnaSayfaPanosu ile aynı sütunlar)
 *   ozet:  kart ızgarası (Direktörlük özeti, plan özeti)
 *   tablo: başlık + filtre şeridi + tablo
 *   kartli-tablo: başlık + filtre + gösterge kartları + tablo
 *   detay: başlık + bilgi kutusu ve yanında grafik/tablo
 *   form:  başlık + ayar formu
 */
export type IskeletTuru =
  "pano" | "ozet" | "tablo" | "kartli-tablo" | "detay" | "form";

const PARCA = "rounded-md bg-muted motion-safe:animate-pulse";

function Cubuk({ className }: { className: string }) {
  return <div className={`${PARCA} ${className}`} />;
}

function Baslik() {
  return (
    <div className="flex flex-col gap-2">
      <Cubuk className="h-8 w-64 max-w-full" />
      <Cubuk className="h-4 w-96 max-w-full" />
    </div>
  );
}

function FiltreSeridi() {
  return (
    <div className="flex flex-wrap gap-3">
      <Cubuk className="h-10 w-56" />
      <Cubuk className="h-10 w-40" />
      <Cubuk className="h-10 w-40" />
      <Cubuk className="h-10 w-24" />
    </div>
  );
}

/** Satır genişlikleri sabit: her açılışta aynı görünür, rastgele zıplamaz. */
const SATIRLAR = [
  "w-11/12",
  "w-10/12",
  "w-full",
  "w-9/12",
  "w-11/12",
  "w-8/12",
  "w-10/12",
  "w-full",
];

function Tablo({ satir = 8 }: { satir?: number }) {
  return (
    <div className={`${KUTU} flex flex-col gap-3`}>
      <Cubuk className="h-9 w-full" />
      {SATIRLAR.slice(0, satir).map((g, i) => (
        <div key={i} className="flex items-center gap-4">
          <Cubuk className="h-5 w-40 shrink-0" />
          <Cubuk className={`h-5 ${g}`} />
        </div>
      ))}
    </div>
  );
}

function GostergeKartlari({ adet = 3 }: { adet?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: adet }, (_, i) => (
        <div key={i} className={`${KUTU} flex flex-col gap-3`}>
          <Cubuk className="h-4 w-24" />
          <Cubuk className="h-8 w-20" />
          <Cubuk className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

function Pano() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <div className="flex flex-col gap-3 xl:col-span-2">
          <Cubuk className="h-20" />
          <Cubuk className="h-20" />
        </div>
        <Cubuk className="h-48 xl:col-span-3" />
        <Cubuk className="h-64 xl:col-span-4" />
        <Cubuk className="h-56 xl:col-span-3" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Cubuk className="h-80 xl:col-span-8" />
        <Cubuk className="h-64 xl:col-span-4" />
      </div>
    </div>
  );
}

function Ozet() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className={`${KUTU} flex min-h-40 flex-col gap-3`}>
          <Cubuk className="h-5 w-28" />
          <Cubuk className="h-9 w-32" />
          <Cubuk className="h-3 w-40" />
          <Cubuk className="mt-auto h-3 w-full" />
        </div>
      ))}
    </div>
  );
}

function Detay() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[22rem_1fr]">
      <div className={`${KUTU} flex flex-col gap-3`}>
        <Cubuk className="h-6 w-40" />
        {SATIRLAR.slice(0, 5).map((g, i) => (
          <Cubuk key={i} className={`h-4 ${g}`} />
        ))}
      </div>
      <div className="flex flex-col gap-4">
        <Cubuk className="h-64" />
        <Tablo satir={4} />
      </div>
    </div>
  );
}

function Form() {
  return (
    <div className={`${KUTU} flex max-w-2xl flex-col gap-4`}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <Cubuk className="h-4 w-32" />
          <Cubuk className="h-10 w-full" />
        </div>
      ))}
      <Cubuk className="h-10 w-28" />
    </div>
  );
}

export function EkranIskeleti({ tur }: { tur: IskeletTuru }) {
  return (
    <main className={SAYFA} aria-busy="true">
      <p role="status" className="sr-only">
        Yükleniyor…
      </p>
      <div aria-hidden="true" className="flex flex-col gap-5">
        {tur !== "pano" && <Baslik />}
        {tur === "pano" && <Pano />}
        {tur === "ozet" && <Ozet />}
        {(tur === "tablo" || tur === "kartli-tablo") && <FiltreSeridi />}
        {tur === "kartli-tablo" && <GostergeKartlari />}
        {(tur === "tablo" || tur === "kartli-tablo") && <Tablo />}
        {tur === "detay" && <Detay />}
        {tur === "form" && <Form />}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Ekrana özel iskeletlerin parçaları. Ekranın iskeleti kendi özellik
// klasöründe durur (ör. features/uyarilar/UyarilarIskeleti.tsx) ve ekranın
// kendi başlığını, bölüm başlıklarını, tablo başlık satırını ve düğmelerini
// kullanır; yalnız veriye bağlı hücreler aşağıdaki çubuklarla yer tutar.

/** Ekran iskeletinin kabuğu: ekranla aynı yerleşim, ekran okuyucuya "Yükleniyor". */
export function IskeletSayfasi({ children }: { children: React.ReactNode }) {
  return (
    <main className={SAYFA} aria-busy="true">
      <p role="status" className="sr-only">
        Yükleniyor…
      </p>
      {/* Gerçek düğmeler görünür ama veri gelene kadar tıklanmaz. */}
      <div inert className="contents">
        {children}
      </div>
    </main>
  );
}

/** Veri gelecek yerde nabız gibi atan çubuk. */
export function IskeletCubugu({ className }: { className: string }) {
  return <span aria-hidden="true" className={`block ${PARCA} ${className}`} />;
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
 * Tablonun gövdesi: gerçek tabloyla aynı satır sınıfları ve sütun sayısı.
 * Başlık satırını (`<thead>`) ekran kendi bileşeninden verir.
 */
export function IskeletSatirlari({
  sutun,
  satir = 6,
  satirSinifi = "[&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3",
}: {
  sutun: number;
  satir?: number;
  satirSinifi?: string;
}) {
  return (
    <tbody aria-hidden="true">
      {Array.from({ length: satir }, (_, i) => (
        <tr key={i} className={satirSinifi}>
          {Array.from({ length: sutun }, (_, j) => (
            <td key={j}>
              <IskeletCubugu
                className={`h-4 ${HUCRE[(i + j) % HUCRE.length]} max-w-full`}
              />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}
