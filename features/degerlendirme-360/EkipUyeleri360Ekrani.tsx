import Link from "next/link";

import { AcikUyarilar } from "@/components/AcikUyarilar";
import { oturumuOku } from "@/lib/oturum";
import { uyarilariOku } from "@/lib/supabase/uyari-deposu";
import { EKRANLAR, erisimDurumu } from "@/lib/yetki";

import { ekipDetayiBasligi, ekipUyeleriBagimliliklari } from "./depo";
import { ekipUyarilari } from "./ekip-uyarilari";
import {
  EKIP_DETAYI_METINLERI as M,
  EKIP_PUAN_ALANLARI,
  EKIP_PUANLARI,
  ekipDetayiAdresi,
  ekipUyeleriniOku,
  SEVIYE_ROLLERI,
  type EkipUyesi360,
  type SeviyeRolu,
} from "./ekip-uyeleri";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadığı için üyelerin 360° puanları gösterilemiyor.",
} as const;

// 360'ın verdiği değer olduğu gibi gösterilir (yuvarlanmaz, PO 7 Aralık;
// katılımcı detayıyla aynı).
const puanBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
});

const BOS = "—";
const BASLIK = "px-3 py-2 text-label text-muted-foreground";
const HUCRE = "px-3 py-2";
const BAGLANTI =
  "text-foreground underline decoration-primary underline-offset-2 hover:decoration-2";
const SEVIYE_ROL_LISTESI = Object.keys(SEVIYE_ROLLERI) as SeviyeRolu[];

/** Adresteki kimlik: pozitif tam sayı değilse null. */
function tamSayi(deger: string | string[] | undefined): number | null {
  if (typeof deger !== "string" || !/^[1-9]\d*$/.test(deger)) return null;
  const sayi = Number(deger);
  return Number.isSafeInteger(sayi) ? sayi : null;
}

function Uyari({ metin }: { metin: string }) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <p
        role="alert"
        className="text-heading-md text-foreground nokta-destructive"
      >
        {metin}
      </p>
    </main>
  );
}

function BosDeger() {
  return (
    <>
      <span aria-hidden="true" className="text-muted-foreground">
        {BOS}
      </span>
      <span className="sr-only">Boş</span>
    </>
  );
}

/**
 * Ekip detayı · E6-T04 (F6.1 AC-05). Program İlerlemesi'nde bir ekip açılınca
 * seçili sprintin yayımlanmış 360 döneminde ekipte kayıtlı üyeler, rol bazlı
 * puanları, genel dönem puanı ve rol bazlı seviyeleriyle. Yalnızca
 * Direktörlük; kim kime gösterilmez.
 */
export async function EkipUyeleri360Ekrani({
  ekip,
  sprint,
}: {
  ekip: string;
  sprint: string | string[] | undefined;
}) {
  const ekipId = tamSayi(ekip);
  const sprintId = tamSayi(sprint);
  const geri = `${EKRANLAR.program_ilerlemesi.adres}${sprintId === null ? "" : `?${new URLSearchParams({ sprint: String(sprintId) })}`}`;
  if (ekipId === null) return <Uyari metin="Ekip bulunamadı." />;

  const oturum = await oturumuOku();
  if (sprintId === null) {
    // Sprint yoksa veri okunmaz; yetki yine de önce söylenir.
    const erisim = erisimDurumu(oturum, ekipDetayiAdresi(ekipId));
    if (erisim === 401) return <Uyari metin={UYARILAR[401]} />;
    if (erisim !== 200) return <Uyari metin={UYARILAR[403]} />;
    return (
      <main className="flex flex-1 flex-col gap-4 p-6">
        <p className="text-body-md text-muted-foreground">
          Sprint seçilmedi.{" "}
          <Link href={geri} className={BAGLANTI}>
            Program İlerlemesi&apos;ne dön
          </Link>
        </p>
      </main>
    );
  }

  // Uyarılar kendi iznini (izleme · alerts · read) kendisi kontrol eder.
  const [sonuc, uyariOkumasi] = await Promise.all([
    ekipUyeleriniOku({
      oturum,
      sprintId,
      ekipId,
      ...ekipUyeleriBagimliliklari,
    }),
    uyarilariOku({ ekipRef: String(ekipId) }),
  ]);
  if (sonuc.durum === 401 || sonuc.durum === 403 || sonuc.durum === 503) {
    return <Uyari metin={UYARILAR[sonuc.durum]} />;
  }
  const veri = sonuc.durum === 200 ? sonuc.veri : null;
  // Başlık yetki denetiminden sonra okunur; okunamazsa adlar yazılmaz.
  const baslik = await ekipDetayiBasligi(ekipId, sprintId).catch(() => ({
    ekipAdi: null,
    sprintAdi: null,
  }));

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <Link href={geri} className={`w-fit text-body-sm ${BAGLANTI}`}>
          Program İlerlemesi
        </Link>
        <h1 className="font-heading text-heading-lg">
          {baslik.ekipAdi ?? "Ekip"} · üyelerin 360° puanları
        </h1>
        {baslik.sprintAdi && (
          <p className="text-body-md text-muted-foreground">
            Sprint: <span className="text-foreground">{baslik.sprintAdi}</span>
          </p>
        )}
      </header>

      {uyariOkumasi.durum === "tamam" && (
        <EkipUyarilariBolumu uyari={ekipUyarilari(uyariOkumasi.acik, ekipId)} />
      )}

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        {veri === null ? (
          <p role="alert" className="text-body-md text-foreground">
            360° sonuçları okunamadı. Sayfayı yenileyip tekrar deneyin.
          </p>
        ) : !veri.donemVar ? (
          <p className="text-body-md text-muted-foreground">{M.donemYok}</p>
        ) : veri.uyeler.length === 0 ? (
          <p className="text-body-md text-muted-foreground">{M.uyeYok}</p>
        ) : (
          <>
            <PuanTablosu uyeler={veri.uyeler} />
            <ul className="flex flex-col gap-1 text-body-sm text-muted-foreground">
              <li>{M.akranNotu}</li>
              <li>{M.kimKimeNotu}</li>
            </ul>
            <SeviyeListesi uyeler={veri.uyeler} />
          </>
        )}
        {veri !== null && veri.gosterilmeyen > 0 && (
          <p className="text-body-sm text-muted-foreground">
            {veri.gosterilmeyen} üye ortak kişi listesinde bulunamadığı ya da
            pasif olduğu için gösterilmiyor (360° ekranıyla aynı).
          </p>
        )}
      </section>
    </main>
  );
}

