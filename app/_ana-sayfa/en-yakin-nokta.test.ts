import { describe, expect, it } from "vitest";

import { enYakinNokta, sonVeriliNokta } from "./en-yakin-nokta";

describe("sonVeriliNokta", () => {
  it("sondaki boş dönemleri atlar; aradaki boşluğa bakmaz", () => {
    expect(sonVeriliNokta([80, 85, null])).toBe(1);
    expect(sonVeriliNokta([80, null, 0, null, null])).toBe(2);
    expect(sonVeriliNokta([80, 85])).toBe(1);
  });

  it("hiç veri yoksa son dönem", () => {
    expect(sonVeriliNokta([null, null])).toBe(1);
    expect(sonVeriliNokta([])).toBe(-1);
  });
});

describe("enYakinNokta", () => {
  it("iki nokta arasında yakın olanı seçer", () => {
    expect(enYakinNokta(80, 5, 80, 960)).toBe(0);
    expect(enYakinNokta(185, 5, 80, 960)).toBe(0);
    expect(enYakinNokta(195, 5, 80, 960)).toBe(1);
    expect(enYakinNokta(960, 5, 80, 960)).toBe(4);
  });

  it("grafiğin kenarında ilk ya da son noktada kalır", () => {
    expect(enYakinNokta(0, 5, 80, 960)).toBe(0);
    expect(enYakinNokta(1000, 5, 80, 960)).toBe(4);
  });

  it("tek noktada hep ilk noktadır", () => {
    expect(enYakinNokta(700, 1, 80, 960)).toBe(0);
  });
});
