"use server";

import { refresh } from "next/cache";

import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import {
  acikUyariSayisiniOku,
  kararNotuYaz,
  uyariAyarGuncellemeIzniVar,
  uyariGuncellemeIzniVar,
  uyariHesabiEskiMi,
  uyarilariOku,
  uyarilariYenile,
  uyariTurAyariniOku,
  uyariTurunuGuncelle,
} from "@/lib/supabase/uyari-deposu";
import {
  uyariAyariniKaydet,
  type AyarKaydetSonucu,
} from "@/lib/uyari-ayarlari";

import { kararNotuKaydet, type KararNotuSonucu } from "./karar-notu";
import { konuAdlariniOku } from "./veri";
import { zilSayisiniOku, zilUyarilariniOku, type ZilOkumasi } from "./zil";

/**
 * Üst bardaki uyarılar modalının okuması (195). Girdi almaz; rol ve izin
 * burada yeniden kontrol edilir (zil yalnız yetkili role çizilse de).
 * Pencere açılınca (`hesapla`) son hesaplama 5 dakikadan eskiyse önce
 * hesaplar ve ekip / katılımcı adlarını erişim kaydıyla okur; sayfa
 * yüklenirken yalnız okur (Selçuk, 18 Aralık).
 */
export async function zilUyarilariniGetir(
  hesapla: boolean,
): Promise<ZilOkumasi> {
  return zilUyarilariniOku({
    oturum: await oturumuOku(),
    hesapla:
      hesapla === true
        ? async (kullaniciId) => {
            if (await uyariHesabiEskiMi())
              await uyarilariYenile({ kullaniciId });
          }
        : undefined,
    oku: () => uyarilariOku({ yalnizAcik: true }),
    adlar:
      hesapla === true
        ? {
            oku: konuAdlariniOku,
            erisimKaydiYaz: (kullaniciId) =>
              erisimKaydiDeposu.ekleAcilis({
                kullaniciId,
                ekran: "uyarilar",
                zaman: new Date(),
              }),
          }
        : undefined,
  });
}

/**
 * Zilin aralıklı sayı okuması (195): açık uyarı sayısı artınca zil sallanır.
 * Girdi almaz; rol burada, izin okumanın içinde yeniden kontrol edilir.
 * Hesaplamayı tetiklemez; yalnız sayı döner, kişi verisi yok.
 */
export async function zilSayisiniGetir(): Promise<number | null> {
  return zilSayisiniOku({
    oturum: await oturumuOku(),
    oku: acikUyariSayisiniOku,
  });
}

/**
 * Uyarılar sayfasının ayarlar bölümünün Server Action'ı (E7-T06). Rol ve
 * izin burada yeniden kontrol edilir; girdi Zod ile çözülür
 * (lib/uyari-ayarlari.ts). Aç / kapat ve Epic 7 eşiği service_role ile
 * alert_types'a (uyari-deposu.ts), devam eşiği kullanıcının oturumuyla
 * critical_thresholds'a yazılır (RLS).
 *
 * Kayıttan sonra refresh(): sayfa sunucuda yeniden çizilir; açılışta çalışan
 * hesaplama (E7-T01) yeni ayarla yeniden çalışır. Uyarılar listesi "Yenile"ye
 * basmadan güncellenir; eşiği kullanan ekranlar açıldıklarında yeni değeri
 * okur.
 */
export async function uyariAyariniKaydetEylemi(
  _onceki: AyarKaydetSonucu,
  form: FormData,
): Promise<AyarKaydetSonucu> {
  const sonuc = await uyariAyariniKaydet({
    oturum: await oturumuOku(),
    form: Object.fromEntries(
      [...form.entries()].filter(([, d]) => typeof d === "string"),
    ),
    bagimliliklar: {
      guncellemeIzniVar: uyariAyarGuncellemeIzniVar,
      turuOku: uyariTurAyariniOku,
      turuGuncelle: uyariTurunuGuncelle,
      async devamEsigiEkle(satir) {
        const { error } = await (
          await sunucuIstemcisi()
        )
          .schema("izleme")
          .from("critical_thresholds")
          .insert(satir);
        if (error) {
          // Anahtar ya da kişisel veri yazılmaz.
          console.error("[uyari-ayarlari] devam eşiği kaydı", {
            kod: error.code,
          });
          throw new Error(error.message);
        }
      },
    },
  });
  if (sonuc.durum === "kaydedildi") refresh();
  return sonuc;
}

/**
 * Karar notu formunun Server Action'ı (E7-T07). Rol ve izin burada yeniden
 * kontrol edilir (form yalnızca yetkili ekranda görünse de); değer Zod ile
 * doğrulanır (karar-notu.ts). Yazma service_role ile depoda
 * (lib/supabase/uyari-deposu.ts · kararNotuYaz).
 *
 * Kayıttan sonra refresh(): ekran notun son hali ve karar durumuyla yeniden
 * çizilir.
 */
export async function kararNotuKaydetEylemi(
  _onceki: KararNotuSonucu,
  form: FormData,
): Promise<KararNotuSonucu> {
  const sonuc = await kararNotuKaydet({
    oturum: await oturumuOku(),
    uyariDegeri: form.get("uyari"),
    notDegeri: form.get("not"),
    izinVar: uyariGuncellemeIzniVar,
    async yaz(g) {
      try {
        return await kararNotuYaz(g);
      } catch (hata) {
        // Not metni ya da kişi bilgisi günlüğe yazılmaz.
        console.error("[uyarilar] karar notu yazılamadı", {
          uyari: g.uyariId,
          mesaj: hata instanceof Error ? hata.message : String(hata),
        });
        throw hata;
      }
    },
  });
  if (sonuc.durum === "kaydedildi") refresh();
  return sonuc;
}
