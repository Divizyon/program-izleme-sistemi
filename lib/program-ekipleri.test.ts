import { describe, expect, it } from "vitest";

import {
  programEkipleri,
  programUyelikleri,
  programUyesiKimlikleri,
} from "./program-ekipleri";

describe("program ekipleri", () => {
  const squadlar = [
    { id: 1, name: "Günlük", app_id: "gunluk" },
    { id: 12, name: "Demo A", app_id: null },
    { id: 2, name: "360", app_id: "deg360" },
  ];
  it("app_id'si boş squad sayılmaz", () => {
    expect(programEkipleri(squadlar).map((s) => s.id)).toEqual([1, 2]);
  });
  it("üyelikler program ekiplerine süzülür", () => {
    const u = [
      { squad_id: 1, user_id: "a" },
      { squad_id: 12, user_id: "b" },
      { squad_id: 2, user_id: "c" },
    ];
    expect(
      programUyelikleri(u, programEkipleri(squadlar)).map((x) => x.user_id),
    ).toEqual(["a", "c"]);
  });
  it("program üyesi kimlikleri", () => {
    expect([
      ...programUyesiKimlikleri(squadlar, [
        { squad_id: 12, user_id: "demo" },
        { squad_id: 2, user_id: "c" },
      ]),
    ]).toEqual(["c"]);
  });
});
