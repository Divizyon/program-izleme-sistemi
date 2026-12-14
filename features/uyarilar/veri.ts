import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { uyarilariOku } from "@/lib/supabase/uyari-deposu";

import type { UyariOkumasi } from "./erisim";
import { uyariVerisiOlustur } from "./liste";

// Uyarılar sayfasının verisi (E7-T04). Uyarılar, türler ve son hesaplama
// E7-T01'in uyarilariOku'sundan; tablolara burada gidilmez. Kayıt ekibi
// kimlikle tutar (squad_ref = ortak.squads.id); adlar kullanıcının
// oturumuyla ortak.squads'tan okunur (RLS). İki okuma birbirini beklemez.

/** Ekip kimliği → ad; okunamazsa boş (ekranda "Ekip <kimlik>" yazar). */
async function ekipAdlariniOku(): Promise<Map<string, string>> {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .schema("ortak")
    .from("squads")
    .select("id, name");
  if (error || !data) return new Map();
  return new Map(data.map((s) => [String(s.id), s.name]));
}

export async function uyariVerisiniOku(): Promise<UyariOkumasi> {
  const [sonuc, ekipAdlari] = await Promise.all([
    uyarilariOku(),
    ekipAdlariniOku().catch(() => new Map<string, string>()),
  ]);
  if (sonuc.durum !== "tamam") return sonuc;
  return { durum: "tamam", veri: uyariVerisiOlustur(sonuc, ekipAdlari) };
}
