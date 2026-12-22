import { IskeletCubugu } from "@/components/EkranIskeleti";

import "./TalepDestek.css";

/** Ekranla aynı kutular ve boylar; yazı ve giriş animasyonu yok. */
export function TalepDestekIskeleti() {
  return (
    <main className="tdes" aria-busy="true">
      <p role="status" className="sr-only">
        Yükleniyor…
      </p>
      <div aria-hidden="true" className="kartlar">
        {[0, 1, 2].map((i) => (
          <div key={i} className="kc">
            <IskeletCubugu className="h-8 w-12" />
            <IskeletCubugu className="h-8 w-40" />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="grafik">
        <IskeletCubugu className="h-5 w-72 max-w-full" />
        <IskeletCubugu className="h-5 w-40" />
        <svg viewBox="0 0 1200 420" className="cizim" />
        <IskeletCubugu className="h-5 w-80 max-w-full" />
      </div>
    </main>
  );
}
