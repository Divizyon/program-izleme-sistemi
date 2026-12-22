import { describe, expect, it } from "vitest";

import { KENAR_MENU_GENISLIK, menuGenisligi } from "./kenar-menu";

const { enAz, varsayilan, enCok } = KENAR_MENU_GENISLIK;

describe("kenar menüsü genişliği", () => {
  it("sınırların dışına çıkmaz, çeyrek rem'e yuvarlanır", () => {
    expect(menuGenisligi(2)).toBe(enAz);
    expect(menuGenisligi(90)).toBe(enCok);
    expect(menuGenisligi(18.3)).toBe(18.25);
  });

  it("sayı değilse varsayılan", () => {
    expect(menuGenisligi(Number.NaN)).toBe(varsayilan);
  });
});
