import { describe, expect, it, vi } from "vitest";

import {
  csvSatirlari,
  LUMA_CSV_EN_COK_SATIR,
  lumaCsvAyristir,
  lumaEtkinlikKayitlari,
  lumaKayitlariniOku,
  lumaKayitlariniTopla,
  type OkunanLumaKaydi,
} from "./luma";

// Luma'nın dışa aktarım başlığı (35 sütun). Değerler sahtedir.
const BASLIK =
  "guest_id,name,first_name,last_name,email,phone_number,created_at,approval_status,checked_in_at,utm_source,utm_medium,utm_campaign,utm_term,utm_content,google_click_id,meta_click_id,x_click_id,linkedin_click_id,tiktok_click_id,reddit_click_id,yandex_click_id,referrer,referred_by,qr_code_url,amount,amount_tax,amount_discount,currency,coupon_code,eth_address,solana_address,survey_response_rating,survey_response_feedback,ticket_type_id,ticket_name";

function satir(
  o: Partial<{
    guest_id: string;
    name: string;
    first: string;
    last: string;
    email: string;
    phone: string;
    created: string;
    status: string;
    checkin: string;
    evt: string;
  }> = {},
): string {
  const d = {
    guest_id: "gst-AbC123",
    name: "Ada Test",
    first: "Ada",
    last: "Test",
    email: "ornek@example.com",
    phone: "",
    created: "2026-11-27T16:55:43.843Z",
    status: "approved",
    checkin: "",
    evt: "evt-XyZ789",
    ...o,
  };
  return [
    d.guest_id,
    d.name,
    d.first,
    d.last,
    d.email,
    d.phone,
    d.created,
    d.status,
    d.checkin,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "Slack",
    "",
    `https://luma.com/check-in/${d.evt}?pk=abc`,
    "$0.00",
    "$0.00",
    "$0.00",
    "usd",
    "",
    "",
    "",
    "",
    "",
    "ttype-1",
    "Standard",
  ].join(",");
}

const dosya = (...satirlar: string[]) => [BASLIK, ...satirlar].join("\n");

describe("csvSatirlari", () => {
  it('tırnaklı alan, alan içinde virgül ve satır sonu, "" kaçışı, CRLF ve BOM', () => {
    const s = csvSatirlari('﻿a,b\r\n"x, y","sa""tır\nalt"\r\n\r\nson,\n');
    expect(s).toEqual([
      { satir: 1, hucreler: ["a", "b"] },
      { satir: 2, hucreler: ["x, y", 'sa"tır\nalt'] },
      { satir: 5, hucreler: ["son", ""] },
    ]);
  });
});

describe("lumaCsvAyristir", () => {
  it("geçerli dosya: saklanan alanlar alınır, telefon/UTM/ödeme alınmaz", () => {
    const s = lumaCsvAyristir(
      dosya(satir({ phone: "+900000000000", checkin: "2026-12-10T08:01:00Z" })),
    );
    expect(s).toEqual({
      durum: "tamam",
      lumaEtkinlikId: "evt-XyZ789",
      reddedilenler: [],
      satirlar: [
        {
          guest_id: "gst-AbC123",
          name: "Ada Test",
          first_name: "Ada",
          last_name: "Test",
          email: "ornek@example.com",
          registered_at: "2026-11-27T16:55:43.843Z",
          approval_status: "approved",
          checked_in_at: "2026-12-10T08:01:00Z",
          ticket_name: "Standard",
        },
      ],
    });
    expect(JSON.stringify(s)).not.toContain("+900000000000");
  });

  it("boş ad ve soyad, tek kelime ad ve onay bekleyen kayıt kabul edilir", () => {
    const s = lumaCsvAyristir(
      dosya(
        satir({ guest_id: "gst-1", name: "Mehmet", first: "", last: "" }),
        satir({ guest_id: "gst-2", status: "pending_approval" }),
      ),
    );
    expect(s.durum === "tamam" && s.satirlar).toMatchObject([
      { guest_id: "gst-1", name: "Mehmet", first_name: null, last_name: null },
      { guest_id: "gst-2", approval_status: "pending_approval" },
    ]);
  });

  it("geçersiz satır raporlanır, diğerlerini engellemez; neden kişisel veri içermez", () => {
    const s = lumaCsvAyristir(
      dosya(
        satir({ guest_id: "gst-1" }),
        satir({ guest_id: "", email: "x@example.com" }),
        satir({ guest_id: "gst-3", email: "bozuk-eposta" }),
        satir({ guest_id: "gst-4", created: "dün" }),
        satir({ guest_id: "gst-5", evt: "" }),
        satir({ guest_id: "gst-1" }),
        "gst-7,eksik",
      ),
    );
    expect(s.durum).toBe("tamam");
    if (s.durum !== "tamam") return;
    expect(s.satirlar.map((r) => r.guest_id)).toEqual(["gst-1"]);
    expect(s.reddedilenler).toEqual([
      { satir: 3, neden: "Geçersiz ya da boş alan: guest_id." },
      { satir: 4, neden: "Geçersiz ya da boş alan: email." },
      { satir: 5, neden: "Geçersiz ya da boş alan: created_at." },
      { satir: 6, neden: "qr_code_url'de Luma etkinlik kimliği (evt-…) yok." },
      { satir: 7, neden: "guest_id dosyada tekrar ediyor." },
      { satir: 8, neden: "Sütun sayısı başlıkla uyuşmuyor." },
    ]);
    expect(JSON.stringify(s.reddedilenler)).not.toContain("bozuk-eposta");
  });

  it("satırlar farklı Luma etkinlikleri taşıyorsa dosya reddedilir", () => {
    const s = lumaCsvAyristir(
      dosya(
        satir({ guest_id: "gst-1" }),
        satir({ guest_id: "gst-2", evt: "evt-Baska1" }),
      ),
    );
    expect(s).toMatchObject({ durum: "gecersiz", satirSayisi: 2 });
  });

  it("boş dosya, eksik sütun, geçerli satırı olmayan ve sınırı aşan dosya reddedilir", () => {
    expect(lumaCsvAyristir("")).toMatchObject({ durum: "gecersiz" });
    expect(lumaCsvAyristir("guest_id,name\ngst-1,Ada")).toMatchObject({
      durum: "gecersiz",
      neden: expect.stringContaining(
        "eksik sütun: first_name, last_name, email",
      ),
    });
    expect(lumaCsvAyristir(dosya())).toMatchObject({
      durum: "gecersiz",
      neden: "Dosyada geçerli kayıt yok.",
    });
    const cok = Array.from({ length: LUMA_CSV_EN_COK_SATIR + 1 }, (_, i) =>
      satir({ guest_id: `gst-${i}` }),
    );
    expect(lumaCsvAyristir(dosya(...cok))).toMatchObject({ durum: "gecersiz" });
  });
});

