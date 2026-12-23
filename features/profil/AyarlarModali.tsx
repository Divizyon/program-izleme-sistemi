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
import { temaSec, useTema } from "@/components/useTema";
import { useYaziTipi, yaziTipiSec } from "@/components/useYaziTipi";
import { TEMALAR } from "@/lib/tema";
import { YAZI_TIPLERI } from "@/lib/yazi-tipi";

import {
  adSoyadKaydet,
  fotografKaldir,
  fotografYukle,
  parolaDegistir,
  type ProfilSonucu,
} from "./actions";
import { Avatar } from "./Avatar";
import { fotografiHazirla, KABUL_EDILEN_TURLER } from "./fotograf-hazirla";
import { EN_AZ_PAROLA, FOTOGRAF_GECERSIZ, type VeriBaglantisi } from "./profil";
import type { Profil } from "./veri";

// Ayarlar modalı · 181. Ayrı sayfa değil: profil alanından açılır, arka plan
// kararır, kullanıcı aynı sayfada kalır (AC-3, AC-9). Yerel <dialog> kullanılır:
// odak modalın içinde kalır, Esc kapatır, arkası etkisizdir. Solda bölüm
// menüsü (Hesap, Görünüm, Veri, Yardım), sağda seçilen bölüm (AC-4). Ekranın tam
// ortasında açılır (195). Boyutu sabittir: bölüm değişince pencere büyüyüp
// küçülmez, sığmayan içerik sağda kayar (22 Aralık). Veri bölümü (195) yalnız rolün görebildiği veri
// ekranı varsa görünür.

const TUM_BOLUMLER = [
  { anahtar: "hesap", ad: "Hesap" },
  { anahtar: "gorunum", ad: "Görünüm" },
  { anahtar: "veri", ad: "Veri" },
  { anahtar: "yardim", ad: "Yardım" },
] as const;
type Bolum = (typeof TUM_BOLUMLER)[number]["anahtar"];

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
      className="fixed inset-0 m-auto h-176 w-full max-w-3xl overflow-hidden border border-border bg-card p-0 text-foreground shadow-md backdrop:bg-siyah/50"
    >
      <div className="flex h-full flex-col md:flex-row">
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

        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <button
            type="button"
            onClick={kapat}
            aria-label="Ayarları kapat"
            className="absolute top-3 right-3 z-10 inline-flex size-9 items-center justify-center text-foreground hover:bg-muted"
          >
            <Ikon ad="kapat" />
          </button>
          <div
            // Bölüm değişince içerik en üstten başlar.
            key={bolum}
            role="tabpanel"
            id={`${sekmeId}-${bolum}-panel`}
            aria-labelledby={`${sekmeId}-${bolum}`}
            className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain p-6"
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

      <ParolaFormu eposta={profil.eposta} />
    </>
  );
}

const PAROLA_ALANLARI = [
  ["mevcut", "Mevcut parola", "current-password"],
  ["yeni", "Yeni parola", "new-password"],
  ["tekrar", "Yeni parola (tekrar)", "new-password"],
] as const;

