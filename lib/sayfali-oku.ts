// Sayfalı okuma · PostgREST tek istekte en fazla 1000 satır döner; fazlası
// sessizce kesilir. Bütün satırlar gerekiyorsa sorgu `range` ile sayfa sayfa
// okunur: sayfa dolu geldikçe devam edilir, eksik gelince durulur.
//
// Sıralama kesin olmalı (çağıran `order` ile benzersiz bir sıra verir); yoksa
// sayfalar arasında satır atlanabilir ya da tekrar edebilir.

export const SAYFA_BOYU = 1000;

export type SayfaSonucu<T, E> = PromiseLike<{
  data: T[] | null;
  error: E | null;
}>;

/**
 * Bütün sayfaları okur. sayfaGetir(bas, son) iki uç dahil satır aralığını
 * döndürür (PostgREST `range`). İlk hatada durur ve hatayı döndürür.
 */
export async function sayfaliOku<T, E>(
  sayfaGetir: (bas: number, son: number) => SayfaSonucu<T, E>,
  boy: number = SAYFA_BOYU,
): Promise<{ satirlar: T[]; hata: null } | { satirlar: null; hata: E }> {
  if (!Number.isInteger(boy) || boy < 1) {
    throw new RangeError(`Sayfa boyu pozitif tam sayı olmalı: ${boy}`);
  }
  const satirlar: T[] = [];
  for (let bas = 0; ; bas += boy) {
    const { data, error } = await sayfaGetir(bas, bas + boy - 1);
    if (error) return { satirlar: null, hata: error };
    const sayfa = data ?? [];
    satirlar.push(...sayfa);
    if (sayfa.length < boy) return { satirlar, hata: null };
  }
}
