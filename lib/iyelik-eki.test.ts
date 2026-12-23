import { describe, expect, it } from "vitest";

import { iyelikli } from "./iyelik-eki";

describe("iyelikli", () => {
  it.each([
    ["%0", "%0'ı"],
    ["%5", "%5'i"],
    ["%10", "%10'u"],
    ["%26", "%26'sı"],
    ["%40", "%40'ı"],
    ["%50", "%50'si"],
    ["%79", "%79'u"],
    ["%83", "%83'ü"],
    ["%90", "%90'ı"],
    ["%100", "%100'ü"],
    ["%300", "%300'ü"],
    ["%1.000", "%1.000'i"],
    ["%86,2", "%86,2'si"],
    ["%66,7", "%66,7'si"],
  ])("%s → %s", (sayi, beklenen) => {
    expect(iyelikli(sayi)).toBe(beklenen);
  });
});
