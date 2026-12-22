"use client";

import { useState } from "react";

import { Ikon, type IkonAdi } from "@/components/Ikon";
import { type EtkinlikTuruGrupKodu } from "@/lib/etkinlik-turu";
import { formatGun } from "@/lib/tarih";

import { DurumRozeti } from "./DurumRozeti";
import {
  ayBasligi,
  ayIzgarasi,
  durumAdi,
  etkinlikDurumu,
  HAFTA_GUNLERI,
  HAFTA_GUNLERI_KISA,
  type EkranEtkinligi,
} from "./etkinlikler";

/**
 * Takvim türlerinin kare takvimdeki görünümü: ikon, kısa ad ve gün karesinin
 * renkleri. Renkler lib/etkinlik-turu.ts'teki grafik token'larıyla aynı;
 * Tailwind sınıf adları taranabilsin diye düz yazılır.
 */
export const TAKVIM_TURLERI: Record<
  EtkinlikTuruGrupKodu,
  { ikon: IkonAdi; ad: string; cizgi: string; dolu: string; bos: string }
> = {
  sprint: {
    ikon: "yenile",
    ad: "Sprint",
    cizgi: "stroke-chart-1",
    dolu: "border-chart-1/40 bg-chart-1/30",
    bos: "border-chart-1/70 bg-chart-1/5",
  },
  toplanti: {
    ikon: "ekip",
    ad: "Toplantı",
    cizgi: "stroke-tur-toplanti",
    dolu: "border-tur-toplanti/40 bg-tur-toplanti/30",
    bos: "border-tur-toplanti/70 bg-tur-toplanti/10",
  },
  ders: {
    ikon: "ampul",
    ad: "Atölye",
    cizgi: "stroke-tur-ders",
    dolu: "border-tur-ders/40 bg-tur-ders/30",
    bos: "border-tur-ders/70 bg-tur-ders/5",
  },
  diger: {
    ikon: "etiket",
    ad: "Diğer",
    cizgi: "stroke-tur-diger",
    dolu: "border-tur-diger/40 bg-tur-diger/30",
    bos: "border-tur-diger/70 bg-tur-diger/10",
  },
};
const KAYIT_YOK = {
  cizgi: "stroke-destructive",
  dolu: "border-destructive/40 bg-destructive/25",
};

/**
 * Açılan kart takvimin dışına taşmasın: kenar günlerde içe, orta günlerde
 * ortalı; son iki haftada yukarı.
 */
export const kartYeri = (sutun: number, satir: number, satirSayisi: number) =>
  `${
    sutun < 2 ? "left-0" : sutun > 4 ? "right-0" : "left-1/2 -translate-x-1/2"
  } ${satir < satirSayisi - 2 ? "top-full pt-1.5" : "bottom-full pb-1.5"}`;

/** Günün etkinliklerinden farklı türler, saat sırasıyla (en çok üç ikon). */
function gununTurleri(etkinlikler: readonly EkranEtkinligi[]) {
  return [...new Set(etkinlikler.map((e) => e.turGrubu))].slice(0, 3);
}

/**
 * Kare ay takvimi (PO tasarımı, 21 Aralık): etkinliği olan gün türünün
 * renginde kare ve tür ikonları; gerçekleşen dolu, planlanan çerçeveli,
 * kaydı olmayan kırmızı. Ana sayfada; Etkinlikler ekranı MiniAyTakvimi'ni
 * kullanır. Güne tıklanınca gunSec çağrılır; ne olacağına çağıran karar
 * verir. Günün üzerine gelince (ya da klavyeyle odaklanınca) etkinlikleri
 * kartta açılır.
 */
