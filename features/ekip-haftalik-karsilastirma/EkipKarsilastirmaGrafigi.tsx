"use client";

import { useState, type PointerEvent } from "react";

import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { formatDegisim, YON_IKONLARI, type DegisimYonu } from "@/lib/degisim";
import { formatOran } from "@/lib/devam";
import type { EkipSerisi } from "@/lib/ekip-haftalik-devam";
import { aralikMetni, Y_CIZGILERI } from "@/lib/haftalik-grafik";
import { formatKisaGun } from "@/lib/tarih";

import {
  bosHaftalar,
  cakismalar,
  cizimAlani,
  gorunurluguDegistir,
  haftaDokumu,
  KARSILASTIRMA_CERCEVESI,
  konumdakiHafta,
  secimiDegistir,
  serileriCiz,
  sutunGenisligi,
  ucEtiketleri,
  type SeriStili,
  seriStili,
} from "./grafik";
import { ekipSiralamasi } from "./ozet";
import { BOLUM_BASLIGI } from "@/components/gorunum";

// Hafta kutusunun üst kenarı, grafik yüksekliğinin yüzdesi olarak: grafiğin
// alt yarısı.
const KUTU_UST = 54;

// Değişim yazısının noktası; arkasında zemin yok (ekip özetiyle aynı).
const DEGISIM_ZEMINI: Record<DegisimYonu, string> = {
  artis: "nokta-success",
  dusus: "nokta-destructive",
  degismedi: "",
};

// Tablo başlığı tek şerit: krem bant, koyu Montserrat, uçları yuvarlak.
const TABLO_BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm text-foreground whitespace-nowrap";
const TABLO_HUCRE = "border-b border-border px-3 py-2.5";

