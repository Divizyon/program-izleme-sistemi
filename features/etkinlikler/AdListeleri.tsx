import {
  AD_LISTESI_METINLERI,
  type AdListeleri,
  type Karsilastirma,
  type KatilanlarListesi,
  type KayitOlanlarListesi,
} from "./ad-listeleri";

// Etkinlik detay panelindeki iki ad listesi · E10-T04. Yalnızca gösterir;
// veri ve erişim kaydı ad-listeleri-veri.ts ve ad-listeleri-erisim.ts'te.

const bolumSinifi =
  "flex flex-col gap-3 rounded-xl border border-border bg-card p-4";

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
    <ul className="flex flex-col divide-y divide-border text-body-md text-foreground">
      {liste.adlar.map((ad, i) => (
        <li key={`${i}-${ad}`} className="py-1.5">
          {ad}
        </li>
      ))}
    </ul>
  );
}

function Katilanlar({ liste }: { liste: KatilanlarListesi }) {
  if (liste.durum !== "adlar") {
    return <p className="text-body-md text-muted-foreground">{liste.metin}</p>;
  }
  if (liste.satirlar.length === 0) {
    return (
      <p className="text-body-md text-muted-foreground">
        {AD_LISTESI_METINLERI.katilanYok}
      </p>
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-border text-body-md text-foreground">
      {liste.satirlar.map((s) => (
        <li key={s.kullaniciId} className="flex items-center gap-2 py-1.5">
          <span>{s.ad}</span>
          {s.online ? (
            <span className="rounded-full bg-success-subtle px-2.5 py-0.5 text-label text-foreground">
              {AD_LISTESI_METINLERI.online}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function AdGrubu({ baslik, adlar }: { baslik: string; adlar: string[] }) {
  return (
    <div className="flex flex-col gap-1">
      <h5 className="text-body-sm font-medium text-muted-foreground">
        {baslik} <span className="tabular-nums">({adlar.length})</span>
      </h5>
      {adlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          {AD_LISTESI_METINLERI.bosGrup}
        </p>
      ) : (
        <ul className="flex flex-col gap-1 text-body-md text-foreground">
          {adlar.map((ad, i) => (
            <li key={`${i}-${ad}`}>{ad}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function KarsilastirmaBolumu({ k }: { k: Karsilastirma }) {
  return (
    <section aria-labelledby="karsilastirma" className={bolumSinifi}>
      <h4 id="karsilastirma" className="font-heading text-heading-md">
        {AD_LISTESI_METINLERI.karsilastirmaBasligi}
      </h4>
      <AdGrubu
        baslik={AD_LISTESI_METINLERI.kayitliGelmeyenler}
        adlar={k.kayitliGelmeyenler}
      />
      <AdGrubu
        baslik={AD_LISTESI_METINLERI.kayitsizGelenler}
        adlar={k.kayitsizGelenler}
      />
      <AdGrubu
        baslik={AD_LISTESI_METINLERI.eslesmeyenler}
        adlar={k.eslesmeyenler}
      />
    </section>
  );
}

/** Sprint etkinliğinde yalnızca Katılanlar bölümü çizilir. */
export function AdListeleriBolumu({ listeler }: { listeler: AdListeleri }) {
  return (
    <div className="flex flex-col gap-3">
      {listeler.kayitOlanlar ? (
        <section aria-labelledby="kayit-olanlar" className={bolumSinifi}>
          <h4
            id="kayit-olanlar"
            className="font-heading text-heading-sm text-foreground"
          >
            {AD_LISTESI_METINLERI.kayitOlanlarBasligi}
          </h4>
          <KayitOlanlar liste={listeler.kayitOlanlar} />
        </section>
      ) : null}
      <section aria-labelledby="katilanlar" className={bolumSinifi}>
        <h4
          id="katilanlar"
          className="font-heading text-heading-sm text-foreground"
        >
          {AD_LISTESI_METINLERI.katilanlarBasligi}
        </h4>
        <Katilanlar liste={listeler.katilanlar} />
      </section>
      {listeler.karsilastirma ? (
        <KarsilastirmaBolumu k={listeler.karsilastirma} />
      ) : null}
    </div>
  );
}
