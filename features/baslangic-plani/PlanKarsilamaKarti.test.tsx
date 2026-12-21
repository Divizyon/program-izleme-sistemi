import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { planiEpicKartlarinaSuz } from "@/lib/plan-epicleri";
import {
  planKarsilamaOrani,
  TESLIM_HEDEFI_YOK_METNI,
} from "@/lib/plan-karsilama-orani";
import type { SprintBaslangicPlani } from "@/lib/sprint-baslangic-plani";
import type { EpicGuncelDurumu } from "@/lib/teslim-etiketi";

import { PlanKarsilamaKarti } from "./PlanKarsilamaKarti";

const kayit: SprintBaslangicPlani = {
  sprintId: 6,
  kayitZamani: "2026-12-01T06:00:00.000Z",
  epicler: [
    {
      id: "E-1",
      ad: "Giriş ekranı",
      ekip: "izleme",
      ilkTeslimTarihi: "2026-12-03",
    },
    {
      id: "E-2",
      ad: "Devam listesi",
      ekip: "izleme",
      ilkTeslimTarihi: "2026-12-05",
    },
    {
      id: "E-3",
      ad: "360 özet",
      ekip: "izleme",
      ilkTeslimTarihi: "2026-12-08",
    },
    {
      id: "E-4",
      ad: "Plan ekranı",
      ekip: "izleme",
      ilkTeslimTarihi: "2026-12-10",
    },
    {
      id: "E-5",
      ad: "Gelecek epic",
      ekip: "izleme",
      ilkTeslimTarihi: "2026-12-18",
    },
    { id: "E-6", ad: "Tarihsiz epic", ekip: "izleme", ilkTeslimTarihi: null },
    {
      id: "K-1",
      ad: "Epic etiketsiz kart",
      ekip: "izleme",
      ilkTeslimTarihi: "2026-12-04",
    },
  ],
};

const etiketler = new Map<string, string[]>([
  ["E-1", ["pi-e1"]],
  ["E-2", ["pi-e1"]],
  ["E-3", ["pi-e2"]],
  ["E-4", ["pi-e2"]],
  ["E-5", ["pi-e3"]],
  ["E-6", ["pi-e3"]],
  ["K-1", ["bug"]],
]);

const guncelDurumlar = new Map<string, EpicGuncelDurumu>([
  ["E-1", { durum: "closed", kapanisZamani: "2026-12-02T10:00:00Z" }],
  ["E-2", { durum: "closed", kapanisZamani: "2026-12-06T10:00:00Z" }],
  ["E-3", { durum: "closed", kapanisZamani: "2026-12-08T10:00:00Z" }],
  ["E-4", { durum: "in progress", kapanisZamani: null }],
  ["E-5", { durum: "closed", kapanisZamani: "2026-12-04T10:00:00Z" }],
  ["E-6", { durum: "closed", kapanisZamani: "2026-12-04T10:00:00Z" }],
  ["K-1", { durum: "in progress", kapanisZamani: null }],
]);

describe("PlanKarsilamaKarti", () => {
  it("seçilen tarihe göre plan karşılama oranını (%75 (3/4)) ve ilerleme çubuğunu gösterir", () => {
    const plan = planiEpicKartlarinaSuz(kayit, etiketler);
    const sonuc = planKarsilamaOrani(
      { kayit: plan, guncelDurumlar },
      "2026-12-10",
    );
    const html = renderToStaticMarkup(
      <PlanKarsilamaKarti sonuc={sonuc} secilenGun="2026-12-10" />,
    );

    expect(html).toContain("Plan karşılama oranı");
    expect(html).toContain("10.12.2026");
    expect(html).toContain("%75 (3/4)");
    expect(html).toContain("4 epic kartından 3 tanesi kapalı");
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="75"');
  });

  it("seçilen tarihten sonra kapanan epic'i o gün için kapalı saymaz", () => {
    const plan = planiEpicKartlarinaSuz(kayit, etiketler);
    const sonuc = planKarsilamaOrani(
      { kayit: plan, guncelDurumlar },
      "2026-12-05",
    );
    const html = renderToStaticMarkup(
      <PlanKarsilamaKarti sonuc={sonuc} secilenGun="2026-12-05" />,
    );

    // 5 Aralık'a kadar E-1 (2 Aralık kapalı) ve E-2 (6 Aralık kapalı -> o gün açık) planlı.
    expect(html).toContain("05.12.2026");
    expect(html).toContain("%50 (1/2)");
  });

  it("seçilen güne kadar teslim hedefi yoksa 'Teslim hedefi yok' gösterir, ilerleme çubuğu çizmez", () => {
    const plan = planiEpicKartlarinaSuz(kayit, etiketler);
    const sonuc = planKarsilamaOrani(
      { kayit: plan, guncelDurumlar },
      "2026-12-01",
    );
    const html = renderToStaticMarkup(
      <PlanKarsilamaKarti sonuc={sonuc} secilenGun="2026-12-01" />,
    );

    expect(html).toContain("01.12.2026");
    expect(html).toContain(TESLIM_HEDEFI_YOK_METNI);
    expect(html).not.toContain('role="progressbar"');
  });
});
