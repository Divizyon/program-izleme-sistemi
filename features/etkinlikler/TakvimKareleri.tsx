"use client";

import { Ikon, type IkonAdi } from "@/components/Ikon";
import type { EtkinlikTuruGrupKodu } from "@/lib/etkinlik-turu";
import { formatGun } from "@/lib/tarih";

import {
  ayBasligi,
  ayIzgarasi,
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
    cizgi: "stroke-chart-8",
    dolu: "border-chart-8/40 bg-chart-8/30",
    bos: "border-chart-8/70 bg-chart-8/10",
  },
  ders: {
    ikon: "ampul",
    ad: "Atölye",
    cizgi: "stroke-chart-7",
    dolu: "border-chart-7/40 bg-chart-7/30",
    bos: "border-chart-7/70 bg-chart-7/5",
  },
  diger: {
    ikon: "etiket",
    ad: "Diğer",
    cizgi: "stroke-chart-6",
    dolu: "border-chart-6/40 bg-chart-6/30",
    bos: "border-chart-6/70 bg-chart-6/10",
  },
};
const KAYIT_YOK = {
  cizgi: "stroke-destructive",
  dolu: "border-destructive/40 bg-destructive/25",
};

const BOYUTLAR = {
  kucuk: {
    baslik: "py-2 text-label",
    hucre: "p-0.5",
    kare: "mx-auto aspect-square w-full max-w-11 gap-0.5 text-body-sm",
    ikon: "size-2.5",
  },
  buyuk: {
    baslik: "py-2.5 text-body-sm",
    hucre: "p-1",
    kare: "h-20 w-full gap-1.5 font-heading text-heading-md",
    ikon: "size-4",
  },
} as const;

/** Günün etkinliklerinden farklı türler, saat sırasıyla (en çok üç ikon). */
function gununTurleri(etkinlikler: readonly EkranEtkinligi[]) {
  return [...new Set(etkinlikler.map((e) => e.turGrubu))].slice(0, 3);
}

/**
 * Kare ay takvimi (PO tasarımı, 21 Aralık): etkinliği olan gün türünün
 * renginde kare ve tür ikonları; gerçekleşen dolu, planlanan çerçeveli,
 * kaydı olmayan kırmızı. Ana sayfada küçük, Etkinlikler ekranında büyük.
 * Güne tıklanınca gunSec çağrılır; ne olacağına çağıran karar verir.
 */
export function TakvimKareleri({
  ay,
  etkinlikler,
  simdi,
  bugun,
  seciliGun,
  gunSec,
  boyut = "kucuk",
}: {
  /** Gösterilen ayın ilk günü. */
  ay: string;
  etkinlikler: readonly EkranEtkinligi[];
  simdi: Date;
  bugun: string;
  seciliGun: string | null;
  gunSec: (gun: string) => void;
  boyut?: keyof typeof BOYUTLAR;
}) {
  const b = BOYUTLAR[boyut];
  const izgara = ayIzgarasi(ay, etkinlikler);
  return (
    <>
      <div className="rounded-lg border border-border bg-muted/40 p-2">
        <div
          aria-hidden="true"
          className={`mx-1 grid grid-cols-7 rounded-md border border-chart-1/40 bg-chart-1/20 text-center font-semibold text-foreground ${b.baslik}`}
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
            {izgara.map((satir) => (
              <tr key={satir[0].gun}>
                {satir.map((h, i) => (
                  <td key={h.gun} className={`align-middle ${b.hucre}`}>
                    <Gun
                      gun={h.gun}
                      buAy={h.buAy}
                      haftaSonu={i >= 5}
                      bugun={h.gun === bugun}
                      secili={h.gun === seciliGun}
                      etkinlikler={h.etkinlikler}
                      simdi={simdi}
                      sec={() => gunSec(h.gun)}
                      boyut={b}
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
        className={`flex flex-wrap gap-x-4 gap-y-1.5 font-normal text-muted-foreground ${
          boyut === "buyuk" ? "text-body-sm" : "text-label"
        }`}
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
  boyut,
}: {
  gun: string;
  buAy: boolean;
  haftaSonu: boolean;
  bugun: boolean;
  secili: boolean;
  etkinlikler: readonly EkranEtkinligi[];
  simdi: Date;
  sec: () => void;
  boyut: (typeof BOYUTLAR)[keyof typeof BOYUTLAR];
}) {
  const no = Number(gun.slice(8));
  const KARE = `flex flex-col items-center justify-center rounded-md border font-semibold tabular-nums ${boyut.kare}`;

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
    <button
      type="button"
      onClick={sec}
      aria-pressed={secili}
      aria-label={`${formatGun(gun)}: ${etkinlikler
        .map(
          (e) =>
            `${e.baslangicSaati} ${e.ad}, ${TAKVIM_TURLERI[e.turGrubu].ad}`,
        )
        .join("; ")}${kayitYok ? ", kayıt yok" : gecti ? "" : ", planlandı"}`}
      title={etkinlikler.map((e) => `${e.baslangicSaati} · ${e.ad}`).join("\n")}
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
            className={`${boyut.ikon} ${kayitYok ? KAYIT_YOK.cizgi : TAKVIM_TURLERI[k].cizgi}`}
          />
        ))}
      </span>
    </button>
  );
}
