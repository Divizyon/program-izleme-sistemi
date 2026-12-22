"use client";

import { useRef, useState, type CSSProperties } from "react";

import { GERCEKLESEN_METINLERI } from "@/lib/gerceklesen-urun-sayimi";

import { GorselGezgini } from "./GorselGezgini";
import {
  kartAltYazisi,
  URETIM_METINLERI as M,
  type UrunSatiri,
} from "./urunler";
import type { VitrinGecmisleri } from "./veri";
import { VitrinAyrintisi } from "./VitrinAyrintisi";
import {
  halkaYaricapi,
  KATEGORISIZ,
  kategoriSecenekleri,
  onaUzaklik,
  onIndeks,
  platformSecenekleri,
  VARSAYILAN_SECIM,
  vitrineSuz,
  type VitrinSecimi,
} from "./vitrin-hesabi";

// Vitrin (Marketplace ürünleri, V2 tasarımı): ürün kartları 3B bir halkada
// döner. Yalnızca öndeki kart etkileşimlidir; arkadakine basınca öne gelir.
// Sürükleme her karede yeniden çizim yapmaz, yalnızca --dd değişkeni değişir.

/** Öne uzaklığa göre kart soluklaşması. */
const SOLUKLUK = [1, 0.72, 0.42, 0.2, 0.12];
/** Sürüklemede piksel başına dönüş (derece). */
const SURUKLEME_ORANI = 0.3;
/** Kategori yayı: 1000 birim genişliğinde ikinci dereceden eğri. */
const YAY = { x0: 50, y0: 84, kx: 500, ky: -30, x1: 950 };

function yayNoktasi(t: number) {
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return {
    x: a * YAY.x0 + b * YAY.kx + c * YAY.x1,
    y: a * YAY.y0 + b * YAY.ky + c * YAY.y0,
  };
}
const YAY_YOLU = `M ${YAY.x0} ${YAY.y0} Q ${YAY.kx} ${YAY.ky} ${YAY.x1} ${YAY.y0}`;

/** Kategori noktalarının renkleri (sırayla); Tümü seçili rengindedir. */
const KATEGORI_RENGI = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
  "bg-chart-5",
  "bg-chart-6",
  "bg-chart-7",
  "bg-chart-8",
];

/** Olgunluk rozetindeki nokta. */
const OLGUNLUK_NOKTASI: Record<string, string> = {
  demo: "nokta-warning",
  beta: "nokta-warning",
  live: "nokta-success",
  discontinued: "nokta-notr",
};

const YUVARLAK_DUGME =
  "vitrin-hap inline-flex size-13 shrink-0 items-center justify-center bg-secili text-heading-md text-secili-yazi shadow-card transition-transform duration-300 hover:scale-105 active:scale-95 motion-reduce:transition-none";

