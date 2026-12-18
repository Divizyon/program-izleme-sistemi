"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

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
  ekipDonusumu,
  ekipKenarlari,
  KART_GENISLIK,
  KART_SOL_PAYI,
  KISI_GENISLIK,
  KISI_X,
  KISI_YUKSEKLIK,
  MERKEZ_DAIRE,
  MERKEZ_HALE,
  MERKEZ_HALKA,
  MERKEZ_X,
  MERKEZ_YAZI_ALTI,
  MERKEZ_YAZI_GENISLIK,
  merkezBaglantisi,
  TUVAL_GENISLIK,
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

const ERISILEBILIR_DUGME =
  "focus-visible:outline-2 focus-visible:outline-offset-2";

/**
 * Katılımcı ağacı (196, tasarım: PO-S Katılımcılar V2.1). Solda merkez daire,
 * ondan sağa squad kartları; squad'a tıklayınca kart sağa kayıp büyür, ötekiler
 * geri çekilir, merkezden seçili karta noktalı bir bağlantı akar ve kişiler
 * yelpaze eğrilerle sağda açılır. Kişiye tıklayınca kişi kartı fotoğraftan
 * büyüyerek satırın hemen altında açılır; altındaki satırlar kart kadar iner,
 * hiçbir satır örtülmez. Durum (açık squad, açık kişi) tarayıcıda tutulur;
 * veri ve eşik sunucudan gelir. Klavye: squad ve kişi düğmeleri odaklanır,
 * Enter ve Boşluk çalışır, Esc kartı kapatır.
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
  /** Her squad tıklamasında artar: bağlantı çizim animasyonu yeniden başlar. */
  const [tur, setTur] = useState(0);
  const kisiDugmeleri = useRef(new Map<string, HTMLButtonElement>());

  const secili = agac.ekipler.findIndex((e) => e.ad === acikEkip);
  const seciliEkip = secili >= 0 ? agac.ekipler[secili] : null;
  const kartSirasi = seciliEkip
    ? seciliEkip.kisiler.findIndex((k) => k.id === acikKisi)
    : -1;
  const kartKisisi = kartSirasi >= 0 ? seciliEkip!.kisiler[kartSirasi] : null;
  const y = agacYerlesimi(
    agac.ekipler.length,
    seciliEkip
      ? {
          kisiSayisi: seciliEkip.kisiler.length,
          kartSirasi: kartKisisi ? kartSirasi : null,
        }
      : null,
  );

  const ekipTikla = (ad: string) => {
    setAcikKisi(null);
    setAcikEkip((a) => (a === ad ? null : ad));
    setTur((t) => t + 1);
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
  const seciliKenar = ekipKenarlari(true);

  return (
    <div className="overflow-x-auto" onKeyDown={tus}>
      <div
        className="relative mx-auto"
        style={{ width: TUVAL_GENISLIK, height: y.yukseklik }}
        data-katilimcilar-agaci
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          width={TUVAL_GENISLIK}
          height={y.yukseklik}
        >
          <circle
            cx={MERKEZ_X}
            cy={y.merkezY}
            r={MERKEZ_HALKA}
            fill="none"
            strokeDasharray="3 6"
            className="stroke-border"
          />
          <circle
            cx={MERKEZ_X}
            cy={y.merkezY}
            r={MERKEZ_HALE}
            className="fill-brand/10 stroke-border"
          />
          {agac.ekipler.map((e, i) => {
            const on = i === secili;
            return (
              <path
                key={e.ad}
                d={merkezBaglantisi(
                  y.merkezY,
                  y.ekipOrta[i],
                  ekipKenarlari(on).sol,
                )}
                fill="none"
                strokeWidth={1.4}
                strokeLinecap="round"
                className="stroke-border"
                style={{
                  opacity: on ? 0 : secili >= 0 ? 0.6 : 1,
                  transition: "opacity 0.4s ease",
                }}
              />
            );
          })}
          {seciliEkip && (
            <g key={`merkez-${tur}`}>
              <path
                d={merkezBaglantisi(
                  y.merkezY,
                  y.ekipOrta[secili],
                  seciliKenar.sol,
                )}
                pathLength={1}
                fill="none"
                strokeWidth={2.6}
                strokeLinecap="round"
                className="katilimcilar-merkez-ciz stroke-brand"
              />
              <path
                d={merkezBaglantisi(
                  y.merkezY,
                  y.ekipOrta[secili],
                  seciliEkip ? seciliKenar.sol : 0,
                )}
                fill="none"
                strokeWidth={5}
                strokeLinecap="round"
                className="katilimcilar-akis stroke-brand"
              />
            </g>
          )}
          {seciliEkip?.kisiler.map((k, i) => (
            <path
              key={`${tur}-${k.id}`}
              d={baglantiEgrisi(
                seciliKenar.sag,
                y.ekipOrta[secili],
                KISI_X,
                y.kisiUst[i] + KISI_YUKSEKLIK / 2,
              )}
              pathLength={1}
              fill="none"
              strokeWidth={1.6}
              strokeLinecap="round"
              className={`katilimcilar-ciz ${
                k.durum === "kritik"
                  ? "stroke-destructive"
                  : k.durum === "veri_yok"
                    ? "stroke-border"
                    : "stroke-brand"
              }`}
              style={{ animationDelay: `${20 + Math.min(i, 30) * 35}ms` }}
            />
          ))}
        </svg>

        {/* Merkez düğüm */}
        <div
          aria-hidden="true"
          className="katilimcilar-daire absolute flex items-center justify-center bg-brand text-siyah"
          style={{
            left: MERKEZ_X - MERKEZ_DAIRE / 2,
            top: y.merkezY - MERKEZ_DAIRE / 2,
            width: MERKEZ_DAIRE,
            height: MERKEZ_DAIRE,
          }}
        >
          <Ikon ad="ekip" className="size-11" />
        </div>
        <div
          className="absolute flex flex-col items-center text-center"
          style={{
            left: MERKEZ_X - MERKEZ_YAZI_GENISLIK / 2,
            top: y.merkezY + MERKEZ_YAZI_ALTI,
            width: MERKEZ_YAZI_GENISLIK,
          }}
        >
          <span className="font-heading text-heading-md font-bold text-foreground">
            Katılımcılar
          </span>
          <span className="text-body-sm text-muted-foreground">
            {toplamMetni}
          </span>
        </div>

        {/* Squad kartları */}
        {agac.ekipler.map((e, i) => {
          const on = i === secili;
          const geride = secili >= 0 && !on;
          const { kayma, olcek } = ekipDonusumu(on);
          return (
            <button
              key={e.ad}
              type="button"
              aria-expanded={on}
              onClick={() => ekipTikla(e.ad)}
              className={`katilimcilar-ekip absolute flex origin-left items-center gap-2.5 bg-card px-3.5 text-left hover:bg-muted ${ERISILEBILIR_DUGME} ${
                on
                  ? "z-10 border-2 border-brand ring-4 ring-brand/20"
                  : "border border-border"
              } ${geride ? "opacity-60" : ""}`}
              style={{
                left: EKIP_X,
                top: y.ekipOrta[i] - EKIP_YUKSEKLIK / 2,
                width: EKIP_GENISLIK,
                height: EKIP_YUKSEKLIK,
                transform: `translateX(${kayma}px) scale(${olcek})`,
              }}
            >
              <span className="min-w-9 font-heading text-display font-extrabold text-foreground tabular-nums">
                {e.kisiSayisi}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-heading text-heading-sm font-bold whitespace-nowrap text-foreground">
                  {e.ad}
                </span>
                <span className="text-label text-muted-foreground">
                  ort. {formatOran(e.ortalama)}
                </span>
              </span>
            </button>
          );
        })}

        {agac.ekipler.length > 0 && seciliEkip === null && (
          <p
            className="absolute text-center text-body-md text-muted-foreground"
            style={{ left: 660, top: y.merkezY - 40, width: 440 }}
          >
            {AGAC_METINLERI.ipucu}
          </p>
        )}

        {/* Kişi satırları */}
        {seciliEkip?.kisiler.map((k, i) => {
          const kritik = k.durum === "kritik";
          const soluk = yalnizcaKritik && !kritik;
          const acik = acikKisi === k.id;
          return (
            <div
              key={`${tur}-${k.id}`}
              data-katilimcilar-dal
              title={kisiIpucu(k)}
              className="absolute flex items-center gap-3"
              style={{
                left: KISI_X,
                top: y.kisiUst[i],
                width: KISI_GENISLIK,
                height: KISI_YUKSEKLIK,
                opacity: soluk ? 0.35 : 1,
                animationDelay: `${60 + Math.min(i, 30) * 35}ms`,
              }}
            >
              <button
                type="button"
                ref={(el) => {
                  if (el) kisiDugmeleri.current.set(k.id, el);
                  else kisiDugmeleri.current.delete(k.id);
                }}
                aria-label={`${k.ad}, ${k.kod}: kişi kartını aç`}
                aria-expanded={acik}
                onClick={() => setAcikKisi((a) => (a === k.id ? null : k.id))}
                className={`katilimcilar-daire shrink-0 transition-transform duration-200 hover:scale-115 motion-reduce:transition-none ${ERISILEBILIR_DUGME} ${
                  acik
                    ? `scale-110 ring-4 ${kritik ? "ring-destructive/15" : "ring-brand/20"}`
                    : ""
                }`}
              >
                <KisiFotografi
                  ad={k.ad}
                  fotografAdresi={k.fotografAdresi}
                  piksel={36}
                  sinif={`size-9 border-2 ${
                    kritik
                      ? "border-destructive"
                      : k.durum === "veri_yok"
                        ? "border-dashed border-border"
                        : "border-brand"
                  }`}
                />
              </button>
              <span className="w-8 shrink-0 text-label font-semibold text-muted-foreground">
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
                className={`w-14 shrink-0 text-right text-body-sm font-semibold tabular-nums ${
                  k.durum === "veri_yok"
                    ? "text-muted-foreground"
                    : "text-foreground"
                } ${kritik ? "nokta-destructive justify-end" : ""}`}
              >
                {yuzde(k.oran)}
                {kritik && <span className="sr-only"> (kritik)</span>}
              </span>
            </div>
          );
        })}

        {/* Kişi kartı: seçili satırın hemen altında. */}
        {kartKisisi && y.kartUst !== null && (
          <KisiKarti
            kisi={kartKisisi}
            esik={esik}
            sprintAdi={agac.sprintAdi}
            ust={y.kartUst}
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
  // Çubuk açılışta dolar: ilk çizimde 0, sonraki karede gerçek değer.
  const [dolu, setDolu] = useState(false);
  useEffect(() => {
    const kare = requestAnimationFrame(() => setDolu(true));
    return () => cancelAnimationFrame(kare);
  }, []);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-body-sm text-muted-foreground">
        <span>{etiket}</span>
        <b
          className={`font-bold text-foreground ${kritik ? "nokta-destructive" : ""}`}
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
            className={`katilimcilar-doluluk absolute inset-y-0 left-0 rounded-sm ${
              kritik ? "bg-destructive" : "bg-brand"
            }`}
            style={{
              width: dolu ? `${Math.min(100, Math.max(0, oran))}%` : 0,
            }}
          />
        )}
        {/* Kritik eşik çizgisi */}
        <span
          aria-hidden="true"
          className="absolute -top-1 -bottom-1 -ml-px w-0.5 rounded-sm bg-foreground"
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
  kapat,
}: {
  kisi: AgacKisisi;
  esik: Esik;
  sprintAdi: string | null;
  ust: number;
  kapat: () => void;
}) {
  const kritik = kisi.durum === "kritik";
  const veriYok = kisi.durum === "veri_yok";
  return (
    <div
      role="dialog"
      aria-label={`${kisi.ad} kişi kartı`}
      data-katilimcilar-kart
      className={`absolute z-20 flex flex-col gap-3.5 rounded-md border-2 bg-card p-5 shadow-md ${
        kritik ? "border-destructive" : "border-brand"
      }`}
      style={{
        left: KISI_X + KART_SOL_PAYI,
        top: ust,
        width: KART_GENISLIK,
        height: 300,
        // Büyüme kökeni: satırdaki fotoğrafın ortası.
        transformOrigin: `${-(KART_SOL_PAYI - KISI_YUKSEKLIK / 2)}px -${KISI_YUKSEKLIK / 2 + 8}px`,
      }}
    >
      <div className="flex items-center gap-3.5 pr-10">
        <KisiFotografi
          ad={kisi.ad}
          fotografAdresi={kisi.fotografAdresi}
          piksel={64}
          sinif={`size-16 border-2 ${
            kritik
              ? "border-destructive"
              : veriYok
                ? "border-dashed border-border"
                : "border-brand"
          }`}
        />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-heading text-heading-md font-bold text-foreground">
            {kisi.ad}
          </span>
          <span className="truncate text-body-sm text-muted-foreground">
            {kisi.kod} · {kisi.ekip}
          </span>
          <span
            className={`w-fit rounded-md px-2.5 py-0.5 text-label font-semibold ${
              kritik
                ? "nokta-destructive bg-destructive-subtle text-foreground"
                : veriYok
                  ? "bg-muted text-muted-foreground"
                  : "bg-brand/20 text-foreground"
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
        className={`katilimcilar-daire absolute top-2.5 right-2.5 flex size-10 items-center justify-center text-foreground hover:bg-muted ${ERISILEBILIR_DUGME}`}
      >
        <Ikon ad="kapat" className="size-4" />
      </button>
      <div className="flex items-baseline justify-between gap-2.5">
        <span className="font-heading text-heading-sm font-bold text-foreground">
          Katılım oranları
        </span>
        <span className="text-label text-muted-foreground">
          Genel devam{" "}
          <b className="font-bold text-foreground">{yuzde(kisi.oran)}</b>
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
        <span
          aria-hidden="true"
          className="h-3 w-0.5 rounded-sm bg-foreground"
        />
        Kritik eşik %{esik}
      </div>
    </div>
  );
}
