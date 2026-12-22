import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { GUNLUK_SEMASI } from "@/lib/gunluk-katilim";
import { TALEP_GORUNUMU } from "@/lib/gunluk-talep";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { ekranOkumasi } from "@/lib/supabase/ekran-okumasi-deposu";
import { gunlukTalepVerisiniGetir } from "@/lib/supabase/gunluk-talep-deposu";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import {
  TALEP_SAHIBI_SUTUNLARI,
  talepEslesmesiniOku,
  type TalepEslesmeSonucu,
} from "@/lib/talep-ekip-sprint";

// Talebin ekip ve sprintle eşlenmesinin veritabanı işleri (E6-T07).
//
// - Talep listesi, ilk yanıt ve durum talep verisinin tek okumasından gelir
//   (gunlukTalepVerisiniGetir, T-18.6); izin kontrolü ve import_log satırı
//   onun içinde, bir kez. "tamam" değilse aşağıdakilerin hiçbiri okunmaz.
// - Talep sahibi (user_id) pizle_gunluk_talep_v1'den service_role ile,
//   yalnızca request_id ve user_id seçilerek okunur. Kişi kimliği bu dosyada
//   kalır; dışarıya yalnızca ekip ve sprint kimliği çıkar.
// - Ekip üyelikleri (ortak.squad_members, "uye") ve sprintler (ortak.sprints)
//   kullanıcının oturumuyla (RLS) okunur.

const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);
const UYE_ROLU = "uye";

function gunluk(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema(GUNLUK_SEMASI);
}

/** Ekran açılışı ve "Yenile" için tek giriş noktası. */
export function talepEslesmesiniGetir(): Promise<TalepEslesmeSonucu> {
  return talepEslesmesiniOku({
    talepVerisi: gunlukTalepVerisiniGetir,

    async sahipler() {
      const ekran = await ekranOkumasi("talep_ekrani");
      if (ekran) return ekran[TALEP_GORUNUMU];
      const sonuc = await sayfaliOku((bas, son) =>
        gunluk()
          .from(TALEP_GORUNUMU)
          .select(TALEP_SAHIBI_SUTUNLARI)
          .order("request_id", { ascending: true })
          .range(bas, son),
      );
      if (sonuc.hata) {
        if (GORUNUM_YOK_KODLARI.has(sonuc.hata.code)) return null;
        throw new Error(`Talep sahipleri okunamadı: ${sonuc.hata.message}`);
      }
      return sonuc.satirlar;
    },

    async uyelikler() {
      const { data, error } = await (
        await sunucuIstemcisi()
      )
        .schema("ortak")
        .from("squad_members")
        .select("squad_id, user_id, joined_on, left_on")
        .eq("member_role", UYE_ROLU);
      if (error) throw new Error(`Ekip üyelikleri okunamadı: ${error.message}`);
      return data.map((u) => ({
        ekipId: u.squad_id,
        kisiId: u.user_id,
        giris: u.joined_on,
        cikis: u.left_on,
      }));
    },

    async sprintler() {
      const { data, error } = await (
        await sunucuIstemcisi()
      )
        .schema("ortak")
        .from("sprints")
        .select("id, starts_on, ends_on");
      if (error) throw new Error(`Sprintler okunamadı: ${error.message}`);
      return data.map((s) => ({
        id: s.id,
        baslangic: s.starts_on,
        bitis: s.ends_on,
      }));
    },
  });
}
