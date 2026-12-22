"use client";

import { useSearchParams } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useEffect,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { AcilirSecim } from "@/components/AcilirSecim";
import { Ikon } from "@/components/Ikon";
import {
  ALT_BASLIK,
  BOLUM_BASLIGI,
  DUGME_BIRINCIL,
  GIRDI,
  KUTU,
} from "@/components/gorunum";
import { SATIR, TABLO_BASLIK_SIKI } from "@/components/tablo";
import {
  GELISIM_PROGRAMLARI,
  type GelisimProgrami,
  VARSAYILAN_PROGRAM,
} from "@/lib/gelisim-programi";
import { KISI_PARAMETRESI } from "@/lib/uyari";

import {
  bicimle,
  EN_AZ_SECIM,
  EN_COK_SECIM,
  type EkipSuzgeci,
  hucre,
  ilkRadarSecimi,
  karsilastir,
  OZELLIKLER,
  programdakiler,
  programEkipSayilari,
  RADAR_EN_AZ,
  radarSeciminiDegistir,
  sayfa,
  SAYFA_BOYU,
  sayfaSayisi,
  secimiDegistir,
  suz,
  TUMU,
} from "./liste-karsilastirma";
import type { TumListeKisisi, TumListeModeli } from "./tum-liste";
import {
  donemPuanlari,
  donemYetkinlikleri,
  type KisiYetkinlikleri,
  ortakDonemler,
  PUAN_OLCEGI,
  radarOrani,
  type YetkinlikVerisi,
} from "./yetkinlik";

// Katılımcı listesi ekranının içi (z8r3fedvdk modelinin yeni tasarımı).
//   - Satırın herhangi bir yerine basınca kişinin kartı tıklanan yerden
//     büyüyerek ekranın ortasına gelir: özellikler ve Genel profil.
//   - "Karşılaştır" → seçim kutuları; 2–4 kişi seçip yeniden "Karşılaştır" →
//     kişi kartları ve karşılaştırma kartı yan yana, ekranın ortasında.
//   - Task ve zamanında teslim için veri kaynağı yok: "Veri yok".

// tasarim-kurallari-yoksay: avatar tam yuvarlaktır (DESIGN_RULES §7 izin verir).
const YUVARLAK = "rounded-full";

const RENK = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4"] as const;

/** Radar çizgisi, RENK ile aynı sırada. */
const RADAR_RENGI = [
  "fill-chart-1 stroke-chart-1",
  "fill-chart-2 stroke-chart-2",
  "fill-chart-3 stroke-chart-3",
  "fill-chart-4 stroke-chart-4",
] as const;

const puanBicimi = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

/** Yan yana kart sayısına göre sütun (kişi kartları + karşılaştırma). */
const SUTUN: Record<number, string> = {
  3: "xl:grid-cols-3",
  4: "xl:grid-cols-4",
  5: "xl:grid-cols-5",
};

/** Programda başlamış sprint sayısı (Katıldığı sprint "x / n"). */
const SprintSayisi = createContext(0);

/** Genel profil radarının 360° dönemleri, yetkinlikleri ve puanları. */
const Yetkinlikler = createContext<YetkinlikVerisi>({ durum: "hata" });

/** Sayfa okları: Etkinlikler listesindekiyle aynı (← 1 / 2 →). */
const SAYFA_OKU =
  "inline-flex size-10 items-center justify-center border border-border bg-card text-foreground transition-colors duration-200 hover:bg-muted disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none";
const IKINCIL =
  "inline-flex h-10 items-center justify-center gap-2 border border-border bg-card px-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none";

function basHarfler(ad: string): string {
  return ad
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => (Array.from(p)[0] ?? "").toLocaleUpperCase("tr-TR"))
    .join("");
}

