import { z } from "zod";

// Dışarıdan gelen kayıtların (manuel giriş, CSV, ileride diğer kaynaklar)
// ortak doğrulama kuralları ve sabit hata kodları. Bir kaynağın şeması bu
// dosyadaki kurallarla kurulur; böylece aynı hata her kaynakta aynı kodla döner.
// Kodların yazılı hali: docs/kurallar/hata-kodlari.md
//
// Örnek:
//   const sema = z.object({ katilimci_id: kimlik(), program_gunu: tarih() });
//   dogrula(sema, { program_gunu: "2026-02-30" })
//   → { basarili: false, hatalar: [
//        { alan: "katilimci_id", kod: "E01", mesaj: "Zorunlu alan eksik" },
//        { alan: "program_gunu", kod: "E03", mesaj: "Takvimde olmayan tarih" } ] }

/** Sabit hata kodları. Kodlar değişmez; yeni hata yeni kod alır. */
export const HATA_KODLARI = {
  E01: "Zorunlu alan eksik",
  E02: "Alanın biçimi hatalı",
  E03: "Takvimde olmayan tarih",
  E04: "İzin verilmeyen değer",
  E05: "Desteklenmeyen şema sürümü",
  E06: "Satırın sütun sayısı başlıkla uyuşmuyor",
  E07: "Başlıkta zorunlu sütun eksik",
  E08: "Dosya okunamadı",
  E09: "Görev kimliği eksik",
  E10: "Görev adı eksik",
  E11: "Aynı katılımcı ve gün dosyada birden fazla",
  E12: "Katılımcı bulunamadı",
  E13: "Etkinlik bulunamadı",
  E14: "Etkinlik türü katılıma uygun değil",
} as const;

export type HataKodu = keyof typeof HATA_KODLARI;

export type DogrulamaHatasi = {
  /** Hatalı alanın yolu, ör. "program_gunu". Kaydın tamamı için boş metin. */
  alan: string;
  kod: HataKodu;
  mesaj: string;
};

export type DogrulamaSonucu<T> =
  { basarili: true; veri: T } | { basarili: false; hatalar: DogrulamaHatasi[] };

// Alan hiç yoksa eksik kodu (varsayılan E01), varsa ama türü ya da değeri
// uymuyorsa verilen kod.
const eksikYaDa =
  (kod: HataKodu, eksikKodu: HataKodu = "E01") =>
  (sorun: { input?: unknown }): HataKodu =>
    sorun.input === undefined ? eksikKodu : kod;

// CSV ve formlardan boş alan "" ya da yalnızca boşluk olarak gelir; bunları
// eksik say ki E01 dönsün. Diğer metinlerin baştaki ve sondaki boşluğu atılır.
function bosuEksikSay(deger: unknown): unknown {
  if (typeof deger !== "string") return deger;
  const kirpilmis = deger.trim();
  return kirpilmis === "" ? undefined : kirpilmis;
}

const TARIH_BICIMI = /^\d{4}-\d{2}-\d{2}$/;

function takvimdeVar(deger: string): boolean {
  const [yil, ay, gun] = deger.split("-").map(Number);
  const an = new Date(Date.UTC(yil, ay - 1, gun));
  return (
    an.getUTCFullYear() === yil &&
    an.getUTCMonth() === ay - 1 &&
    an.getUTCDate() === gun
  );
}

/**
 * Boş olmayan metin. Eksik ya da boşsa E01 (ya da verilen eksik kodu),
 * metin değilse E02.
 */
export function zorunluMetin(eksikKodu: HataKodu = "E01") {
  return z.preprocess(
    bosuEksikSay,
    z.string({ error: eksikYaDa("E02", eksikKodu) }),
  );
}

/**
 * Pozitif tam sayı kimlik (ör. ortak.events.id). Sayıya çevrilir.
 * Eksikse E01, pozitif tam sayı değilse E02.
 */
export function tamSayiKimlik() {
  return z.preprocess(
    bosuEksikSay,
    z
      .string({ error: eksikYaDa("E02") })
      .regex(/^[1-9]\d{0,14}$/, { error: "E02" })
      .transform(Number),
  );
}

/** UUID biçiminde kimlik. Eksikse E01, UUID değilse E02. */
export function kimlik() {
  return z.preprocess(bosuEksikSay, z.uuid({ error: eksikYaDa("E02") }));
}

