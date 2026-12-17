import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// Sahte Storage ve tablo: hangi yükleme ya da ekleme başarısız olacak seçilir.
let yuklemeHatasi: string | null = null;
let eklemeHatasi: string | null = null;
const yuklenen: string[] = [];
const silinen: string[][] = [];
const eklenen: Record<string, unknown>[] = [];

vi.mock("@/lib/supabase/servis", () => ({
  servisIstemcisi: () => ({
    storage: {
      from: () => ({
        upload: async (yol: string) => {
          if (yuklemeHatasi && yol.endsWith(yuklemeHatasi)) {
            return { data: null, error: { message: "yüklenemedi" } };
          }
          yuklenen.push(yol);
          return { data: { path: yol }, error: null };
        },
        remove: async (yollar: string[]) => {
          silinen.push(yollar);
          return { data: [], error: null };
        },
      }),
    },
    schema: () => ({
      from: () => ({
        insert: async (satir: Record<string, unknown>) => {
          if (eklemeHatasi) return { error: { code: eklemeHatasi } };
          eklenen.push(satir);
          return { error: null };
        },
      }),
    }),
  }),
}));

const { arsivYolu, raporuArsivle } = await import("./depo");

const KAYIT = {
  donem: { tur: "aylik" as const, ay: "2026-11" },
  alanKisi: "u-1",
  alinmaAni: new Date("2026-12-17T07:00:00Z"),
  xlsx: new Uint8Array([1]),
  pdf: new Uint8Array([2]),
};

beforeEach(() => {
  yuklemeHatasi = null;
  eklemeHatasi = null;
  yuklenen.length = 0;
  silinen.length = 0;
  eklenen.length = 0;
});

describe("arsivYolu", () => {
  it("aylık rapor ayın, sprint özeti sprintin klasörüne", () => {
    expect(arsivYolu({ tur: "aylik", ay: "2026-11" }, "a", "xlsx")).toBe(
      "aylik/2026-11/a.xlsx",
    );
    expect(arsivYolu({ tur: "sprint", sprintId: 3 }, "a", "pdf")).toBe(
      "sprint/3/a.pdf",
    );
  });
});

describe("raporuArsivle (E9-T06)", () => {
  it("iki dosya yüklenir, satır aynı kimlik ve yollarla eklenir", async () => {
    await raporuArsivle(KAYIT);
    expect(yuklenen).toHaveLength(2);
    const [satir] = eklenen;
    expect(satir).toMatchObject({
      report_type: "monthly",
      month: "2026-11-01",
      sprint_id: null,
      taken_by: "u-1",
      taken_at: "2026-12-17T07:00:00.000Z",
      xlsx_path: `aylik/2026-11/${String(satir?.id)}.xlsx`,
      pdf_path: `aylik/2026-11/${String(satir?.id)}.pdf`,
    });
  });

  it("sprint özeti sprintle kaydedilir", async () => {
    await raporuArsivle({ ...KAYIT, donem: { tur: "sprint", sprintId: 3 } });
    expect(eklenen[0]).toMatchObject({
      report_type: "sprint",
      month: null,
      sprint_id: 3,
    });
  });

  it("bir dosya yüklenemezse öteki silinir, satır eklenmez, hata fırlar", async () => {
    yuklemeHatasi = ".pdf";
    await expect(raporuArsivle(KAYIT)).rejects.toThrow();
    expect(silinen).toEqual([[yuklenen[0]]]);
    expect(eklenen).toHaveLength(0);
  });

  it("satır eklenemezse iki dosya da silinir, hata fırlar", async () => {
    eklemeHatasi = "42501";
    await expect(raporuArsivle(KAYIT)).rejects.toThrow();
    expect(silinen).toEqual([yuklenen]);
  });
});
