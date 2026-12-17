import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Modal Server Action'ları içe aktarır; bu test yalnız çizimi denetler.
vi.mock("./actions", () => ({
  adSoyadKaydet: vi.fn(),
  fotografKaldir: vi.fn(),
  fotografYukle: vi.fn(),
}));

const { ProfilDugmesi } = await import("./ProfilDugmesi");

const PROFIL = {
  ad: "Ayşe",
  soyad: "Yılmaz",
  eposta: "ayse@ornek.dev",
  rolEtiketi: "Direktörlük",
  fotografAdresi: null,
};

describe("ProfilDugmesi", () => {
  it("ad soyad ve Direktörlük görünür (AC-1)", () => {
    const html = renderToStaticMarkup(<ProfilDugmesi profil={PROFIL} />);
    expect(html).toContain("Ayşe Yılmaz");
    expect(html).toContain("Direktörlük");
    expect(html).toContain('aria-haspopup="dialog"');
  });

  it("fotoğraf yoksa baş harfler görünür (AC-2)", () => {
    const html = renderToStaticMarkup(<ProfilDugmesi profil={PROFIL} />);
    expect(html).toContain(">AY<");
    expect(html).not.toContain("<img");
  });

  it("fotoğraf varsa resim çizilir", () => {
    const html = renderToStaticMarkup(
      <ProfilDugmesi
        profil={{ ...PROFIL, fotografAdresi: "https://ornek.dev/p.jpg" }}
      />,
    );
    expect(html).toContain("<img");
    expect(html).toContain("https://ornek.dev/p.jpg");
  });

  it("modal açılışta kapalıdır ve Hesap bölümü seçilidir (AC-4)", () => {
    const html = renderToStaticMarkup(<ProfilDugmesi profil={PROFIL} />);
    expect(html).toContain("<dialog");
    expect(html).not.toMatch(/<dialog[^>]*\sopen/);
    expect(html).toMatch(/aria-selected="true"[^>]*>Hesap</);
  });
});
