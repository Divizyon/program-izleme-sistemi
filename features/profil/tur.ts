// Tanıtım turu · 207. Adımlar ve balonun yeri (saf hesap; görünüm
// TanitimTuru.tsx'te). Hedefler bütün panel sayfalarında duran kabuk
// öğeleridir, `data-tur` ile işaretlenir; menü gruplarında değer grubun adıdır.

/**
 * Anlatılacak öğe: düz yazı `data-tur` adıdır (kabuk öğeleri). Ekran
 * turlarında öğe görünen adıyla ya da seçiciyle bulunur; `kap` bulunan öğenin
 * ışık tutulacak dış kutusudur.
 */
export type Hedef =
  | string
  | { bolum: string }
  | { dugme: string }
  | { css: string; kap?: string };

export interface Adim {
  hedef: Hedef;
  baslik: string;
  metin: string;
}

export const ADIMLAR = [
  {
    hedef: "menu",
    baslik: "Bütün ekranlar burada",
    metin:
      "Özet, katılımcılar, etkinlikler, programlar, ürünler, raporlar ve talepler bu menüde. Üstteki üç çizgiyle menüyü kapatıp açabilirsiniz.",
  },
  {
    hedef: "Katılımcılar",
    baslik: "Kişiler ve gelişimleri",
    metin:
      "Katılımcı listesi burada. Kişileri yan yana karşılaştırabilirsiniz.",
  },
  {
    hedef: "Yazılım Programı",
    baslik: "Yazılım Programı",
    metin:
      "Program planı, ilerlemesi, sonucu, ekip özeti ve değerlendirme sonuçları burada.",
  },
  {
    hedef: "ekran-turu",
    baslik: "Her ekranın kendi turu",
    metin:
      "Bir ekranda ne nerede, hangi düğme ne yapıyor görmek için o ekranda soru işaretine basın.",
  },
  {
    hedef: "uyarilar",
    baslik: "Uyarılar",
    metin:
      "Dikkat gerektiren durumlar zilde toplanır. Üzerindeki sayı, bakmadığınız uyarıları gösterir.",
  },
  {
    hedef: "hesap",
    baslik: "Hesabınız ve ayarlar",
    metin:
      "Ayarlar, renk teması ve çıkış burada. Bu turu yeniden görmek için Ayarlar'da Yardım bölümünü açın.",
  },
] as const satisfies readonly Adim[];

/** Işığın hedefin çevresinde bıraktığı pay. */
export const PAY = 10;
/** Işık ile balon arası (ok bu aralıkta). */
const ARALIK = 14;
/** Balonun ekran kenarına en az uzaklığı. */
const KENAR = 12;
/** Okun yarısı ve balon köşesine en az uzaklığı. */
const OK_YARISI = 6;
const OK_KENARI = 20;

export interface Kutu {
  sol: number;
  ust: number;
  en: number;
  boy: number;
}
export interface Boyut {
  en: number;
  boy: number;
}

const sinirla = (deger: number, enAz: number, enCok: number) =>
  Math.max(enAz, Math.min(deger, Math.max(enAz, enCok)));

/**
 * Işığın yeri: hedef ve payı, ekranın içinde. Uzun hedefin (tablo, kart) üst
 * kısmı aydınlatılır ki balon üstüne binmesin, altına sığsın.
 */
export function isikYeri(hedef: Kutu, balon: Boyut, ekran: Boyut): Kutu {
  const sol = Math.max(hedef.sol - PAY, 0);
  const ust = hedef.ust - PAY;
  const en = Math.min(hedef.sol + hedef.en + PAY, ekran.en) - sol;
  const boy = hedef.boy + 2 * PAY;
  const yandaYer = sol + en + ARALIK + balon.en + KENAR <= ekran.en;
  const usteSigar = ust - ARALIK - balon.boy >= KENAR;
  const altaKalan = ekran.boy - KENAR - balon.boy - ARALIK - ust;
  if (yandaYer) return { sol, ust, en, boy: Math.min(boy, ekran.boy - ust) };
  if (boy <= altaKalan) return { sol, ust, en, boy };
  if (usteSigar) return { sol, ust, en, boy: Math.min(boy, ekran.boy - ust) };
  return { sol, ust, en, boy: Math.max(altaKalan, 4 * PAY) };
}

/**
 * Balonun yeri: dar hedefin (yan menü) sağına, sığmazsa altına, o da
 * sığmazsa üstüne. Ekranın içinde kalır; ok hedefin ortasını gösterir.
 * `ok` balonun sol üst köşesine göredir.
 */
export function balonYeri(isik: Kutu, balon: Boyut, ekran: Boyut) {
  const ortaX = isik.sol + isik.en / 2;
  const ortaY = isik.ust + isik.boy / 2;
  const sag = isik.sol + isik.en + ARALIK;

  if (sag + balon.en + KENAR <= ekran.en) {
    const ust = sinirla(
      ortaY - balon.boy / 2,
      KENAR,
      ekran.boy - balon.boy - KENAR,
    );
    return {
      taraf: "sag" as const,
      sol: sag,
      ust,
      ok: {
        sol: -OK_YARISI,
        ust: sinirla(ortaY - ust, OK_KENARI, balon.boy - OK_KENARI) - OK_YARISI,
      },
    };
  }

  const sol = sinirla(ortaX - balon.en / 2, KENAR, ekran.en - balon.en - KENAR);
  const okSol =
    sinirla(ortaX - sol, OK_KENARI, balon.en - OK_KENARI) - OK_YARISI;
  const alt = isik.ust + isik.boy + ARALIK;
  if (alt + balon.boy + KENAR <= ekran.boy) {
    return {
      taraf: "alt" as const,
      sol,
      ust: alt,
      ok: { sol: okSol, ust: -OK_YARISI },
    };
  }
  return {
    taraf: "ust" as const,
    sol,
    ust: Math.max(KENAR, isik.ust - ARALIK - balon.boy),
    ok: { sol: okSol, ust: balon.boy - OK_YARISI },
  };
}

// Tur görüldü mü: bu tarayıcıda, çıkış yapılana kadar tutulur; sunucuya
// yazılmaz. Her çıkıştan sonraki girişte tur yeniden gelir (Selçuk, 23 Aralık).
const GORULDU_ANAHTARI = "pizle-tur-goruldu";

export function turGoruldu(): boolean {
  try {
    return localStorage.getItem(GORULDU_ANAHTARI) !== null;
  } catch {
    // Depolama kapalıysa her sayfada yeniden açılmasın.
    return true;
  }
}

/** Çıkışta çağrılır: sonraki girişte tur yeniden açılır. */
export function turuSifirla(): void {
  try {
    localStorage.removeItem(GORULDU_ANAHTARI);
  } catch {
    // Depolama kapalı: tur zaten kendiliğinden açılmıyor.
  }
}

export function turuGorulduYap(): void {
  try {
    localStorage.setItem(GORULDU_ANAHTARI, "1");
  } catch {
    // Depolama kapalı: tur zaten kendiliğinden açılmıyor.
  }
}
