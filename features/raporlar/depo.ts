import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { servisIstemcisi } from "@/lib/supabase/servis";

// Rapor arşivi (E9-T06, US-9.3.1) · divizyon-veri 20261217160000. Her alınışta
// iki dosya özel bucket'a yüklenir, sonra izleme.report_archive'a satır
// eklenir. Yazan yalnız service_role: tabloya ve bucket'a istemcinin yazma
// yolu yok, arşivdeki rapor istemciden gelen değeri taşımaz. Rol kontrolü
// çağıranda (dosya-istegi.ts), yazmadan önce.
//
// Tablo henüz lib/database.types.ts'te değil; istemci tipsiz kullanılır.

export const ARSIV_BUCKET = "izleme-report-archive";

const MIME = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
} as const;

export interface ArsivKaydi {
  donem: { tur: "aylik"; ay: string } | { tur: "sprint"; sprintId: number };
  /** Raporu alan Direktör (ortak.users). */
  alanKisi: string;
  /** Alınma anı; dosyadaki "alınma anı" ile aynı. */
  alinmaAni: Date;
  xlsx: Uint8Array;
  pdf: Uint8Array;
}

/** Dosyanın bucket'taki yolu: "aylik/2026-11/<id>.xlsx", "sprint/3/<id>.pdf". */
export function arsivYolu(
  donem: ArsivKaydi["donem"],
  id: string,
  bicim: keyof typeof MIME,
): string {
  const klasor =
    donem.tur === "aylik" ? `aylik/${donem.ay}` : `sprint/${donem.sprintId}`;
  return `${klasor}/${id}.${bicim}`;
}

/**
 * Raporu arşive yazar. Bir adım başarısız olursa yüklenen dosyalar silinir ve
 * hata fırlatılır: arşivde yarım kayıt kalmaz, çağıran dosyayı indirmez.
 */
export async function raporuArsivle(k: ArsivKaydi): Promise<void> {
  const istemci = servisIstemcisi() as unknown as SupabaseClient;
  const depo = istemci.storage.from(ARSIV_BUCKET);
  // Kayıt kimliği dosya yollarında da kullanılır; satır eklenmeden önce gerekir.
  const id = crypto.randomUUID();
  const yollar = {
    xlsx: arsivYolu(k.donem, id, "xlsx"),
    pdf: arsivYolu(k.donem, id, "pdf"),
  };

  const yuklemeler = await Promise.all(
    (["xlsx", "pdf"] as const).map((b) =>
      depo.upload(yollar[b], k[b], { contentType: MIME[b], upsert: false }),
    ),
  );
  const yuklenen = yuklemeler.flatMap((y) => (y.error ? [] : [y.data.path]));
  const geriAl = async () => {
    if (yuklenen.length > 0) await depo.remove(yuklenen);
  };

  const yuklemeHatasi = yuklemeler.find((y) => y.error)?.error;
  if (yuklemeHatasi) {
    await geriAl();
    throw new Error(`Arşiv dosyası yüklenemedi: ${yuklemeHatasi.message}`);
  }

  const { error } = await istemci
    .schema("izleme")
    .from("report_archive")
    .insert({
      id,
      report_type: k.donem.tur === "aylik" ? "monthly" : "sprint",
      month: k.donem.tur === "aylik" ? `${k.donem.ay}-01` : null,
      sprint_id: k.donem.tur === "sprint" ? k.donem.sprintId : null,
      taken_by: k.alanKisi,
      taken_at: k.alinmaAni.toISOString(),
      xlsx_path: yollar.xlsx,
      pdf_path: yollar.pdf,
    });
  if (error) {
    await geriAl();
    throw new Error(`Arşiv kaydı eklenemedi: ${error.code}`);
  }
}
