import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";
import { clientEnv, getServerEnv } from "@/lib/env";
import { sureliFetch } from "@/lib/supabase/sureli-fetch";

/**
 * service_role istemcisi. RLS'i atlar; bu yüzden yalnızca şu işler için:
 *   · K4 okumaları (başka ürünlerin pizle_*_v1 görünümleri; AGENTS.md)
 *   · izleme.record_unmatched
 *   · erişim kaydı (izleme.participant_access_log)
 *   · rapor arşivi (izleme.report_archive ve izleme-report-archive bucket'ı;
 *     features/raporlar/depo.ts, E9-T06)
 * Kullanıcı verisini bu istemciyle okumadan önce rol sunucuda kontrol edilir.
 *
 * Anahtar yalnızca sunucuda okunur ("server-only"); tanımlı değilse hata
 * fırlatır. Çağıran taraf bunu "işlem yapılamadı" olarak ele alır.
 */
export function servisIstemcisi() {
  const { SUPABASE_SECRET_KEY } = getServerEnv();
  if (!SUPABASE_SECRET_KEY) {
    throw new Error("SUPABASE_SECRET_KEY tanımlı değil.");
  }
  return createClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SECRET_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: sureliFetch },
    },
  );
}
