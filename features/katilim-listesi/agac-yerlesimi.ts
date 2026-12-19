// Katılımcı ağacının yerleşimi (196): piksel hesapları. Ağaç, tasarımdaki
// (PO-S Katılımcılar V2.1) sabit ölçülü tuval üzerinde çizilir: solda merkez
// daire, ondan sağa yay şeklinde squad kartları, seçili squad'dan sağa kişi
// satırları. Bağlantı eğrileri bu ölçülerden hesaplanır. Tuvalin yüksekliği
// squad ve kişi sayısına göre uzar. Saf hesap, testi var.

export const TUVAL_GENISLIK = 1212;
/**
 * Ağaç kutusunun en az yüksekliği (tasarım: 720 px). Ekran ve yüklenirken
 * gösterilen iskelet aynı değeri kullanır; yüklenince kutu küçükten büyüğe
 * zıplamaz.
 */
export const AGAC_KUTUSU_EN_AZ_YUKSEKLIK = 720;
export const TABAN_YUKSEKLIK = 700;
/** Merkez dairenin merkezi (yatay) ve tabandaki dikey konumu. */
export const MERKEZ_X = 112;
export const TABAN_MERKEZ_Y = 370;
export const MERKEZ_DAIRE = 96;
export const MERKEZ_HALE = 80;
export const MERKEZ_HALKA = 104;
/** Merkez yazısı: dairenin altında, 208 px genişlikte ortalı. */
export const MERKEZ_YAZI_GENISLIK = 208;
export const MERKEZ_YAZI_ALTI = 118;

export const EKIP_X = 244;
export const EKIP_GENISLIK = 236;
export const EKIP_YUKSEKLIK = 76;
/** Seçili ekip sağa kayıp büyür; ötekiler sola kayıp küçülür. */
export const EKIP_ACIK_KAYMA = 36;
export const EKIP_ACIK_OLCEK = 1.1;
export const EKIP_KAPALI_KAYMA = -24;
export const EKIP_KAPALI_OLCEK = 0.9;

export const KISI_X = 687;
export const KISI_GENISLIK = 525;
export const KISI_YUKSEKLIK = 36;

export const KART_GENISLIK = 380;
export const KART_YUKSEKLIK = 300;
/** Kartın sol kenarı, satırın başından bu kadar içeride (fotoğraf ve kodun sağı). */
export const KART_SOL_PAYI = 96;
/** Kartın tuval kenarından en az uzaklığı. */
export const KART_KENAR = 16;

const KENAR = 32;
/**
 * Ekip kartlarının tuvalin üstünden en az uzaklığı: başlık ve filtre çubuğu
 * kutunun sol üstünde mutlak konumda durur (KatilimcilarEkrani). Tasarım dört
 * ekiple bu alana hiç girmiyordu; çok ekipte ilk kart filtrelerin altında
 * kalıyordu (dev'de 11 squad). Kişi satırları sağda olduğu için etkilenmez.
 */
export const EKIP_UST_PAYI = 112;

export interface AgacYerlesimi {
  yukseklik: number;
  merkezY: number;
  /** Ekip kartlarının dikey ortaları (ekip sırasıyla). */
  ekipOrta: number[];
  /** Seçili ekibin kişi satırlarının üst kenarları; seçili ekip yoksa boş. */
  kisiUst: number[];
  /** Açık kişi kartının üst kenarı; kart yoksa null. Kart satırların üstünde açılır. */
  kartUst: number | null;
}

/**
 * Kişi kartının üst kenarı (tasarım): kart seçili satırın ortasına dikey
 * ortalanır, tuvalin içinde kalacak şekilde sınırlanır. Satırların üstünde açılır.
 */
export function kartKonumu(
  satirUst: number,
  yukseklik: number,
  gorunur?: GorunurAralik,
): number {
  const istenen = satirUst + KISI_YUKSEKLIK / 2 - KART_YUKSEKLIK / 2;
  let en = KART_KENAR;
  let cok = yukseklik - KART_YUKSEKLIK - KART_KENAR;
  // Seçim anında görünen alan kartı da içine alabiliyorsa onunla sınırla.
  if (gorunur) {
    const gEn = Math.max(en, gorunur.ust);
    const gCok = Math.min(cok, gorunur.alt - KART_YUKSEKLIK);
    if (gEn <= gCok) {
      en = gEn;
      cok = gCok;
    }
  }
  return Math.max(en, Math.min(cok, istenen));
}

