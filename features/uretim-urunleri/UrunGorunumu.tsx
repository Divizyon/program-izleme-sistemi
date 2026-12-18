"use client";

import Link from "next/link";
import { useState } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { CubukGrafik } from "@/components/CubukGrafik";
import { GosterSatiri } from "@/components/GosterSatiri";
import { LISTE_BASLIGI, SecimSatiri } from "@/components/SecimSatiri";
import { Ikon } from "@/components/Ikon";
import { KatlanirTekliSecim } from "@/components/TekliSecimListesi";
import { URUN_DURUMLARI, type UrunDurumu } from "@/lib/marketplace-urunleri";

import { GorselGezgini } from "./GorselGezgini";
import { urunDetayiAdresi } from "./olgunluk-gecmisi";
import {
  filtrele,
  kartAltYazisi,
  OLGUNLUK_SEVIYELERI,
  olgunlukDagilimi,
  seviyeSec,
  sprintEtiketi,
  sprintSecenekleri,
  URETIM_METINLERI as M,
  VARSAYILAN_FILTRE,
  type OlgunlukSeviyesi,
  type SprintBilgisi,
  type UrunFiltresi,
  type UrunSatiri,
} from "./urunler";
import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";

import { KART_IZGARASI, SEVIYE_KARTI } from "./gorunum";

const KART = KUTU;

const DURUM_SECENEKLERI = Object.entries(URUN_DURUMLARI) as [
  UrunDurumu,
  string,
][];

function degistir<T>(liste: readonly T[], deger: T): T[] {
  return liste.includes(deger)
    ? liste.filter((d) => d !== deger)
    : [...liste, deger];
}

/**
 * Üretim görünümü: olgunluk dağılımı ve ürün listesi (E4-T04). Filtre
 * istemcide uygulanır; dağılım ve liste aynı süzülmüş listeden çizilir.
 * Seviye sayısına tıklayınca liste o seviyeye süzülür.
 */
