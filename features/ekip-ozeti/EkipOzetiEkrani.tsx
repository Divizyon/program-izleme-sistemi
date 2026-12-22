import { BaslikIpucu } from "@/components/BaslikIpucu";
import { SAYFA } from "@/components/gorunum";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { OzeteDon } from "@/components/OzeteDon";
import { istanbulAyi, oncekiAy } from "@/lib/aylik-degisim";
import { devamla } from "@/lib/devam-sayilari";
import { GERI_PARAMETRESI, guvenliGeriAdresi } from "@/lib/geri-adresi";
import { hedefGerceklesenVerisiniOku } from "@/lib/hedef-gerceklesen-oku";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { oncekiAyDegerleriniOku } from "@/lib/onceki-ay-oku";
import type { AdresParametreleri } from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { EkipPanosu, type UretimOzeti } from "./EkipPanosu";
import { ekipOzetiErisimi } from "./erisim";
import { ekipPanosu } from "./pano";
import { ekipOzetiVerisiniOku } from "./veri";

const ACIKLAMA = [
  "Program ekiplerinin devamı, haftalık gidişi ve son sprintteki değişimi. Son sprint, etkinliği olan son sprinttir; önceki sprintle karşılaştırılır.",
  "Sprint aktivasyonu: son sprintteki etkinliklerin en az yarısına gelen kişi aktif, daha azına gelen düşük aktif, hiç gelmeyen pasif.",
  "Kritik: devamı kritik eşiğin altında kalan kişi. Kişi adı gösterilmez.",
];

/** Yayındaki ürün, hedef ve önceki ay sonu kaydına göre fark. */
async function uretimiOku(): Promise<UretimOzeti | null> {
  const [hedef, onceki] = await Promise.all([
    hedefGerceklesenVerisiniOku(),
    oncekiAyDegerleriniOku(
      await sunucuIstemcisi(),
      oncekiAy(istanbulAyi(new Date())),
    ),
  ]);
  if (hedef.durum !== "tamam" || hedef.bolum.durum !== "tamam") return null;
  const b = hedef.bolum;
  const oncekiDeger =
    onceki.durum === "tamam"
      ? onceki.degerler.get("urun_gerceklesen")?.deger
      : undefined;
  return {
    gerceklesen: b.gerceklesen,
    hedef: b.hedef,
    hedefMetni: b.hedefMetni,
    yuzde: b.tamamlanmaYuzdesi,
    oncekiAyFarki:
      oncekiDeger === undefined ? null : b.gerceklesen - oncekiDeger,
  };
}

/**
 * Sprint › Ekip özeti V1 (tuval, Ayşegül Kocabaş 20.12). Rol sunucuda kontrol
 * edilir; yetkisi olmayan role ekran ve veri hiç render edilmez. Toplu veri;
 * erişim kaydı gerekmez.
 */
export async function EkipOzetiEkrani({
  parametreler = {},
}: {
  /** Yalnızca geri adresi okunur (?geri=, E8-T10). */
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

  const [veri, esik, uretim] = await Promise.all([
    ekipOzetiVerisiniOku(),
    kritikEsigiOku(),
    uretimiOku(),
  ]);
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const sonGuncelleme = await okumaGuncellemesi("gunluk");
  const pano =
    veri && (await devamla(veri.devam, () => ekipPanosu(veri, esik)));

  return (
    <main className={SAYFA}>
      <OzeteDon adres={guvenliGeriAdresi(parametreler[GERI_PARAMETRESI])} />
      <BaslikIpucu baslik="Ekip özeti" aciklama={ACIKLAMA} />
      <OrtakYenileme
        hata={pano === null}
        sonGuncelleme={sonGuncelleme}
        kaynak="gunluk"
        bos={<IlkYuklemeHatasi metin="Ekiplerin devamı" />}
      >
        {pano && <EkipPanosu pano={pano} uretim={uretim} esik={esik} />}
      </OrtakYenileme>
    </main>
  );
}
