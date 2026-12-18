// Ürünler ekranının görünüm sabitleri: ekran (UrunGorunumu, istemci) ve
// yükleme iskeleti (UrunlerIskeleti, sunucu) ortak kullanır.

/** Olgunluk seviyesi kartı; ekran ve iskeleti ortak. */
export const SEVIYE_KARTI =
  "kart flex w-full flex-col items-start gap-2 border p-3.5 text-left shadow-card transition-[translate,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none";

/** Ürün kartlarının ızgarası (E4-T09); ekran ve iskeleti ortak. */
export const KART_IZGARASI =
  "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3";
