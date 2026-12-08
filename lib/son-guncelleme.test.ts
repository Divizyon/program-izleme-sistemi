import { describe, expect, it } from "vitest";

import { HENUZ_GUNCELLEME_YOK, sonGuncellemeyiBicimle } from "./son-guncelleme";

describe("sonGuncellemeyiBicimle (T-24.1)", () => {
  it("finished_at zamanını Europe/Istanbul GG.AA.YYYY SS:dd biçimine ve sonucu Türkçeye çevirir", () => {
    expect(
      sonGuncellemeyiBicimle({
        started_at: "2026-12-08T06:00:00Z",
        finished_at: "2026-12-08T06:15:00Z",
        result: "success",
      }),
    ).toEqual({
      durum: "var",
      zamanMetni: "08.12.2026 09:15",
      sonuc: "success",
      sonucMetni: "Başarılı",
    });

    expect(
      sonGuncellemeyiBicimle({
        started_at: "2026-12-08T11:30:00Z",
        finished_at: "2026-12-08T11:45:00Z",
        result: "partial",
      }),
    ).toMatchObject({
      zamanMetni: "08.12.2026 14:45",
      sonuc: "partial",
      sonucMetni: "Kısmi başarılı",
    });

    expect(
      sonGuncellemeyiBicimle({
        started_at: "2026-12-08T21:30:00Z",
        finished_at: "2026-12-08T21:40:00Z",
        result: "failed",
      }),
    ).toMatchObject({
      // UTC+3 ile ertesi güne geçer
      zamanMetni: "09.12.2026 00:40",
      sonuc: "failed",
      sonucMetni: "Başarısız",
    });
  });

  it("finished_at yoksa started_at kullanır; bilinmeyen sonuç null olur", () => {
    expect(
      sonGuncellemeyiBicimle({
        started_at: "2026-12-08T07:05:00Z",
        finished_at: null,
        result: null,
      }),
    ).toEqual({
      durum: "var",
      zamanMetni: "08.12.2026 10:05",
      sonuc: null,
      sonucMetni: null,
    });
  });

  it("kayıt yoksa ya da tarih bozuksa 'Henüz güncelleme kaydı yok' döner", () => {
    expect(sonGuncellemeyiBicimle(null)).toEqual({
      durum: "yok",
      metin: HENUZ_GUNCELLEME_YOK,
    });
    expect(sonGuncellemeyiBicimle(undefined)).toEqual({
      durum: "yok",
      metin: HENUZ_GUNCELLEME_YOK,
    });
    expect(
      sonGuncellemeyiBicimle({
        started_at: "gecersiz",
        finished_at: null,
        result: "success",
      }),
    ).toEqual({
      durum: "yok",
      metin: HENUZ_GUNCELLEME_YOK,
    });
  });
});
