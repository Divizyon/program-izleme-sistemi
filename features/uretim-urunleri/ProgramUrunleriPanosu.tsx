"use client";

import Image from "next/image";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import "./ProgramUrunleriPanosu.css";
import {
  BELIRTILMEMIS_OLGUNLUK,
  OLGUNLUK_KUTULARI,
  baglantiMetni,
  ikiSutun,
  kategoriler,
  kumulatif,
  type ProgramUrunu,
} from "./program-urunleri";
import { DALLAR, donemler, type DalKodu } from "./sprint-urunleri";

// Ürünler · program, kategori ve olgunluk: tuvalin
// (SilaUrunlerProgram.dc.html, 21.12.2026 - 23.50, Sıla Aktaş) aktarımı.
// Üstte konum ("Tümü › program") ve toplam, sağda kümülatif dönem seçici;
// altta iki kart: gelişim programları ya da programın kategorileri, ve
// olgunluk seviyesi. Kutu alanı ürün sayısıyla orantılı,
// ama adı ve sayısı okunacak boydan küçük olmaz (208). Programa basınca
// kategorileri açılır; kategoriye ya da olgunluğa basınca ürünler pencerede.

/** Program renkleri (tuval: Yazılım çivit, Animasyon camgöbeği, Yeni Medya mor). */
const DAL_RENGI: Record<DalKodu, string> = {
  yazilim: "var(--color-chart-2)",
  animasyon: "var(--color-chart-4)",
  yeni_medya: "var(--color-chart-3)",
};
const TUMU_RENGI = "var(--color-kehribar)";
/** Kategori renkleri sırayla (tuvaldeki serin palet, en yakın seri token'ları). */
const KATEGORI_RENKLERI = [2, 8, 4, 6, 7, 3, 5, 1].map(
  (n) => `var(--color-chart-${n})`,
);
const KUTU_YAZISI = "var(--color-page-acik)";

/** Olgunluk kutusu renkleri (tuval: kehribar, turuncu, pembe, kırmızı). */
const OLGUNLUK_RENGI: Record<
  (typeof OLGUNLUK_KUTULARI)[number]["kod"],
  { z: string; y: string }
> = {
  live: { z: "var(--color-kehribar)", y: "var(--color-kehribar-yazi)" },
  beta: { z: "var(--color-turuncu)", y: KUTU_YAZISI },
  demo: { z: "var(--color-chart-5)", y: KUTU_YAZISI },
  discontinued: { z: "var(--color-destructive)", y: KUTU_YAZISI },
};
const BELIRTILMEMIS_RENGI = {
  z: "var(--color-gri-dolgu)",
  y: "var(--color-foreground)",
};

const degisken = (v: Record<string, string | number>) => v as CSSProperties;

type OlgunlukAnahtari = (typeof OLGUNLUK_KUTULARI)[number]["kod"] | "yok";

type Pencere =
  { tur: "kategori"; ad: string } | { tur: "olgunluk"; kod: OlgunlukAnahtari };

interface Kutu {
  anahtar: string;
  ad: string;
  sayi: number;
  z: string;
  y: string;
  secili: boolean;
  kucuk?: boolean;
  sec: () => void;
}

function KutuDugmesi({ k }: { k: Kutu }) {
  return (
    <button
      type="button"
      className={`sbx${k.kucuk ? " sm" : ""}${k.secili ? " on" : ""}`}
      style={degisken({ flex: Math.max(k.sayi, 1), "--z": k.z, "--y": k.y })}
      aria-pressed={k.secili}
      onClick={k.sec}
    >
      <span>{k.ad}</span>
      <b>{k.sayi}</b>
    </button>
  );
}

function Kutular({ kutular }: { kutular: Kutu[] }) {
  if (kutular.every((k) => k.sayi === 0))
    return <div className="bos">Henüz ürün yok</div>;
  const { sol, sag, solOran, sagOran } = ikiSutun(kutular);
  return (
    <div className="kutular">
      <div className="sutun" style={{ flex: solOran }}>
        {sol.map((k) => (
          <KutuDugmesi key={k.anahtar} k={k} />
        ))}
      </div>
      {sag.length > 0 && (
        <div className="sutun" style={{ flex: sagOran }}>
          {sag.map((k) => (
            <KutuDugmesi key={k.anahtar} k={k} />
          ))}
        </div>
      )}
    </div>
  );
}

function Kart({
  baslik,
  sag,
  children,
}: {
  baslik: string;
  sag?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="pkart" aria-label={baslik}>
      <div className="pkartBas">
        <h2>{baslik}</h2>
        {sag}
      </div>
      {children}
    </section>
  );
}

const olgunlukAnahtari = (u: ProgramUrunu): OlgunlukAnahtari =>
  u.olgunluk ?? "yok";

const olgunlukBilgisi = (k: OlgunlukAnahtari) =>
  k === "yok"
    ? { ad: BELIRTILMEMIS_OLGUNLUK.ad, ...BELIRTILMEMIS_RENGI }
    : {
        ad: OLGUNLUK_KUTULARI.find((o) => o.kod === k)?.ad ?? k,
        ...OLGUNLUK_RENGI[k],
      };

