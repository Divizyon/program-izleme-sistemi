import { describe, expect, it } from "vitest";

import { enYakinNokta } from "./en-yakin-nokta";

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
