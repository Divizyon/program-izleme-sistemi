import { cache } from "react";

/** Veritabanı okuması bu sürede bitmezse kesilir (22 Aralık kesintisi). */
export const OKUMA_SURESI_MS = 15_000;

/** Yalnız okuyan veritabanı fonksiyonları; öteki rpc çağrıları yazma sayılır. */
const OKUYAN_RPC =
  /\/rpc\/(has_permission$|ekran_kabugu$|degerlendirme_ekrani$|talep_ekrani$|gunluk_|marketplace_|luma_)/;

/**
 * Bu sayfa çizimindeki okumalar (React cache: istek başına bir Map).
 * Çizim dışında (Server Action, test) her çağrı yeni Map alır; birleştirme
 * olmaz.
 */
const istektekiOkumalar = cache(() => new Map<string, Promise<Response>>());

/** Kişi verisi içermeyen, uygulamanın yalnız okuduğu ortak listeler. */
const ORTAK_LISTE = /\/rest\/v1\/(iterations|sprints|squads|events)$/;

/** Ortak listelerin sunucu belleğinde kalma süresi. */
export const LISTE_SURESI_MS = 60_000;

/** Yanıt gövdesi metin olarak durur; anahtarda oturum jetonu vardır. */
const listeler = new Map<
  string,
  { bitis: number; metin: string; durum: number; basliklar: Headers }
>();

/**
 * Supabase istemcilerinin fetch'i. Yalnız veri isteklerine (/rest/v1/)
 * uygulanır; dosya yükleme ve oturum istekleri olduğu gibi gider.
 *
 * - Süre dolunca istek iptal edilir.
 * - Aynı çizimde aynı okuma (adres, gövde ve başlıklar aynı) veritabanına bir
 *   kez gider. Başlıklarda oturum jetonu olduğu için kullanıcılar karışmaz.
 *   Araya yazma girerse sonraki okuma yeniden gider.
 * - Takvim ve ekip listeleri (ORTAK_LISTE) sayfalar arasında da 1 dakika
 *   saklanır, aynı oturum jetonuyla. Rol, izin ve kişi verisi saklanmaz.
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
  const liste = yontem === "GET" && ORTAK_LISTE.test(new URL(adres).pathname);
  let yanit = okumalar.get(anahtar);
  if (!yanit) {
    yanit = liste
      ? listeyiOku(anahtar, girdi, secenekler)
      : kes(girdi, secenekler);
    okumalar.set(anahtar, yanit);
  }
  try {
    return (await yanit).clone();
  } catch (hata) {
    okumalar.delete(anahtar);
    throw hata;
  }
};

/** Bellekteki liste geçerliyse o, değilse yeni okuma; yalnız başarılı yanıt saklanır. */
async function listeyiOku(
  anahtar: string,
  girdi: Parameters<typeof fetch>[0],
  secenekler: RequestInit | undefined,
): Promise<Response> {
  const simdi = performance.now();
  for (const [k, l] of listeler) if (l.bitis <= simdi) listeler.delete(k);
  let l = listeler.get(anahtar);
  if (!l) {
    const yanit = await kes(girdi, secenekler);
    if (!yanit.ok) return yanit;
    l = {
      bitis: simdi + LISTE_SURESI_MS,
      metin: await yanit.text(),
      durum: yanit.status,
      basliklar: yanit.headers,
    };
    listeler.set(anahtar, l);
  }
  return new Response(l.metin, { status: l.durum, headers: l.basliklar });
}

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
