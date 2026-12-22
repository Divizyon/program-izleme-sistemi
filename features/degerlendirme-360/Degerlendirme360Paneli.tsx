"use client";

import { useState, useTransition } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import {
  GELISIM_PROGRAMLARI,
  type GelisimProgrami,
  VARSAYILAN_PROGRAM,
} from "@/lib/gelisim-programi";
import { DUGME_BIRINCIL } from "@/components/gorunum";
import { Ikon } from "@/components/Ikon";
import { UstSeritBasligi } from "@/components/UstSeritBasligi";
import {
  secilenDonemler,
  seciliSecenek,
  type DonemSecenegi,
} from "@/lib/degerlendirme-360/donem-secimi";
import type {
  Degerlendirme360Verisi,
  OkumaSonucu,
} from "@/lib/degerlendirme-360/okuma";
import { seciliIterasyonlar } from "@/lib/envanter-ilerlemesi";
import { KAYNAK_ULASILAMIYOR, VERI_YOK } from "@/lib/kaynak-uyarisi";
import { formatKisaGun } from "@/lib/tarih";

import { degerlendirmeyiYenile } from "./actions";
import { GenelBakis } from "./GenelBakis";
import {
  genelOzet,
  guncelIsaretler,
  karsilastirmaDonemleri,
  type IlerlemeVerisi,
} from "./ilerlemeyen-yetkinlikler";
import { KatilimciPuanlari } from "./KatilimciPuanlari";
import { KimKime } from "./KimKime";
import { RolSeviyeleri } from "./RolSeviyeleri";
import {
  type BaslikYaz,
  FiltreAlani,
  KART,
  KART_BASLIGI,
  SAYI,
  Secimler,
} from "./sonuc-parcalari";
import { SAYFALAR } from "./sonuc-sayfalari";

const HATA_MESAJLARI: Record<Exclude<OkumaSonucu["durum"], 200>, string> = {
  401: "Oturumunuz sona ermiş. Yeniden giriş yapın.",
  403: "403 Yetkisiz Erişim",
  // E4-T07: ortak uyarı alanının metni.
  502: `${KAYNAK_ULASILAMIYOR.degerlendirme} Son okunan veri gösteriliyor.`,
  503: "Erişim kaydı yazılamadığı için yeni veri gösterilemiyor. Son okunan veri gösteriliyor.",
};

const YETKI_YOK = "Kişi düzeyi sonuçları görme yetkiniz yok.";

/** "Sprint 6 · 07–20 Ara", ay değişirse "28 Eyl–11 Eki"; gün yoksa yalnız ad. */
function donemEtiketi(s: DonemSecenegi): string {
  if (!s.baslangic || !s.bitis) return s.ad;
  try {
    const bas = formatKisaGun(s.baslangic).padStart(6, "0");
    const son = formatKisaGun(s.bitis).padStart(6, "0");
    const ayniAy = s.baslangic.slice(0, 7) === s.bitis.slice(0, 7);
    return `${s.ad} · ${ayniAy ? bas.slice(0, 2) : bas}–${son}`;
  } catch {
    return s.ad;
  }
}

/**
 * Değerlendirme sonuçları · direktör V2 (PO tasarımı, 20 Aralık). Üstte dönem
 * seçici ve sayfa geçişi; altta dört sayfadan biri. Sayfa ve süzgeçler ekran
 * içi durumdur, adrese yazılmaz. Okuma başarısız olursa hata satırı ve
 * "Tekrar dene" çıkar, son okunan veri ekranda kalır (T-3.3).
 */
