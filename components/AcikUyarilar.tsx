import Link from "next/link";

import { formatTarihSaat } from "@/lib/tarih";
import { UYARI_TURLERI } from "@/lib/uyari";
import type { OkunanUyari } from "@/lib/uyari-kayit";

const sayiBicimi = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

function turAdi(kod: string): string {
  return UYARI_TURLERI.find((t) => t.kod === kod)?.ad ?? kod;
}

/**
 * Detay ekranlarındaki açık uyarılar (E7-T05). Son hesaplamadaki açık
 * uyarılar; bilgiler Uyarılar ekranındakiyle aynı: tür, açıklama, değer /
 * eşik, ilk görülme, karar durumu ve kaynak bağlantısı. Kişi adı yazılmaz.
 */
export function AcikUyarilar({
  uyarilar,
}: {
  uyarilar: readonly OkunanUyari[];
}) {
  if (uyarilar.length === 0) {
    return (
      <p role="status" className="text-body-sm text-muted-foreground">
        Açık uyarı yok.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {uyarilar.map((u) => (
        <li
          key={u.id}
          className="flex flex-col gap-1 rounded-xl bg-warning-subtle px-3 py-2 text-body-sm text-foreground nokta-warning"
        >
          <span className="font-medium">{turAdi(u.tur)}</span>
          <span>{u.aciklama}</span>
          <span className="text-muted-foreground tabular-nums">
            Değer / eşik: {sayiBicimi.format(u.deger)} /{" "}
            {u.esik === null ? "—" : sayiBicimi.format(u.esik)} · İlk görülme:{" "}
            {formatTarihSaat(u.ilkGorulme)} ·{" "}
            {u.kararDurumu === "decided" ? "Karar alındı" : "Karar alınmadı"}
          </span>
          {/* Yalnızca uygulama içi bağlantı ("//" başka siteye gider). */}
          {u.baglanti.startsWith("/") && !u.baglanti.startsWith("//") && (
            <Link
              href={u.baglanti}
              className="w-fit text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
            >
              Kaynağı aç
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
