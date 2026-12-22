import type { ReactNode } from "react";

import { KUTU } from "@/components/gorunum";
import { gunlukAktiflikVerisiniOku } from "@/features/gunluk-aktiflik/veri";
import { formatOran } from "@/lib/devam";
import { gunlukOranlar } from "@/lib/gunluk-aktiflik-orani";
import { hedefGerceklesenVerisiniOku } from "@/lib/hedef-gerceklesen-oku";
import { formatKisaGun } from "@/lib/tarih";

const GUN_SAYISI = 5;

/**
 * Ana sayfa · Programın özeti (Dashboard V1):
 * - Aktif katılımcı: Günlük aktiflik oranının (E4-T01) son gerçekleşmiş
 *   program günleri; o gün kayıt bırakan / programa başlamış katılımcı.
 * - Çıkan ürün / hedef: Program İlerlemesi'nin hedef–gerçekleşen okuması
 *   (E6-T11). Hedef program dönemi için tek (E6-T09); aylık hedef yok.
 * Yeni hesap yok; tarayıcıya yalnız sayılar gider.
 */
export async function ProgramOzeti() {
  const [aktiflik, urun] = await Promise.all([
    gunlukAktiflikVerisiniOku(),
    hedefGerceklesenVerisiniOku(),
  ]);
  const gunler =
    aktiflik.durum === "tamam"
      ? gunlukOranlar(aktiflik.girdi)
          .filter((g) => !g.gelecek && g.payda)
          .slice(-GUN_SAYISI)
      : [];
  const son = gunler.at(-1);
  const bolum =
    urun.durum === "tamam" && urun.bolum.durum === "tamam" ? urun.bolum : null;

  return (
    <section
      aria-labelledby="program-ozeti"
      className={`${KUTU} flex flex-col gap-3`}
    >
      <h2 id="program-ozeti" className={KART_BASLIGI}>
        Programın özeti
      </h2>
      <div className="grid flex-1 gap-2.5 sm:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]">
        <Kutu>
          <h3 className={KUTU_BASLIGI}>Aktif katılımcı</h3>
          {son ? (
            <div className="flex items-start gap-3">
              <p className="flex shrink-0 items-baseline gap-1.5 font-heading text-heading-lg font-semibold text-foreground tabular-nums">
                {son.kisiSayisi}
                <span className="text-body-md font-normal text-muted-foreground">
                  / {son.payda}
                </span>
              </p>
              <p className="min-w-0 text-label font-normal text-muted-foreground">
                {formatKisaGun(son.gun)} program günü · programdakilerin{" "}
                {formatOran(son.oran)}&apos;i Günlük&apos;e yazdı
              </p>
            </div>
          ) : (
            <Bos hata={aktiflik.durum === "hata"} />
          )}
          {gunler.length > 1 && <Kivrim gunler={gunler} />}
        </Kutu>
        <Kutu>
          <h3 className={KUTU_BASLIGI}>Çıkan ürün</h3>
          {bolum ? (
            <>
              <p className="font-heading text-heading-lg font-semibold text-foreground tabular-nums">
                {bolum.gerceklesen}{" "}
                <span className="text-body-md font-normal text-muted-foreground">
                  /{" "}
                  {bolum.hedef === null
                    ? bolum.hedefMetni
                    : `Hedef ${bolum.hedef}`}
                </span>
              </p>
              <p className="-mt-2 text-label font-normal text-muted-foreground">
                Program dönemi
                {bolum.tamamlanmaYuzdesi !== null &&
                  ` · hedefin %${bolum.tamamlanmaYuzdesi}'i`}
              </p>
            </>
          ) : (
            <Bos hata={urun.durum === "hata"} />
          )}
          {bolum?.tamamlanmaYuzdesi != null && (
            <div className="flex flex-1 items-center justify-center py-4">
              <Halka yuzde={bolum.tamamlanmaYuzdesi} />
            </div>
          )}
        </Kutu>
      </div>
    </section>
  );
}

/** Kart başlığı: çizgisiz (Direktörlük Özeti, PO tasarımı 21 Aralık). */
const KART_BASLIGI = "font-heading text-heading-md text-foreground";
const KUTU_BASLIGI = "text-body-sm font-semibold text-foreground";

function Kutu({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-md border border-border p-3">
      {children}
    </div>
  );
}

function Bos({ hata }: { hata: boolean }) {
  return (
    <p className="text-body-md text-muted-foreground">
      {hata ? "Veri alınamadı." : "Veri yok"}
    </p>
  );
}

function Kivrim({
  gunler,
}: {
  gunler: { gun: string; kisiSayisi: number | null }[];
}) {
  const degerler = gunler.map((g) => g.kisiSayisi ?? 0);
  const en = Math.max(...degerler, 1);
  const x = (i: number) => 24 + (i * 412) / (gunler.length - 1);
  const y = (v: number) => 150 - (v / en) * 90;
  const d = degerler.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join(" ");
  return (
    <svg
      viewBox="0 0 460 190"
      className="mt-auto block h-auto w-full overflow-visible"
      role="img"
      aria-label={`Son program günlerinde Günlük'e yazan katılımcı: ${gunler
        .map((g) => `${formatKisaGun(g.gun)} ${g.kisiSayisi}`)
        .join(", ")}`}
    >
      {[60, 105, 150].map((v) => (
        <line
          key={v}
          x1="24"
          x2="436"
          y1={v}
          y2={v}
          className="stroke-border"
        />
      ))}
      <path
        d={`${d} L${x(degerler.length - 1)} 162 L${x(0)} 162 Z`}
        className="fill-chart-1"
        fillOpacity={0.18}
      />
      <path
        d={d}
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-chart-1"
      />
      {degerler.map((v, i) => {
        const son = i === degerler.length - 1;
        return (
          <g key={gunler[i].gun}>
            <circle
              cx={x(i)}
              cy={y(v)}
              r={son ? 6 : 4}
              strokeWidth="2"
              className="fill-card stroke-chart-1"
            />
            <text
              x={x(i)}
              y={y(v) - 13}
              textAnchor="middle"
              className="fill-foreground text-label font-semibold tabular-nums"
            >
              {v}
            </text>
            <text
              x={x(i)}
              y="186"
              textAnchor="middle"
              className={`text-label ${son ? "fill-foreground font-semibold" : "fill-muted-foreground"}`}
            >
              {formatKisaGun(gunler[i].gun)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Halka({ yuzde }: { yuzde: number }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className="size-36 shrink-0 -rotate-90"
      role="img"
      aria-label={`Ürün hedefinin yüzde ${yuzde}'i`}
    >
      <circle
        cx="60"
        cy="60"
        r="48"
        pathLength={100}
        fill="none"
        strokeWidth="14"
        className="stroke-muted"
      />
      <circle
        cx="60"
        cy="60"
        r="48"
        pathLength={100}
        fill="none"
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={`${Math.min(100, yuzde)} 100`}
        className="stroke-chart-1"
      />
      <text
        x="60"
        y="60"
        transform="rotate(90 60 60)"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-foreground font-heading text-heading-lg font-semibold tabular-nums"
      >
        %{yuzde}
      </text>
    </svg>
  );
}
