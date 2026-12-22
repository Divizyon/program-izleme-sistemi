"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type KeyboardEvent,
} from "react";

import { uyariHedefi } from "@/lib/uyari";

import { zilSayisiniGetir, zilUyarilariniGetir } from "./actions";
import {
  GRUP_ADI,
  OKUNAN_ANAHTARI,
  ayrintiSatirlari,
  bildirimBasligi,
  bildirimGrubu,
  cubukOlcegi,
  goreliZaman,
  kaynakAdresi,
  okunanlariBuda,
  okunanlariCoz,
  okunmamisSayisi,
  sayiYaz,
  type BildirimGrubu,
} from "./bildirim";
import { KonuKarti } from "./KonuKarti";
import {
  yeniUyariGeldi,
  zilEtiketi,
  zilRozeti,
  type ZilOkumasi,
  type ZilUyarisi,
} from "./zil";

/** Açık uyarı sayısının yeniden okunma aralığı (ms). */
const ZIL_OKUMA_ARALIGI = 5 * 60_000;

// Zil ve bildirimler · 195, tuval "Üst bar ile sayfa" (Bildirimler). Zile
// tıklanınca altında 400 px'lik pencere açılır: başlık, "Tümünü okundu say",
// Tümü / Okunmamış sekmeleri ve açık uyarıların listesi. Bir öğeye
// tıklanınca ortada ayrıntı penceresi açılır (ekip ya da katılımcı kartı,
// önceki / sonraki, okundu işareti, kaynağa git). Veri Uyarılar sayfasıyla aynı: son hesaplamanın
// açık uyarıları (zil.ts; rol ve izin sunucuda). Okundu bilgisi bu
// tarayıcıda tutulur (bildirim.ts).

// Gruba göre simge zemini ve rengi. Durum rengi ikonda kullanılabilir
// (DESIGN_RULES §4).
const GRUP_IKONU: Readonly<
  Record<BildirimGrubu, { zemin: string; ikon: string; cizim: string }>