const kayit = (o: Partial<OkunanLumaKaydi>): OkunanLumaKaydi => ({
  luma_event_id: "evt-A",
  name: null,
  first_name: null,
  last_name: null,
  approval_status: "approved",
  user_id: null,
  ...o,
});

describe("lumaKayitlariniTopla", () => {
  it("yalnız onaylılar sayılır; eşleşen kimlikler ve eşleşmeyen adlar ayrılır", () => {
    const m = lumaKayitlariniTopla(
      [
        { luma_event_id: "evt-A", event_id: 7 },
        { luma_event_id: "evt-B", event_id: 8 },
      ],
      [
        kayit({ name: "Zeynep", user_id: "u1" }),
        kayit({ first_name: "Can", last_name: "Er" }),
        kayit({ name: "Bekleyen", approval_status: "pending_approval" }),
        kayit({}),
        kayit({ luma_event_id: "evt-Bagsiz", name: "Bağsız" }),
      ],
    );
    expect(m.get("7")).toEqual({
      sayi: 3,
      adlar: ["Can Er", "Zeynep"],
      kullaniciIdleri: ["u1"],
      eslesmeyenAdlar: ["Can Er"],
    });
    // Dosyası yüklenmiş ama onaylı kaydı olmayan etkinlik 0 ("Kayıt yok").
    expect(m.get("8")).toEqual({
      sayi: 0,
      adlar: [],
      kullaniciIdleri: [],
      eslesmeyenAdlar: [],
    });
    expect(m.size).toBe(2);
  });
});

describe("lumaEtkinlikKayitlari", () => {
  it("adları Türkçe sırayla verir; bağlantısı olmayan etkinlik null", () => {
    expect(
      lumaEtkinlikKayitlari({
        kayit: 3,
        adlar: ["Zeynep", "Çağla", "Can"],
        kullanici_idleri: ["u1"],
        eslesmeyen_adlar: ["Zeynep", "Can"],
      }),
    ).toEqual({
      sayi: 3,
      adlar: ["Can", "Çağla", "Zeynep"],
      kullaniciIdleri: ["u1"],
      eslesmeyenAdlar: ["Can", "Zeynep"],
    });
    expect(lumaEtkinlikKayitlari(null)).toBeNull();
    expect(() => lumaEtkinlikKayitlari({ kayit: 1 })).toThrow();
  });
});

describe("lumaKayitlariniOku", () => {
  it("okuma hatasında 'hata' döner, kişi verisi log'a yazılmaz", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const s = await lumaKayitlariniOku({
      baglantilariOku: async () => [],
      kayitlariOku: async () => {
        throw new Error("bağlantı yok");
      },
    });
    expect(s).toEqual({ durum: "hata" });
    expect(log).toHaveBeenCalledWith("[luma] okuma hatası", {
      asama: "okuma",
      mesaj: "bağlantı yok",
    });
    log.mockRestore();
  });

  it("bağlantı ve kayıtları etkinlik kimliğine göre toplar", async () => {
    const s = await lumaKayitlariniOku({
      baglantilariOku: async () => [{ luma_event_id: "evt-A", event_id: 3 }],
      kayitlariOku: async () => [kayit({ name: "Ada", user_id: "u1" })],
    });
    expect(s.durum === "tamam" && s.kayitlar.get("3")?.sayi).toBe(1);
  });
});
