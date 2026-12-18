"use client";

import Link from "next/link";
import { useId, useState, type CSSProperties } from "react";

import type { MenuGrubu } from "@/lib/panel-menusu";
import type { Ekran } from "@/lib/yetki";

import { useKenarMenu } from "./KenarMenuKabugu";
import { Ikon, MenuIkonu } from "./MenuIkonu";

// Alt öğelerin dallanan çizgileri (deneme/ui-ux, React Bits "Branched Menu"
// fikri; bağımlılıksız, SVG). Ölçüler piksel: satır h-9 (36 px), öğeler
// GIRINTI'den başlar (ps-10 = 40 px), gövde çizgisi GOVDE'de (grup ikonunun
// ortasının altında). Satır yüksekliği ya da girinti değişirse bunlar da
// değişir.
const SATIR = 36;
const GIRINTI = 40;
const GOVDE = 14;
const KIVRIM = 10;
const DAL_SONU = GIRINTI - 8;
// Alt sekme öğesi (ör. Talepler): dalı gövdeden değil, üstündeki öğenin
// altından iner ve sağa kıvrılır. Öğe ALT_GIRINTI kadar içeriden başlar.
const ALT_GIRINTI = 20;
const ALT_X = GIRINTI + 6;
const ALT_KIVRIM = 6;
const ALT_SON = GIRINTI + ALT_GIRINTI - 2;

const satirOrtasi = (k: number) => k * SATIR + SATIR / 2;
/** Gövdeden k. satıra kıvrılan dal. */
const dal = (k: number) =>
  `M ${GOVDE} ${satirOrtasi(k) - KIVRIM} A ${KIVRIM} ${KIVRIM} 0 0 0 ${GOVDE + KIVRIM} ${satirOrtasi(k)} H ${DAL_SONU}`;
/** Üst öğenin altından k. satırdaki alt sekmeye inen kısa dal. */
const altDal = (k: number) =>
  `M ${ALT_X} ${k * SATIR} V ${satirOrtasi(k) - ALT_KIVRIM} A ${ALT_KIVRIM} ${ALT_KIVRIM} 0 0 0 ${ALT_X + ALT_KIVRIM} ${satirOrtasi(k)} H ${ALT_SON}`;
const altDalBoyu =
  SATIR / 2 -
  ALT_KIVRIM +
  (Math.PI * ALT_KIVRIM) / 2 +
  (ALT_SON - ALT_X - ALT_KIVRIM);
/** Gövdenin tepesinden k. satıra uzanan vurgu yolu. */
const uzanim = (k: number) =>
  `M ${GOVDE} 0 V ${satirOrtasi(k) - KIVRIM} A ${KIVRIM} ${KIVRIM} 0 0 0 ${GOVDE + KIVRIM} ${satirOrtasi(k)} H ${DAL_SONU}`;
const uzanimBoyu = (k: number) =>
  satirOrtasi(k) -
  KIVRIM +
  (Math.PI * KIVRIM) / 2 +
  (DAL_SONU - GOVDE - KIVRIM);
/** Vurgu yolu: alt sekmede önce üst öğeye, oradan alt dala. */
const vurguYolu = (k: number, alt?: boolean) =>
  alt ? `${uzanim(k - 1)} ${altDal(k)}` : uzanim(k);
const vurguBoyu = (k: number, alt?: boolean) =>
  alt ? uzanimBoyu(k - 1) + altDalBoyu : uzanimBoyu(k);

// Kapalı başlıkların hover'ı: metalik turuncu katman (globals.css
// `metalik-turuncu`) ::before'da durur ve opaklıkla yumuşak belirir; yazı
// birincil buton yazısı rengine döner.
const METALIK_HOVER =
  "relative isolate before:absolute before:inset-0 before:-z-10 before:opacity-0 before:metalik-turuncu before:transition-opacity before:duration-200 before:ease-out hover:text-primary-foreground hover:before:opacity-100 active:before:brightness-95 motion-reduce:before:transition-none";

// Açık / aktif başlık: hover'daki metalik turuncu kalıcı olur.
const METALIK_ACIK =
  "relative isolate text-primary-foreground before:absolute before:inset-0 before:-z-10 before:metalik-turuncu";

