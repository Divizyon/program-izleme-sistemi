import { OzeteDon } from "@/components/OzeteDon";
import type { DegerlendirmeSayfasi } from "@/lib/degerlendirme-sayfalari";
import type { GelisimProgrami } from "@/lib/gelisim-programi";
import { guvenliGeriAdresi } from "@/lib/geri-adresi";
import { KAYNAK_ULASILAMIYOR } from "@/lib/kaynak-uyarisi";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { degerlendirme360uOku } from "@/lib/degerlendirme-360-oku";

import { Degerlendirme360Paneli } from "./Degerlendirme360Paneli";
import { programEkipAdlari } from "./depo";
import { ilerlemeyiHazirla } from "./ilerleme-erisimi";
import { sayfaVerisi } from "./sayfa-verisi";
import { ilerlemeyiHesapla } from "@/lib/degerlendirme-360/ilerleme-hesabi";
import { SAYFA } from "@/components/gorunum";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadığı için 360° sonuçları gösterilemiyor.",
} as const;

/**
 * 360° değerlendirme sonuçları (T-3.3, US-3). Açılışta görünümler sunucuda
 * okunur; "Yenile" aynı okumayı tekrarlar. Rol ve izin sunucuda kontrol
 * edilir; yetkisi olmayana ekran hiç render edilmez.
 */
export async function Degerlendirme360Ekrani({
  geri,
  program = "yazilim",
  sayfa = "genel",
}: {
  /** Özetten gelindiyse dönüş adresi (?geri=, E8-T10). */
  geri?: string | string[];
  /** Menüdeki program ve sayfa (23 Ara). */
  program?: GelisimProgrami;
  sayfa?: DegerlendirmeSayfasi;
} = {}) {
  // 360 okuması ve eşikler (oturumla, RLS) tek giriş noktasından; Program
  // İlerlemesi'nin işaretleri de aynı okumayı kullanır (A2). Eşikler
  // okunamazsa işaretler hesaplanmaz ("İlerleme işaretleri henüz alınmadı.").
  const [oturum, { sonuc, esikler }, programEkipleri] = await Promise.all([
    oturumuOku(),
    degerlendirme360uOku(program === "yazilim" ? "ekran" : "ornek"),
    programEkipAdlari(),
  ]);

  if (sonuc.durum === 401 || sonuc.durum === 403 || sonuc.durum === 503) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {UYARILAR[sonuc.durum]}
        </p>
      </main>
    );
  }

  // E5-T07: işaretler (E5-T06) bu ekranın okuduğu veriden hesaplanır;
  // katılımcı adları için erişim kaydı yazılır. Yalnız ilk sayfa kullanır.
  const ilerleme =
    sonuc.durum === 200 && program === "yazilim" && sayfa === "genel"
      ? await ilerlemeyiHazirla(
          ilerlemeyiHesapla({
            veri: sonuc.veri,
            esikler,
            yetkinlikKimlikleri: sonuc.yetkinlikKimlikleri,
          }),
          { oturum, erisimDeposu: erisimKaydiDeposu },
        )
      : null;

  return (
    <main className={SAYFA}>
      <OzeteDon adres={guvenliGeriAdresi(geri)} />
      <Degerlendirme360Paneli
        ilkVeri={sonuc.durum === 200 ? sayfaVerisi(sonuc.veri, sayfa) : null}
        ilkHata={
          sonuc.durum === 502
            ? `${KAYNAK_ULASILAMIYOR.degerlendirme} Yenile'yi deneyin.`
            : null
        }
        programEkipleri={programEkipleri}
        ilerleme={ilerleme}
        program={program}
        sayfa={sayfa}
      />
    </main>
  );
}
