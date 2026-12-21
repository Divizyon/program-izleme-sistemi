// Haftalık devam ekranının görünümü (T-34.1): ?gorunum=sprint.

/** Grafiğin bazı (T-34.1): haftalık (varsayılan) ya da sprint. */
export type DevamGorunumu = "hafta" | "sprint";

/** Adresteki ?gorunum= değerini okur; bilinmeyen değer haftalık sayılır. */
export function gorunumuOku(
  deger: string | string[] | undefined,
): DevamGorunumu {
  return deger === "sprint" ? "sprint" : "hafta";
}
