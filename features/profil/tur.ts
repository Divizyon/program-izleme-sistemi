// Tanıtım turu · 207. Adımlar ve balonun yeri (saf hesap; görünüm
// TanitimTuru.tsx'te). Hedefler bütün panel sayfalarında duran kabuk
// öğeleridir, `data-tur` ile işaretlenir; menü gruplarında değer grubun adıdır.

export const ADIMLAR = [
  {
    hedef: "menu",
    baslik: "Bütün ekranlar burada",
    metin:
      "Özet, katılımcılar, etkinlikler, sprint, ürünler, raporlar ve talepler bu menüde. Sayfa seçince menü daralır, üstteki üç çizgiyle yeniden açılır.",
  },
  {
    hedef: "Katılımcılar",
    baslik: "Kişiler ve gelişimleri",
    metin:
      "Katılım, katılımcı listesi ve 360° değerlendirme sonuçları burada. Katılımcı listesinde kişileri yan yana karşılaştırabilirsiniz.",
  },
  {
    hedef: "Sprint",
    baslik: "Sprint takibi",
    metin: "Sprint planı, ilerlemesi, sonucu ve ekip özeti burada.",
  },
  {
    hedef: "uyarilar",
    baslik: "Uyarılar",
    metin:
      "Dikkat gerektiren durumlar zilde toplanır. Üzerindeki sayı, bakmadığınız uyarıları gösterir.",
  },
  {
    hedef: "tema",
    baslik: "Gündüz ve Gece",
    metin:
      "Görünümü buradan değiştirebilirsiniz. Seçiminiz bu tarayıcıda saklanır.",
  },
  {
    hedef: "hesap",
    baslik: "Hesabınız ve ayarlar",
    metin:
      "Profil, ayarlar ve çıkış burada. Bu turu yeniden görmek için Ayarlar'da Yardım bölümünü açın.",
  },
] as const;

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

// Tur görüldü mü: bu tarayıcıda tutulur, sunucuya yazılmaz.
const GORULDU_ANAHTARI = "pizle-tur-goruldu";

export function turGoruldu(): boolean {
  try {
    return localStorage.getItem(GORULDU_ANAHTARI) !== null;
  } catch {
    // Depolama kapalıysa her sayfada yeniden açılmasın.
    return true;
  }
}

export function turuGorulduYap(): void {
  try {
    localStorage.setItem(GORULDU_ANAHTARI, "1");
  } catch {
    // Depolama kapalı: tur zaten kendiliğinden açılmıyor.
  }
}