export function Degerlendirme360Paneli({
  ilkVeri,
  ilkHata,
  programEkipleri = [],
  ilerleme = null,
}: {
  ilkVeri: Degerlendirme360Verisi | null;
  ilkHata: string | null;
  programEkipleri?: readonly string[];
  /** E5-T07: "ilerleme yok" işaretleri (E5-T06); gelene kadar null. */
  ilerleme?: IlerlemeVerisi | null;
}) {
  const [veri, setVeri] = useState(ilkVeri);
  const [hata, setHata] = useState(ilkHata);
  const [yenileniyor, baslat] = useTransition();
  // Yenile sonrası seçenek listede kaldıysa korunur; kalktıysa (yayından
  // kaldırıldı) en son döneme dönülür (E5-T01).
  const [seciliAnahtar, setSeciliAnahtar] = useState<string | null>(null);
  const [sayfaNo, setSayfaNo] = useState(0);
  const [program, setProgram] = useState<GelisimProgrami>(VARSAYILAN_PROGRAM);
  const programAdi = GELISIM_PROGRAMLARI.find((p) => p.kod === program)?.ad;
  const programVar = program === VARSAYILAN_PROGRAM;

  function yenile() {
    baslat(async () => {
      try {
        const sonuc = await degerlendirmeyiYenile();
        if (sonuc.durum === 200) {
          setVeri(sonuc.veri);
          setHata(null);
        } else {
          setHata(HATA_MESAJLARI[sonuc.durum]);
        }
      } catch {
        setHata(HATA_MESAJLARI[502]);
      }
    });
  }

  const secenek = veri
    ? seciliSecenek(veri.donemSecenekleri, seciliAnahtar)
    : null;
  const donemSecici = veri && secenek && (
    <span className="relative inline-flex w-60 max-w-full items-center">
      <select
        aria-label="Dönem"
        value={secenek.anahtar}
        onChange={(e) => setSeciliAnahtar(e.target.value)}
        className="h-9 w-full cursor-pointer appearance-none rounded-sonuc-ic border border-sonuc-cizgi bg-sonuc-ic pr-9 pl-3.5 text-body-sm font-bold text-foreground"
      >
        {veri.donemSecenekleri.map((s) => (
          <option key={s.anahtar} value={s.anahtar}>
            {donemEtiketi(s)}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 text-sonuc-soluk">
        <Ikon ad="asagi" className="size-4" />
      </span>
    </span>
  );
  // Sayfa süzgeçlerini kendisi tutar, başlık satırına verir: ekranda tek
  // "Filtrele" düğmesi olur (PO, 22 Aralık).
  const baslik: BaslikYaz = ({ filtreler, etkin = 0 } = {}) => (
    <AcilirFiltre
      sol={
        <h2 className="min-w-0 font-heading text-heading-lg font-extrabold text-foreground">
          {programAdi} değerlendirme sonuçları
        </h2>
      }
      sag={
        <>
          {donemSecici}
          {secenek && <SayfaGecisi no={sayfaNo} git={setSayfaNo} />}
        </>
      }
      etkinSayisi={etkin + Number(!programVar)}
    >
      <FiltreAlani ad="Program">
        <Secimler
          ad="Program"
          secenekler={GELISIM_PROGRAMLARI.map((p) => ({
            deger: p.kod,
            ad: p.kisa,
          }))}
          secili={program}
          sec={setProgram}
        />
      </FiltreAlani>
      {filtreler}
    </AcilirFiltre>
  );
  const sayfaVar = programVar && secenek !== null;

  return (
    <div className="flex flex-col gap-5">
      <UstSeritBasligi>
        <h1 className="font-heading text-heading-lg font-bold text-baslik">
          Değerlendirme sonuçları
        </h1>
      </UstSeritBasligi>
      {!sayfaVar && baslik()}

      {hata && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 bg-destructive-subtle px-3 py-2"
        >
          <p className="text-body-md text-foreground nokta-destructive">
            {hata}
          </p>
          <button
            type="button"
            onClick={yenile}
            disabled={yenileniyor}
            className={DUGME_BIRINCIL}
          >
            <span
              className={yenileniyor ? "motion-safe:animate-spin" : undefined}
            >
              <Ikon ad="yenile" />
            </span>
            {yenileniyor ? "Yenileniyor…" : "Tekrar dene"}
          </button>
        </div>
      )}

      {!programVar ? (
        <section
          className={`${KART} flex min-h-105 items-center justify-center text-center`}
        >
          <p className={KART_BASLIGI}>
            {programAdi} için henüz değerlendirme yok
          </p>
        </section>
      ) : !veri ? (
        // Hiç başarılı okuma yoksa (F4.4, E4-T07) ortak "Veri yok".
        <p className="text-body-md text-muted-foreground">{VERI_YOK}</p>
      ) : !secenek ? (
        <p className="text-body-md text-muted-foreground">
          Yayımlanmış 360° dönemi yok.
        </p>
      ) : (
        <Sayfa
          kod={SAYFALAR[sayfaNo].kod}
          veri={veri}
          programEkipleri={programEkipleri}
          secenek={secenek}
          ilerleme={ilerleme}
          baslik={baslik}
        />
      )}
    </div>
  );
}

function SayfaGecisi({ no, git }: { no: number; git: (no: number) => void }) {
  const OK =
    "inline-flex size-7 items-center justify-center rounded-sm text-sonuc-vurgu transition-colors duration-200 hover:bg-sonuc-vurgu/15 disabled:pointer-events-none disabled:text-sonuc-soluk disabled:opacity-40 motion-reduce:transition-none";
  return (
    <nav
      aria-label="Sonuç sayfaları"
      className="flex h-9 items-center gap-1 rounded-sonuc-ic border border-sonuc-vurgu/60 bg-sonuc-ic px-1.5"
    >
      <button
        type="button"
        aria-label="Önceki sayfa"
        disabled={no === 0}
        onClick={() => git(no - 1)}
        className={OK}
      >
        <Ikon ad="asagi" className="size-4 rotate-90" />
      </button>
      <span
        aria-live="polite"
        className="min-w-48 text-center text-body-sm font-bold whitespace-nowrap text-foreground"
      >
        <span className={`mr-2 text-sonuc-vurgu ${SAYI}`}>
          {no + 1} / {SAYFALAR.length}
        </span>
        {SAYFALAR[no].ad}
      </span>
      <button
        type="button"
        aria-label="Sonraki sayfa"
        disabled={no === SAYFALAR.length - 1}
        onClick={() => git(no + 1)}
        className={OK}
      >
        <Ikon ad="asagi" className="size-4 -rotate-90" />
      </button>
    </nav>
  );
}

function Sayfa({
  kod,
  veri,
  programEkipleri,
  secenek,
  ilerleme,
  baslik,
}: {
  kod: (typeof SAYFALAR)[number]["kod"];
  veri: Degerlendirme360Verisi;
  programEkipleri: readonly string[];
  secenek: DonemSecenegi;
  ilerleme: IlerlemeVerisi | null;
  baslik: BaslikYaz;
}) {
  const donemler = secilenDonemler(veri.donemler, secenek);
  // Seçenekteki dönemler aynı sprintin ekip dönemleridir.
  const sprintId = donemler.find((d) => d.sprintId !== null)?.sprintId ?? null;

  if (kod === "genel") {
    return (
      <GenelBakis
        baslik={baslik}
        donemler={donemler}
        programEkipleri={programEkipleri}
        sonuc={veri.programEkipSonuclari[secenek.anahtar] ?? null}
        envanter={veri.envanter}
        sprintId={sprintId}
        ilerleme={
          ilerleme &&
          genelOzet(
            guncelIsaretler({
              ...ilerleme,
              donemler: karsilastirmaDonemleri(
                veri.donemSecenekleri,
                secenek.anahtar,
              ),
            }),
          ).katilimci
        }
        kisiDuzeyi={veri.kisiDuzeyiGosteriliyor}
      />
    );
  }
  if (
    !veri.kisiDuzeyiGosteriliyor ||
    (kod === "degerlendirme" && veri.iliskiler === null)
  ) {
    return (
      <>
        {baslik()}
        <section className={KART}>
          <p className="text-body-md text-muted-foreground">{YETKI_YOK}</p>
        </section>
      </>
    );
  }
  if (kod === "puanlar") {
    return (
      <>
        {baslik()}
        <KatilimciPuanlari
          donemler={donemler}
          iterasyonId={
            veri.envanter === null || veri.envanter === "hata"
              ? null
              : (seciliIterasyonlar(veri.envanter, sprintId).secili
                  ?.iterasyonId ?? null)
          }
          metinGorunur={veri.iliskiler !== null}
        />
      </>
    );
  }
  if (kod === "degerlendirme") {
    return (
      <KimKime
        donemler={donemler}
        programEkipleri={programEkipleri}
        iliskiler={secilenDonemler(veri.iliskiler ?? [], secenek)}
        baslik={baslik}
      />
    );
  }
  return (
    <RolSeviyeleri
      donemler={donemler}
      programEkipleri={programEkipleri}
      baslik={baslik}
    />
  );
}
