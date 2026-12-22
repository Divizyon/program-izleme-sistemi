import type { NextRequest } from "next/server";

import { ekipPanosu } from "@/features/ekip-ozeti/pano";
import { ekipOzetiVerisiniOku } from "@/features/ekip-ozeti/veri";
import { katilimciDetayinaEris } from "@/features/katilimci-detayi/detay";
import { detayVerisiniOku } from "@/features/katilimci-detayi/veri";
import {
  konuKartiniGetir,
  type KartSonucu,
} from "@/features/uyarilar/konu-karti";
import { devamla } from "@/lib/devam-sayilari";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { oturumuOku } from "@/lib/oturum";
import { varsayilanHafta } from "@/lib/sprint-squad-ilerlemesi";
import { squadIlerlemeVerisiniOku } from "@/lib/sprint-squad-ilerlemesi-oku";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { uyariKonusunuOku } from "@/lib/supabase/uyari-deposu";
import type { Oturum } from "@/lib/yetki";

const SON_ETKINLIK_SAYISI = 4;

/** Ekip Özeti ve Sprint ilerlemesi ekranlarıyla aynı hesaplar; kişi adı yok. */
async function ekipKarti(ekipId: string): Promise<KartSonucu> {
  const [veri, esik, ilerleme] = await Promise.all([
    ekipOzetiVerisiniOku(),
    kritikEsigiOku(),
    squadIlerlemeVerisiniOku(),
  ]);
  if (veri === null) return { durum: 503 };
  const tek = { ...veri, ekipler: veri.ekipler.filter((e) => e.id === ekipId) };
  const pano = await devamla(tek.devam, () => ekipPanosu(tek, esik));
  const ekip = pano.ekipler[0];
  if (!ekip) return { durum: 404 };
  const squad =
    ilerleme.durum === "tamam"
      ? ilerleme.squadlar.find((s) => String(s.id) === ekipId)
      : undefined;
  const hafta =
    ilerleme.durum === "tamam"
      ? varsayilanHafta(ilerleme.haftalar, ilerleme.bugun)
      : 0;
  return {
    durum: 200,
    kart: {
      tur: "ekip",
      ad: ekip.ad,
      uye: ekip.uye,
      oran: ekip.oran,
      fark: ekip.fark,
      kritik: ekip.kritik,
      uretim: squad?.plan[hafta]
        ? { tamamlanan: squad.tamamlanan[hafta], plan: squad.plan[hafta] }
        : null,
      haftalik: pano.haftalar.map((h, i) => ({
        hafta: h,
        oran: ekip.haftalik[i],
      })),
    },
  };
}

/** Katılımcı detayıyla aynı akış: rol, erişim kaydı, veri. */
async function kisiKarti(oturum: Oturum, kisiId: string): Promise<KartSonucu> {
  const sonuc = await katilimciDetayinaEris({
    oturum,
    katilimciId: kisiId,
    depo: erisimKaydiDeposu,
    veriOku: detayVerisiniOku,
  });
  if (sonuc.durum !== 200) return sonuc;
  const { veri } = sonuc.detay;
  if (veri.durum === "yetkisiz") return { durum: 403 };
  if (veri.durum !== "tamam") return { durum: 503 };
  const d = veri.detay;
  return {
    durum: 200,
    kart: {
      tur: "katilimci",
      ad: d.ad,
      ekip: d.ekip,
      oranMetni: d.oranMetni,
      katildi: d.katildi,
      mazeretli: d.mazeretli,
      katilmadi: d.katilmadi,
      sonEtkinlikler: d.satirlar
        .flatMap((s) =>
          s.etiket
            ? [{ id: s.id, ad: s.baslik, gun: s.gun, sonuc: s.etiket.metin }]
            : [],
        )
        .slice(-SON_ETKINLIK_SAYISI)
        .reverse(),
    },
  };
}

export async function GET(
  _istek: NextRequest,
  ctx: RouteContext<"/uyarilar/konu/[id]">,
) {
  const { id } = await ctx.params;
  const oturum = await oturumuOku();
  const sonuc = await konuKartiniGetir({
    oturum,
    uyariId: id,
    konuOku: uyariKonusunuOku,
    ekipKarti,
    kisiKarti: (kisiId) => kisiKarti(oturum, kisiId),
  });
  // Cevap kişiye özel; hata da kart da önbelleğe girmez.
  const headers = { "Cache-Control": "private, no-store" };
  return sonuc.durum === 200
    ? Response.json(sonuc.kart, { headers })
    : new Response(null, { status: sonuc.durum, headers });
}
