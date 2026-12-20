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
import { etkinlikKatilimlari } from "@/lib/etkinlik-katilimi";
import { planlananEtkinlikleriEkle } from "@/lib/gunluk-katilim";
import { lumaKayitlariniOku } from "@/lib/luma";
import { buIstektekiOkuma } from "@/lib/okuma-logu";
import {
  PROGRAM_EKIBI_KOLONLARI,
  programUyesiKimlikleri,
} from "@/lib/program-ekipleri";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { lumaOkumaBagimliliklari } from "@/lib/supabase/luma-deposu";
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
// Kayıt olan adları kişi düzeyindedir: ekrana gönderen taraf rol matrisine
// göre süzer ve erişim kaydını yazar (T10.4).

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
async function gelecekOlaylariOku() {
  try {
    const { data, error } = await (
      await sunucuIstemcisi()
    )
      .schema("ortak")
      .from("events")
      .select("id, title, kind, starts_at, ends_at")
      .gt("starts_at", new Date().toISOString());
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

async function gecmisiOku(kaynak: EtkinlikKaynagi): Promise<KaynakGecmisi> {
  try {
    const supabase = await sunucuIstemcisi();
    const tablo = () =>
      supabase
        .schema("izleme")
        .from("import_log")
        .select("finished_at, started_at, result")
        .eq("source", kaynak);
    const [son, basarili] = await Promise.all([
      tablo().order("started_at", { ascending: false }).limit(1).maybeSingle(),
      tablo()
        .in("result", ["success", "partial"])
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    if (son.error || basarili.error) return { durum: "okunamadi" };
    return { durum: "tamam", son: son.data, sonBasarili: basarili.data };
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
    gelecekOlaylariOku(),
  ]);
  if (okuma.durum === "yetkisiz") return { durum: "yetkisiz" };

  const gunluk: GunlukOkumasi =
    okuma.durum === "tamam" && uyeler === null
      ? { durum: "hata" }
      : okuma.durum === "tamam"
        ? {
            durum: "tamam",
            etkinlikler: planlananEtkinlikleriEkle(
              okuma.etkinlikler,
              gelecek,
              new Date(),
            ),
            // Yalnızca sayılar modele girer (T10.3). `kayitlar`, `satirlar`ın
            // sırayla eşleşmiş halidir (katilimcilarlaEslestir).
            katilim: etkinlikKatilimlari(
              okuma.satirlar
                .map((s, i) => ({
                  etkinlikId: s.event_id,
                  kisiId: s.user_id,
                  eslesti: okuma.kayitlar[i]?.katilimciId != null,
                  durum: s.status,
                  // Ekip kırılımı (E10-T05): yalnızca ekip kimliği modele girer.
                  ekipId: s.squad_id ?? null,
                }))
                // Eşleşmiş ama program ekibinde olmayan kişi sayılmaz;
                // eşleşmeyen kayıt ayrıca sayılmaya devam eder.
                .filter((k) => !k.eslesti || uyeler!.has(k.kisiId)),
            ),
          }
        : { durum: okuma.durum };

  // Luma (service_role) izin kontrolünden sonra okunur (AGENTS.md K4 kuralı).
  const luma = await lumaKayitlariniOku(lumaOkumaBagimliliklari);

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
