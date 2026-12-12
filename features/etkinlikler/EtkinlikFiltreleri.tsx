"use client";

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
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground tabular-nums focus-visible:border-ring";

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
    <div className="flex flex-wrap items-start gap-6">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-label text-muted-foreground">Tarih</legend>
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

      <label className="flex flex-col gap-1 text-label text-muted-foreground">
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
          className={`${ALAN} min-w-64`}
        >
          <option value="">Sprint seçilmedi</option>
          {sprintler.map((s) => (
            <option key={s.id} value={s.id}>
              {sprintEtiketi(s)}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-1">
        <legend className="text-label text-muted-foreground">Tür</legend>
        {ETKINLIK_TURLERI.map((t) => (
          <label key={t.kod} className="flex items-center gap-2 text-body-md">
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

      <fieldset className="flex flex-col gap-1">
        <legend className="text-label text-muted-foreground">Durum</legend>
        {ETKINLIK_DURUMLARI.map((d) => (
          <label key={d.kod} className="flex items-center gap-2 text-body-md">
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
          className="inline-flex items-center gap-2 rounded-sm bg-nav-active px-2 py-1 text-body-sm text-foreground hover:bg-muted-hover"
        >
          {c.metin}
          <span aria-hidden="true">✕</span>
        </button>
      ))}
      <button
        type="button"
        onClick={() => degisti(varsayilanFiltre(bugun))}
        className="inline-flex h-8 items-center justify-center rounded-sm bg-muted px-3 text-body-sm font-medium text-foreground hover:bg-muted-hover"
      >
        {M.filtreleriTemizle}
      </button>
    </div>
  );
}