export function Vitrin({
  urunler,
  gecmisler,
}: {
  urunler: readonly UrunSatiri[];
  gecmisler: VitrinGecmisleri;
}) {
  const [secim, setSecim] = useState<VitrinSecimi>(VARSAYILAN_SECIM);
  const [dondurme, setDondurme] = useState(0);
  // Süzgeç değişince kartlar yeniden "dağıtılır" (giriş hareketi baştan).
  const [dagitim, setDagitim] = useState(0);
  const surukleme = useRef<{ x: number; id: number; basladi: boolean } | null>(
    null,
  );
  const suruklendi = useRef(false);
  const sahne = useRef<HTMLDivElement>(null);
  // Ayrıntı penceresinde açık ürün; kapanınca odak sahneye döner.
  const [acik, setAcik] = useState<UrunSatiri | null>(null);
  const ayrintiyiKapat = () => {
    setAcik(null);
    sahne.current?.focus();
  };

  const gosterilen = vitrineSuz(urunler, secim);
  const n = gosterilen.length;
  const adim = n ? 360 / n : 0;
  const yaricap = halkaYaricapi(n);
  const on = onIndeks(dondurme, n);
  const ondeki = gosterilen[on];
  const kategoriler = kategoriSecenekleri(urunler, secim.platform);
  const platformlar = platformSecenekleri(urunler);

  const sec = (yeni: VitrinSecimi) => {
    setSecim(yeni);
    setDondurme(0);
    setDagitim((d) => d + 1);
  };
  const dondur = (k: number) => setDondurme((d) => d + k);

  const kategoriDugmesi = (k: { ad: string; sayi: number }, i: number) => {
    const secili = secim.kategori === k.ad;
    return {
      "aria-pressed": secili,
      onClick: () => sec({ ...secim, kategori: k.ad }),
      nokta: `block size-3.5 rounded-full border-2 shadow-card transition-transform duration-300 motion-reduce:transition-none ${
        k.ad === KATEGORISIZ
          ? "border-dashed border-muted-foreground bg-card"
          : `border-card ${i === 0 ? "bg-secili" : KATEGORI_RENGI[(i - 1) % KATEGORI_RENGI.length]}`
      } ${secili ? "scale-150 ring-4 ring-brand/30 motion-safe:animate-pulse" : ""}`,
    };
  };

  return (
    <section aria-labelledby="vitrin-basligi" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h2
          id="vitrin-basligi"
          className="font-heading text-heading-lg font-extrabold text-foreground"
        >
          Vitrin
        </h2>
        <p className="flex flex-wrap gap-x-4 text-body-sm text-muted-foreground">
          <span>
            <b className="font-heading text-heading-sm text-foreground tabular-nums">
              {urunler.length}
            </b>{" "}
            ürün
          </span>
          <span>
            <b className="font-heading text-heading-sm text-foreground tabular-nums">
              {urunler.filter((u) => u.gorseller.length > 0).length}
            </b>{" "}
            görselli
          </span>
          <span>
            <b className="font-heading text-heading-sm text-foreground tabular-nums">
              {
                urunler.filter(
                  (u) => u.ekipAdi === GERCEKLESEN_METINLERI.bireysel,
                ).length
              }
            </b>{" "}
            bireysel
          </span>
        </p>
        {platformlar.length > 1 && (
          <div
            role="group"
            aria-label="Platforma göre süz"
            className="vitrin-kose-14 ms-auto inline-flex flex-wrap gap-1 bg-muted p-1"
          >
            {platformlar.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={secim.platform === p}
                onClick={() => sec({ ...secim, platform: p })}
                className="vitrin-kose-10 h-11 px-3.5 text-body-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-card motion-reduce:transition-none"
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Kategori yayı (geniş ekran); dar ekranda aynı düğmeler satır olarak. */}
      <div
        role="group"
        aria-label="Kategoriye göre süz"
        className="relative hidden h-56 md:block"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 140"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-0 h-35 w-full overflow-visible"
        >
          <path
            d={YAY_YOLU}
            fill="none"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            className="stroke-brand/40"
          />
          <path
            d={YAY_YOLU}
            fill="none"
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray="90 1400"
            className="stroke-brand motion-safe:animate-vitrin-yay"
          />
        </svg>
        {kategoriler.map((k, i) => {
          const { x, y } = yayNoktasi(
            kategoriler.length === 1 ? 0.5 : i / (kategoriler.length - 1),
          );
          const d = kategoriDugmesi(k, i);
          return (
            <button
              key={k.ad}
              type="button"
              aria-pressed={d["aria-pressed"]}
              onClick={d.onClick}
              style={{ left: `${x / 10}%`, top: `${y}px` }}
              // Sıradaki etiket bir alt katta: komşular yan yana binmez (QA #313).
              className={`absolute flex w-24 -translate-x-1/2 ${i % 2 ? "translate-y-16" : "-translate-y-2"} flex-col items-center gap-1.5 pb-1 text-center text-body-sm font-medium text-muted-foreground transition-colors duration-300 hover:text-foreground aria-pressed:text-foreground motion-reduce:transition-none`}
            >
              <span className={d.nokta} />
              <span>{k.ad}</span>
              <span className="tabular-nums">{k.sayi} ürün</span>
            </button>
          );
        })}
      </div>
      <div
        role="group"
        aria-label="Kategoriye göre süz"
        className="flex flex-wrap gap-2 md:hidden"
      >
        {kategoriler.map((k, i) => {
          const d = kategoriDugmesi(k, i);
          return (
            <button
              key={k.ad}
              type="button"
              aria-pressed={d["aria-pressed"]}
              onClick={d.onClick}
              className="vitrin-hap inline-flex h-11 items-center gap-2 border border-border bg-card px-3.5 text-body-sm font-medium text-foreground aria-pressed:border-secili"
            >
              <span className={d.nokta} />
              {k.ad} · {k.sayi}
            </button>
          );
        })}
      </div>

      {n === 0 ? (
        <div className="vitrin-kose-24 flex flex-col items-center gap-3 border-2 border-dashed border-border px-4 py-12 text-center">
          <p className="font-heading text-heading-sm text-foreground">
            {M.filtreyeUyanYok}
          </p>
          <button
            type="button"
            onClick={() => sec(VARSAYILAN_SECIM)}
            className="vitrin-hap inline-flex h-11 items-center border border-border bg-card px-4 text-body-sm font-medium text-foreground hover:bg-muted"
          >
            Süzgeci temizle
          </button>
        </div>
      ) : (
        <>
          <div
            ref={sahne}
            tabIndex={0}
            role="region"
            aria-roledescription="döner vitrin"
            aria-label="Ürün vitrini. Sol ve sağ ok tuşlarıyla döndürün."
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                dondur(e.key === "ArrowRight" ? 1 : -1);
              }
            }}
            onPointerDown={(e) => {
              if (e.button) return;
              surukleme.current = {
                x: e.clientX,
                id: e.pointerId,
                basladi: false,
              };
              suruklendi.current = false;
            }}
            onPointerMove={(e) => {
              const s = surukleme.current;
              if (!s) return;
              const dx = e.clientX - s.x;
              if (!s.basladi) {
                if (Math.abs(dx) < 6) return;
                s.basladi = true;
                suruklendi.current = true;
                e.currentTarget.dataset.surukle = "";
                e.currentTarget.setPointerCapture(s.id);
              }
              e.currentTarget.style.setProperty(
                "--dd",
                `${(dx * SURUKLEME_ORANI).toFixed(1)}deg`,
              );
            }}
            onPointerUp={(e) => {
              const s = surukleme.current;
              surukleme.current = null;
              if (!s?.basladi) return;
              const dd = (e.clientX - s.x) * SURUKLEME_ORANI;
              delete e.currentTarget.dataset.surukle;
              e.currentTarget.style.setProperty("--dd", "0deg");
              const adimSayisi = adim ? Math.round(-dd / adim) : 0;
              if (adimSayisi) dondur(adimSayisi);
              setTimeout(() => (suruklendi.current = false), 0);
            }}
            onPointerCancel={(e) => {
              surukleme.current = null;
              delete e.currentTarget.dataset.surukle;
              e.currentTarget.style.setProperty("--dd", "0deg");
            }}
            onClickCapture={(e) => {
              // Sürüklemenin sonundaki tıklama kartı açmasın.
              if (suruklendi.current) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            className="vitrin-kose-24 group relative h-112 cursor-grab touch-pan-y overflow-hidden border border-border vitrin-sahne perspective-distant data-surukle:cursor-grabbing"
          >
            <span
              aria-hidden="true"
              className="vitrin-zemin vitrin-hap pointer-events-none absolute bottom-6 left-1/2 h-18 w-160 -translate-x-1/2"
            />
            <div
              style={{
                transform: `translateZ(-${yaricap}px) rotateY(calc(${(-dondurme * adim).toFixed(2)}deg + var(--dd, 0deg)))`,
              }}
              className="absolute top-1/2 left-1/2 size-0 transition-transform duration-700 ease-out transform-3d group-data-surukle:transition-none motion-reduce:transition-none"
            >
              {gosterilen.map((u, j) => {
                const uzaklik = onaUzaklik(j, on, n);
                const onde = uzaklik === 0;
                return (
                  <div
                    key={u.id}
                    aria-hidden={!onde}
                    style={{
                      transform: `rotateY(${(j * adim).toFixed(2)}deg) translateZ(${yaricap}px)`,
                      opacity: SOLUKLUK[Math.min(Math.abs(uzaklik), 4)],
                    }}
                    className="absolute -top-46.5 -left-32.5 h-93 w-65 backface-hidden transition-opacity duration-500 motion-reduce:transition-none"
                  >
                    <div
                      key={dagitim}
                      style={
                        {
                          animationDelay: `${Math.min(j, 12) * 80}ms`,
                          "--rz": `${(j % 2 ? 1 : -1) * (10 + j * 4)}deg`,
                        } as CSSProperties
                      }
                      className="h-full motion-safe:animate-vitrin-dagit"
                    >
                      <UrunKarti urun={u} onde={onde} ac={() => setAcik(u)} />
                      {!onde && (
                        <button
                          type="button"
                          tabIndex={-1}
                          aria-label={`${u.ad} ürününü öne getir`}
                          onClick={() => dondur(uzaklik)}
                          className="vitrin-kose-20 absolute inset-0 z-30"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              aria-label="Önceki ürün"
              onClick={() => dondur(-1)}
              className={YUVARLAK_DUGME}
            >
              <span aria-hidden="true">‹</span>
            </button>
            <div
              role="status"
              aria-live="polite"
              className="flex w-72 flex-col items-center text-center"
            >
              <span className="w-full truncate font-heading text-heading-sm text-foreground">
                {ondeki?.ad}
              </span>
              <span className="text-body-sm text-muted-foreground">
                {on + 1}. ürün / {n} · {ondeki?.kategori ?? KATEGORISIZ}
              </span>
            </div>
            <button
              type="button"
              aria-label="Sonraki ürün"
              onClick={() => dondur(1)}
              className={YUVARLAK_DUGME}
            >
              <span aria-hidden="true">›</span>
            </button>
          </div>
          <p className="-mt-2 text-center text-body-sm text-muted-foreground">
            Sürükleyin ya da ← → ile döndürün · öndeki karta basınca ayrıntı
            açılır
          </p>
        </>
      )}
      {acik && (
        <VitrinAyrintisi
          urun={acik}
          gecmisler={gecmisler}
          kapat={ayrintiyiKapat}
        />
      )}
    </section>
  );
}

/**
 * Halkadaki kart. Öndeki kartta ad detay bağlantısıdır ve bütün kartı kaplar;
 * görsel düğmeleri ve Marketplace bağlantısı onun üstünde durur. Arkadaki
 * kartın içi etkileşimsizdir (inert).
 */
function UrunKarti({
  urun: u,
  onde,
  ac,
}: {
  urun: UrunSatiri;
  onde: boolean;
  ac: () => void;
}) {
  // Görseller öndeki kartta kendiliğinden kayar; üstüne gelince durur.
  const [uzerinde, setUzerinde] = useState(false);
  const etiketler =
    u.teknolojiler.length > 3
      ? [...u.teknolojiler.slice(0, 3), `+${u.teknolojiler.length - 3}`]
      : u.teknolojiler;
  return (
    <div
      inert={!onde}
      onMouseEnter={() => setUzerinde(true)}
      onMouseLeave={() => setUzerinde(false)}
      className={`kart vitrin-kose-20 relative flex h-full flex-col overflow-hidden border bg-card shadow-card transition-[scale,border-color,box-shadow] duration-500 motion-reduce:transition-none ${
        onde
          ? "scale-107 border-brand shadow-md motion-safe:animate-vitrin-suzul"
          : "border-border"
      }`}
    >
      {onde && (
        <button
          type="button"
          aria-label={`${u.ad} ayrıntısını aç`}
          onClick={ac}
          className="absolute inset-0 z-1"
        />
      )}
      {onde && (
        <span
          aria-hidden="true"
          className="vitrin-parilti pointer-events-none absolute inset-0 z-40"
        />
      )}
      <div className="relative">
        <GorselGezgini
          ad={u.ad}
          gorseller={u.gorseller}
          oklar={false}
          otomatik={onde && !uzerinde}
        />
        {u.olgunlukAdi && (
          <span
            className={`vitrin-hap absolute start-2 bottom-8 z-10 inline-flex items-center bg-card px-2.5 py-0.5 text-body-sm font-medium text-foreground shadow-card ${u.olgunluk ? OLGUNLUK_NOKTASI[u.olgunluk] : ""}`}
          >
            {u.olgunlukAdi}
          </span>
        )}
        {u.baglanti && (
          <span className="absolute end-2 top-2 z-20">
            {/* Genel kural turuncu bağlantıyı relative yapar; konumu kap verir. */}
            <a
              href={u.baglanti}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${u.ad} Marketplace sayfasını yeni sekmede aç`}
              className="vitrin-hap inline-flex size-11 items-center justify-center bg-brand text-heading-sm text-btn-text shadow-card transition-transform duration-300 hover:scale-110 motion-reduce:transition-none"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4.5"
              >
                <path d="M7 17L17 7M9 7h8v8" />
              </svg>
            </a>
          </span>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-4">
        <span className="truncate font-heading text-heading-sm font-bold text-foreground">
          {u.ad}
        </span>
        <p className="truncate text-body-sm text-muted-foreground">
          {kartAltYazisi(u)}
        </p>
        {u.platformlar.length > 0 && (
          <p className="flex items-center gap-1.5 truncate text-body-sm font-medium text-muted-foreground">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className="size-3.5 shrink-0"
            >
              <rect x="3" y="4" width="18" height="12" rx="2" />
              <path d="M8 20h8M12 16v4" />
            </svg>
            {u.platformlar.join(" · ")}
          </p>
        )}
        <div className="flex max-h-16 flex-wrap gap-1.5 overflow-hidden">
          {u.gecmisDonem && (
            <span className="vitrin-kose-8 bg-muted px-2 py-0.5 text-body-sm text-foreground">
              {M.gecmisDonem}
            </span>
          )}
          {etiketler.map((t) => (
            <span
              key={t}
              className={`vitrin-kose-8 border border-border px-2.5 py-0.5 text-body-sm font-medium text-foreground ${
                onde ? "bg-brand/15" : "bg-muted"
              }`}
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
