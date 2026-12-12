import { describe, expect, it } from "vitest";

import {
  ekipKatilimcilari,
  MENTOR_ROLU,
  uyelikGecerli,
} from "./ekip-devam-girdisi";

const BUGUN = "2026-12-10";

function uyelik(
  squad_id: number,
  user_id: string,
  joined_on: string,
  member_role = "uye",
  left_on: string | null = null,
) {
  return { squad_id, user_id, member_role, joined_on, left_on };
}

describe("ekipKatilimcilari", () => {
  it("mentor ve ayrılmış üye girmez; ekip başına katılımcılar", () => {
    const sonuc = ekipKatilimcilari(
      [
        uyelik(1, "a", "2026-11-19"),
        uyelik(1, "m", "2026-11-19", MENTOR_ROLU),
        uyelik(1, "x", "2026-11-19", "uye", "2026-12-01"),
        uyelik(2, "b", "2026-11-20"),
      ],
      BUGUN,
    );
    expect(sonuc.get(1)).toEqual([{ id: "a", baslangic: "2026-11-19" }]);
    expect(sonuc.get(2)).toEqual([{ id: "b", baslangic: "2026-11-20" }]);
  });

  it("aynı katılımcı iki kez gelirse en erken başlangıç tutulur", () => {
    const sonuc = ekipKatilimcilari(
      [uyelik(1, "a", "2026-11-25"), uyelik(1, "a", "2026-11-19")],
      BUGUN,
    );
    expect(sonuc.get(1)).toEqual([{ id: "a", baslangic: "2026-11-19" }]);
  });
});

describe("uyelikGecerli", () => {
  it("ayrılış günü bugün ya da önceyse geçerli değil", () => {
    expect(uyelikGecerli({ left_on: null }, BUGUN)).toBe(true);
    expect(uyelikGecerli({ left_on: "2026-12-11" }, BUGUN)).toBe(true);
    expect(uyelikGecerli({ left_on: BUGUN }, BUGUN)).toBe(false);
  });
});
