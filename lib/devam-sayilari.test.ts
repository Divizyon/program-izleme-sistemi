import { describe, expect, it } from "vitest";

import {
  bireyselEtkinlikDevami,
  ekipEtkinlikDevami,
  type Etkinlik,
  type EtkinlikKaydi,
} from "@/lib/devam";
import { DevamSayilari, type DevamSayisiIstegi } from "@/lib/devam-sayilari";

// izleme.gunluk_devam_sayilari'nın kuralı (divizyon-veri#319): etkinlik
// p_etkinlikler'de, pencerede ve kişinin başlangıcından sonra; kaydı
// olmayan etkinlik Katılmadı.
function sahteOkuyucu(
  kayitlar: EtkinlikKaydi[],
  tum: Etkinlik[],
  cagrilar: DevamSayisiIstegi[],
) {
  return async (istek: DevamSayisiIstegi) => {
    cagrilar.push(istek);
    const secili = tum.filter((e) => istek.etkinlikler.includes(e.id));
    return istek.kisiler.flatMap((k) =>
      istek.pencereler.map((p) => {
        const s = {
          katildi: 0,
          katilmadi: 0,
          online: 0,
          mazeretli: 0,
          payda: 0,
        };
        for (const e of secili) {
          if (e.gun < p.bas || e.gun > p.bit || e.gun < k.baslangic) continue;
          const d =
            kayitlar.find(
              (r) => r.katilimciId === k.id && r.etkinlikId === e.id,
            )?.durum ?? "absent";
          s.payda++;
          if (d === "attended" || d === "online") s.katildi++;
          else s.katilmadi++;
          if (d === "online") s.online++;
          if (d === "excused") s.mazeretli++;
        }
        return { anahtar: p.anahtar, kisi_id: k.id, ...s };
      }),
    );
  };
}

const gunler = [
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-08",
  "2026-12-09",
];
const etkinlikler: Etkinlik[] = gunler.map((gun, i) => ({
  id: String(i + 1),
  gun,
  senkronBasarili: true,
}));
const durumlar = ["attended", "absent", "excused", "online"] as const;
const kayitlar: EtkinlikKaydi[] = ["a", "b", "c"].flatMap((k, ki) =>
  etkinlikler
    .filter((_, i) => (i + ki) % 3 !== 0)
    .map((e, i) => ({
      katilimciId: k,
      etkinlikId: e.id,
      durum: durumlar[(i + ki) % 4],
    })),
);
const uyeler = [
  { id: "a", baslangic: "2026-12-01", aktif: true },
  { id: "b", baslangic: "2026-12-02", aktif: true },
  { id: "c", baslangic: "2026-12-01", aktif: false },
];
const bugun = "2026-12-08";

describe("DevamSayilari", () => {
  it("eski kayıt hesabıyla aynı sayıları tek çağrıda verir", async () => {
    const cagrilar: DevamSayisiIstegi[] = [];
    const sayilar = new DevamSayilari(
      sahteOkuyucu(kayitlar, etkinlikler, cagrilar),
    );
    const eski = { etkinlikler, kayitlar, bugun };
    const yeni = { etkinlikler, kayitlar: [], bugun, sayilar };
    const hafta = (g: typeof eski) => ({
      ...g,
      etkinlikler: g.etkinlikler.slice(0, 3),
    });
    const hesap = (g: typeof eski) => [
      ...uyeler.map((u) => bireyselEtkinlikDevami(u.id, u.baslangic, g)),
      ekipEtkinlikDevami(uyeler, g),
      ekipEtkinlikDevami(uyeler, hafta(g)),
    ];
    const sonuc = await sayilar.hesapla(() => hesap(yeni));
    expect(sonuc).toEqual(hesap(eski).map((s) => ({ ...s, kayitEksik: 0 })));
    expect(cagrilar).toHaveLength(1);
  });

  it("hesapla dışında sayı istenirse hata verir", () => {
    const sayilar = new DevamSayilari(async () => []);
    expect(() =>
      bireyselEtkinlikDevami("a", "2026-12-01", {
        etkinlikler,
        kayitlar: [],
        bugun,
        sayilar,
      }),
    ).toThrow(/hesapla/);
  });

  it("aralık dışı boşluklu alt kümeyi ayrı çağrıda doğru sayar", async () => {
    const cagrilar: DevamSayisiIstegi[] = [];
    const sayilar = new DevamSayilari(
      sahteOkuyucu(kayitlar, etkinlikler, cagrilar),
    );
    const atlamali = [etkinlikler[0], etkinlikler[2]];
    const tum = await sayilar.hesapla(() => [
      bireyselEtkinlikDevami("a", "2026-12-01", {
        etkinlikler,
        kayitlar: [],
        bugun,
        sayilar,
      }),
      bireyselEtkinlikDevami("a", "2026-12-01", {
        etkinlikler: atlamali,
        kayitlar: [],
        bugun,
        sayilar,
      }),
    ]);
    expect(tum[1]).toEqual({
      ...bireyselEtkinlikDevami("a", "2026-12-01", {
        etkinlikler: atlamali,
        kayitlar,
        bugun,
      }),
      kayitEksik: 0,
    });
    expect(cagrilar).toHaveLength(2);
  });
});
