import { Suspense, type ReactNode } from "react";
import Link from "next/link";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { FiltreFormu } from "@/components/FiltreFormu";
import { SifirlamaBaglantisi } from "@/components/FiltreleriSifirla";
import { GosterSatiri } from "@/components/GosterSatiri";
import { KatlanirTekliSecim } from "@/components/TekliSecimListesi";
import {
  ILK_HUCRE,
  ILK_HUCRE_ICERIK,
  SATIR,
  TABLO_BASLIK,
} from "@/components/tablo";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { uyarilariYenile } from "@/lib/supabase/uyari-deposu";
import { formatTarihSaat } from "@/lib/tarih";
import { kararBekleyenAcikSayisi } from "@/lib/uyari-karar";

import { PanoIskeleti } from "@/components/PanoKarti";

import { AyarlarBolumu } from "./AyarlarBolumu";
import { uyarilaraEris } from "./erisim";
import { KararNotuFormu } from "./KararNotuFormu";
import {
  acikUyarilar,
  kararNotuBilgisi,
  degerEsikMetni,
  ekipAdi,
  ekipSecenekleri,
  gecmisUyarilar,
  hesaplanamadiMetni,
  hesaplanamayanTurler,
  KAPANMA_NEDENLERI,
  KARAR_DURUMLARI,
  kaynakBaglantisi,
  konuAdi,
  KONU_TURLERI,
  suz,
  suzmeCoz,
  turAdi,
  type Suzme,
  type Uyari,
  type UyariTuru,
  type UyariVerisi,
} from "./liste";
import { uyariVerisiniOku } from "./veri";
import { YenileDugmesi } from "./YenileDugmesi";
import { BOLUM_BASLIGI, SAYFA, KUTU } from "@/components/gorunum";

const DURUM_METINLERI = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
} as const;

const KART = KUTU;

// Başlık hücresi: krem bant, Montserrat; uçları yuvarlak (Ekip özeti tablosu).
const BASLIK = TABLO_BASLIK;

export const UYARI_TABLOSU =
  "w-full border-separate border-spacing-0 text-left text-body-md";

type Parametre = string | string[] | undefined;

/** Sayfa başlığı ve açıklaması; ekran ve iskeleti (UyarilarIskeleti) ortak. */
export const UYARILAR_BASLIGI = {
  baslik: "Uyarılar",
  aciklama: [
    "Program boyunca dikkat isteyen durumlar: ekip, katılımcı ve etkinlik uyarıları.",
    "Sayfa açılınca ve “Yenile”ye basılınca yeniden hesaplanır. Bildirim yalnızca uygulama içindedir.",
  ],
} as const;

/**
 * Uyarılar sayfası (E7-T04). Yalnızca Direktörlüğe açık; bildirim yalnızca
 * uygulama içindedir. Açılışta ve "Yenile"de E7-T01'in hesaplaması çalışır,
 * sonra kayıt okunur. Açık uyarılar en yeniden eskiye; kapananlar kapanma
 * zamanıyla "Geçmiş uyarılar"da. Süzme (tür, ekip, konu türü, karar durumu)
 * iki listeye de uygulanır. Katılımcı uyarısında kişinin adı görünür; bunun
 * için açılış başına bir erişim kaydı yazılır, yazılamazsa adlar gizlenir
 * (PO Sıla Ergezen, 15 Aralık).
 */
