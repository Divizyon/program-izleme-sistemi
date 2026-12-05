// Girişten sonra dönülecek adres (proxy.ts "sonra" parametresine yazar).
// Yalnızca bu uygulamanın içindeki bir yol kabul edilir; başka siteye
// yönlendirme (açık yönlendirme) olmasın diye diğer her değer "/" olur.

export function donusAdresi(deger: unknown): string {
  if (typeof deger !== "string") return "/";
  if (!deger.startsWith("/") || deger.startsWith("//")) return "/";
  if (deger.includes("\\") || /[\u0000-\u001f]/.test(deger)) return "/";
  if (deger === "/giris" || deger.startsWith("/giris?")) return "/";
  return deger;
}
