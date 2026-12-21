import type { GelisimDonemleriSonucu } from "@/lib/gelisim-sutunu";
import { programGelisimOrtalamasi } from "@/lib/program-gelisim-ortalamasi";

// Gelişim (360°) kartı (E8-T03, IZL-US8.1.3): son yayımlanan 360° döneminin
// program ortalaması (1–5) ve dönemin adı.
//
// Değer lib/program-gelisim-ortalamasi.ts'in ortak hesabından gelir; burada
// yeniden hesaplanmaz. Kaynak ekip düzeyindedir (pizle_360_donem_v1); karta
// kişi verisi girmez. Biçim 360° Değerlendirme ekranıyla aynı: en çok bir
// ondalık, "/ 5".

export const GELISIM_ETIKETI = "program ortalaması · 1–5 ölçeği";

export const GELISIM_METINLERI = {
  donemYok: "Henüz yayımlanmış 360° dönemi yok.",
  puanYok: "Bu dönemde geçerli genel puan yok.",
  hata: "360° sonuçları okunamadı.",
  yetkisiz: "Bu kartı görme yetkiniz yok.",
  veriYok: "360° verisi henüz bağlı değil.",
} as const;

/** Okuma sonucu ve sprint adları (ortak.sprints); okuma özel durumunda "hata". */
export type GelisimOkumasi =
  | { durum: "hata" }
  | {
      durum: "okundu";
      sonuc: GelisimDonemleriSonucu;
      sprintAdlari: ReadonlyMap<number, string>;
    };

export type GelisimKartiModeli =
  | {
      durum: "deger";
      deger: string;
      etiket: typeof GELISIM_ETIKETI;
      donemAdi: string;
      not: string | null;
    }
  | { durum: "mesaj"; mesaj: string };

const ondalik = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

export function gelisimKarti(okuma: GelisimOkumasi): GelisimKartiModeli {
  if (okuma.durum === "hata") {
    return { durum: "mesaj", mesaj: GELISIM_METINLERI.hata };
  }
  const { sonuc } = okuma;
  switch (sonuc.durum) {
    case "yetkisiz":
      return { durum: "mesaj", mesaj: GELISIM_METINLERI.yetkisiz };
    case "gorunum_yok":
      return { durum: "mesaj", mesaj: GELISIM_METINLERI.veriYok };
    case "hata":
      return { durum: "mesaj", mesaj: GELISIM_METINLERI.hata };
    case "tamam": {
      const o = programGelisimOrtalamasi(sonuc.satirlar);
      if (o === null) {
        return { durum: "mesaj", mesaj: GELISIM_METINLERI.donemYok };
      }
      const donemAdi =
        okuma.sprintAdlari.get(o.sprintId) ?? `Sprint ${o.sprintId}`;
      return {
        durum: "deger",
        deger: o.ortalama === null ? "—" : `${ondalik.format(o.ortalama)} / 5`,
        etiket: GELISIM_ETIKETI,
        donemAdi,
        not:
          o.ortalama === null
            ? GELISIM_METINLERI.puanYok
            : `${o.katilimciSayisi} katılımcının geçerli puanı`,
      };
    }
  }
}
