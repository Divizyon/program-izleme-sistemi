"use client";

import Link from "next/link";
import { useId, useState, type CSSProperties } from "react";

import type { MenuGrubu } from "@/lib/panel-menusu";

import { useKenarMenu } from "./KenarMenuKabugu";
import { Ikon, MenuIkonu } from "./MenuIkonu";

// Tuvaldeki "Üst bar ile sayfa" menüsü (195): 48 px satır, 14 px köşe;
// üzerine gelince kabuk-uzerine, bulunulan sayfanın başlığı açık kehribar
// (menu-secili). Alt satır en az 36 px (uzun ad kesilmez, alt satıra geçer), 10 px köşe; seçili alt satır daha koyu
// kehribar zeminde kahverengi yazı (menu-alt-secili / menu-secili-yazi).
const SATIR =
  "flex h-11 w-full items-center gap-2.5 rounded-menu px-2.5 text-left font-heading text-heading-sm text-foreground transition-colors duration-200 ease-out motion-reduce:transition-none";
const SATIR_SECILI = "bg-menu-secili";
const SATIR_UZERINE = "hover:bg-kabuk-uzerine";
const ALT_SATIR =
  "flex min-h-9 w-full items-center justify-between gap-2 rounded-menu-alt py-1 ps-14 pe-3 text-body-md font-medium transition-colors duration-150 motion-reduce:transition-none";

// Ekranı henüz olmayan ("yakında") satır: öteki satırlar gibi görünür ama
// tıklanmaz; rozeti ve soluk görünümü yok (195, kullanıcı isteği). Ekran
// okuyucuya aria-disabled ile bildirilir.
const YAKINDA = "cursor-default";

/**
 * Panel menüsünün görünümü (T-0.7, 195). Aktif öğe dışarıdan verilir; açık
 * gruplar yalnızca görünüm durumudur.
 *
 * - Geniş menü: alt başlığı olan grup (acilir) okla açılır/kapanır; gruplar
 *   birbirinden bağımsızdır. Bulunulan sayfanın grubu kendiliğinden açıktır.
 *   Alt başlığı olmayan grup doğrudan bağlantıdır, oku yoktur.
 * - Bulunulan sayfanın başlığı vurgulanır; alt başlıktaysa hem başlık hem
 *   alt başlık vurgulu.
 * - Dar menü: yalnızca grup ikonları; ikon grubun ilk sayfasına gider ve
 *   menüyü açar (23 Aralık). Üstteki üç çizgili düğme de açar.
 * - "Yakında" öğeler (ekranı henüz yok) normal görünür ama tıklanmaz.
 *
 * `data-tur`: tanıtım turunun (207) gösterdiği öğeler.
 *
 * Kapalı grupların bağlantıları sayfada kalır ama `inert` olduğu için
 * odaklanamaz ve tıklanamaz.
 */
