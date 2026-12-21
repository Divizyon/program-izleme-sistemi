import type { KisayolGirdisi } from "@/lib/donem-kisayollari";
import { DEVAM_SIRALAMA_ALANI, devamaGoreSirala } from "@/lib/devam-siralamasi";
import { kritikFiltresiUygula } from "@/lib/kritik-filtresi";
import {
  bosSonucDurumu,
  etkinlikKaydiVarMi,
  type BosSonuc,
} from "@/lib/bos-sonuc";
import { istanbulGunu } from "@/lib/devam";
import type { TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import {
  ortakFiltreyiOku,
  programGunleriniSuz,
  tarihAraligindaMi,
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
  type ListeSatiri,
  type ListeVerisi,
} from "./liste";
import { devamla } from "@/lib/devam-sayilari";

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
      /**
       * Veri okumasının sonucu (ListeVerisi): tamam, gorunum_yok (oranlar
       * "—"), program_yok (boş durum), yetkisiz (erişim mesajı) ya da hata.
       */
      veriDurumu: ListeVerisi["durum"];
      /** Ekip seçicisindeki ekipler (aktif katılımcısı olan ekipler). */
      secenekler: string[];
      /** Adresten okunan ortak filtre; filtre.ekipler boşsa Tümü. */
      filtre: OrtakFiltre;
      /** Programın ilk ve son günü (tarih seçicinin sınırı); veri yoksa null. */
      sinir: ProgramSiniri | null;
      /** Dönem kısayollarının girdisi (T-37.1): bugün ve sınır. */
      kisayol: KisayolGirdisi;
      /**
       * Seçimde gösterilecek veri yoksa hangi mesajın çıkacağı (T-39.1);
       * veri varsa ya da kaynak bağlı değilse null. Mesaj varken satır yoktur.
       */
      bosSonuc: BosSonuc | null;
      /** Kritik filtresi açık ve satır kalmadıysa gösterilecek metin (T-28.1). */
      kritikBosMetni: string | null;
      satirlar: ListeSatiri[];
    }
  /** 401 oturum yok · 403 rol yetmiyor · 503 erişim kaydı yazılamadı */
  | { durum: 401 | 403 | 503 };

export interface ListeErisimGirdisi {
  oturum: Oturum;
  /** Sayfa adresinin parametreleri (?ekip=A&ekip=B, ortak filtre). */
  parametreler: AdresParametreleri;
  veriOku: () => Promise<ListeVerisi>;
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

  const okuma = await veriOku();
  const veri = "girdi" in okuma ? okuma.girdi : null;
  const secenekler = veri ? ekipSecenekleri(veri.katilimcilar) : [];
  const sinir = veri ? programSiniri(veri.programGunleri) : null;
  // Program dışına taşan aralık Tüm Program'a düşer (T-36.1); oranlar yalnızca
  // seçili aralıktaki etkinliklerle hesaplanır.
  const filtre = tarihiProgramaSinirla(
    ortakFiltreyiOku(parametreler, {
      ekipler: secenekler,
      siralamaAlanlari: [DEVAM_SIRALAMA_ALANI],
    }),
    sinir,
  );
  const programGunleri = veri
    ? programGunleriniSuz(filtre, veri.programGunleri)
    : [];
  const etkinlikler = veri
    ? veri.etkinlikler.filter((e) => tarihAraligindaMi(filtre, e.gun))
    : [];
  const { bosSonuc, kritik, satirlar } = await devamla(veri, () => {
    const hesaplanan = veri
      ? // Haftalık değişim seçili aralıktan bağımsız: süzülmemiş etkinlikler.
        katilimciListesi(
          { ...veri, etkinlikler },
          filtre.ekipler,
          veri.etkinlikler,
        )
      : [];
    // Gösterilecek veri yoksa tablo yerine mesaj çıkar (T-39.1); görünmeyen
    // satırlar için erişim kaydı da yazılmaz. Program yoksa bu bir hata değil,
    // boş durumdur. Görünüm yokken kayıt da olamaz: katılımcılar oranları "—"
    // ile listelenir (ekip özetiyle aynı), "kayıt yok" mesajı çıkmaz.
    const bosSonuc: BosSonuc | null =
      okuma.durum === "program_yok"
        ? "program_gunu_yok"
        : veri
          ? bosSonucDurumu({
              programGunleri,
              kayitVar:
                okuma.durum === "gorunum_yok" ||
                etkinlikKaydiVarMi({
                  etkinlikler,
                  kayitlar: veri.kayitlar,
                  sayilar: veri.sayilar,
                  katilimciIdleri: hesaplanan.map((s) => s.id),
                }),
            })
          : null;
    // "Yalnızca Kritik Durumdakileri Göster" (T-28.1): Kritik ve Sınırda kalır.
    // Erişim kaydı yalnızca görünen satırlar için yazılır.
    const kritik = kritikFiltresiUygula(
      bosSonuc === null ? hesaplanan : [],
      filtre.devamFiltresi,
    );
    // Devam oranına göre sıralama (T-29.1): filtreden sonra, görünen satırlara.
    const satirlar = filtre.siralama
      ? devamaGoreSirala(kritik.satirlar, filtre.siralama.yon, (s) => ({
          oran: s.oran,
          devamsiz: s.devamsizEtkinlik,
        }))
      : [...kritik.satirlar];
    return { bosSonuc, kritik, satirlar };
  });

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
    veriDurumu: okuma.durum,
    secenekler,
    filtre,
    sinir,
    kisayol: {
      // Veri yoksa da kısayollar çalışsın diye bugün saatten bulunur.
      bugun: veri?.bugun ?? istanbulGunu(simdi()),
      sinir,
    },
    bosSonuc,
    kritikBosMetni: kritik.bosMetni,
    satirlar,
  };
}
