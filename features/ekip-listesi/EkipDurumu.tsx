import Link from "next/link";

import {
  durumSayilari,
  EKIP_DURUMU_METINLERI,
  EKIP_DURUMU_SIRASI,
  type EkipDurumu,
} from "@/lib/ekip-durumu";

/**
 * Ekip satırındaki durum hücresi (T-48.1). Metin her zaman yazılıdır; Veri
 * eksik ve Geride durumlarında ilgili kartların kimlikleri ayrı gruplarda
 * listelenir (AC-48.2, AC-48.3).
 */
export function EkipDurumuHucresi({
  durum,
  metin,
  gecikmisAdresi,
}: {
  durum: EkipDurumu;
  metin: string;
  /** Verilirse "Gecikmiş (n)" bu adrese, gecikmiş kartlar listesine bağlanır (T-51.1). */
  gecikmisAdresi?: string;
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
      {metin}
      {gruplar
        .filter((g) => g.kartlar.length > 0)
        .map((g) => (
          <span
            key={g.baslik}
            className="block text-body-sm text-muted-foreground"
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
