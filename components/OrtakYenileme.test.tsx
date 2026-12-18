import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";

import { OrtakYenileme } from "./OrtakYenileme";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const GUNCELLEME: SonGuncellemeVerisi = {
  durum: "var",
  zamanMetni: "10.12.2026 02:05",
  sonuc: "success",
  sonucMetni: "Başarılı",
};

function ciz(hata: boolean, icerik: string | null) {
  return renderToStaticMarkup(
    <OrtakYenileme
      hata={hata}
      sonGuncelleme={GUNCELLEME}
      bos={<p>Toplam: —</p>}
    >
      {icerik === null ? null : <p>{icerik}</p>}
    </OrtakYenileme>,
  );
}

describe("OrtakYenileme (T-52.2)", () => {
  it("son başarılı güncellemenin tarih ve saati ve Yenile düğmesi görünüyor", () => {
    const html = ciz(false, "Tablo");
    expect(html).toContain("Son başarılı güncelleme:");
    expect(html).toContain("10.12.2026 02:05");
    expect(html).toContain("Yenile");
    expect(html).toContain("Tablo");
    expect(html).not.toContain('role="alert"');
  });

  it("ilk yükleme hatasında hata, Tekrar dene ve sayılar '—'", () => {
    const html = ciz(true, null);
    expect(html).toContain('role="alert"');
    expect(html).toContain("Veri alınamadı.");
    expect(html).toContain("Tekrar dene");
    expect(html).toContain("Toplam: —");
  });

  it("kısmi başarılı güncelleme sayılıyor, yanında 'Bazı kayıtlar alınamadı.'", () => {
    const html = renderToStaticMarkup(
      <OrtakYenileme
        hata={false}
        sonGuncelleme={{
          durum: "var",
          zamanMetni: "10.12.2026 03:05",
          sonuc: "partial",
          sonucMetni: "Kısmi başarılı",
        }}
        bos={null}
      >
        <p>Tablo</p>
      </OrtakYenileme>,
    );
    expect(html).toContain("10.12.2026 03:05");
    expect(html).toContain("Kısmi başarılı");
    expect(html).toContain("Bazı kayıtlar alınamadı.");
    // Tam başarılıda uyarı yok.
    expect(ciz(false, "Tablo")).not.toContain("Bazı kayıtlar alınamadı.");
  });

  it("güncelleme kaydı yoksa bunu söylüyor", () => {
    const html = renderToStaticMarkup(
      <OrtakYenileme
        hata={false}
        sonGuncelleme={{ durum: "yok", metin: "Henüz güncelleme kaydı yok" }}
        bos={null}
      >
        <p>Tablo</p>
      </OrtakYenileme>,
    );
    expect(html).toContain(
      "Son başarılı güncelleme: Henüz güncelleme kaydı yok",
    );
  });
});

describe("OrtakYenileme · ClickUp güncelleme uyarısı (E4-T08)", () => {
  function cizUyari(
    kaynakUyarisi: Parameters<typeof OrtakYenileme>[0]["kaynakUyarisi"],
    sonGuncelleme: SonGuncellemeVerisi = GUNCELLEME,
  ) {
    return renderToStaticMarkup(
      <OrtakYenileme
        hata={false}
        sonGuncelleme={sonGuncelleme}
        bos={null}
        kaynakUyarisi={kaynakUyarisi}
      >
        <p>Tablo</p>
      </OrtakYenileme>,
    );
  }

  it("son senkron başarısızsa uyarı çıkar; veri ve son başarılı zaman kalır", () => {
    const html = cizUyari({
      tur: "basarisiz",
      metin: "ClickUp verisi güncellenemedi.",
    });
    expect(html).toContain("ClickUp verisi güncellenemedi.");
    expect(html).toContain("Son başarılı güncelleme:");
    expect(html).toContain("10.12.2026 02:05");
    expect(html).toContain("Tablo");
  });

  it("kısmi senkronda 'x görev alınamadı' yazar, genel kısmi metni çıkmaz", () => {
    const html = cizUyari(
      { tur: "kismi", alinamayan: 3, metin: "3 görev alınamadı." },
      {
        durum: "var",
        zamanMetni: "10.12.2026 03:05",
        sonuc: "partial",
        sonucMetni: "Kısmi başarılı",
      },
    );
    expect(html).toContain("3 görev alınamadı.");
    expect(html).not.toContain("Bazı kayıtlar alınamadı.");
  });

  it("sonraki başarılı senkronda uyarı kalkar", () => {
    const html = cizUyari({ tur: "yok" });
    expect(html).not.toContain("ClickUp verisi güncellenemedi.");
    expect(html).not.toContain("görev alınamadı");
    expect(html).toContain("Tablo");
  });

  it("uyarı verilmeyen ekranlarda (Katılım, Üretim, Gelişim) çıkmaz", () => {
    const html = ciz(false, "Tablo");
    expect(html).not.toContain("ClickUp verisi güncellenemedi.");
    expect(html).not.toContain("görev alınamadı");
  });
});

