import { describe, expect, it } from "vitest";

import { csvYuklemeErisimi, oturumuOku } from "./erisim";
import { sablonCevabi, SABLON_DOSYA_ADI } from "./sablon";
import { katilimCsvSemasi } from "./sema";
import { csvDosyasiniIsle, EN_BUYUK_DOSYA_BAYT } from "./yukleme";

const ID = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function csvDosyasi(icerik: string, ad = "katilim.csv") {
  return new File([icerik], ad, { type: "text/csv" });
}

describe("katilimCsvSemasi", () => {
  it.each([
    ["Katıldı", "attended"],
    ["Katılmadı", "absent"],
    ["Mazeretli", "excused"],
    ["Online", "online"],
  ])("'%s' durumu '%s' koduna çevrilir", (etiket, kod) => {
    const sonuc = katilimCsvSemasi.safeParse({
      katilimci_id: ID(1),
      program_gunu: "2026-12-05",
      durum: etiket,
    });
    expect(sonuc.success && sonuc.data.durum).toBe(kod);
  });

  it("listede olmayan ya da harfi farklı yazılmış durum kabul edilmez", () => {
    for (const durum of ["katildi", "KATILDI", "Geldi", "online", "ONLINE"]) {
      const sonuc = katilimCsvSemasi.safeParse({
        katilimci_id: ID(1),
        program_gunu: "2026-12-05",
        durum,
      });
      expect(sonuc.success).toBe(false);
    }
  });

  it("veritabanı kodu CSV'de durum olarak kabul edilmez", () => {
    for (const durum of ["attended", "absent", "excused"]) {
      const sonuc = katilimCsvSemasi.safeParse({
        katilimci_id: ID(1),
        program_gunu: "2026-12-05",
        durum,
      });
      expect(sonuc.success).toBe(false);
    }
  });
});

describe("csvDosyasiniIsle", () => {
  it("10 satırlık dosyada 2 satır hatalıysa 8 satır geçerli, rapor 2 satırı gösterir", async () => {
    const satirlar = Array.from(
      { length: 10 },
      (_, i) => `${ID(i + 1)},2026-12-05,Katıldı`,
    );
    satirlar[3] = `${ID(4)},2026-02-30,Katıldı`; // dosyada 5. satır
    satirlar[7] = `${ID(8)},2026-12-05,Geldi`; // dosyada 9. satır
    const icerik = ["katilimci_id,program_gunu,durum", ...satirlar].join("\n");

    const sonuc = await csvDosyasiniIsle(csvDosyasi(icerik));

    expect(sonuc.durum).toBe("tamamlandi");
    if (sonuc.durum !== "tamamlandi") return;
    expect(sonuc.gecerliSatirlar).toHaveLength(8);
    expect(sonuc.reddedilenSatirSayisi).toBe(2);
    expect(sonuc.hatalar).toEqual([
      {
        satir: 5,
        alan: "program_gunu",
        kod: "E03",
        mesaj: "Takvimde olmayan tarih",
      },
      { satir: 9, alan: "durum", kod: "E04", mesaj: "İzin verilmeyen değer" },
    ]);
  });

  it("geçerli satırda durum veritabanı koduyla döner", async () => {
    const sonuc = await csvDosyasiniIsle(
      csvDosyasi(
        `katilimci_id;program_gunu;durum\n${ID(1)};2026-12-05;Mazeretli`,
      ),
    );
    expect(sonuc.durum === "tamamlandi" && sonuc.gecerliSatirlar).toEqual([
      {
        satir: 2,
        veri: {
          katilimci_id: ID(1),
          program_gunu: "2026-12-05",
          durum: "excused",
        },
      },
    ]);
  });

  it("başlıkta sütun eksikse hiçbir satır işlenmez (E07)", async () => {
    const sonuc = await csvDosyasiniIsle(
      csvDosyasi(`katilimci_id,durum\n${ID(1)},Katıldı`),
    );
    expect(sonuc).toEqual({
      durum: "dosya_reddedildi",
      hatalar: [
        {
          satir: 1,
          alan: "program_gunu",
          kod: "E07",
          mesaj: "Başlıkta zorunlu sütun eksik",
        },
      ],
    });
  });

  it.each([
    [null, "Bir CSV dosyası seçin."],
    ["metin", "Bir CSV dosyası seçin."],
    [csvDosyasi(""), "Dosya boş."],
    [
      csvDosyasi("a,b", "katilim.xlsx"),
      "Yalnızca .csv uzantılı dosya yüklenebilir.",
    ],
    [
      csvDosyasi("x".repeat(EN_BUYUK_DOSYA_BAYT + 1)),
      "Dosya 900 KB'tan büyük olamaz.",
    ],
  ])("kabul edilmeyen dosya: %#", async (girdi, mesaj) => {
    expect(await csvDosyasiniIsle(girdi)).toEqual({
      durum: "dosya_hatasi",
      mesaj,
    });
  });

  it("büyük harfli .CSV uzantısı kabul edilir", async () => {
    const sonuc = await csvDosyasiniIsle(
      csvDosyasi("katilimci_id,program_gunu,durum\n", "KATILIM.CSV"),
    );
    expect(sonuc.durum).toBe("tamamlandi");
  });
});

describe("csvYuklemeErisimi (AC-01.7)", () => {
  it("program ekibi açabilir", () => {
    expect(csvYuklemeErisimi({ rol: "program_ekibi" })).toBe(200);
  });

  it.each(["direktorluk", "mentor", null] as const)(
    "%s rolü göremez (403)",
    (rol) => {
      expect(csvYuklemeErisimi({ rol })).toBe(403);
    },
  );

  it("oturum yoksa 401", () => {
    expect(csvYuklemeErisimi(null)).toBe(401);
  });

  it("oturum altyapısı gelene kadar ekran kimseye açılmaz", async () => {
    expect(csvYuklemeErisimi(await oturumuOku())).toBe(401);
  });
});

describe("sablonCevabi", () => {
  it("program ekibine yalnızca başlık satırını CSV dosyası olarak verir", async () => {
    const cevap = sablonCevabi({ rol: "program_ekibi" });

    expect(cevap.status).toBe(200);
    expect(cevap.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(cevap.headers.get("Content-Disposition")).toBe(
      `attachment; filename="${SABLON_DOSYA_ADI}"`,
    );
    expect(cevap.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await cevap.text()).toBe("katilimci_id,program_gunu,durum\r\n");
  });

  it("indirilen şablon doldurulup yüklenebilir", async () => {
    const sablon = await sablonCevabi({ rol: "program_ekibi" }).text();
    const sonuc = await csvDosyasiniIsle(
      csvDosyasi(`${sablon}${ID(1)},2026-12-05,Online`),
    );
    expect(sonuc.durum === "tamamlandi" && sonuc.gecerliSatirlar).toHaveLength(
      1,
    );
  });

  it("Direktörlük 403, oturumsuz istek 401 alır", () => {
    expect(sablonCevabi({ rol: "direktorluk" }).status).toBe(403);
    expect(sablonCevabi(null).status).toBe(401);
  });
});
