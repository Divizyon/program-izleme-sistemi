import Link from "next/link";

import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import {
  uyariAyarGuncellemeIzniVar,
  uyariTurAyarlariniOku,
} from "@/lib/supabase/uyari-deposu";
import {
  esikAraligi,
  esikMetni,
  turAyarlari,
  type TurAyari,
} from "@/lib/uyari-ayarlari";

import { EsikFormu, TurAcKapat } from "./AyarFormlari";

const KART =
  "flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

type AyarOkumasi =
  | { durum: "tamam"; turler: TurAyari[]; duzenlenebilir: boolean }
  | { durum: "yetkisiz" }
  | { durum: "hata" };

/**
 * Ayarlar ve devam eşiği aynı anda okunur. Görme izni yoksa bölüm hiç
 * çizilmez; değiştirme izni yoksa değerler görünür, düğmeler görünmez.
 */
async function ayarlariOku(): Promise<AyarOkumasi> {
  try {
    const [satirlar, devamEsigi, duzenlenebilir] = await Promise.all([
      uyariTurAyarlariniOku(),
      kritikEsigiOku(),
      uyariAyarGuncellemeIzniVar(),
    ]);
    if (satirlar === null) return { durum: "yetkisiz" };
    return {
      durum: "tamam",
      turler: turAyarlari(satirlar, devamEsigi),
      duzenlenebilir,
    };
  } catch {
    return { durum: "hata" };
  }
}

function esikYazisi(t: TurAyari): string {
  switch (t.esik.tur) {
    case "epic7":
      return `${t.esik.ad}: ${esikMetni(t.esik.birim, t.esik.deger)}`;
    case "devam":
      return `${t.esik.ad}: %${t.esik.deger}`;
    case "yetkinlik":
      return `${t.esik.ad}: yetkinlik başına`;
    case "sabit":
      return `${t.esik.ad}: ${t.esik.deger} (sabit)`;
    case "yok":
      return "—";
  }
}

function aralikMetni(birim: "percent" | "days" | "periods"): string {
  const { enAz, enCok } = esikAraligi(birim);
  return enCok === null
    ? `En az ${enAz} olan bir tam sayı.`
    : `${enAz} ile ${enCok} arasında bir tam sayı.`;
}

/**
 * Uyarılar sayfasının ayarlar bölümü (E7-T06). 12 tür aç / kapat seçeneği,
 * kuralı ve eşiğiyle listelenir; altında düzenlenebilir ve sabit eşikler.
 */
export async function AyarlarBolumu() {
  const okuma = await ayarlariOku();
  if (okuma.durum === "yetkisiz") return null;

  return (
    <section
      aria-labelledby="ayarlar-basligi"
      style={{ animationDelay: "180ms" }}
      className={KART}
    >
      <h2
        id="ayarlar-basligi"
        className="flex items-center gap-2 font-heading text-heading-md before:h-5 before:w-1 before:rounded-full before:bg-primary"
      >
        Ayarlar
      </h2>
      {okuma.durum === "hata" ? (
        <p className="text-body-md text-muted-foreground">Ayarlar okunamadı.</p>
      ) : (
        <AyarIcerigi
          turler={okuma.turler}
          duzenlenebilir={okuma.duzenlenebilir}
        />
      )}
    </section>
  );
}

function AyarIcerigi({
  turler,
  duzenlenebilir,
}: {
  turler: readonly TurAyari[];
  duzenlenebilir: boolean;
}) {
  // Devam eşiği iki türde ortak; formu bir kez çizilir.
  const devam = turler.find((t) => t.esik.tur === "devam");
  const yetkinlik = turler.find((t) => t.esik.tur === "yetkinlik");
  const epic7 = turler.filter((t) => t.esik.tur === "epic7");
  const sabit = turler.filter((t) => t.esik.tur === "sabit");

  return (
    <>
      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full border-separate border-spacing-0 text-left text-body-md">
          <caption className="sr-only">Uyarı türleri</caption>
          <thead>
            <tr className="bg-krem">
              <th scope="col" className={BASLIK}>
                Tür
              </th>
              <th scope="col" className={BASLIK}>
                Kural
              </th>
              <th scope="col" className={BASLIK}>
                Eşik
              </th>
              <th scope="col" className={BASLIK}>
                Durum
              </th>
            </tr>
          </thead>
          <tbody>
            {turler.map((t) => (
              <tr key={t.kod} className={SATIR}>
                <th scope="row" className={ILK_HUCRE}>
                  <span className={ILK_HUCRE_ICERIK}>{t.ad}</span>
                </th>
                <td className="px-3 py-3 text-body-sm text-muted-foreground">
                  {t.kural}
                </td>
                <td className="px-3 py-3 text-body-sm text-foreground tabular-nums">
                  {esikYazisi(t)}
                </td>
                <td className="px-3 py-3">
                  <TurAcKapat
                    tur={t.kod}
                    ad={t.ad}
                    acik={t.acik}
                    duzenlenebilir={duzenlenebilir}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="font-heading text-heading-sm text-foreground">
        Düzenlenebilir eşikler
      </h3>
      <div className="flex flex-col gap-5">
        {devam?.esik.tur === "devam" && (
          <EsikFormu
            kimlik="esik-devam"
            ad={devam.esik.ad}
            deger={devam.esik.deger}
            varsayilanMetni={`%${devam.esik.varsayilan}`}
            aralikMetni="0 ile 100 arasında bir tam sayı. Ekip kritik ve Kritik devamsızlık bunu kullanır."
            islem="devam_esik"
            varsayilanIslem="devam_varsayilan"
            duzenlenebilir={duzenlenebilir}
          />
        )}
        {epic7.map(
          (t) =>
            t.esik.tur === "epic7" && (
              <EsikFormu
                key={t.kod}
                kimlik={`esik-${t.kod}`}
                tur={t.kod}
                ad={t.esik.ad}
                deger={t.esik.deger}
                varsayilanMetni={esikMetni(t.esik.birim, t.esik.varsayilan)}
                aralikMetni={`${aralikMetni(t.esik.birim)} ${t.ad} bunu kullanır.`}
                islem="esik"
                varsayilanIslem="varsayilan"
                duzenlenebilir={duzenlenebilir}
              />
            ),
        )}
        {yetkinlik?.esik.tur === "yetkinlik" && (
          <p className="text-body-sm text-muted-foreground">
            {yetkinlik.esik.ad} yetkinlik başınadır;{" "}
            <Link
              href={yetkinlik.esik.adres}
              className="font-medium text-foreground underline decoration-primary underline-offset-4"
            >
              Eşikler ekranından
            </Link>{" "}
            düzenlenir.
          </p>
        )}
      </div>

      {sabit.length > 0 && (
        <>
          <h3 className="font-heading text-heading-sm text-foreground">
            Sabit eşikler
          </h3>
          <ul className="flex flex-col gap-1 text-body-sm text-muted-foreground">
            {sabit.map(
              (t) =>
                t.esik.tur === "sabit" && (
                  <li key={t.kod}>
                    <span className="font-medium text-foreground">{t.ad}</span>{" "}
                    · {t.esik.ad}: {t.esik.deger}. Düzenlenemez.
                  </li>
                ),
            )}
          </ul>
        </>
      )}
    </>
  );
}