export function TakvimKareleri({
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
    <>
      <div className="ic-kutu rounded-lg border border-border bg-muted/40 p-2">
        <div
          aria-hidden="true"
          className="mx-1 grid grid-cols-7 rounded-md border border-chart-1/40 bg-chart-1/20 py-2 text-center text-label font-semibold text-foreground"
        >
          {HAFTA_GUNLERI_KISA.map((g) => (
            <span key={g}>{g}</span>
          ))}
        </div>
        <table className="w-full table-fixed border-separate border-spacing-1 text-body-sm">
          <caption className="sr-only">
            {ayBasligi(ay)} etkinlik takvimi
          </caption>
          <thead className="sr-only">
            <tr>
              {HAFTA_GUNLERI.map((g) => (
                <th key={g} scope="col">
                  {g}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {izgara.map((satir, s) => (
              <tr key={satir[0].gun} className="hover:bg-transparent">
                {satir.map((h, i) => (
                  <td key={h.gun} className="p-0.5 align-middle">
                    <Gun
                      gun={h.gun}
                      buAy={h.buAy}
                      haftaSonu={i >= 5}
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
      </div>

      <ul
        aria-label="Takvim işaretleri"
        className="flex flex-wrap gap-x-4 gap-y-1.5 text-label font-normal text-muted-foreground"
      >
        {(Object.keys(TAKVIM_TURLERI) as EtkinlikTuruGrupKodu[]).map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <Ikon
              ad={TAKVIM_TURLERI[k].ikon}
              className={`size-3.5 ${TAKVIM_TURLERI[k].cizgi}`}
            />
            {TAKVIM_TURLERI[k].ad}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <Ikon ad="unlem" className={`size-3.5 ${KAYIT_YOK.cizgi}`} />
          Kayıt yok
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-3 rounded-sm border border-dashed border-muted-foreground"
          />
          Planlandı
        </li>
      </ul>
    </>
  );
}

function Gun({
  gun,
  buAy,
  haftaSonu,
  bugun,
  secili,
  etkinlikler,
  simdi,
  sec,
  yer,
}: {
  gun: string;
  buAy: boolean;
  haftaSonu: boolean;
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
  const KARE =
    "mx-auto flex aspect-square w-full max-w-11 flex-col items-center justify-center gap-0.5 rounded-md border text-body-sm font-semibold tabular-nums";

  if (etkinlikler.length === 0) {
    return (
      <div
        className={`${KARE} ${
          bugun ? "border-kehribar text-foreground" : "border-transparent"
        } ${
          !buAy
            ? "text-muted-foreground opacity-50"
            : haftaSonu
              ? // tasarim-kurallari-yoksay: hafta sonu gün numaraları kırmızı (PO tasarımı, 21 Aralık); durum değil, takvim işareti.
                "text-destructive"
              : "text-foreground"
        }`}
      >
        {no}
        {bugun && <span className="sr-only"> (bugün)</span>}
      </div>
    );
  }

  const ilk = etkinlikler[0];
  const gecti = etkinlikDurumu(ilk, simdi) === "gerceklesti";
  const kayitYok =
    gecti &&
    etkinlikler.every(
      (e) => etkinlikDurumu(e, simdi) === "gerceklesti" && e.katilim === null,
    );
  const tur = TAKVIM_TURLERI[ilk.turGrubu];
  const renk = kayitYok ? KAYIT_YOK.dolu : gecti ? tur.dolu : tur.bos;
  const turler = gununTurleri(etkinlikler);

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
        aria-label={gunEtiketi(gun, etkinlikler, simdi)}
        className={`${KARE} ${renk} ${
          bugun || secili ? "ring-2 ring-kehribar" : ""
        } text-foreground transition-[filter] duration-200 hover:brightness-125 motion-reduce:transition-none`}
      >
        <span>{no}</span>
        <span className="flex gap-0.5">
          {turler.map((k) => (
            <Ikon
              key={k}
              ad={TAKVIM_TURLERI[k].ikon}
              className={`size-2.5 ${kayitYok ? KAYIT_YOK.cizgi : TAKVIM_TURLERI[k].cizgi}`}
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

const durumMetni = (e: EkranEtkinligi, simdi: Date) => {
  const durum = etkinlikDurumu(e, simdi);
  return durum === "gerceklesti" && e.katilim === null
    ? "Kayıt yok"
    : durumAdi(durum);
};

/** Gün düğmesinin ekran okuyucu adı: tarih ve günün bütün etkinlikleri. */
export const gunEtiketi = (
  gun: string,
  etkinlikler: readonly EkranEtkinligi[],
  simdi: Date,
) =>
  `${formatGun(gun)}: ${etkinlikler
    .map(
      (e) =>
        `${e.baslangicSaati} ${e.ad}, ${TAKVIM_TURLERI[e.turGrubu].ad}, ${durumMetni(e, simdi)}`,
    )
    .join("; ")}`;

/** Günün üzerine gelince açılan kart: her etkinliğin adı, saati ve durumu. */
export function GunKarti({
  etkinlikler,
  simdi,
}: {
  etkinlikler: readonly EkranEtkinligi[];
  simdi: Date;
}) {
  return (
    <div className="w-72 rounded-md border border-border bg-card p-3 text-left shadow-md motion-safe:animate-belir">
      <ul className="flex flex-col gap-3">
        {etkinlikler.map((e) => (
          <li key={e.id} className="flex items-center gap-2.5">
            <Ikon
              ad={TAKVIM_TURLERI[e.turGrubu].ikon}
              className={`size-4 ${TAKVIM_TURLERI[e.turGrubu].cizgi}`}
            />
            <span className="min-w-0 flex-1">
              <span className="block text-body-sm font-semibold text-foreground">
                {e.ad}
              </span>
              <span className="block text-label font-normal text-muted-foreground">
                {e.baslangicSaati} · {TAKVIM_TURLERI[e.turGrubu].ad}
              </span>
            </span>
            <span className="shrink-0">
              <DurumRozeti
                durum={etkinlikDurumu(e, simdi)}
                kayitYok={e.katilim === null}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
