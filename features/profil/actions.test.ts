import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const yenile = vi.fn();
vi.mock("next/cache", () => ({ refresh: () => yenile() }));

const oturum = vi.fn();
vi.mock("@/lib/oturum", () => ({ oturumuOku: () => oturum() }));

const KISI = "11111111-2222-3333-4444-555555555555";
const ESKI = `${KISI}/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.jpg`;

// Supabase istemcisinin bu dosyanın kullandığı kadarı.
let eskiSatir: { data: { avatar_url: string | null } | null; error: unknown };
let guncelleme: { data: { id: string }[] | null; error: unknown };
let yukleme: { error: unknown };
const guncellenen: unknown[] = [];
const yuklenen: string[] = [];
const silinen: string[][] = [];

function sorgu() {
  const z = {
    select: () => z,
    eq: () => z,
    maybeSingle: async () => eskiSatir,
    update: (deger: unknown) => {
      guncellenen.push(deger);
      return {
        eq: () => ({ select: async () => guncelleme }),
      };
    },
  };
  return z;
}

const girisDene = vi.fn();
const parolaYaz = vi.fn();
vi.mock("@/lib/supabase/sunucu", () => ({
  sunucuIstemcisi: async () => ({
    auth: {
      getUser: async () => ({ data: { user: { email: "a@divizyon.test" } } }),
      signInWithPassword: (g: unknown) => girisDene(g),
      updateUser: (g: unknown) => parolaYaz(g),
    },
    schema: () => ({ from: () => sorgu() }),
    storage: {
      from: () => ({
        upload: async (yol: string) => {
          yuklenen.push(yol);
          return yukleme;
        },
        remove: async (yollar: string[]) => {
          silinen.push(yollar);
          return { error: null };
        },
      }),
    },
  }),
}));

const { adSoyadKaydet, fotografKaldir, fotografYukle, parolaDegistir } =
  await import("./actions");

function jpegFormu(tur = "image/jpeg", baytlar = [0xff, 0xd8, 0xff, 0xe0]) {
  const form = new FormData();
  form.set(
    "fotograf",
    new File([new Uint8Array(baytlar)], "p.jpg", { type: tur }),
  );
  return form;
}

beforeEach(() => {
  oturum.mockReturnValue({ kullaniciId: KISI, rol: "direktor" });
  eskiSatir = { data: { avatar_url: ESKI }, error: null };
  guncelleme = { data: [{ id: KISI }], error: null };
  yukleme = { error: null };
  guncellenen.length = 0;
  yuklenen.length = 0;
  silinen.length = 0;
  yenile.mockClear();
});

describe("adSoyadKaydet", () => {
  it("ad ve soyadı kırpıp kaydeder, sayfayı yeniler", async () => {
    expect(await adSoyadKaydet({ ad: " Ayşe ", soyad: " Yılmaz " })).toEqual({
      tamam: true,
    });
    expect(guncellenen).toEqual([{ name: "Ayşe", surname: "Yılmaz" }]);
    expect(yenile).toHaveBeenCalledOnce();
  });

  it("boş ad kaydedilmez", async () => {
    expect(await adSoyadKaydet({ ad: " ", soyad: "Yılmaz" })).toEqual({
      hata: "Ad boş bırakılamaz.",
    });
    expect(guncellenen).toEqual([]);
  });

  it("rolü olmayan oturum yazamaz", async () => {
    oturum.mockReturnValue({ kullaniciId: KISI, rol: null });
    const sonuc = await adSoyadKaydet({ ad: "Ayşe", soyad: "" });
    expect(sonuc).toHaveProperty("hata");
    expect(guncellenen).toEqual([]);
  });

  it("hiç satır güncellenmezse hata", async () => {
    guncelleme = { data: [], error: null };
    expect(await adSoyadKaydet({ ad: "Ayşe", soyad: "" })).toHaveProperty(
      "hata",
    );
    expect(yenile).not.toHaveBeenCalled();
  });
});

