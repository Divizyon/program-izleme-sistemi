import { afterEach, describe, expect, it, vi } from "vitest";

// İstek içindeki davranış (Performans 2, T-0.15): next/server · after taklit
// edilir; ertelenen işler elle çalıştırılır. İstek dışındaki davranış
// (after kullanılamaz, iş hemen yapılır) okuma-logu.test.ts'te.
const ertelenenler: (() => Promise<void>)[] = [];
vi.mock("next/server", () => ({
  after: (is: () => Promise<void>) => {
    ertelenenler.push(is);
  },
}));

const { loguDene, yanittanSonra } = await import("./okuma-logu");

afterEach(() => {
  ertelenenler.length = 0;
  vi.restoreAllMocks();
});

describe("loguDene · istek içinde", () => {
  it("log satırını yanıttan sonraya bırakır; okuma yazımı beklemez", async () => {
    const yaz = vi.fn(async () => {});
    await loguDene("gunluk", yaz);
    expect(yaz).not.toHaveBeenCalled();
    expect(ertelenenler).toHaveLength(1);

    await ertelenenler[0]();
    expect(yaz).toHaveBeenCalledOnce();
  });

  it("yazılamazsa sunucu log'una düşer, hata dışarı çıkmaz", async () => {
    const konsol = vi.spyOn(console, "error").mockImplementation(() => {});
    await loguDene("degerlendirme", async () => {
      throw new Error("bağlantı koptu");
    });
    await expect(ertelenenler[0]()).resolves.toBeUndefined();
    expect(konsol).toHaveBeenCalledWith("[import-log] satır yazılamadı", {
      kaynak: "degerlendirme",
      mesaj: "bağlantı koptu",
    });
  });
});

describe("yanittanSonra", () => {
  it("istek içinde işi erteler, dönen söz hemen tamamlanır", async () => {
    let yapildi = false;
    await yanittanSonra(async () => {
      yapildi = true;
    });
    expect(yapildi).toBe(false);
    await ertelenenler[0]();
    expect(yapildi).toBe(true);
  });
});

describe("okumaSonucunuKaydet · bu istekteki okuma", () => {
  it("istek dışında (React cache kayıt tutmaz) okuma yok sayılır", async () => {
    const { okumaSonucunuKaydet, buIstektekiOkuma } =
      await import("./okuma-logu");
    okumaSonucunuKaydet("gunluk", "success", new Date());
    // Ekran bu durumda import_log'daki son başarılı okumaya döner.
    expect(buIstektekiOkuma("gunluk")).toBeNull();
  });
});
