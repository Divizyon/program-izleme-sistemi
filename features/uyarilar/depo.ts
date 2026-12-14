import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { sayfaliOku } from "@/lib/sayfali-oku";
import { servisIstemcisi } from "@/lib/supabase/servis";

import type { UyariVerisi } from "./erisim";
import {
  CALISMA_KOLONLARI,
  hesaplamaOlustur,
  TUR_KOLONLARI,
  turOlustur,
  UYARI_KOLONLARI,
  uyariOlustur,
  type Uyari,
  type UyariTuru,
} from "./liste";

// Uyarılar sayfasının okumaları (E7-T04). Tablolar divizyon-veri#259'da
// (E7-T01): izleme.alerts, alert_types, alert_runs. RLS açık ve istemciye
// yetki yok; yalnızca service_role okur (K4). Okumadan önce kişinin izni
// lib/supabase/uyari-sayisi-deposu.ts · uyariIzniVar ile kontrol edilir.
//
// Tablolar henüz database.types.ts'te yok (migration dev'e uygulanınca
// yeniden üretilecek); o zamana kadar satırlar liste.ts'te Zod ile
// doğrulanır (lib/supabase/gelisim-deposu.ts ile aynı yol).

function izleme(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema("izleme");
}

async function uyarilariOku(): Promise<Uyari[] | null> {
  const { satirlar, hata } = await sayfaliOku((bas, son) =>
    izleme()
      .from("alerts")
      .select(UYARI_KOLONLARI.join(", "))
      .order("id", { ascending: true })
      .range(bas, son),
  );
  if (hata) return null;
  return satirlar.map(uyariOlustur).filter((u): u is Uyari => u !== null);
}

async function turleriOku(): Promise<UyariTuru[] | null> {
  const { data, error } = await izleme()
    .from("alert_types")
    .select(TUR_KOLONLARI.join(", "))
    .order("name", { ascending: true });
  if (error || !data) return null;
  return (data as unknown[])
    .map(turOlustur)
    .filter((t): t is UyariTuru => t !== null);
}

async function sonHesaplamayiOku() {
  const { data, error } = await izleme()
    .from("alert_runs")
    .select(CALISMA_KOLONLARI.join(", "))
    .order("ran_at", { ascending: false })
    .limit(1);
  if (error || !data) return { hata: true as const };
  const ilk = (data as unknown[])[0];
  return {
    hata: false as const,
    hesaplama: ilk ? hesaplamaOlustur(ilk) : null,
  };
}

/**
 * Türün son başarılı hesaplaması: türün kuralının çağrıldığı ve hata
 * vermediği en yeni çalışma (uyari-bicimi.md · Hesaplama, 5. adım).
 */
async function sonBasariliOku(tur: string): Promise<Date | null> {
  const { data, error } = await izleme()
    .from("alert_runs")
    .select("ran_at")
    .contains("checked_types", [tur])
    .not("failed_types", "cs", `{${tur}}`)
    .order("ran_at", { ascending: false })
    .limit(1);
  if (error || !data) throw new Error("Son başarılı hesaplama okunamadı.");
  const ilk = (data as { ran_at: string }[])[0];
  return ilk ? new Date(ilk.ran_at) : null;
}

/** Uyarılar sayfasının verisi; okunamazsa null. İzin çağırandan önce kontrol edilir. */
export async function uyariVerisiniOku(): Promise<UyariVerisi | null> {
  const [uyarilar, turler, son] = await Promise.all([
    uyarilariOku(),
    turleriOku(),
    sonHesaplamayiOku(),
  ]);
  if (uyarilar === null || turler === null || son.hata) return null;

  const hatalilar = son.hesaplama?.hataliTurler ?? [];
  // Hata veren tür yoksa (olağan durum) ek okuma yapılmaz.
  const zamanlar = await Promise.all(hatalilar.map(sonBasariliOku)).catch(
    () => null,
  );
  if (zamanlar === null) return null;

  return {
    uyarilar,
    turler,
    sonHesaplama: son.hesaplama,
    sonBasarili: new Map(hatalilar.map((t, i) => [t, zamanlar[i] ?? null])),
  };
}
