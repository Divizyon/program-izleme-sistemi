import "server-only";

import { getServerEnv } from "@/lib/env";
import {
  LUMA_KAYNAGI,
  ONAYLI_DURUM,
  type LumaOkumaBagimliliklari,
} from "@/lib/luma";
import { servisIstemcisi } from "@/lib/supabase/servis";

// Luma API istemcisi · T10.1. Anahtar (LUMA_API_KEY) yalnızca burada, sunucuda
// okunur; tarayıcıya gitmez. Okuma mantığı lib/luma.ts'te.
//
// Belge: https://docs.luma.com/reference/getting-started-with-your-api
//   - Adres https://public-api.luma.com, başlık x-luma-api-key.
//   - Anahtar tek takvime bağlıdır; takvimin etkinlikleri ve kayıtları okunur.
//   - Sayfalama: pagination_cursor ← next_cursor, has_more false olunca biter.

const LUMA_ADRESI = "https://public-api.luma.com";

/** Bir sayfadaki kayıt sayısı. Luma en büyük değeri belgede vermiyor. */
const SAYFA_BOYU = "50";

/** Sonsuz döngüye karşı üst sınır (50 × 200 = 10 000 kayıt). */
const EN_FAZLA_SAYFA = 200;

interface LumaSayfasi {
  entries?: unknown[];
  has_more?: boolean;
  next_cursor?: string | null;
}

function anahtar(): string | undefined {
  return getServerEnv().LUMA_API_KEY;
}

/** Bir listenin bütün sayfalarını okur; yanıt hatasında hata fırlatır. */
async function hepsiniOku(
  yol: string,
  parametreler: Record<string, string>,
): Promise<unknown[]> {
  const api = anahtar();
  if (!api) throw new Error("LUMA_API_KEY tanımlı değil.");
  const satirlar: unknown[] = [];
  let imlec: string | null = null;
  for (let i = 0; i < EN_FAZLA_SAYFA; i++) {
    const adres = new URL(yol, LUMA_ADRESI);
    for (const [ad, deger] of Object.entries(parametreler)) {
      adres.searchParams.set(ad, deger);
    }
    adres.searchParams.set("pagination_limit", SAYFA_BOYU);
    if (imlec) adres.searchParams.set("pagination_cursor", imlec);

    // Kişi adı içerir; paylaşılan önbelleğe girmez.
    const yanit = await fetch(adres, {
      headers: { "x-luma-api-key": api, accept: "application/json" },
      cache: "no-store",
    });
    if (!yanit.ok) {
      throw new Error(`Luma ${yol} yanıtı ${yanit.status}`);
    }
    const sayfa = (await yanit.json()) as LumaSayfasi;
    satirlar.push(...(sayfa.entries ?? []));
    if (!sayfa.has_more || !sayfa.next_cursor) return satirlar;
    imlec = sayfa.next_cursor;
  }
  throw new Error(`Luma ${yol}: sayfa sınırı aşıldı`);
}

export const lumaBagimliliklari: LumaOkumaBagimliliklari = {
  anahtarVar() {
    return Boolean(anahtar());
  },

  etkinlikleriOku() {
    return hepsiniOku("/v1/calendars/events/list", {
      sort_column: "start_at",
      sort_direction: "asc",
    });
  },

  kayitlariOku(lumaEtkinlikId) {
    // Luma'da süzülür; lib/luma.ts yine de yalnızca approved sayar.
    return hepsiniOku("/v1/events/guests/list", {
      event_id: lumaEtkinlikId,
      approval_status: ONAYLI_DURUM,
    });
  },

  async logYaz(log) {
    const { error } = await servisIstemcisi()
      .schema("izleme")
      .from("import_log")
      .insert({
        source: LUMA_KAYNAGI,
        mode: "screen",
        started_at: log.baslangic.toISOString(),
        finished_at: log.bitis.toISOString(),
        result: log.sonuc,
        processed: log.islenen,
        rejected: log.reddedilen,
      });
    if (error)
      throw new Error(`Luma aktarım log'u yazılamadı: ${error.message}`);
  },
};
