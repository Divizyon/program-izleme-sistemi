"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { AcikUyarilar } from "@/components/AcikUyarilar";
import { AcilirSecim } from "@/components/AcilirSecim";
import { BOLUM_BASLIGI, DUGME_BIRINCIL, KUTU } from "@/components/gorunum";
import { Ikon } from "@/components/Ikon";
import { KayanSecim } from "@/components/KayanSecim";
import { istanbulGunu } from "@/lib/devam";
import {
  etkinliginProgrami,
  GELISIM_PROGRAMLARI,
  type GelisimProgramiKodu,
  VARSAYILAN_GELISIM_PROGRAMI,
} from "@/lib/gelisim-programlari";
import type { OkunanUyari } from "@/lib/uyari-kayit";
import { formatGun } from "@/lib/tarih";

import { AdListeleriPaneli } from "./AdListeleriPaneli";
import { AyListesi } from "./AyListesi";
import { EtkinlikDetayi } from "./EtkinlikDetayi";
import {
  ayBasligi,
  ayinEtkinlikleri,
  ayKaydir,
  ETKINLIK_EKRANI_METINLERI as M,
  etkinlikSirasi,
  haftaninEtkinlikleri,
  ozetEtkinligi,
  planOzeti,
  turKatilimlari,
  type EkranEtkinligi,
} from "./etkinlikler";
import { TakvimKareleri } from "./TakvimKareleri";
import { HaftaKarti } from "./HaftaKarti";
import { KatilimDetayi } from "./KatilimSayilari";
import { EkipKirilimiKarti, KatilimOzetiKarti, PlanKarti } from "./V1Kartlari";

type Gorunum = "takvim" | "liste";

/** Durumlar dakikada bir yeniden hesaplanır: 22.00'de biten etkinlik 22.01'de Gerçekleşti olur. */
const SAAT_ARALIGI_MS = 60_000;

const OK =
  "inline-flex size-10 items-center justify-center border border-border bg-card text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";
const IKINCIL =
  "inline-flex h-10 items-center justify-center border border-border bg-card px-4 text-body-md font-medium text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";

/**
 * Etkinlikler V1 (z8r3fedvdj; tasarım: Program İzleme navigasyonu ·
 * Etkinlikler). Solda ay takvimi ya da liste ve bu haftanın etkinlikleri;
 * sağda gösterilen ayın planlanan/gerçekleşen, tür başına katılım ve sprint
 * etkinliklerinde ekip kırılımı. Sağ sütun gösterilen aya göre değişir.
 * "İçe aktar" mevcut Luma CSV formunu pencerede açar (E10-T06).
 */
export function EtkinlikGorunumu({
  etkinlikler: tumEtkinlikler,
  ekipAdlari = {},
  simdiIlk,
  acikUyarilar,
  iceAktarFormu,
}: {
  etkinlikler: readonly EkranEtkinligi[];
  /** Ekip kimliği → ad; ekip kırılımı için (E10-T05). */
  ekipAdlari?: Readonly<Record<string, string>>;
  /** Sunucunun okuma anı (ISO); ilk çizim sunucuyla aynı olsun. */
  simdiIlk: string;
  /** E7-T05: etkinlik kimliği → açık uyarılar; uyarı izni yoksa verilmez. */
  acikUyarilar?: Readonly<Record<string, readonly OkunanUyari[]>>;
  /** Luma CSV içe aktarma formu (E10-T06); pencerede açılır. */
  iceAktarFormu: ReactNode;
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
  const pencere = useRef<HTMLDialogElement>(null);

  // Program filtresi (Sıla Ergezen, 22 Ara): ekran seçili programın
  // etkinlikleriyle çizilir. Program değişince açık etkinlik kapanır.
  const [program, setProgram] = useState<GelisimProgramiKodu>(
    VARSAYILAN_GELISIM_PROGRAMI,
  );
  const etkinlikler = tumEtkinlikler.filter(
    (e) => etkinliginProgrami(e) === program,
  );
  const programSecenekleri = GELISIM_PROGRAMLARI.map((p) => ({
    deger: p.kod,
    etiket: p.ad,
    not: `${tumEtkinlikler.filter((e) => etkinliginProgrami(e) === p.kod).length} etkinlik`,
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
  const hafta = haftaninEtkinlikleri(etkinlikler, bugun, simdi);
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

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {programFiltresi}
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <section
            aria-label="Etkinlik takvimi"
            className={`${KUTU} flex min-w-0 flex-col gap-3`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <h2 className={`${BOLUM_BASLIGI} min-w-44`} aria-live="polite">
                {ayBasligi(ay)}
              </h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  className={OK}
                  aria-label="Önceki ay"
                  onClick={() => setAy(ayKaydir(ay, -1))}
                >
                  <span className="rotate-180">
                    <Ikon ad="ok" className="size-4" />
                  </span>
                </button>
                <button
                  type="button"
                  className={OK}
                  aria-label="Sonraki ay"
                  onClick={() => setAy(ayKaydir(ay, 1))}
                >
                  <Ikon ad="ok" className="size-4" />
                </button>
              </div>
              <button
                type="button"
                className={IKINCIL}
                onClick={() => setAy(buAy)}
              >
                Bugün
              </button>
              <span className="flex-1" />
              <KayanSecim
                as="div"
                role="group"
                aria-label="Görünüm"
                className="inline-flex w-fit items-center gap-1 bg-muted p-1"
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
              <button
                type="button"
                aria-haspopup="dialog"
                className={DUGME_BIRINCIL}
                onClick={() => pencere.current?.showModal()}
              >
                <Ikon ad="asagi" className="size-4" />
                İçe aktar
              </button>
            </div>

            {gorunum === "takvim" ? (
              <>
                <TakvimKareleri
                  ay={ay}
                  etkinlikler={ayinkiler}
                  simdi={simdi}
                  bugun={bugun}
                  seciliGun={secili?.gun ?? null}
                  boyut="buyuk"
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
              </>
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

          {secili && (
            <EtkinlikDetayi
              etkinlik={secili}
              simdi={simdi}
              kapat={() => setSeciliId(null)}
              sayilar={<KatilimDetayi etkinlik={secili} simdi={simdi} />}
              adListeleri={
                <AdListeleriPaneli key={secili.id} etkinlikId={secili.id} />
              }
              uyarilar={
                acikUyarilar && (
                  <AcikUyarilar uyarilar={acikUyarilar[secili.id] ?? []} />
                )
              }
            />
          )}

          <HaftaKarti {...hafta} />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <PlanKarti ozet={plan} not={planNotu} />
          <KatilimOzetiKarti
            turlar={turKatilimlari(ayinkiler, simdi)}
            ozetler={ozetler}
          />
          <EkipKirilimiKarti ozetler={ozetler} ekipAdlari={ekipAdlari} />
        </div>

        <dialog
          ref={pencere}
          aria-label="Etkinliği içe aktar"
          // Dışına (karartılmış alana) tıklanınca kapanır; Esc tarayıcıdan.
          onClick={(e) => {
            if (e.target === e.currentTarget) pencere.current?.close();
          }}
          className="m-auto w-full max-w-lg overflow-visible bg-transparent p-0 backdrop:bg-foreground/50"
        >
          <div className="relative">
            {iceAktarFormu}
            <button
              type="button"
              aria-label="Kapat"
              className={`${OK} absolute top-3 right-3`}
              onClick={() => pencere.current?.close()}
            >
              <Ikon ad="kapat" className="size-4" />
            </button>
          </div>
        </dialog>
      </div>
    </div>
  );
}