function Avatar({ ad, renk }: { ad: string; renk?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-8 shrink-0 items-center justify-center ${YUVARLAK} font-heading text-label font-semibold ${
        renk ? `${renk} text-chart-yazi` : "bg-muted text-foreground"
      }`}
    >
      {basHarfler(ad)}
    </span>
  );
}

function Cubuk({
  deger,
  enBuyuk,
  renk,
  ad,
}: {
  deger: number;
  enBuyuk: number;
  renk: string;
  ad: string;
}) {
  const genislik = enBuyuk > 0 ? Math.min(100, (deger / enBuyuk) * 100) : 0;
  return (
    <span role="img" aria-label={ad} className="block h-1.5 w-full bg-muted">
      <span
        className={`block h-full origin-left motion-safe:animate-dolum ${renk}`}
        style={{ width: `${genislik}%` }}
      />
    </span>
  );
}

export function TumListeGorunumu({
  model,
  yetkinlik,
}: {
  model: TumListeModeli;
  yetkinlik: YetkinlikVerisi;
}) {
  const { kisiler } = model;
  const toplamSprint = model.sprintAdlari.length;
  const [program, setProgram] = useState<GelisimProgrami>(VARSAYILAN_PROGRAM);
  const [squad, setSquad] = useState<EkipSuzgeci>(TUMU);
  const [arama, setArama] = useState("");
  const [sayfaNo, setSayfaNo] = useState(1);
  const [secimModu, setSecimModu] = useState(false);
  const [secili, setSecili] = useState<string[]>([]);
  // Karşılaştır'a basınca kartlar düğmeden büyüyerek ekranın ortasına gelir.
  const [karsilastirma, setKarsilastirma] = useState<{
    kaynak: DOMRect;
  } | null>(null);
  // Satıra basınca kart ekranın ortasına gelir; kaynak, tıklanan hücrenin yeri.
  const [acikKisi, setAcikKisi] = useState<{
    id: string;
    kaynak: DOMRect;
  } | null>(null);
  // Bildirimden gelen bağlantı (?kisi=) o kişinin kartını açar.
  const adresKisi = useSearchParams().get(KISI_PARAMETRESI);
  const pencere =
    acikKisi ?? (adresKisi ? { id: adresKisi, kaynak: null } : null);
  const aramaId = useId();

  // Program filtresi (Sıla Ergezen, 22 Ara): önce program, sonra o programın
  // ekibi. Program değişince ekip, arama, sayfa ve seçim baştan başlar.
  const programKisileri = useMemo(
    () => programdakiler(kisiler, program),
    [kisiler, program],
  );
  const programSecenekleri = GELISIM_PROGRAMLARI.map((p) => ({
    deger: p.kod,
    etiket: p.ad,
    not: `${programdakiler(kisiler, p.kod).length} kişi`,
  }));
  const ekipSecenekleri = [
    { deger: TUMU, etiket: "Tümü", not: `${programKisileri.length} kişi` },
    ...programEkipSayilari(model.ekipler, kisiler, program).map((e) => ({
      deger: e.ad,
      etiket: e.ad,
      not: `${e.kisi} kişi`,
    })),
  ];

  const harita = useMemo(
    () => new Map(kisiler.map((k) => [k.id, k])),
    [kisiler],
  );
  const suzulen = useMemo(
    () => suz(programKisileri, squad, arama),
    [programKisileri, squad, arama],
  );

  const seciliKisiler = secili
    .map((id) => harita.get(id))
    .filter((k): k is TumListeKisisi => !!k);
  const pencereKisisi = pencere ? harita.get(pencere.id) : undefined;

  const boy = SAYFA_BOYU;
  const toplamSayfa = sayfaSayisi(suzulen.length, boy);
  const etkinSayfa = Math.min(sayfaNo, toplamSayfa);
  const gorunen = sayfa(suzulen, etkinSayfa, boy);

  function karsilastirDugmesi(kaynak: DOMRect) {
    if (!secimModu) {
      setSecimModu(true);
      return;
    }
    if (secili.length >= EN_AZ_SECIM) setKarsilastirma({ kaynak });
  }

  function vazgec() {
    setSecimModu(false);
    setSecili([]);
    setKarsilastirma(null);
  }

  function programiSec(kod: string) {
    const yeni = GELISIM_PROGRAMLARI.find((p) => p.kod === kod)?.kod;
    if (!yeni || yeni === program) return;
    setProgram(yeni);
    setSquad(TUMU);
    setArama("");
    setSayfaNo(1);
    vazgec();
    setAcikKisi(null);
  }

  function kisiyiAc(id: string, kaynak: DOMRect) {
    setAcikKisi({ id, kaynak });
  }

  function kisiyiKapat() {
    setAcikKisi(null);
    // Adres temizlenir ki aynı bildirim kartı yeniden açabilsin.
    if (adresKisi) window.history.replaceState(null, "", "/katilim/liste");
  }

  return (
    <SprintSayisi.Provider value={toplamSprint}>
      <Yetkinlikler.Provider value={yetkinlik}>
        {/* Program ve ekip filtresi: önce program, sonra o programın ekibi. */}
        <section
          aria-label="Program ve ekip filtresi"
          className="flex flex-wrap items-center gap-3"
        >
          <AcilirSecim
            aria-label="Program"
            onEtiket="Program"
            secenekler={programSecenekleri}
            deger={program}
            degisince={programiSec}
            className="rounded-sm"
          />
          <AcilirSecim
            aria-label="Ekip"
            onEtiket="Ekip"
            secenekler={ekipSecenekleri}
            deger={squad}
            degisince={(e) => {
              setSquad(e);
              setSayfaNo(1);
            }}
            className="rounded-sm"
          />
        </section>

        {/* Katılımcılar */}
        <section
          aria-labelledby="liste-baslik"
          className={`${KUTU} flex flex-col gap-4`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="liste-baslik" className={BOLUM_BASLIGI}>
                Katılımcılar
              </h2>
              <p
                className="mt-1 text-body-sm text-muted-foreground"
                aria-live="polite"
              >
                {secimModu
                  ? `Karşılaştırmak için ${EN_AZ_SECIM}–${EN_COK_SECIM} kişi seçin · ${secili.length} / ${EN_COK_SECIM} seçili`
                  : null}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor={aramaId} className="sr-only">
                İsimle ara
              </label>
              <input
                id={aramaId}
                type="search"
                placeholder="İsimle ara"
                value={arama}
                onChange={(e) => {
                  setArama(e.target.value);
                  setSayfaNo(1);
                }}
                className={`${GIRDI} w-44`}
              />
              {secimModu ? (
                <button type="button" className={IKINCIL} onClick={vazgec}>
                  Vazgeç
                </button>
              ) : null}
              <button
                type="button"
                className={DUGME_BIRINCIL}
                disabled={secimModu && secili.length < EN_AZ_SECIM}
                onClick={(e) =>
                  karsilastirDugmesi(e.currentTarget.getBoundingClientRect())
                }
              >
                Karşılaştır{secimModu ? ` (${secili.length})` : ""}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-body-sm">
              <thead>
                <tr className="bg-krem">
                  {secimModu ? (
                    <th className={`${TABLO_BASLIK_SIKI} w-10`}>
                      <span className="sr-only">Seç</span>
                    </th>
                  ) : null}
                  <th className={`${TABLO_BASLIK_SIKI} text-left`}>Ad Soyad</th>
                  <th className={`${TABLO_BASLIK_SIKI} text-left`}>Squad</th>
                  {OZELLIKLER.map((o) => (
                    <th
                      key={o.anahtar}
                      className={`${TABLO_BASLIK_SIKI} text-right whitespace-nowrap`}
                    >
                      {o.kisa}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {gorunen.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-3 py-6 text-center text-muted-foreground"
                    >
                      {programKisileri.length === 0
                        ? "Bu programda henüz veri yok."
                        : "Aramaya uyan katılımcı yok."}
                    </td>
                  </tr>
                ) : (
                  gorunen.map((k) => {
                    const seciliMi = secili.includes(k.id);
                    return (
                      <tr
                        key={k.id}
                        // Klavye ve ekran okuyucu addaki düğmeyi kullanır; onun
                        // tıklaması da buraya gelir.
                        onClick={(e) => {
                          const hucresi = (e.target as Element).closest("td");
                          kisiyiAc(
                            k.id,
                            (
                              hucresi ?? e.currentTarget
                            ).getBoundingClientRect(),
                          );
                        }}
                        className={`${SATIR} cursor-pointer border-t border-border ${seciliMi ? "bg-uzerine" : ""}`}
                      >
                        {secimModu ? (
                          // Seçim kutusu kartı açmaz, yalnızca seçer.
                          <td
                            className="cursor-default px-2.5 py-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={seciliMi}
                              disabled={
                                !seciliMi && secili.length >= EN_COK_SECIM
                              }
                              onChange={() =>
                                setSecili((s) => secimiDegistir(s, k.id))
                              }
                              aria-label={`${k.ad} kişisini karşılaştırmaya ${seciliMi ? "çıkar" : "ekle"}`}
                              className="size-4 accent-secili"
                            />
                          </td>
                        ) : null}
                        <td className="px-2.5 py-2">
                          <button
                            type="button"
                            aria-haspopup="dialog"
                            className="text-left font-medium whitespace-nowrap"
                          >
                            {k.ad}
                          </button>
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap text-muted-foreground">
                          {k.ekip ?? "—"}
                        </td>
                        {OZELLIKLER.map((o) => (
                          <td
                            key={o.anahtar}
                            className={`px-2.5 py-2 text-right whitespace-nowrap tabular-nums ${o.kaynakVar ? "" : "text-muted-foreground"}`}
                          >
                            {hucre(o, k, toplamSprint)}
                          </td>
                        ))}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <nav
            aria-label="Sayfalar"
            className="flex items-center justify-between gap-3"
          >
            <span className="text-body-sm text-muted-foreground">
              {suzulen.length === 0
                ? "0 katılımcı"
                : `${(etkinSayfa - 1) * boy + 1}–${Math.min(etkinSayfa * boy, suzulen.length)} / ${suzulen.length} katılımcı`}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className={SAYFA_OKU}
                disabled={etkinSayfa <= 1}
                onClick={() => setSayfaNo(etkinSayfa - 1)}
                aria-label="Önceki sayfa"
              >
                <Ikon ad="ok" className="size-4 rotate-180" />
              </button>
              <span className="min-w-11 text-center text-body-sm text-muted-foreground tabular-nums">
                {etkinSayfa} / {toplamSayfa}
              </span>
              <button
                type="button"
                className={SAYFA_OKU}
                disabled={etkinSayfa >= toplamSayfa}
                onClick={() => setSayfaNo(etkinSayfa + 1)}
                aria-label="Sonraki sayfa"
              >
                <Ikon ad="ok" className="size-4" />
              </button>
            </div>
          </nav>
        </section>

        {karsilastirma && seciliKisiler.length >= EN_AZ_SECIM ? (
          <OrtayaGelenPencere
            kaynak={karsilastirma.kaynak}
            etiket="Seçilenlerin karşılaştırması"
            genislik="max-w-7xl"
            kapat={() => setKarsilastirma(null)}
          >
            <div className="flex flex-col gap-5 border border-border bg-page p-5">
              <div className="flex flex-wrap items-center gap-3 pe-12">
                <h2 className={BOLUM_BASLIGI}>Seçilenlerin karşılaştırması</h2>
                <Lejant kisiler={seciliKisiler} />
              </div>
              {/* Yan yana dikey kartlar: her kişinin kartı, en sonda karşılaştırma. */}
              <div
                className={`grid gap-5 sm:grid-cols-2 ${SUTUN[seciliKisiler.length + 1] ?? ""}`}
              >
                {seciliKisiler.map((k, i) => (
                  <KisiKarti key={k.id} kisi={k} sira={i} />
                ))}
                <KarsilastirmaKarti kisiler={seciliKisiler} />
              </div>
            </div>
          </OrtayaGelenPencere>
        ) : null}

        {pencereKisisi && pencere ? (
          <OrtayaGelenPencere
            key={pencere.id}
            kaynak={pencere.kaynak}
            etiket={`${pencereKisisi.ad} kartı`}
            genislik="max-w-5xl"
            kapat={kisiyiKapat}
          >
            <Kart kisiler={[pencereKisisi]} tek />
          </OrtayaGelenPencere>
        ) : null}
      </Yetkinlikler.Provider>
    </SprintSayisi.Provider>
  );
}

/**
 * Tek kart (geniş, dikey): üstte kişiler, altında özellikler, en altta
 * Genel profil.
 */
function Kart({
  kisiler,
  tek,
}: {
  kisiler: readonly TumListeKisisi[];
  tek: boolean;
}) {
  return (
    <article
      aria-label={tek ? "Kişi kartı" : "Karşılaştırma kartı"}
      className={`${KUTU} flex w-full flex-col gap-5`}
    >
      <header className="flex flex-wrap gap-x-8 gap-y-3 border-b border-border pb-4">
        {kisiler.map((k, i) => (
          <div key={k.id} className="flex items-center gap-3">
            <Avatar ad={k.ad} renk={RENK[i] ?? "bg-chart-1"} />
            <div className="min-w-0">
              <h3 className={`${ALT_BASLIK} truncate`}>{k.ad}</h3>
              <p className="text-body-sm text-muted-foreground">
                {k.ekip ?? "—"}
              </p>
            </div>
          </div>
        ))}
      </header>
      <OzellikKarsilastirmasi kisiler={kisiler} tek={tek} />
      <GenelProfil kisiler={kisiler} />
    </article>
  );
}

/**
 * Ekrana doğru gelen pencere: tıklanan yerden (isim ya da Karşılaştır)
 * büyüyerek ekranın ortasına gelir, arka plan kararır. Esc, ✕ ya da dışına
 * tıklama kapatır; kapanırken geri küçülür. Hareketi azaltma tercihinde
 * animasyon yoktur.
 */
function OrtayaGelenPencere({
  kaynak,
  etiket,
  genislik,
  kapat,
  children,
}: {
  /** Tıklanan yer; adresten açılınca null, pencere ortada büyür. */
  kaynak: DOMRect | null;
  etiket: string;
  /** Tailwind en çok genişlik sınıfı, ör. "max-w-5xl". */
  genislik: string;
  kapat: () => void;
  children: ReactNode;
}) {
  const pencere = useRef<HTMLDialogElement>(null);
  const kapaniyor = useRef(false);

  const hareketAzalt = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function kaynaktanDonusum(d: HTMLDialogElement): string {
    if (!kaynak) return "scale(0.15)";
    const r = d.getBoundingClientRect();
    const dx = kaynak.left + kaynak.width / 2 - (r.left + r.width / 2);
    const dy = kaynak.top + kaynak.height / 2 - (r.top + r.height / 2);
    return `translate(${dx}px, ${dy}px) scale(0.15)`;
  }

  useEffect(() => {
    const d = pencere.current;
    if (!d) return;
    d.showModal();
    if (hareketAzalt()) return;
    d.animate(
      [
        { transform: kaynaktanDonusum(d), opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    // Yalnız açılışta bir kez çalışır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function kapatAnimasyonlu() {
    const d = pencere.current;
    if (!d || kapaniyor.current) return;
    kapaniyor.current = true;
    if (hareketAzalt()) {
      kapat();
      return;
    }
    const a = d.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: kaynaktanDonusum(d), opacity: 0 },
      ],
      { duration: 300, easing: "ease-in", fill: "forwards" },
    );
    a.onfinish = () => kapat();
  }

  return (
    <dialog
      ref={pencere}
      aria-label={etiket}
      onCancel={(e) => {
        e.preventDefault();
        kapatAnimasyonlu();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) kapatAnimasyonlu();
      }}
      className={`m-auto max-h-screen w-11/12 overflow-y-auto bg-transparent p-0 backdrop:bg-siyah/50 ${genislik}`}
    >
      <div className="relative">
        <button
          type="button"
          onClick={kapatAnimasyonlu}
          aria-label="Kapat"
          className="absolute end-3 top-3 z-10 inline-flex size-9 items-center justify-center bg-card text-foreground hover:bg-muted"
        >
          <Ikon ad="kapat" />
        </button>
        {children}
      </div>
    </dialog>
  );
}

/** Karşılaştırmada bir kişinin dikey kartı: kişi, özellikler, Genel profil. */
function KisiKarti({ kisi, sira }: { kisi: TumListeKisisi; sira: number }) {
  const n = useContext(SprintSayisi);
  const renk = RENK[sira] ?? "bg-chart-1";
  return (
    <article
      aria-label={`${kisi.ad} kartı`}
      className={`${KUTU} flex flex-col gap-4`}
    >
      <header className="flex items-center gap-3 border-b border-border pb-4">
        <Avatar ad={kisi.ad} renk={renk} />
        <div className="min-w-0">
          <h3 className={`${ALT_BASLIK} truncate`}>{kisi.ad}</h3>
          <p className="text-body-sm text-muted-foreground">
            {kisi.ekip ?? "—"}
          </p>
        </div>
      </header>
      <dl className="flex flex-col gap-2.5">
        {OZELLIKLER.map((o) => (
          <div key={o.anahtar} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-body-sm text-muted-foreground">{o.ad}</dt>
              <dd className="font-medium tabular-nums">
                {bicimle(o, kisi, n)}
              </dd>
            </div>
            {o.kaynakVar ? (
              <Cubuk
                deger={o.deger(kisi) ?? 0}
                enBuyuk={o.enBuyuk(n)}
                renk={renk}
                ad={`${o.ad}: ${bicimle(o, kisi, n)}`}
              />
            ) : null}
          </div>
        ))}
      </dl>
      <GenelProfil kisiler={[kisi]} ilk={sira} />
    </article>
  );
}

/**
 * Karşılaştırma kartı (dikey): her özellikte kişilerin çubukları alt alta ve
 * önde olan; en altta herkesin Genel profili üst üste.
 */
function KarsilastirmaKarti({
  kisiler,
}: {
  kisiler: readonly TumListeKisisi[];
}) {
  const n = useContext(SprintSayisi);
  const sonuclar = karsilastir(kisiler);
  return (
    <article
      aria-label="Karşılaştırma kartı"
      className={`${KUTU} flex flex-col gap-4`}
    >
      <header className="flex flex-col gap-2 border-b border-border pb-4">
        <h3 className={ALT_BASLIK}>Karşılaştırma</h3>
        <Lejant kisiler={kisiler} />
      </header>
      <dl className="flex flex-col gap-3">
        {sonuclar.map((s) => (
          <div key={s.ozellik.anahtar} className="flex flex-col gap-1">
            <dt className="flex items-baseline justify-between gap-2 text-body-sm">
              <span className="text-muted-foreground">{s.ozellik.ad}</span>
              <span className="font-medium">{s.metin}</span>
            </dt>
            {kisiler.map((k, i) => (
              <dd
                key={k.id}
                className="grid grid-cols-[1fr_auto] items-center gap-2"
              >
                <Cubuk
                  deger={s.ozellik.deger(k) ?? 0}
                  enBuyuk={s.ozellik.enBuyuk(n)}
                  renk={RENK[i] ?? "bg-chart-1"}
                  ad={`${k.ad}, ${s.ozellik.ad}: ${bicimle(s.ozellik, k, n)}`}
                />
                <span
                  className={`w-16 text-right text-body-sm tabular-nums ${s.ondeOlanlar.includes(k.id) ? "font-semibold" : ""}`}
                >
                  {bicimle(s.ozellik, k, n)}
                </span>
              </dd>
            ))}
          </div>
        ))}
      </dl>
      <GenelProfil kisiler={kisiler} />
    </article>
  );
}

function OzellikKarsilastirmasi({
  kisiler,
  tek,
}: {
  kisiler: readonly TumListeKisisi[];
  tek: boolean;
}) {
  const sonuclar = tek ? [] : karsilastir(kisiler);
  const n = useContext(SprintSayisi);
  return (
    <section
      aria-label="Özellik karşılaştırması"
      className="flex flex-col gap-3"
    >
      <h3 className={ALT_BASLIK}>
        {tek ? "Özellikler" : "Özellik karşılaştırması"}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-body-sm">
          <thead>
            <tr className="bg-krem">
              <th className={`${TABLO_BASLIK_SIKI} text-left`}>Özellik</th>
              {kisiler.map((k, i) => (
                <th key={k.id} className={`${TABLO_BASLIK_SIKI} text-left`}>
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      aria-hidden="true"
                      className={`size-2 ${YUVARLAK} ${RENK[i]}`}
                    />
                    {k.ad}
                  </span>
                </th>
              ))}
              {tek ? null : (
                <th className={`${TABLO_BASLIK_SIKI} text-left`}>Önde olan</th>
              )}
            </tr>
          </thead>
          <tbody>
            {OZELLIKLER.map((o) => {
              const s = sonuclar.find((x) => x.ozellik.anahtar === o.anahtar);
              return (
                <tr key={o.anahtar} className="border-t border-border">
                  <td className="px-2.5 py-2 whitespace-nowrap text-muted-foreground">
                    {o.ad}
                  </td>
                  {kisiler.map((k, i) => {
                    const onde = s?.ondeOlanlar.includes(k.id) ?? false;
                    return (
                      <td key={k.id} className="min-w-28 px-2.5 py-2">
                        <span
                          className={`block tabular-nums ${onde ? "font-semibold" : ""}`}
                        >
                          {bicimle(o, k, n)}
                          {onde && s?.ondeOlanlar.length === 1 ? (
                            <span aria-label="önde" className="ms-1">
                              ★
                            </span>
                          ) : null}
                        </span>
                        {o.kaynakVar ? (
                          <span className="mt-1 block">
                            <Cubuk
                              deger={o.deger(k) ?? 0}
                              enBuyuk={o.enBuyuk(n)}
                              renk={RENK[i] ?? "bg-chart-1"}
                              ad={`${k.ad}, ${o.ad}: ${bicimle(o, k, n)}`}
                            />
                          </span>
                        ) : null}
                      </td>
                    );
                  })}
                  {tek ? null : (
                    <td className="px-2.5 py-2 font-medium whitespace-nowrap">
                      {s?.metin}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Lejant({
  kisiler,
  ilk = 0,
}: {
  kisiler: readonly TumListeKisisi[];
  /** İlk kişinin renk sırası. */
  ilk?: number;
}) {
  return (
    <ul
      className="flex flex-wrap justify-center gap-3 text-body-sm"
      aria-label="Renkler"
    >
      {kisiler.map((k, i) => (
        <li key={k.id} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-2.5 ${RENK[i + ilk]}`} />
          {k.ad}
        </li>
      ))}
    </ul>
  );
}

