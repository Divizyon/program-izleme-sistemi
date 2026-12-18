"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import { AcikUyarilar } from "@/components/AcikUyarilar";
import { Ikon } from "@/components/Ikon";

import { zilSayisiniGetir, zilUyarilariniGetir } from "./actions";
import { yeniUyariGeldi, zilEtiketi, zilRozeti, type ZilOkumasi } from "./zil";

/** Açık uyarı sayısının yeniden okunma aralığı (ms). */
const ZIL_OKUMA_ARALIGI = 60_000;

// Zil ve uyarılar modalı · 195. Zile tıklanınca ekranın ortasında modal
// açılır; açık uyarılar o an okunur (Server Action, rol ve izin sunucuda).
// Yerel <dialog>: odak içeride kalır, Esc kapatır, arkası etkisizdir;
// karartılmış alana tıklayınca da kapanır (ayarlar modalıyla aynı).

export function UyariZiliDugmesi({ sayi }: { sayi: number | null }) {
  const pencere = useRef<HTMLDialogElement>(null);
  const baslikId = useId();
  const [acik, setAcik] = useState(false);
  const [okuma, setOkuma] = useState<ZilOkumasi | null>(null);
  const [okunuyor, okumayiBaslat] = useTransition();
  // Dakikada bir okunan açık uyarı sayısı; artınca zil bir kez sallanır.
  const [sonSayi, setSonSayi] = useState(sayi);
  const [salliyor, setSalliyor] = useState(false);

  // Liste okununca rozet listedeki sayıya uyar.
  const guncelSayi = okuma?.durum === "tamam" ? okuma.uyarilar.length : sonSayi;
  const rozet = zilRozeti(guncelSayi);

  // Sayfa yeniden çizilip sunucudan yeni sayı gelirse onu al.
  const [oncekiProp, setOncekiProp] = useState(sayi);
  if (sayi !== oncekiProp) {
    setOncekiProp(sayi);
    setSonSayi(sayi);
  }
  // Sayı arttıysa (yeni uyarı) zil bir kez sallanır.
  const [gorulenSayi, setGorulenSayi] = useState(sonSayi);
  if (sonSayi !== gorulenSayi) {
    setGorulenSayi(sonSayi);
    if (yeniUyariGeldi(gorulenSayi, sonSayi)) setSalliyor(true);
  }

  // Sekme görünürken dakikada bir, sekmeye dönünce hemen okunur.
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

  useEffect(() => {
    const d = pencere.current;
    if (!d) return;
    if (acik && !d.open) d.showModal();
    else if (!acik && d.open) d.close();
  }, [acik]);

  function ac() {
    setAcik(true);
    okumayiBaslat(async () => {
      setOkuma(await zilUyarilariniGetir());
    });
  }

  const kapat = () => setAcik(false);

  return (
    <>
      <button
        type="button"
        onClick={ac}
        aria-haspopup="dialog"
        aria-expanded={acik}
        aria-label={zilEtiketi(guncelSayi)}
        className="group relative inline-flex size-11 shrink-0 items-center justify-center rounded-kabuk text-foreground transition-colors duration-200 hover:bg-kabuk-uzerine motion-reduce:transition-none"
      >
        {/* Tuvaldeki dolu, iki renkli zil (195): gövde yazı renginde, dil
            kehribar. Menü ikonlarıyla aynı salınım (12°), tepesinden asılı
            gibi. Üstüne gelince ve yeni uyarı gelince kısa, güçlü sallanır.
            Hareketi azaltmada hiçbiri oynamaz. */}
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

      <dialog
        ref={pencere}
        aria-labelledby={baslikId}
        onClose={kapat}
        onClick={(e) => {
          if (e.target === e.currentTarget) kapat();
        }}
        className="fixed inset-0 m-auto w-full max-w-2xl border border-border bg-card p-0 text-foreground shadow-md backdrop:bg-siyah/50"
      >
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 id={baslikId} className="font-heading text-heading-md">
              Uyarılar
            </h2>
            <button
              type="button"
              onClick={kapat}
              aria-label="Uyarıları kapat"
              className="inline-flex size-9 items-center justify-center text-foreground hover:bg-muted"
            >
              <Ikon ad="kapat" />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto" aria-busy={okunuyor}>
            {okunuyor || okuma === null ? (
              <p role="status" className="text-body-sm text-muted-foreground">
                Uyarılar yükleniyor…
              </p>
            ) : okuma.durum === "tamam" ? (
              <AcikUyarilar
                uyarilar={okuma.uyarilar}
                baglantiTiklandi={kapat}
              />
            ) : (
              <p
                role="alert"
                className="text-body-sm text-foreground nokta-destructive"
              >
                {okuma.durum === "yetkisiz"
                  ? "Uyarıları görme izniniz yok."
                  : "Uyarılar okunamadı. Biraz sonra yeniden deneyin."}
              </p>
            )}
          </div>

          <p className="text-body-sm text-muted-foreground">
            Son hesaplamanın açık uyarıları. Geçmiş, süzme ve karar notları
            Uyarılar sayfasında.
          </p>
          <Link
            href="/uyarilar"
            onClick={kapat}
            className="w-fit text-body-md font-medium text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
          >
            Tüm uyarılar
          </Link>
        </div>
      </dialog>
    </>
  );
}
