"use client";

import { GosterSatiri } from "@/components/GosterSatiri";
import { Ikon } from "@/components/Ikon";
import { LISTE_BASLIGI, SecimSatiri } from "@/components/SecimSatiri";
import { KatlanirTekliSecim } from "@/components/TekliSecimListesi";

import {
  ETKINLIK_DURUMLARI,
  ETKINLIK_EKRANI_METINLERI as M,
  ETKINLIK_TURLERI,
  filtreCipleri,
  sprintEtiketi,
  sprintSec,
  tarihSec,
  varsayilanFiltre,
  type EtkinlikFiltresi,
  type SprintSecenegi,
} from "./etkinlikler";

const ALAN =
  "h-9 w-full border border-border bg-muted px-2 text-body-sm text-foreground tabular-nums transition-colors duration-200 hover:bg-muted focus-visible:border-ring";

function degistir<T>(liste: readonly T[], deger: T): T[] {
  return liste.includes(deger)
    ? liste.filter((d) => d !== deger)
    : [...liste, deger];
}

/**
 * Filtreler (US-10.1.3): tarih aralığı (açılışta bulunulan ay), sprint (ad ve
 * tarih aralığı), tür ve durum (çoklu seçim). Filtre istemcide uygulanır;
 * Liste ve Takvim aynı filtreyi paylaşır.
 */
export function EtkinlikFiltreleri({
  filtre,
  sprintler,
  bugun,
  degisti,
}: {
  filtre: EtkinlikFiltresi;
  sprintler: readonly SprintSecenegi[];
  bugun: string;
  degisti: (f: EtkinlikFiltresi) => void;
}) {
  // Açılır filtre listesinde alt alta bölümler (deneme/ui-ux). Tarih, tür ve
  // durum seçilince uygulanır; form yalnızca "Göster" içindir: sprint
  // listesindeki seçimi okur, sayfa gitmez (Göster kutuyu da kapatır).
  const sprintiUygula = (deger: string) => {
    if (deger === (filtre.sprintId ?? "")) return;
    degisti(
      sprintSec(filtre, sprintler.find((s) => s.id === deger) ?? null, bugun),
    );
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        sprintiUygula(
          String(new FormData(e.currentTarget).get("sprint") ?? ""),
        );
      }}
      className="flex flex-col divide-y divide-border"
    >
      <fieldset className="flex flex-col gap-2 pb-3">
        <legend className={LISTE_BASLIGI}>Tarih</legend>
        <div className="grid grid-cols-2 gap-2 px-3">
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Başlangıç
            <input
              type="date"
              lang="tr"
              value={filtre.baslangic}
              max={filtre.bitis}
              required
              onChange={(e) =>
                e.target.value &&
                degisti(tarihSec(filtre, e.target.value, filtre.bitis))
              }
              className={ALAN}
            />
          </label>
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Bitiş
            <input
              type="date"
              lang="tr"
              value={filtre.bitis}
              min={filtre.baslangic}
              required
              onChange={(e) =>
                e.target.value &&
                degisti(tarihSec(filtre, filtre.baslangic, e.target.value))
              }
              className={ALAN}
            />
          </label>
        </div>
      </fieldset>

      {/* Sprint katlanır tikli listede; seçim "Göster" ile uygulanır.
          Anahtar, sprint dışarıdan değişince (çip, tarih, Filtreleri
          temizle) listeyi yeniden kurar. */}
      <div className="py-2">
        <KatlanirTekliSecim
          key={`sprint:${filtre.sprintId ?? ""}`}
          baslik="Sprint"
          ikon="takvim"
          name="sprint"
          secili={filtre.sprintId ?? ""}
          secenekler={[
            { deger: "", etiket: "Sprint seçilmedi" },
            ...sprintler.map((s) => ({
              deger: s.id,
              etiket: sprintEtiketi(s),
            })),
          ]}
        />
      </div>

      <fieldset className="flex flex-col py-3">
        <legend className={LISTE_BASLIGI}>Tür</legend>
        {ETKINLIK_TURLERI.map((t, i) => (
          <SecimSatiri
            key={t.kod}
            sira={i + 1}
            checked={filtre.turler.includes(t.kod)}
            onChange={() =>
              degisti({ ...filtre, turler: degistir(filtre.turler, t.kod) })
            }
          >
            {t.ad}
          </SecimSatiri>
        ))}
      </fieldset>

      <fieldset className="flex flex-col py-3">
        <legend className={LISTE_BASLIGI}>Durum</legend>
        {ETKINLIK_DURUMLARI.map((d, i) => (
          <SecimSatiri
            key={d.kod}
            sira={i + 4}
            checked={filtre.durumlar.includes(d.kod)}
            onChange={() =>
              degisti({
                ...filtre,
                durumlar: degistir(filtre.durumlar, d.kod),
              })
            }
          >
            {d.ad}
          </SecimSatiri>
        ))}
      </fieldset>
      <div className="pt-2">
        <GosterSatiri />
      </div>
    </form>
  );
}

/**
 * Seçili filtreler listenin üstünde; her çip tek tıkla kendi filtresini
 * kaldırır. "Filtreleri temizle" hepsini açılış haline (bulunulan ay) döndürür.
 */
export function SeciliFiltreler({
  filtre,
  sprintler,
  bugun,
  degisti,
}: {
  filtre: EtkinlikFiltresi;
  sprintler: readonly SprintSecenegi[];
  bugun: string;
  degisti: (f: EtkinlikFiltresi) => void;
}) {
  const cipler = filtreCipleri(filtre, sprintler, bugun);
  if (cipler.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Seçili filtreler"
      className="flex flex-wrap items-center gap-2"
    >
      {cipler.map((c) => (
        <button
          key={c.anahtar}
          type="button"
          onClick={() => degisti(c.kaldir)}
          aria-label={`${c.metin} filtresini kaldır`}
          className="inline-flex items-center gap-1.5 bg-nav-active px-2.5 py-0.5 text-body-sm text-foreground transition-colors duration-200 hover:bg-muted-hover motion-reduce:transition-none"
        >
          {c.metin}
          <Ikon ad="kapat" className="size-3.5" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => degisti(varsayilanFiltre(bugun))}
        className="inline-flex h-8 items-center justify-center border border-border bg-card px-3.5 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
      >
        {M.filtreleriTemizle}
      </button>
    </div>
  );
}
