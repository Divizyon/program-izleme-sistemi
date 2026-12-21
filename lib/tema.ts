// Gündüz / Gece modu (DESIGN_RULES §11, T-0.11).
//
// Varsayılan mod Gündüz. Seçim tarayıcıda localStorage'da saklanır ve
// <html data-mode="…"> ile uygulanır. Sayfa çizilmeden önce çalışan satır içi
// betik (MOD_BETIGI, app/layout.tsx) kayıtlı modu uygular; böylece ilk
// yüklemede Gündüz'den Gece'ye yanıp sönme olmaz.

export const MODLAR = ["gunduz", "gece"] as const;
export type Mod = (typeof MODLAR)[number];

export const VARSAYILAN_MOD: Mod = "gunduz";

/** localStorage anahtarı. */
export const MOD_ANAHTARI = "divizyon-mod";

export function modMu(deger: unknown): deger is Mod {
  return (
    typeof deger === "string" && (MODLAR as readonly string[]).includes(deger)
  );
}

export function digerMod(mod: Mod): Mod {
  return mod === "gece" ? "gunduz" : "gece";
}

/**
 * <head>'de çalışan betik: kayıtlı mod geçerliyse <html>'e yazar. localStorage
 * kapalıysa (gizli pencere vb.) varsayılan mod kalır.
 */
export const MOD_BETIGI = `(function(){try{var m=localStorage.getItem(${JSON.stringify(
  MOD_ANAHTARI,
)});if(m===${JSON.stringify("gece")}||m===${JSON.stringify(
  "gunduz",
)})document.documentElement.setAttribute("data-mode",m)}catch(e){}})()`;
