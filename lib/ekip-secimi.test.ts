import { describe, expect, it } from "vitest";

import {
  ekibiDegistir,
  ekipleriAra,
  isaretliEkipler,
  tumuIsaretliMi,
  tumunuSecDegistir,
} from "./ekip-secimi";
import { ortakFiltreyiOku } from "./ortak-filtre";

const EKIPLER = ["Çınar", "Iğdır Ekibi", "İstanbul", "Squad 1", "Squad 2"];

describe("ekipleriAra", () => {
  it("adında arama geçen ekipleri buluyor", () => {
    expect(ekipleriAra(EKIPLER, "squad")).toEqual(["Squad 1", "Squad 2"]);
    expect(ekipleriAra(EKIPLER, "2")).toEqual(["Squad 2"]);
  });

  it("büyük/küçük harf ve Türkçe harf farkını gözetmiyor", () => {
    expect(ekipleriAra(EKIPLER, "çın")).toEqual(["Çınar"]);
    expect(ekipleriAra(EKIPLER, "istanbul")).toEqual(["İstanbul"]);
    expect(ekipleriAra(EKIPLER, "ığdır")).toEqual(["Iğdır Ekibi"]);
    expect(ekipleriAra(EKIPLER, "  SQUAD 1 ")).toEqual(["Squad 1"]);
  });

  it("boş arama hepsini veriyor, eşleşme yoksa boş liste", () => {
    expect(ekipleriAra(EKIPLER, "")).toEqual(EKIPLER);
    expect(ekipleriAra(EKIPLER, "   ")).toEqual(EKIPLER);
    expect(ekipleriAra(EKIPLER, "yok")).toEqual([]);
  });
});

describe("isaretliEkipler", () => {
  it("Tümü (boş seçim) bütün ekipleri işaretli gösteriyor", () => {
    expect(isaretliEkipler(EKIPLER, [])).toEqual(EKIPLER);
  });

  it("seçili ekipler seçeneklerin sırasında, bilinmeyenler atılarak", () => {
    expect(isaretliEkipler(EKIPLER, ["Squad 2", "Çınar", "Yok"])).toEqual([
      "Çınar",
      "Squad 2",
    ]);
  });
});

describe("Tümünü Seç", () => {
  it("hepsi işaretli değilse hepsini işaretliyor", () => {
    const sonuc = tumunuSecDegistir(EKIPLER, ["Squad 1"]);
    expect(sonuc).toEqual(EKIPLER);
    expect(tumuIsaretliMi(EKIPLER, sonuc)).toBe(true);
  });

  it("hepsi işaretliyse hepsini kaldırıyor", () => {
    expect(tumunuSecDegistir(EKIPLER, EKIPLER)).toEqual([]);
  });

  it("ekip yoksa Tümünü Seç işaretli sayılmıyor", () => {
    expect(tumuIsaretliMi([], [])).toBe(false);
  });

  it("hepsi seçilince ortak filtre bunu Tümü sayıyor", () => {
    const ekip = tumunuSecDegistir(EKIPLER, []);
    expect(ortakFiltreyiOku({ ekip }, { ekipler: EKIPLER }).ekipler).toEqual(
      [],
    );
  });
});

describe("ekibiDegistir", () => {
  it("işaretliyse kaldırıyor, değilse ekliyor; sıra seçeneklerin sırası", () => {
    expect(ekibiDegistir(EKIPLER, ["Squad 2"], "Çınar")).toEqual([
      "Çınar",
      "Squad 2",
    ]);
    expect(ekibiDegistir(EKIPLER, ["Çınar", "Squad 2"], "Çınar")).toEqual([
      "Squad 2",
    ]);
  });

  it("iki ekip seçilince ortak filtre yalnızca o ikisini veriyor", () => {
    const ekip = ekibiDegistir(EKIPLER, ["Squad 1"], "Squad 2");
    expect(ortakFiltreyiOku({ ekip }, { ekipler: EKIPLER }).ekipler).toEqual([
      "Squad 1",
      "Squad 2",
    ]);
  });
});