/**
 * YYYY-AA-GG biçiminde takvim günü (saat ve saat dilimi yok).
 * Eksikse E01, biçim uymuyorsa E02, takvimde yoksa (ör. 2026-02-30) E03.
 */
export function tarih() {
  return z.preprocess(bosuEksikSay, takvimGunu());
}

const takvimGunu = () =>
  z
    .string({ error: eksikYaDa("E02") })
    .regex(TARIH_BICIMI, { error: "E02", abort: true })
    .refine(takvimdeVar, { error: "E03" });

// Excel'in Türkçe tarihi: gün.ay.yıl ya da gün/ay/yıl; gün ve ay bir ya da iki
// hane, yıl dört hane. Ayırıcı iki yerde aynı olmalı.
const GUN_AY_YIL_BICIMI = /^(\d{1,2})([./])(\d{1,2})\2(\d{4})$/;

function gunAyYiliCevir(deger: unknown): unknown {
  if (typeof deger !== "string") return deger;
  const parca = GUN_AY_YIL_BICIMI.exec(deger);
  if (!parca) return deger;
  const [, gun, , ay, yil] = parca;
  return `${yil}-${ay.padStart(2, "0")}-${gun.padStart(2, "0")}`;
}

/**
 * CSV'deki takvim günü. YYYY-AA-GG'ye ek olarak Excel'in Türkçe biçimlerini de
 * kabul eder ve YYYY-AA-GG'ye çevirir: 05.12.2026, 5.12.2026, 05/12/2026,
 * 5/12/2026. Noktalı ve eğik çizgili biçimler her zaman gün.ay.yıl okunur
 * (PO kararı, Sıla Ergezen, 5 Aralık). Hata kodları tarih() ile aynı:
 * eksikse E01, biçim tanınmıyorsa E02, takvimde yoksa (ör. 31.02.2026) E03.
 */
export function csvTarihi() {
  return z.preprocess(
    (deger) => gunAyYiliCevir(bosuEksikSay(deger)),
    takvimGunu(),
  );
}

/**
 * Yalnızca verilen değerlerden biri (durum, kaynak gibi sözlük alanları).
 * Eksikse E01, listede yoksa E04. Büyük/küçük harf farkı hata sayılır.
 */
export function izinliDeger<const T extends readonly [string, ...string[]]>(
  degerler: T,
) {
  return z.preprocess(
    bosuEksikSay,
    z.enum(degerler, { error: eksikYaDa("E04") }),
  );
}

/** Kaydın şema sürümü. Eksikse E01, desteklenenler arasında değilse E05. */
export function semaSurumu<const T extends readonly [string, ...string[]]>(
  desteklenenler: T,
) {
  return z.preprocess(
    bosuEksikSay,
    z.enum(desteklenenler, { error: eksikYaDa("E05") }),
  );
}

function hataKoduMu(deger: string): deger is HataKodu {
  return Object.hasOwn(HATA_KODLARI, deger);
}

/**
 * Girdiyi şemaya göre doğrular. Hata varsa hepsini birden, alan ve sabit
 * kodla döner; ilk hatada durmaz (CSV hata raporu bütün satırı göstersin diye).
 */
export function dogrula<S extends z.ZodType>(
  sema: S,
  girdi: unknown,
): DogrulamaSonucu<z.infer<S>> {
  const sonuc = sema.safeParse(girdi);
  if (sonuc.success) return { basarili: true, veri: sonuc.data };

  const hatalar = sonuc.error.issues.map((sorun): DogrulamaHatasi => {
    // Bu dosyadaki kurallar mesaja kodu yazar. Kodsuz bir sorun (ör. kaydın
    // nesne olmaması) biçim hatası sayılır.
    const kod = hataKoduMu(sorun.message) ? sorun.message : "E02";
    return { alan: sorun.path.join("."), kod, mesaj: HATA_KODLARI[kod] };
  });
  return { basarili: false, hatalar };
}

/**
 * ClickUp API'den gelen görev (T-11.1). Aktarım her görevi kaydetmeden önce
 * bu şemayla kontrol eder. Kimliği eksik görev E09, adı eksik görev E10 alır;
 * ikisi de yoksa iki hata birlikte döner. Kimlik ya da ad metin değilse E02.
 * Görevin diğer alanları olduğu gibi korunur.
 */
export const clickupGorevSemasi = z.looseObject({
  id: zorunluMetin("E09"),
  name: zorunluMetin("E10"),
});
