import Link from "next/link";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { Ikon } from "@/components/Ikon";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";

import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { formatGun, formatTarihSaat } from "@/lib/tarih";

import { katilimciDetayinaEris } from "./detay";
import type { EtkinlikDetayi, SonucEtiketi } from "./etkinlikler";
import { katilimciAktifliginiKur } from "./gunluk-aktiflik";
import {
  type AktiflikDetayVerisi,
  aktiflikDetayiniOku,
  detayVerisiniOku,
} from "./veri";

// Bölüm kartı: yuvarlak köşe, hafif gölge; açılışta aşağıdan yükselerek belirir.
const KART =
  "flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

// Tablo başlığı tek şerit: krem bant, koyu Montserrat, uçları yuvarlak.
// globals.css'teki thead taban stilinin yerine geçer.
const TABLO_BASLIK =
  "border-b-0 whitespace-nowrap px-2.5 py-2 font-heading text-heading-sm text-foreground first:rounded-s-xl last:rounded-e-xl";

const TABLO_HUCRE = "border-b border-border px-2.5 py-2";

// Tarih, durum ve sayı sütunları içerik kadar dar; kalan genişlik etkinlik
// adına kalır.
const DAR = "w-px whitespace-nowrap";

/**
 * Katıldığı / Devamsız / Devam oranı sayaç kartı: beyaz kart; etiket kenar
 * menüsündeki turuncunun düz (metalik olmayan) hâliyle bir hap. Üzerine
 * gelince kart hafifçe yükselir ve zemine soldan üstten sağ alta açılan hafif
 * turuncu bir geçiş belirir (::before, opaklıkla).
 */
function Sayac({
  sira,
  etiket,
  deger,
  ek,
}: {
  sira: number;
  etiket: string;
  deger: number | string;
  ek: string | null;
}) {
  return (
    <div
      style={{ animationDelay: `${sira * 60}ms` }}
      className="relative isolate flex flex-col items-start gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-card transition-[translate,box-shadow] duration-200 ease-out before:absolute before:inset-0 before:-z-10 before:rounded-2xl before:bg-linear-to-br before:from-brand/5 before:to-brand/25 before:opacity-0 before:transition-opacity before:duration-200 before:ease-out hover:-translate-y-0.5 hover:shadow-md hover:before:opacity-100 motion-safe:animate-belir motion-reduce:transition-none motion-reduce:before:transition-none"
    >
      <dt className="rounded-full bg-brand px-2.5 py-0.5 font-heading text-heading-sm text-primary-foreground">
        {etiket}
      </dt>
      <dd className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-heading text-heading-lg text-foreground tabular-nums">
          {deger}
        </span>
        {ek && (
          <span className="text-body-sm text-muted-foreground tabular-nums">
            {ek}
          </span>
        )}
      </dd>
    </div>
  );
}

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  404: "Katılımcı bulunamadı.",
  503: "Erişim kaydı yazılamadığı için katılımcı bilgisi gösterilemiyor.",
} as const;

// Renk token'ları DESIGN.md'den; Tailwind sınıfları tam yazılır ki derlemede
// bulunabilsin. Durum rengi yalnızca ikonda ve tonlu zeminde; yazı text
// rengindedir (DESIGN_RULES §4, §8 ".state").
const ZEMIN: Record<SonucEtiketi["renk"], string> = {
  success: "bg-success-subtle",
  warning: "bg-warning-subtle",
  destructive: "bg-destructive-subtle",
  notr: "bg-muted",
};

const IKON: Record<SonucEtiketi["renk"], string> = {
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  notr: "text-muted-foreground",
};