describe("OrtakYenileme · kaynak uyarı alanı (E4-T07)", () => {
  const KISMI: SonGuncellemeVerisi = {
    durum: "var",
    zamanMetni: "16.12.2026 09:40",
    sonuc: "partial",
    sonucMetni: "Kısmi başarılı",
    alinamayan: 3,
  };

  function kaynakla(
    kaynak: "gunluk" | "marketplace" | "degerlendirme",
    hata: boolean,
    sonGuncelleme: SonGuncellemeVerisi,
    icerik: string | null,
  ) {
    return renderToStaticMarkup(
      <OrtakYenileme
        hata={hata}
        sonGuncelleme={sonGuncelleme}
        kaynak={kaynak}
        bos={<p>Toplam: —</p>}
      >
        {icerik === null ? null : <p>{icerik}</p>}
      </OrtakYenileme>,
    );
  }

  it("başarısız okumada her kaynak kendi uyarısını ve son başarılı zamanı gösterir", () => {
    const gunluk = kaynakla("gunluk", true, GUNCELLEME, null);
    expect(gunluk).toContain("Dijital Günlük&#x27;e şu an ulaşılamıyor.");
    expect(gunluk).toContain("10.12.2026 02:05");
    expect(gunluk).toContain("Tekrar dene");
    expect(kaynakla("marketplace", true, GUNCELLEME, null)).toContain(
      "Marketplace&#x27;e şu an ulaşılamıyor.",
    );
    expect(kaynakla("degerlendirme", true, GUNCELLEME, null)).toContain(
      "360° Değerlendirme&#x27;ye şu an ulaşılamıyor.",
    );
  });

  it("hiç başarılı okuma yoksa 'Veri yok' ve son başarılı güncelleme '—'", () => {
    const html = kaynakla(
      "gunluk",
      true,
      { durum: "yok", metin: "Henüz güncelleme kaydı yok" },
      null,
    );
    expect(html).toContain("Veri yok.");
    expect(html).toContain("Son başarılı güncelleme: —");
    expect(html).not.toContain("Henüz güncelleme kaydı yok");
  });

  it("kısmi okumada 'x kayıt alınamadı.' yazar; sayı yoksa genel kısmi metni", () => {
    const html = kaynakla("marketplace", false, KISMI, "Tablo");
    expect(html).toContain("3 kayıt alınamadı.");
    expect(html).not.toContain("Bazı kayıtlar alınamadı.");
    expect(
      kaynakla("marketplace", false, { ...KISMI, alinamayan: null }, "Tablo"),
    ).toContain("Bazı kayıtlar alınamadı.");
  });

  it("okuma başarılı olunca uyarı kalkar, Yenile görünür", () => {
    const html = kaynakla("gunluk", false, GUNCELLEME, "Tablo");
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain("ulaşılamıyor");
    expect(html).toContain("Yenile");
    expect(html).toContain("Tablo");
  });

  it("bir kaynağın hatası öteki kaynağın görünümüne geçmez", () => {
    // Günlük okunamıyor; aynı istekte Marketplace görünümü kendi sonucuyla çizilir.
    const gunluk = kaynakla("gunluk", true, GUNCELLEME, null);
    const uretim = kaynakla("marketplace", false, GUNCELLEME, "Ürünler");
    expect(gunluk).toContain("ulaşılamıyor");
    expect(uretim).not.toContain("ulaşılamıyor");
    expect(uretim).toContain("Ürünler");
  });

  it("yenileDugmesi false ise Yenile düğmesi yok, son güncelleme kalır", () => {
    const html = renderToStaticMarkup(
      <OrtakYenileme
        hata={false}
        sonGuncelleme={GUNCELLEME}
        bos={<p>—</p>}
        yenileDugmesi={false}
      >
        <p>Tablo</p>
      </OrtakYenileme>,
    );
    expect(html).toContain("10.12.2026 02:05");
    expect(html).not.toContain("Yenile");
  });
});
