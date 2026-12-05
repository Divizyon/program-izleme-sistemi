import { describe, expect, it, vi } from "vitest";

import {
  calistir,
  daldanTaskKimligi,
  durumAdiSade,
  hedefDurumuBul,
  ileriMi,
  komutOlayi,
  prAdresi,
  type ClickUpDurum,
} from "./clickup-durum.mjs";

// Program İzleme Sistemi listesinin durumları, ClickUp'taki sırası ve tipiyle
// (T-18.1 spike raporu). Dikkat: completed, in review'dan önce gelir ve
// in review "done" tipindedir.
const DURUMLAR: ClickUpDurum[] = [
  { status: "backlog list", orderindex: 0, type: "open" },
  { status: "Open", orderindex: 1, type: "unstarted" },
  { status: "pendi̇ng", orderindex: 2, type: "custom" },
  { status: "in progress", orderindex: 3, type: "custom" },
  { status: "blocked", orderindex: 4, type: "custom" },
  { status: "completed", orderindex: 5, type: "done" },
  { status: "in review", orderindex: 6, type: "done" },
  { status: "rejected", orderindex: 7, type: "done" },
  { status: "accepted", orderindex: 8, type: "done" },
  { status: "Closed", orderindex: 9, type: "closed" },
];

/** Durumu sıra numarasıyla değil adıyla alır; liste değişince testler kaymaz. */
function durum(ad: string): ClickUpDurum {
  const bulunan = DURUMLAR.find((d) => d.status === ad);
  if (!bulunan) throw new Error(`Test listesinde "${ad}" durumu yok`);
  return bulunan;
}

describe("komutOlayi", () => {
  it("dal açan komutları tanır", () => {
    expect(komutOlayi("git checkout -b feature/CU-abc123-ad")).toEqual({
      tur: "dal",
      dal: "feature/CU-abc123-ad",
    });
    expect(
      komutOlayi(
        "git switch dev && git pull && git switch -c feature/CU-abc123-ad",
      ),
    ).toEqual({
      tur: "dal",
      dal: "feature/CU-abc123-ad",
    });
    expect(
      komutOlayi("git switch --create feature/CU-abc123-ad origin/dev"),
    ).toEqual({
      tur: "dal",
      dal: "feature/CU-abc123-ad",
    });
  });

  it("PR açan komutu tanır", () => {
    expect(komutOlayi('gh pr create --base dev --title "CU-abc · x"')).toEqual({
      tur: "pr",
    });
  });

  it("ilgisiz komutlarda olay yok", () => {
    expect(komutOlayi("git switch dev")).toBeNull();
    expect(komutOlayi("git checkout main")).toBeNull();
    expect(komutOlayi("gh pr list")).toBeNull();
    expect(komutOlayi("npm test")).toBeNull();
  });
});

describe("daldanTaskKimligi", () => {
  it("feature/CU-<id> dalından kimliği alır", () => {
    expect(
      daldanTaskKimligi("feature/CU-z8r3fe9jrq-clickup-entegrasyonu"),
    ).toBe("z8r3fe9jrq");
    expect(daldanTaskKimligi("feature/CU-Z8R3FE9JRQ")).toBe("z8r3fe9jrq");
  });

  it("kurala uymayan dalda kimlik yok", () => {
    expect(daldanTaskKimligi("dev")).toBeNull();
    expect(daldanTaskKimligi("fix/CU-abc-ad")).toBeNull();
    expect(daldanTaskKimligi("feature/abc")).toBeNull();
  });
});

describe("durum eşleştirme", () => {
  it("görünmeyen karakter, büyük harf ve noktasız ı farkını yok sayar", () => {
    expect(durumAdiSade("pendi̇ng")).toBe("pending");
    expect(durumAdiSade("backlog lıst")).toBe("backlog list");
    expect(durumAdiSade("  In   Review ")).toBe("in review");
  });

  it("hedef durumu listede bulur, yoksa null döner", () => {
    expect(hedefDurumuBul(DURUMLAR, "in progress")?.orderindex).toBe(3);
    expect(
      hedefDurumuBul(
        DURUMLAR.filter((d) => d.status !== "in review"),
        "in review",
      ),
    ).toBeNull();
  });

  it("kart yalnızca ileri taşınır", () => {
    expect(ileriMi(durum("Open"), durum("in progress"))).toBe(true);
    expect(ileriMi(durum("pendi̇ng"), durum("in progress"))).toBe(true);
    expect(ileriMi(durum("in progress"), durum("in review"))).toBe(true);
    expect(ileriMi(durum("in review"), durum("in progress"))).toBe(false);
    // blocked, in progress'ten sonra gelir; dal yeniden açılınca geri dönmez.
    expect(ileriMi(durum("blocked"), durum("in progress"))).toBe(false);
  });

  it("done ve closed tipindeki karta dokunulmaz", () => {
    // completed sırada in review'dan önce olsa da done tipinde olduğu için taşınmaz.
    expect(ileriMi(durum("completed"), durum("in review"))).toBe(false);
    expect(ileriMi(durum("accepted"), durum("in review"))).toBe(false);
    expect(ileriMi(durum("Closed"), durum("in review"))).toBe(false);
  });
});