export async function UyarilarEkrani(
  parametreler: Record<keyof Suzme, Parametre>,
) {
  const suzme = suzmeCoz(parametreler);
  const sonuc = await uyarilaraEris({
    oturum: await oturumuOku(),
    bagimliliklar: {
      hesapla: (kullaniciId) => uyarilariYenile({ kullaniciId }),
      oku: uyariVerisiniOku,
      erisimKaydiYaz: (kullaniciId) =>
        erisimKaydiDeposu.ekleAcilis({
          kullaniciId,
          ekran: "uyarilar",
          zaman: new Date(),
        }),
    },
  });

  if (sonuc.durum !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {DURUM_METINLERI[sonuc.durum]}
        </p>
      </main>
    );
  }

  const { veri, hesaplandi, adlarGizlendi } = sonuc;

  return (
    <main className={SAYFA}>
      <header className="flex flex-wrap items-start justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu {...UYARILAR_BASLIGI} />
        <div className="flex flex-col items-end gap-1.5">
          <YenileDugmesi />
          <p className="text-body-sm text-muted-foreground">
            Son hesaplama:{" "}
            <span className="tabular-nums">
              {veri?.sonHesaplama
                ? formatTarihSaat(veri.sonHesaplama.zaman)
                : "—"}
            </span>
          </p>
        </div>
      </header>

      {!hesaplandi && (
        <p role="status" className="text-body-sm text-foreground nokta-warning">
          Uyarılar yeniden hesaplanamadı; son hesaplamanın sonuçları
          gösteriliyor.
        </p>
      )}
      {adlarGizlendi && (
        <p role="status" className="text-body-sm text-foreground nokta-warning">
          Erişim kaydı yazılamadığı için katılımcı adları gösterilmiyor.
        </p>
      )}

      {veri === null ? (
        <section className={KART}>
          <p className="text-body-md text-muted-foreground">
            Uyarılar okunamadı.
          </p>
        </section>
      ) : (
        <Icerik veri={veri} suzme={suzme} />
      )}

      {/* Ayarlar kendi okumasıyla, listeyi bekletmeden akar (performans, 17 Aralık). */}
      <Suspense fallback={<PanoIskeleti yukseklik="h-64" />}>
        <AyarlarBolumu />
      </Suspense>
    </main>
  );
}

