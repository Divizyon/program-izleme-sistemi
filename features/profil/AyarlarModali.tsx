"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { Ikon } from "@/components/Ikon";
import { DUGME_BIRINCIL, GIRDI } from "@/components/gorunum";
import { moduSec, useMod } from "@/components/useMod";
import { MODLAR, type Mod } from "@/lib/tema";

import {
  adSoyadKaydet,
  fotografKaldir,
  fotografYukle,
  type ProfilSonucu,
} from "./actions";
import { Avatar } from "./Avatar";
import { fotografiHazirla, KABUL_EDILEN_TURLER } from "./fotograf-hazirla";
import { FOTOGRAF_GECERSIZ, type VeriBaglantisi } from "./profil";
import type { Profil } from "./veri";

// Ayarlar modalı · 181. Ayrı sayfa değil: profil alanından açılır, arka plan
// kararır, kullanıcı aynı sayfada kalır (AC-3, AC-9). Yerel <dialog> kullanılır:
// odak modalın içinde kalır, Esc kapatır, arkası etkisizdir. Solda bölüm
// menüsü (Hesap, Görünüm, Veri, Yardım), sağda seçilen bölüm (AC-4). Ekranın tam
// ortasında açılır (195). Veri bölümü (195) yalnız rolün görebildiği veri
// ekranı varsa görünür.

const TUM_BOLUMLER = [
  { anahtar: "hesap", ad: "Hesap" },
  { anahtar: "gorunum", ad: "Görünüm" },
  { anahtar: "veri", ad: "Veri" },
  { anahtar: "yardim", ad: "Yardım" },
] as const;
type Bolum = (typeof TUM_BOLUMLER)[number]["anahtar"];

const MOD_ADLARI: Record<Mod, string> = { gunduz: "Gündüz", gece: "Gece" };

const IKINCIL_DUGME =
  "inline-flex h-10 items-center justify-center gap-2 border border-border bg-card px-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none";

