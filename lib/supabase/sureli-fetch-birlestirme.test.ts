import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Sayfa çizimini taklit eder: cache() istek boyunca aynı değeri verir.
const istek = vi.hoisted(() => ({ kayit: new Map<unknown, unknown>() }));
vi.mock("react", () => ({
  cache: (f: () => unknown) => () => {
    if (!istek.kayit.has(f)) istek.kayit.set(f, f());
    return istek.kayit.get(f);
  },
}));

import { LISTE_SURESI_MS, sureliFetch } from "./sureli-fetch";

const T = "http://localhost:1/rest/v1/";
const ag = vi.fn(async () => new Response("[1]"));

beforeEach(() => {
  istek.kayit.clear();
  ag.mockClear();
  vi.stubGlobal("fetch", ag);
});

describe("sureliFetch · aynı çizimde birleştirme", () => {
  it("aynı okuma bir kez gider, iki taraf da gövdeyi okur", async () => {
    const [a, b] = await Promise.all([
      sureliFetch(`${T}alerts?select=id`),
      sureliFetch(`${T}alerts?select=id`),
    ]);
    expect([await a.text(), await b.text()]).toEqual(["[1]", "[1]"]);
    expect(ag).toHaveBeenCalledTimes(1);
  });

  it("oturum, şema ya da gövde farklıysa ayrı gider", async () => {
    const izin = (headers: HeadersInit, body: string) =>
      sureliFetch(`${T}rpc/has_permission`, { method: "POST", headers, body });
    await izin({ Authorization: "Bearer a" }, "x");
    await izin({ Authorization: "Bearer b" }, "x");
    await izin({ Authorization: "Bearer a" }, "y");
    await izin({ Authorization: "Bearer a", "Content-Profile": "ortak" }, "x");
    await izin({ Authorization: "Bearer a" }, "x");
    expect(ag).toHaveBeenCalledTimes(4);
  });

  it("yazma birleşmez ve sonraki okumayı tazeler", async () => {
    const yaz = () =>
      sureliFetch(`${T}rpc/record_unmatched`, { method: "POST", body: "{}" });
    await sureliFetch(`${T}alerts`);
    await yaz();
    await yaz();
    await sureliFetch(`${T}alerts`);
    expect(ag).toHaveBeenCalledTimes(4);
  });

  it("düşen okuma saklanmaz", async () => {
    ag.mockRejectedValueOnce(new Error("ağ"));
    await expect(sureliFetch(`${T}alerts`)).rejects.toThrow("ağ");
    await expect(sureliFetch(`${T}alerts`)).resolves.toBeInstanceOf(Response);
  });
});

describe("sureliFetch · ortak listeler sayfalar arasında", () => {
  afterEach(() => vi.useRealTimers());
  const oku = async (tablo: string, jeton = "a") => {
    istek.kayit.clear(); // yeni sayfa
    const y = await sureliFetch(`${T}${tablo}?select=id`, {
      headers: { Authorization: `Bearer ${jeton}` },
    });
    return y.text();
  };

  it("1 dakika saklanır, sonra yeniden okunur; jeton değişirse ayrı", async () => {
    vi.useFakeTimers();
    expect([await oku("sprints"), await oku("sprints")]).toEqual([
      "[1]",
      "[1]",
    ]);
    expect(ag).toHaveBeenCalledTimes(1);
    await oku("sprints", "b");
    expect(ag).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(LISTE_SURESI_MS);
    await oku("sprints");
    expect(ag).toHaveBeenCalledTimes(3);
  });

  it("rol ve kişi okumaları ile hatalı yanıt saklanmaz", async () => {
    for (const tablo of ["user_roles", "users", "squad_members"]) {
      await oku(tablo);
      await oku(tablo);
    }
    expect(ag).toHaveBeenCalledTimes(6);
    ag.mockResolvedValueOnce(new Response("yok", { status: 503 }));
    await oku("events");
    expect(await oku("events")).toBe("[1]");
  });
});
