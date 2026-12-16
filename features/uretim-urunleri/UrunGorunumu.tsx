"use client";

import Link from "next/link";
import { useState } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { GosterSatiri } from "@/components/GosterSatiri";
import { LISTE_BASLIGI, SecimSatiri } from "@/components/SecimSatiri";
import { Ikon } from "@/components/Ikon";
import { KatlanirTekliSecim } from "@/components/TekliSecimListesi";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { URUN_DURUMLARI, type UrunDurumu } from "@/lib/marketplace-urunleri";

import { urunDetayiAdresi } from "./olgunluk-gecmisi";
import {
  filtrele,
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

const KART =
  "kart border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

const BASLIK =
  "border-b-0 px-3 py-2.5 text-left font-heading text-heading-sm whitespace-nowrap text-foreground";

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
          <h2
            id="olgunluk-dagilimi"
            className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:bg-baslik-cizgi"
          >
            Olgunluk dağılımı
          </h2>
          <p
            className="bg-muted px-3 py-1 text-body-sm text-muted-foreground"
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
                  className={`kart flex w-full flex-col items-start gap-2 border p-3.5 text-left shadow-card transition-[translate,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none ${
                    secili
                      ? "border-primary bg-nav-active"
                      : "border-border bg-card hover:bg-muted"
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
        {dagilim.seviyesiz > 0 && (
          <p className="w-fit text-body-sm text-foreground nokta-warning">
            Olgunluk seviyesi belirtilmemiş {dagilim.seviyesiz} ürün dört
            seviyenin hiçbirinde sayılmadı.
          </p>
        )}
      </section>

      <section className={KART}>
        {/* Ayrıntılı filtreler "Filtrele" ile açılan kutuda. */}
        <AcilirFiltre
          sol={
            <h2 className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:bg-baslik-cizgi">
              Filtreler
            </h2>
          }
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
      </section>

      <section
        aria-label="Ürün listesi"
        className={`flex flex-col gap-3 ${KART}`}
      >
        {suzulmus.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            {M.filtreyeUyanYok}
          </p>
        ) : (
          <UrunTablosu urunler={suzulmus} />
        )}
      </section>
    </div>
  );
}

const BASLIKLAR = [
  "Ürün",
  "Ekip üyeleri",
  "Sprint",
  "Olgunluk",
  "Kaynak",
  "İlk yayın",
  "Yayın durumu",
] as const;

function UrunTablosu({ urunler }: { urunler: readonly UrunSatiri[] }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-0 text-left text-body-md">
        <caption className="sr-only">
          Ürünler, ilk yayın tarihine göre yeniden eskiye
        </caption>
        <thead>
          <tr className="bg-krem">
            {BASLIKLAR.map((b) => (
              <th key={b} scope="col" className={BASLIK}>
                {b}
                {b === "İlk yayın" && (
                  <span className="sr-only"> (sıralı)</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {urunler.map((u, i) => (
            <tr
              key={u.id}
              style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
              className={`${SATIR} align-top motion-safe:animate-belir [&>*]:border-b [&>*]:border-border [&>*]:px-3 [&>*]:py-3`}
            >
              <th scope="row" className={`text-left font-normal ${ILK_HUCRE}`}>
                <span
                  className={`flex flex-col items-start gap-1 ${ILK_HUCRE_ICERIK}`}
                >
                  {u.baglanti ? (
                    <a
                      href={u.baglanti}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-foreground underline decoration-gri-dolgu underline-offset-4 hover:decoration-2"
                    >
                      {u.ad}
                      <span className="sr-only">
                        {" "}
                        (Marketplace, yeni sekmede)
                      </span>
                    </a>
                  ) : (
                    <span className="font-medium text-foreground">{u.ad}</span>
                  )}
                  <Link
                    prefetch={false}
                    href={urunDetayiAdresi(u.id)}
                    className="inline-flex items-center gap-1 text-body-sm text-muted-foreground underline-offset-4 transition-colors duration-200 hover:text-foreground hover:underline motion-reduce:transition-none"
                  >
                    Olgunluk geçmişi
                    <span className="sr-only">: {u.ad}</span>
                    <Ikon ad="ok" className="size-3.5" />
                  </Link>
                  {u.gecmisDonem && (
                    <span className="bg-muted px-2.5 py-0.5 text-body-sm text-foreground">
                      {M.gecmisDonem}
                    </span>
                  )}
                </span>
              </th>
              <td>
                {u.uyeler.length === 0 ? (
                  <span className="text-muted-foreground">{M.uyeYok}</span>
                ) : (
                  <ul className="flex flex-col">
                    {u.uyeler.map((ad, i) => (
                      <li
                        key={`${ad}-${i}`}
                        className={
                          ad === M.eslesmedi
                            ? "text-muted-foreground"
                            : undefined
                        }
                      >
                        {ad}
                      </li>
                    ))}
                  </ul>
                )}
              </td>
              <td className="whitespace-nowrap">
                {u.sprint.durum === "eslesti" ? (
                  u.sprint.ad
                ) : u.sprint.durum === "eslesmedi" ? (
                  <span className="text-muted-foreground">{M.eslesmedi}</span>
                ) : (
                  <span className="sr-only">Sprint yok</span>
                )}
              </td>
              <td className="whitespace-nowrap">{u.olgunlukAdi}</td>
              <td className="whitespace-nowrap">{u.kaynakAdi}</td>
              <td className="whitespace-nowrap tabular-nums">
                {u.ilkYayinMetni}
              </td>
              <td className="whitespace-nowrap">{u.durumAdi}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
