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

const satirOrtasi = (k: number) => k * SATIR + SATIR / 2;
/** Gövdeden k. satıra kıvrılan dal. */
const dal = (k: number) =>
  `M ${GOVDE} ${satirOrtasi(k) - KIVRIM} A ${KIVRIM} ${KIVRIM} 0 0 0 ${GOVDE + KIVRIM} ${satirOrtasi(k)} H ${DAL_SONU}`;
/** Gövdenin tepesinden k. satıra uzanan vurgu yolu. */
const uzanim = (k: number) =>
  `M ${GOVDE} 0 V ${satirOrtasi(k) - KIVRIM} A ${KIVRIM} ${KIVRIM} 0 0 0 ${GOVDE + KIVRIM} ${satirOrtasi(k)} H ${DAL_SONU}`;
const uzanimBoyu = (k: number) =>
  satirOrtasi(k) -
  KIVRIM +
  (Math.PI * KIVRIM) / 2 +
  (DAL_SONU - GOVDE - KIVRIM);

// Kapalı başlıkların hover'ı: metalik turuncu katman (globals.css
// `metalik-turuncu`) ::before'da durur ve opaklıkla yumuşak belirir; yazı
// birincil buton yazısı rengine döner.
const METALIK_HOVER =
  "relative isolate before:absolute before:inset-0 before:-z-10 before:opacity-0 before:metalik-turuncu before:transition-opacity before:duration-200 before:ease-out hover:text-primary-foreground hover:before:opacity-100 active:before:brightness-95 motion-reduce:before:transition-none";

// Bulunulan sayfanın başlığı: hover'daki metalik turuncu kalıcı olur.
const METALIK_ACIK =
  "relative isolate text-primary-foreground before:absolute before:inset-0 before:-z-10 before:metalik-turuncu";

// Ekranı henüz olmayan ("yakında") satır: soluk, tıklanmaz.
const YAKINDA = "cursor-not-allowed text-muted-foreground opacity-60";

