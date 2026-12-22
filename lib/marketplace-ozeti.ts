import { z } from "zod";

import type {
  EkipDagilimi,
  GerceklesenUrunSayimi,
  UrunEkibi,
} from "@/lib/gerceklesen-urun-sayimi";
import { OLGUNLUK_SEVIYELERI } from "@/lib/urun-kurallari";

// Marketplace ekran özetleri divizyon-veri'den (izleme.marketplace_*,
// 21 Aralık; Selçuk: ekranlar ham satır okumaz). Kural orada,
// lib/gerceklesen-urun-sayimi.ts ile birebir; burada yalnız dönen jsonb
// doğrulanıp ekranın kullandığı biçime çevrilir.

const sayi = z.number().int().nonnegative();

const EKIP_TURLERI = {
  bireysel: "bireysel",
  birden_fazla_ekip: "birdenFazlaEkip",
  ekibi_belirlenemeyen: "ekibiBelirlenemeyen",
} as const;

const urunEkipleriSemasi = z.array(
  z.discriminatedUnion("tur", [
    z.object({
      urun_id: z.string(),
      tur: z.literal("ekip"),
      ekip_id: z.number(),
      ekip_adi: z.string().nullable(),
    }),
    z.object({
      urun_id: z.string(),
      tur: z.enum(["bireysel", "birden_fazla_ekip", "ekibi_belirlenemeyen"]),
    }),
  ]),
);

export interface UrunEkipleri {
  ekipler: ReadonlyMap<string, UrunEkibi>;
  adlar: ReadonlyMap<number, string>;
}

/** izleme.marketplace_urun_ekipleri'nin sonucu: ürün → ekip ve ekip adları. */
export function urunEkipleri(ham: unknown): UrunEkipleri {
  const ekipler = new Map<string, UrunEkibi>();
  const adlar = new Map<number, string>();
  for (const s of urunEkipleriSemasi.parse(ham)) {
    if (s.tur === "ekip") {
      ekipler.set(s.urun_id, { tur: "ekip", ekipId: s.ekip_id });
      if (s.ekip_adi !== null) adlar.set(s.ekip_id, s.ekip_adi);
    } else ekipler.set(s.urun_id, { tur: EKIP_TURLERI[s.tur] });
  }
  return { ekipler, adlar };
}

const gerceklesenSemasi = z.object({
  satir: sayi,
  toplam: sayi,
  sprint_bazinda: z.array(z.object({ sprint_id: z.number(), sayi })),
  sprint_eslesmeyen: sayi,
  sprintsiz: sayi,
  olgunluk_bazinda: z.object({
    demo: sayi,
    beta: sayi,
    live: sayi,
    discontinued: sayi,
  }),
  olgunluksuz: sayi,
  tarihsiz_sayi: sayi,
  ekip_bazinda: z.array(
    z.object({ ekip_id: z.number(), ekip_adi: z.string().nullable(), sayi }),
  ),
  bireysel: sayi,
  birden_fazla_ekip: sayi,
  ekibi_belirlenemeyen: sayi,
});

/** Gerçekleşen sayımının ekranda kullanılan kısmı; ürün ve üye kimliği taşımaz. */
export type GerceklesenSayilari = Omit<
  GerceklesenUrunSayimi,
  "urunler" | "tarihsizUrunler"
> & {
  /** İlk yayın tarihi boş ürünler ("Yayın tarihi eksik"). */
  tarihsizUrunSayisi: number;
};

export interface GerceklesenOzeti {
  /** Marketplace görünümündeki satır sayısı (import_log için). */
  satir: number;
  sayim: GerceklesenSayilari;
  ekip: EkipDagilimi;
  ekipAdlari: ReadonlyMap<number, string>;
}

/** izleme.marketplace_gerceklesen_ozeti'nin sonucu. */
export function gerceklesenOzeti(ham: unknown): GerceklesenOzeti {
  const o = gerceklesenSemasi.parse(ham);
  return {
    satir: o.satir,
    sayim: {
      toplam: o.toplam,
      sprintBazinda: o.sprint_bazinda.map((s) => ({
        sprintId: String(s.sprint_id),
        sayi: s.sayi,
      })),
      sprintEslesmeyen: o.sprint_eslesmeyen,
      sprintsiz: o.sprintsiz,
      olgunlukBazinda: OLGUNLUK_SEVIYELERI.map((s) => ({
        kod: s.kod,
        ad: s.ad,
        sayi: o.olgunluk_bazinda[s.kod],
      })),
      olgunluksuz: o.olgunluksuz,
      tarihsizUrunSayisi: o.tarihsiz_sayi,
    },
    ekip: {
      ekipBazinda: o.ekip_bazinda.map((e) => ({
        ekipId: e.ekip_id,
        sayi: e.sayi,
      })),
      bireysel: o.bireysel,
      birdenFazlaEkip: o.birden_fazla_ekip,
      ekibiBelirlenemeyen: o.ekibi_belirlenemeyen,
    },
    ekipAdlari: new Map(
      o.ekip_bazinda.flatMap((e) =>
        e.ekip_adi === null ? [] : [[e.ekip_id, e.ekip_adi] as const],
      ),
    ),
  };
}
