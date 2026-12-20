import type { ReactNode } from "react";

import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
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
      className={`${KUTU} flex flex-col gap-4`}
    >
      <h2 id="program-ozeti" className={BOLUM_BASLIGI}>
        Programın özeti
      </h2>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Kutu>
          <div className="flex min-w-44 flex-col gap-1.5">
            <h3 className="text-body-sm font-semibold text-muted-foreground">
              Aktif katılımcı
            </h3>
            {son ? (
              <>
                <p className="font-heading text-heading-lg text-foreground tabular-nums">
                  {son.kisiSayisi}{" "}
                  <span className="text-heading-sm text-muted-foreground">
                    / {son.payda}
                  </span>
                </p>
                <p className="text-body-sm text-muted-foreground">
                  {formatKisaGun(son.gun)} program günü · programdakilerin{" "}
                  {formatOran(son.oran)}&apos;i Günlük&apos;e yazdı
                </p>
              </>
            ) : (
              <Bos hata={aktiflik.durum === "hata"} />
            )}
          </div>
          {gunler.length > 1 && <Kivrim gunler={gunler} />}
        </Kutu>
        <Kutu>
          <div className="flex min-w-0 flex-col gap-1.5">
            <h3 className="text-body-sm font-semibold text-muted-foreground">
              Çıkan ürün
            </h3>
            {bolum ? (
              <>
                <p className="font-heading text-heading-lg text-foreground tabular-nums">
                  {bolum.gerceklesen}{" "}
                  <span className="text-heading-sm text-muted-foreground">
                    /{" "}
                    {bolum.hedef === null
                      ? bolum.hedefMetni
                      : `Hedef ${bolum.hedef}`}
                  </span>
                </p>
                <p className="text-body-sm text-muted-foreground">
                  Program dönemi
                  {bolum.tamamlanmaYuzdesi !== null &&
                    ` · hedefin %${bolum.tamamlanmaYuzdesi}'i`}
                </p>
              </>
            ) : (
              <Bos hata={urun.durum === "hata"} />
            )}
          </div>
          {bolum?.tamamlanmaYuzdesi != null && (
            <Halka yuzde={bolum.tamamlanmaYuzdesi} />
          )}
        </Kutu>
      </div>
    </section>
  );
}

function Kutu({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-5 border border-border p-5">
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
  const x = (i: number) => 30 + (i * 300) / (gunler.length - 1);
  const y = (v: number) => 130 - (v / en) * 100;
  const d = degerler.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join(" ");
  return (
    <svg
      viewBox="0 0 360 170"
      className="h-auto min-w-0 flex-1 overflow-visible"
      role="img"
      aria-label={`Son program günlerinde Günlük'e yazan katılımcı: ${gunler
        .map((g) => `${formatKisaGun(g.gun)} ${g.kisiSayisi}`)
        .join(", ")}`}
    >
      {[30, 80, 130].map((v) => (
        <line
          key={v}
          x1="10"
          x2="350"
          y1={v}
          y2={v}
          className="stroke-border"
        />
      ))}
      <path
        d={`${d} L${x(degerler.length - 1)} 135 L${x(0)} 135 Z`}
        className="fill-chart-1"
        fillOpacity={0.15}
      />
      <path
        d={d}
        fill="none"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-chart-1"
      />
      {degerler.map((v, i) => (
        <g key={gunler[i].gun}>
          <circle
            cx={x(i)}
            cy={y(v)}
            r={i === degerler.length - 1 ? 6 : 4}
            strokeWidth="2"
            className="fill-card stroke-chart-1"
          />
          <text
            x={x(i)}
            y={y(v) - 12}
            textAnchor="middle"
            className="fill-foreground text-label font-semibold tabular-nums"
          >
            {v}
          </text>
          <text
            x={x(i)}
            y="162"
            textAnchor="middle"
            className="fill-muted-foreground text-label"
          >
            {formatKisaGun(gunler[i].gun)}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Halka({ yuzde }: { yuzde: number }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className="size-32 shrink-0 -rotate-90"
      role="img"
      aria-label={`Ürün hedefinin yüzde ${yuzde}'i`}
    >
      <circle
        cx="60"
        cy="60"
        r="48"
        pathLength={100}
        fill="none"
        strokeWidth="12"
        className="stroke-muted"
      />
      <circle
        cx="60"
        cy="60"
        r="48"
        pathLength={100}
        fill="none"
        strokeWidth="12"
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
        className="fill-foreground font-heading text-heading-sm tabular-nums"
      >
        %{yuzde}
      </text>
    </svg>
  );
}
