import "server-only";

import type { Database } from "@/lib/database.types";
import type { KayitDurumu } from "@/lib/devam";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { Etkinlik, KatilimGirisiDeposu } from "./giris";

// GEÇİCİ: database.types.ts'teki attendance tipinde event_id henüz yok.
// divizyon-veri#74 dev'e uygulanınca tipler yeniden üretilecek ve bu dönüşüm
// kalkacak (tipler elle düzenlenmez).
type AttendanceEkleme = Database["izleme"]["Tables"]["attendance"]["Insert"];

/** Bir istekte sorulan kimlik sayısı; 36 karakterlik UUID'lerle URL kısa kalır. */
const PARCA = 100;

/** Türkiye 2016'dan beri yaz saati uygulamıyor: gün her zaman UTC+3. */
function gunAraligi(gun: string): { bas: string; son: string } {
  const bas = new Date(`${gun}T00:00:00+03:00`);
  const son = new Date(bas.getTime() + 24 * 60 * 60 * 1000);
  return { bas: bas.toISOString(), son: son.toISOString() };
}

function etkinligeCevir(e: {
  id: number;
  title: string;
  kind: string;
  starts_at: string;
}): Etkinlik {
  return { id: e.id, baslik: e.title, tur: e.kind, baslangic: e.starts_at };
}

function adSoyad(u: { name: string; surname: string }): string {
  return `${u.name} ${u.surname}`.trim();
}

/**
 * Elle katılım girişinin verisi; hepsi kullanıcının oturumuyla, yetkiyi RLS
 * verir (ortak.events ve ortak.users oturum açan herkese açık; attendance
 * okuma/yazma izinle ve entered_by = auth.uid() koşuluyla).
 */
export const katilimGirisiDeposu: KatilimGirisiDeposu = {
  async gununEtkinlikleri(gun) {
    const { bas, son } = gunAraligi(gun);
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("ortak")
      .from("events")
      .select("id, title, kind, starts_at")
      .gte("starts_at", bas)
      .lt("starts_at", son)
      .order("starts_at");
    if (error) throw new Error(`Etkinlikler okunamadı: ${error.message}`);
    return data.map(etkinligeCevir);
  },

  async etkinlik(id) {
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("ortak")
      .from("events")
      .select("id, title, kind, starts_at")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`Etkinlik okunamadı: ${error.message}`);
    return data ? etkinligeCevir(data) : null;
  },

  // GEÇİCİ KAYNAK: Etkinliğin katılımcılarının nereden geleceği TL'ye
  // soruldu (PR açıklaması, 1. soru). Cevap gelene kadar: o gün bir ekipte
  // üye olan (joined_on ≤ gün, left_on boş ya da ≥ gün) aktif kullanıcılar.
  // Karar gelince yalnız bu fonksiyon değişir.
  async etkinliginKatilimcilari(_etkinlik, gun) {
    const supabase = await sunucuIstemcisi();
    const { data: uyeler, error } = await supabase
      .schema("ortak")
      .from("squad_members")
      .select("user_id")
      .lte("joined_on", gun)
      .or(`left_on.is.null,left_on.gte.${gun}`);
    if (error) throw new Error(`Ekip üyeleri okunamadı: ${error.message}`);

    const kimlikler = [...new Set(uyeler.map((u) => u.user_id))];
    const katilimcilar = [];
    for (let i = 0; i < kimlikler.length; i += PARCA) {
      const { data, error: hata } = await supabase
        .schema("ortak")
        .from("users")
        .select("id, name, surname")
        .eq("is_active", true)
        .in("id", kimlikler.slice(i, i + PARCA));
      if (hata) throw new Error(`Katılımcılar okunamadı: ${hata.message}`);
      for (const u of data) katilimcilar.push({ id: u.id, ad: adSoyad(u) });
    }
    return katilimcilar;
  },

  async etkinliginKayitlari(etkinlikId) {
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("izleme")
      .from("attendance")
      .select("participant_id, status, is_active")
      // GEÇİCİ: event_id tipte yok (yukarıdaki not); tipler üretilince kalkar.
      .eq("event_id" as "id", etkinlikId);
    if (error) throw new Error(`Katılım kayıtları okunamadı: ${error.message}`);

    // Listede olmayan kişinin adı için; kayıt sayısı bir etkinlikle sınırlı.
    const kimlikler = [...new Set(data.map((k) => k.participant_id))];
    const adlar = new Map<string, string>();
    for (let i = 0; i < kimlikler.length; i += PARCA) {
      const { data: kisiler, error: hata } = await supabase
        .schema("ortak")
        .from("users")
        .select("id, name, surname")
        .in("id", kimlikler.slice(i, i + PARCA));
      if (hata) throw new Error(`Katılımcılar okunamadı: ${hata.message}`);
      for (const u of kisiler) adlar.set(u.id, adSoyad(u));
    }

    return data.map((k) => ({
      katilimciId: k.participant_id,
      ad: adlar.get(k.participant_id) ?? k.participant_id,
      durum: k.status as KayitDurumu,
      aktif: k.is_active,
    }));
  },

  async kaydet(kayitlar) {
    const supabase = await sunucuIstemcisi();
    const { error } = await supabase
      .schema("izleme")
      .from("attendance")
      .upsert(kayitlar as unknown as AttendanceEkleme[], {
        onConflict: "participant_id,event_id",
      });
    if (error)
      throw new Error(`Katılım kayıtları yazılamadı: ${error.message}`);
  },
};
