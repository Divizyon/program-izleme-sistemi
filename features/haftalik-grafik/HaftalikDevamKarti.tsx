import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import {
  formatDegisim,
  haftalikDegisim,
  YON_IKONLARI,
  type DegisimSonucu,
} from "@/lib/degisim";
import { formatOran } from "@/lib/devam";
import { haftalikDevam, type HaftaNoktasi } from "@/lib/haftalik-devam";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { oturumuOku } from "@/lib/oturum";
import { formatKisaGun } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

import { haftalikGrafikErisimi } from "./erisim";
import { grafikVerisiniOku } from "./veri";

// Grafiğin çizim alanı (SVG birimi). Çizgiler ve alan bu ölçekte çizilir;
// noktalar ve etiketler HTML'de yüzdeyle konumlanır, çizim esnerken bozulmaz.
const G = 600;
const Y = 200;

/** Eksende gösterilecek hafta etiketi sayısı (kalabalık olmasın). */
const ETIKET_SAYISI = 5;

/**
 * Ana sayfadaki "Haftalık devam" kartı (deneme/ui-ux). Haftalık devam
 * ekranının (T-30.1) verisi ve kuralıyla: büyük sayı son biten haftanın
 * ortalaması, yanında önceki haftaya göre değişim (T-31.0, "bu hafta" = son
 * biten hafta). Altında program başından bugüne haftalık oran alanı ve
 * kritik eşik çizgisi. Yalnızca toplam oranlar; kişi bazlı veri yok.
 */
export async function HaftalikDevamKarti({ sira = 0 }: { sira?: number }) {
  if (haftalikGrafikErisimi(await oturumuOku()) !== 200) return null;

  const [veri, esik] = await Promise.all([
    grafikVerisiniOku(),
    kritikEsigiOku(),
  ]);
  const noktalar = veri ? haftalikDevam(veri) : [];
  const biten = noktalar.filter((n) => !n.devamEdiyor);
  const son = biten.at(-1) ?? null;
  const onceki = biten.at(-2) ?? null;
  const degisim = haftalikDegisim(son?.oran ?? null, onceki?.oran ?? null);
  const veriVar = noktalar.some((n) => n.oran !== null);

  return (
    <PanoKarti
      baslik="Haftalık devam · ekip ortalaması"
      adres={EKRANLAR.haftalik_grafik.adres}
      adresAdi="Haftalık devam"
      sira={sira}
    >
      {veri === null ? (
        <PanoMesaji hata>Devam verisi alınamadı.</PanoMesaji>
      ) : !veriVar ? (
        <PanoMesaji>Henüz devam verisi yok.</PanoMesaji>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-heading text-display text-foreground tabular-nums">
                {formatOran(son?.oran ?? null)}
              </span>
              <DegisimRozeti degisim={degisim} />
            </p>
            {son && (
              <p className="text-body-sm text-muted-foreground">
                Son biten hafta · {formatKisaGun(son.baslangic)} –{" "}
                {formatKisaGun(son.bitis)}
              </p>
            )}
          </div>
          <Grafik noktalar={noktalar} esik={esik} />
        </>
      )}
    </PanoKarti>
  );
}

