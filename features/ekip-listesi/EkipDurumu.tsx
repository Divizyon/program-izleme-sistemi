import Link from "next/link";

import {
  durumSayilari,
  EKIP_DURUMU_METINLERI,
  EKIP_DURUMU_SIRASI,
  type EkipDurumu,
} from "@/lib/ekip-durumu";

const DURUM_ROZET_SINIFI: Record<EkipDurumu["durum"], string> = {
  geride:
    "inline-flex items-center rounded-full bg-destructive-subtle px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground nokta-destructive",
  veri_eksik:
    "inline-flex items-center rounded-full bg-warning-subtle px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground nokta-warning",
  planinda:
    "inline-flex items-center rounded-full bg-success-subtle px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground nokta-success",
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
                prefetch={false}
                href={g.adres}
                className="rounded-sm font-medium text-foreground underline decoration-primary underline-offset-4 hover:decoration-2"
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
          ? "inline-flex w-fit items-center gap-3 rounded-2xl border border-border bg-destructive-subtle px-4 py-2.5 shadow-card motion-safe:animate-belir"
          : "inline-flex w-fit items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-card motion-safe:animate-belir"
      }
    >
      <span
        className={
          varMi
            ? "font-heading text-heading-sm text-foreground nokta-destructive"
            : "font-heading text-heading-sm text-muted-foreground"
        }
      >
        Geride ekip
      </span>
      <span className="font-heading text-heading-lg text-foreground tabular-nums">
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
    <dl className="flex flex-wrap gap-2 text-body-sm">
      {EKIP_DURUMU_SIRASI.map((d) => (
        <div
          key={d}
          className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1"
        >
          <dt className="text-muted-foreground">{EKIP_DURUMU_METINLERI[d]}</dt>
          <dd className="font-heading text-heading-sm text-foreground tabular-nums">
            {sayilar[d]}
          </dd>
        </div>
      ))}
      <div className="inline-flex items-center gap-2 rounded-full bg-krem px-3 py-1">
        <dt className="text-muted-foreground">Toplam ekip</dt>
        <dd className="font-heading text-heading-sm text-foreground tabular-nums">
          {durumlar.length}
        </dd>
      </div>
    </dl>
  );
}
