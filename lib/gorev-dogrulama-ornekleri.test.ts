import { describe, expect, it } from "vitest";

import { clickupGorevSemasi, dogrula } from "./dogrulama";
import ornekler from "./gorev-dogrulama-ornekleri.json";

// ClickUp görevinin kimlik ve ad kuralı iki yerde uygulanır: burada
// (clickupGorevSemasi, T-11.1) ve divizyon-veri'deki Edge Function'da
// (supabase/functions/_shared/clickup/kurallar.ts → gorevHatalari, T-5.3).
// Edge Function bu dosyayı içe aktaramadığı için iki taraf aynı örnekleri
// kullanır: divizyon-veri'deki gorev-dogrulama-ornekleri.json bu dosyanın
// birebir kopyasıdır. Bir kural değişirse iki dosya ve iki taraf birlikte
// güncellenir.

describe("ClickUp görev doğrulaması: divizyon-veri ile ortak örnekler", () => {
  it.each(ornekler)("$ad", ({ gorev, beklenen }) => {
    const sonuc = dogrula(clickupGorevSemasi, gorev);
    const hatalar = sonuc.basarili
      ? []
      : sonuc.hatalar.map(({ alan, kod }) => ({ alan, kod }));
    expect(hatalar).toEqual(beklenen);
  });
});
