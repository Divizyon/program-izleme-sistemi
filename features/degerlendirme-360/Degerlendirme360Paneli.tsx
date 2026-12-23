"use client";

import { useMemo, useState, useTransition } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import type { DegerlendirmeSayfasi } from "@/lib/degerlendirme-sayfalari";
import {
  GELISIM_PROGRAMLARI,
  type GelisimProgrami,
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
import {
  ornekDegerlendirme,
  ornekProgramEkipleri,
} from "./ornek-degerlendirme";
import { RolSeviyeleri } from "./RolSeviyeleri";
import { type BaslikYaz, KART } from "./sonuc-parcalari";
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
 * seçici; altta dört sayfadan biri. Sayfa ve program menüden, adresle gelir
 * (Sıla Ergezen, 23 Ara); ekranda sayfa geçişi ve program süzgeci yok.
 * Süzgeçler ekran içi durumdur, adrese yazılmaz. Okuma başarısız olursa hata
 * satırı ve "Tekrar dene" çıkar, son okunan veri ekranda kalır (T-3.3).
 * Animasyon ve Yeni Medya'da 360 verisi yok; örnek veri gösterilir
 * (ornek-degerlendirme.ts).
 */
export function Degerlendirme360Paneli({
  ilkVeri,
  ilkHata,
  programEkipleri: yazilimEkipleri = [],
  ilerleme: yazilimIlerlemesi = null,
  program = "yazilim",
  sayfa = "genel",
}: {
  ilkVeri: Degerlendirme360Verisi | null;
  ilkHata: string | null;
  programEkipleri?: readonly string[];
  /** E5-T07: "ilerleme yok" işaretleri (E5-T06); gelene kadar null. */
  ilerleme?: IlerlemeVerisi | null;
  program?: GelisimProgrami;
  sayfa?: DegerlendirmeSayfasi;
}) {
  const [okunan, setVeri] = useState(ilkVeri);
  const [hata, setHata] = useState(ilkHata);
  const [yenileniyor, baslat] = useTransition();
  // Yenile sonrası seçenek listede kaldıysa korunur; kalktıysa (yayından
  // kaldırıldı) en son döneme dönülür (E5-T01).
  const [seciliAnahtar, setSeciliAnahtar] = useState<string | null>(null);
  const programAdi = GELISIM_PROGRAMLARI.find((p) => p.kod === program)?.ad;
  const sayfaAdi = SAYFALAR.find((s) => s.kod === sayfa)?.ad;
  const ornekProgram = program === "yazilim" ? null : program;
  // Örnek veri gerçek okumanın yetkisini izler (kişi düzeyi, kim kimi).
  const kisiDuzeyi = okunan?.kisiDuzeyiGosteriliyor ?? true;
  const iliskiGorur = okunan ? okunan.iliskiler !== null : true;
  const ornek = useMemo(
    () =>
      ornekProgram &&
      ornekDegerlendirme(ornekProgram, {
        okunduguAn: "2026-12-23T09:00:00.000Z",
        kisiDuzeyi,
        iliskiGorur,
      }),
    [ornekProgram, kisiDuzeyi, iliskiGorur],
  );
  const veri = ornek ?? okunan;
  const programEkipleri = ornekProgram
    ? ornekProgramEkipleri(ornekProgram)
    : yazilimEkipleri;
  const ilerleme = ornekProgram ? null : yazilimIlerlemesi;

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
  // "Filtrele" düğmesi olur (PO, 22 Aralık). Süzgeci olmayan sayfada düğme yok.
  const baslik: BaslikYaz = ({ filtreler, etkin = 0 } = {}) => {
    const sol = (
      <h2 className="min-w-0 font-heading text-heading-lg font-extrabold text-foreground">
        {programAdi}
      </h2>
    );
    if (!filtreler)
      return (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {sol}
          {donemSecici}
        </div>
      );
    return (
      <AcilirFiltre sol={sol} sag={donemSecici} etkinSayisi={etkin}>
        {filtreler}
      </AcilirFiltre>
    );
  };
  const sayfaVar = secenek !== null;

  return (
    <div className="flex flex-col gap-5">
      <UstSeritBasligi>
        <h1 className="font-heading text-heading-lg font-bold text-baslik">
          {sayfaAdi}
        </h1>
      </UstSeritBasligi>
      {!sayfaVar && baslik()}

      {hata && !ornekProgram && (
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

      {!veri ? (
        // Hiç başarılı okuma yoksa (F4.4, E4-T07) ortak "Veri yok".
        <p className="text-body-md text-muted-foreground">{VERI_YOK}</p>
      ) : !secenek ? (
        <p className="text-body-md text-muted-foreground">
          Yayımlanmış 360° dönemi yok.
        </p>
      ) : (
        <Sayfa
          kod={sayfa}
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