function DegisimRozeti({ degisim }: { degisim: DegisimSonucu | null }) {
  if (degisim === null) return null;
  const zemin =
    degisim.yon === "artis"
      ? "bg-success-subtle"
      : degisim.yon === "dusus"
        ? "bg-destructive-subtle"
        : "bg-muted";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-body-sm text-foreground ${zemin}`}
    >
      <span aria-hidden="true">{YON_IKONLARI[degisim.yon]}</span>
      {formatDegisim(degisim)}
      <span className="text-muted-foreground">· önceki haftaya göre</span>
    </span>
  );
}

const x = (i: number, adet: number) =>
  adet <= 1 ? G / 2 : (i / (adet - 1)) * G;
const y = (oran: number) => Y - (Math.max(0, Math.min(100, oran)) / 100) * Y;

/** Oranı olan noktaların SVG yolu (oranı olmayan hafta atlanır). */
function cizgi(noktalar: readonly { i: number; oran: number }[], adet: number) {
  return noktalar
    .map((n, k) => `${k === 0 ? "M" : "L"}${x(n.i, adet)},${y(n.oran)}`)
    .join(" ");
}

function Grafik({
  noktalar,
  esik,
}: {
  noktalar: readonly HaftaNoktasi[];
  esik: number;
}) {
  const adet = noktalar.length;
  const oranli = noktalar.flatMap((n, i) =>
    n.oran === null ? [] : [{ i, oran: n.oran, devamEdiyor: n.devamEdiyor }],
  );
  const biten = oranli.filter((n) => !n.devamEdiyor);
  const suren = oranli.find((n) => n.devamEdiyor);
  const sonBiten = biten.at(-1);
  const ana = cizgi(biten, adet);
  const alan =
    biten.length > 0
      ? `${ana} L${x(biten.at(-1)!.i, adet)},${Y} L${x(biten[0].i, adet)},${Y} Z`
      : "";
  const etiketler = etiketSirasi(adet);

  return (
    <figure className="flex flex-col gap-2">
      <div className="relative h-44">
        <svg
          viewBox={`0 0 ${G} ${Y}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 size-full overflow-visible"
        >
          <defs>
            <linearGradient
              id="haftalik-devam-alan"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="var(--color-brand)"
                stopOpacity="0.55"
              />
              <stop
                offset="100%"
                stopColor="var(--color-brand)"
                stopOpacity="0.02"
              />
            </linearGradient>
          </defs>
          {alan && <path d={alan} fill="url(#haftalik-devam-alan)" />}
          <path
            d={ana}
            fill="none"
            stroke="var(--color-btn-hover)"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
          {sonBiten && suren && (
            <path
              d={`M${x(sonBiten.i, adet)},${y(sonBiten.oran)} L${x(suren.i, adet)},${y(suren.oran)}`}
              fill="none"
              stroke="var(--color-btn-hover)"
              strokeWidth="2"
              strokeDasharray="5 5"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <line
            x1="0"
            x2={G}
            y1={y(esik)}
            y2={y(esik)}
            stroke="var(--color-danger)"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <span
          className="absolute end-0 -translate-y-full pb-0.5 text-label text-muted-foreground"
          style={{ top: `${(y(esik) / Y) * 100}%` }}
        >
          Kritik eşik %{esik}
        </span>

        {oranli.map((n) => {
          const nokta = noktalar[n.i];
          const sonMu = n === sonBiten;
          return (
            <span
              key={nokta.no}
              title={`${nokta.no}. hafta · ${formatKisaGun(nokta.baslangic)}: ${formatOran(n.oran)}${n.devamEdiyor ? " (sürüyor)" : ""}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card ${
                sonMu ? "size-3.5 bg-foreground" : "size-2 bg-primary-hover"
              } ${n.devamEdiyor ? "bg-card ring-2 ring-primary-hover" : ""}`}
              style={{
                left: `${(x(n.i, adet) / G) * 100}%`,
                top: `${(y(n.oran) / Y) * 100}%`,
              }}
            />
          );
        })}
      </div>

      <figcaption className="sr-only">
        Program başından bugüne haftalık ortalama devam oranları. Son biten
        hafta {sonBiten ? formatOran(sonBiten.oran) : "—"}; kritik eşik %{esik}.
      </figcaption>

      <ol className="flex justify-between gap-2 text-label text-muted-foreground">
        {etiketler.map((i) => {
          const n = noktalar[i];
          return (
            <li key={n.no} className="flex flex-col">
              <span className="text-foreground">{n.no}. hafta</span>
              <span className="tabular-nums">
                {n.devamEdiyor ? "sürüyor" : formatKisaGun(n.baslangic)}
              </span>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

/** Eksende etiketi gösterilecek haftaların sırası: ilk, son ve aradan eşit aralıkla. */
function etiketSirasi(adet: number): number[] {
  if (adet <= ETIKET_SAYISI) return Array.from({ length: adet }, (_, i) => i);
  const adim = (adet - 1) / (ETIKET_SAYISI - 1);
  return [
    ...new Set(
      Array.from({ length: ETIKET_SAYISI }, (_, k) => Math.round(k * adim)),
    ),
  ];
}