export function PanelMenusu({
  gruplar,
  aktif,
}: {
  gruplar: readonly MenuGrubu[];
  aktif: string | null;
}) {
  const { dar, ikonSecildi } = useKenarMenu();
  // Kullanıcının açıp kapadığı gruplar; seçim yoksa aktif sayfanın grubu açık.
  const [secim, setSecim] = useState<Readonly<Record<string, boolean>>>({});

  if (gruplar.length === 0) return null;

  const aktifGrup =
    gruplar.find((g) => g.ogeler.some((o) => o.adres === aktif))?.baslik ??
    null;
  const acikMi = (baslik: string) => secim[baslik] ?? baslik === aktifGrup;
  const ac = (baslik: string, acik: boolean) =>
    setSecim((s) => ({ ...s, [baslik]: acik }));

  if (dar) {
    return (
      <nav aria-label="Panel menüsü" data-tur="menu">
        <ul className="flex flex-col items-center gap-0.5">
          {gruplar.map((grup, sira) => {
            const aktifiIcerir = grup.baslik === aktifGrup;
            const ilk = grup.ogeler[0];
            const sinif = `flex size-11 items-center justify-center rounded-menu text-foreground transition-colors duration-200 ease-out motion-reduce:transition-none ${
              aktifiIcerir ? SATIR_SECILI : SATIR_UZERINE
            }`;
            const ikon = <MenuIkonu baslik={grup.baslik} sira={sira} />;
            return (
              <li key={grup.baslik} data-tur={grup.baslik}>
                {ilk?.adres ? (
                  <Link
                    href={ilk.adres}
                    onClick={ikonSecildi}
                    aria-label={grupEtiketi(grup)}
                    title={grupEtiketi(grup)}
                    aria-current={
                      ilk.adres === aktif
                        ? "page"
                        : aktifiIcerir
                          ? "true"
                          : undefined
                    }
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
                    className={`flex size-11 items-center justify-center ${YAKINDA}`}
                  >
                    {ikon}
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
    <nav aria-label="Panel menüsü" data-tur="menu">
      <ul className="flex flex-col gap-0.5">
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
  const { sayfaSecildi } = useKenarMenu();
  const oge = grup.ogeler[0];

  if (!oge?.adres) {
    return (
      <li data-tur={grup.baslik}>
        <span
          role="link"
          aria-disabled="true"
          className={`${SATIR} ${YAKINDA}`}
        >
          <MenuIkonu baslik={grup.baslik} sira={sira} />
          <span className="min-w-0 flex-1 truncate">{grup.baslik}</span>
        </span>
      </li>
    );
  }

  return (
    <li data-tur={grup.baslik}>
      <Link
        href={oge.adres}
        aria-current={aktifiIcerir ? "page" : undefined}
        onClick={sayfaSecildi}
        className={`${SATIR} ${aktifiIcerir ? SATIR_SECILI : SATIR_UZERINE}`}
      >
        <MenuIkonu baslik={grup.baslik} sira={sira} />
        <span className="min-w-0 flex-1 leading-tight">{grup.baslik}</span>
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
  aktif: string | null;
  aktifiIcerir: boolean;
  acik: boolean;
  degistir: () => void;
}) {
  const listeKimligi = useId();
  const { sayfaSecildi } = useKenarMenu();
  // Kapalı başlıkta gösterilen sayaç: yalnız sayı olan rozet.
  const sayacRozeti = grup.ogeler
    .map((o) => o.rozet)
    .find((r) => r !== undefined && /^\d+$/.test(r));

  return (
    <li data-tur={grup.baslik} className="flex flex-col gap-0.5">
      <button
        type="button"
        aria-expanded={acik}
        aria-controls={listeKimligi}
        onClick={degistir}
        className={`${SATIR} ${aktifiIcerir ? SATIR_SECILI : SATIR_UZERINE}`}
      >
        <MenuIkonu baslik={grup.baslik} sira={sira} />
        {/* Uzun ad dar genişlikte kesilmez, ikinci satıra geçer. */}
        <span className="min-w-0 flex-1 leading-tight">{grup.baslik}</span>
        {!acik && sayacRozeti !== undefined ? (
          <Rozet metin={sayacRozeti} />
        ) : null}
        {/* Ok: kapalıyken sağa, açıkken aşağı bakar. */}
        <Ikon
          className={`size-4.5 text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none ${
            acik ? "rotate-90" : ""
          }`}
        >
          <path d="M9 6l6 6-6 6" />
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
          <ul className="flex flex-col gap-0.5 pt-0.5 pb-1" data-acik={acik}>
            {grup.ogeler.map((oge, k) => {
              const secili = oge.adres !== undefined && oge.adres === aktif;
              return (
                <li
                  key={oge.ad}
                  className="liste-ogesi"
                  style={{ "--sira": k + 1 } as CSSProperties}
                >
                  {oge.adres ? (
                    <Link
                      href={oge.adres}
                      prefetch={
                        oge.adres.startsWith("/degerlendirme/")
                          ? false
                          : undefined
                      }
                      aria-current={secili ? "page" : undefined}
                      onClick={sayfaSecildi}
                      className={`${ALT_SATIR} ${
                        secili
                          ? "bg-menu-alt-secili font-semibold text-menu-secili-yazi"
                          : "text-muted-foreground hover:bg-kabuk-uzerine"
                      }`}
                    >
                      <span className="min-w-0">{oge.ad}</span>
                      {oge.rozet !== undefined && <Rozet metin={oge.rozet} />}
                    </Link>
                  ) : (
                    <span
                      role="link"
                      aria-disabled="true"
                      className={`${ALT_SATIR} ${YAKINDA} text-muted-foreground`}
                    >
                      <span className="min-w-0">{oge.ad}</span>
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
