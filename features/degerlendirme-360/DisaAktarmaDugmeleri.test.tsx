import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { YazdirmaRaporuIcerigi } from "./DisaAktarmaDugmeleri";
import type { DisaAktarmaGirdisi } from "./disa-aktarma";

const girdi: DisaAktarmaGirdisi = {
  donemAdi: "Sprint 2",
  tarihAraligi: "08.12.2026 – 21.12.2026",
  disaAktarmaAni: new Date("2026-12-13T10:30:00Z"),
  donemSonuclari: null,
  envanter: null,
  sprintId: null,
  ilerleme: {
    donemler: ["d1"],
    isaretler: [
      {
        donem: "d1",
        yetkinlikId: "y1",
        yetkinlikAdi: "İletişim",
        duzey: "katilimci",
        ekipId: "e1",
        ekipAdi: "Arı",
        katilimciId: "k1",
        katilimciAdi: "Ali Demir",
        tur: "geriledi",
        kaynak: "iki_donem",
        esik: 0.2,
        varsayilanEsik: false,
        degisim: -0.4,
      },
      {
        donem: "d1",
        yetkinlikId: "y1",
        yetkinlikAdi: "İletişim",
        duzey: "program",
        ekipId: null,
        ekipAdi: null,
        katilimciId: null,
        katilimciAdi: null,
        tur: "ilerleme_yok",
        kaynak: "iki_donem",
        esik: 0.2,
        varsayilanEsik: false,
        degisim: 0.1,
      },
    ],
  },
};

describe("YazdirmaRaporuIcerigi (E5-T08 · PDF)", () => {
  const html = renderToStaticMarkup(<YazdirmaRaporuIcerigi girdi={girdi} />);

  it("yalnız yazdırırken görünür", () => {
    expect(html).toContain("data-yazdirma-raporu");
    expect(html).toMatch(/class="hidden [^"]*print:flex/);
  });

  it("dönem, tarih aralığı, dışa aktarma tarihi ve ölçek yazar", () => {
    expect(html).toContain("Sprint 2");
    expect(html).toContain("08.12.2026 – 21.12.2026");
    expect(html).toContain("13.12.2026 13:30");
    expect(html).toContain("1–5 ölçeğinde");
  });

  it("CSV ile aynı bölümler; kişi adı ve katılımcı düzeyi işaret yok", () => {
    expect(html).toContain("Program ve ekip dönem sonuçları");
    expect(html).toContain("Envanter ilerlemesi");
    expect(html).toContain("İlerlemeyen yetkinlikler · program ve ekip");
    expect(html).toContain("İlerleme yok");
    expect(html).not.toContain("Ali Demir");
    expect(html).not.toContain("Geriledi");
  });
});
