import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { EkranEtkinligi } from "./etkinlikler";
import { MiniAyTakvimi } from "./MiniAyTakvimi";
import { GunKarti, TakvimKareleri } from "./TakvimKareleri";

const SIMDI = new Date("2026-12-22T09:00:00Z");

function etkinlik(ek: Partial<EkranEtkinligi>): EkranEtkinligi {
  return {
    id: "1",
    gun: "2026-12-09",
    ad: "Program günü",
    turAdi: "Program günü",
    turKodu: null,
    turGrubu: "sprint",
    baslangicAni: "2026-12-09T06:00:00Z",
    bitisAni: "2026-12-09T14:00:00Z",
    tarihMetni: "09.12.2026",
    baslangicSaati: "09:00",
    bitisSaati: "17:00",
    kayit: {} as EkranEtkinligi["kayit"],
    katilim: {} as EkranEtkinligi["katilim"],
    ...ek,
  };
}

const HAFTALIK = etkinlik({
  id: "2",
  ad: "Haftalık değerlendirme",
  turGrubu: "toplanti",
  baslangicAni: "2026-12-09T11:00:00Z",
  baslangicSaati: "14:00",
  katilim: null,
});

describe("GunKarti", () => {
  it("günün bütün etkinlikleri ad, saat, tür ve kendi durumuyla", () => {
    const html = renderToStaticMarkup(
      <GunKarti etkinlikler={[etkinlik({}), HAFTALIK]} simdi={SIMDI} />,
    );
    expect(html).toContain("Program günü");
    expect(html).toContain("09:00 · Sprint");
    expect(html).toContain("Gerçekleşti");
    expect(html).toContain("14:00 · Toplantı");
    expect(html).toContain("Kayıt yok");
  });

  it("gelecek etkinlik Planlandı", () => {
    const html = renderToStaticMarkup(
      <GunKarti
        etkinlikler={[
          etkinlik({
            baslangicAni: "2026-12-30T06:00:00Z",
            bitisAni: "2026-12-30T14:00:00Z",
            katilim: null,
          }),
        ]}
        simdi={SIMDI}
      />,
    );
    expect(html).toContain("Planlandı");
    expect(html).not.toContain("Kayıt yok");
  });
});

it("mini ay takviminin altında yazı yok; tür simgeyle, bilgi düğmede", () => {
  const html = renderToStaticMarkup(
    <MiniAyTakvimi
      ay="2026-12-01"
      etkinlikler={[etkinlik({}), HAFTALIK]}
      simdi={SIMDI}
      bugun="2026-12-22"
      seciliGun={null}
      gunSec={() => {}}
    />,
  );
  expect(html).not.toContain("data-acik");
  expect(html).not.toContain("Takvim işaretleri");
  expect(html).toContain("stroke-tur-toplanti");
  expect(html).toContain(
    "09.12.2026: 09:00 Program günü, Sprint, Gerçekleşti; 14:00 Haftalık değerlendirme, Toplantı, Kayıt yok",
  );
});

it("kart açılışta kapalı; bilgi günün düğmesinde okunur", () => {
  const html = renderToStaticMarkup(
    <TakvimKareleri
      ay="2026-12-01"
      etkinlikler={[etkinlik({}), HAFTALIK]}
      simdi={SIMDI}
      bugun="2026-12-22"
      seciliGun={null}
      gunSec={() => {}}
    />,
  );
  expect(html).not.toContain("data-acik");
  expect(html).toContain(
    "09.12.2026: 09:00 Program günü, Sprint, Gerçekleşti; 14:00 Haftalık değerlendirme, Toplantı, Kayıt yok",
  );
});
