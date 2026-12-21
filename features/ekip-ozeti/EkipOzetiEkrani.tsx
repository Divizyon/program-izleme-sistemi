import type { ReactNode } from "react";
import Link from "next/link";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { Ikon } from "@/components/Ikon";
import { KritikFiltresiDugmesi } from "@/components/KritikFiltresiDugmesi";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { OzeteDon } from "@/components/OzeteDon";
import { DEVAM_SIRALAMA_ALANI, devamaGoreSirala } from "@/lib/devam-siralamasi";
import { guvenliGeriAdresi, GERI_PARAMETRESI } from "@/lib/geri-adresi";
import { kritikFiltresiUygula } from "@/lib/kritik-filtresi";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { CubukGrafik } from "@/components/CubukGrafik";
import { formatOran } from "@/lib/devam";
import { ortakFiltreyiOku, type AdresParametreleri } from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { EKRANLAR } from "@/lib/yetki";

import { DurumSayaclari } from "./DurumSayaclari";
import { ekipOzetiErisimi } from "./erisim";
import { devamla } from "@/lib/devam-sayilari";

import { durumluEkipOzeti } from "./ozet";
import { OzetTablosu } from "./OzetTablosu";
import { ekipOzetiVerisiniOku } from "./veri";
import { KUTU, SAYFA } from "@/components/gorunum";

/** Sayfa başlığının açıklaması; eşik bilinmiyorsa (iskelet) son satır yok. */
export function ekipOzetiAciklamasi(esik: number | null): string[] {
  return [
    "Her ekibin mentoru, katılımcı sayısı ve ortalama devamı. Oranlar son gerçekleşen etkinliğe kadar, etkinlik bazında ortak devam kuralıyla hesaplanır.",
    "Haftalık değişim son biten haftanın bir önceki haftaya göre farkıdır (puan). Katılımcı bazlı veri gösterilmez.",
    ...(esik === null
      ? []
      : [
          `Kritik eşik %${esik}: ortalaması eşiğin altındaki ekip Kritik, eşikte olan Sınırda, üstündeki Normal görünür.`,
        ]),
  ];
}

/** Kritik eşik rozeti ve "Eşiği değiştir"; ekran ve iskeleti ortak. */
export function EsikDugmeleri({ esik }: { esik: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex h-9 items-center gap-1.5 border border-border bg-card px-3.5 text-body-sm text-muted-foreground">
        Kritik eşik
        <span className="font-heading text-heading-sm text-foreground tabular-nums">
          {esik}
        </span>
      </span>
      <Link
        href={EKRANLAR.kritik_esik.adres}
        className="inline-flex h-9 items-center gap-1.5 bg-muted px-3.5 text-body-sm font-medium text-foreground transition-[background-color,translate] duration-200 ease-out hover:-translate-y-px hover:bg-muted-hover motion-reduce:transition-none"
      >
        <Ikon ad="ayar" />
        Eşiği değiştir
      </Link>
    </div>
  );
}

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
          await devamla(veri.devam, () => durumluEkipOzeti(veri, esik)),
          filtre.devamFiltresi,
        );

  return (
    <main className={SAYFA}>
      <OzeteDon adres={guvenliGeriAdresi(parametreler[GERI_PARAMETRESI])} />
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu baslik="Ekip özeti" aciklama={ekipOzetiAciklamasi(esik)} />
        <EsikDugmeleri esik={`%${esik}`} />
      </header>

      {kritik !== null && kritik.bosMetni === null ? (
        <DurumSayaclari satirlar={kritik.satirlar} />
      ) : null}

      <section className={`${KUTU} flex flex-col gap-4`}>
        <div className="flex justify-end">
          <KritikFiltresiDugmesi filtre={filtre} />
        </div>
        <OrtakYenileme
          hata={kritik === null}
          sonGuncelleme={sonGuncelleme}
          kaynak="gunluk"
          bos={<IlkYuklemeHatasi metin="Ekiplerin ortalama devamı" />}
        >
          {kritik === null ? null : kritik.bosMetni !== null ? (
            <p role="status" className="text-body-md text-muted-foreground">
              {kritik.bosMetni}
            </p>
          ) : (
            <>
              {/* 182: ekiplerin devam oranı ve kritik eşik; tablodaki oranlar. */}
              <CubukGrafik
                ad="Ekiplerin ortalama devam oranı ve kritik eşik"
                seriler={["Ortalama devam"]}
                satirlar={kritik.satirlar.map((s) => ({
                  ad: s.ad,
                  degerler: [s.oran],
                }))}
                ust={100}
                bicim={(d) => formatOran(d)}
                esik={{ deger: esik, ad: `Kritik eşik %${esik}` }}
                aciklama="Kesikli çizgi kritik eşik; çizginin solunda kalan ekip eşiğin altında. Oranı hesaplanamayan ekip çubuk almaz."
              />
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
            </>
          )}
        </OrtakYenileme>
      </section>
    </main>
  );
}
