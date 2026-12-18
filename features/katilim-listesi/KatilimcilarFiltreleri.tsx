"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Ikon } from "@/components/Ikon";
import {
  donemKisayollari,
  kisayolTarihi,
  type KisayolGirdisi,
} from "@/lib/donem-kisayollari";
import {
  ekibiDegistir,
  ekipleriAra,
  isaretliEkipler,
  tumuIsaretliMi,
} from "@/lib/ekip-secimi";
import {
  filtreyiDegistir,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";
import {
  aralikMetni,
  seciciSinirlari,
  type ProgramSiniri,
} from "@/lib/tarih-araligi";
import { formatGun } from "@/lib/tarih";

import {
  ESIK_PARAMETRESI,
  ESIKLER,
  VARSAYILAN_ESIK,
  type EkipSecenegi,
  type Esik,
} from "./agac";

type Pencere = "ekip" | "tarih" | "kritik";

const CIP =
  "inline-flex h-9 items-center gap-2 border border-border bg-card px-3 text-body-sm font-medium text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";
const CIP_ACIK = "bg-muted";
const PENCERE =
  "absolute left-0 top-full z-30 mt-2 flex flex-col gap-2 rounded-md border border-border bg-card p-3 shadow-card motion-safe:animate-belir";
const SATIR =
  "flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-body-md text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";
const ALAN =
  "h-9 w-full rounded-md border border-border bg-card px-2 text-body-sm text-foreground";

/**
 * Ağaç kartının filtreleri (196). Durum adreste tutulur: ekip, tarih ve
 * "yalnızca kritik" ortak filtreden (lib/ortak-filtre), eşik ?esik=
 * parametresinden; bir seçim adresi değiştirir, sunucu yeniden hesaplar. Bir
 * pencere açıkken başkası açılınca öncekinin yerini alır; dış tıklama ve Esc
 * kapatır.
 */
export function KatilimcilarFiltreleri({
  filtre,
  esik,
  secenekler,
  sinir,
  kisayol,
}: {
  filtre: OrtakFiltre;
  esik: Esik;
  secenekler: readonly EkipSecenegi[];
  sinir: ProgramSiniri | null;
  kisayol: KisayolGirdisi;
}) {
  const router = useRouter();
  const [, baslat] = useTransition();
  const [acik, setAcik] = useState<Pencere | null>(null);
  const [arama, setArama] = useState("");
  const kok = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (acik === null) return;
    const disTik = (e: PointerEvent) => {
      if (!kok.current?.contains(e.target as Node)) setAcik(null);
    };
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAcik(null);
    };
    document.addEventListener("pointerdown", disTik);
    document.addEventListener("keydown", tus);
    return () => {
      document.removeEventListener("pointerdown", disTik);
      document.removeEventListener("keydown", tus);
    };
  }, [acik]);

  const adlar = secenekler.map((s) => s.ad);
  const isaretli = isaretliEkipler(adlar, filtre.ekipler);
  const tumu = tumuIsaretliMi(adlar, isaretli);

  /** Adres: ortak filtre + eşik (varsayılan değilse). */
  const adres = (f: OrtakFiltre, e: Esik = esik) => {
    const sorgu = new URLSearchParams(ortakFiltreSorgusu(f));
    if (e !== VARSAYILAN_ESIK) sorgu.set(ESIK_PARAMETRESI, String(e));
    const metin = sorgu.toString();
    return metin === "" ? "?" : `?${metin}`;
  };
  const git = (f: OrtakFiltre, e: Esik = esik) =>
    baslat(() => router.replace(adres(f, e), { scroll: false }));
  const ekipleriYaz = (ekipler: string[]) =>
    // Hepsi işaretli ya da hiçbiri: Tümü (boş liste).
    git(
      filtreyiDegistir(filtre, {
        ekipler: tumuIsaretliMi(adlar, ekipler) ? [] : ekipler,
      }),
    );
  const ac = (p: Pencere) => setAcik((a) => (a === p ? null : p));

  const gorunenEkipler = ekipleriAra(adlar, arama);
  const tarihMetni = aralikMetni(filtre.tarih);
  const [bas, setBas] = useState(
    filtre.tarih.tur === "aralik" ? filtre.tarih.baslangic : "",
  );
  const [bit, setBit] = useState(
    filtre.tarih.tur === "aralik" ? filtre.tarih.bitis : "",
  );
  const sinirlar = seciciSinirlari(sinir, bas, bit);

  return (
    <div
      ref={kok}
      role="toolbar"
      aria-label="Filtreler"
      className="flex flex-wrap items-start gap-2"
    >
      <div className="relative">
        <button
          type="button"
          aria-expanded={acik === "ekip"}
          aria-haspopup="true"
          onClick={() => ac("ekip")}
          className={`${CIP} ${acik === "ekip" ? CIP_ACIK : ""}`}
        >
          <Ikon ad="ekip" className="size-4" />
          Ekip
          <span className="tabular-nums text-muted-foreground">
            {isaretli.length}/{adlar.length}
          </span>
          <Ikon ad="asagi" className="size-3.5" />
        </button>
        {acik === "ekip" && (
          <div
            role="group"
            aria-label="Ekip filtresi"
            className={`${PENCERE} w-72`}
          >
            <input
              type="search"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Ekip ara"
              aria-label="Ekip ara"
              className={ALAN}
            />
            <button
              type="button"
              role="checkbox"
              aria-checked={tumu}
              onClick={() => ekipleriYaz(tumu ? [] : [...adlar])}
              className={SATIR}
            >
              <Kutu isaretli={tumu} />
              Tümünü seç
            </button>
            {secenekler
              .filter((s) => gorunenEkipler.includes(s.ad))
              .map((s) => (
                <button
                  key={s.ad}
                  type="button"
                  role="checkbox"
                  aria-checked={isaretli.includes(s.ad)}
                  onClick={() =>
                    ekipleriYaz(ekibiDegistir(adlar, isaretli, s.ad))
                  }
                  className={SATIR}
                >
                  <Kutu isaretli={isaretli.includes(s.ad)} />
                  <span className="flex-1 truncate">{s.ad}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {s.kisiSayisi}
                  </span>
                </button>
              ))}
          </div>
        )}
      </div>

      <div className="relative">
        <button
          type="button"
          aria-expanded={acik === "tarih"}
          aria-haspopup="true"
          onClick={() => ac("tarih")}
          className={`${CIP} ${acik === "tarih" ? CIP_ACIK : ""}`}
        >
          <Ikon ad="takvim" className="size-4" />
          Tarih
          <span className="tabular-nums text-muted-foreground">
            {tarihMetni}
          </span>
          <Ikon ad="asagi" className="size-3.5" />
        </button>
        {acik === "tarih" && (
          <div
            role="group"
            aria-label="Tarih filtresi"
            className={`${PENCERE} w-80`}
          >
            {donemKisayollari(filtre, kisayol).map((k) =>
              k.sorgu === null ? (
                <span
                  key={k.kod}
                  aria-disabled="true"
                  className={`${SATIR} cursor-not-allowed text-muted-foreground opacity-50`}
                >
                  {k.ad}
                </span>
              ) : (
                <button
                  key={k.kod}
                  type="button"
                  aria-pressed={k.secili}
                  onClick={() => {
                    const tarih = kisayolTarihi(k.kod, kisayol);
                    if (tarih) git(filtreyiDegistir(filtre, { tarih }));
                    setAcik(null);
                  }}
                  className={`${SATIR} ${k.secili ? "bg-muted font-semibold" : ""}`}
                >
                  <span className="flex-1">{k.ad}</span>
                  {k.secili && <Ikon ad="tik" className="size-3.5" />}
                </button>
              ),
            )}
            <div className="flex flex-col gap-2 border-t border-border pt-2">
              <label className="flex flex-col gap-1 text-label text-muted-foreground">
                Başlangıç
                <input
                  type="date"
                  lang="tr"
                  value={bas}
                  min={sinirlar.baslangic.min}
                  max={sinirlar.baslangic.max}
                  onChange={(e) => setBas(e.target.value)}
                  className={ALAN}
                />
              </label>
              <label className="flex flex-col gap-1 text-label text-muted-foreground">
                Bitiş
                <input
                  type="date"
                  lang="tr"
                  value={bit}
                  min={sinirlar.bitis.min}
                  max={sinirlar.bitis.max}
                  onChange={(e) => setBit(e.target.value)}
                  className={ALAN}
                />
              </label>
              {sinir && (
                <p className="text-label text-muted-foreground tabular-nums">
                  Program: {formatGun(sinir.ilk)} – {formatGun(sinir.son)}
                </p>
              )}
              <button
                type="button"
                disabled={!bas || !bit || bas > bit}
                onClick={() => {
                  git(
                    filtreyiDegistir(filtre, {
                      tarih: { tur: "aralik", baslangic: bas, bitis: bit },
                    }),
                  );
                  setAcik(null);
                }}
                className="inline-flex h-9 items-center justify-center bg-secili px-4 text-body-sm font-medium text-secili-yazi shadow-card hover:bg-secili-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Uygula
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="relative">
        <button
          type="button"
          aria-expanded={acik === "kritik"}
          aria-haspopup="true"
          onClick={() => ac("kritik")}
          className={`${CIP} ${acik === "kritik" ? CIP_ACIK : ""}`}
        >
          Yalnızca kritik
          <span className="text-muted-foreground">
            {filtre.devamFiltresi ? "Açık" : "Kapalı"}
          </span>
          <Ikon ad="asagi" className="size-3.5" />
        </button>
        {acik === "kritik" && (
          <div
            role="group"
            aria-label="Yalnızca kritik filtresi"
            className={`${PENCERE} w-64`}
          >
            <button
              type="button"
              role="switch"
              aria-checked={filtre.devamFiltresi}
              onClick={() =>
                git(
                  filtreyiDegistir(filtre, {
                    devamFiltresi: !filtre.devamFiltresi,
                  }),
                )
              }
              className={SATIR}
            >
              <Kutu isaretli={filtre.devamFiltresi} />
              <span className="flex-1">Yalnızca kritik</span>
              <span className="text-muted-foreground">
                {filtre.devamFiltresi ? "Açık" : "Kapalı"}
              </span>
            </button>
            {filtre.devamFiltresi && (
              <fieldset className="flex flex-col gap-1">
                <legend className="px-2 pb-1 text-label text-muted-foreground">
                  Devam oranı eşiği
                </legend>
                {ESIKLER.map((e) => (
                  <button
                    key={e}
                    type="button"
                    aria-pressed={e === esik}
                    onClick={() => git(filtre, e)}
                    className={`${SATIR} ${e === esik ? "bg-muted font-semibold" : ""}`}
                  >
                    <span className="flex-1">%{e} altı</span>
                    {e === esik && <Ikon ad="tik" className="size-3.5" />}
                  </button>
                ))}
              </fieldset>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Kutu({ isaretli }: { isaretli: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-4 shrink-0 items-center justify-center rounded-sm border border-border ${
        isaretli ? "bg-secili text-secili-yazi" : "bg-card"
      }`}
    >
      {isaretli && <Ikon ad="tik" className="size-3" />}
    </span>
  );
}
