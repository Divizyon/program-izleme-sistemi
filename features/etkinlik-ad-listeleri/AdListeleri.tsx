import {
  AD_LISTESI_METINLERI,
  type AdListeleri,
  type KatilanSatiri,
  type KayitOlanlarListesi,
} from "./liste";

// Etkinlik detay panelindeki iki ad listesi · E10-T04. Yalnızca gösterir; veri
// ve erişim kaydı features/etkinlik-ad-listeleri/erisim.ts'te. Detay paneli
// (T10.2) hazır olunca bu bileşen panele yerleşir; panel adları kendisi
// okumaz.

const bolumSinifi =
  "flex flex-col gap-2 rounded-md border border-border bg-card p-4 shadow-card";

function KayitOlanlar({ liste }: { liste: KayitOlanlarListesi }) {
  if (liste.durum !== "adlar") {
    return <p className="text-body-md text-muted-foreground">{liste.metin}</p>;
  }
  if (liste.adlar.length === 0) {
    return (
      <p className="text-body-md text-muted-foreground">
        {AD_LISTESI_METINLERI.kayitOlanYok}
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-1 text-body-md text-foreground">
      {liste.adlar.map((ad, i) => (
        <li key={`${i}-${ad}`}>{ad}</li>
      ))}
    </ul>
  );
}

function Katilanlar({ satirlar }: { satirlar: KatilanSatiri[] }) {
  if (satirlar.length === 0) {
    return (
      <p className="text-body-md text-muted-foreground">
        {AD_LISTESI_METINLERI.katilanYok}
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-1 text-body-md text-foreground">
      {satirlar.map((s) => (
        <li key={s.kullaniciId} className="flex items-baseline gap-2">
          <span>{s.ad}</span>
          {s.online ? (
            <span className="text-label text-muted-foreground">
              {AD_LISTESI_METINLERI.online}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Sprint etkinliğinde yalnızca Katılanlar bölümü çizilir. */
export function AdListeleriBolumu({ listeler }: { listeler: AdListeleri }) {
  return (
    <div className="flex flex-col gap-4">
      {listeler.kayitOlanlar ? (
        <section aria-labelledby="kayit-olanlar" className={bolumSinifi}>
          <h3 id="kayit-olanlar" className="font-heading text-heading-md">
            {AD_LISTESI_METINLERI.kayitOlanlarBasligi}
          </h3>
          <KayitOlanlar liste={listeler.kayitOlanlar} />
        </section>
      ) : null}
      <section aria-labelledby="katilanlar" className={bolumSinifi}>
        <h3 id="katilanlar" className="font-heading text-heading-md">
          {AD_LISTESI_METINLERI.katilanlarBasligi}
        </h3>
        <Katilanlar satirlar={listeler.katilanlar} />
      </section>
    </div>
  );
}
