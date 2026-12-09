import Link from "next/link";

import {
  durumSayilari,
  EKIP_DURUMU_METINLERI,
  EKIP_DURUMU_SIRASI,
  type EkipDurumu,
} from "@/lib/ekip-durumu";

const DURUM_ROZET_SINIFI: Record<EkipDurumu["durum"], string> = {
  geride:
    "inline-flex items-center rounded-sm bg-destructive-subtle px-2 py-0.5 text-label text-destructive",
  veri_eksik:
    "inline-flex items-center rounded-sm bg-warning-subtle px-2 py-0.5 text-label text-warning",
  planinda:
    "inline-flex items-center rounded-sm bg-success-subtle px-2 py-0.5 text-label text-success",
  sprintte_kart_yok: "text-muted-foreground",
  aktif_sprint_yok: "text-muted-foreground",
};

/**
 * Ekip satırındaki durum hücresi (T-48.1 · T-49.1). Metin her zaman yazılıdır;
 * Geride durumunda yazılı "Geride" etiketi ve gecikmiş kart sayısı görünür.
 * Veri eksik ve Geride durumlarında ilgili kartların kimlikleri ayrı gruplarda
 * listelenir (AC-48.2, AC-48.3, AC-49.2).
 */
export function EkipDurumuHucresi({
  durum,
  metin,
  gecikmisAdresi,
  enUzunGecikmeGunu,
}: {
  durum: EkipDurumu;
  metin: string;
  /** Verilirse "Gecikmiş (n)" bu adrese, gecikmiş kartlar listesine bağlanır (T-51.1). */
  gecikmisAdresi?: string;
  /** Geride ekibin en uzun gecikmesi (gün, T-50.1). */
  enUzunGecikmeGunu?: number | null;
}) {
  const gruplar: { baslik: string; kartlar: string[]; adres?: string }[] = [];
  if (durum.durum === "geride") {
    gruplar.push({
      baslik: "Gecikmiş",
      kartlar: durum.gecikmisKartlar,
      adres: gecikmisAdresi,
    });
  }
  if (durum.durum === "geride" || durum.durum === "veri_eksik") {
    gruplar.push({ baslik: "Tarihi eksik", kartlar: durum.tarihiEksikKartlar });
  }

  return (
    <>
      <span className={DURUM_ROZET_SINIFI[durum.durum]}>{metin}</span>
      {durum.durum === "geride" &&
        enUzunGecikmeGunu !== null &&
        enUzunGecikmeGunu !== undefined && (
          <span className="mt-1 block text-body-sm text-muted-foreground tabular-nums">
            En uzun gecikme: {enUzunGecikmeGunu} gün
          </span>
        )}
      {gruplar
        .filter((g) => g.kartlar.length > 0)
        .map((g) => (
          <span
            key={g.baslik}
            className="mt-1 block text-body-sm text-muted-foreground"
          >
            {g.adres ? (
              <Link
                href={g.adres}
                className="text-primary underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {g.baslik} ({g.kartlar.length})
              </Link>
            ) : (
              <>
                {g.baslik} ({g.kartlar.length})
              </>
            )}
            : {g.kartlar.join(", ")}
          </span>
        ))}
    </>
  );
}

/**
 * Ekip listesinin üstündeki "Geride" ekip sayısı göstergesi (T-49.1, AC-49.1).
 * Geride ekip yoksa 0 yazar; "Veri eksik" ekipler bu sayıya girmez.
 */
export function GerideGostergesi({
  durumlar,
}: {
  durumlar: readonly EkipDurumu[];
}) {
  const gerideSayisi = durumSayilari(durumlar).geride;
  const varMi = gerideSayisi > 0;

  return (
    <div
      aria-label="Geride ekip göstergesi"
      className={
        varMi
          ? "inline-flex w-fit items-baseline gap-3 rounded-md border border-border bg-destructive-subtle px-4 py-2.5"
          : "inline-flex w-fit items-baseline gap-3 rounded-md border border-border bg-muted px-4 py-2.5"
      }
    >
      <span
        className={
          varMi
            ? "text-label text-destructive"
            : "text-label text-muted-foreground"
        }
      >
        Geride ekip
      </span>
      <span
        className={
          varMi
            ? "font-heading text-heading-md tabular-nums text-destructive"
            : "font-heading text-heading-md tabular-nums text-foreground"
        }
      >
        {gerideSayisi}
      </span>
    </div>
  );
}

/**
 * Durum sayıları özeti. Her ekip tam olarak bir durumda sayıldığı için
 * sayıların toplamı listedeki ekip sayısına eşittir (AC-48.1).
 */
export function EkipDurumuOzeti({
  durumlar,
}: {
  durumlar: readonly EkipDurumu[];
}) {
  const sayilar = durumSayilari(durumlar);
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-2 text-body-md">
      {EKIP_DURUMU_SIRASI.map((d) => (
        <div key={d} className="flex gap-2">
          <dt className="text-muted-foreground">{EKIP_DURUMU_METINLERI[d]}</dt>
          <dd className="tabular-nums">{sayilar[d]}</dd>
        </div>
      ))}
      <div className="flex gap-2">
        <dt className="text-muted-foreground">Toplam ekip</dt>
        <dd className="tabular-nums">{durumlar.length}</dd>
      </div>
    </dl>
  );
}
