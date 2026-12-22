import type { HaftaNoktasi } from "@/lib/haftalik-devam";
import { cizimHesapla, Y_CIZGILERI, type Cerceve } from "@/lib/haftalik-grafik";

/**
 * Bu ekranın grafik çerçevesi (deneme/ui-ux): ortak GRAFIK'ten daha yatık,
 * geniş ekranda grafik sayfayı kaplamasın, altındaki tablo da görünsün. Çizim
 * kuralları (eksen, boşlukta kesilen çizgi) lib/haftalik-grafik.ts'ten.
 */
const CERCEVE: Cerceve = {
  genislik: 960,
  yukseklik: 260,
  sol: 48,
  sag: 24,
  ust: 16,
  alt: 36,
};

export interface DevamCizgisiNoktasi {
  anahtar: string;
  /** X eksenindeki etiket ("3. hafta", "Sprint 2"). */
  etiket: string;
  oran: number | null;
  devamEdiyor: boolean;
  /** Noktanın üzerine gelince görünen metin. */
  ipucu: string;
}

/**
 * Ortalama devam çizgisi: altı sarı geçişli alan, noktalar beyaz içli;
 * son biten nokta dolu, devam eden nokta kesik çizgili. Sunucuda SVG.
 */
export function DevamCizgisi({
  noktalar,
  etiket,
  enCokEtiket = 12,
}: {
  noktalar: readonly DevamCizgisiNoktasi[];
  /** SVG'nin erişilebilir adı. */
  etiket: string;
  /** X ekseninde en çok bu kadar etiket; fazlası atlanır. */
  enCokEtiket?: number;
}) {
  // cizimHesapla yalnızca oran ve sırayı kullanır; hafta alanları gerekmez.
  const {
    noktalar: cizim,
    parcalar,
    yKonumu,
  } = cizimHesapla(
    noktalar.map(
      (n, i) =>
        ({
          no: i + 1,
          baslangic: "",
          bitis: "",
          oran: n.oran,
          payda: 0,
          devamEdiyor: n.devamEdiyor,
        }) satisfies HaftaNoktasi,
    ),
    CERCEVE,
  );
  const { genislik, yukseklik, sol, sag, alt } = CERCEVE;
  const taban = yKonumu(0);
  const etiketAdimi = Math.max(1, Math.ceil(noktalar.length / enCokEtiket));
  const sonBiten = cizim.findLastIndex(
    (c, i) => c.y !== null && !noktalar[i].devamEdiyor,
  );

  return (
    <svg
      viewBox={`0 0 ${genislik} ${yukseklik}`}
      className="h-auto w-full overflow-visible"
      role="img"
      aria-label={etiket}
    >
      <defs>
        <linearGradient id="devam-cizgisi-alan" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor="var(--color-grafik)"
            stopOpacity="0.45"
          />
          <stop
            offset="100%"
            stopColor="var(--color-grafik)"
            stopOpacity="0.02"
          />
        </linearGradient>
      </defs>

      {Y_CIZGILERI.map((y) => (
        <g key={y}>
          <line
            x1={sol}
            x2={genislik - sag}
            y1={yKonumu(y)}
            y2={yKonumu(y)}
            className="stroke-border"
            strokeWidth={1}
            strokeDasharray={y === 0 ? undefined : "4 4"}
          />
          <text
            x={sol - 10}
            y={yKonumu(y)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-muted-foreground text-label"
          >
            %{y}
          </text>
        </g>
      ))}

      {parcalar.map((p) => {
        const ciftler = p.split(" ");
        const ilkX = ciftler[0].split(",")[0];
        const sonX = ciftler.at(-1)!.split(",")[0];
        return (
          <g key={p}>
            <polygon
              points={`${ilkX},${taban} ${p} ${sonX},${taban}`}
              fill="url(#devam-cizgisi-alan)"
            />
            <polyline
              points={p}
              fill="none"
              stroke="var(--color-grafik)"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {cizim.map(({ x, y }, i) => {
        const n = noktalar[i];
        const sonEtiket = noktalar.length > 1 && i === noktalar.length - 1;
        return (
          <g key={n.anahtar}>
            {(i % etiketAdimi === 0 || sonEtiket) && (
              <text
                x={x}
                y={yukseklik - alt + 22}
                textAnchor={sonEtiket ? "end" : i === 0 ? "start" : "middle"}
                className="fill-muted-foreground text-label"
              >
                {n.etiket}
              </text>
            )}
            {y !== null && (
              <circle
                cx={x}
                cy={y}
                r={i === sonBiten ? 6 : 4.5}
                strokeWidth={2.5}
                className={
                  i === sonBiten
                    ? "fill-foreground stroke-card"
                    : "fill-card stroke-primary-hover"
                }
                // Devam eden nokta kesik çizgili; anlamı açıklamada ve tabloda da yazılı.
                strokeDasharray={n.devamEdiyor ? "3 2" : undefined}
              >
                <title>{n.ipucu}</title>
              </circle>
            )}
          </g>
        );
      })}
    </svg>
  );
}