function GenelProfil({
  kisiler,
  ilk = 0,
}: {
  kisiler: readonly TumListeKisisi[];
  /** İlk kişinin renk sırası. */
  ilk?: number;
}) {
  const veri = useContext(Yetkinlikler);
  return (
    <section
      aria-label="Genel profil"
      className="flex flex-col gap-3 border-t border-border pt-5"
    >
      <h3 className={ALT_BASLIK}>Genel profil</h3>
      {veri.durum === "tamam" ? (
        <YetkinlikRadari kisiler={kisiler} veri={veri.kisiler} ilk={ilk} />
      ) : (
        <p className="text-body-sm text-muted-foreground">
          {veri.durum === "yetkisiz"
            ? "360° yetkinliklerini görme yetkiniz yok."
            : "360° yetkinlikleri okunamadı."}
        </p>
      )}
    </section>
  );
}

/**
 * Radar: eksenler seçili 360° dönemindeki yetkinlikler, şekil kişinin
 * birleşik yetkinlik puanı (merkez 1, dış halka 5). Bir ekseni puansız olan
 * kişinin şekli kapanmaz, yalnız puanlı noktaları görünür.
 */
function YetkinlikRadari({
  kisiler,
  veri,
  ilk,
}: {
  kisiler: readonly TumListeKisisi[];
  veri: KisiYetkinlikleri;
  ilk: number;
}) {
  const kimlikler = kisiler.map((k) => k.id);
  const donemler = ortakDonemler(veri, kimlikler);
  const [donemId, setDonemId] = useState(donemler[0]?.id ?? "");
  const eksenAdlari = donemYetkinlikleri(veri, kimlikler, donemId);
  const [secili, setSecili] = useState(() => ilkRadarSecimi(eksenAdlari));
  const [filtreAcik, setFiltreAcik] = useState(false);
  const donemSeciciId = useId();
  const filtreId = useId();

  if (donemler.length === 0) {
    return (
      <p className="text-body-sm text-muted-foreground">
        Yayımlanmış 360° dönemi yok.
      </p>
    );
  }

  const eksenler = eksenAdlari.filter((a) => secili.includes(a));
  const R = 100;
  const M = 150;
  const m = eksenler.length;
  const nokta = (i: number, oran: number) => {
    const aci = (Math.PI * 2 * i) / m - Math.PI / 2;
    return [
      M + Math.cos(aci) * R * oran,
      M + Math.sin(aci) * R * oran,
    ] as const;
  };
  const cokgen = (oranlar: readonly number[]) =>
    oranlar.map((o, i) => nokta(i, o).join(",")).join(" ");
  const sekiller = kisiler.map((k, i) => ({
    kisi: k,
    renk: RADAR_RENGI[i + ilk] ?? RADAR_RENGI[0],
    puanlar: donemPuanlari(veri, k.id, donemId, eksenler),
  }));
  const puansiz = sekiller.filter((s) => s.puanlar.every((p) => p === null));
  const ozet = sekiller
    .map(
      (s) =>
        `${s.kisi.ad}: ${eksenler
          .map((ad, i) => {
            const p = s.puanlar[i] ?? null;
            return `${ad} ${p === null ? "puan yok" : puanBicimi.format(p)}`;
          })
          .join(", ")}`,
    )
    .join(". ");

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={donemSeciciId} className="text-body-sm">
          Dönem
        </label>
        <select
          id={donemSeciciId}
          value={donemId}
          onChange={(e) => {
            setDonemId(e.target.value);
            setSecili(
              ilkRadarSecimi(
                donemYetkinlikleri(veri, kimlikler, e.target.value),
              ),
            );
          }}
          className={`${GIRDI} w-auto`}
        >
          {donemler.map((d) => (
            <option key={d.id} value={d.id}>
              {d.baslik}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-expanded={filtreAcik}
          aria-controls={filtreId}
          onClick={() => setFiltreAcik((a) => !a)}
          className={IKINCIL}
        >
          <Ikon ad="filtre" />
          Filtrele
          <span className="text-muted-foreground">
            {eksenler.length} / {eksenAdlari.length}
          </span>
        </button>
      </div>
      {filtreAcik ? (
        <fieldset
          id={filtreId}
          className="flex w-full flex-col gap-2 border border-border p-3 motion-safe:animate-belir"
        >
          <legend className="px-1 text-body-sm text-muted-foreground">
            Grafikte gösterilecek yetkinlikler (en az {RADAR_EN_AZ})
          </legend>
          <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
            {eksenAdlari.map((ad) => {
              const acik = secili.includes(ad);
              const kilitli = acik && eksenler.length <= RADAR_EN_AZ;
              return (
                <label
                  key={ad}
                  className={`flex items-center gap-2 text-body-sm ${
                    kilitli ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={acik}
                    disabled={kilitli}
                    onChange={() =>
                      setSecili((s) => radarSeciminiDegistir(s, ad))
                    }
                    className="size-4 accent-secili"
                  />
                  {ad}
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}
      {m < RADAR_EN_AZ ? (
        <p className="text-body-sm text-muted-foreground">
          Bu dönemde grafik için en az {RADAR_EN_AZ} yetkinlik gerekir.
        </p>
      ) : (
        <svg
          viewBox="-70 -10 440 320"
          role="img"
          aria-label={`Genel profil, ${PUAN_OLCEGI.min}–${PUAN_OLCEGI.max} ölçeğinde. ${ozet}`}
          className="mx-auto w-full max-w-md overflow-visible"
        >
          {[0.25, 0.5, 0.75, 1].map((h) => (
            <polygon
              key={h}
              points={cokgen(Array(m).fill(h))}
              className="fill-none stroke-border"
            />
          ))}
          {eksenler.map((ad, i) => {
            const [x, y] = nokta(i, 1);
            const [lx, ly] = nokta(i, 1.2);
            return (
              <g key={ad}>
                <line x1={M} y1={M} x2={x} y2={y} className="stroke-border" />
                <text
                  x={lx}
                  y={ly}
                  textAnchor={
                    Math.abs(lx - M) < 5 ? "middle" : lx > M ? "start" : "end"
                  }
                  dominantBaseline="middle"
                  className="fill-muted-foreground text-body-sm"
                >
                  {ad}
                </text>
              </g>
            );
          })}
          {sekiller.map(({ kisi, renk, puanlar }) => (
            <g key={kisi.id} className={renk}>
              {puanlar.every((p) => p !== null) ? (
                <polygon
                  points={cokgen(puanlar.map(radarOrani))}
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
              ) : null}
              {puanlar.map((p, i) => {
                if (p === null) return null;
                const [x, y] = nokta(i, radarOrani(p));
                return (
                  <circle key={eksenler[i]} cx={x} cy={y} r={3.5}>
                    <title>{`${kisi.ad} · ${eksenler[i]}: ${puanBicimi.format(p)}`}</title>
                  </circle>
                );
              })}
            </g>
          ))}
        </svg>
      )}
      {puansiz.length > 0 && (
        <p className="text-body-sm text-muted-foreground">
          Bu dönemde puanı yok: {puansiz.map((s) => s.kisi.ad).join(", ")}.
        </p>
      )}
    </>
  );
}
