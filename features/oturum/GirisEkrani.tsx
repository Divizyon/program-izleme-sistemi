import { donusAdresi } from "./donus";
import { GirisSahnesi } from "./GirisSahnesi";

/**
 * Giriş ekranı (tuval "Giriş · Damla"): koyu sahne, başlık ve "Giriş yap";
 * form aynı sayfada açılır. Gece modunda koyu sahne (globals.css: main[data-giris] yuzey-siyah token'ları), Gündüz modunda açık zemin.
 * Kayıt kapalı; hesaplar davetle açılır. Giriş mantığı GirisFormu'nda.
 */
export async function GirisEkrani({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { sonra } = await searchParams;

  return (
    <main
      data-giris
      className="relative flex min-h-dvh flex-1 flex-col items-center overflow-hidden bg-background text-foreground"
    >
      {/* Başlık ve form ekranın alt yarısında (tasarım); üst boşluk 3 pay. */}
      <div aria-hidden="true" className="flex-3" />
      <GirisSahnesi sonra={donusAdresi(sonra)} />
      <div aria-hidden="true" className="flex-1" />
    </main>
  );
}
