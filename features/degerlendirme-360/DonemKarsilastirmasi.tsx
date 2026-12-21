"use client";

import { useId, useState } from "react";

import {
  adlaAra,
  aradakiDonemler,
  DEGERLENDIRICILER,
  donemSirasi,
  ekibeGoreGrupla,
  ekipDegisimleri360,
  KARSILASTIRMA_METINLERI as M,
  katilimciDegisimleri,
  programDegisimi,
  secimiDegistir,
  yetkinligeGoreSirala,
  YON_GORUNUMU,
  type Degerlendirici,
  type DegisimHucresi,
  type KarsilastirmaSecimi,
} from "@/lib/donem-karsilastirma";

import { puanMetni } from "@/lib/degerlendirme-360/donem-sonuclari";
import type { KarsilastirmaVerisi } from "@/lib/degerlendirme-360/karsilastirma-girdisi";
import { AcilirSecim } from "@/components/AcilirSecim";
import { AC_KAPA_OZET } from "@/components/ac-kapa";
import { ALT_BASLIK, BOLUM_BASLIGI, GIRDI, KUTU } from "@/components/gorunum";
import { Ikon } from "@/components/Ikon";
import { ILK_HUCRE, SATIR, TABLO_BASLIK } from "@/components/tablo";

const BASLIK = TABLO_BASLIK;
const HUCRE = "border-b border-border px-3 py-3";

const farkBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

/**
 * İki dönem karşılaştırması (E5-T04; US-5.2.1–5.2.4). Girdi sunucuda,
 * yalnız kişi düzeyi yetkisinde kurulur (okuma.ts); hesap
 * lib/donem-karsilastirma.ts'te. Dönem ya da tür değişince her şey
 * istemcide yeniden hesaplanır (yeni okuma yok).
 *
 * Seçili iki dönem ve değerlendirici türü paneldedir (E5-T08 takip): CSV ve
 * PDF ekrandaki karşılaştırmayı izler. Açılış seçimi `varsayilanSecim`.
 */
export function DonemKarsilastirmasi({
  veri,
  secim,
  tur,
  secimDegisti,
  turDegisti,
}: {
  veri: KarsilastirmaVerisi;
  secim: KarsilastirmaSecimi;
  tur: Degerlendirici;
  secimDegisti: (secim: KarsilastirmaSecimi) => void;
  turDegisti: (tur: Degerlendirici) => void;
}) {
  const [hata, setHata] = useState<string | null>(null);

  if (secim.durum !== "secili") {
    return (
      <Cerceve>
        <p className="text-body-md text-muted-foreground">
          {secim.durum === "tek_donem" ? M.tekDonem : M.donemYok}
        </p>
      </Cerceve>
    );
  }

  function degistir(hangisi: "baslangic" | "karsilastirma", anahtar: string) {
    const sonuc = secimiDegistir(secim, hangisi, anahtar, veri.secenekler);
    secimDegisti(sonuc.secim);
    setHata(sonuc.hata);
  }

  const aradakiler = aradakiDonemler(veri.secenekler, secim);
  const program = programDegisimi(veri.kayitlar, secim, tur);
  const ekipler = ekipDegisimleri360(
    veri.kayitlar,
    veri.ekipPuanlari,
    secim,
    tur,
  );

  return (
    <Cerceve>
      <div className="flex flex-wrap items-end gap-4">
        <DonemSecici
          etiket="Başlangıç dönemi"
          deger={secim.baslangic.anahtar}
          secenekler={veri.secenekler}
          degistir={(a) => degistir("baslangic", a)}
        />
        <DonemSecici
          etiket="Karşılaştırma dönemi"
          deger={secim.karsilastirma.anahtar}
          secenekler={veri.secenekler}
          degistir={(a) => degistir("karsilastirma", a)}
        />
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          Değerlendirici türü
          <AcilirSecim
            aria-label="Değerlendirici türü"
            deger={tur}
            degisince={(d) => turDegisti(d as Degerlendirici)}
            secenekler={DEGERLENDIRICILER.map((d) => ({
              deger: d.kod,
              etiket: d.ad,
            }))}
            className="min-w-48"
          />
        </label>
      </div>
      {hata && (
        <p role="alert" className="text-body-md text-foreground nokta-warning">
          {hata}
        </p>
      )}
      <p className="text-body-md text-muted-foreground" aria-live="polite">
        Başlangıç:{" "}
        <strong className="text-foreground">{secim.baslangic.ad}</strong> ·
        Karşılaştırma:{" "}
        <strong className="text-foreground">{secim.karsilastirma.ad}</strong>
      </p>

      {aradakiler.length > 0 && (
        <DonemSirasiTablosu
          veri={veri}
          donemler={[secim.baslangic, ...aradakiler, secim.karsilastirma]}
          tur={tur}
        />
      )}

      <section className="flex flex-col gap-2">
        <h3 className={ALT_BASLIK}>Program</h3>
        <p className="text-body-md text-muted-foreground">
          Program değeri, o dönemde puanı gösterilebilen katılımcıların
          ortalamasıdır.
        </p>
        {program.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Bu türde iki dönemde de puan yok.
          </p>
        ) : (
          <DegisimTablosu
            baslik={`Program, ${secim.baslangic.ad} → ${secim.karsilastirma.ad}`}
            secim={secim}
            satirlar={program}
          />
        )}
      </section>

      <EkipBolumu
        key={`${secim.baslangic.anahtar}-${secim.karsilastirma.anahtar}`}
        ekipler={ekipler}
        program={program}
        secim={secim}
      />

      <KatilimciBolumu
        key={`k-${secim.baslangic.anahtar}-${secim.karsilastirma.anahtar}-${tur}`}
        kisiler={katilimciDegisimleri(veri.kayitlar, secim, tur)}
        secim={secim}
      />
    </Cerceve>
  );
}

