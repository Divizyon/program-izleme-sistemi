import { sablonCevabi } from "@/features/katilim-csv/sablon";
import { oturumuOku } from "@/lib/oturum";

export async function GET() {
  return sablonCevabi(await oturumuOku());
}