describe("prAdresi", () => {
  it("gh çıktısından PR adresini alır", () => {
    expect(
      prAdresi({
        stdout: "https://github.com/Divizyon/program-izleme-sistemi/pull/48\n",
      }),
    ).toBe("https://github.com/Divizyon/program-izleme-sistemi/pull/48");
    expect(prAdresi({ stdout: "", stderr: "error" })).toBeNull();
    expect(prAdresi("Error: failed")).toBeNull();
  });
});

describe("calistir", () => {
  const dalGirdisi = {
    tool_name: "Bash",
    cwd: "/repo",
    tool_input: { command: "git switch -c feature/CU-abc123-ad" },
  };

  function sahteIstek(mevcutDurum: ClickUpDurum) {
    return vi.fn(
      async (
        _token: string,
        yol: string,
        init?: { method: string; body: unknown },
      ) => {
        if (init) return {};
        if (yol.startsWith("/task/"))
          return {
            name: "Örnek görev",
            status: mevcutDurum,
            list: { id: "L1" },
          };
        return { statuses: DURUMLAR };
      },
    );
  }

  it("dal açılınca kartı in progress yapar", async () => {
    const istek = sahteIstek(durum("Open"));
    const cikti = await calistir(dalGirdisi, {
      token: "pk_x",
      dalOku: () => "feature/CU-abc123-ad",
      istek,
    });
    expect(istek).toHaveBeenCalledWith("pk_x", "/task/abc123", {
      method: "PUT",
      body: { status: "in progress" },
    });
    expect(cikti?.systemMessage).toContain("in progress");
  });

  it("kart ilerideyse geri taşımaz", async () => {
    const istek = sahteIstek(durum("in review"));
    await calistir(dalGirdisi, {
      token: "pk_x",
      dalOku: () => "feature/CU-abc123-ad",
      istek,
    });
    expect(istek.mock.calls.some((c) => c[2]?.method === "PUT")).toBe(false);
  });

  it("komut başarısızsa (dal değişmediyse) hiçbir şey yapmaz", async () => {
    const istek = sahteIstek(durum("Open"));
    const cikti = await calistir(dalGirdisi, {
      token: "pk_x",
      dalOku: () => "dev",
      istek,
    });
    expect(cikti).toBeNull();
    expect(istek).not.toHaveBeenCalled();
  });

  it("PR açılınca kartı in review yapar ve PR linkini yorum olarak ekler", async () => {
    const istek = sahteIstek(durum("in progress"));
    await calistir(
      {
        tool_name: "Bash",
        tool_input: { command: "gh pr create --base dev" },
        tool_response: { stdout: "https://github.com/Divizyon/x/pull/7" },
      },
      { token: "pk_x", dalOku: () => "feature/CU-abc123-ad", istek },
    );
    expect(istek).toHaveBeenCalledWith("pk_x", "/task/abc123", {
      method: "PUT",
      body: { status: "in review" },
    });
    expect(istek).toHaveBeenCalledWith("pk_x", "/task/abc123/comment", {
      method: "POST",
      body: {
        comment_text: "PR açıldı: https://github.com/Divizyon/x/pull/7",
        notify_all: false,
      },
    });
  });

  it("token yoksa uyarır, istek atmaz", async () => {
    const istek = sahteIstek(durum("Open"));
    const cikti = await calistir(dalGirdisi, {
      token: undefined,
      dalOku: () => "feature/CU-abc123-ad",
      istek,
    });
    expect(cikti?.systemMessage).toContain("CLICKUP_KISISEL_TOKEN");
    expect(istek).not.toHaveBeenCalled();
  });

  it("ClickUp hatasında Claude'u durdurmaz, uyarı döner", async () => {
    const istek = vi.fn(async () => {
      throw new Error("HTTP 401");
    });
    const cikti = await calistir(dalGirdisi, {
      token: "pk_x",
      dalOku: () => "feature/CU-abc123-ad",
      istek,
    });
    expect(cikti?.systemMessage).toContain("güncellenemedi");
  });
});
