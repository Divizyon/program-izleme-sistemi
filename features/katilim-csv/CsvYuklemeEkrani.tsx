import { oturumuOku } from "@/lib/oturum";

import { CsvYuklemeFormu } from "./CsvYuklemeFormu";
import { csvYuklemeErisimi } from "./erisim";

export const SABLON_ADRESI = "/katilim/csv-yukleme/sablon";

/**
 * CSV ile toplu katılım yükleme ekranı (T-1.4). Rol sunucuda kontrol edilir;
 * Direktörlük dışındaki hesaplara ekran hiç render edilmez.
 */
export async function CsvYuklemeEkrani() {
  const erisim = csvYuklemeErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="text-heading-md text-destructive">
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-heading-lg">CSV ile katılım yükleme</h1>
        <p className="text-body-md text-muted-foreground">
          Şablonu indirip katılımcı, etkinlik ve durum sütunlarını doldurun.
          Etkinlik, etkinliğin numarasıdır; program günü etkinlikten alınır.
          Durum Katıldı, Katılmadı, Mazeretli ya da Online olmalı. Aynı kişi ve
          etkinlik dosyada birden fazla varsa son satır kaydedilir. Hatalı
          satırlar atlanır ve aşağıda listelenir.
        </p>
      </header>

      <section className="flex flex-col gap-6 rounded-md border border-border bg-card p-6">
        <a
          href={SABLON_ADRESI}
          download
          className="self-start text-body-md text-primary hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          CSV şablonunu indir
        </a>
        <CsvYuklemeFormu />
      </section>
    </main>
  );
}
