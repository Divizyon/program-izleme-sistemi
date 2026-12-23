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
      from: () => {
        const satirlar = Array.from({ length: 1650 }, (_, i) => ({ i }));
        const sorgu = {
          select: () => sorgu,
          order: () => sorgu,
          range: async (bas: number, son: number) => ({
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