function ParolaFormu({ eposta }: { eposta: string }) {
  const [sonuc, setSonuc] = useState<ProfilSonucu | null>(null);
  const [bekliyor, baslat] = useTransition();
  const kimlik = useId();

  function gonder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const veri = new FormData(form);
    const al = (ad: string) => String(veri.get(ad) ?? "");
    baslat(async () => {
      setSonuc(null);
      const s = await parolaDegistir({
        mevcut: al("mevcut"),
        yeni: al("yeni"),
        tekrar: al("tekrar"),
      });
      setSonuc(s);
      if ("tamam" in s) form.reset();
    });
  }

  return (
    <form
      onSubmit={gonder}
      aria-labelledby={`${kimlik}-baslik`}
      className="flex flex-col gap-4 border-t border-border pt-6"
      noValidate
    >
      <h4
        id={`${kimlik}-baslik`}
        className="font-heading text-heading-sm text-foreground"
      >
        Şifre değiştir
      </h4>
      {/* Parola yöneticisi doğru hesabı güncellesin. */}
      <input type="hidden" autoComplete="username" value={eposta} readOnly />
      <div className="grid gap-4 sm:grid-cols-2">
        {PAROLA_ALANLARI.map(([ad, etiket, tamamla]) => (
          <div
            key={ad}
            className={`flex flex-col gap-1 ${ad === "mevcut" ? "sm:col-span-2" : ""}`}
          >
            <label
              htmlFor={`${kimlik}-${ad}`}
              className="text-body-sm font-medium"
            >
              {etiket}
            </label>
            <input
              id={`${kimlik}-${ad}`}
              name={ad}
              type="password"
              className={GIRDI}
              required
              autoComplete={tamamla}
            />
          </div>
        ))}
      </div>
      <p className="text-body-sm text-muted-foreground">
        En az {EN_AZ_PAROLA} karakter.
      </p>
      <div className="flex items-center gap-3">
        <button type="submit" className={DUGME_BIRINCIL} disabled={bekliyor}>
          {bekliyor ? "Değiştiriliyor…" : "Şifreyi değiştir"}
        </button>
        <Mesaj sonuc={sonuc} />
      </div>
    </form>
  );
}

/** Temanın küçük ekranı: menü, vurgu çizgisi, kart, çubuklar ve düğme. */
function OrnekEkran() {
  return (
    <>
      <span className="flex w-8 shrink-0 flex-col gap-1.5 border-r border-kabuk-cizgi bg-kabuk p-1.5">
        <span className="h-1.5 rounded-sm bg-brand" />
        <span className="h-2.5 rounded-sm bg-menu-secili" />
        <span className="h-1 rounded-sm bg-accent" />
        <span className="h-1 rounded-sm bg-accent" />
        <span className="h-1 rounded-sm bg-accent" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="h-3 border-b-2 border-kehribar bg-kabuk" />
        <span className="m-2 flex flex-1 flex-col justify-between rounded-md border border-border bg-card p-2 shadow-card">
          <span className="flex items-center justify-between">
            <span className="h-1.5 w-8 rounded-sm bg-foreground" />
            <span className="h-2.5 w-5 rounded-sm bg-brand" />
          </span>
          <span className="flex h-7 items-end gap-1">
            <span className="h-3 flex-1 rounded-sm bg-chart-1/50" />
            <span className="h-5 flex-1 rounded-sm bg-chart-1" />
            <span className="h-4 flex-1 rounded-sm bg-chart-2" />
            <span className="h-6 flex-1 rounded-sm bg-chart-3" />
            <span className="h-3.5 flex-1 rounded-sm bg-chart-5" />
          </span>
        </span>
      </span>
    </>
  );
}

const TEMA_GRUPLARI = [
  { ad: "Açık temalar", temalar: TEMALAR.filter((t) => !t.koyu) },
  { ad: "Koyu temalar", temalar: TEMALAR.filter((t) => t.koyu) },
];

