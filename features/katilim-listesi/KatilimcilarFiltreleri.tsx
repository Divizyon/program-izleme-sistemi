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

// Tasarım (PO-S Katılımcılar V2.1): 44 px yüksekliğinde çipler, açık olan çip
// siyah dolgulu; pencereler 12 px iç boşluklu, seçenekler 44 px yüksekliğinde.
const CIP =
  "inline-flex h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 font-heading text-body-md font-semibold text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2";
const CIP_ACIK = "border-secili bg-secili text-secili-yazi hover:bg-secili-2";
const CIP_DEGER = "text-body-sm font-medium text-muted-foreground";
const CIP_DEGER_ACIK = "text-secili-yazi/70";
const PENCERE =
  "katilimcilar-pencere absolute left-0 top-full z-30 mt-2 flex flex-col gap-2 rounded-md border border-border bg-card p-3 shadow-md";
const SATIR =
  "flex h-11 w-full items-center gap-2.5 rounded-md border border-border bg-card px-3.5 text-left text-body-md font-semibold text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2";
const GRUP = "flex flex-col gap-1 rounded-md bg-muted p-1";
const ONAYAR =
  "flex h-10 w-full items-center rounded-md px-4 text-left text-body-md font-semibold text-muted-foreground hover:bg-card/60 focus-visible:outline-2 focus-visible:outline-offset-2";
const ONAYAR_ACIK = "bg-secili text-secili-yazi hover:bg-secili";
const ALAN =
  "h-11 w-full rounded-md border border-border bg-muted px-3 text-body-md text-foreground";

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
          Ekip
          <span
            className={`tabular-nums ${CIP_DEGER} ${acik === "ekip" ? CIP_DEGER_ACIK : ""}`}
          >
            {isaretli.length}/{adlar.length}
          </span>
          <Ikon ad="asagi" className="ml-auto size-3.5" />
        </button>
        {acik === "ekip" && (
          <div
            role="group"
            aria-label="Ekip filtresi"
            className={`${PENCERE} w-75`}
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
                  <span className="tabular-nums text-body-sm font-normal text-muted-foreground">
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
          Tarih
          <span
            className={`tabular-nums ${CIP_DEGER} ${acik === "tarih" ? CIP_DEGER_ACIK : ""}`}
          >
            {tarihMetni}
          </span>
          <Ikon ad="asagi" className="ml-auto size-3.5" />
        </button>
        {acik === "tarih" && (
          <div
            role="group"
            aria-label="Tarih filtresi"
            className={`${PENCERE} w-70`}
          >
            <div className={GRUP}>
              {donemKisayollari(filtre, kisayol).map((k) =>
                k.sorgu === null ? (
                  <span
                    key={k.kod}
                    aria-disabled="true"
                    className={`${ONAYAR} cursor-not-allowed opacity-50`}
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
                    className={`${ONAYAR} ${k.secili ? ONAYAR_ACIK : ""}`}
                  >
                    {k.ad}
                  </button>
                ),
              )}
            </div>
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5 text-body-sm text-muted-foreground">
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
              <label className="flex flex-col gap-1.5 text-body-sm text-muted-foreground">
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
                className="inline-flex h-11 items-center justify-center rounded-md bg-secili px-4 text-body-md font-semibold text-secili-yazi hover:bg-secili-2 disabled:cursor-not-allowed disabled:opacity-50"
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
          aria-pressed={filtre.devamFiltresi}
          onClick={() => {
            // Çip anahtardır: açınca eşik penceresi de açılır (tasarım).
            setAcik(filtre.devamFiltresi ? null : "kritik");
            git(
              filtreyiDegistir(filtre, {
                devamFiltresi: !filtre.devamFiltresi,
              }),
            );
          }}
          className={`${CIP} ${filtre.devamFiltresi ? CIP_ACIK : ""}`}
        >
          Yalnızca kritik
          <span
            className={`${CIP_DEGER} ${filtre.devamFiltresi ? CIP_DEGER_ACIK : ""}`}
          >
            {filtre.devamFiltresi ? "Açık" : "Kapalı"}
          </span>
        </button>
        {acik === "kritik" && filtre.devamFiltresi && (
          <div
            role="group"
            aria-label="Kritik eşik"
            className={`${PENCERE} w-60`}
          >
            <span className="text-body-md font-semibold text-foreground">
              Devam oranı eşiği
            </span>
            <div className={GRUP}>
              {ESIKLER.map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-pressed={e === esik}
                  onClick={() => git(filtre, e)}
                  className={`${ONAYAR} ${e === esik ? ONAYAR_ACIK : ""}`}
                >
                  %{e} altı
                </button>
              ))}
            </div>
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
      className={`flex size-5 shrink-0 items-center justify-center rounded-sm border-2 ${
        isaretli ? "border-brand bg-brand text-siyah" : "border-border bg-card"
      }`}
    >
      {isaretli && <Ikon ad="tik" className="size-3" />}
    </span>
  );
}
