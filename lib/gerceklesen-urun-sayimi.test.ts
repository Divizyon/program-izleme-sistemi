import { describe, expect, it } from "vitest";

import {
  ekipDagilimi,
  urunEkibi,
  gerceklesenUrunSayimi,
  type SayimDonemi,
  type SayimUrunu,
} from "./gerceklesen-urun-sayimi";
import type { EkipUyeligi } from "./ekip-devam-girdisi";
import { sayimaGirenUrunler } from "./marketplace-urunleri";
import { olgunlukAdi, olgunlukKodu, urunSprinti } from "./urun-kurallari";

// Program dönemi: Aralık 2026 (Türkiye günü, başlangıç ve bitiş dahil).
const DONEM: SayimDonemi = { baslangic: "2026-12-01", bitis: "2026-12-31" };

function urun(id: string, ek: Partial<SayimUrunu> = {}): SayimUrunu {
  return {
    id,
    durum: "published",
    ilkYayinTarihi: "2026-12-10T10:00:00Z",
    gecmisDonem: false,
    olgunluk: "live",
    sprintEslesme: "eslesti",
    sprintId: 3,
    kaynak: "sprint_case",
    uyeKimlikleri: [],
    ...ek,
  };
}

const idler = (u: readonly SayimUrunu[]) =>
  gerceklesenUrunSayimi(u, DONEM).urunler.map((x) => x.id);

describe("gerçekleşen ürün sayımı: hangi ürün sayılır", () => {
  it("dönemde ilk kez yayımlanan ürün sayılır", () => {
    const s = gerceklesenUrunSayimi([urun("a"), urun("b")], DONEM);
    expect(s.toplam).toBe(2);
    expect(s.urunler.map((u) => u.id)).toEqual(["a", "b"]);
  });

  it("arşivlenen ürün sayımda kalır", () => {
    expect(idler([urun("a", { durum: "archived" })])).toEqual(["a"]);
  });

  it("Beta olan yayımlanmış ürün sayılır; olgunluk sayıma girmeyi etkilemez", () => {
    const s = gerceklesenUrunSayimi(
      [
        urun("demo", { olgunluk: "demo" }),
        urun("beta", { olgunluk: "beta" }),
        urun("live", { olgunluk: "live" }),
        urun("dur", { olgunluk: "discontinued" }),
        urun("bos", { olgunluk: null }),
      ],
      DONEM,
    );
    expect(s.toplam).toBe(5);
  });

  it("taslak ve inceleme bekleyen ürün sayılmaz (modelden gelmese de savunma)", () => {
    const hamUrunler = [
      urun("taslak", { durum: "draft" as never }),
      urun("inceleme", { durum: "pending_review" as never }),
      urun("yayinda"),
    ];
    expect(idler(hamUrunler)).toEqual(["yayinda"]);
  });

  it("is_past_period işaretli (listedeki) geçmiş dönem ürünü sayılmaz", () => {
    expect(idler([urun("eski", { gecmisDonem: true }), urun("yeni")])).toEqual([
      "yeni",
    ]);
  });

  it("tarih kuralıyla geçmiş dönem ürünü (ilk yayın dönemden önce) sayılmaz", () => {
    expect(
      idler([
        urun("onceki", { ilkYayinTarihi: "2026-11-15T10:00:00Z" }),
        urun("icinde"),
      ]),
    ).toEqual(["icinde"]);
  });

  it("dönemden sonra ilk kez yayımlanan ürün sayılmaz", () => {
    expect(
      idler([urun("sonra", { ilkYayinTarihi: "2027-01-05T10:00:00Z" })]),
    ).toEqual([]);
  });

  it("dönemin ilk ve son günü dahildir", () => {
    expect(
      idler([
        urun("ilk", { ilkYayinTarihi: "2026-12-01T09:00:00Z" }),
        urun("son", { ilkYayinTarihi: "2026-12-31T09:00:00Z" }),
      ]),
    ).toEqual(["ilk", "son"]);
  });

  it("Türkiye saati sınırı: UTC'de bir önceki güne düşen gece yarısı sonrası yayın dönemin içindedir", () => {
    // 01.12.2026 00:30 (UTC+3) = 30.11.2026 21:30 UTC
    expect(
      idler([urun("gece", { ilkYayinTarihi: "2026-11-30T21:30:00Z" })]),
    ).toEqual(["gece"]);
  });

  it("Türkiye saati sınırı: UTC'de dönemin son günü görünen ama Türkiye'de ertesi güne düşen yayın dışarıdadır", () => {
    // 01.01.2027 00:30 (UTC+3) = 31.12.2026 21:30 UTC
    expect(
      idler([urun("gece", { ilkYayinTarihi: "2026-12-31T21:30:00Z" })]),
    ).toEqual([]);
  });

  it("Türkiye saati sınırı: dönem başından hemen önceki dakika dışarıdadır", () => {
    // 30.11.2026 23:59 (UTC+3) = 30.11.2026 20:59 UTC
    expect(
      idler([urun("gece", { ilkYayinTarihi: "2026-11-30T20:59:00Z" })]),
    ).toEqual([]);
  });
});

