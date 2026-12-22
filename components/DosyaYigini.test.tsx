import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { DosyaYigini, oneAl, siradaki } from "./DosyaYigini";

it("arkadaki dosya öne gelir, öndeki hemen arkasına geçer", () => {
  expect(oneAl(["a", "b", "c"], "c")).toEqual(["c", "a", "b"]);
  expect(oneAl(["c", "a", "b"], "a")).toEqual(["a", "c", "b"]);
});

it("karta basınca sıradaki gelir; üç basışta başa döner", () => {
  expect(siradaki(["a", "b", "c"])).toEqual(["b", "c", "a"]);
  expect(siradaki(siradaki(siradaki(["a", "b", "c"])))).toEqual([
    "a",
    "b",
    "c",
  ]);
});

it("ilk dosya önde; arkadakiler adlarıyla düğme, en arkadaki en üstte", () => {
  const html = renderToStaticMarkup(
    <DosyaYigini
      etiket="Takvimler"
      dosyalar={[
        { kod: "a", ad: "A dosyası" },
        { kod: "b", ad: "B dosyası" },
        { kod: "c", ad: "C dosyası" },
      ]}
    >
      {(kod) => <p>önde: {kod}</p>}
    </DosyaYigini>,
  );
  expect(html.match(/<button/g)).toHaveLength(2);
  expect(html).not.toContain("A dosyası");
  expect(html.indexOf("C dosyası")).toBeLessThan(html.indexOf("B dosyası"));
  expect(html.indexOf("B dosyası")).toBeLessThan(html.indexOf("önde: a"));
});
