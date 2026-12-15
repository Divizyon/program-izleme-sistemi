import Link from "next/link";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { Ikon } from "@/components/Ikon";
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
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Kritik eşik"
          aciklama={[
            'Sistemin "devamı düşük" kabul ettiği en düşük devam oranı.',
            "Ortalaması eşiğin altındaki ekip Kritik, eşikte olan Sınırda, üstündeki Normal görünür.",
            "Eşik değişince durumlar yeni değerle yeniden hesaplanır.",
          ]}
        />
        <Link
          href={EKRANLAR.ekip_ozeti.adres}
          className="group/git inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card ps-4 pe-3 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
        >
          Ekip özetine git
          <span className="transition-transform duration-200 ease-out group-hover/git:translate-x-0.5 motion-reduce:transition-none">
            <Ikon ad="ok" />
          </span>
        </Link>
      </header>

      <section className="flex max-w-2xl flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
        <p className="flex flex-col gap-1">
          <span className="text-body-sm text-muted-foreground">
            Geçerli eşik:
          </span>{" "}
          <span className="font-heading text-display text-foreground tabular-nums">
            %{esik}
          </span>
        </p>
        <KritikEsikFormu mevcut={esik} />
        <p className="border-t border-border pt-4 text-body-sm text-muted-foreground">
          Her değişiklik ayrı kayıt olarak saklanır; eski değerler silinmez.
        </p>
      </section>
    </main>
  );
}
