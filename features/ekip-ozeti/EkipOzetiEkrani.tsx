import Link from "next/link";

import { KritikFiltresiDugmesi } from "@/components/KritikFiltresiDugmesi";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { DEVAM_SIRALAMA_ALANI, devamaGoreSirala } from "@/lib/devam-siralamasi";
import { kritikFiltresiUygula } from "@/lib/kritik-filtresi";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { ortakFiltreyiOku, type AdresParametreleri } from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { EKRANLAR } from "@/lib/yetki";

import { ekipOzetiErisimi } from "./erisim";
import { durumluEkipOzeti } from "./ozet";
import { OzetTablosu } from "./OzetTablosu";
import { ekipOzetiVerisiniOku } from "./veri";

/**
 * Ekip özet tablosu ekranı (T-20.1 · US-20). Rol sunucuda kontrol edilir;
 * yetkisi olmayan role ekran ve veri hiç render edilmez. "Yalnızca Kritik
 * Durumdakileri Göster" (T-28.1) açıkken Kritik ve Sınırda ekipler kalır.
 */
export async function EkipOzetiEkrani({
  parametreler = {},
}: {
  /** Sayfa adresi; yalnızca devam filtresi okunur (?devam=kritik, T-28.1). */
  parametreler?: AdresParametreleri;
}) {
  const erisim = ekipOzetiErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  const [veri, esik] = await Promise.all([
    ekipOzetiVerisiniOku(),
    kritikEsigiOku(),
  ]);
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const sonGuncelleme = await okumaGuncellemesi("gunluk");

  const filtre = ortakFiltreyiOku(parametreler, {
    ekipler: [],
    siralamaAlanlari: [DEVAM_SIRALAMA_ALANI],
  });
  const kritik =
    veri === null
      ? null
      : kritikFiltresiUygula(
          durumluEkipOzeti(veri, esik),
          filtre.devamFiltresi,
        );

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Ekip özeti</h1>
        <p className="text-body-md text-muted-foreground">
          Her ekibin mentoru, katılımcı sayısı ve ortalama devamı. Oranlar son
          gerçekleşen etkinliğe kadar, etkinlik bazında ortak devam kuralıyla
          hesaplanır. Haftalık değişim son biten haftanın bir önceki haftaya
          göre farkıdır (puan). Katılımcı bazlı veri gösterilmez.
        </p>
        <p className="text-body-md text-muted-foreground">
          Kritik eşik: %{esik}. Ortalaması eşiğin altındaki ekip Kritik, eşikte
          olan Sınırda, üstündeki Normal görünür.{" "}
          <Link
            href={EKRANLAR.kritik_esik.adres}
            className="text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
          >
            Eşiği değiştir
          </Link>
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        <div className="flex justify-end">
          <KritikFiltresiDugmesi filtre={filtre} />
        </div>
        <OrtakYenileme
          hata={kritik === null}
          sonGuncelleme={sonGuncelleme}
          kaynak={"Dijital Günlük"}
          bos={<IlkYuklemeHatasi metin="Ekiplerin ortalama devamı" />}
        >
          {kritik === null ? null : kritik.bosMetni !== null ? (
            <p role="status" className="text-body-md text-muted-foreground">
              {kritik.bosMetni}
            </p>
          ) : (
            <OzetTablosu
              filtre={filtre}
              satirlar={
                // Sıralama filtreden sonra, yalnızca görünen satırlara (T-29.1).
                filtre.siralama
                  ? devamaGoreSirala(
                      kritik.satirlar,
                      filtre.siralama.yon,
                      (s) => ({
                        oran: s.oran,
                        devamsiz: s.devamsizEtkinlik,
                      }),
                    )
                  : kritik.satirlar
              }
            />
          )}
        </OrtakYenileme>
      </section>
    </main>
  );
}
