import { cache } from "react";

/** Veritabanı okuması bu sürede bitmezse kesilir (22 Aralık kesintisi). */
export const OKUMA_SURESI_MS = 15_000;

/** Yalnız okuyan veritabanı fonksiyonları; öteki rpc çağrıları yazma sayılır. */
const OKUYAN_RPC = /\/rpc\/(has_permission$|gunluk_|marketplace_|luma_)/;

/**
 * Bu sayfa çizimindeki okumalar (React cache: istek başına bir Map).
 * Çizim dışında (Server Action, test) her çağrı yeni Map alır; birleştirme
 * olmaz.
 */
const istektekiOkumalar = cache(() => new Map<string, Promise<Response>>());

/**
 * Supabase istemcilerinin fetch'i. Yalnız veri isteklerine (/rest/v1/)
 * uygulanır; dosya yükleme ve oturum istekleri olduğu gibi gider.
 *
 * - Süre dolunca istek iptal edilir.
 * - Aynı çizimde aynı okuma (adres, gövde ve başlıklar aynı) veritabanına bir
 *   kez gider. Başlıklarda oturum jetonu olduğu için kullanıcılar karışmaz.
 *   Araya yazma girerse sonraki okuma yeniden gider.
 */
export const sureliFetch: typeof fetch = async (girdi, secenekler) => {
  const adres = girdi instanceof Request ? girdi.url : String(girdi);
  if (!adres.includes("/rest/v1/")) return fetch(girdi, secenekler);

  const okumalar = istektekiOkumalar();
  const yontem = secenekler?.method ?? "GET";
  const govde = secenekler?.body ?? "";
  const okuma =
    typeof govde === "string" &&
    (yontem === "GET" ||
      yontem === "HEAD" ||
      OKUYAN_RPC.test(new URL(adres).pathname));
  if (!okuma) {
    try {
      return await kes(girdi, secenekler);
    } finally {
      okumalar.clear();
    }
  }

  const anahtar = JSON.stringify([
    yontem,
    adres,
    govde,
    [...new Headers(secenekler?.headers)],
  ]);
  let yanit = okumalar.get(anahtar);
  if (!yanit) {
    yanit = kes(girdi, secenekler);
    okumalar.set(anahtar, yanit);
  }
  try {
    return (await yanit).clone();
  } catch (hata) {
    okumalar.delete(anahtar);
    throw hata;
  }
};

/**
 * AbortSignal.timeout kullanılmaz: verdiği TimeoutError'ı postgrest-js 3 kez
 * yeniden dener, yavaş veritabanına yük bindirir. AbortError denenmez.
 */
function kes(
  girdi: Parameters<typeof fetch>[0],
  secenekler: RequestInit | undefined,
): Promise<Response> {
  const kesici = new AbortController();
  const sayac = setTimeout(() => kesici.abort(), OKUMA_SURESI_MS);
  // Sayaç yanıt gövdesi okunurken de işler; süreci açık tutmaz.
  sayac.unref?.();
  const signal = secenekler?.signal
    ? AbortSignal.any([secenekler.signal, kesici.signal])
    : kesici.signal;
  return fetch(girdi, { ...secenekler, signal });
}
