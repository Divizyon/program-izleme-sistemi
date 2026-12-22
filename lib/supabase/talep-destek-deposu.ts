import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { istanbulGunu, type Gun } from "@/lib/devam";
import { GUNLUK_SEMASI } from "@/lib/gunluk-katilim";
import { TALEP_GORUNUMU } from "@/lib/gunluk-talep";
import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
} from "@/lib/program-ekipleri";
import { iterasyondanProgram, programKapsami } from "@/lib/program-secimi";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { ekranOkumasi } from "@/lib/supabase/ekran-okumasi-deposu";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { talepEslesmesiniGetir } from "@/lib/supabase/talep-ekip-sprint-deposu";
import {
  DIGER_TALEP_SUTUNLARI,
  digerleriDerle,
  type DestekTalebi,
} from "@/lib/talep-destek";
import { gundekiEkip } from "@/lib/talep-ekip-sprint";

// Talep ve Destek V2'nin okuması. Öneri ve Destek talepleri talep verisinin
// tek okumasından (T-18.6 + T-18.7) ekip eşlemesiyle gelir; izin
// (has_permission) ve import_log onun içinde. "Diğer" (other) türü o okumada
// yok; yalnız ekran için service_role ile ayrıca okunur (aynı görünüm, kişi
// kimliği yalnız ekibi bulmak için, dışarı çıkmaz). Ekipler yalnız app_id'si
// dolu squad'lar; başkasının talebi "Ekipsiz"de sayılır.

export type TalepDestekVerisi =
  | { durum: "veri_yok" }
  | {
      durum: "tamam";
      talepler: DestekTalebi[];
      /** Program ekiplerinin adları, kimlik sırasıyla. */
      ekipler: string[];
      bugun: Gun;
      /** Program döneminin ilk günü; dönem yoksa null. */
      donemBasi: Gun | null;
    };

/** "other" türündeki talepler; ekran okuması varsa ayrı istek gitmez. */
async function digerTalepler() {
  const ekran = await ekranOkumasi("talep_ekrani");
  if (ekran)
    return {
      satirlar: ekran[TALEP_GORUNUMU].filter(
        (t) => (t as { type_code: string }).type_code === "other",
      ),
      hata: null,
    };
  const gunluk = (servisIstemcisi() as unknown as SupabaseClient).schema(
    GUNLUK_SEMASI,
  );
  return sayfaliOku((bas, son) =>
    gunluk
      .from(TALEP_GORUNUMU)
      .select(DIGER_TALEP_SUTUNLARI)
      .eq("type_code", "other")
      .order("request_id", { ascending: true })
      .range(bas, son),
  );
}

export async function talepDestekVerisiniOku(): Promise<TalepDestekVerisi> {
  const eslesme = await talepEslesmesiniGetir();
  if (eslesme.durum !== "tamam") return { durum: "veri_yok" };

  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const [squadlar, uyelikler, iterasyonlar, digerHam] = await Promise.all([
    ortak.from("squads").select(PROGRAM_EKIBI_KOLONLARI),
    ortak
      .from("squad_members")
      .select("squad_id, user_id, joined_on, left_on")
      .eq("member_role", "uye"),
    ortak.from("iterations").select("id, name, starts_on, ends_on"),
    digerTalepler(),
  ]);
  const hata =
    squadlar.error ?? uyelikler.error ?? iterasyonlar.error ?? digerHam.hata;
  if (hata) {
    console.error("[talep-destek] okuma hatası", { mesaj: hata.message });
    return { durum: "veri_yok" };
  }

  const ekipler = programEkipleri(squadlar.data ?? []).sort(
    (a, b) => a.id - b.id,
  );
  const ekipAdi = new Map(ekipler.map((e) => [e.id, e.name]));
  const adi = (id: number | null) =>
    id === null ? null : (ekipAdi.get(id) ?? null);
  const bugun = istanbulGunu(new Date());
  const kapsam = programKapsami(
    (iterasyonlar.data ?? []).map(iterasyondanProgram),
    bugun,
  );
  const uyelik = (uyelikler.data ?? []).map((u) => ({
    ekipId: u.squad_id,
    kisiId: u.user_id,
    giris: u.joined_on,
    cikis: u.left_on,
  }));

  const talepler: DestekTalebi[] = [
    ...eslesme.talepler.map((t) => ({
      grup: t.turGrubu,
      acilisGunu: t.acilisGunu,
      durum: t.durum,
      yanitDurumu: t.ilkYanitZamani
        ? ("yanitlandi" as const)
        : ("bekliyor" as const),
      yanitSuresiMs: null,
      ekip: adi(t.ekipId),
    })),
    ...digerleriDerle(digerHam.satirlar ?? [], kapsam, (kisi, gun) =>
      adi(gundekiEkip(kisi, gun, uyelik)),
    ),
  ];
  return {
    durum: "tamam",
    talepler,
    ekipler: ekipler.map((e) => e.name),
    // Program bittiyse grafik son program haftasında kalır (sonrası sayılmaz).
    bugun: kapsam && kapsam.bitis < bugun ? kapsam.bitis : bugun,
    donemBasi: kapsam?.donemler[0]?.baslangic ?? null,
  };
}