describe("gerçekleşen ürün sayımı: yeniden yayımlama ve tekrar", () => {
  it("aynı ürün birden çok satırda gelse bir kez sayılır; en erken ilk yayın tarihi esas alınır", () => {
    const s = gerceklesenUrunSayimi(
      [
        urun("a", { ilkYayinTarihi: "2026-12-20T10:00:00Z" }),
        urun("a", { ilkYayinTarihi: "2026-12-05T10:00:00Z" }),
      ],
      DONEM,
    );
    expect(s.toplam).toBe(1);
    expect(s.urunler.map((u) => [u.id, u.ilkYayinGunu])).toEqual([
      ["a", "2026-12-05"],
    ]);
  });

  it("ilk yayını dönemden önce olan ürün, dönemde yeniden yayımlansa da sayılmaz", () => {
    expect(
      idler([
        urun("a", { ilkYayinTarihi: "2026-12-20T10:00:00Z" }),
        urun("a", { ilkYayinTarihi: "2026-10-01T10:00:00Z" }),
      ]),
    ).toEqual([]);
  });

  it("yeniden yayımlanan ürünün tarihi değişmez: tek satır, ilk yayın günüyle", () => {
    const s = gerceklesenUrunSayimi(
      [
        urun("a", {
          ilkYayinTarihi: "2026-12-02T10:00:00Z",
          durum: "archived",
        }),
      ],
      DONEM,
    );
    expect(s.urunler.map((u) => [u.id, u.ilkYayinGunu])).toEqual([
      ["a", "2026-12-02"],
    ]);
  });

  it("tarihi boş satır, aynı ürünün tarihli satırını ezmez", () => {
    const s = gerceklesenUrunSayimi(
      [urun("a", { ilkYayinTarihi: null }), urun("a")],
      DONEM,
    );
    expect(s.toplam).toBe(1);
    expect(s.tarihsizUrunler).toEqual([]);
  });
});

describe("gerçekleşen ürün sayımı: ilk yayın tarihi boş ürün (PO, 13 Aralık)", () => {
  it("dönem belirlenemediği için sayılmaz; 'Yayın tarihi eksik' listesi için kimliğiyle döner", () => {
    const s = gerceklesenUrunSayimi(
      [
        urun("b", { ilkYayinTarihi: "tarih-degil" }),
        urun("a", { ilkYayinTarihi: null }),
        urun("c"),
      ],
      DONEM,
    );
    expect(s.toplam).toBe(1);
    expect(s.urunler.map((u) => u.id)).toEqual(["c"]);
    expect(s.tarihsizUrunler).toEqual(["a", "b"]);
  });

  it("geçmiş dönem ürünü tarihsiz listesine girmez", () => {
    const s = gerceklesenUrunSayimi(
      [urun("a", { ilkYayinTarihi: null, gecmisDonem: true })],
      DONEM,
    );
    expect(s.tarihsizUrunler).toEqual([]);
  });
});

