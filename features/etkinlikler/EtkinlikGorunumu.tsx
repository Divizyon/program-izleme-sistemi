"use client";

import { useEffect, useState, type ReactNode } from "react";

import { AcikUyarilar } from "@/components/AcikUyarilar";
import { AcilirSecim } from "@/components/AcilirSecim";
import { KUTU } from "@/components/gorunum";
import { KayanSecim } from "@/components/KayanSecim";
import { istanbulGunu } from "@/lib/devam";
import {
  etkinlikProgramlari,
  GELISIM_PROGRAMLARI,
  type GelisimProgrami,
  VARSAYILAN_PROGRAM,
} from "@/lib/gelisim-programi";
import { ornekEkipAdlari } from "@/lib/ornek-program-verisi";
import type { OkunanUyari } from "@/lib/uyari-kayit";
import { formatGun } from "@/lib/tarih";

import { AdListeleriPaneli } from "./AdListeleriPaneli";
import { AyListesi } from "./AyListesi";
import { EtkinlikDetayi } from "./EtkinlikDetayi";
import {
  ayinEtkinlikleri,
  ayKaydir,
  ETKINLIK_EKRANI_METINLERI as M,
  etkinlikSirasi,
  oncekiHaftaninEtkinlikleri,
  ozetEtkinligi,
  planOzeti,
  turKatilimlari,
  type EkranEtkinligi,
} from "./etkinlikler";
import { HaftaKarti } from "./HaftaKarti";
import { KatilimDetayi } from "./KatilimSayilari";
import type { OrnekEkranEtkinligi } from "./ornek-takvim";
import { TakvimBasligi } from "./TakvimBasligi";
import { TakvimKareleri } from "./TakvimKareleri";
import { EkipKirilimiKarti, KatilimOzetiKarti, PlanKarti } from "./V1Kartlari";

type Gorunum = "takvim" | "liste";

/** Durumlar dakikada bir yeniden hesaplanır: 22.00'de biten etkinlik 22.01'de Gerçekleşti olur. */
const SAAT_ARALIGI_MS = 60_000;

/**
 * Etkinlikler V1 (z8r3fedvdj; tasarım: Program İzleme navigasyonu ·
 * Etkinlikler). Solda Direktörlük Özeti'ndeki ölçüde ay takvimi ve gösterilen
 * ayın planlanan/gerçekleşeni; sağda seçili etkinliğin detayı, bu haftanın
 * etkinlikleri, tür başına katılım ve ekip kırılımı. Liste görünümü geniş
 * satır istediği için üstte tam genişliktedir. Takvim/Liste seçimi program
 * filtresinin satırındadır.
 * Luma CSV formu (E10-T06) yalnız hiç etkinlik yokken görünür; "İçe aktar"
 * düğmesi 22 Aralık'ta kalktı.
 */