/** Tuval koordinatında, kullanıcının o an gördüğü dikey aralık. */
export interface GorunurAralik {
  ust: number;
  alt: number;
}

/** Görünür alanın kenarlarından bırakılan pay (tuval px). */
export const GORUNUR_PAY = 16;

/**
 * Seçim anındaki görünen alanı tuval koordinatına çevirir.
 * @param tuvalUst tuvalin pencere üstüne göre üst kenarı (getBoundingClientRect().top)
 * @param pencereYuksekligi window.innerHeight
 * @param ustEngel sayfanın üstünde görünür kalan sabit üst bar yüksekliği (yoksa 0)
 * @param olcek tuval ölçeği (agacOlcegi)
 */
export function gorunurAraligi(
  tuvalUst: number,
  pencereYuksekligi: number,
  ustEngel: number,
  olcek: number,
): GorunurAralik {
  const o = olcek > 0 ? olcek : 1;
  return {
    ust: (Math.max(0, ustEngel) + GORUNUR_PAY - tuvalUst) / o,
    alt: (pencereYuksekligi - GORUNUR_PAY - tuvalUst) / o,
  };
}

export function agacYerlesimi(
  ekipSayisi: number,
  secili: {
    /** Seçili ekibin sırası (ekip kartlarıyla aynı sıra). */
    ekipSirasi: number;
    kisiSayisi: number;
    kartSirasi: number | null;
  } | null,
  /** Seçim anında görünen alan; yalnız 4'ten çok squad'da kişi sütununu içine alır. */
  gorunur?: GorunurAralik,
): AgacYerlesimi {
  const ekipAdim = Math.max(
    EKIP_YUKSEKLIK + 8,
    Math.min(660 / Math.max(ekipSayisi, 1), 130),
  );
  const ekipYari =
    (Math.max(ekipSayisi, 1) - 1) * (ekipAdim / 2) +
    EKIP_YUKSEKLIK / 2 +
    EKIP_UST_PAYI;

  const kisiSayisi = secili?.kisiSayisi ?? 0;
  const kisiAdim =
    kisiSayisi > 0
      ? Math.max(KISI_YUKSEKLIK + 2, Math.min(46, 640 / kisiSayisi))
      : 0;
  const kisiYari =
    kisiSayisi > 0
      ? ((kisiSayisi - 1) * kisiAdim) / 2 + KISI_YUKSEKLIK / 2 + KENAR
      : 0;
  const kartSirasi = secili?.kartSirasi ?? null;

  // Merkez daire ve squad kartları squad sayısına göre yerleşir. Kişi sütunu
  // ondan bağımsızdır: tasarımdaki durumda (en çok 4 squad) tabana göre; çok
  // squad varsa seçili squad kartının hizasına gelir (kullanıcı o an oraya
  // bakıyordur); üstte KENAR'dan yukarı çıkmaz, altta taşarsa tuval uzar.
  const merkezY = Math.max(TABAN_MERKEZ_Y, ekipYari);
  const ekipOrta = Array.from(
    { length: ekipSayisi },
    (_, i) => merkezY + (i - (ekipSayisi - 1) / 2) * ekipAdim,
  );
  const seciliOrta = secili !== null ? ekipOrta[secili.ekipSirasi] : undefined;
  let kisiMerkez =
    ekipSayisi > 4 && seciliOrta !== undefined
      ? Math.max(kisiYari, seciliOrta)
      : Math.max(TABAN_MERKEZ_Y, kisiYari);
  const ekipAlt0 = ekipSayisi
    ? merkezY + ((ekipSayisi - 1) / 2) * ekipAdim + EKIP_YUKSEKLIK / 2 + KENAR
    : 0;
  if (ekipSayisi > 4 && gorunur && kisiSayisi > 0) {
    // Sütun, seçim anında görünen alanın dikey ortasına gelir. Alan tuvalin
    // dışına taşıyorsa ortalama tuval ile alanın kesişiminde yapılır; sütun
    // alandan uzunsa ilk satır alanın üstünden başlar.
    const tuvalAlt = Math.max(TABAN_YUKSEKLIK, 2 * merkezY - 40, ekipAlt0);
    const ust = Math.max(gorunur.ust, KENAR);
    const alt = Math.min(gorunur.alt, tuvalAlt - KENAR);
    const aralik = ust < alt ? { ust, alt } : gorunur;
    const yari = ((kisiSayisi - 1) * kisiAdim) / 2 + KISI_YUKSEKLIK / 2;
    kisiMerkez =
      2 * yari > aralik.alt - aralik.ust
        ? aralik.ust + yari
        : (aralik.ust + aralik.alt) / 2;
    // Tuvalin üst sınırı (kenar boşluğu) her zaman geçerli.
    kisiMerkez = Math.max(kisiYari, kisiMerkez);
  }
  const kisiUst = Array.from(
    { length: kisiSayisi },
    (_, i) =>
      kisiMerkez + (i - (kisiSayisi - 1) / 2) * kisiAdim - KISI_YUKSEKLIK / 2,
  );
  const ekipAlt = ekipOrta.length
    ? ekipOrta[ekipOrta.length - 1] + EKIP_YUKSEKLIK / 2 + KENAR
    : 0;
  const kisiAlt = kisiUst.length
    ? kisiUst[kisiUst.length - 1] + KISI_YUKSEKLIK + KENAR
    : 0;
  const yukseklik = Math.max(
    TABAN_YUKSEKLIK,
    2 * merkezY - 2 * 20,
    ekipAlt,
    kisiAlt,
  );
  const kartUst =
    kartSirasi !== null && kisiUst[kartSirasi] !== undefined
      ? kartKonumu(kisiUst[kartSirasi], yukseklik, gorunur)
      : null;
  return { yukseklik, merkezY, ekipOrta, kisiUst, kartUst };
}

