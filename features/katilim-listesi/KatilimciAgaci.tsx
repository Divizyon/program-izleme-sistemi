"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import { Ikon } from "@/components/Ikon";
import { KisiFotografi } from "@/components/KisiFotografi";
import { formatOran } from "@/lib/devam";

import type { AgacKisisi, AgacModeli, Esik, KisiDurumu } from "./agac";
import {
  agacYerlesimi,
  baglantiEgrisi,
  EKIP_GENISLIK,
  EKIP_X,
  EKIP_YUKSEKLIK,
  KART_GENISLIK,
  KART_SOL_PAYI,
  kartUst,
  KISI_X,
  KISI_YUKSEKLIK,
  MERKEZ_DAIRE,
  MERKEZ_GENISLIK,
} from "./agac-yerlesimi";

export const AGAC_METINLERI = {
  ipucu: "Dalları açmak için soldaki squad'lardan birine tıkla",
  kritik: "Kritik eşiğin altında",
  ustunde: "Eşiğin üstünde",
  veriYok: "Veri yok",
} as const;

const DURUM_ETIKETI: Record<KisiDurumu, string> = {
  kritik: AGAC_METINLERI.kritik,
  ustunde: AGAC_METINLERI.ustunde,
  veri_yok: AGAC_METINLERI.veriYok,
};

/** Yüzde metni ("%66,1") ya da "veri yok". */
const yuzde = (oran: number | null) =>
  oran === null ? AGAC_METINLERI.veriYok : formatOran(oran);

/** Satır üstü ipucu: devam ve devamsızlık oranı. */
export function kisiIpucu(k: AgacKisisi): string {
  return k.oran === null
    ? `${k.kod}: ${AGAC_METINLERI.veriYok.toLowerCase()}`
    : `${k.kod}: ${formatOran(k.oran)} devam, ${formatOran(100 - k.oran)} devamsızlık`;
}

// tasarim-kurallari-yoksay: kişi düğmesi avatarı sarar; odak halkası avatar gibi tam yuvarlaktır (DESIGN_RULES §7).
const AVATAR_DUGMESI = "shrink-0 rounded-full";

const ERISILEBILIR_DUGME =
  "focus-visible:outline-2 focus-visible:outline-offset-2";

/**
 * Katılımcı ağacı (196): solda "Katılımcılar" düğümü, ondan her ekibe dal;
 * ekibe tıklanınca kişileri sağda açılır, kişiye tıklanınca kişi kartı
 * fotoğraftan büyüyerek açılır. Durum (açık ekip, açık kişi) tarayıcıda
 * tutulur; veri ve eşik sunucudan gelir. Klavye: ekip ve kişi düğmeleri
 * odaklanır, Enter ve Boşluk çalışır, Esc kartı kapatır.
 */
