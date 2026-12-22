/** Verilen yatay konuma en yakın noktanın sırası; noktalar bas–son arasında eşit aralıklı. */
export function enYakinNokta(
  konum: number,
  adet: number,
  bas: number,
  son: number,
): number {
  if (adet <= 1) return 0;
  const sira = Math.round(((konum - bas) / (son - bas)) * (adet - 1));
  return Math.min(adet - 1, Math.max(0, sira));
}