export function AyarlarModali({
  profil,
  acik,
  kapat,
  turuBaslat,
}: {
  profil: Profil;
  acik: boolean;
  kapat: () => void;
  /** Modalı kapatıp tanıtım turunu (207) açar. */
  turuBaslat: () => void;
}) {
  const pencere = useRef<HTMLDialogElement>(null);
  const [bolum, setBolum] = useState<Bolum>("hesap");
  const baslikId = useId();
  const sekmeId = useId();
  const bolumler = TUM_BOLUMLER.filter(
    (b) => b.anahtar !== "veri" || profil.veriBaglantilari.length > 0,
  );

  useEffect(() => {
    const d = pencere.current;
    if (!d) return;
    if (acik && !d.open) {
      // Her açılışta Hesap seçili gelir (AC-4).
      setBolum("hesap");
      d.showModal();
    } else if (!acik && d.open) {
      d.close();
    }
  }, [acik]);

  // Ok tuşlarıyla bölümler arasında gezinme (dikey sekme listesi).
  function sekmeTusu(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const i = bolumler.findIndex((b) => b.anahtar === bolum);
    const yon = e.key === "ArrowDown" ? 1 : -1;
    const sonraki = bolumler[(i + yon + bolumler.length) % bolumler.length];
    if (!sonraki) return;
    setBolum(sonraki.anahtar);
    document.getElementById(`${sekmeId}-${sonraki.anahtar}`)?.focus();
  }

  return (
    <dialog
      ref={pencere}
      aria-labelledby={baslikId}
      onClose={kapat}
      // Dışına (karartılmış alana) tıklanınca kapanır (AC-9).
      onClick={(e) => {
        if (e.target === e.currentTarget) kapat();
      }}
      className="fixed inset-0 m-auto w-full max-w-3xl border border-border bg-card p-0 text-foreground shadow-md backdrop:bg-siyah/50"
    >
      <div className="flex min-h-96 flex-col md:flex-row">
        <nav
          aria-label="Ayarlar bölümleri"
          className="flex shrink-0 flex-col gap-1 border-b border-border bg-sidebar p-4 md:w-48 md:border-r md:border-b-0"
        >
          <h2
            id={baslikId}
            className="mb-3 font-heading text-heading-sm text-foreground"
          >
            Ayarlar
          </h2>
          <div
            role="tablist"
            aria-orientation="vertical"
            className="flex flex-row gap-1 md:flex-col"
          >
            {bolumler.map((b) => {
              const secili = b.anahtar === bolum;
              return (
                <button
                  key={b.anahtar}
                  id={`${sekmeId}-${b.anahtar}`}
                  type="button"
                  role="tab"
                  aria-selected={secili}
                  aria-controls={`${sekmeId}-${b.anahtar}-panel`}
                  tabIndex={secili ? 0 : -1}
                  onClick={() => setBolum(b.anahtar)}
                  onKeyDown={sekmeTusu}
                  className={`h-9 px-3 text-left text-body-md transition-colors duration-200 motion-reduce:transition-none ${
                    secili
                      ? "bg-nav-active font-medium text-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {b.ad}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="relative flex min-w-0 flex-1 flex-col p-6">
          <button
            type="button"
            onClick={kapat}
            aria-label="Ayarları kapat"
            className="absolute top-3 right-3 inline-flex size-9 items-center justify-center text-foreground hover:bg-muted"
          >
            <Ikon ad="kapat" />
          </button>
          <div
            role="tabpanel"
            id={`${sekmeId}-${bolum}-panel`}
            aria-labelledby={`${sekmeId}-${bolum}`}
            className="flex flex-col gap-6"
          >
            {bolum === "hesap" ? (
              <HesapBolumu profil={profil} />
            ) : bolum === "veri" ? (
              <VeriBolumu baglantilar={profil.veriBaglantilari} kapat={kapat} />
            ) : bolum === "yardim" ? (
              <YardimBolumu turuBaslat={turuBaslat} />
            ) : (
              <GorunumBolumu />
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

function Mesaj({ sonuc }: { sonuc: ProfilSonucu | null }) {
  if (!sonuc) return null;
  if ("hata" in sonuc) {
    return (
      <p
        role="alert"
        className="text-body-sm text-foreground nokta-destructive"
      >
        {sonuc.hata}
      </p>
    );
  }
  return (
    <p role="status" className="text-body-sm text-muted-foreground">
      Kaydedildi.
    </p>
  );
}

function HesapBolumu({ profil }: { profil: Profil }) {
  const dosyaGirdisi = useRef<HTMLInputElement>(null);
  const [fotografSonucu, setFotografSonucu] = useState<ProfilSonucu | null>(
    null,
  );
  const [adSonucu, setAdSonucu] = useState<ProfilSonucu | null>(null);
  const [fotografBekliyor, fotografBaslat] = useTransition();
  const [adBekliyor, adBaslat] = useTransition();
  const [ad, setAd] = useState(profil.ad);
  const [soyad, setSoyad] = useState(profil.soyad);
  const adId = useId();
  const soyadId = useId();

  function dosyaSecildi(dosya: File | undefined) {
    if (!dosya) return;
    fotografBaslat(async () => {
      setFotografSonucu(null);
      const jpeg = await fotografiHazirla(dosya);
      if (!jpeg) {
        setFotografSonucu({ hata: FOTOGRAF_GECERSIZ });
        return;
      }
      const form = new FormData();
      form.set(
        "fotograf",
        new File([jpeg], "profil.jpg", { type: "image/jpeg" }),
      );
      setFotografSonucu(await fotografYukle(form));
    });
    // Aynı dosya yeniden seçilebilsin.
    if (dosyaGirdisi.current) dosyaGirdisi.current.value = "";
  }

  function kaldir() {
    fotografBaslat(async () => {
      setFotografSonucu(null);
      setFotografSonucu(await fotografKaldir());
    });
  }

  function kaydet(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    adBaslat(async () => {
      setAdSonucu(null);
      setAdSonucu(await adSoyadKaydet({ ad, soyad }));
    });
  }

  return (
    <>
      <h3 className="font-heading text-heading-md text-foreground">Hesap</h3>

      <section
        aria-label="Profil fotoğrafı"
        className="flex items-center gap-4"
      >
        <Avatar
          ad={profil.ad}
          soyad={profil.soyad}
          fotografAdresi={profil.fotografAdresi}
          boyut="buyuk"
        />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={dosyaGirdisi}
              type="file"
              accept={KABUL_EDILEN_TURLER}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => dosyaSecildi(e.target.files?.[0])}
            />
            <button
              type="button"
              className={IKINCIL_DUGME}
              disabled={fotografBekliyor}
              onClick={() => dosyaGirdisi.current?.click()}
            >
              {profil.fotografAdresi ? "Fotoğrafı değiştir" : "Fotoğraf yükle"}
            </button>
            {profil.fotografAdresi ? (
              <button
                type="button"
                className={IKINCIL_DUGME}
                disabled={fotografBekliyor}
                onClick={kaldir}
              >
                Fotoğrafı kaldır
              </button>
            ) : null}
          </div>
          <p className="text-body-sm text-muted-foreground">
            {fotografBekliyor
              ? "Fotoğraf hazırlanıyor…"
              : "JPEG, PNG ya da WebP. Fotoğraf küçültülüp JPEG olarak kaydedilir."}
          </p>
          <Mesaj sonuc={fotografSonucu} />
        </div>
      </section>

      <form onSubmit={kaydet} className="flex flex-col gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor={adId} className="text-body-sm font-medium">
              Ad
            </label>
            <input
              id={adId}
              className={GIRDI}
              value={ad}
              onChange={(e) => setAd(e.target.value)}
              required
              aria-required="true"
              autoComplete="given-name"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={soyadId} className="text-body-sm font-medium">
              Soyad
            </label>
            <input
              id={soyadId}
              className={GIRDI}
              value={soyad}
              onChange={(e) => setSoyad(e.target.value)}
              autoComplete="family-name"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className={DUGME_BIRINCIL}
            disabled={adBekliyor}
          >
            {adBekliyor ? "Kaydediliyor…" : "Kaydet"}
          </button>
          <Mesaj sonuc={adSonucu} />
        </div>
      </form>

      <dl className="grid gap-x-6 gap-y-2 text-body-md sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">E-posta</dt>
        <dd className="min-w-0 break-words">{profil.eposta}</dd>
        <dt className="text-muted-foreground">Rol</dt>
        <dd>{profil.rolEtiketi}</dd>
      </dl>
    </>
  );
}

function GorunumBolumu() {
  const mod = useMod();
  return (
    <>
      <h3 className="font-heading text-heading-md text-foreground">Görünüm</h3>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-body-md text-muted-foreground">
          Ekranın gece ya da gündüz görünümü. Seçim hemen uygulanır ve bu
          tarayıcıda saklanır.
        </legend>
        {MODLAR.map((m) => (
          <label
            key={m}
            className="flex h-10 cursor-pointer items-center gap-3 border border-border px-4 text-body-md hover:bg-muted has-checked:border-ring"
          >
            <input
              type="radio"
              name="mod"
              value={m}
              checked={mod === m}
              onChange={() => moduSec(m)}
              className="accent-secili"
            />
            {MOD_ADLARI[m]}
          </label>
        ))}
      </fieldset>
    </>
  );
}

/**
 * Veri bölümü (195): kaynak durumu, eşleşmeyen kayıtlar ve erişim kayıtları
 * sayfalarına bağlantılar. Liste sunucuda role göre süzülür
 * (profil.ts · veriBaglantilari). Bağlantıya tıklanınca modal kapanır;
 * sayfa layout'ta durduğu için kendiliğinden kapanmaz.
 */
function VeriBolumu({
  baglantilar,
  kapat,
}: {
  baglantilar: readonly VeriBaglantisi[];
  kapat: () => void;
}) {
  return (
    <>
      <h3 className="font-heading text-heading-md text-foreground">Veri</h3>
      <p className="text-body-md text-muted-foreground">
        Veri kaynaklarının durumu ve kayıtlar.
      </p>
      <ul className="flex flex-col gap-2">
        {baglantilar.map((b) => (
          <li key={b.adres}>
            <Link
              href={b.adres}
              onClick={kapat}
              className="flex h-10 items-center justify-between gap-3 border border-border px-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none"
            >
              {b.ad}
              <Ikon ad="ok" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function YardimBolumu({ turuBaslat }: { turuBaslat: () => void }) {
  return (
    <>
      <h3 className="font-heading text-heading-md text-foreground">Yardım</h3>
      <p className="text-body-md text-muted-foreground">
        Kısa tanıtım turu menüyü, uyarıları ve hesap alanını adım adım gösterir.
      </p>
      <button
        type="button"
        onClick={turuBaslat}
        className={`${DUGME_BIRINCIL} self-start`}
      >
        Turu yeniden başlat
      </button>
    </>
  );
}
