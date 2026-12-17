import { describe, expect, it } from "vitest";

import { geriyiEkle, GERI_PARAMETRESI, guvenliGeriAdresi } from "./geri-adresi";

describe("guvenliGeriAdresi (E8-T10)", () => {
  it("parametre adı geri", () => {
    expect(GERI_PARAMETRESI).toBe("geri");
  });

  it("uygulama içi yolları kabul eder", () => {
    for (const a of ["/ozet", "/katilim?baslangic=2026-09-07", "/a/b#c", "/"]) {
      expect(guvenliGeriAdresi(a)).toBe(a);
    }
  });

  it("boş, yok ve dizi reddedilir", () => {
    expect(guvenliGeriAdresi(undefined)).toBeNull();
    expect(guvenliGeriAdresi("")).toBeNull();
    expect(guvenliGeriAdresi(["/ozet"])).toBeNull();
    expect(guvenliGeriAdresi(["/ozet", "/x"])).toBeNull();
  });

  it("dış adresler ve şemalar reddedilir", () => {
    for (const a of [
      "http://kotu.example",
      "https://kotu.example/ozet",
      "//kotu.example",
      "///kotu.example",
      "/\\kotu.example",
      "\\\\kotu.example",
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      "data:text/html,x",
      "ozet",
      "ozet/x",
      "/ozet://x",
      "mailto:a@b.c",
    ]) {
      expect(guvenliGeriAdresi(a), a).toBeNull();
    }
  });

  it("ters eğik çizgi, boşluk ve kontrol karakteri reddedilir", () => {
    for (const a of [
      "/oz\\et",
      "/ozet x",
      " /ozet",
      "/ozet\n",
      "/\t/kotu.example",
      "/\u0000ozet",
      "/ozet\u007f",
      "/\r\n//kotu.example",
    ]) {
      expect(guvenliGeriAdresi(a), JSON.stringify(a)).toBeNull();
    }
  });

  it("çok uzun değer reddedilir", () => {
    expect(guvenliGeriAdresi("/" + "a".repeat(2000))).toBeNull();
  });
});

describe("geriyiEkle", () => {
  it("sorgusuz ve sorgulu adrese ekler, geçerli adresle gidiş-dönüş verir", () => {
    const a = geriyiEkle("/uretim", "/ozet");
    expect(a).toBe("/uretim?geri=%2Fozet");
    const [, q] = a.split("?");
    expect(guvenliGeriAdresi(new URLSearchParams(q).get("geri")!)).toBe(
      "/ozet",
    );
    expect(geriyiEkle("/katilim?baslangic=2026-09-07", "/ozet")).toBe(
      "/katilim?baslangic=2026-09-07&geri=%2Fozet",
    );
  });

  it("var olan geri üzerine yazılır", () => {
    expect(geriyiEkle("/x?geri=%2Feski", "/ozet")).toBe("/x?geri=%2Fozet");
  });
});
