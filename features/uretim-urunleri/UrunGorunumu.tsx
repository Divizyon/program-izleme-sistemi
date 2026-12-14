"use client";

import Link from "next/link";
import { useState } from "react";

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
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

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
    <div className="flex flex-col gap-4">
      <section
        aria-labelledby="olgunluk-dagilimi"
        className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="olgunluk-dagilimi" className="font-heading text-heading-md">
            Olgunluk dağılımı
          </h2>
          <p className="text-body-sm text-muted-foreground" aria-live="polite">
            Sayılan ürün:{" "}
            <span className="font-semibold text-foreground tabular-nums">
              {dagilim.sayilan}
            </span>{" "}
            · Geçmiş dönem ürünleri sayılmaz.
          </p>
        </div>
        <ul className="flex flex-wrap gap-3">
          {dagilim.seviyeler.map((s) => {
            const secili = filtre.olgunluk === s.kod;
            return (
              <li key={s.kod}>
                <button
                  type="button"
                  aria-pressed={secili}
                  onClick={() => setFiltre(seviyeSec(filtre, s.kod))}
                  aria-label={`${s.ad}: ${s.sayi} ürün. ${
                    secili ? "Süzmeyi kaldır" : "Listeyi bu seviyeye süz"
                  }`}
                  className={`flex min-w-36 flex-col items-start gap-1 rounded-md border p-4 text-left ${
                    secili
                      ? "border-primary bg-nav-active"
                      : "border-border bg-card hover:bg-muted"
                  }`}
                >
                  <span className="text-label text-muted-foreground">
                    {s.ad}
                  </span>
                  <span className="font-heading text-display tabular-nums">
                    {s.sayi}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {dagilim.seviyesiz > 0 && (
          <p className="text-body-sm text-foreground nokta-warning">
            Olgunluk seviyesi belirtilmemiş {dagilim.seviyesiz} ürün dört
            seviyenin hiçbirinde sayılmadı.
          </p>
        )}
      </section>

      <section className="flex flex-wrap items-start gap-6 rounded-md border border-border bg-card p-4 shadow-card">
        <h2 className="sr-only">Filtreler</h2>
        <fieldset className="flex flex-col gap-1">
          <legend className="text-label text-muted-foreground">
            Yayın durumu
          </legend>
          {DURUM_SECENEKLERI.map(([kod, ad]) => (
            <label key={kod} className="flex items-center gap-2 text-body-md">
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
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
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
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          Olgunluk seviyesi
          <select
            value={filtre.olgunluk ?? ""}
            onChange={(e) =>
              setFiltre({
                ...filtre,
                olgunluk: (e.target.value || null) as OlgunlukSeviyesi | null,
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
        {!varsayilanda && (
          <button
            type="button"
            onClick={() => setFiltre(VARSAYILAN_FILTRE)}
            className="inline-flex h-8 items-center justify-center self-end rounded-sm bg-muted px-3 text-body-sm font-medium text-foreground hover:bg-muted-hover"
          >
            Filtreleri temizle
          </button>
        )}
      </section>

      <section
        aria-label="Ürün listesi"
        className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card"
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
    <div className="overflow-x-auto">
      <table className="w-full text-body-md">
        <caption className="sr-only">
          Ürünler, ilk yayın tarihine göre yeniden eskiye
        </caption>
        <thead>
          <tr className="border-b-2 border-border">
            {BASLIKLAR.map((b) => (
              <th
                key={b}
                scope="col"
                className="px-2 py-2 text-left text-label font-semibold whitespace-nowrap text-muted-foreground"
              >
                {b}
                {b === "İlk yayın" && (
                  <span className="sr-only"> (sıralı)</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {urunler.map((u) => (
            <tr
              key={u.id}
              className="border-b border-border align-top hover:bg-muted"
            >
              <th scope="row" className="px-2 py-2 text-left font-normal">
                <span className="flex flex-col items-start gap-1">
                  {u.baglanti ? (
                    <a
                      href={u.baglanti}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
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
                    className="text-body-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
                  >
                    Olgunluk geçmişi
                    <span className="sr-only">: {u.ad}</span>
                  </Link>
                  {u.gecmisDonem && (
                    <span className="rounded-sm bg-muted px-2 py-0.5 text-body-sm text-foreground">
                      {M.gecmisDonem}
                    </span>
                  )}
                </span>
              </th>
              <td className="px-2 py-2">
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
              <td className="px-2 py-2 whitespace-nowrap">
                {u.sprint.durum === "eslesti" ? (
                  u.sprint.ad
                ) : u.sprint.durum === "eslesmedi" ? (
                  <span className="text-muted-foreground">{M.eslesmedi}</span>
                ) : (
                  <span className="sr-only">Sprint yok</span>
                )}
              </td>
              <td className="px-2 py-2 whitespace-nowrap">{u.olgunlukAdi}</td>
              <td className="px-2 py-2 whitespace-nowrap">{u.kaynakAdi}</td>
              <td className="px-2 py-2 whitespace-nowrap tabular-nums">
                {u.ilkYayinMetni}
              </td>
              <td className="px-2 py-2 whitespace-nowrap">{u.durumAdi}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
