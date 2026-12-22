import "server-only";

import {
  ETKINLIK_KAYNAKLARI,
  etkinlikVerisi,
  type EtkinlikKaynagi,
  type EtkinlikVerisi,
  gecmiseOkumayiEkle,
  type GunlukOkumasi,
  type KaynakGecmisi,
} from "@/lib/etkinlik-verisi";
import {
  eksikEtkinlikleriEkle,
  okumaHatasiniKaydet,
} from "@/lib/gunluk-katilim";
import { buIstektekiOkuma } from "@/lib/okuma-logu";
import {
  PROGRAM_EKIBI_KOLONLARI,
  programUyesiKimlikleri,
} from "@/lib/program-ekipleri";
import {
  gunlukKatiliminiOku,
  katilimEtkinlikleriniOku,
} from "@/lib/supabase/gunluk-katilim-deposu";
import { lumaSayilariniOku } from "@/lib/supabase/luma-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Etkinlik verisinin tek giriş noktası · T10.1. Etkinlik ekranları (T10.2 –
// T10.5) iki kaynağı kendileri okumaz, etkinlikVerisiniOku()'yu çağırır.
//
// - İzin: Günlük okumasıyla aynı (getClaims + ortak.has_permission,
//   attendance/read). İzin yoksa Luma'ya da gidilmez.
// - Günlük: gunluk.pizle_gunluk_katilim_v1, service_role (K4).
// - Luma: Direktörlüğün yüklediği CSV'lerden (E10-T06) izleme.luma_*,
//   service_role. Okuma import_log'a yazılmaz; Luma'nın son güncellemesi son
//   CSV aktarımıdır.
// - Son güncelleme: izleme.import_log, kullanıcının oturumuyla (RLS).
// Burada yalnız sayılar vardır; ad listeleri açılan etkinlik için ayrıca okunur
// (features/etkinlikler/ad-listeleri-veri.ts, T10.4).

export type EtkinlikVerisiSonucu =
  { durum: "yetkisiz" } | { durum: "tamam"; veri: EtkinlikVerisi };

/** Kaynağın son import_log satırı ve son başarılı (success/partial) satırı. */
/**
 * Program ekibi üyeleri (lib/program-ekipleri.ts, Beyin 20 Aralık): üyesi
 * olmayan eşleşmiş kişinin katılımı (ör. 360 Demo ekipleri) sayılmaz.
 * Okunamazsa null.
 */
async function programUyeleriniOku(): Promise<Set<string> | null> {
  try {
    const ortak = (await sunucuIstemcisi()).schema("ortak");
    const [squadlar, uyelikler] = await Promise.all([
      ortak.from("squads").select(PROGRAM_EKIBI_KOLONLARI),
      ortak.from("squad_members").select("squad_id, user_id"),
    ]);
    if (squadlar.error || uyelikler.error) return null;
    return programUyesiKimlikleri(squadlar.data, uyelikler.data);
  } catch {
    return null;
  }
}

/** Henüz başlamamış etkinlikler (ortak.events, RLS); okunamazsa boş. */
async function takvimOlaylariniOku() {
  try {
    const { data, error } = await (
      await sunucuIstemcisi()
    )
      .schema("ortak")
      .from("events")
      .select("id, title, kind, starts_at, ends_at");
    if (error) {
      console.error(`ortak.events okunamadı: ${error.message}`);
      return [];
    }
    return data;
  } catch (hata) {
    console.error(hata);
    return [];
  }
}

const SON_SATIRLAR = 20;

async function gecmisiOku(kaynak: EtkinlikKaynagi): Promise<KaynakGecmisi> {
  try {
    const supabase = await sunucuIstemcisi();
    const tablo = () =>
      supabase
        .schema("izleme")
        .from("import_log")
        .select("finished_at, started_at, result")
        .eq("source", kaynak)
        .order("started_at", { ascending: false });
    // Son başarılı satır neredeyse her zaman son satırların içindedir.
    const son = await tablo().limit(SON_SATIRLAR);
    if (son.error) return { durum: "okunamadi" };
    let sonBasarili =
      son.data.find((s) => s.result === "success" || s.result === "partial") ??
      null;
    if (!sonBasarili && son.data.length === SON_SATIRLAR) {
      const basarili = await tablo()
        .in("result", ["success", "partial"])
        .limit(1)
        .maybeSingle();
      if (basarili.error) return { durum: "okunamadi" };
      sonBasarili = basarili.data;
    }
    return { durum: "tamam", son: son.data[0] ?? null, sonBasarili };
  } catch {
    return { durum: "okunamadi" };
  }
}

/** Ekran açılışı ve "Yenile" için iki kaynağın okuması. */
export async function etkinlikVerisiniOku(): Promise<EtkinlikVerisiSonucu> {
  // Kaynak geçmişi (import_log) okumaları beklemez (Performans 4): bu
  // açılışın satırı yanıttan sonra yazıldığı için geçmişte zaten yoktur; bu
  // açılışın okuması aşağıda gecmiseOkumayiEkle ile eklenir.
  const gecmisSozu = Promise.all(
    ETKINLIK_KAYNAKLARI.map(
      async ({ kaynak }) => [kaynak, await gecmisiOku(kaynak)] as const,
    ),
  );
  const [okuma, uyeler, gelecek] = await Promise.all([
    gunlukKatiliminiOku(),
    programUyeleriniOku(),
    takvimOlaylariniOku(),
  ]);
  if (okuma.durum === "yetkisiz") return { durum: "yetkisiz" };

  // Etkinlik başına sayılar divizyon-veri'de (T10.3); yalnız program
  // ekibindeki eşleşmiş kişiler katılan sayılır, eşleşmeyenler ayrıca.
  let gunluk: GunlukOkumasi;
  if (okuma.durum !== "tamam") gunluk = { durum: okuma.durum };
  else if (uyeler === null) gunluk = { durum: "hata" };
  else {
    try {
      const satirlar = await katilimEtkinlikleriniOku([...uyeler]);
      gunluk = {
        durum: "tamam",
        etkinlikler: eksikEtkinlikleriEkle(okuma.etkinlikler, gelecek),
        katilim: new Map(
          satirlar
            .filter((s) => s.katilan > 0 || s.eslesmeyen > 0)
            .map((s) => [
              String(s.event_id),
              {
                katilan: s.katilan,
                eslesmeyen: s.eslesmeyen,
                katilanEkipleri: s.katilan_ekipleri,
              },
            ]),
        ),
      };
    } catch (e) {
      okumaHatasiniKaydet("etkinlik-sayilari", e);
      gunluk = { durum: "hata" };
    }
  }

  // Luma (service_role) izin kontrolünden sonra okunur (AGENTS.md K4 kuralı).
  const luma = await lumaSayilariniOku();

  const gecmisler = (await gecmisSozu).map(
    ([kaynak, gecmis]) =>
      [kaynak, gecmiseOkumayiEkle(gecmis, buIstektekiOkuma(kaynak))] as const,
  );

  return {
    durum: "tamam",
    veri: etkinlikVerisi({
      gunluk,
      luma,
      gecmis: Object.fromEntries(gecmisler) as Record<
        EtkinlikKaynagi,
        KaynakGecmisi
      >,
    }),
  };
}
