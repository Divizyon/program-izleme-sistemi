/** Veritabanı okuması bu sürede bitmezse kesilir (22 Aralık kesintisi). */
export const OKUMA_SURESI_MS = 15_000;

/**
 * Supabase istemcilerinin fetch'i: veri istekleri (/rest/v1/) süre dolunca
 * iptal edilir; dosya yükleme ve oturum istekleri sınırsız kalır.
 *
 * AbortSignal.timeout kullanılmaz: verdiği TimeoutError'ı postgrest-js 3 kez
 * yeniden dener, yavaş veritabanına yük bindirir. AbortError denenmez.
 */
export const sureliFetch: typeof fetch = async (girdi, secenekler) => {
  const adres = girdi instanceof Request ? girdi.url : String(girdi);
  if (!adres.includes("/rest/v1/")) return fetch(girdi, secenekler);
  const kesici = new AbortController();
  const sayac = setTimeout(() => kesici.abort(), OKUMA_SURESI_MS);
  // Sayaç yanıt gövdesi okunurken de işler; süreci açık tutmaz.
  sayac.unref?.();
  const signal = secenekler?.signal
    ? AbortSignal.any([secenekler.signal, kesici.signal])
    : kesici.signal;
  return fetch(girdi, { ...secenekler, signal });
};
