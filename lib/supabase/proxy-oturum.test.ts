import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  clientEnv: {
    NEXT_PUBLIC_SUPABASE_URL: "http://supabase.test",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test",
  },
}));

type Cerez = { name: string; value: string; options?: object };
type CerezIslemleri = { setAll(yeniler: Cerez[]): void };

let iddialar: { data: { claims: { sub?: string } } | null } = { data: null };
let tazelenen: Cerez[] = [];
const getUser = vi.fn();

vi.mock("@supabase/ssr", () => ({
  createServerClient: (
    _url: string,
    _anahtar: string,
    { cookies }: { cookies: CerezIslemleri },
  ) => ({
    auth: {
      getUser,
      async getClaims() {
        // getClaims() süresi dolan oturumu önce tazeler; çerezler setAll'a gelir.
        if (tazelenen.length > 0) cookies.setAll(tazelenen);
        return iddialar;
      },
    },
  }),
}));

const { oturumuTazele } = await import("./proxy-oturum");

function sayfaIstegi(yol: string) {
  return new NextRequest(`http://localhost:3000${yol}`, {
    headers: { accept: "text/html" },
  });
}

describe("oturumuTazele (T-0.14)", () => {
  beforeEach(() => {
    getUser.mockClear();
    iddialar = { data: null };
    tazelenen = [];
  });

  it("oturumsuz sayfa isteği girişe yönlenir, dönülecek adres taşınır", async () => {
    const cevap = await oturumuTazele(sayfaIstegi("/katilim/gunluk?a=1"));
    const hedef = new URL(cevap.headers.get("location") ?? "");
    expect(hedef.pathname).toBe("/giris");
    expect(hedef.searchParams.get("sonra")).toBe("/katilim/gunluk?a=1");
  });

  it("oturumsuz servis isteği yönlenmez", async () => {
    const cevap = await oturumuTazele(
      new NextRequest("http://localhost:3000/katilim/katilimcilar/1/veri"),
    );
    expect(cevap.headers.get("location")).toBeNull();
  });

  it("oturumlu sayfa isteği geçer, Auth'a getUser() isteği atılmaz", async () => {
    iddialar = { data: { claims: { sub: "k1" } } };
    const cevap = await oturumuTazele(sayfaIstegi("/katilim/gunluk"));
    expect(cevap.headers.get("location")).toBeNull();
    expect(getUser).not.toHaveBeenCalled();
  });

  it("oturumlu kullanıcı giriş sayfasından ana sayfaya yönlenir", async () => {
    iddialar = { data: { claims: { sub: "k1" } } };
    const cevap = await oturumuTazele(sayfaIstegi("/giris"));
    expect(new URL(cevap.headers.get("location") ?? "").pathname).toBe("/");
  });

  it("tazelenen oturum çerezleri cevaba yazılır", async () => {
    iddialar = { data: { claims: { sub: "k1" } } };
    tazelenen = [{ name: "sb-test-auth-token", value: "yeni", options: {} }];
    const cevap = await oturumuTazele(sayfaIstegi("/katilim/gunluk"));
    expect(cevap.cookies.get("sb-test-auth-token")?.value).toBe("yeni");
  });

  it("tazelenen çerezler girişe yönlendirmede de taşınır", async () => {
    tazelenen = [{ name: "sb-test-auth-token", value: "", options: {} }];
    const cevap = await oturumuTazele(sayfaIstegi("/katilim/gunluk"));
    expect(cevap.headers.get("location")).not.toBeNull();
    expect(cevap.cookies.get("sb-test-auth-token")).toBeDefined();
  });
});
