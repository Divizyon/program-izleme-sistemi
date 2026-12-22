import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Modal Server Action'ları içe aktarır; bu test yalnız çizimi denetler.
vi.mock("./actions", () => ({
  adSoyadKaydet: vi.fn(),
  fotografKaldir: vi.fn(),
  fotografYukle: vi.fn(),
}));

import type { Profil } from "./veri";

const { ProfilDugmesi } = await import("./ProfilDugmesi");

const PROFIL: Profil = {
  ad: "Ayşe",
  soyad: "Yılmaz",
  eposta: "ayse@ornek.dev",
  rolEtiketi: "Direktörlük",
  fotografAdresi: null,
  veriBaglantilari: [],
};

const cikis = vi.fn(async () => {});

function ciz(profil = PROFIL) {
  return renderToStaticMarkup(<ProfilDugmesi profil={profil} cikis={cikis} />);
}

describe("ProfilDugmesi", () => {
  it("ad avatarın solunda görünür; rol düğmenin ekran okuyucu adında (195 · 2)", () => {
    const html = ciz();
    const ad = html.indexOf(">Ayşe Yılmaz<");
    const halka = html.indexOf('data-halka="kapali"');
    expect(ad).toBeGreaterThan(-1);
    expect(halka).toBeGreaterThan(ad);
    expect(html).toMatch(
      /aria-label="Ayşe Yılmaz, Direktörlük: hesap penceresi"/,
    );
  });

  it("baş harfler kehribar zeminde, koyu yazıyla (tuvaldeki tasarım)", () => {
    expect(ciz()).toMatch(
      /class="[^"]*bg-kehribar[^"]*text-kehribar-yazi[^"]*">AY</,
    );
  });

  it("fotoğraf yoksa baş harfler görünür (181 · AC-2)", () => {
    const html = ciz();
    expect(html).toContain(">AY<");
    expect(html).not.toContain("<img");
  });

  it("fotoğraf varsa resim çizilir", () => {
    const html = ciz({ ...PROFIL, fotografAdresi: "https://ornek.dev/p.jpg" });
    expect(html).toContain("<img");
    expect(html).toContain("https://ornek.dev/p.jpg");
  });

  it("fotoğrafın çevresinde dönen, parçalı sarı halka var; hareketi azaltmada durur (195 · 2)", () => {
    const html = ciz();
    const halka = html.match(/<span[^>]*data-halka="kapali"[^>]*>/)?.[0];
    expect(halka).toBeDefined();
    expect(halka).toContain("border-dashed");
    expect(halka).toContain("border-kehribar");
    // Animasyon yalnız motion-safe altında: hareketi azaltma tercihinde durur.
    expect(halka).toContain("motion-safe:animate-halka");
    expect(halka).not.toMatch(/(?<![\w:-])animate-halka/);
  });

  it("hesap penceresi açılışta kapalıdır ve düğme bunu bildirir (195 · 3)", () => {
    const html = ciz();
    expect(html).toMatch(
      /<button[^>]*aria-expanded="false"[^>]*hesap penceresi/,
    );
    expect(html).toMatch(/<div[^>]*inert=""[^>]*data-acik="false"/);
  });

  it("pencerede ad, e-posta ve sırayla Ayarlar, Çıkış yap var; Profil yok (195 · 3)", () => {
    const html = ciz();
    expect(html).toContain("ayse@ornek.dev");
    const pencere = html.slice(0, html.indexOf("<dialog"));
    const ayarlar = pencere.indexOf("Ayarlar</button>");
    const cikisYeri = html.indexOf("Çıkış yap");
    expect(pencere).not.toContain("Profil</button>");
    expect(ayarlar).toBeGreaterThan(-1);
    expect(cikisYeri).toBeGreaterThan(ayarlar);
    expect(html).toContain("<hr");
  });

  it("ayarlar modalı (181) açılışta kapalıdır ve Hesap bölümü seçilidir", () => {
    const html = ciz();
    expect(html).toContain("<dialog");
    expect(html).not.toMatch(/<dialog[^>]*\sopen/);
    expect(html).toMatch(/aria-selected="true"[^>]*>Hesap</);
  });
});

describe("Ayarlar modalı · Veri bölümü (195)", () => {
  it("bağlantı yoksa Veri sekmesi yok", () => {
    expect(ciz()).not.toMatch(/role="tab"[^>]*>Veri</);
  });

  it("rolün görebildiği veri ekranı varsa Veri sekmesi var", () => {
    const html = ciz({
      ...PROFIL,
      veriBaglantilari: [{ ad: "Kaynak durumu", adres: "/kaynak-durumu" }],
    });
    expect(html).toMatch(/role="tab"[^>]*>Veri</);
  });

  it("modalın yüksekliği sabittir; içerik kendi içinde kayar (22 Aralık)", () => {
    const html = ciz();
    expect(html).toMatch(/<dialog[^>]*class="[^"]*\bh-176\b/);
    expect(html).toMatch(/role="tabpanel"[^>]*class="[^"]*overflow-y-auto/);
  });

  it("modal ekranın ortasında açılır", () => {
    expect(ciz()).toMatch(/<dialog[^>]*class="[^"]*fixed inset-0 m-auto/);
  });
});
