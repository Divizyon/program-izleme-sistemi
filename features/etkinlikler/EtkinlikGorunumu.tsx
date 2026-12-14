"use client";

import { useEffect, useState, type ReactNode } from "react";

import { istanbulGunu } from "@/lib/devam";
import {
  DUSUK_KATILIM_ESIGI,
  dusukKatilimli,
  OZET_METINLERI,
} from "@/lib/etkinlik-katilim-ozeti";

import { AdListeleriPaneli } from "./AdListeleriPaneli";
import { EtkinlikDetayi } from "./EtkinlikDetayi";
import { EtkinlikFiltreleri, SeciliFiltreler } from "./EtkinlikFiltreleri";
import { EtkinlikListesi } from "./EtkinlikListesi";
import {
  ayKaydir,
  aySec,
  ETKINLIK_EKRANI_METINLERI as M,
  filtrele,
  ozetEtkinligi,
  planOzeti,
  varsayilanFiltre,
  type EkranEtkinligi,
  type EtkinlikFiltresi,
  type SprintSecenegi,
} from "./etkinlikler";
import { EtkinlikTakvimi } from "./EtkinlikTakvimi";
import { KatilimOzeti } from "./KatilimOzeti";
import { KatilimDetayi, KatilimHucresi } from "./KatilimSayilari";

type Gorunum = "liste" | "takvim";

/** Durumlar dakikada bir yeniden hesaplanır: 22.00'de biten etkinlik 22.01'de Gerçekleşti olur. */
const SAAT_ARALIGI_MS = 60_000;

/**
 * Etkinlikler ekranının istemci kısmı (T10.2). Filtre, görünüm (Liste /
 * Takvim) ve seçili etkinlik burada tutulur; iki görünüm ve plan özeti aynı
 * süzülmüş listeden çizilir, bu yüzden görünüm değişince filtre ve sayılar
 * aynı kalır. "Yenile"de sunucu yeni veri gönderir, bu durum korunur.
 */