export function KatilimciAgaci({
  agac,
  esik,
  yalnizcaKritik,
}: {
  agac: AgacModeli;
  esik: Esik;
  /** Anahtar açıkken kritik olmayan kişiler soluklaşır. */
  yalnizcaKritik: boolean;
}) {
  const [acikEkip, setAcikEkip] = useState<string | null>(null);
  const [acikKisi, setAcikKisi] = useState<string | null>(null);
  const kisiDugmeleri = useRef(new Map<string, HTMLButtonElement>());

  const secili = agac.ekipler.findIndex((e) => e.ad === acikEkip);
  const seciliEkip = secili >= 0 ? agac.ekipler[secili] : null;
  const yerlesim = agacYerlesimi(
    agac.ekipler.length,
    seciliEkip ? { sira: secili, kisiSayisi: seciliEkip.kisiler.length } : null,
  );
  const kartKisisi = seciliEkip?.kisiler.find((k) => k.id === acikKisi) ?? null;
  const kartSirasi = kartKisisi ? seciliEkip!.kisiler.indexOf(kartKisisi) : -1;

  const ekipTikla = (ad: string) => {
    setAcikKisi(null);
    setAcikEkip((a) => (a === ad ? null : ad));
  };
  const kartiKapat = () => {
    const id = acikKisi;
    setAcikKisi(null);
    // Odak, kartı açan kişi düğmesine döner.
    if (id) requestAnimationFrame(() => kisiDugmeleri.current.get(id)?.focus());
  };
  const tus = (e: KeyboardEvent) => {
    if (e.key === "Escape" && acikKisi) {
      e.stopPropagation();
      kartiKapat();
    }
  };

  const toplamMetni = `${agac.kisiSayisi} kişi · ${agac.ekipSayisi} squad`;
  const ekipSayisi = agac.ekipler.length;

  return (
    <div className="overflow-x-auto" onKeyDown={tus}>
      <div
        className="relative flex"
        style={{ height: yerlesim.yukseklik, minWidth: KISI_X + 520 }}
        data-katilimcilar-agaci
      >
        {/* Bağlantı çizgileri: merkez → ekip ve (seçili) ekip → kişi. */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0"
          width={KISI_X}
          height={yerlesim.yukseklik}
        >
          {agac.ekipler.map((e, i) => {
            const y = yerlesim.ekipUst[i] + EKIP_YUKSEKLIK / 2;
            const on = i === secili;
            return (
              <path
                key={e.ad}
                d={baglantiEgrisi(
                  MERKEZ_GENISLIK / 2 + MERKEZ_DAIRE / 2,
                  yerlesim.merkezY,
                  EKIP_X,
                  y,
                )}
                fill="none"
                strokeWidth={on ? 2.6 : 1.4}
                strokeLinecap="round"
                className={on ? "stroke-brand" : "stroke-border"}
              />
            );
          })}
          {seciliEkip?.kisiler.map((k, i) => (
            <path
              key={k.id}
              d={baglantiEgrisi(
                EKIP_X + EKIP_GENISLIK,
                yerlesim.ekipUst[secili] + EKIP_YUKSEKLIK / 2,
                KISI_X,
                yerlesim.kisiUst[i] + KISI_YUKSEKLIK / 2,
              )}
              fill="none"
              strokeWidth={1.6}
              strokeLinecap="round"
              className={
                k.durum === "kritik"
                  ? "stroke-destructive"
                  : k.durum === "veri_yok"
                    ? "stroke-border"
                    : "stroke-brand"
              }
            />
          ))}
        </svg>

        {/* Merkez düğüm */}
        <div
          className="absolute flex flex-col items-center gap-3 text-center"
          style={{
            left: 0,
            width: MERKEZ_GENISLIK,
            top: yerlesim.merkezY - MERKEZ_DAIRE / 2,
          }}
        >
          <span
            aria-hidden="true"
            className="flex items-center justify-center rounded-md bg-brand text-siyah"
            style={{ width: MERKEZ_DAIRE, height: MERKEZ_DAIRE }}
          >
            <Ikon ad="ekip" className="size-10" />
          </span>
          <span className="flex flex-col">
            <span className="font-heading text-heading-md text-foreground">
              Katılımcılar
            </span>
            <span className="text-body-sm text-muted-foreground">
              {toplamMetni}
            </span>
          </span>
        </div>

        {/* Ekip kartları */}
        {agac.ekipler.map((e, i) => {
          const on = i === secili;
          const geride = secili >= 0 && !on;
          return (
            <button
              key={e.ad}
              type="button"
              aria-expanded={on}
              onClick={() => ekipTikla(e.ad)}
              className={`absolute flex items-center gap-3 border bg-card px-4 text-left shadow-card transition-[transform,opacity,background-color] duration-500 ease-out hover:bg-muted motion-reduce:transition-none ${ERISILEBILIR_DUGME} rounded-md ${
                on
                  ? "z-10 scale-105 border-2 border-brand"
                  : geride
                    ? "scale-95 border-border opacity-60"
                    : "border-border"
              }`}
              style={{
                left: EKIP_X,
                top: yerlesim.ekipUst[i],
                width: EKIP_GENISLIK,
                height: EKIP_YUKSEKLIK,
              }}
            >
              <span className="min-w-9 font-heading text-display text-foreground tabular-nums">
                {e.kisiSayisi}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-heading text-heading-sm text-foreground">
                  {e.ad}
                </span>
                <span className="text-label text-muted-foreground">
                  ort. {formatOran(e.ortalama)}
                </span>
              </span>
            </button>
          );
        })}

        {ekipSayisi > 0 && seciliEkip === null && (
          <p
            className="absolute text-center text-body-md text-muted-foreground"
            style={{
              left: KISI_X,
              right: 16,
              top: yerlesim.merkezY - 12,
            }}
          >
            {AGAC_METINLERI.ipucu}
          </p>
        )}

        {/* Kişi satırları */}
        {seciliEkip?.kisiler.map((k, i) => {
          const kritik = k.durum === "kritik";
          const soluk = yalnizcaKritik && !kritik;
          return (
            <div
              key={k.id}
              data-katilimcilar-dal
              title={kisiIpucu(k)}
              className={`absolute flex items-center gap-3 pr-4 transition-opacity duration-300 motion-reduce:transition-none ${
                soluk ? "opacity-35" : ""
              }`}
              style={{
                left: KISI_X,
                right: 0,
                top: yerlesim.kisiUst[i],
                height: KISI_YUKSEKLIK,
                animationDelay: `${Math.min(i, 20) * 30}ms`,
              }}
            >
              <button
                type="button"
                ref={(el) => {
                  if (el) kisiDugmeleri.current.set(k.id, el);
                  else kisiDugmeleri.current.delete(k.id);
                }}
                aria-label={`${k.ad}, ${k.kod}: kişi kartını aç`}
                aria-expanded={acikKisi === k.id}
                onClick={() => setAcikKisi((a) => (a === k.id ? null : k.id))}
                className={`${AVATAR_DUGMESI} transition-transform duration-200 hover:scale-110 motion-reduce:transition-none ${ERISILEBILIR_DUGME}`}
              >
                <KisiFotografi
                  ad={k.ad}
                  fotografAdresi={k.fotografAdresi}
                  piksel={36}
                  sinif={`size-9 border-2 ${
                    kritik
                      ? "border-destructive"
                      : k.durum === "veri_yok"
                        ? "border-dashed border-muted-foreground"
                        : "border-border"
                  }`}
                />
              </button>
              <span className="w-8 shrink-0 text-label text-muted-foreground tabular-nums">
                {k.kod}
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-sm bg-muted">
                {k.oran !== null && (
                  <span
                    className={`block h-full rounded-sm ${
                      kritik ? "bg-destructive" : "bg-brand"
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, k.oran))}%` }}
                  />
                )}
              </span>
              <span
                className={`w-24 shrink-0 text-right text-body-sm tabular-nums ${
                  k.durum === "veri_yok"
                    ? "text-muted-foreground"
                    : "font-semibold text-foreground"
                } ${kritik ? "nokta-destructive justify-end" : ""}`}
              >
                {yuzde(k.oran)}
                {kritik && <span className="sr-only"> (kritik)</span>}
              </span>
            </div>
          );
        })}

        {/* Kişi kartı */}
        {kartKisisi && (
          <KisiKarti
            kisi={kartKisisi}
            esik={esik}
            sprintAdi={agac.sprintAdi}
            ust={kartUst(yerlesim.kisiUst[kartSirasi], yerlesim.yukseklik)}
            satirOrta={
              yerlesim.kisiUst[kartSirasi] +
              KISI_YUKSEKLIK / 2 -
              kartUst(yerlesim.kisiUst[kartSirasi], yerlesim.yukseklik)
            }
            kapat={kartiKapat}
          />
        )}
      </div>
    </div>
  );
}

