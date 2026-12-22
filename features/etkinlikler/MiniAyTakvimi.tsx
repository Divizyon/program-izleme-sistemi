"use client";

import { useState } from "react";

import { Ikon } from "@/components/Ikon";

import {
  ayBasligi,
  ayIzgarasi,
  etkinlikDurumu,
  HAFTA_GUNLERI,
  HAFTA_GUNLERI_KISA,
  type EkranEtkinligi,
} from "./etkinlikler";
import {
  gunEtiketi,
  GunKarti,
  kartYeri,
  TAKVIM_TURLERI,
} from "./TakvimKareleri";

/**
 * Etkinlikler ekranının ay takvimi (yeni arayüz yönleri tuvali · Takvim D ·
 * mini ay). Sprint günü dolu karedir (geçen koyu, planlanan soluk), bugün
 * vurgu renginde; öteki türler günün altında simgeyle görünür. Takvimin
 * altında yazı yoktur: günün üzerine gelince (ya da klavyeyle odaklanınca)
 * etkinlikleri GunKarti'nda açılır. Tıklanınca gunSec çağrılır.
 */
export function MiniAyTakvimi({
  ay,
  etkinlikler,
  simdi,
  bugun,
  seciliGun,
  gunSec,
}: {
  /** Gösterilen ayın ilk günü. */
  ay: string;
  etkinlikler: readonly EkranEtkinligi[];
  simdi: Date;
  bugun: string;
  seciliGun: string | null;
  gunSec: (gun: string) => void;
}) {
  const izgara = ayIzgarasi(ay, etkinlikler);
  return (
    <table className="w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-1">
      <caption className="sr-only">{ayBasligi(ay)} etkinlik takvimi</caption>
      <thead>
        <tr>
          {HAFTA_GUNLERI.map((g, i) => (
            <th
              key={g}
              scope="col"
              abbr={g}
              className="border-b-0 p-0 pb-1 text-center text-label font-normal text-muted-foreground"
            >
              {HAFTA_GUNLERI_KISA[i]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {izgara.map((satir, s) => (
          <tr key={satir[0].gun} className="hover:bg-transparent">
            {satir.map((h, i) => (
              <td key={h.gun} className="p-0">
                <Gun
                  gun={h.gun}
                  soluk={!h.buAy || i >= 5}
                  buAy={h.buAy}
                  bugun={h.gun === bugun}
                  secili={h.gun === seciliGun}
                  etkinlikler={h.etkinlikler}
                  simdi={simdi}
                  sec={() => gunSec(h.gun)}
                  yer={kartYeri(i, s, izgara.length)}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const KARE =
  "flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-md text-body-sm font-semibold tabular-nums";

function Gun({
  gun,
  buAy,
  soluk,
  bugun,
  secili,
  etkinlikler,
  simdi,
  sec,
  yer,
}: {
  gun: string;
  buAy: boolean;
  /** Hafta sonu ya da komşu ayın günü: numara soluk yazılır. */
  soluk: boolean;
  bugun: boolean;
  secili: boolean;
  etkinlikler: readonly EkranEtkinligi[];
  simdi: Date;
  sec: () => void;
  /** Açılan kartın yerleşim sınıfları. */
  yer: string;
}) {
  const [acik, setAcik] = useState(false);
  const no = Number(gun.slice(8));
  const sprint = etkinlikler.find((e) => e.turGrubu === "sprint");
  const digerleri = [...new Set(etkinlikler.map((e) => e.turGrubu))].filter(
    (k) => k !== "sprint",
  );
  const renk = bugun
    ? "bg-kehribar text-kehribar-yazi"
    : `${
        !sprint
          ? ""
          : etkinlikDurumu(sprint, simdi) === "gerceklesti"
            ? "bg-chart-1/30"
            : "bg-chart-1/10"
      } ${soluk ? "text-muted-foreground" : "text-foreground"} ${buAy ? "" : "opacity-50"}`;

  if (etkinlikler.length === 0) {
    return (
      <div className={`${KARE} ${renk}`}>
        <span>{no}</span>
        {bugun && <span className="sr-only"> (bugün)</span>}
        <span aria-hidden="true" className="h-3.5" />
      </div>
    );
  }

  return (
    <div
      className="relative"
      onMouseEnter={() => setAcik(true)}
      onMouseLeave={() => setAcik(false)}
      onFocus={() => setAcik(true)}
      onBlur={() => setAcik(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setAcik(false);
      }}
    >
      <button
        type="button"
        onClick={sec}
        aria-pressed={secili}
        aria-current={bugun ? "date" : undefined}
        aria-label={gunEtiketi(gun, etkinlikler, simdi)}
        className={`${KARE} ${renk} ${
          secili ? "ring-2 ring-foreground ring-inset" : ""
        } transition-[filter] duration-200 hover:brightness-125 motion-reduce:transition-none`}
      >
        <span>{no}</span>
        <span className="flex h-3.5 gap-1">
          {digerleri.map((k) => (
            <Ikon
              key={k}
              ad={TAKVIM_TURLERI[k].ikon}
              className={`size-3.5 ${bugun ? "stroke-kehribar-yazi" : TAKVIM_TURLERI[k].cizgi}`}
            />
          ))}
        </span>
      </button>
      {acik && (
        <div
          // Bilgi düğmenin aria-label'ında da var. data-acik: takvimin kartı
          // öne çıkar, sonraki kart açılanın üstünü örtmez (globals.css).
          aria-hidden="true"
          data-acik="true"
          className={`pointer-events-none absolute z-30 ${yer}`}
        >
          <GunKarti etkinlikler={etkinlikler} simdi={simdi} />
        </div>
      )}
    </div>
  );
}
