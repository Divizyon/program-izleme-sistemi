/**
 * Açılışta seçili nokta: verisi olan son nokta. Süren haftada henüz etkinlik
 * yoksa ya da program bittiyse kart "—" ile açılmaz. Hiç veri yoksa son nokta.
 */
export function sonVeriliNokta(oranlar: readonly (number | null)[]): number {
  for (let i = oranlar.length - 1; i >= 0; i--)
    if (oranlar[i] !== null) return i;
  return oranlar.length - 1;
}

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