function Cubuk({
  etiket,
  oran,
  esik,
}: {
  etiket: string;
  oran: number | null;
  esik: Esik;
}) {
  const kritik = oran !== null && oran < esik;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-body-sm text-muted-foreground">
        <span>{etiket}</span>
        <b
          className={`font-semibold text-foreground ${kritik ? "nokta-destructive" : ""}`}
        >
          {yuzde(oran)}
          {kritik && <span className="sr-only"> (kritik)</span>}
        </b>
      </div>
      <div
        role="img"
        aria-label={`${etiket} ${yuzde(oran)}, eşik %${esik}`}
        className="relative h-3 rounded-sm bg-muted"
      >
        {oran !== null && (
          <span
            className={`absolute inset-y-0 left-0 rounded-sm ${
              kritik ? "bg-destructive" : "bg-brand"
            }`}
            style={{ width: `${Math.min(100, Math.max(0, oran))}%` }}
          />
        )}
        {/* Kritik eşik çizgisi */}
        <span
          aria-hidden="true"
          className="absolute -top-1 -bottom-1 w-0.5 bg-foreground"
          style={{ left: `${esik}%` }}
        />
      </div>
    </div>
  );
}

function KisiKarti({
  kisi,
  esik,
  sprintAdi,
  ust,
  satirOrta,
  kapat,
}: {
  kisi: AgacKisisi;
  esik: Esik;
  sprintAdi: string | null;
  ust: number;
  /** Satırın ortası, kartın üstünden (büyüme kökeni). */
  satirOrta: number;
  kapat: () => void;
}) {
  const kritik = kisi.durum === "kritik";
  return (
    <div
      role="dialog"
      aria-label={`${kisi.ad} kişi kartı`}
      data-katilimcilar-kart
      className={`absolute z-20 flex flex-col gap-3.5 rounded-md border-2 bg-card p-5 shadow-card ${
        kritik ? "border-destructive" : "border-brand"
      }`}
      style={{
        left: KISI_X + KART_SOL_PAYI,
        top: ust,
        width: KART_GENISLIK,
        transformOrigin: `0 ${satirOrta}px`,
      }}
    >
      <div className="flex items-center gap-3.5 pr-10">
        <KisiFotografi
          ad={kisi.ad}
          fotografAdresi={kisi.fotografAdresi}
          piksel={64}
          sinif={`size-16 border-2 ${kritik ? "border-destructive" : "border-border"}`}
        />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-heading text-heading-md text-foreground">
            {kisi.ad}
          </span>
          <span className="truncate text-body-sm text-muted-foreground">
            {kisi.kod} · {kisi.ekip}
          </span>
          <span
            className={`w-fit border border-border px-2 py-0.5 text-label text-foreground ${
              kritik ? "nokta-destructive" : ""
            }`}
          >
            {DURUM_ETIKETI[kisi.durum]}
          </span>
        </div>
      </div>
      <button
        type="button"
        autoFocus
        aria-label="Kişi kartını kapat"
        onClick={kapat}
        className={`absolute top-2.5 right-2.5 flex size-10 items-center justify-center rounded-md text-foreground hover:bg-muted ${ERISILEBILIR_DUGME}`}
      >
        <Ikon ad="kapat" className="size-4" />
      </button>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-heading text-heading-sm text-foreground">
          Katılım oranları
        </span>
        <span className="text-label text-muted-foreground">
          Genel devam{" "}
          <b className="font-semibold text-foreground">{yuzde(kisi.oran)}</b>
        </span>
      </div>
      <Cubuk etiket="Etkinlik katılımı" oran={kisi.oran} esik={esik} />
      <Cubuk
        etiket={
          sprintAdi ? `Sprint katılımı · ${sprintAdi}` : "Sprint katılımı"
        }
        oran={kisi.sprintOrani}
        esik={esik}
      />
      <div className="mt-auto flex items-center gap-2 text-label text-muted-foreground">
        <span aria-hidden="true" className="h-3 w-0.5 bg-foreground" />
        Kritik eşik %{esik}
      </div>
    </div>
  );
}
