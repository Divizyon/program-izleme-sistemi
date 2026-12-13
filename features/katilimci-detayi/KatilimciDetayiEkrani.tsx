import Link from "next/link";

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
      className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-body-sm font-medium text-foreground ${ZEMIN[etiket.renk]}`}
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
        <table className="w-full text-left text-body-md">
          <caption className="sr-only">Gün gün Dijital Günlük kaydı</caption>
          <thead className="text-label text-muted-foreground">
            <tr className="border-b border-border">
              <th scope="col" className="px-3 py-2">
                Gün
              </th>
              <th scope="col" className="px-3 py-2">
                Durum
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                Girdi
              </th>
            </tr>
          </thead>
          <tbody>
            {aktiflik.satirlar.map((s) => (
              <tr key={s.gun} className="border-b border-border">
                <th scope="row" className="px-3 py-2 font-normal tabular-nums">
                  {formatGun(s.gun)}
                </th>
                <td className="px-3 py-2">
                  {!s.programGunu
                    ? `Program dışı · ${s.girdiSayisi} girdi`
                    : s.girdiSayisi > 0
                      ? "Kayıt var"
                      : "Kayıt yok"}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {s.girdiSayisi} girdi
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
    <table className="w-full text-left text-body-md">
      <caption className="sr-only">Katılım alınan etkinlikler</caption>
      <thead className="text-label text-muted-foreground">
        <tr className="border-b border-border">
          <th scope="col" className="px-3 py-2">
            Tarih
          </th>
          <th scope="col" className="px-3 py-2">
            Etkinlik
          </th>
          <th scope="col" className="px-3 py-2">
            Durum
          </th>
        </tr>
      </thead>
      <tbody>
        {detay.satirlar.map((s) => (
          <tr key={s.id} className="border-b border-border hover:bg-muted">
            <td className="px-3 py-2 tabular-nums">
              {formatTarihSaat(s.baslangic)}
            </td>
            <td className="px-3 py-2">{s.baslik}</td>
            <td className="px-3 py-2">
              <SonucRozeti etiket={s.etiket} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Aktiflik okuması yetki kontrolü ve erişim kaydından sonra, katılım
 * okumasıyla aynı anda başlar (Performans 4); ikisi birbirini beklemez.
 * Okuma, erişim kontrolü veriOku'yu çağırınca başlar; çağrılmadıysa (401,
 * 403, 404, 503) aktiflik "hata" döner ve gösterilmez.
 */
function aktiflikleBirlikteOku() {
  let aktiflikSozu: Promise<AktiflikDetayVerisi> | null = null;
  return {
    veriOku(katilimciId: string) {
      aktiflikSozu = aktiflikDetayiniOku(katilimciId).catch(
        (): AktiflikDetayVerisi => ({ durum: "hata" }),
      );
      return detayVerisiniOku(katilimciId);
    },
    async aktiflik(): Promise<AktiflikDetayVerisi> {
      return (await aktiflikSozu) ?? { durum: "hata" };
    },
  };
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
  const okuma = aktiflikleBirlikteOku();
  const sonuc = await katilimciDetayinaEris({
    oturum: await oturumuOku(),
    katilimciId: id,
    depo: erisimKaydiDeposu,
    veriOku: okuma.veriOku,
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
  const aktiflik = await okuma.aktiflik();
  const detay =
    veri.durum === "tamam" || veri.durum === "gorunum_yok" ? veri.detay : null;

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <Link
        href="/katilim/katilimcilar"
        className="text-body-sm text-muted-foreground hover:text-foreground"
      >
        ← Katılımcı devam listesi
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">
          {detay?.ad ?? "Katılımcı detayı"}
        </h1>
        {detay && (
          <p className="text-body-md text-muted-foreground">
            {detay.ekip ?? "Ekibi yok"} · Programa başlama:{" "}
            {formatGun(detay.programaBaslangic)}
            {detay.devreDisi ? " · Devre dışı" : !detay.aktif && " · Pasif"}
          </p>
        )}
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-heading-md">
            Katılım alınan etkinlikler
          </h2>
          <p className="text-body-sm text-muted-foreground">
            Programa başladığı tarihten sonraki etkinlikler, tarih sırasıyla.
            Gelecek etkinliklerin durumu yok.
          </p>
        </header>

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
            <dl className="flex flex-wrap gap-x-6 gap-y-1 text-body-md">
              <div className="flex gap-1">
                <dt className="text-muted-foreground">Katıldığı:</dt>
                <dd className="tabular-nums">
                  {detay.katildi}
                  {detay.online > 0 && ` (${detay.online} Online)`}
                </dd>
              </div>
              <div className="flex gap-1">
                <dt className="text-muted-foreground">Devamsız:</dt>
                <dd className="tabular-nums">
                  {detay.katilmadi}
                  {detay.mazeretli > 0 && ` (${detay.mazeretli} Mazeretli)`}
                </dd>
              </div>
              <div className="flex gap-1">
                <dt className="text-muted-foreground">Devam oranı:</dt>
                <dd className="tabular-nums">{detay.oranMetni}</dd>
              </div>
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
        <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
          <header className="flex flex-col gap-1">
            <h2 className="font-heading text-heading-md">Günlük aktifliği</h2>
            <p className="text-body-sm text-muted-foreground">
              Programa başladığı tarihten bu yana her program günü; girdisi olan
              program dışı günler de listede, sayıya girmez.
            </p>
          </header>
          <GunlukAktifligi detay={detay} veri={aktiflik} />
        </section>
      )}
    </main>
  );
}
