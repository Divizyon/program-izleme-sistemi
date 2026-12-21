import { describe, expect, it } from "vitest";

import { gecisYonu } from "./gecis";

describe("raporlar arası geçişin yönü", () => {
  it("aylıktan sprinte ileri, sprintten aylığa geri", () => {
    expect(gecisYonu("aylik", "sprint")).toBe("ileri");
    expect(gecisYonu("sprint", "aylik")).toBe("geri");
  });

  it("ilk açılışta, aynı görünümde ya da tanınmayan değerde animasyon yok", () => {
    expect(gecisYonu(null, "aylik")).toBeNull();
    expect(gecisYonu("sprint", "sprint")).toBeNull();
    expect(gecisYonu("arsiv", "sprint")).toBeNull();
  });
});