/** Etkinliğin durum etiketi; metin her zaman yazılır (AC-22.2). */
function SonucRozeti({ etiket }: { etiket: SonucEtiketi | null }) {
  if (etiket === null) {
    return (
      <span className="text-muted-foreground">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Henüz gerçekleşmedi</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-body-sm font-medium text-foreground ${ZEMIN[etiket.renk]}`}
    >
      <span aria-hidden="true" className={IKON[etiket.renk]}>
        {etiket.ikon}
      </span>
      {etiket.metin}
    </span>
  );
}

/**
 * Dijital Günlük aktifliği (E4-T02): programa başladığından bu yana kayıt
 * bıraktığı program günü sayısı ve gün gün girdi sayısı. Girdilerin saati ve
 * içeriği gösterilmez; girdi sayısı orana girmez.
 */
function GunlukAktifligi({
  detay,
  veri,
}: {
  detay: EtkinlikDetayi;
  veri: AktiflikDetayVerisi;
}) {
  if (veri.durum === "hata") {
    return (
      <p
        role="alert"
        className="text-body-md text-foreground nokta-destructive"
      >
        Dijital Günlük verisi okunamadı. Sayfayı yenileyip tekrar deneyin.
      </p>
    );
  }
  if (veri.durum === "yetkisiz") {
    return (
      <p
        role="alert"
        className="text-body-md text-foreground nokta-destructive"
      >
        Günlük verisini görme izniniz yok.
      </p>
    );
  }
  if (veri.durum === "gorunum_yok") {
    return (
      <p role="status" className="text-body-md text-muted-foreground">
        Dijital Günlük aktiflik görünümü henüz yok.
      </p>
    );
  }
  const aktiflik = katilimciAktifliginiKur({
    ...veri,
    programaBaslangic: detay.programaBaslangic,
  });
  return (
    <>
      <p className="text-body-md">
        <span className="text-muted-foreground">
          Kayıt bıraktığı program günü:
        </span>{" "}
        <span className="tabular-nums">
          {aktiflik.kayitliGun}/{aktiflik.toplamGun}
        </span>
      </p>
      {aktiflik.satirlar.length === 0 ? (
        <p role="status" className="text-body-md text-muted-foreground">
          Programa başladığı tarihten bu yana program günü yok.
        </p>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full xl:w-auto border-separate border-spacing-0 text-left text-body-md">
            <caption className="sr-only">Gün gün Dijital Günlük kaydı</caption>
            <thead>
              <tr className="bg-krem">
                <th scope="col" className={TABLO_BASLIK}>
                  Gün
                </th>
                <th scope="col" className={TABLO_BASLIK}>
                  Durum
                </th>
                <th scope="col" className={`${TABLO_BASLIK} text-right`}>
                  Girdi
                </th>
              </tr>
            </thead>
            <tbody>
              {aktiflik.satirlar.map((s) => (
                <tr key={s.gun} className={SATIR}>
                  <th
                    scope="row"
                    className={`${TABLO_HUCRE} ${DAR} font-normal tabular-nums ${ILK_HUCRE}`}
                  >
                    <span className={`block ${ILK_HUCRE_ICERIK}`}>
                      {formatGun(s.gun)}
                    </span>
                  </th>
                  <td className={`${TABLO_HUCRE} whitespace-nowrap`}>
                    {!s.programGunu
                      ? `Program dışı · ${s.girdiSayisi} girdi`
                      : s.girdiSayisi > 0
                        ? "Kayıt var"
                        : "Kayıt yok"}
                  </td>
                  <td
                    className={`${TABLO_HUCRE} ${DAR} text-right tabular-nums`}
                  >
                    {s.girdiSayisi} girdi
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function EtkinlikTablosu({ detay }: { detay: EtkinlikDetayi }) {
  if (detay.satirlar.length === 0) {
    return (
      <p role="status" className="text-body-md text-muted-foreground">
        Programa başladığı tarihten sonra katılım alınan etkinlik yok.
      </p>
    );
  }
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-0 text-left text-body-md">
        <caption className="sr-only">Katılım alınan etkinlikler</caption>
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={TABLO_BASLIK}>
              Tarih
            </th>
            <th scope="col" className={TABLO_BASLIK}>
              Etkinlik
            </th>
            <th scope="col" className={TABLO_BASLIK}>
              Durum
            </th>
          </tr>
        </thead>
        <tbody>
          {detay.satirlar.map((s) => (
            <tr key={s.id} className={SATIR}>
              <td className={`${TABLO_HUCRE} ${DAR} tabular-nums ${ILK_HUCRE}`}>
                <span className={`block ${ILK_HUCRE_ICERIK}`}>
                  {formatTarihSaat(s.baslangic)}
                </span>
              </td>
              <td className={`${TABLO_HUCRE} font-medium`}>{s.baslik}</td>
              <td className={`${TABLO_HUCRE} ${DAR}`}>
                <SonucRozeti etiket={s.etiket} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Katılımcı detay ekranı (T-23.2) ve etkinlik bazlı katılım detayı (T-22.1).
 * Rol sunucuda kontrol edilir; yetkisi olmayan role ekran hiç render edilmez.
 * Her açılış erişim kaydına yazılır.
 */
export async function KatilimciDetayiEkrani({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sonuc = await katilimciDetayinaEris({
    oturum: await oturumuOku(),
    katilimciId: id,
    depo: erisimKaydiDeposu,
    veriOku: detayVerisiniOku,
  });

  if (sonuc.durum !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {UYARILAR[sonuc.durum]}
        </p>
      </main>
    );
  }

  const { veri } = sonuc.detay;
  const aktiflik = await aktiflikDetayiniOku(id);
  const detay =
    veri.durum === "tamam" || veri.durum === "gorunum_yok" ? veri.detay : null;

  const ad = detay?.ad ?? "Katılımcı detayı";
  const durumMetni = detay
    ? detay.devreDisi
      ? "Devre dışı"
      : !detay.aktif
        ? "Pasif"
        : null
    : null;

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <Link
        href="/katilim/katilimcilar"
        className="group/geri inline-flex w-fit items-center gap-1.5 rounded-full py-1 text-body-sm text-muted-foreground transition-colors duration-200 hover:text-foreground"
      >
        <Ikon
          ad="ok"
          className="size-4 rotate-180 transition-transform duration-200 ease-out group-hover/geri:-translate-x-0.5 motion-reduce:transition-none"
        />
        Katılımcı devam listesi
      </Link>

      <header className="flex items-center gap-4 motion-safe:animate-belir">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-foreground font-heading text-heading-lg text-background"
        >
          {ad.charAt(0).toLocaleUpperCase("tr")}
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-heading-lg text-foreground">{ad}</h1>
          {detay && (
            <ul className="flex flex-wrap items-center gap-2 text-body-sm text-foreground">
              <li className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5">
                <Ikon ad="ekip" className="size-3.5 text-muted-foreground" />
                {detay.ekip ?? "Ekibi yok"}
              </li>
              <li className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5">
                <Ikon ad="takvim" className="size-3.5 text-muted-foreground" />
                <span>
                  <span className="text-muted-foreground">
                    Programa başlama:
                  </span>{" "}
                  <span className="tabular-nums">
                    {formatGun(detay.programaBaslangic)}
                  </span>
                </span>
              </li>
              {durumMetni && (
                <li className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5">
                  {durumMetni}
                </li>
              )}
            </ul>
          )}
        </div>
      </header>

      {/* Geniş ekranda iki kart yan yana: günlük kartı içeriği kadar dar,
          kalan genişlik etkinlik tablosunun. */}
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        <section className={`${KART} xl:flex-1`}>
          <BaslikIpucu
            duzey={2}
            baslik="Katılım alınan etkinlikler"
            aciklama={[
              "Programa başladığı tarihten sonraki etkinlikler, tarih sırasıyla.",
              "Gelecek etkinliklerin durumu yok.",
            ]}
          />

          {veri.durum === "hata" ? (
            <p
              role="alert"
              className="text-body-md text-foreground nokta-destructive"
            >
              Katılım verisi okunamadı. Sayfayı yenileyip tekrar deneyin.
            </p>
          ) : veri.durum === "yetkisiz" ? (
            <p
              role="alert"
              className="text-body-md text-foreground nokta-destructive"
            >
              Katılım verisini görme izniniz yok.
            </p>
          ) : veri.durum === "program_yok" || detay === null ? (
            <p role="status" className="text-body-md text-muted-foreground">
              Gösterilecek program yok.
            </p>
          ) : (
            <>
              {veri.durum === "gorunum_yok" && (
                <p className="text-body-sm text-muted-foreground">
                  Dijital Günlük katılım görünümü henüz yok; yalnızca gelecek
                  etkinlikler görünüyor.
                </p>
              )}
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Sayac
                  sira={0}
                  etiket="Katıldığı"
                  deger={detay.katildi}
                  ek={detay.online > 0 ? `${detay.online} Online` : null}
                />
                <Sayac
                  sira={1}
                  etiket="Devamsız"
                  deger={detay.katilmadi}
                  ek={
                    detay.mazeretli > 0 ? `${detay.mazeretli} Mazeretli` : null
                  }
                />
                <Sayac
                  sira={2}
                  etiket="Devam oranı"
                  deger={detay.oranMetni}
                  ek={null}
                />
              </dl>
              <EtkinlikTablosu detay={detay} />
              {detay.kayitEksik > 0 && (
                <p className="text-body-sm text-muted-foreground">
                  Kayıt eksik etkinlikler (kaynağın o etkinlik için başarılı
                  senkronu yok) katıldığı ya da devamsız etkinliklere ve orana
                  sayılmaz.
                </p>
              )}
            </>
          )}
        </section>

        {detay && (
          <section className={`${KART} xl:w-fit xl:shrink-0`}>
            <BaslikIpucu
              duzey={2}
              baslik="Günlük aktifliği"
              aciklama={[
                "Programa başladığı tarihten bu yana her program günü.",
                "Girdisi olan program dışı günler de listede, sayıya girmez.",
              ]}
            />
            <GunlukAktifligi detay={detay} veri={aktiflik} />
          </section>
        )}
      </div>
    </main>
  );
}