function EkipUyarilariBolumu({
  uyari,
}: {
  uyari: ReturnType<typeof ekipUyarilari>;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
      <h2 className="text-heading-md">Açık uyarılar</h2>
      <AcikUyarilar uyarilar={uyari.ekibin} />
      {uyari.katilimciSayisi > 0 && (
        <Link href={uyari.uyarilarAdresi} className={`w-fit ${BAGLANTI}`}>
          Bu ekipte {uyari.katilimciSayisi} katılımcı uyarısı var
        </Link>
      )}
    </section>
  );
}

function PuanTablosu({ uyeler }: { uyeler: readonly EkipUyesi360[] }) {
  return (
    <table className="w-full text-left text-body-md">
      <caption className="sr-only">
        Ekip üyelerinin değerlendirici rolüne göre 360° puanları
      </caption>
      <thead>
        <tr className="border-b border-border">
          <th scope="col" className={BASLIK}>
            Üye
          </th>
          {EKIP_PUAN_ALANLARI.map((alan) => (
            <th key={alan} scope="col" className={BASLIK}>
              {EKIP_PUANLARI[alan]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {uyeler.map((u) => (
          <tr key={u.katilimciId} className="border-b border-border">
            <th scope="row" className={`${HUCRE} font-normal`}>
              {u.ad}
            </th>
            {EKIP_PUAN_ALANLARI.map((alan) => {
              const deger = u.puanlar[alan];
              return (
                <td key={alan} className={`${HUCRE} tabular-nums`}>
                  {deger === null ? <BosDeger /> : puanBicimi.format(deger)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SeviyeListesi({ uyeler }: { uyeler: readonly EkipUyesi360[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-heading-md">Rol bazlı seviye</h2>
      <p className="text-body-sm text-muted-foreground">{M.seviyeNotu}</p>
      <ul className="flex flex-col gap-2">
        {uyeler.map((u) => (
          <li key={u.katilimciId}>
            <details>
              <summary className="cursor-pointer text-body-md text-foreground underline decoration-primary underline-offset-2 hover:decoration-2">
                {u.ad}
              </summary>
              {u.yetkinlikler.length === 0 ? (
                <p className="mt-2 text-body-sm text-muted-foreground">
                  360° bu üye için rol seviyesi vermedi.
                </p>
              ) : (
                <table className="mt-2 w-full text-left text-body-md">
                  <caption className="sr-only">
                    {u.ad}: yetkinlik ve role göre seviye
                  </caption>
                  <thead>
                    <tr className="border-b border-border">
                      <th scope="col" className={BASLIK}>
                        Yetkinlik
                      </th>
                      {SEVIYE_ROL_LISTESI.map((rol) => (
                        <th key={rol} scope="col" className={BASLIK}>
                          {SEVIYE_ROLLERI[rol]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {u.yetkinlikler.map((y) => (
                      <tr
                        key={y.yetkinlikId}
                        className="border-b border-border"
                      >
                        <th scope="row" className={`${HUCRE} font-normal`}>
                          {y.yetkinlik}
                        </th>
                        {SEVIYE_ROL_LISTESI.map((rol) => (
                          <td key={rol} className={HUCRE}>
                            {y.seviyeler[rol] ?? <BosDeger />}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