type Secili = Extract<KarsilastirmaSecimi, { durum: "secili" }>;

function Cerceve({ children }: { children: React.ReactNode }) {
  return (
    <section className={`${KUTU} flex flex-col gap-4`}>
      <header className="flex flex-col gap-1">
        <h2 className={BOLUM_BASLIGI}>İki dönem karşılaştırması</h2>
        <p className="text-body-md text-muted-foreground">
          Değişim, 360°&apos;ın iki dönem için verdiği değerlerin farkıdır;
          yeniden hesaplanmaz. Akranı 3&apos;ten az olan katılımcının akran
          puanı değişime ve ortalamalara girmez.
        </p>
      </header>
      {children}
    </section>
  );
}

function DonemSecici({
  etiket,
  deger,
  secenekler,
  degistir,
}: {
  etiket: string;
  deger: string;
  secenekler: KarsilastirmaVerisi["secenekler"];
  degistir: (anahtar: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-label text-muted-foreground">
      {etiket}
      <AcilirSecim
        aria-label={etiket}
        deger={deger}
        degisince={degistir}
        secenekler={secenekler.map((s) => ({ deger: s.anahtar, etiket: s.ad }))}
        className="min-w-56"
      />
    </label>
  );
}

/** Yön işaret ve yazıyla; sayıya bakmadan ayırt edilir. */
function DegisimHucresiGorunumu({ hucre }: { hucre: DegisimHucresi }) {
  if (hucre.durum === "yok") {
    return <td className={`${HUCRE} text-muted-foreground`}>{hucre.neden}</td>;
  }
  const { yon, fark } = hucre.degisim;
  const g = YON_GORUNUMU[yon];
  const renk =
    yon === "artis"
      ? "nokta-success"
      : yon === "azalis"
        ? "nokta-destructive"
        : "";
  return (
    <td className={HUCRE}>
      <span className={`tabular-nums font-medium ${renk}`}>
        <span aria-hidden="true">{g.isaret}</span> {g.metin}
        {yon !== "degisim_yok" && ` (${farkBicimi.format(fark)})`}
      </span>
    </td>
  );
}

function DegerHucresi({ deger }: { deger: number | null }) {
  return (
    <td
      className={`${HUCRE} ${deger === null ? "text-muted-foreground" : "tabular-nums"}`}
    >
      {puanMetni(deger)}
    </td>
  );
}

function DegisimTablosu({
  baslik,
  secim,
  satirlar,
  yanYana,
}: {
  baslik: string;
  secim: Secili;
  satirlar: { yetkinlik: string; hucre: DegisimHucresi }[];
  /** Ekip satırının yanında programın aynı yetkinlikteki değişimi. */
  yanYana?: ReadonlyMap<string, DegisimHucresi>;
}) {
  return (
    <table className="w-full border-separate border-spacing-0 text-left text-body-md">
      <caption className="sr-only">{baslik}</caption>
      <thead>
        <tr className="bg-krem">
          <th scope="col" className={BASLIK}>
            Yetkinlik
          </th>
          <th scope="col" className={BASLIK}>
            {secim.baslangic.ad}
          </th>
          <th scope="col" className={BASLIK}>
            {secim.karsilastirma.ad}
          </th>
          <th scope="col" className={BASLIK}>
            Değişim
          </th>
          {yanYana && (
            <th scope="col" className={BASLIK}>
              Program değişimi
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {satirlar.map(({ yetkinlik, hucre }) => {
          const p = yanYana?.get(yetkinlik);
          return (
            <tr key={yetkinlik} className={SATIR}>
              <th scope="row" className={`${HUCRE} ${ILK_HUCRE} font-medium`}>
                {yetkinlik}
              </th>
              {hucre.durum === "var" ? (
                <>
                  <DegerHucresi deger={hucre.degisim.baslangic} />
                  <DegerHucresi deger={hucre.degisim.karsilastirma} />
                </>
              ) : (
                <>
                  <td className={`${HUCRE} text-muted-foreground`}>—</td>
                  <td className={`${HUCRE} text-muted-foreground`}>—</td>
                </>
              )}
              <DegisimHucresiGorunumu hucre={hucre} />
              {yanYana &&
                (p ? (
                  <DegisimHucresiGorunumu hucre={p} />
                ) : (
                  <td className={`${HUCRE} text-muted-foreground`}>—</td>
                ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function DonemSirasiTablosu({
  veri,
  donemler,
  tur,
}: {
  veri: KarsilastirmaVerisi;
  donemler: KarsilastirmaVerisi["secenekler"];
  tur: Degerlendirici;
}) {
  const satirlar = donemSirasi(veri.kayitlar, donemler, tur);
  return (
    <details className="group/donem flex flex-col gap-2">
      <summary className={AC_KAPA_OZET}>
        Aradaki dönemler ({donemler.length - 2}): program sonuçları sırayla
        <Ikon
          ad="asagi"
          className="size-3.5 transition-transform duration-200 group-open/donem:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <p className="py-2 text-body-md text-muted-foreground">
        Değişim yine seçilen iki dönem arasında gösterilir.
      </p>
      <table className="w-full border-separate border-spacing-0 text-left text-body-md">
        <caption className="sr-only">Dönemlerin program sonuçları</caption>
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={BASLIK}>
              Yetkinlik
            </th>
            {donemler.map((d) => (
              <th key={d.anahtar} scope="col" className={BASLIK}>
                {d.ad}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((s) => (
            <tr key={s.yetkinlik} className={SATIR}>
              <th scope="row" className={`${HUCRE} ${ILK_HUCRE} font-medium`}>
                {s.yetkinlik}
              </th>
              {s.degerler.map((d, i) => (
                <DegerHucresi key={donemler[i].anahtar} deger={d} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

function EkipBolumu({
  ekipler,
  program,
  secim,
}: {
  ekipler: ReturnType<typeof ekipDegisimleri360>;
  program: ReturnType<typeof programDegisimi>;
  secim: Secili;
}) {
  const yetkinlikler = program.map((p) => p.yetkinlik);
  const [siraYetkinligi, setSiraYetkinligi] = useState<string>("");
  const [seciliEkip, setSeciliEkip] = useState<string | null>(null);
  const sirali = siraYetkinligi
    ? yetkinligeGoreSirala(ekipler, siraYetkinligi)
    : ekipler;
  const ikiDonemli = ekipler.filter((e) => e.durum === "iki_donem");
  const turYok = ekipler.find((e) => e.durum === "tur_yok");
  const ekip =
    ikiDonemli.find((e) => e.ekip === seciliEkip) ?? ikiDonemli[0] ?? null;
  const programHucreleri = new Map(program.map((p) => [p.yetkinlik, p.hucre]));

  return (
    <section className="flex flex-col gap-3">
      <h3 className={ALT_BASLIK}>Ekipler</h3>
      <p className="text-body-md text-muted-foreground">
        Ekip değeri 360°&apos;ın verdiği ekip ortalamasıdır (dönem sonuçlarıyla
        aynı). Yalnızca iki dönemde de sonucu olan ekiplerin değişimi
        gösterilir.
      </p>
      {ekipler.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Ekip sonucu yok.</p>
      ) : (
        <>
          {turYok && (
            <p role="status" className="text-body-md text-muted-foreground">
              {turYok.neden}
            </p>
          )}
          {ikiDonemli.length > 0 && (
            <div className="flex flex-wrap items-end gap-4">
              <label className="flex flex-col gap-1 text-label text-muted-foreground">
                Ekip
                <AcilirSecim
                  aria-label="Ekip"
                  deger={ekip?.ekip ?? ""}
                  degisince={setSeciliEkip}
                  secenekler={ikiDonemli.map((e) => ({
                    deger: e.ekip,
                    etiket: e.ekip,
                  }))}
                  className="min-w-48"
                />
              </label>
              <label className="flex flex-col gap-1 text-label text-muted-foreground">
                Ekipleri sırala
                <AcilirSecim
                  aria-label="Ekipleri sırala"
                  deger={siraYetkinligi}
                  degisince={setSiraYetkinligi}
                  secenekler={[
                    { deger: "", etiket: "Ekip adına göre" },
                    ...yetkinlikler.map((y) => ({
                      deger: y,
                      etiket: `${y} değişimine göre`,
                    })),
                  ]}
                  className="min-w-56"
                />
              </label>
            </div>
          )}

          <ul className="flex flex-col gap-1 text-body-md">
            {sirali.map((e) => (
              <li key={e.ekip}>
                <span className="font-medium">{e.ekip}</span>
                {e.durum === "tek_donem" ? (
                  <span className="text-muted-foreground"> · {e.neden}</span>
                ) : e.durum === "tur_yok" ? null : siraYetkinligi ? (
                  <EkipOzeti
                    hucre={
                      e.yetkinlikler.find((y) => y.yetkinlik === siraYetkinligi)
                        ?.hucre
                    }
                  />
                ) : null}
              </li>
            ))}
          </ul>

          {ekip && (
            <DegisimTablosu
              baslik={`${ekip.ekip}, ${secim.baslangic.ad} → ${secim.karsilastirma.ad}`}
              secim={secim}
              satirlar={ekip.yetkinlikler}
              yanYana={programHucreleri}
            />
          )}
        </>
      )}
    </section>
  );
}

function EkipOzeti({ hucre }: { hucre: DegisimHucresi | undefined }) {
  if (!hucre) return <span className="text-muted-foreground"> · veri yok</span>;
  if (hucre.durum === "yok") {
    return <span className="text-muted-foreground"> · {hucre.neden}</span>;
  }
  const g = YON_GORUNUMU[hucre.degisim.yon];
  return (
    <span className="tabular-nums">
      {" "}
      · <span aria-hidden="true">{g.isaret}</span> {g.metin}
      {hucre.degisim.yon !== "degisim_yok" &&
        ` (${farkBicimi.format(hucre.degisim.fark)})`}
    </span>
  );
}

function KatilimciBolumu({
  kisiler,
  secim,
}: {
  kisiler: ReturnType<typeof katilimciDegisimleri>;
  secim: Secili;
}) {
  const aramaId = useId();
  const [arama, setArama] = useState("");
  const [seciliId, setSeciliId] = useState<string | null>(null);
  const bulunan = adlaAra(kisiler, arama);
  const kisi = kisiler.find((k) => k.katilimciId === seciliId) ?? null;

  return (
    <section className="flex flex-col gap-3">
      <h3 className={ALT_BASLIK}>Katılımcılar</h3>
      {kisiler.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          Bu türde katılımcı puanı yok.
        </p>
      ) : (
        <>
          <label
            htmlFor={aramaId}
            className="flex flex-col gap-1 text-label text-muted-foreground"
          >
            Adla ara
            <input
              id={aramaId}
              type="search"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              className={`w-full max-w-sm ${GIRDI}`}
            />
          </label>
          {bulunan.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              Aramaya uyan katılımcı yok.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {ekibeGoreGrupla(bulunan).map((g) => (
                <div key={g.ekip} className="flex flex-col gap-1">
                  <h4 className="text-label text-muted-foreground">{g.ekip}</h4>
                  <ul className="flex flex-wrap gap-2">
                    {g.katilimcilar.map((k) => (
                      <li key={k.katilimciId}>
                        <button
                          type="button"
                          aria-pressed={k.katilimciId === seciliId}
                          onClick={() => setSeciliId(k.katilimciId)}
                          className="border border-border bg-card px-3 py-1.5 text-body-md transition-colors duration-200 hover:bg-uzerine aria-pressed:border-secili aria-pressed:bg-secili aria-pressed:font-medium aria-pressed:text-secili-yazi motion-reduce:transition-none"
                        >
                          {k.katilimciAdi}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          {kisi && (
            <div className="flex flex-col gap-2">
              <h4 className="text-body-md font-medium">
                {kisi.katilimciAdi} · {kisi.ekip}
              </h4>
              <DegisimTablosu
                baslik={`${kisi.katilimciAdi}, ${secim.baslangic.ad} → ${secim.karsilastirma.ad}`}
                secim={secim}
                satirlar={kisi.yetkinlikler}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
