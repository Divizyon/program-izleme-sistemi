import "server-only";

import type { Database } from "@/lib/database.types";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { Etkinlik, KatilimDeposu } from "./kaydetme";

// GEÇİCİ: database.types.ts'teki attendance tipinde event_id henüz yok.
// divizyon-veri#74 dev'e uygulanınca tipler yeniden üretilecek ve bu dönüşüm
// kalkacak (tipler elle düzenlenmez).
type AttendanceEkleme = Database["izleme"]["Tables"]["attendance"]["Insert"];

/** Bir istekte sorulan kimlik sayısı; 36 karakterlik UUID'lerle URL kısa kalır. */
const PARCA = 100;

/**
 * Katılım kayıtlarını izleme.attendance'a kullanıcının oturumuyla yazar;
 * yetkiyi RLS verir (attendance create/update izni ve entered_by = auth.uid()).
 *
 * Aynı katılımcı + etkinlik varsa güncellenir (upsert, participant_id +
 * event_id; divizyon-veri#74). Kayıtlar tek istekte gönderilir; PostgREST
 * bunu tek işlemde çalıştırır, hata olursa hiçbiri yazılmaz.
 *
 * is_active = true gönderilir: pasif bir kayıt yeniden yüklenince aktifleşir
 * (TL kararı, 6 Aralık).
 *
 * Katılımcı kontrolü ortak.users'tan, etkinlik kontrolü ortak.events'ten
 * okunur; ikisi de oturum açan herkese açık. Kimlikler URL'ye sığsın diye
 * parça parça sorulur.
 */
export const katilimDeposu: KatilimDeposu = {
  async kaydet(kayitlar) {
    const supabase = await sunucuIstemcisi();
    const { error } = await supabase
      .schema("izleme")
      .from("attendance")
      .upsert(kayitlar as unknown as AttendanceEkleme[], {
        onConflict: "participant_id,event_id",
      });
    if (error) {
      throw new Error(`Katılım kayıtları yazılamadı: ${error.message}`);
    }
  },

  async bulunanKatilimcilar(kimlikler) {
    const supabase = await sunucuIstemcisi();
    const bulunan = new Set<string>();
    for (let i = 0; i < kimlikler.length; i += PARCA) {
      const { data, error } = await supabase
        .schema("ortak")
        .from("users")
        .select("id")
        .in("id", kimlikler.slice(i, i + PARCA));
      if (error) {
        throw new Error(`Katılımcılar okunamadı: ${error.message}`);
      }
      for (const { id } of data) bulunan.add(id);
    }
    return bulunan;
  },

  async bulunanEtkinlikler(kimlikler) {
    const supabase = await sunucuIstemcisi();
    const bulunan = new Map<number, Etkinlik>();
    for (let i = 0; i < kimlikler.length; i += PARCA) {
      const { data, error } = await supabase
        .schema("ortak")
        .from("events")
        .select("id, kind, starts_at")
        .in("id", kimlikler.slice(i, i + PARCA));
      if (error) {
        throw new Error(`Etkinlikler okunamadı: ${error.message}`);
      }
      for (const e of data) {
        bulunan.set(e.id, { tur: e.kind, baslangic: e.starts_at });
      }
    }
    return bulunan;
  },
};
