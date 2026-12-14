"use client";

import Link from "next/link";
import { useState } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { Ikon } from "@/components/Ikon";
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

const ALAN =
  "h-10 rounded-full border border-border bg-card px-4 font-sans text-body-md text-foreground transition-colors duration-200 hover:bg-muted focus-visible:border-ring";

const ALAN_BASLIGI = "font-heading text-heading-sm text-foreground";

// Onay kutusu bir hap içinde; seçiliyken hap tonlanır.
const SECENEK =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-border bg-card ps-3 pe-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted has-checked:border-primary has-checked:bg-nav-active motion-reduce:transition-none";

const KART =
  "rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

const BASLIK =
  "border-b-0 px-3 py-2.5 text-left font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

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
            className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary"
          >
            Olgunluk dağılımı
          </h2>
          <p
            className="rounded-full bg-muted px-3 py-1 text-body-sm text-muted-foreground"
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
                  className={`flex w-full flex-col items-start gap-2 rounded-2xl border p-3.5 text-left shadow-card transition-[translate,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none ${
                    secili
                      ? "border-primary bg-nav-active"
                      : "border-border bg-card hover:bg-muted"
                  }`}
                >
                  <span className="rounded-full bg-brand px-2.5 py-0.5 font-heading text-heading-sm text-primary-foreground">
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
          <p className="w-fit rounded-xl bg-warning-subtle px-3 py-2 text-body-sm text-foreground nokta-warning">
            Olgunluk seviyesi belirtilmemiş {dagilim.seviyesiz} ürün dört
            seviyenin hiçbirinde sayılmadı.
          </p>
        )}
      </section>

      <section className={KART}>
        {/* Ayrıntılı filtreler "Filtrele" ile açılan kutuda. */}
        <AcilirFiltre
          sol={
            <h2 className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary">
              Filtreler
            </h2>
          }
          sag={
            !varsayilanda && (
              <button
                type="button"
                onClick={() => setFiltre(VARSAYILAN_FILTRE)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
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
          <div className="flex flex-wrap items-start gap-x-8 gap-y-5">
            <fieldset className="flex flex-wrap gap-2">
              <legend className={`mb-2 ${ALAN_BASLIGI}`}>Yayın durumu</legend>
              {DURUM_SECENEKLERI.map(([kod, ad]) => (
                <label key={kod} className={SECENEK}>
                  <input
                    type="checkbox"
                    checked={filtre.durumlar.includes(kod)}
                    onChange={() =>
                      setFiltre({
                        ...filtre,
                        durumlar: degistir(filtre.durumlar, kod),
                      })
                    }
                    className="accent-primary"
                  />
                  {ad}
                </label>
              ))}
            </fieldset>
            <label className={`flex flex-col gap-2 ${ALAN_BASLIGI}`}>
              Sprint
              <select
                value={filtre.sprintId ?? ""}
                onChange={(e) =>
                  setFiltre({ ...filtre, sprintId: e.target.value || null })
                }
                className={`${ALAN} min-w-64`}
              >
                <option value="">Tüm sprintler</option>
                {sprintSecenek.map((s) => (
                  <option key={s.id} value={s.id}>
                    {sprintEtiketi(s)}
                  </option>
                ))}
              </select>
            </label>
            <label className={`flex flex-col gap-2 ${ALAN_BASLIGI}`}>
              Olgunluk seviyesi
              <select
                value={filtre.olgunluk ?? ""}
                onChange={(e) =>
                  setFiltre({
                    ...filtre,
                    olgunluk: (e.target.value ||
                      null) as OlgunlukSeviyesi | null,
                  })
                }
                className={`${ALAN} min-w-48`}
              >
                <option value="">Tüm seviyeler</option>
                {OLGUNLUK_SEVIYELERI.map((s) => (
                  <option key={s.kod} value={s.kod}>
                    {s.ad}
                  </option>
                ))}
              </select>
            </label>
          </div>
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
                      className="rounded-lg font-medium text-foreground underline decoration-primary underline-offset-4 hover:decoration-2"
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
                    className="inline-flex items-center gap-1 rounded-full text-body-sm text-muted-foreground underline-offset-4 transition-colors duration-200 hover:text-foreground hover:underline motion-reduce:transition-none"
                  >
                    Olgunluk geçmişi
                    <span className="sr-only">: {u.ad}</span>
                    <Ikon ad="ok" className="size-3.5" />
                  </Link>
                  {u.gecmisDonem && (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-body-sm text-foreground">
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
