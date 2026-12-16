"use client";

import { useEffect, useState, type ReactNode } from "react";

import { KayanSecim } from "@/components/KayanSecim";
import { AcikUyarilar } from "@/components/AcikUyarilar";
import { AcilirFiltre } from "@/components/AcilirFiltre";
import { istanbulGunu } from "@/lib/devam";
import {
  DUSUK_KATILIM_ESIGI,
  dusukKatilimli,
  OZET_METINLERI,
} from "@/lib/etkinlik-katilim-ozeti";
import type { OkunanUyari } from "@/lib/uyari-kayit";

import { AdListeleriPaneli } from "./AdListeleriPaneli";
import { EtkinlikDetayi } from "./EtkinlikDetayi";
import { EtkinlikFiltreleri, SeciliFiltreler } from "./EtkinlikFiltreleri";
import { EtkinlikListesi } from "./EtkinlikListesi";
import {
  ayKaydir,
  aySec,
  ETKINLIK_EKRANI_METINLERI as M,
  filtreCipleri,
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
  acikUyarilar,
}: {
  etkinlikler: readonly EkranEtkinligi[];
  sprintler: readonly SprintSecenegi[];
  /** Ekip kimliği → ad; ekip kırılımı için (E10-T05). */
  ekipAdlari?: Readonly<Record<string, string>>;
  /** Sunucunun okuma anı (ISO); ilk çizim sunucuyla aynı olsun. */
  simdiIlk: string;
  /** T10.4: plan özeti alanındaki "Düşük katılımlı etkinlik" sayısı. */
  planOzetiEki?: ReactNode;
  /** E7-T05: etkinlik kimliği → açık uyarılar; uyarı izni yoksa verilmez. */
  acikUyarilar?: Readonly<Record<string, readonly OkunanUyari[]>>;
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
    <div className="flex flex-col gap-5">
      <section
        aria-label="Plan özeti"
        aria-live="polite"
        className="flex flex-wrap items-stretch gap-3"
      >
        <OzetKarti sira={0} etiket="Planlanan" deger={String(ozet.planlanan)} />
        <OzetKarti
          sira={1}
          etiket="Gerçekleşen"
          deger={String(ozet.gerceklesen)}
        />
        {ozet.uyumYuzdesi !== null && (
          <OzetKarti
            sira={2}
            etiket="Plan uyumu"
            deger={`%${ozet.uyumYuzdesi}`}
          />
        )}
        <button
          type="button"
          aria-pressed={sadeceDusuk}
          onClick={() => setSadeceDusuk((d) => !d)}
          style={{ animationDelay: "180ms" }}
          className={`flex min-w-40 flex-col items-start gap-2 rounded-2xl border p-3.5 text-left shadow-card transition-[translate,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-safe:animate-belir motion-reduce:transition-none ${
            sadeceDusuk
              ? "border-primary bg-nav-active"
              : "border-border bg-card hover:bg-muted"
          }`}
        >
          <span className="rounded-full bg-warning-subtle px-2.5 py-0.5 font-heading text-heading-sm text-foreground nokta-warning">
            {OZET_METINLERI.dusukKatilimli}
          </span>
          <span className="font-heading text-heading-lg text-foreground tabular-nums">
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

      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
        {/* Ayrıntılı filtreler "Filtrele" ile açılan kutuda; seçili
            filtrelerin çipleri her zaman görünür. */}
        <AcilirFiltre
          sol={
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary">
                Filtreler
              </h2>
              <SeciliFiltreler
                filtre={filtre}
                sprintler={sprintler}
                bugun={bugun}
                degisti={setFiltre}
              />
            </div>
          }
          etkinSayisi={filtreCipleri(filtre, sprintler, bugun).length}
        >
          <EtkinlikFiltreleri
            filtre={filtre}
            sprintler={sprintler}
            bugun={bugun}
            degisti={setFiltre}
          />
        </AcilirFiltre>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <KayanSecim
          as="div"
          role="group"
          aria-label="Görünüm"
          className="ml-auto inline-flex w-fit items-center gap-1 rounded-full bg-muted p-1"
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
              className={`inline-flex h-8 items-center rounded-full px-4 text-body-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
                gorunum === anahtar
                  ? "bg-card font-semibold text-foreground shadow-card"
                  : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
              }`}
            >
              {ad}
            </button>
          ))}
        </KayanSecim>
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
          className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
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
            uyarilar={
              acikUyarilar && (
                <AcikUyarilar uyarilar={acikUyarilar[secili.id] ?? []} />
              )
            }
          />
        )}
      </div>
    </div>
  );
}

// SayacKarti ile aynı görünüm; <dl> dışında (yanında düğme var) kullanıldığı
// için dt/dd yerine span.
function OzetKarti({
  sira,
  etiket,
  deger,
}: {
  sira: number;
  etiket: string;
  deger: string;
}) {
  return (
    <div
      style={{ animationDelay: `${sira * 60}ms` }}
      className="relative isolate flex min-w-36 flex-col items-start gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-card transition-[translate,box-shadow] duration-200 ease-out before:absolute before:inset-0 before:-z-10 before:rounded-2xl before:bg-linear-to-br before:from-brand/5 before:to-brand/25 before:opacity-0 before:transition-opacity before:duration-200 before:ease-out hover:-translate-y-0.5 hover:shadow-md hover:before:opacity-100 motion-safe:animate-belir motion-reduce:transition-none motion-reduce:before:transition-none"
    >
      <span className="rounded-full bg-brand px-2.5 py-0.5 font-heading text-heading-sm text-primary-foreground">
        {etiket}
      </span>
      <span className="font-heading text-heading-lg text-foreground tabular-nums">
        {deger}
      </span>
    </div>
  );
}
