import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import { ORTAK_FILTRE_VARSAYILAN } from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";
import { gunlukTalepVerisiniGetir } from "@/lib/supabase/gunluk-talep-deposu";
import { formatKisaGun } from "@/lib/tarih";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";
import { EKRANLAR } from "@/lib/yetki";

import { gunlukAktiflikErisimi } from "./erisim";
import { TALEP_TURU_PARAMETRESI, talepGorunumu } from "./talep-sayilari";

/** Küçük grafikte gösterilen son hafta sayısı. */
const HAFTA_SAYISI = 8;

/**
 * Ana sayfadaki "Destek yanıt süresi" kartı (deneme/ui-ux). Günlük aktifliği
 * ekranının talep bölümü (E4-T03) yalnızca Destek türüyle ve Tüm program
 * aralığıyla: ortalama ilk yanıt süresi (yalnızca yanıtlananlar), gelen /
 * yanıtlanan / bekleyen ve son haftaların ortalama yanıt süresi. Talep
 * içeriği ve sahibi gösterilmez.
 */
export async function DestekYanitKarti({ sira = 0 }: { sira?: number }) {
  if (gunlukAktiflikErisimi(await oturumuOku()) !== 200) return null;

  const okuma = await gunlukTalepVerisiniGetir();
  if (okuma.durum === "yetkisiz") return null;
  const gorunum =
    okuma.durum === "tamam"
      ? talepGorunumu(okuma, "destek", ORTAK_FILTRE_VARSAYILAN.tarih)
      : null;
  // Son haftalar eskiden yeniye; yanıtı olmayan haftanın sütunu boş kalır.
  const haftalar = gorunum
    ? gorunum.haftalar.slice(0, HAFTA_SAYISI).reverse()
    : [];
  const enUzun = Math.max(0, ...haftalar.map((h) => h.ortalamaYanitMs ?? 0));

  return (
    <PanoKarti
      baslik="Destek yanıt süresi"
      adres={`${EKRANLAR.gunluk_aktiflik.adres}?${TALEP_TURU_PARAMETRESI}=destek`}
      adresAdi="Günlük aktifliği"
      sira={sira}
    >
      {gorunum === null ? (
        <PanoMesaji hata>Talep verisi alınamadı.</PanoMesaji>
      ) : gorunum.toplam.gelen === 0 ? (
        <PanoMesaji>Henüz destek talebi yok.</PanoMesaji>
      ) : (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-heading text-display text-foreground tabular-nums">
              {yanitSuresiMetni(gorunum.toplam.ortalamaYanitMs)}
            </span>
            <span className="text-body-sm text-muted-foreground">
              ortalama ilk yanıt · program başından
            </span>
          </p>
          <dl className="flex flex-wrap gap-2 text-body-sm">
            <Rozet etiket="Gelen" deger={gorunum.toplam.gelen} />
            <Rozet etiket="Yanıtlanan" deger={gorunum.toplam.yanitlanan} />
            <Rozet
              etiket="Bekleyen"
              deger={gorunum.toplam.bekleyen}
              vurgu={gorunum.toplam.bekleyen > 0}
            />
          </dl>
          {enUzun > 0 && (
            <figure className="flex flex-col gap-1.5">
              <ul className="flex h-16 items-end gap-1.5">
                {haftalar.map((h, i) => (
                  <li
                    key={h.baslangic}
                    title={`${formatKisaGun(h.baslangic)} haftası: ${yanitSuresiMetni(h.ortalamaYanitMs)}`}
                    className="flex h-full flex-1 items-end"
                  >
                    <span
                      style={{
                        height: `${Math.max(((h.ortalamaYanitMs ?? 0) / enUzun) * 100, h.ortalamaYanitMs === null ? 0 : 6)}%`,
                        animationDelay: `${i * 40}ms`,
                      }}
                      className={`block w-full motion-safe:animate-belir ${
                        i === haftalar.length - 1
                          ? "cubuk-bronz-dikey"
                          : "cubuk-bronz-dikey opacity-40"
                      }`}
                    />
                  </li>
                ))}
              </ul>
              <figcaption className="text-label text-muted-foreground">
                Son {haftalar.length} haftanın ortalama yanıt süresi
              </figcaption>
            </figure>
          )}
        </>
      )}
    </PanoKarti>
  );
}

function Rozet({
  etiket,
  deger,
  vurgu = false,
}: {
  etiket: string;
  deger: number;
  vurgu?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-1.5 px-3 py-1 ${
        vurgu ? "bg-warning-subtle" : "bg-muted"
      }`}
    >
      <dt className="text-muted-foreground">{etiket}</dt>
      <dd className="font-semibold text-foreground tabular-nums">{deger}</dd>
    </div>
  );
}
