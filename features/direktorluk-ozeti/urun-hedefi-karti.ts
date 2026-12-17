import type { HedefGerceklesenVerisi } from "@/lib/hedef-gerceklesen-oku";

// Ürün hedefi kartı · E8-T05 (IZL-US8.1.5). Değerler E6-T11 ekranının
// okumasından (lib/hedef-gerceklesen-oku.ts), yeniden hesaplanmaz: hedef
// E6-T09, gerçekleşen E6-T10 sayımı (yayımlanmış ve arşivlenmiş, geçmiş dönem
// hariç). Hedef yoksa 0 değil "Hedef girilmedi" ("Hedef okunamadı").

export const URUN_HEDEFI_ETIKETI = "program döneminde gerçekleşen / hedef";

export type UrunHedefiKartiModeli =
  | { durum: "mesaj"; mesaj: string }
  | {
      durum: "deger";
      deger: string;
      /** İlerleme çubuğu için (182); deger metniyle aynı sayılar. */
      gerceklesen: number;
      hedef: number;
    };

export function urunHedefiKarti(
  veri: HedefGerceklesenVerisi,
): UrunHedefiKartiModeli {
  if (veri.durum === "program_yok")
    return { durum: "mesaj", mesaj: "Güncel program yok." };
  if (veri.durum === "hata" || veri.bolum.durum === "veri_yok")
    return { durum: "mesaj", mesaj: "Veri yok" };
  const { hedef, hedefMetni, gerceklesen } = veri.bolum;
  if (hedef === null) return { durum: "mesaj", mesaj: hedefMetni };
  return {
    durum: "deger",
    deger: `${gerceklesen} / ${hedef} ürün`,
    gerceklesen,
    hedef,
  };
}
