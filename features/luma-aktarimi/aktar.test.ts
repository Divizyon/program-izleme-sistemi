import { describe, expect, it, vi } from "vitest";

import type { LumaAktarimi } from "@/lib/supabase/luma-deposu";
import type { Oturum } from "@/lib/yetki";

import { AKTARIM_METINLERI, lumaCsvsiniAktar } from "./aktar";

const DIREKTOR: Oturum = { kullaniciId: "u-d", rol: "direktor" };

// Luma başlığı (35 sütun) ve sahte satırlar.
const BASLIK =
  "guest_id,name,first_name,last_name,email,phone_number,created_at,approval_status,checked_in_at,utm_source,utm_medium,utm_campaign,utm_term,utm_content,google_click_id,meta_click_id,x_click_id,linkedin_click_id,tiktok_click_id,reddit_click_id,yandex_click_id,referrer,referred_by,qr_code_url,amount,amount_tax,amount_discount,currency,coupon_code,eth_address,solana_address,survey_response_rating,survey_response_feedback,ticket_type_id,ticket_name";
const satir = (gst: string, evt = "evt-XyZ789", eposta = "ornek@example.com") =>
  `${gst},Ad Soyad,Ad,Soyad,${eposta},,2026-11-27T16:55:43.843Z,approved,,,,,,,,,,,,,,Slack,,https://luma.com/check-in/${evt}?pk=abc,$0.00,$0.00,$0.00,usd,,,,,,ttype-1,Standard`;
const dosya = (...satirlar: string[]) =>
  new File([[BASLIK, ...satirlar].join("\n")], "luma.csv", {
    type: "text/csv",
  });

function calistir(
  o: Partial<Parameters<typeof lumaCsvsiniAktar>[0]> = {},
  cevap: unknown = { durum: "tamam", satir: 1, onayli: 1, eslesmeyen: 0 },
) {
  const aktar = vi.fn(async (_a: LumaAktarimi) => cevap);
  const sonuc = lumaCsvsiniAktar({
    oturum: DIREKTOR,
    etkinlikDegeri: "12",
    dosya: dosya(satir("gst-1")),
    aktar,
    ...o,
  });
  return { sonuc, aktar };
}

describe("lumaCsvsiniAktar", () => {
  it("oturum yoksa 401, rol yoksa 403; hiçbir şey aktarılmaz", async () => {
    const a = calistir({ oturum: null });
    expect(await a.sonuc).toEqual({ durum: 401 });
    const b = calistir({ oturum: { kullaniciId: "u", rol: null } });
    expect(await b.sonuc).toEqual({ durum: 403 });
    expect(a.aktar).not.toHaveBeenCalled();
    expect(b.aktar).not.toHaveBeenCalled();
  });

  it("etkinlik ve dosya zorunlu; boyut sınırı aşılırsa okunmaz", async () => {
    expect(await calistir({ etkinlikDegeri: "" }).sonuc).toEqual({
      durum: "hata",
      mesaj: AKTARIM_METINLERI.etkinlikSecin,
    });
    expect(await calistir({ dosya: null }).sonuc).toEqual({
      durum: "hata",
      mesaj: AKTARIM_METINLERI.dosyaSecin,
    });
    const buyuk = new File(["x".repeat(512 * 1024 + 1)], "b.csv");
    const c = calistir({ dosya: buyuk });
    expect(await c.sonuc).toEqual({
      durum: "hata",
      mesaj: AKTARIM_METINLERI.dosyaBuyuk,
    });
    expect(c.aktar).not.toHaveBeenCalled();
  });

  it("geçerli dosya satırları ve reddedilen satırları tek aktarımda gönderir", async () => {
    const { sonuc, aktar } = calistir({
      dosya: dosya(satir("gst-1"), satir("gst-2", "evt-XyZ789", "bozuk")),
    });
    expect(await sonuc).toEqual({
      durum: "aktarildi",
      satir: 1,
      onayli: 1,
      eslesmeyen: 0,
      satirHatalari: [{ satir: 3, neden: "Geçersiz ya da boş alan: email." }],
    });
    const a = aktar.mock.calls[0][0];
    expect(a).toMatchObject({
      etkinlikId: 12,
      lumaEtkinlikId: "evt-XyZ789",
      reddedilen: 1,
      hatalar: [
        { kod: "SATIR", satir: 3, aciklama: "Geçersiz ya da boş alan: email." },
      ],
    });
    expect(a.satirlar.map((s) => s.guest_id)).toEqual(["gst-1"]);
  });

  it("geçersiz dosya reddedilir ve failed olarak log'a gider (evt kimliği boş)", async () => {
    const { sonuc, aktar } = calistir({
      dosya: dosya(satir("gst-1"), satir("gst-2", "evt-Baska1")),
    });
    expect(await sonuc).toMatchObject({ durum: "reddedildi" });
    expect(aktar.mock.calls[0][0]).toMatchObject({
      lumaEtkinlikId: null,
      satirlar: [],
      reddedilen: 2,
      hatalar: [{ kod: "DOSYA" }],
    });
  });

  it("bağlantı çakışmasında açık mesaj", async () => {
    expect(
      await calistir({}, { durum: "evt_baska_etkinlikte", import_id: "x" })
        .sonuc,
    ).toEqual({
      durum: "reddedildi",
      mesaj: AKTARIM_METINLERI.evtBaskaEtkinlikte,
    });
    expect(
      await calistir({}, { durum: "etkinlik_baska_evt", import_id: "x" }).sonuc,
    ).toEqual({
      durum: "reddedildi",
      mesaj: AKTARIM_METINLERI.etkinlikBaskaEvt,
    });
  });

  it("veritabanı hatasında ya da beklenmeyen cevapta 'aktarılamadı'", async () => {
    const hata = lumaCsvsiniAktar({
      oturum: DIREKTOR,
      etkinlikDegeri: "12",
      dosya: dosya(satir("gst-1")),
      aktar: () => Promise.reject(new Error("bağlantı yok")),
    });
    expect(await hata).toEqual({
      durum: "hata",
      mesaj: AKTARIM_METINLERI.aktarilamadi,
    });
    expect(await calistir({}, { durum: "bilinmeyen" }).sonuc).toEqual({
      durum: "hata",
      mesaj: AKTARIM_METINLERI.aktarilamadi,
    });
  });
});