function Icerik({ veri, suzme }: { veri: UyariVerisi; suzme: Suzme }) {
  const { uyarilar, turler } = veri;
  const suzulmus = suz(uyarilar, suzme);
  const acik = acikUyarilar(suzulmus);
  const gecmis = gecmisUyarilar(suzulmus);
  // Karar alınmamış açık uyarı sayısı (AC-09.3): süzmeden bağımsız, bütün
  // açık uyarılar üzerinden.
  const kararBekleyen = kararBekleyenAcikSayisi(uyarilar);
  const hesaplanamayan = hesaplanamayanTurler(
    turler,
    veri.sonHesaplama,
    veri.sonBasarili,
  );

  return (
    <>
      {hesaplanamayan.length > 0 && (
        <ul className="flex flex-col gap-1" aria-label="Hesaplanamayan türler">
          {hesaplanamayan.map((t) => (
            <li
              key={t.anahtar}
              className="text-body-sm text-foreground nokta-warning"
            >
              {t.ad} · {hesaplanamadiMetni(t)}
            </li>
          ))}
        </ul>
      )}

      <section aria-label="Filtreler" className="motion-safe:animate-belir">
        <Suzgec
          turler={turler}
          ekipler={ekipSecenekleri(uyarilar, veri.ekipAdlari)}
          suzme={suzme}
        />
      </section>

      <section
        style={{ animationDelay: "60ms" }}
        className={`flex flex-col gap-4 ${KART}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BolumBasligi baslik="Açık uyarılar" sayi={acik.length} />
          <p data-karar-bekleyen className="text-body-sm text-muted-foreground">
            Karar alınmamış açık uyarı:{" "}
            <span className="font-medium text-foreground tabular-nums">
              {kararBekleyen}
            </span>
          </p>
        </div>
        {acik.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            {uyarilar.some((u) => u.kapanma === null)
              ? "Bu seçimde açık uyarı yok."
              : "Açık uyarı yok."}
          </p>
        ) : (
          <UyariTablosu uyarilar={acik} turler={turler} veri={veri} />
        )}
      </section>

      <section
        style={{ animationDelay: "120ms" }}
        className={`flex flex-col gap-4 ${KART}`}
      >
        <BolumBasligi baslik="Geçmiş uyarılar" sayi={gecmis.length} />
        {gecmis.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Kapanan uyarı yok.
          </p>
        ) : (
          <UyariTablosu uyarilar={gecmis} turler={turler} veri={veri} gecmis />
        )}
      </section>
    </>
  );
}

export function BolumBasligi({
  baslik,
  sayi,
}: {
  baslik: string;
  /** Sayı; iskelette yerine çubuk verilir. */
  sayi: ReactNode;
}) {
  return (
    <h2 className={BOLUM_BASLIGI}>
      {baslik}
      <span className="text-body-sm font-medium text-muted-foreground tabular-nums">
        {sayi}
      </span>
    </h2>
  );
}

function secenekler(
  liste: readonly { deger: string; etiket: string }[],
): { deger: string; etiket: string }[] {
  return [{ deger: "", etiket: "Hepsi" }, ...liste];
}

/**
 * Süzme (deneme/ui-ux, ortak filtre kavramı): "Filtrele" düğmesi; açılan
 * kutuda tür, ekip, konu türü ve karar durumu katlanır tikli listeler, altta
 * "Göster"; seçim varsa solunda "Filtreleri Sıfırla". Adres parametreleri (tur, ekip, konu, karar) ve "Hepsi" (boş
 * değer) eskisi gibidir.
 */
function Suzgec({
  turler,
  ekipler,
  suzme,
}: {
  turler: readonly UyariTuru[];
  ekipler: readonly { id: string; ad: string }[];
  suzme: Suzme;
}) {
  const turSecenekleri = secenekler(
    turler.map((t) => ({ deger: t.anahtar, etiket: t.ad })),
  );
  const ekipListesi = secenekler(
    ekipler.map((e) => ({ deger: e.id, etiket: e.ad })),
  );
  const konuSecenekleri = secenekler(
    Object.entries(KONU_TURLERI).map(([deger, etiket]) => ({
      deger,
      etiket,
    })),
  );
  const kararSecenekleri = secenekler(
    Object.entries(KARAR_DURUMLARI).map(([deger, etiket]) => ({
      deger,
      etiket,
    })),
  );

  // Gösterilen: yalnızca etkin seçimler; hiçbiri yoksa bütün uyarılar.
  const etkinler = (
    [
      [suzme.tur, turSecenekleri],
      [suzme.ekip, ekipListesi],
      [suzme.konu, konuSecenekleri],
      [suzme.karar, kararSecenekleri],
    ] as const
  ).flatMap(([deger, liste]) =>
    deger === null
      ? []
      : [liste.find((s) => s.deger === deger)?.etiket ?? deger],
  );

  return (
    <FiltreFormu role="search">
      <AcilirFiltre
        etkinSayisi={etkinler.length}
        sol={
          <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
            Gösterilen:{" "}
            {etkinler.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 py-1 text-body-sm font-medium text-foreground">
                Bütün uyarılar
              </span>
            ) : (
              etkinler.map((etiket, i) => (
                <span
                  key={`${i}-${etiket}`}
                  className="inline-flex items-center gap-1.5 py-1 text-body-sm font-medium text-foreground"
                >
                  {etiket}
                </span>
              ))
            )}
          </p>
        }
      >
        <div className="flex flex-col gap-2 divide-y divide-border">
          <KatlanirTekliSecim
            baslik="Uyarı türü"
            ikon="bilgi"
            sira={0}
            name="tur"
            secili={suzme.tur ?? ""}
            secenekler={turSecenekleri}
          />
          <KatlanirTekliSecim
            baslik="Ekip"
            ikon="ekip"
            sira={1}
            name="ekip"
            secili={suzme.ekip ?? ""}
            secenekler={ekipListesi}
          />
          <KatlanirTekliSecim
            baslik="Konu türü"
            ikon="filtre"
            sira={2}
            name="konu"
            secili={suzme.konu ?? ""}
            secenekler={konuSecenekleri}
          />
          <KatlanirTekliSecim
            baslik="Karar durumu"
            ikon="tik"
            sira={3}
            name="karar"
            secili={suzme.karar ?? ""}
            secenekler={kararSecenekleri}
          />
          {/* Sıfırlama (TL, PR #261): seçim varsa bütün uyarılara döner. */}
          <GosterSatiri
            sifirla={
              etkinler.length > 0 ? <SifirlamaBaglantisi href="?" /> : undefined
            }
          />
        </div>
      </AcilirFiltre>
    </FiltreFormu>
  );
}

/** Uyarı tablosunun başlık satırı; ekran ve iskeleti ortak. */
export function UyariTablosuBasligi({ gecmis = false }: { gecmis?: boolean }) {
  return (
    <thead>
      <tr className="bg-krem">
        <th scope="col" className={BASLIK}>
          Tür
        </th>
        <th scope="col" className={BASLIK}>
          Konu
        </th>
        <th scope="col" className={BASLIK}>
          Ekip
        </th>
        <th scope="col" className={BASLIK}>
          Açıklama
        </th>
        <th scope="col" className={BASLIK}>
          Değer / eşik
        </th>
        <th scope="col" className={BASLIK}>
          Açılma
        </th>
        {gecmis && (
          <th scope="col" className={BASLIK}>
            Kapanma
          </th>
        )}
        <th scope="col" className={BASLIK}>
          Karar
        </th>
        <th scope="col" className={BASLIK}>
          <span className="sr-only">Kaynak ekran</span>
        </th>
      </tr>
    </thead>
  );
}

function UyariTablosu({
  uyarilar,
  turler,
  veri,
  gecmis = false,
}: {
  uyarilar: readonly Uyari[];
  turler: readonly UyariTuru[];
  veri: UyariVerisi;
  gecmis?: boolean;
}) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className={UYARI_TABLOSU}>
        <UyariTablosuBasligi gecmis={gecmis} />
        <tbody>
          {uyarilar.map((u, i) => {
            const baglanti = kaynakBaglantisi(u.kaynak);
            const ad = konuAdi(u, veri);
            return (
              <tr
                key={u.id}
                style={{ animationDelay: `${120 + Math.min(i, 20) * 45}ms` }}
                className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3`}
              >
                <td className={ILK_HUCRE}>
                  <span className={`flex ${ILK_HUCRE_ICERIK}`}>
                    {turAdi(turler, u.tur)}
                  </span>
                </td>
                <td>
                  <span className="flex flex-col">
                    <span className="text-body-sm text-muted-foreground">
                      {KONU_TURLERI[u.konuTuru]}
                    </span>
                    {ad && <span className="font-medium">{ad}</span>}
                  </span>
                </td>
                <td>{u.ekip ? ekipAdi(veri.ekipAdlari, u.ekip) : "—"}</td>
                <td>{u.aciklama}</td>
                <td className="whitespace-nowrap tabular-nums">
                  {degerEsikMetni(u)}
                </td>
                <td className="whitespace-nowrap tabular-nums text-muted-foreground">
                  {formatTarihSaat(u.acilma)}
                </td>
                {gecmis && (
                  <td>
                    <span className="whitespace-nowrap tabular-nums text-muted-foreground">
                      {u.kapanma ? formatTarihSaat(u.kapanma) : "—"}
                    </span>
                    {u.kapanmaNedeni && (
                      <span className="block text-body-sm text-muted-foreground">
                        {KAPANMA_NEDENLERI[u.kapanmaNedeni]}
                      </span>
                    )}
                  </td>
                )}
                <td className="min-w-56 align-top">
                  <span className="flex flex-col items-start gap-1.5">
                    <span className="inline-flex items-center rounded-md bg-muted px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground">
                      {KARAR_DURUMLARI[u.kararDurumu]}
                    </span>
                    {u.kararNotu && (
                      <span className="flex flex-col gap-0.5">
                        <span
                          data-karar-notu={u.id}
                          className="text-body-sm whitespace-pre-line text-foreground"
                        >
                          {u.kararNotu.metin}
                        </span>
                        <span className="text-body-sm text-muted-foreground">
                          {kararNotuBilgisi(u.kararNotu, veri.notYazanAdlari)}
                        </span>
                      </span>
                    )}
                    <KararNotuFormu
                      uyariId={u.id}
                      mevcut={u.kararNotu?.metin ?? null}
                    />
                  </span>
                </td>
                <td>
                  {baglanti ? (
                    <Link
                      href={baglanti}
                      prefetch={false}
                      className="font-medium whitespace-nowrap text-foreground underline decoration-gri-dolgu"
                    >
                      Kaynağa git
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
