// Katılımcı ağacının yerleşimi (196): piksel hesapları. Ağaç sabit ölçülü bir
// tuval üzerinde çizilir (bağlantı eğrileri bu ölçülerden hesaplanır); tuvalin
// yüksekliği ekip ve kişi sayısına göre uzar. Saf hesap, testi var.

export const MERKEZ_GENISLIK = 208;
export const MERKEZ_DAIRE = 96;
export const EKIP_GENISLIK = 236;
export const EKIP_YUKSEKLIK = 76;
export const EKIP_ARALIK = 16;
export const KISI_YUKSEKLIK = 36;
export const KISI_ARALIK = 8;
export const MERKEZ_EKIP_BOSLUK = 72;
export const EKIP_KISI_BOSLUK = 84;
export const KENAR = 24;
export const KART_GENISLIK = 380;
export const KART_YUKSEKLIK = 300;
/** Kişi satırında kartın açıldığı yatay uzaklık (fotoğraf ve kodun sağı). */
export const KART_SOL_PAYI = 96;
export const EN_AZ_YUKSEKLIK = 420;

export const EKIP_X = MERKEZ_GENISLIK + MERKEZ_EKIP_BOSLUK;
export const KISI_X = EKIP_X + EKIP_GENISLIK + EKIP_KISI_BOSLUK;

export interface AgacYerlesimi {
  yukseklik: number;
  merkezY: number;
  /** Ekip kartlarının üst kenarları (ekip sırasıyla). */
  ekipUst: number[];
  /** Seçili ekibin kişi satırlarının üst kenarları; ekip seçili değilse boş. */
  kisiUst: number[];
}

const sinirla = (deger: number, en: number, cok: number) =>
  Math.max(en, Math.min(cok, deger));

export function agacYerlesimi(
  ekipSayisi: number,
  secili: { sira: number; kisiSayisi: number } | null,
): AgacYerlesimi {
  const ekiplerYuksekligi =
    ekipSayisi * EKIP_YUKSEKLIK + Math.max(0, ekipSayisi - 1) * EKIP_ARALIK;
  const kisiYuksekligi = secili
    ? secili.kisiSayisi * KISI_YUKSEKLIK +
      Math.max(0, secili.kisiSayisi - 1) * KISI_ARALIK
    : 0;
  const yukseklik = Math.max(
    EN_AZ_YUKSEKLIK,
    Math.max(ekiplerYuksekligi, kisiYuksekligi) + 2 * KENAR,
  );
  const ekipBas = (yukseklik - ekiplerYuksekligi) / 2;
  const ekipUst = Array.from(
    { length: ekipSayisi },
    (_, i) => ekipBas + i * (EKIP_YUKSEKLIK + EKIP_ARALIK),
  );
  let kisiUst: number[] = [];
  if (secili && ekipUst[secili.sira] !== undefined) {
    const ekipOrta = ekipUst[secili.sira] + EKIP_YUKSEKLIK / 2;
    const bas = sinirla(
      ekipOrta - kisiYuksekligi / 2,
      KENAR,
      yukseklik - KENAR - kisiYuksekligi,
    );
    kisiUst = Array.from(
      { length: secili.kisiSayisi },
      (_, i) => bas + i * (KISI_YUKSEKLIK + KISI_ARALIK),
    );
  }
  return { yukseklik, merkezY: yukseklik / 2, ekipUst, kisiUst };
}

/** Kişi kartının üst kenarı: satırın ortasına hizalı, tuvalin içinde kalır. */
export function kartUst(satirUst: number, yukseklik: number): number {
  return sinirla(
    satirUst + KISI_YUKSEKLIK / 2 - KART_YUKSEKLIK / 2,
    16,
    yukseklik - KART_YUKSEKLIK - 16,
  );
}

/** İki nokta arasında yatay teğetli eğri (bağlantı çizgisi). */
export function baglantiEgrisi(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): string {
  const orta = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${orta} ${y1}, ${orta} ${y2}, ${x2} ${y2}`;
}
