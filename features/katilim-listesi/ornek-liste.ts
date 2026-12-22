import {
  ORNEK_PROGRAMLAR,
  ornekEkipler,
  yuzdelik,
} from "@/lib/ornek-program-verisi";

import {
  sprintDurumu,
  type TumListeKisisi,
  type TumListeModeli,
} from "./tum-liste";
import {
  PROFIL_EKSENLERI,
  type YetkinlikDonemi,
  type YetkinlikVerisi,
} from "./yetkinlik";

// ÖRNEK VERİ · Katılımcı listesinde Animasyon ve Yeni Medya programları
//
// Kişiler ve ekipler lib/ornek-program-verisi.ts'teki örnek ekiplerdir
// (Animasyon 50, Yeni Medya 60 kişi; dört ekip); Direktörlük Özeti ile aynı sayılar.
// Ad, oran, sprint ve 360 puanlarının hiçbiri gerçek değildir; adlar uydurma,
// değerler kişi kimliğinden sabit üretilir (her açılışta aynı). Ekranda örnek
// olduğu yazmaz (PO kararı, 22 Aralık: showcase); hiçbir yere kaydedilmez.
// Gerçek veri gelince bu dosya ve kullanıldığı iki yer (KatilimciTumListesiEkrani,
// liste-karsilastirma programi) silinir.

const ADLAR = [
  "Ada",
  "Arda",
  "Ayla",
  "Baran",
  "Begüm",
  "Can",
  "Defne",
  "Deniz",
  "Ece",
  "Efe",
  "Elif",
  "Emir",
  "Eylül",
  "Kaan",
  "Lara",
  "Mert",
  "Nehir",
  "Ozan",
  "Pelin",
  "Selin",
  "Sarp",
  "Tuna",
  "Umut",
  "Yağmur",
  "Zeynep",
] as const;
const SOYADLAR = [
  "Karaosmanoğlu",
  "Akdeniz",
  "Çelikbilek",
  "Demirtaşoğlu",
  "Erdemli",
  "Gökçeoğlu",
  "Hacıoğulları",
  "Işıkdoğan",
  "Karabulut",
  "Kocabıyık",
  "Nalbantoğlu",
  "Öztürkmen",
  "Peksertoğlu",
  "Sarıkaya",
  "Şahinkaya",
  "Taşdelen",
  "Uzunhasanoğlu",
  "Yıldırımoğlu",
  "Zeybekoğlu",
  "Bozkurtlar",
] as const;

/** Sırası verilen örnek kişinin uydurma adı ve soyadı; 110 kişide tekildir. */
export function ornekAd(sira: number): string {
  const soyad =
    SOYADLAR[(sira + Math.floor(sira / ADLAR.length) * 16) % SOYADLAR.length];
  return `${ADLAR[sira % ADLAR.length]} ${soyad}`;
}

/** Kişi ve anahtardan [en az, en çok] arası sabit sayı. */
function aralik(kisi: string, anahtar: string, enAz: number, enCok: number) {
  return enAz + (yuzdelik(`${anahtar}|${kisi}`) / 99) * (enCok - enAz);
}

/** Örnek programların kişileri; sprint adları gerçektir. */
export function ornekListeKisileri(
  sprintAdlari: readonly string[],
): TumListeKisisi[] {
  let sira = 0;
  return ORNEK_PROGRAMLAR.flatMap((program) =>
    ornekEkipler(program).flatMap((ekip) =>
      ekip.uyeler.map((id) => {
        const sprintler = sprintAdlari.map((ad) => {
          const oran = Math.round(aralik(id, `sprint|${ad}`, 35, 100));
          return { ad, oran, durum: sprintDurumu(oran) };
        });
        return {
          id,
          ad: ornekAd(sira++),
          ekip: ekip.ad,
          etkinlikOrani: aralik(id, "etkinlik", 55, 98),
          aktiflik: aralik(id, "aktiflik", 45, 97),
          sprintler,
          katildigiSprint: sprintler.filter(
            (s) => s.durum === "tam" || s.durum === "kismen",
          ).length,
          ortalamaDevam:
            sprintler.length === 0
              ? null
              : sprintler.reduce((t, s) => t + s.oran, 0) / sprintler.length,
        };
      }),
    ),
  );
}

/** Gerçek modele örnek programların kişileri ve ekipleri eklenir. */
export function ornekliModel(model: TumListeModeli): TumListeModeli {
  const ornekler = ornekListeKisileri(model.sprintAdlari);
  return {
    ...model,
    ekipler: [
      ...model.ekipler,
      ...ORNEK_PROGRAMLAR.flatMap((p) => ornekEkipler(p).map((e) => e.ad)),
    ],
    kisiler: [...model.kisiler, ...ornekler],
  };
}

/** Örnek kişilerin tek dönemlik 360 puanları (1–5; 2,5–4,8 arası). */
function ornekDonem(kisi: string, baslik: string): YetkinlikDonemi {
  return {
    id: "ornek-donem",
    baslik,
    guncellenme: "2026-12-01T00:00:00.000Z",
    yetkinlikler: [...PROFIL_EKSENLERI],
    puanlar: Object.fromEntries(
      PROFIL_EKSENLERI.map((ad) => [
        ad,
        Math.round(aralik(kisi, `360|${ad}`, 2.5, 4.8) * 10) / 10,
      ]),
    ),
  };
}

/**
 * 360 okunduysa örnek kişilerin puanları eklenir; izin yoksa ya da okuma
 * hatalıysa gerçek durum değişmez.
 */
export function ornekliYetkinlik(
  veri: YetkinlikVerisi,
  sprintAdlari: readonly string[],
): YetkinlikVerisi {
  if (veri.durum !== "tamam") return veri;
  const baslik = sprintAdlari.at(-1) ?? "Dönem 1";
  const ornekler = Object.fromEntries(
    ORNEK_PROGRAMLAR.flatMap((p) => ornekEkipler(p))
      .flatMap((e) => e.uyeler)
      .map((id) => [id, [ornekDonem(id, baslik)]]),
  );
  return { durum: "tamam", kisiler: { ...veri.kisiler, ...ornekler } };
}
