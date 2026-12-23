import { expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/ekran-okumasi-deposu", () => ({
  ekranOkumasi: async () => undefined,
}));
vi.mock("@/lib/supabase/sunucu", () => ({ sunucuIstemcisi: vi.fn() }));
vi.mock("@/lib/supabase/kabuk", () => ({ izlemeIzniVar: vi.fn() }));
vi.mock("@/lib/supabase/ekran-logu-deposu", () => ({
  ekranLogunuYaz: vi.fn(),
}));
vi.mock("@/lib/supabase/erisim-kaydi-deposu", () => ({
  erisimKaydiDeposu: {},
}));

// PostgREST gibi: tek istekte en fazla 1000 satır, fazlası sessizce kesilir.
vi.mock("@/lib/supabase/servis", () => ({
  servisIstemcisi: () => ({
    schema: () => ({
      from: (gorunum: string) => {
        let satirlar =
          gorunum === "pizle_360_donem_v1"
            ? [{ period_id: "a" }, { period_id: "a" }, { period_id: "b" }]
            : Array.from({ length: 1650 }, (_, i) => ({
                i,
                period_id: i < 1200 ? "a" : "b",
              }));
        let [bas, son] = [0, Infinity];
        const sorgu = {
          select: () => sorgu,
          order: () => sorgu,
          eq: (_: string, donem: string) => {
            satirlar = satirlar.filter((s) => s.period_id === donem);
            return sorgu;
          },
          range: (b: number, s: number) => {
            [bas, son] = [b, s];
            return sorgu;
          },
          then: (tamam: (y: unknown) => void) =>
            tamam({
              data: satirlar.slice(bas, Math.min(son + 1, bas + 1000)),
              error: null,
            }),
        };
        return sorgu;
      },
    }),
  }),
}));

import { degerlendirme360Bagimliliklari } from "./degerlendirme-360-deposu";

test("ekran fonksiyonu yokken görünümler 1000 satırda kesilmez", async () => {
  const veri = await degerlendirme360Bagimliliklari.oku();
  expect(veri.turler).toHaveLength(1650);
});
