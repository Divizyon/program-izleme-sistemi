// Ayrıntı ekranlarındaki "Özete dön" bağlantısının adresi (E8-T10, IZL-US8.3.1).
//
// Adres `?geri=/ozet` ile taşınır. Adres kullanıcıdan geldiği için doğrulanmadan
// bağlantıya konursa açık yönlendirme olur (`?geri=https://kotu.example`).
// Bu yüzden yalnız uygulama içi yollar kabul edilir (TL Selçuk, 17 Aralık).
//
// Kabul: tek değer, "/" ile başlayan yol. Ret: dizi (tekrarlanan parametre),
// boş, "//" ile ya da "/\" ile başlayan (protokolsüz dış adres), herhangi bir
// ters eğik çizgi, boşluk ya da kontrol karakteri, şema içeren ("http:",
// "javascript:" vb.) ve çok uzun değer.

/** Adresteki parametre adı. */
export const GERI_PARAMETRESI = "geri";

const EN_FAZLA_UZUNLUK = 2000;

const YASAK_KARAKTER = /[\u0000- \u007f-\u009f\\]/;

export function guvenliGeriAdresi(
  deger: string | string[] | undefined,
): string | null {
  if (typeof deger !== "string") return null;
  if (deger === "" || deger.length > EN_FAZLA_UZUNLUK) return null;
  if (!deger.startsWith("/") || deger.startsWith("//")) return null;
  if (YASAK_KARAKTER.test(deger)) return null;
  // "/" ile başlayan değerde şema olamaz; yine de yol kısmında ":" ile biten
  // bir şema benzeri ("/x:y") zararsızdır, ama "/\t/" gibi gizlemeler yukarıda
  // elenir. Sorgu ve parçadan önceki kısımda "://" geçmesi de reddedilir.
  const yol = deger.split(/[?#]/, 1)[0];
  if (yol.includes("://")) return null;
  return deger;
}

/** Adresin sorgusuna `geri` ekler (varsa üzerine yazar); adres geçersizse dokunmaz. */
export function geriyiEkle(adres: string, geri: string): string {
  const [yolVeSorgu, parca] = adres.split("#");
  const [yol, sorgu = ""] = yolVeSorgu.split("?");
  const p = new URLSearchParams(sorgu);
  p.set(GERI_PARAMETRESI, geri);
  return `${yol}?${p.toString()}${parca !== undefined ? `#${parca}` : ""}`;
}