export function EtkinlikGorunumu({
  etkinlikler: tumEtkinlikler,
  ornekler = [],
  ekipAdlari = {},
  simdiIlk,
  acikUyarilar,
  iceAktarFormu,
}: {
  etkinlikler: readonly EkranEtkinligi[];
  /** Animasyon ve Yeni Medya'nın etkinlikleri (lib/ornek-program-verisi). */
  ornekler?: readonly OrnekEkranEtkinligi[];
  /** Ekip kimliği → ad; ekip kırılımı için (E10-T05). */
  ekipAdlari?: Readonly<Record<string, string>>;
  /** Sunucunun okuma anı (ISO); ilk çizim sunucuyla aynı olsun. */
  simdiIlk: string;
  /** E7-T05: etkinlik kimliği → açık uyarılar; uyarı izni yoksa verilmez. */
  acikUyarilar?: Readonly<Record<string, readonly OkunanUyari[]>>;
  /** Luma CSV içe aktarma formu (E10-T06); hiç etkinlik yokken gösterilir. */
  iceAktarFormu?: ReactNode;
}) {
  const [simdi, setSimdi] = useState(() => new Date(simdiIlk));
  useEffect(() => {
    const zamanlayici = setInterval(
      () => setSimdi(new Date()),
      SAAT_ARALIGI_MS,
    );
    return () => clearInterval(zamanlayici);
  }, []);
  const bugun = istanbulGunu(simdi);

  const [ay, setAy] = useState(() =>
    ayKaydir(istanbulGunu(new Date(simdiIlk)), 0),
  );
  const [gorunum, setGorunum] = useState<Gorunum>("takvim");
  const [seciliId, setSeciliId] = useState<string | null>(null);

  // Program filtresi (Sıla Ergezen, 22 Ara): ekran seçili programın
  // etkinlikleriyle çizilir. Program değişince açık etkinlik kapanır.
  const [program, setProgram] = useState<GelisimProgrami>(VARSAYILAN_PROGRAM);
  const programinkiler = (kod: GelisimProgrami): EkranEtkinligi[] => [
    ...tumEtkinlikler.filter((e) => etkinlikProgramlari(e.id).includes(kod)),
    ...ornekler.filter((e) => e.programlar.includes(kod)),
  ];
  const etkinlikler = programinkiler(program);
  // Yalnız Yazılım sprint düzeninde çalışır.
  const sprintli = program === "yazilim";
  const ornekEkipAdi = program === "yazilim" ? {} : ornekEkipAdlari(program);
  const programSecenekleri = GELISIM_PROGRAMLARI.map((p) => ({
    deger: p.kod,
    etiket: p.ad,
    not: `${programinkiler(p.kod).length} etkinlik`,
  }));
  const programFiltresi = (
    <section
      aria-label="Program filtresi"
      className="flex flex-wrap items-center gap-3"
    >
      <AcilirSecim
        aria-label="Program"
        onEtiket="Program"
        secenekler={programSecenekleri}
        deger={program}
        degisince={(kod) => {
          const yeni = GELISIM_PROGRAMLARI.find((p) => p.kod === kod)?.kod;
          if (!yeni) return;
          setProgram(yeni);
          setSeciliId(null);
        }}
        className="rounded-sm"
      />
    </section>
  );

  const ayinkiler = ayinEtkinlikleri(etkinlikler, ay);
  const ozetler = ayinkiler.map((e) => ozetEtkinligi(e, simdi));
  const plan = planOzeti(ayinkiler, simdi);
  const hafta = oncekiHaftaninEtkinlikleri(etkinlikler, bugun, simdi);
  const secili = etkinlikler.find((e) => e.id === seciliId) ?? null;

  const buAy = ayKaydir(bugun, 0);
  const planNotu =
    ay < buAy
      ? "Ay tamamlandı"
      : ay > buAy
        ? "Ay henüz başlamadı"
        : `${formatGun(bugun)} itibarıyla`;

  if (tumEtkinlikler.length === 0) {
    return (
      <div className="flex flex-wrap items-start gap-5">
        {iceAktarFormu}
        <p className="text-body-md text-muted-foreground">{M.henuzYok}</p>
      </div>
    );
  }

  if (etkinlikler.length === 0) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {programFiltresi}
        <section className={KUTU}>
          <p className="text-body-md text-muted-foreground">
            Bu programda henüz veri yok.
          </p>
        </section>
      </div>
    );
  }

  const liste = gorunum === "liste";
  // Kartlar aynı çizgide biter: kısa kalan uzar. Takvimde sağ sütunun altında,
  // listede hafta ve plan satırının altında tam genişliktedir.
  const altKartlar = (
    <div className="@container flex flex-1 flex-col">
      <div className="grid flex-1 gap-4 @xl:grid-cols-2">
        <KatilimOzetiKarti
          turlar={turKatilimlari(ayinkiler, simdi)}
          ozetler={ozetler}
          sprintli={sprintli}
        />
        <EkipKirilimiKarti
          ozetler={ozetler}
          ekipAdlari={sprintli ? ekipAdlari : ornekEkipAdi}
          sprintli={sprintli}
        />
      </div>
    </div>
  );

  // Sprintsiz programlarda içerik kısadır (haftada iki etkinlik): takvimde
  // kartlar iki sıraya yayılır, boşluk kalmaz. Üstte takvim ile haftalık
  // katılım ve özet, altta plan ile ekip kırılımı aynı çizgide biter.
  const ikiSira = !sprintli && !liste;
  const genisEkipKarti = (
    <EkipKirilimiKarti
      ozetler={ozetler}
      ekipAdlari={ornekEkipAdi}
      sprintli={false}
      genis
    />
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {programFiltresi}
        <KayanSecim
          as="div"
          role="group"
          aria-label="Görünüm"
          className="ml-auto inline-flex w-fit items-center gap-1 bg-muted p-1"
        >
          {(
            [
              ["takvim", "Takvim"],
              ["liste", "Liste"],
            ] as const
          ).map(([anahtar, ad]) => (
            <button
              key={anahtar}
              type="button"
              aria-pressed={gorunum === anahtar}
              onClick={() => setGorunum(anahtar)}
              className={`inline-flex h-8 items-center px-4 text-body-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
                gorunum === anahtar
                  ? "bg-secili font-semibold text-secili-yazi shadow-card"
                  : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
              }`}
            >
              {ad}
            </button>
          ))}
        </KayanSecim>
      </div>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[23rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] 2xl:grid-cols-[24rem_minmax(0,1fr)]">
        <section
          aria-label="Etkinlik takvimi"
          className={`${KUTU} flex min-w-0 flex-col gap-3 ${liste ? "lg:col-span-2" : "max-w-96"} ${ikiSira && !secili ? "lg:self-stretch" : ""}`}
        >
          <TakvimBasligi
            program={GELISIM_PROGRAMLARI.find((p) => p.kod === program)!.ad}
            ay={ay}
            aySec={setAy}
          />

          {gorunum === "takvim" ? (
            <TakvimKareleri
              ay={ay}
              etkinlikler={ayinkiler}
              simdi={simdi}
              bugun={bugun}
              seciliGun={secili?.gun ?? null}
              gunSec={(gun) =>
                setSeciliId((id) => {
                  // Günün etkinlikleri sırayla açılır; sonuncudan sonra kapanır.
                  const gunun = ayinkiler
                    .filter((e) => e.gun === gun)
                    .sort(etkinlikSirasi);
                  const i = gunun.findIndex((e) => e.id === id);
                  return i === -1
                    ? (gunun[0]?.id ?? null)
                    : (gunun[i + 1]?.id ?? null);
                })
              }
            />
          ) : (
            <AyListesi
              key={ay}
              etkinlikler={ayinkiler}
              simdi={simdi}
              seciliId={secili?.id ?? null}
              sec={setSeciliId}
            />
          )}
        </section>

        <div
          className={`flex min-w-0 flex-col gap-4 lg:col-start-2 lg:self-stretch ${
            liste
              ? "lg:row-start-2"
              : ikiSira && !secili
                ? "lg:row-start-1"
                : "lg:row-span-2 lg:row-start-1"
          }`}
        >
          {secili && (
            <EtkinlikDetayi
              etkinlik={secili}
              simdi={simdi}
              kapat={() => setSeciliId(null)}
              sayilar={<KatilimDetayi etkinlik={secili} simdi={simdi} />}
              adListeleri={
                // Örnek etkinliğin ad listesi yok.
                ornekler.some((e) => e.id === secili.id) ? undefined : (
                  <AdListeleriPaneli key={secili.id} etkinlikId={secili.id} />
                )
              }
              uyarilar={
                acikUyarilar && (
                  <AcikUyarilar uyarilar={acikUyarilar[secili.id] ?? []} />
                )
              }
            />
          )}

          <div className={liste ? "grid flex-1" : "grid"}>
            <HaftaKarti {...hafta} />
          </div>
          {ikiSira ? (
            <>
              <KatilimOzetiKarti
                turlar={turKatilimlari(ayinkiler, simdi)}
                ozetler={ozetler}
                sprintli={false}
                genis
              />
              {/* Etkinlik ayrıntısı açıkken sağ sütun iki sırayı da kaplar. */}
              {secili && genisEkipKarti}
            </>
          ) : (
            !liste && altKartlar
          )}
        </div>
        {ikiSira && !secili && (
          <div className="grid min-w-0 lg:col-start-2 lg:row-start-2 lg:self-stretch">
            {genisEkipKarti}
          </div>
        )}

        {/* Etkinlik ayrıntısı açıkken sağ sütun çok uzar; plan kartı uzamaz. */}
        <div
          className={`grid min-w-0 lg:col-start-1 lg:row-start-2 ${secili ? "" : "lg:self-stretch"}`}
        >
          <PlanKarti ozet={plan} not={planNotu} />
        </div>

        {liste && (
          <div className="grid min-w-0 lg:col-span-2">{altKartlar}</div>
        )}
      </div>
    </div>
  );
}
