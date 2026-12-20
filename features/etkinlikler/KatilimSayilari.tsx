"use client";

import Link from "next/link";

import {
  ESLESMEYEN_KAYITLAR_ADRESI,
  KATILIM_METINLERI as M,
  katilimGorunumu,
  yuzdeMetni,
  type KatilimGorunumu,
} from "@/lib/etkinlik-katilimi";
import {
  DUSUK_KATILIM_ESIGI,
  dusukKatilimli,
  OZET_METINLERI,
} from "@/lib/etkinlik-katilim-ozeti";

import {
  etkinlikDurumu,
  ozetEtkinligi,
  type EkranEtkinligi,
} from "./etkinlikler";
import { DusukKatilimEtiketi } from "./KatilimOzeti";

/** Düşük katılım (E10-T05): oranı hesaplanabilen etkinlikte oran eşiğin altında. */
function dusuk(e: EkranEtkinligi, simdi: Date): boolean {
  return dusukKatilimli(ozetEtkinligi(e, simdi));
}

// Kayıt, etkinlik katılımı ve oran (T10.3 · US-10.2.1, US-10.2.3). Kurallar
// lib/etkinlik-katilimi.ts'te; burada yalnızca metne çevrilir. Detay paneli
// (EtkinlikDetayi · sayilar) ve liste satırı (EtkinlikListesi · satirEki)
// aynı hesabı kullanır.

function gorunum(e: EkranEtkinligi, simdi: Date): KatilimGorunumu {
  return katilimGorunumu(
    {
      gun: e.gun,
      gerceklesti: etkinlikDurumu(e, simdi) === "gerceklesti",
      sprint: e.turKodu === "teknik_atolye",
      kayit: e.kayit,
      katilim: e.katilim,
    },
    simdi,
  );
}

function kayitMetni(k: NonNullable<KatilimGorunumu["kayit"]>): string {
  if (k.durum === "var") return String(k.sayi);
  return k.durum === "kayit_yok" ? M.kayitYok : M.lumaYok;
}

function katilanMetni(k: KatilimGorunumu["katilan"]): string {
  if (k.durum === "sayi") return String(k.sayi);
  return k.durum === "kayit_yok" ? M.kayitYok : M.gerceklesmedi;
}

function oranMetni(o: NonNullable<KatilimGorunumu["oran"]>): string {
  switch (o.durum) {
    case "yuzde":
      return yuzdeMetni(o.yuzde);
    case "kesinlesmedi":
      return M.kesinlesmedi;
    case "kayit_yok":
      return M.kayitYok;
    case "bilinmiyor":
      return M.lumaYok;
  }
}

/** Detay panelindeki "Kayıt ve katılım" bölümü. */
export function KatilimDetayi({
  etkinlik,
  simdi,
}: {
  etkinlik: EkranEtkinligi;
  simdi: Date;
}) {
  const g = gorunum(etkinlik, simdi);
  const dusukMu = dusuk(etkinlik, simdi);
  return (
    <div className="flex flex-col gap-2">
      {dusukMu && <DusukKatilimEtiketi />}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-body-md">
        {g.kayit && (
          <>
            <dt className="text-muted-foreground">{M.kayitOlan}</dt>
            <dd className="tabular-nums">{kayitMetni(g.kayit)}</dd>
          </>
        )}
        <dt className="text-muted-foreground">{M.etkinlikKatilimi}</dt>
        <dd className="tabular-nums">{katilanMetni(g.katilan)}</dd>
        {g.oran && (
          <>
            <dt className="text-muted-foreground">{M.oran}</dt>
            <dd className="tabular-nums">
              {oranMetni(g.oran)}
              {dusukMu && (
                <span className="text-muted-foreground">
                  {" · "}
                  {OZET_METINLERI.esik(DUSUK_KATILIM_ESIGI)}
                </span>
              )}
            </dd>
          </>
        )}
      </dl>
      {g.eslesmeyen > 0 && (
        <p className="text-body-sm text-foreground nokta-warning">
          {M.eslesmedi(g.eslesmeyen)} ·{" "}
          <Link
            href={ESLESMEYEN_KAYITLAR_ADRESI}
            className="underline decoration-gri-dolgu underline-offset-2 hover:decoration-2"
          >
            {M.eslesmeyenlereGit}
          </Link>
        </p>
      )}
    </div>
  );
}

/** Liste satırındaki kısa özet: kayıt · etkinlik katılımı · oran. */
export function KatilimHucresi({
  etkinlik,
  simdi,
}: {
  etkinlik: EkranEtkinligi;
  simdi: Date;
}) {
  const g = gorunum(etkinlik, simdi);
  const parcalar: string[] = [];
  // Luma bilinmiyorsa uzun metin yerine "—": ekranın üstündeki kaynak uyarısı açıklar.
  if (g.kayit)
    parcalar.push(
      `${M.kayitOlan}: ${g.kayit.durum === "bilinmiyor" ? "—" : kayitMetni(g.kayit)}`,
    );
  parcalar.push(
    g.katilan.durum === "sayi"
      ? `${M.etkinlikKatilimi}: ${g.katilan.sayi}`
      : katilanMetni(g.katilan),
  );
  if (g.oran?.durum === "yuzde") parcalar.push(yuzdeMetni(g.oran.yuzde));
  return (
    <span className="flex flex-col gap-1 text-body-sm tabular-nums">
      <span>{parcalar.join(" · ")}</span>
      {dusuk(etkinlik, simdi) && <DusukKatilimEtiketi />}
      {g.eslesmeyen > 0 && (
        <span className="text-foreground nokta-warning">
          {M.eslesmedi(g.eslesmeyen)}
        </span>
      )}
    </span>
  );
}
