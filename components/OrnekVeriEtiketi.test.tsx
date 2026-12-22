import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { OrnekVeriEtiketi } from "./OrnekVeriEtiketi";

it("yalnız sayıları örnek olan programlarda görünür", () => {
  const yaz = (p: "yazilim" | "animasyon" | "yeni_medya" | null) =>
    renderToStaticMarkup(<OrnekVeriEtiketi program={p} />);
  expect(yaz("animasyon")).toContain("Örnek veri");
  expect(yaz("yeni_medya")).toContain("Örnek veri");
  expect(yaz("yazilim")).toBe("");
  expect(yaz(null)).toBe("");
});