> = {
  kritik: {
    zemin: "bg-destructive-subtle",
    ikon: "text-destructive",
    cizim:
      "M12 9v4M12 17h.01M10.3 3.9L2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  },
  ilerleme: {
    zemin: "bg-muted",
    ikon: "text-foreground",
    cizim: "M12 3a9 9 0 1 0 9 9M12 7v5l3 2",
  },
  destek: {
    zemin: "bg-muted",
    ikon: "text-foreground",
    cizim: "M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.6A8 8 0 1 1 21 12z",
  },
  etkinlik: {
    zemin: "bg-menu-alt-secili",
    ikon: "text-menu-secili-yazi",
    cizim:
      "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  },
  urun: {
    zemin: "bg-menu-alt-secili",
    ikon: "text-menu-secili-yazi",
    cizim: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5",
  },
};

function GrupSimgesi({
  grup,
  buyuk = false,
}: {
  grup: BildirimGrubu;
  buyuk?: boolean;
}) {
  const g = GRUP_IKONU[grup];
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-kabuk ${g.zemin} ${g.ikon} ${
        buyuk ? "size-11" : "size-9.5"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={buyuk ? "size-5" : "size-4.5"}
      >
        <path d={g.cizim} />
      </svg>
    </span>
  );
}

function Ok({ yon }: { yon: "sol" | "sag" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d={yon === "sol" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
    </svg>
  );
}

// İkon düğmeleri (önceki / sonraki / kapat).
const IKON_DUGME =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-kabuk-cizgi bg-kabuk text-foreground transition-[background-color,translate] duration-200 hover:-translate-y-0.5 hover:bg-kabuk-uzerine motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const ALT_DUGME =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md border border-kabuk-cizgi bg-kabuk px-4.5 text-body-md font-semibold whitespace-nowrap text-foreground transition-colors duration-150 hover:bg-kabuk-uzerine motion-reduce:transition-none";

// Okundu bilgisi localStorage'ta; aynı sekmedeki değişiklik bu olayla,
// başka sekmedeki "storage" olayıyla duyulur.
const OKUNAN_OLAYI = "pizle-zil-okunan";

function okunanAbone(bildir: () => void) {
  window.addEventListener(OKUNAN_OLAYI, bildir);
  window.addEventListener("storage", bildir);
  return () => {
    window.removeEventListener(OKUNAN_OLAYI, bildir);
    window.removeEventListener("storage", bildir);
  };
}

function okunanHam(): string | null {
  try {
    return localStorage.getItem(OKUNAN_ANAHTARI);
  } catch {
    return null;
  }
}

const sunucudaYok = () => null;
const hep = () => true;
const hicbir = () => false;
const bosAbone = () => () => {};

/** Okundu bilgisi: localStorage'tan okunur, değişince yazılır. */
function useOkunanlar() {
  const ham = useSyncExternalStore(okunanAbone, okunanHam, sunucudaYok);
  // Sunucuda ve ilk çizimde false: o arada rozet açık sayıyı gösterir.
  const hazir = useSyncExternalStore(bosAbone, hep, hicbir);
  const okunan = useMemo(() => okunanlariCoz(ham), [ham]);

  const yaz = useCallback((yeni: ReadonlySet<string>) => {
    try {
      localStorage.setItem(OKUNAN_ANAHTARI, JSON.stringify([...yeni]));
    } catch {
      // Depolama kapalıysa okundu bilgisi tutulamaz.
    }
    window.dispatchEvent(new Event(OKUNAN_OLAYI));
  }, []);

  return { okunan, hazir, yaz };
}

const acikSayisi = (o: ZilOkumasi) =>
  o.durum === "tamam" ? o.uyarilar.length : null;

export function UyariZiliDugmesi({ ilk }: { ilk: ZilOkumasi }) {
  const kokRef = useRef<HTMLDivElement>(null);
  const zilRef = useRef<HTMLButtonElement>(null);
  const ayrintiRef = useRef<HTMLDialogElement>(null);
  const baslikId = useId();
  const ayrintiBaslikId = useId();

  const [acik, setAcik] = useState(false);
  const [sekme, setSekme] = useState<"tumu" | "okunmamis">("tumu");
  const [secili, setSecili] = useState<number | null>(null);
  // Ayrıntıda öğe değişince içerik yeniden kayarak gelsin diye.
  const [gecis, setGecis] = useState(0);

  const [okuma, setOkuma] = useState<ZilOkumasi | null>(ilk);
  const [okunuyor, okumayiBaslat] = useTransition();
  const { okunan, hazir, yaz } = useOkunanlar();

  // Aralıkla okunan açık uyarı sayısı; artınca zil bir kez sallanır.
  const [sonSayi, setSonSayi] = useState(acikSayisi(ilk));
  const [salliyor, setSalliyor] = useState(false);

  // Adlar yalnız pencere açılınca gelir; sonraki adsız okumalar silmesin.
  const [konular, setKonular] = useState<
    ReadonlyMap<string, ZilUyarisi["konu"]>
  >(new Map());

  const uyarilar: readonly ZilUyarisi[] =
    okuma?.durum === "tamam"
      ? okuma.uyarilar.map((u) => ({ ...u, konu: konular.get(u.id) }))
      : [];
  const okunmamis = okunmamisSayisi(uyarilar, okunan);
  // Liste okunduysa rozet okunmamışları, okunmadıysa açık sayıyı gösterir.
  const rozetSayisi = okuma?.durum === "tamam" && hazir ? okunmamis : sonSayi;
  const rozet = zilRozeti(rozetSayisi);

  // Sayfa yeniden çizilip sunucudan yeni okuma gelirse onu al.
  const [oncekiProp, setOncekiProp] = useState(ilk);
  if (ilk !== oncekiProp) {
    setOncekiProp(ilk);
    setOkuma(ilk);
    setSonSayi(acikSayisi(ilk));
  }
  // Sayı arttıysa (yeni uyarı) zil bir kez sallanır.
  const [gorulenSayi, setGorulenSayi] = useState(sonSayi);
  if (sonSayi !== gorulenSayi) {
    setGorulenSayi(sonSayi);
    if (yeniUyariGeldi(gorulenSayi, sonSayi)) setSalliyor(true);
  }

  // İlk liste sayfayla gelir; sayı ondan sonra değişirse yeniden okunur
  // (rozet okunmamışı göstersin diye).
  const listedekiSayi = useRef(sonSayi);
  useEffect(() => {
    if (sonSayi === listedekiSayi.current) return;
    listedekiSayi.current = sonSayi;
    okumayiBaslat(async () => {
      setOkuma(await zilUyarilariniGetir(false));
    });
  }, [sonSayi]);

  function ziliAcKapat() {
    if (!acik)
      okumayiBaslat(async () => {
        const yeni = await zilUyarilariniGetir(true);
        setOkuma(yeni);
        if (yeni.durum === "tamam")
          setKonular(new Map(yeni.uyarilar.map((u) => [u.id, u.konu])));
      });
    setAcik(!acik);
  }

  // Kapanan uyarıların okundu kaydı atılır.
  useEffect(() => {
    if (okuma?.durum !== "tamam" || !hazir) return;
    const budanmis = okunanlariBuda(okunan, okuma.uyarilar);
    if (budanmis.size !== okunan.size) yaz(budanmis);
  }, [okuma, hazir, okunan, yaz]);

  // Sekme görünürken 5 dakikada bir, sekmeye dönünce hemen okunur.
  useEffect(() => {
    let iptal = false;
    async function oku() {
      if (document.visibilityState !== "visible") return;
      const yeni = await zilSayisiniGetir().catch(() => null);
      if (iptal || yeni === null) return;
      setSonSayi(yeni);
    }
    const aralik = window.setInterval(oku, ZIL_OKUMA_ARALIGI);
    document.addEventListener("visibilitychange", oku);
    return () => {
      iptal = true;
      window.clearInterval(aralik);
      document.removeEventListener("visibilitychange", oku);
    };
  }, []);

  // Pencere: dışına tıklayınca ve Esc'de kapanır.
  useEffect(() => {
    if (!acik) return;
    function disari(e: PointerEvent) {
      if (!kokRef.current?.contains(e.target as Node)) setAcik(false);
    }
    function tus(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") {
        setAcik(false);
        zilRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", disari);
    document.addEventListener("keydown", tus);
    return () => {
      document.removeEventListener("pointerdown", disari);
      document.removeEventListener("keydown", tus);
    };
  }, [acik]);

  // Ayrıntı penceresi yerel <dialog>: odak içeride, arkası etkisiz.
  useEffect(() => {
    const d = ayrintiRef.current;
    if (!d) return;
    if (secili !== null && !d.open) d.showModal();
    else if (secili === null && d.open) d.close();
  }, [secili]);

  function okunduYap(id: string, okundu = true) {
    const yeni = new Set(okunan);
    if (okundu) yeni.add(id);
    else yeni.delete(id);
    yaz(yeni);
  }

  function ayrintiyiAc(i: number) {
    const u = uyarilar[i];
    if (!u) return;
    okunduYap(u.id);
    setAcik(false);
    setSecili(i);
    setGecis((g) => g + 1);
  }

  function adim(fark: number) {
    if (secili === null || uyarilar.length === 0) return;
    const n = (secili + fark + uyarilar.length) % uyarilar.length;
    const u = uyarilar[n];
    if (u) okunduYap(u.id);
    setSecili(n);
    setGecis((g) => g + 1);
  }

  function ayrintiTusu(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key === "ArrowRight") adim(1);
    else if (e.key === "ArrowLeft") adim(-1);
  }

  const gorunen = uyarilar
    .map((u, i) => ({ u, i }))
    .filter(({ u }) => sekme === "tumu" || !okunan.has(u.id));

  const s = secili === null ? null : (uyarilar[secili] ?? null);
  const sGrup = s ? bildirimGrubu(s.tur) : null;
  const olcek = s ? cubukOlcegi(s.deger, s.esik) : null;
  const kaynak = s ? kaynakAdresi(uyariHedefi(s)) : null;

  return (
    <div ref={kokRef} data-tur="uyarilar" className="relative flex">
      <button
        ref={zilRef}
        type="button"
        onClick={ziliAcKapat}
        aria-haspopup="dialog"
        aria-expanded={acik}
        aria-label={zilEtiketi(rozetSayisi)}
        className="group relative inline-flex size-11 shrink-0 items-center justify-center rounded-kabuk text-foreground transition-colors duration-200 hover:bg-kabuk-uzerine motion-reduce:transition-none"
      >
        {/* Tuvaldeki dolu, iki renkli zil: gövde yazı renginde, dil
            kehribar. Yavaş salınır; üstüne gelince ve yeni uyarı gelince
            kısa, güçlü sallanır. Hareketi azaltmada hiçbiri oynamaz. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          data-salliyor={salliyor || undefined}
          onAnimationEnd={() => setSalliyor(false)}
          className={
            salliyor
              ? "zil-ikonu size-6.5 shrink-0 motion-safe:animate-zil-salla"
              : "zil-ikonu size-6.5 shrink-0 motion-safe:animate-salinim motion-safe:group-hover:animate-zil-salla"
          }
        >
          <path
            d="M12 3a6 6 0 0 0-6 6v4l-2 3.5h16L18 13V9a6 6 0 0 0-6-6z"
            className="fill-current"
          />
          <path d="M9.5 19h5a2.5 2.5 0 0 1-5 0z" className="fill-kehribar" />
        </svg>
        {rozet ? (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-menu-alt border-2 border-kabuk bg-destructive px-1 text-label font-bold text-page-acik tabular-nums"
          >
            {rozet}
          </span>
        ) : null}
      </button>

      {acik ? (
        <div
          role="dialog"
          aria-labelledby={baslikId}
          className="absolute -end-2.5 top-full z-50 mt-3 flex max-h-140 w-100 max-w-dvw origin-top-right flex-col overflow-hidden rounded-bildirim border border-kabuk-cizgi bg-kabuk text-foreground shadow-bildirim motion-safe:animate-bildirim-ac"
        >
          <div className="flex items-center gap-2.5 px-4.5 pt-4 pb-2.5">
            <h2
              id={baslikId}
              className="flex-1 font-heading text-heading-sm font-bold"
            >
              Bildirimler
            </h2>
            <button
              type="button"
              onClick={() =>
                yaz(new Set([...okunan, ...uyarilar.map((u) => u.id)]))
              }
              disabled={okunmamis === 0}
              className="h-9 rounded-kabuk-oge px-2.5 text-body-sm font-semibold text-menu-secili-yazi transition-colors duration-150 hover:bg-menu-alt-secili disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent motion-reduce:transition-none"
            >
              Tümünü okundu say
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Bildirim süzgeci"
            className="mx-4.5 mb-2 flex gap-1 rounded-kabuk bg-kabuk-uzerine p-1"
          >
            {(
              [
                ["tumu", "Tümü"],
                ["okunmamis", `Okunmamış (${okunmamis})`],
              ] as const
            ).map(([kod, ad]) => (
              <button
                key={kod}
                type="button"
                role="tab"
                aria-selected={sekme === kod}
                onClick={() => setSekme(kod)}
                className={`h-8.5 flex-1 rounded-kabuk-oge text-center text-body-sm font-semibold transition-colors duration-200 motion-reduce:transition-none ${
                  sekme === kod
                    ? "bg-kabuk text-foreground shadow-sm"
                    : "text-muted-foreground"
                }`}
              >
                {ad}
              </button>
            ))}
          </div>

          <div
            className="overflow-x-hidden overflow-y-auto px-2 pt-1 pb-2.5"
            aria-busy={okunuyor}
          >
            {okuma === null ? (
              <p
                role="status"
                className="px-3 py-7 text-center text-body-sm text-muted-foreground"
              >
                Bildirimler yükleniyor…
              </p>
            ) : okuma.durum !== "tamam" ? (
              <p
                role="alert"
                className="px-3 py-7 text-center text-body-sm text-foreground"
              >
                {okuma.durum === "yetkisiz"
                  ? "Bildirimleri görme izniniz yok."
                  : "Bildirimler okunamadı. Biraz sonra yeniden deneyin."}
              </p>
            ) : gorunen.length === 0 ? (
              <p
                role="status"
                className="px-3 py-7 text-center text-body-sm text-muted-foreground"
              >
                {sekme === "okunmamis"
                  ? "Okunmamış bildirim yok."
                  : "Açık uyarı yok."}
              </p>
            ) : (
              <ul className="flex flex-col">
                {gorunen.map(({ u, i }, k) => {
                  const grup = bildirimGrubu(u.tur);
                  const yeni = !okunan.has(u.id);
                  return (
                    <li key={u.id}>
                      <button
                        type="button"
                        onClick={() => ayrintiyiAc(i)}
                        style={{ animationDelay: `${0.05 + k * 0.05}s` }}
                        className={`relative flex w-full items-start gap-3 rounded-menu py-3 ps-3 pe-7.5 text-left transition-[background-color,translate] duration-200 hover:translate-x-0.5 motion-safe:animate-bildirim-oge motion-reduce:transition-none motion-reduce:hover:translate-x-0 ${
                          yeni
                            ? "bg-menu-secili hover:bg-menu-alt-secili"
                            : "hover:bg-kabuk-uzerine"
                        }`}
                      >
                        <GrupSimgesi grup={grup} />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-body-md font-bold text-foreground">
                            {bildirimBasligi(u)}
                          </span>
                          <span className="line-clamp-2 text-body-sm text-muted-foreground">
                            {u.aciklama}
                          </span>
                          <span className="text-label text-muted-foreground">
                            {goreliZaman(u.ilkGorulme)} · {GRUP_ADI[grup]}
                          </span>
                        </span>
                        {yeni ? (
                          <span
                            aria-label="Okunmadı"
                            className="absolute end-3.5 top-4.5 size-2.5 rounded-full bg-kehribar"
                          />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-kabuk-cizgi px-4.5 py-2.5">
            <Link
              href="/uyarilar"
              onClick={() => setAcik(false)}
              className="text-body-sm font-semibold text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
            >
              Tüm uyarılar
            </Link>
          </div>
        </div>
      ) : null}

      <dialog
        ref={ayrintiRef}
        aria-labelledby={ayrintiBaslikId}
        onClose={() => setSecili(null)}
        onKeyDown={ayrintiTusu}
        onClick={(e) => {
          if (e.target === e.currentTarget) setSecili(null);
        }}
        className="mx-auto mt-8 mb-auto w-140 max-w-dvw rounded-bildirim-ayrinti bg-kabuk p-0 text-foreground shadow-bildirim-ayrinti backdrop:bg-siyah/40 motion-safe:animate-ayrinti-ac"
      >
        {s && sGrup && olcek ? (
          <div className="flex flex-col gap-4.5 px-6 pt-5.5 pb-6">
            <div className="flex items-center gap-3">
              <GrupSimgesi grup={sGrup} buyuk />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-label font-bold tracking-wide text-foreground uppercase">
                  {GRUP_ADI[sGrup]}
                </span>
                <span className="text-label text-muted-foreground">
                  {goreliZaman(s.ilkGorulme)}
                </span>
              </span>
              <span className="me-1 text-label text-muted-foreground tabular-nums">
                {(secili ?? 0) + 1} / {uyarilar.length}
              </span>
              <button
                type="button"
                aria-label="Önceki bildirim"
                onClick={() => adim(-1)}
                className={IKON_DUGME}
              >
                <Ok yon="sol" />
              </button>
              <button
                type="button"
                aria-label="Sonraki bildirim"
                onClick={() => adim(1)}
                className={IKON_DUGME}
              >
                <Ok yon="sag" />
              </button>
              <button
                type="button"
                aria-label="Kapat"
                autoFocus
                onClick={() => setSecili(null)}
                className={IKON_DUGME}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="size-4"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div
              key={gecis}
              className="flex flex-col gap-4 motion-safe:animate-bildirim-oge"
            >
              <h2
                id={ayrintiBaslikId}
                className="font-heading text-heading-lg font-extrabold"
              >
                {bildirimBasligi(s)}
              </h2>
              <p className="text-body-md text-muted-foreground">{s.aciklama}</p>

              {s.konuTuru === "ekip" || s.konuTuru === "katilimci" ? (
                <KonuKarti key={s.id} uyariId={s.id} />
              ) : null}

              <div className="flex flex-col gap-2 rounded-bildirim-kutu bg-kabuk-uzerine p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-body-sm text-muted-foreground">
                    Değer
                  </span>
                  <b className="font-heading text-heading-lg font-extrabold tabular-nums">
                    {sayiYaz(s.deger)}
                  </b>
                </div>
                <div className="relative h-2.5 rounded-menu-alt bg-gri-dolgu">
                  <span
                    style={{ width: `${olcek.doluluk}%` }}
                    className={`absolute inset-y-0 start-0 origin-left rounded-menu-alt motion-safe:animate-cubuk-dol ${
                      sGrup === "kritik" ? "bg-destructive" : "bg-kehribar"
                    }`}
                  />
                  {olcek.esikYeri !== null ? (
                    <i
                      aria-hidden="true"
                      style={{ left: `${olcek.esikYeri}%` }}
                      className="absolute -top-1 -bottom-1 -ms-px w-0.5 bg-foreground"
                    />
                  ) : null}
                </div>
                <span className="text-label text-muted-foreground">
                  {s.esik === null
                    ? "Bu uyarının eşiği yok."
                    : `Siyah çizgi eşiği gösterir (${sayiYaz(s.esik)}).`}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-2.5">
                {ayrintiSatirlari(s).map((r) => (
                  <div
                    key={r.ad}
                    className="flex flex-col gap-1 rounded-bildirim-kutu border border-kabuk-cizgi px-3.5 py-3"
                  >
                    <dt className="text-label text-muted-foreground">{r.ad}</dt>
                    <dd className="text-body-md font-bold text-foreground">
                      {r.deger}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => okunduYap(s.id, !okunan.has(s.id))}
                  className={ALT_DUGME}
                >
                  {okunan.has(s.id)
                    ? "Okunmadı olarak işaretle"
                    : "Okundu olarak işaretle"}
                </button>
                <span className="flex-1" />
                <button
                  type="button"
                  onClick={() => setSecili(null)}
                  className={ALT_DUGME}
                >
                  Kapat
                </button>
                {kaynak ? (
                  <Link
                    href={kaynak}
                    onClick={() => setSecili(null)}
                    className="group/git inline-flex h-11 items-center justify-center gap-2 rounded-md border border-kehribar bg-kehribar px-4.5 text-body-md font-semibold whitespace-nowrap text-kehribar-yazi"
                  >
                    Kaynağa git
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-3.5 transition-transform duration-200 group-hover/git:translate-x-1 motion-reduce:transition-none"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