/**
 * Panel menüsünün görünümü (T-0.7, 195). Aktif öğe dışarıdan verilir; açık
 * gruplar ve fare altındaki öğe yalnızca görünüm durumudur.
 *
 * - Geniş menü: alt başlığı olan grup (acilir) okla açılır/kapanır; gruplar
 *   birbirinden bağımsızdır. Bulunulan sayfanın grubu kendiliğinden açıktır.
 *   Alt başlığı olmayan grup doğrudan bağlantıdır, oku yoktur.
 * - Bulunulan sayfanın başlığı metalik sarıyla vurgulanır; alt başlıktaysa
 *   hem başlık hem alt başlık vurgulu.
 * - Alt öğeler gövde çizgisinden kıvrılan dallara bağlıdır; marka renkli
 *   yol gövdenin tepesinden fare (ya da klavye odağı) altındaki öğeye
 *   uzanır, fare yokken aktif öğede durur.
 * - Dar menü: yalnızca grup ikonları. Açılır gruba basınca menü genişler ve
 *   o grup açılır; ötekiler doğrudan bağlantı.
 * - "Yakında" öğeler (ekranı henüz yok) soluk ve tıklanmaz.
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
  // Kullanıcının açıp kapadığı gruplar; seçim yoksa aktif sayfanın grubu açık.
  const [secim, setSecim] = useState<Readonly<Record<string, boolean>>>({});

  if (gruplar.length === 0) return null;

  const aktifGrup =
    gruplar.find((g) => g.ogeler.some((o) => o.ekran === aktif))?.baslik ??
    null;
  const acikMi = (baslik: string) => secim[baslik] ?? baslik === aktifGrup;
  const ac = (baslik: string, acik: boolean) =>
    setSecim((s) => ({ ...s, [baslik]: acik }));

  if (dar) {
    return (
      <nav aria-label="Panel menüsü">
        <ul className="flex flex-col items-center gap-1.5">
          {gruplar.map((grup, sira) => {
            const aktifiIcerir = grup.baslik === aktifGrup;
            const ilk = grup.ogeler[0];
            const sinif = `group/dar flex size-10 items-center justify-center transition-colors duration-200 ease-out motion-reduce:transition-none ${
              aktifiIcerir ? METALIK_ACIK : `text-foreground ${METALIK_HOVER}`
            }`;
            const ikon = (
              <MenuIkonu
                baslik={grup.baslik}
                sira={sira}
                zeminli={aktifiIcerir}
                vurguSinifi="group-hover/dar:stroke-current"
              />
            );
            return (
              <li key={grup.baslik}>
                {grup.acilir ? (
                  <button
                    type="button"
                    aria-label={grupEtiketi(grup)}
                    title={grupEtiketi(grup)}
                    onClick={() => {
                      ac(grup.baslik, true);
                      genislet();
                    }}
                    className={sinif}
                  >
                    {ikon}
                  </button>
                ) : ilk?.adres ? (
                  <Link
                    href={ilk.adres}
                    aria-label={grupEtiketi(grup)}
                    title={grupEtiketi(grup)}
                    aria-current={aktifiIcerir ? "page" : undefined}
                    className={sinif}
                  >
                    {ikon}
                  </Link>
                ) : (
                  <span
                    role="link"
                    aria-disabled="true"
                    aria-label={`${grup.baslik} · yakında`}
                    title={`${grup.baslik} · yakında`}
                    className={`flex size-10 items-center justify-center ${YAKINDA}`}
                  >
                    <MenuIkonu baslik={grup.baslik} sira={sira} />
                  </span>
                )}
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
        {gruplar.map((grup, sira) =>
          grup.acilir ? (
            <GrupBolumu
              key={grup.baslik}
              grup={grup}
              sira={sira}
              aktif={aktif}
              aktifiIcerir={grup.baslik === aktifGrup}
              acik={acikMi(grup.baslik)}
              degistir={() => ac(grup.baslik, !acikMi(grup.baslik))}
            />
          ) : (
            <TekSatir
              key={grup.baslik}
              grup={grup}
              sira={sira}
              aktifiIcerir={grup.baslik === aktifGrup}
            />
          ),
        )}
      </ul>
    </nav>
  );
}

/** Alt başlığı olmayan grup: başlığın kendisi bağlantı (oksuz). */
function TekSatir({
  grup,
  sira,
  aktifiIcerir,
}: {
  grup: MenuGrubu;
  sira: number;
  aktifiIcerir: boolean;
}) {
  const { mobilKapat } = useKenarMenu();
  const oge = grup.ogeler[0];
  const ortak =
    "flex h-10 w-full items-center gap-3 px-3 text-left font-heading text-heading-sm";

  if (!oge?.adres) {
    return (
      <li>
        <span
          role="link"
          aria-disabled="true"
          className={`${ortak} ${YAKINDA}`}
        >
          <MenuIkonu baslik={grup.baslik} sira={sira} />
          <span className="min-w-0 flex-1 truncate">{grup.baslik}</span>
          <Rozet metin="yakında" />
        </span>
      </li>
    );
  }

  return (
    <li>
      <Link
        href={oge.adres}
        aria-current={aktifiIcerir ? "page" : undefined}
        onClick={mobilKapat}
        className={`group/baslik ${ortak} transition-colors duration-200 ease-out motion-reduce:transition-none ${
          aktifiIcerir ? METALIK_ACIK : `text-foreground ${METALIK_HOVER}`
        }`}
      >
        <span
          className={`transition-[color,translate] duration-200 ease-out motion-reduce:transition-none ${
            aktifiIcerir
              ? "text-primary-foreground"
              : "text-foreground group-hover/baslik:translate-x-0.5 group-hover/baslik:text-primary-foreground"
          }`}
        >
          <MenuIkonu
            baslik={grup.baslik}
            sira={sira}
            zeminli={aktifiIcerir}
            vurguSinifi="group-hover/baslik:stroke-current"
          />
        </span>
        <span className="min-w-0 flex-1 truncate">{grup.baslik}</span>
        {oge.rozet !== undefined && <Rozet metin={oge.rozet} />}
      </Link>
    </li>
  );
}