/** Sıralama tablosundaki küçük seyir çizgisi; verisiz haftada kopar. */
function SeyirCizgisi({ seri, stil }: { seri: EkipSerisi; stil: SeriStili }) {
  const W = 100;
  const H = 24;
  const adim = seri.noktalar.length > 1 ? W / (seri.noktalar.length - 1) : 0;
  const parcalar: string[][] = [];
  let parca: string[] = [];
  let son: [number, number] | null = null;
  seri.noktalar.forEach((n, i) => {
    if (n.oran === null) {
      if (parca.length) parcalar.push(parca);
      parca = [];
      return;
    }
    const x = i * adim;
    const y = H - 2 - (n.oran / 100) * (H - 4);
    parca.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    son = [x, y];
  });
  if (parca.length) parcalar.push(parca);
  const sonNokta = son as [number, number] | null;
  return (
    <svg
      width={W}
      height={H}
      viewBox={`-3 0 ${W + 6} ${H}`}
      aria-hidden="true"
      className="overflow-visible"
    >
      {parcalar.map((p) => (
        <polyline
          key={p.join(" ")}
          points={p.join(" ")}
          fill="none"
          className={stil.renk.cizgi}
          strokeWidth={1.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          style={stil.renk.stil}
        />
      ))}
      {sonNokta && (
        <circle
          cx={sonNokta[0]}
          cy={sonNokta[1]}
          r={2.5}
          className={stil.renk.dolgu}
          style={stil.renk.stil}
        />
      )}
    </svg>
  );
}

/** Çizgi deseninin küçük örneği (lejant ve uç etiketleri). */
function DesenOrnegi({
  stil,
  soluk = false,
}: {
  stil: SeriStili;
  soluk?: boolean;
}) {
  const cizgi = soluk ? "stroke-muted-foreground" : stil.renk.cizgi;
  return (
    <svg width="30" height="10" viewBox="0 0 30 10" aria-hidden="true">
      <line
        x1="2"
        x2="28"
        y1="5"
        y2="5"
        className={cizgi}
        style={stil.renk.stil}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={stil.desen}
      />
      <circle
        cx="15"
        cy="5"
        r="3.5"
        className={`fill-card ${cizgi}`}
        style={stil.renk.stil}
        strokeWidth={2}
      />
    </svg>
  );
}

/**
 * Ekiplerin haftalık devam karşılaştırması (T-32.1). Her ekip ayrı renk,
 * desen ve adla tek grafikte çizilir.
 *
 * - Lejantta ekip adına basınca o ekip renkli ve kalın kalır, diğerleri gri
 *   ve soluk olur; aynı ada tekrar basınca sıfırlanır.
 * - Kutuyla bir ekip gizlenir ve tekrar gösterilir; gizleme yalnızca bu
 *   ekranda, tarayıcıda tutulur.
 * - Bir haftanın noktalarına yaklaşınca (dokunmatikte dokununca) dikey bir
 *   kılavuz çizgi ve kutu açılır: haftanın tarih aralığı ve görünen bütün
 *   ekiplerin kesin oranı, yüksekten düşüğe. Kutu sabit yerde açılır: geniş
 *   ekranda kartın sağında, dar ekranda grafiğin sağ altında. Hafta yalnızca
 *   fare noktasına yakınken etkindir; imleç grafikte artı işaretidir.
 * - Üç ya da daha fazla ekip aynı noktadaysa noktanın yanında sayı yazar.
 *
 * Ekran okuyucular için görünen ekiplerin verisi gizli bir tabloda. Bileşene
 * yalnızca ekiplerin haftalık oranları gelir; kişi bazlı veri yok.
 */
export function EkipKarsilastirmaGrafigi({
  seriler,
  kompakt = false,
}: {
  seriler: readonly EkipSerisi[];
  /**
   * Ana sayfa (deneme/ui-ux): yalnız grafik ve işlevleri (ekip seçme ve
   * gizleme, hafta dökümü, uç etiketleri); açıklama ve sıralama tablosu yok,
   * grafik daha dar.
   */
  kompakt?: boolean;
}) {
  const [gizli, setGizli] = useState<ReadonlySet<string>>(() => new Set());
  const [seciliDurum, setSecili] = useState<string | null>(null);
  const [aktifHafta, setAktifHafta] = useState<number | null>(null);

  const tumCizimler = serileriCiz(seriler);
  const siralama = ekipSiralamasi(seriler);
  const gorunenler = tumCizimler.filter((c) => !gizli.has(c.ekip.id));
  // Seçili ekip gizlenirse seçim kalkmış sayılır.
  const secili =
    seciliDurum !== null && !gizli.has(seciliDurum) ? seciliDurum : null;
  const soluk = (ekipId: string) => secili !== null && ekipId !== secili;

  const etiketler = ucEtiketleri(gorunenler);
  const { genislik, yukseklik } = KARSILASTIRMA_CERCEVESI;
  const alan = cizimAlani();
  const haftalar = seriler[0]?.noktalar ?? [];
  const sutun = sutunGenisligi(haftalar.length);
  const yKonumu = tumCizimler[0]?.cizim.yKonumu;
  const xKonumlari = tumCizimler[0]?.cizim.noktalar.map((n) => n.x) ?? [];
  const etiketAdimi = Math.max(1, Math.ceil(haftalar.length / 12));
  const bos = bosHaftalar(gorunenler);
  const surenHafta = haftalar.findIndex((h) => h.devamEdiyor);
  const dokum =
    aktifHafta === null ? null : haftaDokumu(gorunenler, aktifHafta);

  // Soluk ekipler önce çizilir ki öne çıkan üstte kalsın.
  const cizimSirasi = [
    ...gorunenler.filter((c) => soluk(c.ekip.id)),
    ...gorunenler.filter((c) => !soluk(c.ekip.id)),
  ];

  function haftayiBul(e: PointerEvent<SVGSVGElement>) {
    const kutu = e.currentTarget.getBoundingClientRect();
    if (kutu.width === 0) return;
    const x = ((e.clientX - kutu.left) / kutu.width) * genislik;
    setAktifHafta(konumdakiHafta(x, haftalar.length));
  }

  return (
    <figure className={`flex flex-col ${kompakt ? "gap-3" : "gap-4"}`}>
      <fieldset className="flex flex-col gap-2">
        <legend
          className={
            kompakt ? "sr-only" : "mb-2 text-body-sm text-muted-foreground"
          }
        >
          Öne çıkarmak için ekibin adına basın; gizlemek için kutuyu kaldırın.
        </legend>
        <ul className={`flex flex-wrap ${kompakt ? "gap-1.5" : "gap-2"}`}>
          {tumCizimler.map(({ ekip, stil }) => {
            const gorunur = !gizli.has(ekip.id);
            const seciliMi = secili === ekip.id;
            return (
              <li
                key={ekip.id}
                className={`flex items-center gap-1 border ps-2.5 transition-colors duration-200 ease-out motion-reduce:transition-none ${
                  seciliMi
                    ? "border-riviera bg-riviera text-riviera-metin"
                    : "border-border bg-card text-foreground hover:border-muted-foreground"
                } ${gorunur ? "" : "opacity-60"}`}
              >
                <input
                  type="checkbox"
                  checked={gorunur}
                  onChange={() =>
                    setGizli((g) => gorunurluguDegistir(g, ekip.id))
                  }
                  aria-label={`${ekip.ad} grafikte görünsün`}
                  className="size-3.5 accent-primary"
                />
                <button
                  type="button"
                  aria-pressed={seciliMi}
                  disabled={!gorunur}
                  onClick={() => setSecili((s) => secimiDegistir(s, ekip.id))}
                  className={`flex items-center gap-2 ps-1 pe-3 text-body-sm font-medium disabled:cursor-not-allowed ${kompakt ? "py-1" : "py-1.5"}`}
                >
                  <DesenOrnegi stil={stil} soluk={!gorunur} />
                  {ekip.ad}
                </button>
              </li>
            );
          })}
        </ul>
        {gizli.size > 0 && (
          <button
            type="button"
            onClick={() => setGizli(new Set())}
            className="self-start text-body-sm text-foreground underline decoration-gri-dolgu underline-offset-2 hover:decoration-2"
          >
            Bütün ekipleri göster
          </button>
        )}
      </fieldset>

      {yKonumu && (
        <div className="relative">
          <div className="-mx-1 overflow-x-auto px-1">
            <div
              className={
                kompakt ? "relative mx-auto max-w-2xl" : "relative min-w-3xl"
              }
            >
              <svg
                viewBox={`0 0 ${genislik} ${yukseklik}`}
                className="block h-auto w-full cursor-crosshair touch-pan-y"
                role="img"
                aria-label="Ekiplerin program haftalarına göre devam oranı. Ayrıntılar aşağıdaki tabloda."
                onPointerMove={haftayiBul}
                onPointerDown={haftayiBul}
                onPointerLeave={() => setAktifHafta(null)}
              >
                {/* Süren hafta ve etkinliksiz haftalar: gölgeli sütun */}
                {surenHafta >= 0 && (
                  <g>
                    <rect
                      x={alan.sol + sutun * surenHafta}
                      y={alan.ust}
                      width={sutun}
                      height={alan.alt - alan.ust}
                      className="fill-muted"
                      opacity={0.8}
                    />
                    {/* Etiket eksenin hemen altında: alanın dibindeki
                        noktalarla ve sayılarla çakışmaz. */}
                    <text
                      x={xKonumlari[surenHafta]}
                      y={alan.alt + 18}
                      textAnchor="middle"
                      className="fill-muted-foreground text-label"
                    >
                      sürüyor
                    </text>
                  </g>
                )}
                {bos.map((i) => (
                  <g key={`bos-${i}`}>
                    <rect
                      x={alan.sol + sutun * i}
                      y={alan.ust}
                      width={sutun}
                      height={alan.alt - alan.ust}
                      className="fill-muted"
                      opacity={0.5}
                    />
                    <text
                      x={xKonumlari[i]}
                      y={yKonumu(50)}
                      textAnchor="middle"
                      className="fill-muted-foreground text-label"
                    >
                      <tspan x={xKonumlari[i]} dy="-0.2em">
                        Etkinlik
                      </tspan>
                      <tspan x={xKonumlari[i]} dy="1.2em">
                        yok
                      </tspan>
                    </text>
                  </g>
                ))}

                {/* Y ekseni */}
                {Y_CIZGILERI.map((y) => (
                  <g key={y}>
                    <line
                      x1={alan.sol}
                      x2={alan.sag}
                      y1={yKonumu(y)}
                      y2={yKonumu(y)}
                      className="stroke-border"
                      strokeWidth={1}
                    />
                    <text
                      x={alan.sol - 12}
                      y={yKonumu(y)}
                      textAnchor="end"
                      dominantBaseline="middle"
                      className="fill-foreground text-body-sm"
                    >
                      %{y}
                    </text>
                  </g>
                ))}
                <text
                  x={alan.sol - 12}
                  y={yKonumu(100) + 18}
                  textAnchor="end"
                  className="fill-muted-foreground text-label"
                >
                  tam devam
                </text>
                <text
                  x={alan.sol - 12}
                  y={yKonumu(0) + 18}
                  textAnchor="end"
                  className="fill-muted-foreground text-label"
                >
                  hiç katılım yok
                </text>

                {/* X ekseni: hafta numarası ve başlangıç günü */}
                <text
                  x={alan.sol - 12}
                  y={alan.alt + 34}
                  textAnchor="end"
                  className="fill-muted-foreground text-label"
                >
                  Hafta
                </text>
                <text
                  x={alan.sol - 12}
                  y={alan.alt + 54}
                  textAnchor="end"
                  className="fill-muted-foreground text-label"
                >
                  Başlangıç
                </text>
                {haftalar.map((n, i) =>
                  i % etiketAdimi === 0 ? (
                    <g key={n.no}>
                      <text
                        x={xKonumlari[i]}
                        y={alan.alt + 34}
                        textAnchor="middle"
                        className={`text-body-sm ${aktifHafta === i ? "fill-foreground font-medium" : "fill-foreground"}`}
                      >
                        {n.no}
                      </text>
                      <text
                        x={xKonumlari[i]}
                        y={alan.alt + 54}
                        textAnchor="middle"
                        className="fill-muted-foreground text-label"
                      >
                        {formatKisaGun(n.baslangic)}
                      </text>
                    </g>
                  ) : null,
                )}

                {/* Kılavuz çizgi */}
                {aktifHafta !== null &&
                  xKonumlari[aktifHafta] !== undefined && (
                    <line
                      x1={xKonumlari[aktifHafta]}
                      x2={xKonumlari[aktifHafta]}
                      y1={alan.ust}
                      y2={alan.alt + 8}
                      className="stroke-muted-foreground"
                      strokeWidth={1}
                    />
                  )}

                {/* Çizgiler */}
                {cizimSirasi.map(({ ekip, stil, cizim }) => {
                  const s = soluk(ekip.id);
                  return (
                    <g
                      key={ekip.id}
                      opacity={s ? 0.4 : 1}
                      className="transition-opacity duration-200 ease-out motion-reduce:transition-none"
                    >
                      {cizim.parcalar.map((p) => (
                        <polyline
                          key={p}
                          points={p}
                          fill="none"
                          className={
                            s ? "stroke-muted-foreground" : stil.renk.cizgi
                          }
                          strokeWidth={secili === ekip.id ? 3 : 2}
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          strokeDasharray={stil.desen}
                          style={stil.renk.stil}
                        />
                      ))}
                    </g>
                  );
                })}

                {/* Noktalar */}
                {cizimSirasi.map(({ ekip, stil, cizim }) => {
                  const s = soluk(ekip.id);
                  return (
                    <g key={`n-${ekip.id}`} opacity={s ? 0.4 : 1}>
                      {cizim.noktalar.map(({ nokta, x, y }, i) =>
                        y === null ? null : (
                          <circle
                            key={nokta.no}
                            cx={x}
                            cy={y}
                            r={aktifHafta === i ? 6 : 5}
                            className={`fill-card ${s ? "stroke-muted-foreground" : stil.renk.cizgi}`}
                            strokeWidth={2}
                            // Devam eden hafta kesik çizgili; anlamı kutuda ve tabloda da yazılı.
                            strokeDasharray={
                              nokta.devamEdiyor ? "2 2" : undefined
                            }
                            style={stil.renk.stil}
                          />
                        ),
                      )}
                    </g>
                  );
                })}

                {/* Üst üste binen noktalar: ekip sayısı (bir ekip seçiliyken gizli) */}
                {secili === null &&
                  cakismalar(gorunenler).map((c) => (
                    <text
                      key={`${c.hafta}-${c.y}`}
                      x={c.x + 9}
                      y={c.y - 8}
                      className="fill-foreground text-label"
                    >
                      {c.sayi}
                    </text>
                  ))}

                {/* Uç etiketleri: desen örneği ve ekip adı */}
                {etiketler.map((e) => {
                  const s = soluk(e.ekipId);
                  const x0 = alan.sag + 16;
                  return (
                    <g key={e.ekipId} opacity={s ? 0.5 : 1}>
                      <line
                        x1={x0}
                        x2={x0 + 26}
                        y1={e.etiketY}
                        y2={e.etiketY}
                        className={
                          s ? "stroke-muted-foreground" : e.stil.renk.cizgi
                        }
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeDasharray={e.stil.desen}
                        style={e.stil.renk.stil}
                      />
                      <circle
                        cx={x0 + 13}
                        cy={e.etiketY}
                        r={4}
                        className={`fill-card ${s ? "stroke-muted-foreground" : e.stil.renk.cizgi}`}
                        strokeWidth={2}
                        style={e.stil.renk.stil}
                      />
                      <text
                        x={x0 + 36}
                        y={e.etiketY}
                        dominantBaseline="middle"
                        className={`fill-foreground text-body-sm ${secili === e.ekipId ? "font-semibold" : ""}`}
                      >
                        {e.ad}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
          {/* Hafta kutusu: geniş ekranda (2xl) kartın dışında, sağında; dar
            ekranda grafiğin sağ altında. Sabit yerde açılır, imleci izlemez. */}
          {dokum && (
            <div
              aria-hidden="true"
              // Kompakt (ana sayfa): kutu grafiğin içinde, sağ altta kalır; yan
              // karta taşmaz.
              className={`pointer-events-none absolute right-0 z-10 min-w-48 border border-border bg-card p-3 text-body-sm text-foreground shadow-md motion-safe:animate-belir ${
                kompakt ? "" : "2xl:right-auto 2xl:left-full 2xl:ms-11"
              }`}
              style={{ top: `${KUTU_UST}%` }}
            >
              <p className="font-heading text-heading-sm">
                {dokum.nokta.no}. hafta
                {dokum.nokta.devamEdiyor ? " (sürüyor)" : ""}
              </p>
              <p className="mb-2 text-label text-muted-foreground">
                {aralikMetni(dokum.nokta.baslangic, dokum.nokta.bitis)}
              </p>
              {dokum.satirlar.length === 0 ? (
                <p className="text-muted-foreground">Bu hafta etkinlik yok</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {dokum.satirlar.map((s) => (
                    <li
                      key={s.ekipId}
                      className={`flex items-center gap-2 ${soluk(s.ekipId) ? "text-muted-foreground" : ""}`}
                    >
                      <span
                        className={`size-2.5 shrink-0 ${s.stil.renk.zemin}`}
                        style={s.stil.renk.stil}
                      />
                      <span className="flex-1 pe-4 whitespace-nowrap">
                        {s.ad}
                      </span>
                      <span className="font-medium tabular-nums">
                        {formatOran(s.oran)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <figcaption
        className={kompakt ? "sr-only" : "text-body-sm text-muted-foreground"}
      >
        Devam oranı, ekibin o hafta katıldığı etkinliklerin yüzdesidir; %100 tam
        devam demektir. Bir haftanın noktalarına gelince haftanın tarih aralığı
        ve bütün ekiplerin oranı görünür. Boşluk, o hafta sayılan etkinlik
        olmadığını gösterir. Kesik çizgili nokta süren haftadır. Noktanın
        yanındaki küçük sayı, o noktada aynı değerle üst üste binen ekip
        sayısıdır.
      </figcaption>

      {!kompakt && siralama.hafta && (
        <section
          aria-labelledby="ekip-siralamasi"
          className="mt-2 flex flex-col gap-3"
        >
          <h2 id="ekip-siralamasi" className={BOLUM_BASLIGI}>
            Ekip sıralaması · {siralama.hafta.no}. hafta
          </h2>
          <p className="text-body-sm text-muted-foreground">
            Son biten haftanın oranına göre sıralı. Bir satıra basınca grafikte
            o ekip öne çıkar.
          </p>
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-2xl border-separate border-spacing-0 text-left text-body-md">
              <thead>
                <tr className="bg-krem">
                  <th scope="col" className={TABLO_BASLIK}>
                    Ekip
                  </th>
                  <th scope="col" className={`${TABLO_BASLIK} text-right`}>
                    {siralama.hafta.no}. hafta
                  </th>
                  <th scope="col" className={`${TABLO_BASLIK} text-right`}>
                    Geçen haftaya göre
                  </th>
                  <th scope="col" className={`${TABLO_BASLIK} text-right`}>
                    Program boyunca
                  </th>
                  <th scope="col" className={TABLO_BASLIK}>
                    Seyir
                  </th>
                </tr>
              </thead>
              <tbody>
                {siralama.satirlar.map((s) => {
                  const stil = seriStili(s.sira);
                  const gorunur = !gizli.has(s.ekip.id);
                  const seciliMi = secili === s.ekip.id;
                  const sec = () => {
                    if (gorunur) setSecili((o) => secimiDegistir(o, s.ekip.id));
                  };
                  return (
                    <tr
                      key={s.ekip.id}
                      tabIndex={gorunur ? 0 : -1}
                      aria-pressed={seciliMi}
                      aria-disabled={!gorunur}
                      onClick={sec}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          sec();
                        }
                      }}
                      className={`${SATIR} ${gorunur ? "cursor-pointer" : "opacity-60"} ${seciliMi ? "bg-etiket-zemin" : ""} ${soluk(s.ekip.id) ? "text-muted-foreground" : ""}`}
                    >
                      <th
                        scope="row"
                        className={`${TABLO_HUCRE} font-medium ${ILK_HUCRE}`}
                      >
                        <span
                          className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}
                        >
                          <DesenOrnegi stil={stil} />
                          {s.ekip.ad}
                        </span>
                      </th>
                      <td
                        className={`${TABLO_HUCRE} text-right font-semibold tabular-nums`}
                      >
                        {formatOran(s.buHafta)}
                      </td>
                      <td className={`${TABLO_HUCRE} text-right`}>
                        {s.degisim === null ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <span
                            className={`inline-flex items-center text-body-sm whitespace-nowrap text-foreground ${DEGISIM_ZEMINI[s.degisim.yon]}`}
                          >
                            <span aria-hidden="true" className="me-1">
                              {YON_IKONLARI[s.degisim.yon]}
                            </span>
                            <span className="tabular-nums">
                              {formatDegisim(s.degisim)}
                            </span>
                          </span>
                        )}
                      </td>
                      <td className={`${TABLO_HUCRE} text-right tabular-nums`}>
                        {formatOran(s.programBoyunca)}
                      </td>
                      <td className={TABLO_HUCRE}>
                        <SeyirCizgisi seri={s.ekip} stil={stil} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <table className="sr-only">
        <caption>Ekiplerin haftalık devamı</caption>
        <thead>
          <tr>
            <th scope="col">Hafta</th>
            <th scope="col">Tarih aralığı</th>
            {gorunenler.map(({ ekip }) => (
              <th key={ekip.id} scope="col">
                {ekip.ad}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {haftalar.map((h, i) => (
            <tr key={h.no}>
              <td>
                {h.no}. hafta{h.devamEdiyor ? " (hafta devam ediyor)" : ""}
              </td>
              <td>{aralikMetni(h.baslangic, h.bitis)}</td>
              {gorunenler.map(({ ekip }) => {
                const oran = ekip.noktalar[i]?.oran ?? null;
                return (
                  <td key={ekip.id}>
                    {oran === null ? "Veri yok" : formatOran(oran)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
