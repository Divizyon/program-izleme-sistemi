import { beforeEach, describe, expect, it, vi } from "vitest";

// Sayfa çizimini taklit eder: cache() istek boyunca aynı değeri verir.
const istek = vi.hoisted(() => ({ kayit: new Map<unknown, unknown>() }));
vi.mock("react", () => ({
  cache: (f: () => unknown) => () => {
    if (!istek.kayit.has(f)) istek.kayit.set(f, f());
    return istek.kayit.get(f);
  },
}));

import { sureliFetch } from "./sureli-fetch";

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
      sureliFetch(`${T}squads?select=id`),
      sureliFetch(`${T}squads?select=id`),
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