function GorunumBolumu() {
  const secili = useTema();
  const seciliYazi = useYaziTipi();
  return (
    <>
      <h3 className="font-heading text-heading-md text-foreground">Görünüm</h3>
      <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
        <fieldset className="min-w-0 flex-1">
          <legend className="sr-only">Renk teması</legend>
          <div className="flex flex-col gap-3">
            {TEMA_GRUPLARI.map((g) => (
              <div key={g.ad} role="group" aria-label={g.ad}>
                <p
                  aria-hidden="true"
                  className="pb-1 text-label text-muted-foreground"
                >
                  {g.ad}
                </p>
                {g.temalar.map((t) => (
                  <label
                    key={t.anahtar}
                    className="flex h-9 cursor-pointer items-center gap-3 rounded-md border border-transparent px-2 transition-colors duration-200 hover:bg-muted has-checked:border-brand has-checked:bg-brand/12 has-focus-visible:outline-2 has-focus-visible:outline-ring motion-reduce:transition-none"
                  >
                    <input
                      type="radio"
                      name="tema"
                      value={t.anahtar}
                      checked={secili === t.anahtar}
                      onChange={(e) =>
                        temaSec(t.anahtar, e.currentTarget.nextElementSibling)
                      }
                      className="peer sr-only"
                    />
                    {/* Şerit renklerini kendi data-tema'sından alır. */}
                    <span
                      aria-hidden="true"
                      data-tema={t.anahtar}
                      className="flex h-5 w-10 shrink-0 overflow-hidden rounded-md border border-border"
                    >
                      <span className="flex-1 bg-page" />
                      <span className="flex-1 bg-card" />
                      <span className="flex-1 bg-chart-1" />
                      <span className="flex-1 bg-chart-4" />
                      <span className="flex-1 bg-brand" />
                    </span>
                    <span className="min-w-0 flex-1 font-heading text-body-sm font-bold text-foreground">
                      {t.ad}
                    </span>
                    <span
                      aria-hidden="true"
                      className="size-3.5 shrink-0 rounded-full border border-muted-foreground peer-checked:border-4 peer-checked:border-brand"
                    />
                  </label>
                ))}
              </div>
            ))}
          </div>
        </fieldset>
        <div
          aria-hidden="true"
          className="flex shrink-0 flex-col items-center justify-center gap-3 border-t border-border pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6"
        >
          {/* Örnek kutusu renklerini kendi data-tema'sından alır. */}
          <span
            data-tema={secili}
            className="tema-ornegi flex h-26 w-42 overflow-hidden rounded-md border border-border outline-2 outline-offset-2 outline-brand"
          >
            <OrnekEkran />
          </span>
          <span className="w-42 font-heading text-heading-sm text-foreground">
            {TEMALAR.find((t) => t.anahtar === secili)?.ad}
          </span>
        </div>
      </div>
      <fieldset>
        <legend className="mb-3 text-body-md text-muted-foreground">
          Yazı tipi. Örnekteki sayı ekranlardaki gösterge boyundadır.
        </legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {YAZI_TIPLERI.map((y) => (
            <label
              key={y.anahtar}
              className="flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-md has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="yazi"
                value={y.anahtar}
                checked={seciliYazi === y.anahtar}
                onChange={() => yaziTipiSec(y.anahtar)}
                className="peer sr-only"
              />
              {/* Örnek, yazı tipini kendi data-yazi'sinden alır. */}
              <span
                aria-hidden="true"
                data-yazi={y.anahtar}
                className="mb-1.5 flex h-18 flex-col justify-center rounded-md border border-border px-3 outline-offset-2 outline-foreground peer-checked:outline-2"
              >
                <span className="font-heading text-display text-foreground">
                  %68,4
                </span>
                <span className="truncate font-sans text-label text-muted-foreground">
                  1.171 katılım
                </span>
              </span>
              <span className="font-heading text-body-sm font-bold text-foreground">
                {y.ad}
              </span>
              <span className="text-label text-muted-foreground">
                {y.aciklama}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}

/**
 * Veri bölümü (195): kaynak durumu, eşleşmeyen kayıtlar, erişim kayıtları ve
 * uyarı ayarları sayfalarına bağlantılar. Liste sunucuda role göre süzülür
 * (profil.ts · veriBaglantilari). Bağlantıya tıklanınca bu modal kapanır
 * (layout'ta durduğu için kendiliğinden kapanmaz) ve ekran ayrı sayfa değil,
 * sayfa penceresinde açılır (app/@modal, components/SayfaPenceresi.tsx).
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
        Veri kaynaklarının durumu, kayıtlar ve uyarı ayarları.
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