describe("gerçekleşen ürün sayımı: kırılımlar", () => {
  const s = gerceklesenUrunSayimi(
    [
      urun("a", { sprintId: 3, olgunluk: "beta" }),
      urun("b", { sprintId: 3, olgunluk: "live" }),
      urun("c", { sprintId: 2, olgunluk: "beta" }),
      urun("d", { sprintEslesme: "eslesmedi", sprintId: null, olgunluk: null }),
      urun("e", {
        sprintEslesme: "yok",
        sprintId: null,
        olgunluk: "bilinmeyen-seviye",
      }),
      urun("f", { sprintId: 10, olgunluk: "discontinued" }),
      urun("g", { sprintId: 3, olgunluk: "demo", gecmisDonem: true }),
    ],
    DONEM,
  );

  it("sprint bazında kırılım: eşleşen sprintler kimliğe göre sıralı, boşlar ayrı", () => {
    expect(s.sprintBazinda).toEqual([
      { sprintId: "2", sayi: 1 },
      { sprintId: "3", sayi: 2 },
      { sprintId: "10", sayi: 1 },
    ]);
    expect(s.sprintEslesmeyen).toBe(1);
    expect(s.sprintsiz).toBe(1);
  });

  it("olgunluk bazında kırılım: dört seviye sözlük sırasıyla, belirtilmemiş ayrı", () => {
    expect(s.olgunlukBazinda).toEqual([
      { kod: "demo", ad: "Demo", sayi: 0 },
      { kod: "beta", ad: "Beta", sayi: 2 },
      { kod: "live", ad: "Yayında", sayi: 1 },
      { kod: "discontinued", ad: "Durduruldu", sayi: 1 },
    ]);
    expect(s.olgunluksuz).toBe(2);
  });

  it("her kırılımın toplamı gerçekleşen toplamına eşittir; geçmiş dönem ürünü girmez", () => {
    expect(s.toplam).toBe(6);
    const sprintToplami =
      s.sprintBazinda.reduce((t, x) => t + x.sayi, 0) +
      s.sprintEslesmeyen +
      s.sprintsiz;
    const olgunlukToplami =
      s.olgunlukBazinda.reduce((t, x) => t + x.sayi, 0) + s.olgunluksuz;
    expect(sprintToplami).toBe(s.toplam);
    expect(olgunlukToplami).toBe(s.toplam);
  });

  it("sayılan ürünler ilk yayın gününe, sonra kimliğe göre sıralanır", () => {
    const sonuc = gerceklesenUrunSayimi(
      [
        urun("z", { ilkYayinTarihi: "2026-12-03T10:00:00Z" }),
        urun("b", { ilkYayinTarihi: "2026-12-02T10:00:00Z" }),
        urun("a", { ilkYayinTarihi: "2026-12-02T12:00:00Z" }),
      ],
      DONEM,
    );
    expect(sonuc.urunler.map((u) => u.id)).toEqual(["a", "b", "z"]);
  });

  it("ürün yoksa her şey sıfırdır", () => {
    const bos = gerceklesenUrunSayimi([], DONEM);
    expect(bos.toplam).toBe(0);
    expect(bos.sprintBazinda).toEqual([]);
    expect(bos.olgunlukBazinda.every((x) => x.sayi === 0)).toBe(true);
    expect(bos.olgunluksuz).toBe(0);
    expect(bos.tarihsizUrunler).toEqual([]);
  });
});

describe("gerçekleşen ürün sayımı: Epic 4 ile aynı kural", () => {
  it("geçmiş dönem süzmesi, Epic 4'ün ve Marketplace'in kullandığı sayimaGirenUrunler'dir", () => {
    const hepsi = [urun("a"), urun("b", { gecmisDonem: true })];
    const beklenen = sayimaGirenUrunler(hepsi).map((u) => u.id);
    expect(idler(hepsi)).toEqual(beklenen);
  });

  it("olgunluk adı: bilinmeyen değer olduğu gibi, boş değer Belirtilmemiş", () => {
    expect(olgunlukAdi("beta")).toBe("Beta");
    expect(olgunlukAdi("live")).toBe("Yayında");
    expect(olgunlukAdi("yeni-seviye")).toBe("yeni-seviye");
    expect(olgunlukAdi(null)).toBe("Belirtilmemiş");
    expect(olgunlukKodu("yeni-seviye")).toBeNull();
    expect(olgunlukKodu(null)).toBeNull();
  });

  it("sprint: eşleşen, eşleşmeyen ve kaynağı Sprint case olmayan ürün ayrı durumlardır", () => {
    expect(urunSprinti({ sprintEslesme: "eslesti", sprintId: 7 })).toEqual({
      durum: "eslesti",
      id: "7",
    });
    expect(urunSprinti({ sprintEslesme: "eslesmedi", sprintId: null })).toEqual(
      { durum: "eslesmedi" },
    );
    expect(urunSprinti({ sprintEslesme: "yok", sprintId: null })).toEqual({
      durum: "yok",
    });
  });
});