export function UrunGorunumu({
  urunler,
  sprintler,
}: {
  urunler: readonly UrunSatiri[];
  sprintler: readonly SprintBilgisi[];
}) {
  const [filtre, setFiltre] = useState<UrunFiltresi>(VARSAYILAN_FILTRE);
  const suzulmus = filtrele(urunler, filtre);
  const dagilim = olgunlukDagilimi(suzulmus);
  const sprintSecenek = sprintSecenekleri(urunler, sprintler);
  const varsayilanda =
    filtre.sprintId === null &&
    filtre.olgunluk === null &&
    filtre.durumlar.length === 1 &&
    filtre.durumlar[0] === "published";

  if (urunler.length === 0) {
    return <p className="text-body-md text-muted-foreground">{M.henuzYok}</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-labelledby="olgunluk-dagilimi"
        className={`flex flex-col gap-4 ${KART}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="olgunluk-dagilimi" className={BOLUM_BASLIGI}>
            Olgunluk dağılımı
          </h2>
          <p
            className="py-1 text-body-sm text-muted-foreground"
            aria-live="polite"
          >
            Sayılan ürün:{" "}
            <span className="font-semibold text-foreground tabular-nums">
              {dagilim.sayilan}
            </span>{" "}
            · Geçmiş dönem ürünleri sayılmaz.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {dagilim.seviyeler.map((s, sira) => {
            const secili = filtre.olgunluk === s.kod;
            return (
              <li
                key={s.kod}
                style={{ animationDelay: `${sira * 60}ms` }}
                className="motion-safe:animate-belir"
              >
                <button
                  type="button"
                  aria-pressed={secili}
                  onClick={() => setFiltre(seviyeSec(filtre, s.kod))}
                  aria-label={`${s.ad}: ${s.sayi} ürün. ${
                    secili ? "Süzmeyi kaldır" : "Listeyi bu seviyeye süz"
                  }`}
                  className={`${SEVIYE_KARTI} ${
                    secili
                      ? "border-secili bg-secili text-secili-yazi [&_span]:text-secili-yazi"
                      : "border-border bg-card hover:bg-uzerine"
                  }`}
                >
                  <span className="font-heading text-heading-sm text-muted-foreground">
                    {s.ad}
                  </span>
                  <span className="font-heading text-heading-lg text-foreground tabular-nums">
                    {s.sayi}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {/* 182: seviye kartlarıyla aynı sayılar; filtre değişince grafik de değişir. */}
        {
          <CubukGrafik
            ad="Olgunluk seviyesine göre ürün sayısı"
            seriler={["Ürün"]}
            satirlar={dagilim.seviyeler.map((s) => ({
              ad: s.ad,
              degerler: [s.sayi],
            }))}
            bicim={(d) => `${d} ürün`}
          />
        }
        {dagilim.seviyesiz > 0 && (
          <p className="w-fit text-body-sm text-foreground nokta-warning">
            Olgunluk seviyesi belirtilmemiş {dagilim.seviyesiz} ürün dört
            seviyenin hiçbirinde sayılmadı.
          </p>
        )}
      </section>

      {/* Ayrıntılı filtreler "Filtrele" ile açılan kutuda. Ayrı "Filtreler"
          kutusu ve başlığı yok, düğme yeter (deneme/ui-ux, 16 Aralık). */}
      <div role="region" aria-label="Filtreler">
        <AcilirFiltre
          sol={null}
          sag={
            !varsayilanda && (
              <button
                type="button"
                onClick={() => setFiltre(VARSAYILAN_FILTRE)}
                className="inline-flex h-9 items-center justify-center gap-1.5 border border-border bg-card px-3.5 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
              >
                Filtreleri temizle
              </button>
            )
          }
          etkinSayisi={
            (filtre.sprintId !== null ? 1 : 0) +
            (filtre.olgunluk !== null ? 1 : 0) +
            (filtre.durumlar.length === 1 && filtre.durumlar[0] === "published"
              ? 0
              : 1)
          }
        >
          {/* Filtre istemcide uygulanır; form yalnızca "Göster" içindir:
              katlanır listelerdeki seçimi okur, sayfa gitmez. */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const secim = new FormData(e.currentTarget);
              setFiltre({
                ...filtre,
                sprintId: String(secim.get("sprint") ?? "") || null,
                olgunluk: (String(secim.get("olgunluk") ?? "") ||
                  null) as OlgunlukSeviyesi | null,
              });
            }}
            className="flex flex-col gap-2 divide-y divide-border"
          >
            <fieldset className="flex flex-col pb-2">
              <legend className={LISTE_BASLIGI}>Yayın durumu</legend>
              {DURUM_SECENEKLERI.map(([kod, ad], i) => (
                <SecimSatiri
                  key={kod}
                  sira={i + 1}
                  checked={filtre.durumlar.includes(kod)}
                  onChange={() =>
                    setFiltre({
                      ...filtre,
                      durumlar: degistir(filtre.durumlar, kod),
                    })
                  }
                >
                  {ad}
                </SecimSatiri>
              ))}
            </fieldset>
            {/* Sprint ve olgunluk katlanır tikli listede; seçim "Göster"
                ile uygulanır. Anahtar, filtre dışarıdan değişince
                (seviye kartı, Filtreleri temizle) listeyi yeniden kurar. */}
            <KatlanirTekliSecim
              key={`sprint:${filtre.sprintId ?? ""}`}
              baslik="Sprint"
              ikon="takvim"
              sira={DURUM_SECENEKLERI.length + 1}
              name="sprint"
              secili={filtre.sprintId ?? ""}
              secenekler={[
                { deger: "", etiket: "Tüm sprintler" },
                ...sprintSecenek.map((s) => ({
                  deger: s.id,
                  etiket: sprintEtiketi(s),
                })),
              ]}
            />
            <KatlanirTekliSecim
              key={`olgunluk:${filtre.olgunluk ?? ""}`}
              baslik="Olgunluk seviyesi"
              ikon="sirala"
              sira={DURUM_SECENEKLERI.length + 2}
              name="olgunluk"
              secili={filtre.olgunluk ?? ""}
              secenekler={[
                { deger: "", etiket: "Tüm seviyeler" },
                ...OLGUNLUK_SEVIYELERI.map((s) => ({
                  deger: s.kod,
                  etiket: s.ad,
                })),
              ]}
            />
            <GosterSatiri />
          </form>
        </AcilirFiltre>
      </div>

      <section aria-label="Ürün listesi" className="flex flex-col gap-3">
        {suzulmus.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            {M.filtreyeUyanYok}
          </p>
        ) : (
          <UrunKartlari urunler={suzulmus} />
        )}
      </section>
    </div>
  );
}

/**
 * Ürün kartları (E4-T09): görseller, ad, "kategori · ekip adı" ve Marketplace
 * bağlantısı. Ad detay bağlantısıdır ve bütün kartı kaplar; görsel düğmeleri
 * ve Marketplace bağlantısı onun üstünde durur.
 */
function UrunKartlari({ urunler }: { urunler: readonly UrunSatiri[] }) {
  return (
    <ul
      aria-label="Ürünler, ilk yayın tarihine göre yeniden eskiye"
      className={KART_IZGARASI}
    >
      {urunler.map((u, i) => (
        <li
          key={u.id}
          style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
          className="kart relative flex flex-col overflow-hidden border border-border bg-card shadow-card transition-[translate,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-safe:animate-belir motion-reduce:transition-none"
        >
          <GorselGezgini ad={u.ad} gorseller={u.gorseller} />
          <div className="flex flex-1 flex-col gap-1.5 p-4">
            <Link
              prefetch={false}
              href={urunDetayiAdresi(u.id)}
              className="font-heading text-heading-sm text-foreground after:absolute after:inset-0 hover:underline"
            >
              {u.ad}
              <span className="sr-only">: ayrıntıyı aç</span>
            </Link>
            <p className="text-body-sm text-muted-foreground">
              {kartAltYazisi(u)}
            </p>
            {u.gecmisDonem && (
              <span className="w-fit bg-muted px-2.5 py-0.5 text-body-sm text-foreground">
                {M.gecmisDonem}
              </span>
            )}
            {u.baglanti && (
              <a
                href={u.baglanti}
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-10 mt-auto inline-flex w-fit items-center gap-1 pt-2 text-body-sm font-medium text-foreground underline decoration-gri-dolgu underline-offset-4 hover:decoration-2"
              >
                Marketplace sayfası
                <span className="sr-only"> (yeni sekmede): {u.ad}</span>
                <Ikon ad="ok" className="size-3.5" />
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