/** Alt başlığı olan grup: başlık satırı (ok) alt başlıkları açar/kapar. */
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
  const [fare, setFare] = useState<string | null>(null);

  // Odak: fare ya da klavye altındaki öğe; yoksa bu gruptaki aktif öğe.
  const aktifAd = aktifiIcerir
    ? (grup.ogeler.find((o) => o.ekran === aktif)?.ad ?? null)
    : null;
  const odak = fare ?? aktifAd;
  const odakSirasi = grup.ogeler.findIndex((o) => o.ad === odak);
  // Kapalı başlıkta gösterilen sayaç: yalnız sayı olan rozet.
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
          aktifiIcerir ? METALIK_ACIK : `text-foreground ${METALIK_HOVER}`
        }`}
      >
        {/* Fare üstündeyken ikon hafifçe sağa kayar. */}
        <span
          className={`transition-[color,translate] duration-200 ease-out motion-reduce:transition-none ${
            aktifiIcerir
              ? "text-primary-foreground"
              : "text-foreground group-hover/baslik:translate-x-0.5 group-hover/baslik:text-primary-foreground"
          }`}
        >
          <MenuIkonu
            baslik={grup.baslik}
            sira={sira}
            zeminli={aktifiIcerir}
            vurguSinifi="group-hover/baslik:stroke-current"
          />
        </span>
        <span className="min-w-0 flex-1 truncate">{grup.baslik}</span>
        {!acik && sayacRozeti !== undefined ? (
          <Rozet metin={sayacRozeti} />
        ) : null}
        {/* Ok: kapalıyken sağa, açıkken aşağı bakar. */}
        <Ikon
          className={`size-4 transition-[color,rotate] duration-200 ease-out motion-reduce:transition-none ${
            acik ? "rotate-90" : ""
          } ${
            aktifiIcerir
              ? "text-primary-foreground"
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
                <path key={oge.ad} className="stroke-border" d={dal(k)} />
              ))}
              {grup.ogeler.map((oge, k) => (
                <path
                  key={oge.ad}
                  className="stroke-primary transition-[stroke-dashoffset] duration-400 ease-out motion-reduce:transition-none"
                  strokeWidth={2}
                  d={uzanim(k)}
                  style={{
                    strokeDasharray: uzanimBoyu(k),
                    strokeDashoffset: k === odakSirasi ? 0 : uzanimBoyu(k),
                  }}
                />
              ))}
            </svg>
            {grup.ogeler.map((oge, k) => {
              const secili = oge.ekran !== undefined && oge.ekran === aktif;
              const odakta = oge.ad === odak;
              return (
                <li
                  key={oge.ad}
                  className="liste-ogesi"
                  style={{ "--sira": k + 1 } as CSSProperties}
                >
                  {oge.adres ? (
                    <Link
                      href={oge.adres}
                      aria-current={secili ? "page" : undefined}
                      onMouseEnter={() => setFare(oge.ad)}
                      onFocus={() => setFare(oge.ad)}
                      onBlur={() => setFare(null)}
                      onClick={mobilKapat}
                      className={`flex h-9 items-center justify-between gap-2 px-3 text-body-md transition-colors duration-150 motion-reduce:transition-none ${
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
                  ) : (
                    <span
                      role="link"
                      aria-disabled="true"
                      className={`flex h-9 items-center justify-between gap-2 px-3 text-body-md ${YAKINDA}`}
                    >
                      <span className="truncate">{oge.ad}</span>
                      <Rozet metin="yakında" />
                    </span>
                  )}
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