describe("ekip dağılımı (PO kararı, 13 Aralık)", () => {
  const BUGUN = "2026-12-13";
  const uyelik = (
    kullanici: string,
    ekip: number,
    ek: Partial<EkipUyeligi> = {},
  ): EkipUyeligi => ({
    squad_id: ekip,
    user_id: kullanici,
    member_role: "uye",
    joined_on: "2026-09-01",
    left_on: null,
    ...ek,
  });
  const dagit = (
    urunler: readonly SayimUrunu[],
    uyelikler: readonly EkipUyeligi[],
  ) =>
    ekipDagilimi(
      gerceklesenUrunSayimi(urunler, DONEM).urunler,
      uyelikler,
      BUGUN,
    );

  it("Sprint case ürünü, üyelerinin tek ortak ekibine yazılır", () => {
    const d = dagit(
      [urun("a", { uyeKimlikleri: ["u1", "u2"] })],
      [uyelik("u1", 7), uyelik("u2", 7)],
    );
    expect(d.ekipBazinda).toEqual([{ ekipId: 7, sayi: 1 }]);
    expect(d.birdenFazlaEkip).toBe(0);
  });

  it("Sprint case ürünün üyeleri farklı ekiplerdeyse 'Birden fazla ekip'", () => {
    const d = dagit(
      [urun("a", { uyeKimlikleri: ["u1", "u2"] })],
      [uyelik("u1", 7), uyelik("u2", 8)],
    );
    expect(d.birdenFazlaEkip).toBe(1);
    expect(d.ekipBazinda).toEqual([]);
  });

  it("Ekip projesi ve Partner projesi 'Bireysel' olur, hiçbir ekibe yazılmaz", () => {
    const d = dagit(
      [
        urun("e", { kaynak: "team_project", uyeKimlikleri: ["u1"] }),
        urun("p", { kaynak: "partner_project", uyeKimlikleri: ["u1"] }),
      ],
      [uyelik("u1", 7)],
    );
    expect(d.bireysel).toBe(2);
    expect(d.ekipBazinda).toEqual([]);
  });

  it("üye ekip değiştirince ürün yeni ekibe geçer (eski üyelik left_on'lu)", () => {
    const d = dagit(
      [urun("a", { uyeKimlikleri: ["u1"] })],
      [
        uyelik("u1", 7, { left_on: "2026-11-20" }),
        uyelik("u1", 8, { joined_on: "2026-11-20" }),
      ],
    );
    expect(d.ekipBazinda).toEqual([{ ekipId: 8, sayi: 1 }]);
    expect(d.birdenFazlaEkip).toBe(0);
  });

  it("left_on bugün ya da önce ise üyelik güncel değildir; bugünden sonraysa güncel", () => {
    const urunler = [urun("a", { uyeKimlikleri: ["u1"] })];
    expect(
      dagit(urunler, [uyelik("u1", 7, { left_on: BUGUN })]).ekibiBelirlenemeyen,
    ).toBe(1);
    expect(
      dagit(urunler, [uyelik("u1", 7, { left_on: "2026-12-14" })]).ekipBazinda,
    ).toEqual([{ ekipId: 7, sayi: 1 }]);
  });

  it("mentor rolü ekip üyesi sayılmaz", () => {
    const d = dagit(
      [urun("a", { uyeKimlikleri: ["u1"] })],
      [uyelik("u1", 7, { member_role: "mentor" })],
    );
    expect(d.ekibiBelirlenemeyen).toBe(1);
  });

  it("üyesiz, güncel ekipsiz Sprint case ürünü ve boş ya da bilinmeyen kaynaklı ürün sayılır, 'Ekibi belirlenemeyen'e yazılır", () => {
    const d = dagit(
      [
        urun("uyesiz", { uyeKimlikleri: [] }),
        urun("ekipsiz", { uyeKimlikleri: ["u9"] }),
        urun("bos-kaynak", { kaynak: null, uyeKimlikleri: ["u1"] }),
        urun("yeni-kaynak", { kaynak: "baska", uyeKimlikleri: ["u1"] }),
      ],
      [uyelik("u1", 7)],
    );
    expect(d.ekibiBelirlenemeyen).toBe(4);
    expect(d.ekipBazinda).toEqual([]);
    expect(d.birdenFazlaEkip).toBe(0);
    expect(d.bireysel).toBe(0);
  });

  it("kaynağı boş ürünün sprinti boş kalır: Eşleşmedi değil, sprintsiz sayılır", () => {
    const s = gerceklesenUrunSayimi(
      [urun("a", { kaynak: null, sprintEslesme: "yok", sprintId: null })],
      DONEM,
    );
    expect(s.sprintsiz).toBe(1);
    expect(s.sprintEslesmeyen).toBe(0);
  });

  it("dağılımın toplamı gerçekleşen sayısına eşittir", () => {
    const urunler = [
      urun("a", { uyeKimlikleri: ["u1"] }),
      urun("b", { uyeKimlikleri: ["u2"] }),
      urun("c", { uyeKimlikleri: ["u1", "u2"] }),
      urun("d", { kaynak: "team_project", uyeKimlikleri: ["u1"] }),
      urun("e", { kaynak: "partner_project" }),
      urun("f", { uyeKimlikleri: [] }),
      urun("g", { uyeKimlikleri: ["u9"] }),
      urun("h", { kaynak: null }),
      urun("eski", { gecmisDonem: true, uyeKimlikleri: ["u1"] }),
    ];
    const sayim = gerceklesenUrunSayimi(urunler, DONEM);
    const d = ekipDagilimi(
      sayim.urunler,
      [uyelik("u1", 7), uyelik("u2", 8)],
      BUGUN,
    );
    const toplam =
      d.ekipBazinda.reduce((t, x) => t + x.sayi, 0) +
      d.bireysel +
      d.birdenFazlaEkip +
      d.ekibiBelirlenemeyen;
    expect(sayim.toplam).toBe(8);
    expect(toplam).toBe(sayim.toplam);
    expect(d.ekipBazinda).toEqual([
      { ekipId: 7, sayi: 1 },
      { ekipId: 8, sayi: 1 },
    ]);
  });
});

