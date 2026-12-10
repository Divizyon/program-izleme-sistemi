// İlk ve güncel plan · T-44.1
//
// US-44: Direktör, sprint başındaki planla bugünkü planı karşılaştırıp hangi
// kartların teslim tarihinin değiştiğini görmek ister.
// Kuralın yazılı hali docs/kurallar/ilk-guncel-plan.md'de.
//
// Özet:
//   - İlk plan tarihi: sprint başı plan kaydındaki teslim tarihi
//     (sprint_start_plan_tasks.first_due_date, T-41.1). Kayıt değişmez.
//   - Güncel plan tarihi: kartın bugünkü bitiş günü (izleme.tasks.due_date).
//   - Değişen: ilk tarih ile güncel tarih farklı (biri boşken diğeri doluysa
//     da değişmiş sayılır).
//   - ClickUp'ta silinen / arşivlenen kart (aktif değil) değişmiş sayılmaz;
//     "Kart ClickUp'ta yok" diye gösterilir.
//   - Yalnızca epic etiketli kartlar, plan ekranındaki gibi epic'e gruplu
//     (lib/plan-epicleri.ts).
//   - Değişikliğin zamanı gösterilmez: ekran görev geçmişini okumaz
//     (9 Aralık 20:29 istenenler; Selçuk, 10 Aralık).

import { kartinEpigi } from "./plan-epicleri";
import type { SprintBaslangicPlani } from "./sprint-baslangic-plani";

export interface IlkGuncelKart {
  id: string;
  ad: string;
  ekip: string | null;
  /** Sprint başındaki teslim günü; yoksa null. */
  ilkTarih: string | null;
  /** Bugünkü teslim günü; kart aktif değilse ya da tarih yoksa null. */
  guncelTarih: string | null;
  /** Kart ClickUp'ta silinmiş / arşivlenmiş (aktif kartlar arasında yok). */
  kartYok: boolean;
  degisti: boolean;
}

export interface IlkGuncelEpic {
  /** "pi-e2" gibi. */
  anahtar: string;
  kartlar: IlkGuncelKart[];
  kartSayisi: number;
  degisenSayisi: number;
  /** Kartların ilk tarihlerinin en geçi; hiçbirinde yoksa null. */
  enGecIlkTarih: string | null;
  /** Kartların güncel tarihlerinin en geçi; hiçbirinde yoksa null. */
  enGecGuncelTarih: string | null;
}

export interface IlkGuncelPlan {
  epicler: IlkGuncelEpic[];
  kartSayisi: number;
  degisenSayisi: number;
}

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

function enGec(a: string | null, b: string | null): string | null {
  if (a === null) return b;
  if (b === null) return a;
  return b > a ? b : a;
}

/**
 * Planı ilk ve güncel tarihlerle epic'lere göre gruplar.
 * @param guncelTarihler aktif kartların bugünkü bitiş günü (kart → gün ya da
 *   null). Haritada olmayan kart ClickUp'ta yok sayılır.
 */
export function ilkGuncelPlan(
  plan: SprintBaslangicPlani,
  etiketler: ReadonlyMap<string, readonly string[]>,
  guncelTarihler: ReadonlyMap<string, string | null>,
): IlkGuncelPlan {
  const gruplar = new Map<string, IlkGuncelEpic>();
  for (const kart of plan.epicler) {
    const ait = kartinEpigi(etiketler.get(kart.id) ?? []);
    if (ait === null) continue;
    const anahtar = `${ait.squad}-e${ait.epic}`;
    const kartYok = !guncelTarihler.has(kart.id);
    const guncelTarih = kartYok ? null : (guncelTarihler.get(kart.id) ?? null);
    const satir: IlkGuncelKart = {
      id: kart.id,
      ad: kart.ad,
      ekip: kart.ekip,
      ilkTarih: kart.ilkTeslimTarihi,
      guncelTarih,
      kartYok,
      degisti: !kartYok && kart.ilkTeslimTarihi !== guncelTarih,
    };
    const grup = gruplar.get(anahtar) ?? {
      anahtar,
      kartlar: [],
      kartSayisi: 0,
      degisenSayisi: 0,
      enGecIlkTarih: null,
      enGecGuncelTarih: null,
    };
    grup.kartlar.push(satir);
    grup.kartSayisi++;
    if (satir.degisti) grup.degisenSayisi++;
    grup.enGecIlkTarih = enGec(grup.enGecIlkTarih, satir.ilkTarih);
    grup.enGecGuncelTarih = enGec(grup.enGecGuncelTarih, satir.guncelTarih);
    gruplar.set(anahtar, grup);
  }

  const epicler = [...gruplar.values()];
  for (const g of epicler) {
    // Değişenler üstte; sonra ilk tarihe, sonra ada göre.
    g.kartlar.sort(
      (a, b) =>
        Number(b.degisti) - Number(a.degisti) ||
        (a.ilkTarih ?? "9999").localeCompare(b.ilkTarih ?? "9999") ||
        tr(a.ad, b.ad),
    );
  }
  epicler.sort((a, b) => {
    const [sa, ea] = a.anahtar.split("-e");
    const [sb, eb] = b.anahtar.split("-e");
    return tr(sa, sb) || Number(ea) - Number(eb);
  });
  return {
    epicler,
    kartSayisi: epicler.reduce((t, g) => t + g.kartSayisi, 0),
    degisenSayisi: epicler.reduce((t, g) => t + g.degisenSayisi, 0),
  };
}
