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
import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";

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
  solEki,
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
  /** Özet sırasının en solundaki kutu (Luma içe aktarma; deneme/ui-ux). */
  solEki?: ReactNode;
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
    return (
      <div className="flex flex-wrap items-start gap-5">
        {solEki}
        <p className="text-body-md text-muted-foreground">{M.henuzYok}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Plan özeti (solda) ve Katılım özeti (sağda) yan yana
          (deneme/ui-ux, 16 Aralık). */}
      {/* Üç sütun ekranın enini doldurur, İçe aktar biraz geniş; alt
          kenarlar eşit (grid satırı uzar, kutular h-full). */}
      <div className="grid items-stretch gap-5 lg:grid-cols-[1.3fr_1fr_1fr]">
        {solEki}
        <section
          aria-label="Plan özeti"
          aria-live="polite"
          className="flex flex-col gap-3"
        >
          <PlanOzetiKutusu
            ogeler={[
              { etiket: "Planlanan", deger: String(ozet.planlanan) },
              { etiket: "Gerçekleşen", deger: String(ozet.gerceklesen) },
              ...(ozet.uyumYuzdesi !== null
                ? [{ etiket: "Plan uyumu", deger: `%${ozet.uyumYuzdesi}` }]
                : []),
            ]}
          />
          <button
            type="button"
            aria-pressed={sadeceDusuk}
            onClick={() => setSadeceDusuk((d) => !d)}
            style={{ animationDelay: "180ms" }}
            className={`kart flex w-full flex-col items-start gap-2 border p-3.5 text-left shadow-card transition-[translate,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-safe:animate-belir motion-reduce:transition-none ${
              sadeceDusuk
                ? "border-secili bg-secili text-secili-yazi [&_span]:text-secili-yazi"
                : "border-border bg-card hover:bg-muted"
            }`}
          >
            <span className="font-heading text-heading-sm text-foreground nokta-warning">
              {OZET_METINLERI.dusukKatilimli}
            </span>
            <span className="font-heading text-heading-lg text-foreground tabular-nums">
              {dusukIdler.size}
            </span>
            <span className="text-body-sm text-muted-foreground">
              {sadeceDusuk ? "Tümünü göster" : "Yalnızca bunları göster"}
            </span>
            <span className="text-body-sm text-muted-foreground">
              {OZET_METINLERI.esik(DUSUK_KATILIM_ESIGI)}
            </span>
          </button>
          {planOzetiEki}
        </section>

        <KatilimOzeti etkinlikler={ozetler} ekipAdlari={ekipAdlari} />
      </div>

      {/* Ayrıntılı filtreler "Filtrele" ile açılan kutuda; seçili
          filtrelerin çipleri her zaman görünür. Ayrı "Filtreler" kutusu ve
          başlığı yok, düğme yeter (deneme/ui-ux, 16 Aralık). */}
      <div aria-label="Filtreler" role="region">
        <AcilirFiltre
          sol={
            <div className="flex flex-wrap items-center gap-3">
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
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <KayanSecim
          as="div"
          role="group"
          aria-label="Görünüm"
          className="ml-auto inline-flex w-fit items-center gap-1 bg-muted p-1"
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
          className={`${KUTU} flex min-w-0 flex-col gap-3`}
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
// Planlanan, Gerçekleşen ve Plan uyumu tek kutuda madde madde; Katılım
// özetiyle aynı görünüm (deneme/ui-ux, 16 Aralık).
function PlanOzetiKutusu({
  ogeler,
}: {
  ogeler: { etiket: string; deger: string }[];
}) {
  return (
    <div className={`${KUTU} flex w-full flex-1 flex-col gap-3`}>
      <h2 className={BOLUM_BASLIGI}>Plan özeti</h2>
      <dl className="flex flex-col">
        {ogeler.map((o) => (
          <div
            key={o.etiket}
            className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 last:border-b-0"
          >
            <dt className="flex items-center gap-2.5 text-body-md text-foreground before:size-1.5 before:shrink-0 before:rounded-full before:bg-baslik-cizgi">
              {o.etiket}
            </dt>
            <dd className="font-heading text-heading-md font-bold text-foreground tabular-nums">
              {o.deger}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
