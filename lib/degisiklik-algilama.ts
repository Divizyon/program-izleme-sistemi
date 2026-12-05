// ClickUp görev aktarımında değişiklik algılama (T-10.3). Aktarım ClickUp'tan
// gelen görevlerin `date_updated` değerini tabloda saklanan
// `kaynak_guncellenme` ile karşılaştırır ve yalnızca değişen görevleri upsert
// eder. Değişmeyen görevin satırına dokunulmaz; `updated_at` aynı kalır.
//
// Kurallar:
//   - Tabloda hiç olmayan görev yenidir → upsert edilir.
//   - `date_updated` saklanan değerden sonraysa görev değişmiştir → upsert.
//   - Eşit ya da daha eskiyse görev değişmemiştir → atlanır.
//   - İki taraftan biri okunamıyorsa (eksik ya da bozuk tarih) emin
//     olunamaz; görev güvenli tarafta kalmak için upsert edilir.
//
// ClickUp `date_updated`'i milisaniye cinsinden metin olarak verir
// ("1796401642311"); `kaynak_guncellenme` timestamptz olarak saklanır.

export type ClickupZamani = string | number | null | undefined;
export type SaklananZaman = string | Date | null | undefined;

export type GuncellenmeBilgisiOlanGorev = {
  id: string;
  date_updated?: ClickupZamani;
};

/** ClickUp zamanını milisaniyeye çevirir; okunamazsa null. */
function clickupMs(deger: ClickupZamani): number | null {
  if (deger === null || deger === undefined || deger === "") return null;
  const ms = typeof deger === "number" ? deger : Number(deger);
  return Number.isFinite(ms) ? ms : null;
}

/** Saklanan zamanı milisaniyeye çevirir; okunamazsa null. */
function saklananMs(deger: SaklananZaman): number | null {
  if (deger === null || deger === undefined || deger === "") return null;
  const ms = (deger instanceof Date ? deger : new Date(deger)).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/**
 * ClickUp `date_updated` değerini `kaynak_guncellenme` kolonuna yazılacak
 * ISO zamanına (UTC) çevirir. Okunamazsa null.
 */
export function kaynakGuncellenme(dateUpdated: ClickupZamani): string | null {
  const ms = clickupMs(dateUpdated);
  return ms === null ? null : new Date(ms).toISOString();
}

/** Görev, saklanan sürüme göre değişmiş (ya da yeni) mi? */
export function gorevDegistiMi(
  dateUpdated: ClickupZamani,
  saklanan: SaklananZaman,
): boolean {
  const yeni = clickupMs(dateUpdated);
  const eski = saklananMs(saklanan);
  if (yeni === null || eski === null) return true;
  return yeni > eski;
}

/**
 * Upsert edilmesi gereken görevleri döner: yeni olanlar ve değişenler.
 * `saklananlar` görev kimliğinden tablodaki `kaynak_guncellenme`'ye eşlemedir.
 * Görevlerin sırası korunur.
 */
export function degisenGorevler<T extends GuncellenmeBilgisiOlanGorev>(
  gorevler: readonly T[],
  saklananlar: ReadonlyMap<string, SaklananZaman>,
): T[] {
  return gorevler.filter(
    (g) =>
      !saklananlar.has(g.id) ||
      gorevDegistiMi(g.date_updated, saklananlar.get(g.id)),
  );
}
