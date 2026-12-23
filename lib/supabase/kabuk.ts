import "server-only";

import { cache } from "react";

import type { SupabaseClient } from "@supabase/supabase-js";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import type { OkunanUyariSatiri } from "@/lib/uyari-kayit";

// Her ekranın ortak okuması tek istekte (divizyon-veri ·
// izleme.ekran_kabugu): kullanıcının izleme rolleri, izinleri, profili ve
// açık uyarılar. Kullanıcının oturumuyla çağrılır; kimin neyi göreceğine
// veritabanı karar verir (izinler ortak.has_permission'dan gelir).

export interface Kabuk {
  roller: { key: string; expires_at: string | null }[];
  /** "kaynak:eylem", ör. "alerts:read". */
  izinler: string[];
  profil: {
    name: string;
    surname: string;
    email: string;
    avatar_url: string | null;
  } | null;
  /**
   * İzin yoksa null. Kişi kimliği gelmez: katılımcı uyarısında subject_id
   * null, karar notu alanları yok.
   */
  acik_uyarilar:
    | (Omit<
        OkunanUyariSatiri,
        | "subject_id"
        | "closed_at"
        | "close_reason"
        | "decision_note"
        | "decision_note_by"
        | "decision_note_at"
      > & { subject_id: string | null })[]
    | null;
}

/** Fonksiyon veritabanında henüz yoksa PostgREST'in döndüğü kod. */
export const FONKSIYON_YOK = "PGRST202";

/** Fonksiyon yoksa bu süre boyunca yeniden sorulmaz; ekranlar eski okumayla açılır. */
export const YOKLAMA_ARALIGI_MS = 60_000;
let yokBitis = 0;

/**
 * Kabuk okuması; aynı çizimde bir kez. Fonksiyon henüz yoksa undefined:
 * çağıran eski, ayrı okumasını yapar. Başka hata fırlatılır.
 */
export const kabuguOku = cache(async (): Promise<Kabuk | null | undefined> => {
  if (performance.now() < yokBitis) return undefined;
  const istemci = (await sunucuIstemcisi()) as unknown as SupabaseClient;
  // GET: anlık bağlantı hatasında ve 503'te istemci yeniden dener (POST'ta
  // denemez, tek hata "403 Yetkisiz Erişim" ekranına dönüşür).
  const { data, error } = await istemci
    .schema("izleme")
    .rpc("ekran_kabugu", undefined, { get: true });
  if (error?.code === FONKSIYON_YOK) {
    yokBitis = performance.now() + YOKLAMA_ARALIGI_MS;
    return undefined;
  }
  if (error) throw new Error(`Ekran kabuğu okunamadı: ${error.message}`);
  return data as Kabuk | null;
});

/**
 * Oturumdaki kullanıcının izleme izni. İzin okunamazsa hata fırlatır.
 * Oturum yoksa false.
 */
export async function izlemeIzniVar(
  kaynak: string,
  eylem: "read" | "update" = "read",
): Promise<boolean> {
  const supabase = await sunucuIstemcisi();
  const { data: dogrulama } = await supabase.auth.getClaims();
  if (!dogrulama?.claims.sub) return false;

  const kabuk = await kabuguOku();
  if (kabuk !== undefined) {
    return kabuk?.izinler.includes(`${kaynak}:${eylem}`) ?? false;
  }
  const { data, error } = await supabase.schema("ortak").rpc("has_permission", {
    p_app: "izleme",
    p_resource: kaynak,
    p_action: eylem,
  });
  if (error) throw new Error(`İzin okunamadı: ${error.message}`);
  return data === true;
}
