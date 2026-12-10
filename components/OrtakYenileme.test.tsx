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
