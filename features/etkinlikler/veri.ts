import "server-only";

import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
} from "@/lib/program-ekipleri";

import { etkinlikVerisiniOku } from "@/lib/etkinlik-verisi-oku";
import type { EtkinlikVerisi } from "@/lib/etkinlik-verisi";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { formatTarihSaat } from "@/lib/tarih";

import type { AktarimEtkinligi } from "../luma-aktarimi/LumaAktarimFormu";

import {
  ekranEtkinligi,
  type EkranEtkinligi,
  type SprintSecenegi,
} from "./etkinlikler";

// Etkinlikler ekranının verisi (T10.2).
//
// Etkinlikler T10.1'in tek giriş noktasından (etkinlikVerisiniOku: Dijital
// Günlük + Luma) okunur; bu ekran kaynakları kendisi okumaz. Sprintler Ortak
// Veri'den (ortak.sprints) kullanıcının oturumuyla (RLS). Tarayıcıya yalnızca
// etkinlik alanları gider; Luma'daki kayıt olan adları sunucuda kalır.

export type EtkinliklerVerisi =
  | { durum: "yetkisiz" }
  | {
      durum: "tamam";
      /** "liste" · "henuz_alinmadi" · "guncellenemedi" (T10.1). */
      veriDurumu: EtkinlikVerisi["durum"];
      /** Günlük okunamadıysa null: ekran son başarılı veriyi tutar. */
      etkinlikler: EkranEtkinligi[] | null;
      kaynaklar: EtkinlikVerisi["kaynaklar"];
      uyarilar: string[];
      /** Sprintler okunamazsa boş: sprint filtresi seçenek göstermez. */
      sprintler: SprintSecenegi[];
      /**
       * Ekip kimliği (ortak.squads.id) → ad; ekip kırılımı için (E10-T05).
       * Okunamazsa boş: katılanlar "Ekip bilgisi yok" satırına girer.
       */
      ekipAdlari: Record<string, string>;
      /**
       * Luma aktarımında seçilecek etkinlikler (ortak.events, yeniden eskiye;
       * E10-T06). Okunamazsa boş: form "seçilecek etkinlik yok" der.
       */
      aktarimEtkinlikleri: AktarimEtkinligi[];
    };

async function ekipAdlariniOku(): Promise<Record<string, string>> {
  try {
    const { data, error } = await (
      await sunucuIstemcisi()
    )
      .schema("ortak")
      .from("squads")
      .select(PROGRAM_EKIBI_KOLONLARI);
    if (error) {
      console.error(`ortak.squads okunamadı: ${error.message}`);
      return {};
    }
    return Object.fromEntries(
      programEkipleri(data).map((e) => [String(e.id), e.name]),
    );
  } catch (hata) {
    console.error(hata);
    return {};
  }
}

async function sprintleriOku(): Promise<SprintSecenegi[]> {
  try {
    const { data, error } = await (
      await sunucuIstemcisi()
    )
      .schema("ortak")
      .from("sprints")
      .select("id, name, starts_on, ends_on")
      .order("starts_on", { ascending: true });
    if (error) {
      console.error(`ortak.sprints okunamadı: ${error.message}`);
      return [];
    }
    return data.map((s) => ({
      id: String(s.id),
      ad: s.name,
      baslangic: s.starts_on,
      bitis: s.ends_on,
    }));
  } catch (hata) {
    console.error(hata);
    return [];
  }
}

async function aktarimEtkinlikleriniOku(): Promise<AktarimEtkinligi[]> {
  try {
    const { data, error } = await (
      await sunucuIstemcisi()
    )
      .schema("ortak")
      .from("events")
      .select("id, title, starts_at")
      .order("starts_at", { ascending: false });
    if (error) {
      console.error(`ortak.events okunamadı: ${error.message}`);
      return [];
    }
    return data.map((e) => ({
      id: String(e.id),
      etiket: `${e.title} · ${formatTarihSaat(e.starts_at)}`,
    }));
  } catch (hata) {
    console.error(hata);
    return [];
  }
}

export async function etkinliklerVerisiniOku(): Promise<EtkinliklerVerisi> {
  const [sonuc, sprintler, ekipAdlari, aktarimEtkinlikleri] = await Promise.all(
    [
      etkinlikVerisiniOku(),
      sprintleriOku(),
      ekipAdlariniOku(),
      aktarimEtkinlikleriniOku(),
    ],
  );
  if (sonuc.durum === "yetkisiz") return { durum: "yetkisiz" };
  const { veri } = sonuc;
  return {
    durum: "tamam",
    veriDurumu: veri.durum,
    etkinlikler: veri.satirlar?.map(ekranEtkinligi) ?? null,
    kaynaklar: veri.kaynaklar,
    uyarilar: veri.uyarilar,
    sprintler,
    ekipAdlari,
    aktarimEtkinlikleri,
  };
}
