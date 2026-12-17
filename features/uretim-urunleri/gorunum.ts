import { TABLO_BASLIK } from "@/components/tablo";

// Ürünler ekranının görünüm sabitleri: ekran (UrunGorunumu, istemci) ve
// yükleme iskeleti (UrunlerIskeleti, sunucu) ortak kullanır.

export const BASLIK = `${TABLO_BASLIK} text-left`;

/** Olgunluk seviyesi kartı; ekran ve iskeleti ortak. */
export const SEVIYE_KARTI =
  "kart flex w-full flex-col items-start gap-2 border p-3.5 text-left shadow-card transition-[translate,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none";

export const URUN_TABLOSU =
  "w-full border-separate border-spacing-0 text-left text-body-md";

/** Ürün tablosunun sütun başlıkları. */
export const BASLIKLAR = [
  "Ürün",
  "Ekip üyeleri",
  "Sprint",
  "Olgunluk",
  "Kaynak",
  "İlk yayın",
  "Yayın durumu",
] as const;
