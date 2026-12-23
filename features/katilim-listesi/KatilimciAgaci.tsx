"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { Ikon } from "@/components/Ikon";
import { KisiFotografi } from "@/components/KisiFotografi";
import { formatOran } from "@/lib/devam";

import type { AgacKisisi, AgacModeli, Esik, KisiDurumu } from "./agac";
import {
  agacOlcegi,
  agacYerlesimi,
  type GorunurAralik,
  gorunurAraligi,
  baglantiEgrisi,
  EKIP_GENISLIK,
  EKIP_X,
  EKIP_YUKSEKLIK,
  ekipDonusumu,
  ekipKenarlari,
  KART_GENISLIK,
  KART_YUKSEKLIK,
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
  ipucu: "Dalları açmak için soldaki squadlardan birine tıklayın",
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
  /** Kişi kartı: bağlı kişi (kapanış animasyonu bitene kadar durur) ve açık mı. */
  const [acikKisi, setAcikKisi] = useState<string | null>(null);
  const [kartAcik, setKartAcik] = useState(false);
  const kartZamani = useRef<number | undefined>(undefined);
  const kartKaresi = useRef<number | undefined>(undefined);
  /** Her squad tıklamasında artar: bağlantı çizim animasyonu yeniden başlar. */
  const [tur, setTur] = useState(0);
  const kisiDugmeleri = useRef(new Map<string, HTMLButtonElement>());
  // Tuval ölçeği: kutu genişliği ilk çizimden önce ölçülür, boyut değişince güncellenir.
  const kutu = useRef<HTMLDivElement>(null);
  const [kutuGenisligi, setKutuGenisligi] = useState(TUVAL_GENISLIK);
  useLayoutEffect(() => {
    const el = kutu.current;
    if (!el) return;
    const olc = () => setKutuGenisligi(el.clientWidth);
    olc();
    const gozlemci = new ResizeObserver(olc);
    gozlemci.observe(el);
    return () => gozlemci.disconnect();
  }, []);
  const olcek = agacOlcegi(kutuGenisligi);
  /** Squad seçildiği andaki görünen dikey alan (tuval koordinatı); sonra güncellenmez. */
  const [gorunur, setGorunur] = useState<GorunurAralik | undefined>(undefined);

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
          ekipSirasi: secili,
          kisiSayisi: seciliEkip.kisiler.length,
          kartSirasi: kartKisisi ? kartSirasi : null,
        }
      : null,
    gorunur,
  );

  useEffect(
    () => () => {
      clearTimeout(kartZamani.current);
      cancelAnimationFrame(kartKaresi.current ?? 0);
    },
    [],
  );
  const azaltilmis = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Kartı kapatır: önce küçülür, sonra kaldırılır (tasarım). */
  const kartiKapat = (odakVer = true) => {
    const id = acikKisi;
    cancelAnimationFrame(kartKaresi.current ?? 0);
    clearTimeout(kartZamani.current);
    setKartAcik(false);
    kartZamani.current = window.setTimeout(
      () => setAcikKisi(null),
      azaltilmis() ? 0 : 560,
    );
    // Odak, kartı açan kişi düğmesine döner.
    if (odakVer && id)
      requestAnimationFrame(() => kisiDugmeleri.current.get(id)?.focus());
  };
  /** Tasarımdaki davranış: aynı kişi kapatır, başka kişi kartı oraya taşır. */
  const kisiTikla = (id: string) => {
    if (acikKisi === id && kartAcik) return kartiKapat(false);
    clearTimeout(kartZamani.current);
    cancelAnimationFrame(kartKaresi.current ?? 0);
    if (acikKisi !== null && kartAcik) return setAcikKisi(id);
    setAcikKisi(id);
    setKartAcik(false);
    kartKaresi.current = requestAnimationFrame(() => {
      kartKaresi.current = requestAnimationFrame(() => setKartAcik(true));
    });
  };

  const ekipTikla = (ad: string) => {
    clearTimeout(kartZamani.current);
    setAcikKisi(null);
    setKartAcik(false);
    setAcikEkip((a) => (a === ad ? null : ad));
    // Ölçüm yalnız seçim anında: kullanıcı sonra kaydırırsa satırlar yerinde kalır.
    const el = kutu.current;
    if (el && acikEkip !== ad) {
      const ustBar = document.querySelector("header")?.getBoundingClientRect();
      setGorunur(
        gorunurAraligi(
          el.getBoundingClientRect().top,
          window.innerHeight,
          ustBar ? ustBar.bottom : 0,
          olcek,
        ),
      );
    }
    setTur((t) => t + 1);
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
    <div
      ref={kutu}
      className="relative w-full overflow-x-clip"
      style={{ height: y.yukseklik * olcek }}
      onKeyDown={tus}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: TUVAL_GENISLIK,
          height: y.yukseklik,
          // Kutu 1212 px'ten darsa tuval bütün halinde orantılı küçülür;
          // genişse tasarımdaki gibi ortada durur.
          transform: `translateX(${Math.max(0, (kutuGenisligi - TUVAL_GENISLIK * olcek) / 2)}px) scale(${olcek})`,
        }}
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
            className={`katilimcilar-halka ${
              seciliEkip
                ? "katilimcilar-halka-akis stroke-brand"
                : "stroke-border"
            }`}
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
          className="katilimcilar-daire absolute flex items-center justify-center bg-brand text-btn-text"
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
          const acik = acikKisi === k.id && kartAcik;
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
                onClick={() => kisiTikla(k.id)}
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

        {/* Kişi kartı (tasarım): satırların üstünde, seçili satıra ortalı açılır. */}
        {kartKisisi && y.kartUst !== null && (
          <KisiKarti
            kisi={kartKisisi}
            esik={esik}
            sprintAdi={agac.sprintAdi}
            ust={y.kartUst}
            satirUst={y.kisiUst[kartSirasi]}
            acik={kartAcik}
            kapat={() => kartiKapat()}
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
  satirUst,
  acik,
  kapat,
}: {
  kisi: AgacKisisi;
  esik: Esik;
  sprintAdi: string | null;
  /** Açıkken kartın üst kenarı. */
  ust: number;
  /** Kapalıyken kart satırdaki fotoğrafın üstünde 36 px'lik daire olarak durur. */
  satirUst: number;
  acik: boolean;
  kapat: () => void;
}) {
  const kritik = kisi.durum === "kritik";
  const veriYok = kisi.durum === "veri_yok";
  return (
    <div
      role="dialog"
      aria-label={`${kisi.ad} kişi kartı`}
      data-katilimcilar-kart
      className={`katilimcilar-kart absolute z-20 overflow-hidden border-2 bg-card shadow-md ${
        kritik ? "border-destructive" : "border-brand"
      }`}
      style={{
        left: acik ? KISI_X + KART_SOL_PAYI : KISI_X,
        top: acik ? ust : satirUst,
        width: acik ? KART_GENISLIK : KISI_YUKSEKLIK,
        height: acik ? KART_YUKSEKLIK : KISI_YUKSEKLIK,
        borderRadius: acik ? 5 : KISI_YUKSEKLIK / 2,
        opacity: acik ? 1 : 0,
      }}
    >
      <div
        className="katilimcilar-kart-ic absolute top-0 left-0 flex flex-col gap-3.5 p-5"
        style={{
          width: KART_GENISLIK,
          height: KART_YUKSEKLIK,
          opacity: acik ? 1 : 0,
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
    </div>
  );
}
