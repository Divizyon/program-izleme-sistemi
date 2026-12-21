import type { DurumRengi, EkipDurumMetni, KartRengi } from "./model";

// Sprint raporunun renk eşlemeleri; ekran ve PDF aynı sınıfları kullanır.
// Sınıflar tam yazılır (Tailwind taraması için). Renk tek başına anlam
// taşımaz: her dilim ve durum yazıyla da gösterilir.

/** Sayı kartının sol şeridi (ekran). */
export const KART_SERIDI: Record<KartRengi, string> = {
  "squad-1": "border-l-squad-1",
  "squad-2": "border-l-squad-2",
  "squad-3": "border-l-squad-3",
  "squad-4": "border-l-squad-4",
  destructive: "border-l-destructive",
};

/** Sayı kartının üst şeridi (PDF). */
export const KART_ZEMINI: Record<KartRengi, string> = {
  "squad-1": "bg-squad-1",
  "squad-2": "bg-squad-2",
  "squad-3": "bg-squad-3",
  "squad-4": "bg-squad-4",
  destructive: "bg-destructive",
};

/** ClickUp durumunun dilim rengi (tuvaldeki tonlar). */
export const DURUM_ZEMINI: Record<DurumRengi, string> = {
  backlog: "bg-gri-dolgu",
  open: "bg-muted-foreground",
  in_progress: "bg-squad-1",
  pending: "bg-squad-2",
  blocked: "bg-destructive",
  completed: "bg-chart-1",
  in_review: "bg-kehribar",
  accepted: "bg-squad-3",
  rejected: "bg-chart-5",
  closed: "bg-squad-4",
  diger: "bg-chart-8",
};

/** Ekip (ve ekibin epic'leri) rengi: sıraya göre squad-1…4. */
const EKIP_ZEMINLERI = [
  "bg-squad-1",
  "bg-squad-2",
  "bg-squad-3",
  "bg-squad-4",
] as const;

export function ekipZemini(sira: number): string {
  return EKIP_ZEMINLERI[Math.max(0, sira) % EKIP_ZEMINLERI.length];
}

/** Ekip durumu rozeti (ekran) ve PDF'teki nokta. */
export const EKIP_DURUMU: Record<
  EkipDurumMetni,
  { rozet: string; nokta: string }
> = {
  Geride: {
    rozet: "bg-destructive-subtle nokta-destructive",
    nokta: "nokta-destructive",
  },
  "Devam düşük": {
    rozet: "bg-warning-subtle nokta-warning",
    nokta: "nokta-warning",
  },
  Yolunda: {
    rozet: "bg-success-subtle nokta-success",
    nokta: "nokta-success",
  },
};
