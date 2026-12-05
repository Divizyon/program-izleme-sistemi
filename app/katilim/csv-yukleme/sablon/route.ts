import { oturumuOku } from "@/features/katilim-csv/erisim";
import { sablonCevabi } from "@/features/katilim-csv/sablon";

export async function GET() {
  return sablonCevabi(await oturumuOku());
}
