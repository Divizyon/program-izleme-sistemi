import type { DurumRengi, EkipDurumMetni } from "./model";

// Sprint raporunun renk eşlemeleri; ekran ve PDF aynı sınıfları kullanır.
// Sınıflar tam yazılır (Tailwind taraması için). Renk tek başına anlam
// taşımaz: her dilim ve durum yazıyla da gösterilir.

/** ClickUp durumunun dilim rengi (tuvaldeki tonlar). */
export const DURUM_ZEMINI: Record<DurumRengi, string> = {
  backlog: "bg-gri-dolgu",
  open: "bg-muted-foreground",
  in_progress: "bg-squad-1",
  pending: "bg-squad-2",
  blocked: "bg-destructive",
  completed: "bg-chart-1",
  in_review: "bg-chart-6",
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