/**
 * Panel menüsünün görünümü (T-0.7). Aktif öğe dışarıdan verilir; açık grup
 * ve fare altındaki öğe yalnızca görünüm durumudur.
 *
 * - Geniş menü: grup başlıkları yuvarlak köşeli düğmelerdir. Aynı anda tek
 *   grup açıktır; açık grubun başlığı koyu (ters renk) olur. Aktif sayfanın
 *   grubu kendiliğinden açıktır; kapalıysa başlıkta marka noktası durur.
 * - Alt öğeler gövde çizgisinden kıvrılan dallara bağlıdır; marka renkli
 *   yol gövdenin tepesinden fare (ya da klavye odağı) altındaki öğeye
 *   uzanır, fare yokken aktif öğede durur.
 * - Dar menü: yalnızca grup ikonları. İkona basınca menü genişler ve o grup
 *   açılır.
 *
 * Kapalı grupların bağlantıları sayfada kalır ama `inert` olduğu için
 * odaklanamaz ve tıklanamaz.
 */
export function PanelMenusu({
  gruplar,
  aktif,
}: {
  gruplar: readonly MenuGrubu[];
  aktif: Ekran | null;
}) {
  const { dar, genislet } = useKenarMenu();
  // undefined: kullanıcı henüz seçmedi, aktif sayfanın grubu açık.
  const [secilenGrup, setSecilenGrup] = useState<string | null | undefined>(
    undefined,
  );

  if (gruplar.length === 0) return null;

  const aktifGrup =
    gruplar.find((g) => g.ogeler.some((o) => o.ekran === aktif))?.baslik ??
    null;
  const acikGrup = secilenGrup === undefined ? aktifGrup : secilenGrup;

  if (dar) {
    return (
      <nav aria-label="Panel menüsü">
        <ul className="flex flex-col items-center gap-1.5">
          {gruplar.map((grup, sira) => {
            const aktifiIcerir = grup.baslik === aktifGrup;
            return (
              <li key={grup.baslik}>
                <button
                  type="button"
                  aria-label={grupEtiketi(grup)}
                  title={grupEtiketi(grup)}
                  onClick={() => {
                    setSecilenGrup(grup.baslik);
                    genislet();
                  }}
                  className={`group/dar flex size-10 items-center justify-center transition-colors duration-200 ease-out motion-reduce:transition-none ${
                    aktifiIcerir
                      ? METALIK_ACIK
                      : `text-foreground ${METALIK_HOVER}`
                  }`}
                >
                  <MenuIkonu
                    baslik={grup.baslik}
                    sira={sira}
                    zeminli={aktifiIcerir}
                    vurguSinifi="group-hover/dar:stroke-current"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Panel menüsü">
      <ul className="flex flex-col gap-1">
        {gruplar.map((grup, sira) => {
          const acik = acikGrup === grup.baslik;
          return (
            <GrupBolumu
              key={grup.baslik}
              grup={grup}
              sira={sira}
              aktif={aktif}
              aktifiIcerir={grup.baslik === aktifGrup}
              acik={acik}
              degistir={() => setSecilenGrup(acik ? null : grup.baslik)}
            />
          );
        })}
      </ul>
    </nav>
  );
}

function GrupBolumu({
  grup,
  sira,
  aktif,
  aktifiIcerir,
  acik,
  degistir,
}: {
  grup: MenuGrubu;
  sira: number;
  aktif: Ekran | null;
  aktifiIcerir: boolean;
  acik: boolean;
  degistir: () => void;
}) {
  const listeKimligi = useId();
  const { mobilKapat } = useKenarMenu();
  const [fare, setFare] = useState<Ekran | null>(null);

  // Odak: fare ya da klavye altındaki öğe; yoksa bu gruptaki aktif öğe.
  const odak = fare ?? (aktifiIcerir ? aktif : null);
  const odakSirasi = grup.ogeler.findIndex((o) => o.ekran === odak);
  // Kapalı başlıkta gösterilen sayaç (ör. açık uyarı sayısı): yalnız sayı
  // olan rozet; "Açık uyarı yok" gibi metin grup açılınca öğede görünür.
  const sayacRozeti = grup.ogeler
    .map((o) => o.rozet)
    .find((r) => r !== undefined && /^\d+$/.test(r));

  return (
    <li className="flex flex-col">
      <button
        type="button"
        aria-expanded={acik}
        aria-controls={listeKimligi}
        onClick={degistir}
        className={`group/baslik flex h-10 w-full items-center gap-3 px-3 text-left font-heading text-heading-sm transition-colors duration-200 ease-out motion-reduce:transition-none ${
          acik ? METALIK_ACIK : `text-foreground ${METALIK_HOVER}`
        }`}
      >
        {/* Fare üstündeyken ikon hafifçe sağa kayar. */}
        <span
          className={`transition-[color,translate] duration-200 ease-out motion-reduce:transition-none ${
            acik
              ? "text-primary-foreground"
              : "text-foreground group-hover/baslik:translate-x-0.5 group-hover/baslik:text-primary-foreground"
          }`}
        >
          <MenuIkonu
            baslik={grup.baslik}
            sira={sira}
            zeminli={acik}
            vurguSinifi="group-hover/baslik:stroke-current"
          />
        </span>
        <span className="min-w-0 flex-1 truncate">{grup.baslik}</span>
        {!acik && sayacRozeti !== undefined ? (
          <Rozet metin={sayacRozeti} />
        ) : null}
        {aktifiIcerir && !acik ? (
          <span
            aria-hidden="true"
            className="size-1.5 shrink-0 bg-primary transition-colors duration-200 group-hover/baslik:bg-primary-foreground"
          />
        ) : null}
        <Ikon
          className={`size-4 transition-[color,rotate] duration-200 ease-out motion-reduce:transition-none ${
            acik
              ? "rotate-90 text-primary-foreground"
              : "text-muted-foreground group-hover/baslik:text-primary-foreground"
          }`}
        >
          <path d="m9 6 6 6-6 6" />
        </Ikon>
      </button>

      {/* grid-rows 0fr → 1fr: yüksekliği ölçmeden yumuşak açılır/kapanır. */}
      <div
        id={listeKimligi}
        inert={!acik}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
          acik ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <ul
            className="relative ms-2 mt-1 mb-2 flex flex-col ps-10"
            data-acik={acik}
            onMouseLeave={() => setFare(null)}
          >
            {/* Dallanan çizgiler: gövde + her öğeye kıvrılan dal (taban);
                odaktaki öğeye gövdenin tepesinden uzanan marka renkli yol. */}
            <svg
              aria-hidden="true"
              width={GIRINTI}
              height={grup.ogeler.length * SATIR}
              className={`pointer-events-none absolute start-0 top-0 overflow-visible transition-opacity duration-300 ease-out motion-reduce:transition-none ${
                acik ? "opacity-100 delay-100" : "opacity-0"
              }`}
              fill="none"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                className="stroke-border"
                d={`M ${GOVDE} 0 V ${satirOrtasi(grup.ogeler.length - 1) - KIVRIM}`}
              />
              {grup.ogeler.map((oge, k) => (
                <path
                  key={oge.ekran}
                  className="stroke-border"
                  d={oge.alt ? altDal(k) : dal(k)}
                />
              ))}
              {grup.ogeler.map((oge, k) => (
                <path
                  key={oge.ekran}
                  className="stroke-primary transition-[stroke-dashoffset] duration-400 ease-out motion-reduce:transition-none"
                  strokeWidth={2}
                  d={vurguYolu(k, oge.alt)}
                  style={{
                    strokeDasharray: vurguBoyu(k, oge.alt),
                    strokeDashoffset:
                      k === odakSirasi ? 0 : vurguBoyu(k, oge.alt),
                  }}
                />
              ))}
            </svg>
            {grup.ogeler.map((oge, k) => {
              const secili = oge.ekran === aktif;
              const odakta = oge.ekran === odak;
              return (
                <li
                  key={oge.ekran}
                  className="liste-ogesi"
                  style={{ "--sira": k + 1 } as CSSProperties}
                >
                  <Link
                    href={oge.adres}
                    aria-current={secili ? "page" : undefined}
                    onMouseEnter={() => setFare(oge.ekran)}
                    onFocus={() => setFare(oge.ekran)}
                    onBlur={() => setFare(null)}
                    onClick={mobilKapat}
                    className={`flex h-9 items-center justify-between gap-2 px-3 transition-colors ${
                      oge.alt ? "ms-5 text-body-sm" : "text-body-md"
                    } duration-150 motion-reduce:transition-none ${
                      secili
                        ? "bg-nav-active font-semibold text-foreground"
                        : odakta
                          ? "bg-muted text-foreground"
                          : "text-muted-foreground"
                    }`}
                  >
                    <span className="truncate">{oge.ad}</span>
                    {oge.rozet !== undefined && <Rozet metin={oge.rozet} />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </li>
  );
}

/** Dar menüde ikonun etiketi; sayaç varsa yanında (ör. "Uyarılar · 3"). */
function grupEtiketi(grup: MenuGrubu): string {
  const sayac = grup.ogeler
    .map((o) => o.rozet)
    .find((r) => r !== undefined && /^\d+$/.test(r));
  return sayac === undefined ? grup.baslik : `${grup.baslik} · ${sayac}`;
}

/** Menü öğesinin yanındaki sayaç / kısa bilgi (hap köşe, §7). */
function Rozet({ metin }: { metin: string }) {
  const sayi = /^\d+$/.test(metin);
  return (
    <span
      className={`shrink-0 rounded-md px-2 py-0.5 text-label font-medium whitespace-nowrap tabular-nums ${
        sayi ? "bg-primary/16 text-foreground" : "text-muted-foreground"
      }`}
    >
      {metin}
    </span>
  );
}
