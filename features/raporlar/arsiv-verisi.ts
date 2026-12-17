import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { adSoyad, ADI_GIRILMEMIS } from "@/lib/kullanici-adi-oku";
import type { DosyaBicimi } from "@/lib/rapor-dosyasi";
import { excelHucreleriniOku } from "@/lib/rapor-excel";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  ARSIV_BUCKET,
  arsivIcerigi,
  arsivSatiri,
  type ArsivAdlari,
  type ArsivIcerigi,
  type ArsivSatiri,
} from "./arsiv";

// Rapor arşivinin okuması (E9-T07). Direktör'ün kendi oturumuyla: tablo ve
// bucket için okuma izni yalnız direktor'de (RLS · has_permission izleme
// report_archive read; divizyon-veri 20261217160000). service_role yok. Rol
// kontrolü çağıranda (RaporlarEkrani, app/raporlar/arsiv/[id]/route.ts),
// okumadan önce.
//
// Tablo henüz lib/database.types.ts'te değil (E9-T06'nın şema PR'ı açık);
// istemci tipsiz kullanılır, satırlar arsivSatiri ile doğrulanır.

const SUTUNLAR =
  "id, report_type, month, sprint_id, taken_by, taken_at, xlsx_path, pdf_path";

async function istemci(): Promise<SupabaseClient> {
  return (await sunucuIstemcisi()) as unknown as SupabaseClient;
}

export type ArsivOkumasi =
  | { durum: "hata" }
  | ({ durum: "tamam"; satirlar: ArsivSatiri[] } & ArsivAdlari);

/** Sprint ve kişi adları; okunamazsa boş (ekranda "—"). */
async function adlariOku(
  i: SupabaseClient,
  satirlar: readonly ArsivSatiri[],
): Promise<ArsivAdlari> {
  const sprintIdleri = [
    ...new Set(
      satirlar.flatMap((s) => (s.sprintId === null ? [] : [s.sprintId])),
    ),
  ];
  const kisiIdleri = [...new Set(satirlar.map((s) => s.alanKisi))];
  const [sprintler, kisiler] = await Promise.all([
    sprintIdleri.length === 0
      ? { data: [], error: null }
      : i
          .schema("ortak")
          .from("sprints")
          .select("id, name")
          .in("id", sprintIdleri),
    kisiIdleri.length === 0
      ? { data: [], error: null }
      : i
          .schema("ortak")
          .from("users")
          .select("id, name, surname")
          .in("id", kisiIdleri),
  ]);
  return {
    sprintAdlari: new Map(
      (sprintler.error ? [] : (sprintler.data ?? [])).map(
        (s: { id: number; name: string }) => [s.id, s.name] as const,
      ),
    ),
    kisiAdlari: new Map(
      (kisiler.error ? [] : (kisiler.data ?? [])).map(
        (k: { id: string; name: string | null; surname: string | null }) =>
          [k.id, adSoyad(k) ?? ADI_GIRILMEMIS] as const,
      ),
    ),
  };
}

/** Arşivin bütün kayıtları ve adları. */
export async function arsivKayitlariniOku(): Promise<ArsivOkumasi> {
  try {
    const i = await istemci();
    const { data, error } = await i
      .schema("izleme")
      .from("report_archive")
      .select(SUTUNLAR)
      .order("taken_at", { ascending: false });
    if (error) return { durum: "hata" };
    const satirlar = (data ?? []).flatMap((d: unknown) => {
      const s = arsivSatiri(d);
      return s ? [s] : [];
    });
    return { durum: "tamam", satirlar, ...(await adlariOku(i, satirlar)) };
  } catch {
    return { durum: "hata" };
  }
}

async function kaydiOku(
  i: SupabaseClient,
  id: string,
): Promise<ArsivSatiri | null | "hata"> {
  const { data, error } = await i
    .schema("izleme")
    .from("report_archive")
    .select(SUTUNLAR)
    .eq("id", id)
    .maybeSingle();
  if (error) return "hata";
  return data ? arsivSatiri(data) : null;
}

export type ArsivDosyasi =
  | { durum: "yok" }
  | { durum: "hata" }
  | {
      durum: "tamam";
      satir: ArsivSatiri;
      baytlar: Uint8Array;
      adlar: Pick<ArsivAdlari, "sprintAdlari">;
    };

/** Kaydın saklanan dosyası (Excel ya da PDF), değiştirilmeden. */
export async function arsivDosyasiniOku(
  id: string,
  bicim: DosyaBicimi,
): Promise<ArsivDosyasi> {
  try {
    const i = await istemci();
    const satir = await kaydiOku(i, id);
    if (satir === "hata") return { durum: "hata" };
    if (satir === null) return { durum: "yok" };
    const [dosya, adlar] = await Promise.all([
      i.storage
        .from(ARSIV_BUCKET)
        .download(bicim === "xlsx" ? satir.xlsxYolu : satir.pdfYolu),
      adlariOku(i, [satir]),
    ]);
    if (dosya.error || !dosya.data) return { durum: "hata" };
    return {
      durum: "tamam",
      satir,
      baytlar: new Uint8Array(await dosya.data.arrayBuffer()),
      adlar,
    };
  } catch {
    return { durum: "hata" };
  }
}

export type ArsivKaydi =
  | { durum: "yok" }
  | { durum: "hata" }
  | { durum: "tamam"; satir: ArsivSatiri; icerik: ArsivIcerigi };

/**
 * Seçilen kaydın o gün alınan hali (US-9.3.3 · AC-1): saklanan Excel okunur,
 * değerler dosyadaki gibi gösterilir; güncel veriyle yeniden oluşturulmaz.
 */
export async function arsivKaydiniAc(id: string): Promise<ArsivKaydi> {
  const dosya = await arsivDosyasiniOku(id, "xlsx");
  if (dosya.durum !== "tamam") return dosya;
  try {
    const icerik = arsivIcerigi(await excelHucreleriniOku(dosya.baytlar));
    if (!icerik.baslik) return { durum: "hata" };
    return { durum: "tamam", satir: dosya.satir, icerik };
  } catch {
    return { durum: "hata" };
  }
}