describe("urunEkibi (E4-T09 ürün kartı)", () => {
  const ekipleri = new Map<string, ReadonlySet<number>>([
    ["a", new Set([1])],
    ["b", new Set([2])],
  ]);
  it("Ekip projesi ve Partner projesi Bireysel", () => {
    expect(
      urunEkibi({ kaynak: "team_project", uyeKimlikleri: ["a"] }, ekipleri),
    ).toEqual({ tur: "bireysel" });
    expect(
      urunEkibi({ kaynak: "partner_project", uyeKimlikleri: [] }, ekipleri),
    ).toEqual({ tur: "bireysel" });
  });
  it("Sprint case ürünü üyelerin ortak ekibinde; farklı ekipler birden fazla", () => {
    expect(
      urunEkibi({ kaynak: "sprint_case", uyeKimlikleri: ["a"] }, ekipleri),
    ).toEqual({ tur: "ekip", ekipId: 1 });
    expect(
      urunEkibi({ kaynak: "sprint_case", uyeKimlikleri: ["a", "b"] }, ekipleri),
    ).toEqual({ tur: "birdenFazlaEkip" });
  });
  it("ekibi olmayan üye ya da bilinmeyen kaynak belirlenemez", () => {
    expect(
      urunEkibi({ kaynak: "sprint_case", uyeKimlikleri: ["x"] }, ekipleri),
    ).toEqual({ tur: "ekibiBelirlenemeyen" });
    expect(urunEkibi({ kaynak: null, uyeKimlikleri: ["a"] }, ekipleri)).toEqual(
      { tur: "ekibiBelirlenemeyen" },
    );
  });
});