describe("fotografYukle", () => {
  it("yeni fotoğrafı kendi klasörüne yükler, kaydeder, eskisini siler", async () => {
    expect(await fotografYukle(jpegFormu())).toEqual({ tamam: true });
    expect(yuklenen).toHaveLength(1);
    expect(yuklenen[0]).toMatch(new RegExp(`^${KISI}/[0-9a-f-]{36}\\.jpg$`));
    expect(guncellenen).toEqual([{ avatar_url: yuklenen[0] }]);
    expect(silinen).toEqual([[ESKI]]);
    expect(yenile).toHaveBeenCalledOnce();
  });

  it("JPEG olmayan içerik yüklenmez", async () => {
    const sonuc = await fotografYukle(
      jpegFormu("image/jpeg", [0x89, 0x50, 0x4e]),
    );
    expect(sonuc).toEqual({ hata: "Fotoğraf JPEG biçiminde olmalı." });
    expect(yuklenen).toEqual([]);
  });

  it("dosya yoksa yüklenmez", async () => {
    expect(await fotografYukle(new FormData())).toHaveProperty("hata");
    expect(yuklenen).toEqual([]);
  });

  it("yükleme başarısızsa eski fotoğraf yerinde kalır", async () => {
    yukleme = { error: { message: "sınır" } };
    expect(await fotografYukle(jpegFormu())).toHaveProperty("hata");
    expect(guncellenen).toEqual([]);
    expect(silinen).toEqual([]);
  });

  it("kayıt başarısızsa yeni dosya silinir, eskisi kalır", async () => {
    guncelleme = { data: null, error: { code: "42501" } };
    expect(await fotografYukle(jpegFormu())).toHaveProperty("hata");
    expect(silinen).toEqual([[yuklenen[0]]]);
    expect(yenile).not.toHaveBeenCalled();
  });

  it("eski yol kendi klasöründe değilse silinmez", async () => {
    eskiSatir = { data: { avatar_url: "baskasi/x.jpg" }, error: null };
    expect(await fotografYukle(jpegFormu())).toEqual({ tamam: true });
    expect(silinen).toEqual([]);
  });
});

describe("fotografKaldir", () => {
  it("avatar_url'i boşaltır ve dosyayı siler", async () => {
    expect(await fotografKaldir()).toEqual({ tamam: true });
    expect(guncellenen).toEqual([{ avatar_url: null }]);
    expect(silinen).toEqual([[ESKI]]);
  });

  it("kayıt başarısızsa dosya silinmez", async () => {
    guncelleme = { data: null, error: { code: "42501" } };
    expect(await fotografKaldir()).toHaveProperty("hata");
    expect(silinen).toEqual([]);
  });
});

describe("parolaDegistir", () => {
  const girdi = {
    mevcut: "eskiParola1",
    yeni: "yeniParola1",
    tekrar: "yeniParola1",
  };
  beforeEach(() => {
    girisDene.mockReset().mockResolvedValue({ error: null });
    parolaYaz.mockReset().mockResolvedValue({ error: null });
    oturum.mockResolvedValue({ kullaniciId: KISI, rol: "direktor" });
  });

  it("mevcut parola doğruysa değiştirir", async () => {
    expect(await parolaDegistir(girdi)).toEqual({ tamam: true });
    expect(parolaYaz).toHaveBeenCalledWith({ password: "yeniParola1" });
  });

  it("mevcut parola yanlışsa değiştirmez", async () => {
    girisDene.mockResolvedValue({ error: { code: "invalid_credentials" } });
    expect(await parolaDegistir(girdi)).toEqual({
      hata: "Mevcut parola hatalı.",
    });
    expect(parolaYaz).not.toHaveBeenCalled();
  });

  it.each([
    [{ yeni: "kisa", tekrar: "kisa" }],
    [{ tekrar: "baska" }],
    [{ yeni: "eskiParola1", tekrar: "eskiParola1" }],
    [{ mevcut: "" }],
  ])("geçersiz girdide hiç denemez: %j", async (fark) => {
    expect(await parolaDegistir({ ...girdi, ...fark })).toHaveProperty("hata");
    expect(girisDene).not.toHaveBeenCalled();
  });

  it("oturum yoksa değiştirmez", async () => {
    oturum.mockResolvedValue(null);
    expect(await parolaDegistir(girdi)).toHaveProperty("hata");
    expect(girisDene).not.toHaveBeenCalled();
  });
});
