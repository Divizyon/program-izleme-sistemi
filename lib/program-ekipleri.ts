// Program ekipleri (Beyin, 20 Aralık): ortak.squads'ta uygulaması (app_id)
// olan squad'lar. app_id'si boş squad'lar (ör. 360'ın Demo ekipleri) ve
// onların üyelikleri ekranlara girmez. Kural yalnız burada.

/** ortak.squads okumasında seçilecek kolonlar. */
export const PROGRAM_EKIBI_KOLONLARI = "id, name, app_id";

export function programEkipleri<T extends { app_id: string | null }>(
  squadlar: readonly T[],
): T[] {
  return squadlar.filter((s) => s.app_id !== null);
}

/** Yalnız program ekiplerindeki üyelikler. */
export function programUyelikleri<U extends { squad_id: number }>(
  uyelikler: readonly U[],
  ekipler: readonly { id: number }[],
): U[] {
  const kimlikler = new Set(ekipler.map((e) => e.id));
  return uyelikler.filter((u) => kimlikler.has(u.squad_id));
}

/** Program ekiplerinden birinde üyeliği olan kullanıcılar. */
export function programUyesiKimlikleri(
  squadlar: readonly { id: number; app_id: string | null }[],
  uyelikler: readonly { squad_id: number; user_id: string }[],
): Set<string> {
  return new Set(
    programUyelikleri(uyelikler, programEkipleri(squadlar)).map(
      (u) => u.user_id,
    ),
  );
}
