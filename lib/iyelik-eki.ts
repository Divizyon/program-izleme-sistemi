// Sayının okunuşuna göre iyelik eki: "%50'si", "%85'i", "%86,2'si".

const BIRLER = ["ı", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"] as const;
const ONLAR = ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"] as const;

/**
 * Yazıldığı gibi verilen sayının ("%86,2", "300") sonuna kesmeyle iyelik eki
 * koyar. Ek son okunan sözcüğe uyar: altmış → 'ı, yüz → 'ü, bin → 'i.
 */
export function iyelikli(sayi: string): string {
  const [tam, ondalik] = sayi.replace(/[^\d,]/g, "").split(",");
  const okunan = ondalik ? ondalik.replace(/^0+(?=\d)/, "") : tam;
  const birler = Number(okunan.at(-1) ?? 0);
  const onlar = Number(okunan.at(-2) ?? 0);
  const ek =
    birler > 0 || okunan.length < 2
      ? BIRLER[birler]
      : onlar > 0
        ? ONLAR[onlar]
        : okunan.at(-3) !== undefined && okunan.at(-3) !== "0"
          ? "ü"
          : "i";
  return `${sayi}'${ek}`;
}