export function ProgramUrunleriPanosu({
  urunler,
  baslik,
}: {
  urunler: ProgramUrunu[];
  baslik: ReactNode;
}) {
  const donemListesi = useMemo(() => donemler(urunler), [urunler]);
  const [donemSira, setDonemSira] = useState(donemListesi.length - 1);
  const [dal, setDal] = useState<DalKodu | null>(null);
  const [pencere, setPencere] = useState<Pencere | null>(null);
  const [acik, setAcik] = useState(false);
  const ddRef = useRef<HTMLDivElement>(null);

  // Açılır liste dışına basınca ya da Esc ile kapanır; pencere Esc ile.
  useEffect(() => {
    if (!acik && !pencere) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAcik(false);
      setPencere(null);
    };
    const tik = (e: MouseEvent) => {
      if (acik && !ddRef.current?.contains(e.target as Node)) setAcik(false);
    };
    document.addEventListener("keydown", tus);
    document.addEventListener("mousedown", tik);
    return () => {
      document.removeEventListener("keydown", tus);
      document.removeEventListener("mousedown", tik);
    };
  }, [acik, pencere]);

  const donemde = kumulatif(urunler, donemListesi, donemSira);
  const programda = dal ? donemde.filter((u) => u.dal === dal) : donemde;
  const dalAdi = dal ? DALLAR.find((d) => d.kod === dal)?.ad : null;
  const P = {
    ad: dalAdi ?? "Tümü",
    renk: dal ? DAL_RENGI[dal] : TUMU_RENGI,
  };

  const programSec = (k: DalKodu | null) => {
    setDal(k);
    setPencere(null);
  };

  const sol: Kutu[] = dal
    ? (() => {
        const liste = kategoriler(programda);
        return liste.map((c, i) => ({
          anahtar: c.ad,
          ad: c.ad,
          sayi: c.sayi,
          z: KATEGORI_RENKLERI[Math.min(i, KATEGORI_RENKLERI.length - 1)],
          y: KUTU_YAZISI,
          kucuk: liste.length > 6,
          secili: pencere?.tur === "kategori" && pencere.ad === c.ad,
          sec: () => setPencere({ tur: "kategori", ad: c.ad }),
        }));
      })()
    : DALLAR.map((d) => ({
        anahtar: d.kod,
        ad: d.ad,
        sayi: donemde.filter((u) => u.dal === d.kod).length,
        z: DAL_RENGI[d.kod],
        y: KUTU_YAZISI,
        secili: false,
        sec: () => programSec(d.kod),
      }));

  const olgunlukSec = (kod: OlgunlukAnahtari) =>
    setPencere({ tur: "olgunluk", kod });
  const belirtilmemis = programda.filter((u) => u.olgunluk === null).length;
  const sag: Kutu[] = OLGUNLUK_KUTULARI.map((o) => ({
    anahtar: o.kod,
    ad: o.ad,
    sayi: programda.filter((u) => u.olgunluk === o.kod).length,
    ...OLGUNLUK_RENGI[o.kod],
    secili: pencere?.tur === "olgunluk" && pencere.kod === o.kod,
    sec: () => olgunlukSec(o.kod),
  }));
  // Tuvaldeki dizilim: solda Yayında ve Demo, sağda Beta ve Durduruldu.
  const [yayinda, beta, demo, durduruldu] = sag;
  const olgunlukKutulari = [yayinda, beta, demo, durduruldu];
  const olgunlukSol = [yayinda, demo];
  const olgunlukSag = [beta, durduruldu];
  // Dört seviyenin altında ince satır; orantıya girmez (208).
  const belirtilmemisKutusu: Kutu = {
    anahtar: "yok",
    ad: BELIRTILMEMIS_OLGUNLUK.ad,
    sayi: belirtilmemis,
    ...BELIRTILMEMIS_RENGI,
    kucuk: true,
    secili: pencere?.tur === "olgunluk" && pencere.kod === "yok",
    sec: () => olgunlukSec("yok"),
  };
  const solToplam = olgunlukSol.reduce((a, k) => a + k.sayi, 0);
  const sagToplam = olgunlukSag.reduce((a, k) => a + k.sayi, 0);

  const penceredekiler = pencere
    ? programda.filter((u) =>
        pencere.tur === "kategori"
          ? u.kategori === pencere.ad
          : olgunlukAnahtari(u) === pencere.kod,
      )
    : [];
  const donem = donemListesi[donemSira];

  return (
    <div className="purt" style={degisken({ "--pc": P.renk })}>
      {baslik}
      <div className="ust">
        <div className="sc">
          <nav aria-label="Konum" className="konum">
            <button
              type="button"
              className={`bc${dal ? " link" : ""}`}
              aria-current={dal ? undefined : "page"}
              onClick={() => programSec(null)}
            >
              <i style={degisken({ "--r": TUMU_RENGI })} />
              Tümü
            </button>
            {dal && (
              <>
                <svg
                  className="ayrac"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 5l7 7-7 7" />
                </svg>
                <span className="bc" aria-current="page">
                  <i style={degisken({ "--r": P.renk })} />
                  {P.ad}
                </span>
              </>
            )}
          </nav>
          <span className="dikey" aria-hidden="true" />
          <span className="toplam">
            <b>{programda.length}</b>ürün
          </span>
        </div>
        <div className="ddKap" ref={ddRef}>
          <button
            type="button"
            className="dd"
            aria-haspopup="listbox"
            aria-expanded={acik}
            onClick={() => setAcik(!acik)}
          >
            <span>Dönem</span>
            <b>{donem ? `${donem.id} · ${donem.ad}` : "Veri yok"}</b>
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M5 8h14l-7 9z" />
            </svg>
          </button>
          {acik && (
            <div className="ddm" role="listbox" aria-label="Dönem">
              {donemListesi.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  role="option"
                  aria-selected={i === donemSira}
                  className="ddi"
                  onClick={() => {
                    setDonemSira(i);
                    setAcik(false);
                    setPencere(null);
                    setDal(null);
                  }}
                >
                  <span>
                    {d.id} · {d.ad}
                  </span>
                  <span className="mn">
                    {kumulatif(urunler, donemListesi, i).length} ürün
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="izgara">
        <Kart baslik={dal ? `${P.ad} · kategoriler` : "Gelişim programları"}>
          <Kutular kutular={sol} />
        </Kart>

        <Kart
          baslik={`${P.ad} · olgunluk seviyesi`}
          sag={<span>{programda.length} ürün</span>}
        >
          {olgunlukKutulari.every((k) => k.sayi === 0) &&
          belirtilmemis === 0 ? (
            <div className="bos">Henüz ürün yok</div>
          ) : (
            <div className="kutular">
              <div className="sutun" style={{ flex: solToplam || 1 }}>
                {olgunlukSol.map((k) => (
                  <KutuDugmesi key={k.anahtar} k={k} />
                ))}
              </div>
              <div className="sutun" style={{ flex: sagToplam || 1 }}>
                {olgunlukSag.map((k) => (
                  <KutuDugmesi key={k.anahtar} k={k} />
                ))}
              </div>
            </div>
          )}
          {belirtilmemis > 0 && <KutuDugmesi k={belirtilmemisKutusu} />}
          <div className="lejant">
            {OLGUNLUK_KUTULARI.map((o) => (
              <span key={o.kod}>
                <i style={degisken({ "--z": OLGUNLUK_RENGI[o.kod].z })} />
                {o.ad} · {o.aciklama}
              </span>
            ))}
            {belirtilmemis > 0 && (
              <span>
                <i style={degisken({ "--z": BELIRTILMEMIS_RENGI.z })} />
                {BELIRTILMEMIS_OLGUNLUK.ad} · {BELIRTILMEMIS_OLGUNLUK.aciklama}
              </span>
            )}
          </div>
        </Kart>
      </div>

      {pencere && (
        <div
          className="pop"
          role="dialog"
          aria-label={
            pencere.tur === "kategori"
              ? pencere.ad
              : olgunlukBilgisi(pencere.kod).ad
          }
        >
          <div className="popBas">
            <div>
              <h3>
                {pencere.tur === "kategori"
                  ? pencere.ad
                  : olgunlukBilgisi(pencere.kod).ad}
              </h3>
              <p>
                {P.ad} · {penceredekiler.length} ürün ·{" "}
                {pencere.tur === "kategori"
                  ? "alt kategori"
                  : "olgunluk seviyesi"}{" "}
                · kümülatif
              </p>
            </div>
            <button
              type="button"
              className="kapat"
              aria-label="Kapat"
              onClick={() => setPencere(null)}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <ul className="popListe">
            {penceredekiler.map((u) => {
              const o = olgunlukBilgisi(olgunlukAnahtari(u));
              const bag = baglantiMetni(u);
              const programAdi = DALLAR.find((d) => d.kod === u.dal)?.ad;
              return (
                <li key={u.id} className="pr">
                  <span className="ph">
                    {u.gorsel ? (
                      <Image
                        src={u.gorsel}
                        alt=""
                        width={46}
                        height={46}
                        unoptimized
                      />
                    ) : (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <circle cx="9" cy="10" r="1.6" />
                        <path d="M21 16l-5-5-8 8" />
                      </svg>
                    )}
                  </span>
                  <span className="prOrta">
                    <b>{u.ad}</b>
                    <small>{u.altYazi}</small>
                    <span className="etiketler">
                      {pencere.tur !== "kategori" && (
                        <span
                          className="tg2"
                          style={degisken({ "--z": o.z, "--y": o.y })}
                        >
                          {o.ad}
                        </span>
                      )}
                      <span className="tg2">
                        {dal ? u.kategori : `${programAdi} · ${u.kategori}`}
                      </span>
                    </span>
                  </span>
                  {bag.adres ? (
                    <a
                      className="go"
                      href={bag.adres}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {bag.metin}
                    </a>
                  ) : (
                    <span className="go yok">{bag.metin}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
