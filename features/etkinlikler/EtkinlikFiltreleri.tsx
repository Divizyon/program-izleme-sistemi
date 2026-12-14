"use client";

import { Ikon } from "@/components/Ikon";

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
  "h-10 rounded-full border border-border bg-card px-4 text-body-md text-foreground tabular-nums transition-colors duration-200 hover:bg-muted focus-visible:border-ring";

const BASLIK = "font-heading text-heading-sm text-foreground";

// Onay kutusu bir hap içinde; seçiliyken hap tonlanır.
const SECENEK =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-border bg-card ps-3 pe-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted has-checked:border-primary has-checked:bg-nav-active motion-reduce:transition-none";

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
  return (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-5">
      <fieldset className="flex flex-col gap-2">
        <legend className={`mb-2 ${BASLIK}`}>Tarih</legend>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex flex-col gap-1 text-body-sm text-muted-foreground">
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
          <label className="flex flex-col gap-1 text-body-sm text-muted-foreground">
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

      <label className={`flex flex-col gap-2 ${BASLIK}`}>
        Sprint
        <select
          value={filtre.sprintId ?? ""}
          onChange={(e) =>
            degisti(
              sprintSec(
                filtre,
                sprintler.find((s) => s.id === e.target.value) ?? null,
                bugun,
              ),
            )
          }
          className={`${ALAN} min-w-64 font-sans`}
        >
          <option value="">Sprint seçilmedi</option>
          {sprintler.map((s) => (
            <option key={s.id} value={s.id}>
              {sprintEtiketi(s)}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-wrap gap-2">
        <legend className={`mb-2 ${BASLIK}`}>Tür</legend>
        {ETKINLIK_TURLERI.map((t) => (
          <label key={t.kod} className={SECENEK}>
            <input
              type="checkbox"
              checked={filtre.turler.includes(t.kod)}
              onChange={() =>
                degisti({ ...filtre, turler: degistir(filtre.turler, t.kod) })
              }
              className="accent-primary"
            />
            {t.ad}
          </label>
        ))}
      </fieldset>

      <fieldset className="flex flex-wrap gap-2">
        <legend className={`mb-2 ${BASLIK}`}>Durum</legend>
        {ETKINLIK_DURUMLARI.map((d) => (
          <label key={d.kod} className={SECENEK}>
            <input
              type="checkbox"
              checked={filtre.durumlar.includes(d.kod)}
              onChange={() =>
                degisti({
                  ...filtre,
                  durumlar: degistir(filtre.durumlar, d.kod),
                })
              }
              className="accent-primary"
            />
            {d.ad}
          </label>
        ))}
      </fieldset>
    </div>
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
          className="inline-flex items-center gap-1.5 rounded-full bg-nav-active px-2.5 py-0.5 text-body-sm text-foreground transition-colors duration-200 hover:bg-muted-hover motion-reduce:transition-none"
        >
          {c.metin}
          <Ikon ad="kapat" className="size-3.5" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => degisti(varsayilanFiltre(bugun))}
        className="inline-flex h-8 items-center justify-center rounded-full border border-border bg-card px-3.5 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
      >
        {M.filtreleriTemizle}
      </button>
    </div>
  );
}