export function EtkinlikGorunumu({
  etkinlikler,
  sprintler,
  ekipAdlari = {},
  simdiIlk,
  planOzetiEki,
}: {
  etkinlikler: readonly EkranEtkinligi[];
  sprintler: readonly SprintSecenegi[];
  /** Ekip kimliği → ad; ekip kırılımı için (E10-T05). */
  ekipAdlari?: Readonly<Record<string, string>>;
  /** Sunucunun okuma anı (ISO); ilk çizim sunucuyla aynı olsun. */
  simdiIlk: string;
  /** T10.4: plan özeti alanındaki "Düşük katılımlı etkinlik" sayısı. */
  planOzetiEki?: ReactNode;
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

  const [filtre, setFiltre] = useState<EtkinlikFiltresi>(() =>
    varsayilanFiltre(istanbulGunu(new Date(simdiIlk))),
  );
  const [gorunum, setGorunum] = useState<Gorunum>("liste");
  const [seciliId, setSeciliId] = useState<string | null>(null);

  // "Düşük katılımlı etkinlik" kartına basılınca liste yalnızca bu
  // etkinliklere daralır (E10-T05); sayılar ve özet filtrenin tamamından.
  const [sadeceDusuk, setSadeceDusuk] = useState(false);

  const suzulmus = filtrele(etkinlikler, filtre, simdi);
  const ozet = planOzeti(suzulmus, simdi);
  const ozetler = suzulmus.map((e) => ozetEtkinligi(e, simdi));
  const dusukIdler = new Set(
    ozetler.filter((o) => dusukKatilimli(o)).map((o) => o.id),
  );
  const gosterilen = sadeceDusuk
    ? suzulmus.filter((e) => dusukIdler.has(e.id))
    : suzulmus;
  const secili = gosterilen.find((e) => e.id === seciliId) ?? null;
  const ay = ayKaydir(filtre.baslangic, 0);

  const ayDegistir = (yon: -1 | 1 | "bugun") =>
    setFiltre(aySec(filtre, yon === "bugun" ? bugun : ayKaydir(ay, yon)));

  if (etkinlikler.length === 0) {
    return <p className="text-body-md text-muted-foreground">{M.henuzYok}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Plan özeti"
        aria-live="polite"
        className="flex flex-wrap gap-4"
      >
        <OzetKarti etiket="Planlanan" deger={String(ozet.planlanan)} />
        <OzetKarti etiket="Gerçekleşen" deger={String(ozet.gerceklesen)} />
        {ozet.uyumYuzdesi !== null && (
          <OzetKarti etiket="Plan uyumu" deger={`%${ozet.uyumYuzdesi}`} />
        )}
        <button
          type="button"
          aria-pressed={sadeceDusuk}
          onClick={() => setSadeceDusuk((d) => !d)}
          className={`flex min-w-36 flex-col gap-1 rounded-md border p-4 text-left shadow-card hover:bg-muted ${
            sadeceDusuk
              ? "border-primary bg-nav-active"
              : "border-border bg-card"
          }`}
        >
          <span className="text-label text-muted-foreground">
            {OZET_METINLERI.dusukKatilimli}
          </span>
          <span className="font-heading text-display tabular-nums">
            {dusukIdler.size}
          </span>
          <span className="text-body-sm text-muted-foreground">
            {sadeceDusuk ? "Tümünü göster" : "Yalnızca bunları göster"}
          </span>
        </button>
        {planOzetiEki}
        <p className="self-end text-body-sm text-muted-foreground">
          {OZET_METINLERI.esik(DUSUK_KATILIM_ESIGI)}
        </p>
      </section>

      <KatilimOzeti etkinlikler={ozetler} ekipAdlari={ekipAdlari} />

      <section className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
        <h2 className="sr-only">Filtreler</h2>
        <EtkinlikFiltreleri
          filtre={filtre}
          sprintler={sprintler}
          bugun={bugun}
          degisti={setFiltre}
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SeciliFiltreler
          filtre={filtre}
          sprintler={sprintler}
          bugun={bugun}
          degisti={setFiltre}
        />
        <div
          role="group"
          aria-label="Görünüm"
          className="ml-auto inline-flex w-fit items-center gap-1 rounded-md border border-border bg-card p-1"
        >
          {(
            [
              ["liste", "Liste"],
              ["takvim", "Takvim"],
            ] as const
          ).map(([anahtar, ad]) => (
            <button
              key={anahtar}
              type="button"
              aria-pressed={gorunum === anahtar}
              onClick={() => setGorunum(anahtar)}
              className={
                gorunum === anahtar
                  ? "rounded-sm bg-nav-active px-3 py-1.5 text-body-md font-semibold text-foreground"
                  : "rounded-sm px-3 py-1.5 text-body-md text-muted-foreground hover:bg-muted hover:text-foreground"
              }
            >
              {ad}
            </button>
          ))}
        </div>
      </div>

      {/* Detay sütunu yalnızca bir etkinlik seçiliyken açılır; kapalıyken
          22rem ayrılırsa 1280 px'te liste kartı sabit sütunlardan dar kalıyor
          (#188 QA, Selçuk). */}
      <div
        className={`grid items-start gap-4 ${secili ? "lg:grid-cols-[1fr_22rem]" : ""}`}
      >
        <section
          aria-label={
            gorunum === "liste" ? "Etkinlik listesi" : "Etkinlik takvimi"
          }
          className="flex min-w-0 flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card"
        >
          {gorunum === "takvim" ? (
            <EtkinlikTakvimi
              ay={ay}
              etkinlikler={gosterilen}
              simdi={simdi}
              bugun={bugun}
              seciliId={secili?.id ?? null}
              sec={setSeciliId}
              ayDegistir={ayDegistir}
            />
          ) : gosterilen.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              {M.filtreyeUyanYok}
            </p>
          ) : (
            <EtkinlikListesi
              etkinlikler={gosterilen}
              simdi={simdi}
              bugun={bugun}
              seciliId={secili?.id ?? null}
              sec={setSeciliId}
              satirEki={(e) => <KatilimHucresi etkinlik={e} simdi={simdi} />}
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
          />
        )}
      </div>
    </div>
  );
}

function OzetKarti({ etiket, deger }: { etiket: string; deger: string }) {
  return (
    <div className="flex min-w-36 flex-col gap-1 rounded-md border border-border bg-card p-4 shadow-card">
      <span className="text-label text-muted-foreground">{etiket}</span>
      <span className="font-heading text-display tabular-nums">{deger}</span>
    </div>
  );
}