/** Ekip kartının konumu: yatay kayma ve ölçek (seçili / değil). */
export function ekipDonusumu(secili: boolean) {
  return secili
    ? { kayma: EKIP_ACIK_KAYMA, olcek: EKIP_ACIK_OLCEK }
    : { kayma: EKIP_KAPALI_KAYMA, olcek: EKIP_KAPALI_OLCEK };
}

/** Ekip kartının dönüşümden sonraki sol ve sağ kenarı. */
export function ekipKenarlari(secili: boolean): { sol: number; sag: number } {
  const { kayma, olcek } = ekipDonusumu(secili);
  return { sol: EKIP_X + kayma, sag: EKIP_X + kayma + EKIP_GENISLIK * olcek };
}

const bir = (n: number) => Number(n.toFixed(1));

/** İki nokta arasında yatay teğetli eğri (kişi bağlantısı). */
export function baglantiEgrisi(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): string {
  const dx = (x2 - x1) * 0.55;
  return `M${bir(x1)},${bir(y1)} C${bir(x1 + dx)},${bir(y1)} ${bir(x2 - dx)},${bir(y2)} ${bir(x2)},${bir(y2)}`;
}

/** Merkez dairenin kenarından ekip kartının sol kenarına eğri. */
export function merkezBaglantisi(
  merkezY: number,
  ekipY: number,
  ekipSolX: number,
): string {
  const a = Math.atan2(ekipY - merkezY, 140);
  const x0 = MERKEZ_X + MERKEZ_HALE * Math.cos(a);
  const y0 = merkezY + MERKEZ_HALE * Math.sin(a);
  const c1x = x0 + 34 * Math.cos(a);
  const c1y = y0 + 34 * Math.sin(a);
  return `M${bir(x0)},${bir(y0)} C${bir(c1x)},${bir(c1y)} ${bir(ekipSolX - 40)},${bir(ekipY)} ${bir(ekipSolX)},${bir(ekipY)}`;
}

/** Ölçekli tuvalin kutunun sağında ve solunda bırakacağı en az boşluk (kart başlığının sol boşluğu: left-4). */
export const OLCEK_KENAR_BOSLUGU = 16;

/**
 * Tuvalin ölçeği: kutu, tuval ve iki yandaki 16 px boşluktan (1244 px) darsa
 * bütün tuval orantılı küçülür ((kutu - 32) / 1212); böylece satır sonundaki
 * yüzdeler kutunun kenarına yapışmaz. Genişse 1. Ölçülemeyen (0 ya da
 * geçersiz) genişlikte 1.
 */
export function agacOlcegi(kutuGenisligi: number): number {
  if (!Number.isFinite(kutuGenisligi) || kutuGenisligi <= 0) return 1;
  return Math.min(
    1,
    Math.max(0, kutuGenisligi - 2 * OLCEK_KENAR_BOSLUGU) / TUVAL_GENISLIK,
  );
}
