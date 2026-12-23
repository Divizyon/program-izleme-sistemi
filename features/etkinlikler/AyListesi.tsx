"use client";

import { useState } from "react";

import { Ikon } from "@/components/Ikon";
import { EtkinlikTuruEtiketi } from "@/components/EtkinlikTuruEtiketi";

import { DurumRozeti } from "./DurumRozeti";
import {
  etkinlikDurumu,
  HAFTA_GUNLERI,
  ozetEtkinligi,
  type EkranEtkinligi,
} from "./etkinlikler";

/** Sayfa başına etkinlik (tasarım: 5). */
const SAYFA_BOYU = 5;

const OK =
  "inline-flex size-10 items-center justify-center border border-border bg-card text-foreground transition-colors duration-200 hover:bg-muted disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none";

/**
 * Liste görünümü (Etkinlikler V1): gösterilen ayın etkinlikleri, sayfa başına
 * beş. Satır: gün, ad ve saat, tür, durum, katılan / kayıt. Satıra basınca
 * takvimdeki gibi detay açılır.
 */
export function AyListesi({
  etkinlikler,
  simdi,
  seciliId,
  sec,
}: {
  etkinlikler: readonly EkranEtkinligi[];
  simdi: Date;
  seciliId: string | null;
  sec: (id: string) => void;
}) {
  const [sayfa, setSayfa] = useState(0);
  const sayfaSayisi = Math.max(1, Math.ceil(etkinlikler.length / SAYFA_BOYU));
  const s = Math.min(sayfa, sayfaSayisi - 1);
  const gorunen = etkinlikler.slice(s * SAYFA_BOYU, (s + 1) * SAYFA_BOYU);

  if (etkinlikler.length === 0) {
    return (
      <p className="flex flex-1 items-center justify-center text-body-md text-muted-foreground">
        Bu ay için etkinlik yok
      </p>
    );
  }

  return (
    <div className="@container flex min-w-0 flex-1 flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {gorunen.map((e) => {
          const durum = etkinlikDurumu(e, simdi);
          const ozet = ozetEtkinligi(e, simdi);
          return (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => sec(e.id)}
                aria-pressed={e.id === seciliId}
                className={`grid w-full grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border px-4 py-3 @2xl:grid-cols-[4rem_minmax(0,1fr)_9rem_8rem_9rem] @2xl:px-5 text-left transition-colors duration-200 motion-reduce:transition-none ${
                  e.id === seciliId
                    ? "border-secili bg-nav-active"
                    : "border-border bg-card hover:bg-muted"
                }`}
              >
                <span>
                  <span className="block font-heading text-heading-lg text-foreground tabular-nums">
                    {Number(e.gun.slice(8))}
                  </span>
                  <span className="block text-body-sm text-muted-foreground">
                    {HAFTA_GUNLERI[(new Date(e.gun).getUTCDay() + 6) % 7].slice(
                      0,
                      3,
                    )}
                  </span>
                </span>
                <span className="min-w-0">
                  <span
                    className="block font-heading text-heading-sm text-foreground"
                    title={e.ad}
                  >
                    {e.ad}
                  </span>
                  <span className="block text-body-sm text-muted-foreground tabular-nums">
                    {e.baslangicSaati} – {e.bitisSaati}
                  </span>
                </span>
                {/* Dar kartta adın altında, geniş kartta kendi sütunlarında. */}
                <span className="col-start-2 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5 @2xl:contents">
                  <EtkinlikTuruEtiketi kod={e.turGrubu} />
                  <DurumRozeti durum={durum} kayitYok={e.katilim === null} />
                  <span className="text-body-sm text-foreground tabular-nums">
                    {ozet.katilan === null ? "—" : `Katılan ${ozet.katilan}`}
                    {ozet.katilan !== null && ozet.kayit !== null && (
                      <span className="text-muted-foreground">
                        {" "}
                        / {ozet.kayit} kayıt
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto flex items-center gap-3">
        <span className="text-body-sm text-muted-foreground">
          {s * SAYFA_BOYU + 1}–
          {Math.min((s + 1) * SAYFA_BOYU, etkinlikler.length)} /{" "}
          {etkinlikler.length} etkinlik
        </span>
        <span className="flex-1" />
        <button
          type="button"
          className={OK}
          aria-label="Önceki sayfa"
          disabled={s === 0}
          onClick={() => setSayfa(s - 1)}
        >
          <span className="rotate-180">
            <Ikon ad="ok" className="size-4" />
          </span>
        </button>
        <span className="min-w-11 text-center text-body-sm text-muted-foreground tabular-nums">
          {s + 1} / {sayfaSayisi}
        </span>
        <button
          type="button"
          className={OK}
          aria-label="Sonraki sayfa"
          disabled={s >= sayfaSayisi - 1}
          onClick={() => setSayfa(s + 1)}
        >
          <Ikon ad="ok" className="size-4" />
        </button>
      </div>
    </div>
  );
}
