import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/components/FiltreFormu", () => ({
  FiltreFormu: ({ children }: { children: React.ReactNode }) => (
    <form>{children}</form>
  ),
}));

import { arsivSatiri, type ArsivSatiri } from "./arsiv";
import { ArsivBolumu } from "./ArsivBolumu";
import type { ArsivOkumasi } from "./arsiv-verisi";

const ID = "11111111-1111-4111-8111-111111111111";
const satir: ArsivSatiri = arsivSatiri({
  id: ID,
  report_type: "monthly",
  month: "2026-11-01",
  sprint_id: null,
  taken_by: "u-1",
  taken_at: "2026-12-17T11:30:00Z",
  xlsx_path: "a.xlsx",
  pdf_path: "a.pdf",
})!;
const okuma: ArsivOkumasi = {
  durum: "tamam",
  satirlar: [satir],
  sprintAdlari: new Map(),
  kisiAdlari: new Map([["u-1", "Örnek Direktör"]]),
};
const ciz = (p: Partial<Parameters<typeof ArsivBolumu>[0]>) =>
  renderToStaticMarkup(
    <ArsivBolumu
      okuma={okuma}
      filtre={{ tur: null, donem: null }}
      acik={null}
      ay={null}
      sprint={null}
      {...p}
    />,
  );

describe("ArsivBolumu", () => {
  it("liste, saklama notu ve filtre", () => {
    const html = ciz({});
    expect(html).toContain("Kasım 2026");
    expect(html).toContain("17.12.2026 14:30");
    expect(html).toContain("Örnek Direktör");
    expect(html).toContain("1 yıl saklanır");
    expect(html).toContain('name="arsiv_tur"');
  });

  it("arşiv boşsa 'Henüz rapor alınmadı', filtre yok", () => {
    const html = ciz({ okuma: { ...okuma, satirlar: [] } });
    expect(html).toContain("Henüz rapor alınmadı");
    expect(html).not.toContain('name="arsiv_tur"');
  });

  it("kayıt açılamazsa hata görünür, liste yerinde kalır (US-9.3.3 · AC-5)", () => {
    const html = ciz({ acik: { durum: "hata" } });
    expect(html).toContain("Rapor açılamadı");
    expect(html).toContain(`data-arsiv-kaydi="${ID}"`);
  });

  it("açılan rapor: 'halidir' notu, içerik ve iki indirme bağlantısı", () => {
    const html = ciz({
      acik: {
        durum: "tamam",
        satir,
        icerik: {
          baslik: "Aylık gösterge raporu · Kasım 2026",
          ustBilgi: [["Program", "Program 2026"]],
          notlar: [],
          tablolar: [
            {
              baslik: "Göstergeler",
              sutunlar: ["Gösterge", "Değer"],
              satirlar: [["Devam oranı", "%82"]],
            },
          ],
        },
      },
    });
    expect(html).toContain("Bu rapor 17.12.2026 14:30 tarihindeki halidir");
    expect(html).toContain("%82");
    expect(html).toContain(`/raporlar/arsiv/${ID}?bicim=xlsx`);
    expect(html).toContain(`/raporlar/arsiv/${ID}?bicim=pdf`);
    expect(html).toContain('aria-current="true"');
  });
});
