import { bugunuKapsayanSprint } from "@/lib/aktif-sprint";
import type { KisayolGirdisi } from "@/lib/donem-kisayollari";
import {
  bosSonucDurumu,
  etkinlikKaydiVarMi,
  type BosSonuc,
} from "@/lib/bos-sonuc";
import {
  istanbulGunu,
  type DevamKaydi,
  type Etkinlik,
  type EtkinlikKaydi,
  type Gun,
} from "@/lib/devam";
import type { TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import {
  ortakFiltreyiOku,
  programGunleriniSuz,
  type AdresParametreleri,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";
import {
  programSiniri,
  tarihiProgramaSinirla,
  type ProgramSiniri,
} from "@/lib/tarih-araligi";
import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

import {
  ekipSecenekleri,
  katilimciListesi,
  type ListeGirdisi,
  type ListeSatiri,
} from "./liste";

// Katılımcı devam listesi kişiye ait veri gösterir. Tek rol Direktörlük
// (`direktor`, PO kararı 5 Aralık); o açar, rolü olmayan hesap 403 alır.
// Kural lib/yetki.ts'te; burada yazılmaz. Ekip seçimi ortak filtreden gelir
// (lib/ortak-filtre.ts); erişim kaydı yalnızca seçili ekiplerin listede
// görünen katılımcıları için yazılır. Oturum lib/oturum.ts'teki
// oturumuOku() ile okunur.

export function katilimciListesiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.katilimci_listesi.adres);
}

export type ListeErisimSonucu =
  | {
      durum: 200;
      /** Veri okunamadıysa (kaynak henüz bağlı değil) false. */
      veriVar: boolean;
      /** Ekip seçicisindeki ekipler (aktif katılımcısı olan ekipler). */
      secenekler: string[];
      /** Adresten okunan ortak filtre; filtre.ekipler boşsa Tümü. */
      filtre: OrtakFiltre;
      /** Programın ilk ve son günü (tarih seçicinin sınırı); veri yoksa null. */
      sinir: ProgramSiniri | null;
      /** Dönem kısayollarının girdisi (T-37.1): bugün, aktif sprint, sınır. */
      kisayol: KisayolGirdisi;
      /**
       * Seçimde gösterilecek veri yoksa hangi mesajın çıkacağı (T-39.1);
       * veri varsa ya da kaynak bağlı değilse null. Mesaj varken satır yoktur.
       */
      bosSonuc: BosSonuc | null;
      satirlar: ListeSatiri[];
    }
  /** 401 oturum yok · 403 rol yetmiyor · 503 erişim kaydı yazılamadı */
  | { durum: 401 | 403 | 503 };

export interface ListeErisimGirdisi {
  oturum: Oturum;
  /** Sayfa adresinin parametreleri (?ekip=A&ekip=B, ortak filtre). */
  parametreler: AdresParametreleri;
  veriOku: () => Promise<ListeGirdisi | null>;
  depo: TopluErisimKaydiDeposu;
  simdi?: () => Date;
}

/**
 * Listeye erişim (T-21.1). Sıra: rol kontrolü, veri, erişim kaydı, gösterim.
 *
 * Kişisel veriye her erişim kayda geçer (PO kararı, 5 Aralık 2026): listede
 * görünen her katılımcı için bir satır yazılır (ekran `katilimci_listesi`).
 * Satırların hepsi tek istekle yazılır (ya hepsi ya hiçbiri). Kayıt
 * yazılamazsa liste gösterilmez (503); katılımcı detayıyla aynı kural.
 * Rolü olmayan veri okumaz, kayıt da yazılmaz.
 */
export async function katilimciListesineEris({
  oturum,
  parametreler,
  veriOku,
  depo,
  simdi = () => new Date(),
}: ListeErisimGirdisi): Promise<ListeErisimSonucu> {
  const erisim = katilimciListesiErisimi(oturum);
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };

  const veri = await veriOku();
  const secenekler = veri ? ekipSecenekleri(veri.katilimcilar) : [];
  const sinir = veri ? programSiniri(veri.programGunleri) : null;
  // Program dışına taşan aralık Tüm Program'a düşer (T-36.1); oranlar yalnızca
  // seçili aralığın program günleriyle hesaplanır.
  const filtre = tarihiProgramaSinirla(
    ortakFiltreyiOku(parametreler, { ekipler: secenekler }),
    sinir,
  );
  const programGunleri = veri
    ? programGunleriniSuz(filtre, veri.programGunleri)
    : [];
  const hesaplanan = veri
    ? katilimciListesi({ ...veri, programGunleri }, filtre.ekipler)
    : [];
  // Gösterilecek veri yoksa tablo yerine mesaj çıkar (T-39.1); görünmeyen
  // satırlar için erişim kaydı da yazılmaz.
  const bosSonuc = veri
    ? bosSonucDurumu({
        programGunleri,
        kayitVar: etkinlikKaydiVarMi({
          ...gunlerdenEtkinlikler(programGunleri, veri.kayitlar),
          katilimciIdleri: hesaplanan.map((s) => s.id),
        }),
      })
    : null;
  const satirlar = bosSonuc === null ? hesaplanan : [];

  if (satirlar.length > 0) {
    const zaman = simdi();
    try {
      await depo.ekleHepsi(
        satirlar.map((s) => ({
          kullaniciId: oturum.kullaniciId,
          katilimciId: s.id,
          ekran: "katilimci_listesi" as const,
          zaman,
        })),
      );
    } catch {
      return { durum: 503 };
    }
  }

  return {
    durum: 200,
    veriVar: veri !== null,
    secenekler,
    filtre,
    sinir,
    kisayol: {
      // Veri yoksa da kısayollar çalışsın diye bugün saatten bulunur.
      bugun: veri?.bugun ?? istanbulGunu(simdi()),
      aktifSprint: veri
        ? bugunuKapsayanSprint(veri.sprintler, veri.bugun)
        : null,
      sinir,
    },
    bosSonuc,
    satirlar,
  };
}

/**
 * Geçiş adaptörü: liste girdisi henüz program günü bazında (her gün bir
 * etkinlik sayılır). T-21.1 (#91) girdiyi etkinlik bazına taşıyınca bu adaptör
 * kalkar ve etkinlikKaydiVarMi'ne süzülmüş veri.etkinlikler ve veri.kayitlar
 * doğrudan verilir.
 */
function gunlerdenEtkinlikler(
  programGunleri: readonly Gun[],
  kayitlar: readonly DevamKaydi[],
): { etkinlikler: Etkinlik[]; kayitlar: EtkinlikKaydi[] } {
  return {
    etkinlikler: programGunleri.map((gun) => ({
      id: gun,
      gun,
      senkronBasarili: true,
    })),
    kayitlar: kayitlar.map((k) => ({
      katilimciId: k.katilimciId,
      etkinlikId: k.gun,
      durum: k.durum,
    })),
  };
}
