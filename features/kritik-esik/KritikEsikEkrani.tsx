import Link from "next/link";

import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { oturumuOku } from "@/lib/oturum";
import { EKRANLAR } from "@/lib/yetki";

import { kritikEsikErisimi } from "./erisim";
import { KritikEsikFormu } from "./KritikEsikFormu";

/**
 * Kritik eşik ekranı (T-25.1 · US-25). Rol sunucuda kontrol edilir; yetkisi
 * olmayan role ekran hiç render edilmez. Geçerli eşik izleme.critical_thresholds'
 * tan okunur; kayıt yoksa varsayılan gelir (lib/kritik-esik.ts).
 */
export async function KritikEsikEkrani() {
  const erisim = kritikEsikErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  const esik = await kritikEsigiOku();

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Kritik eşik</h1>
        <p className="text-body-md text-muted-foreground">
          Sistemin &quot;devamı düşük&quot; kabul ettiği en düşük devam oranı.
          Ortalaması eşiğin altındaki ekip Kritik, eşikte olan Sınırda,
          üstündeki Normal görünür. Eşik değişince durumlar yeni değerle yeniden
          hesaplanır.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        <p className="text-body-md">
          Geçerli eşik: <span className="tabular-nums">%{esik}</span>
        </p>
        <KritikEsikFormu mevcut={esik} />
        <p className="text-body-sm text-muted-foreground">
          Her değişiklik ayrı kayıt olarak saklanır; eski değerler silinmez.{" "}
          <Link
            href={EKRANLAR.ekip_ozeti.adres}
            className="text-foreground underline-offset-2 hover:underline"
          >
            Ekip özetine git
          </Link>
        </p>
      </section>
    </main>
  );
}
