import { z } from "zod";

// Tarayıcıya giden değişkenler. Next.js yalnızca NEXT_PUBLIC_ ile başlayanları
// istemci paketine koyar; bu yüzden her biri aşağıda tek tek okunuyor.
const clientSchema = z.object({
  // Projenin kök adresi (https://<ref>.supabase.co). Supabase istemcisi
  // /rest/v1 ve /auth/v1 yollarını kendisi ekler; adreste yol olmamalı.
  NEXT_PUBLIC_SUPABASE_URL: z.url().refine((v) => {
    const { pathname, search, hash } = new URL(v);
    return pathname === "/" && search === "" && hash === "";
  }, "Supabase adresi yolsuz olmalı: https://<ref>.supabase.co"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

// Yalnızca sunucuda okunan değişkenler. Secret key geliştiricilere verilmez,
// Vercel'de DevOps girer; bu yüzden yerelde boş kalabilir.
const serverSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1).optional(),
  // Marketplace sitesinin kök adresi (ör. https://marketplace.example). Ürün
  // bağlantısı = bu adres + product_path (T-4.6). Boşsa ürün adı bağlantısız.
  MARKETPLACE_SITE_URL: z.url().optional(),
  // Luma takviminin API anahtarı (T10.1). Kayıt sayıları buradan okunur;
  // geliştiricilere verilmez, Vercel'de DevOps girer. Boşsa Luma okunmaz.
  LUMA_API_KEY: z.string().min(1).optional(),
});

function parse<T extends z.ZodType>(
  schema: T,
  values: Record<string, string | undefined>,
  kind: string,
): z.infer<T> {
  const result = schema.safeParse(values);
  if (!result.success) {
    const names = [
      ...new Set(result.error.issues.map((i) => i.path.join("."))),
    ];
    throw new Error(
      `${kind} ortam değişkenleri eksik ya da hatalı: ${names.join(", ")}. ` +
        "Değişkenlerin listesi için .env.example dosyasına bakın.",
    );
  }
  return result.data;
}

// Boş bırakılmış satırları (KEY=) tanımsız say.
const value = (v: string | undefined) => (v === "" ? undefined : v);

export const clientEnv = parse(
  clientSchema,
  {
    NEXT_PUBLIC_SUPABASE_URL: value(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: value(
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
  },
  "Tarayıcı",
);

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("Sunucu ortam değişkenleri tarayıcıda okunamaz.");
  }
  return parse(
    serverSchema,
    {
      SUPABASE_SECRET_KEY: value(process.env.SUPABASE_SECRET_KEY),
      MARKETPLACE_SITE_URL: value(process.env.MARKETPLACE_SITE_URL),
      LUMA_API_KEY: value(process.env.LUMA_API_KEY),
    },
    "Sunucu",
  );
}
