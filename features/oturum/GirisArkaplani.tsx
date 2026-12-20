"use client";

import { useEffect, useRef } from "react";

// Giriş arka planı (tuval "Giriş · Damla"): WebGL ile ışıltılı bir damla;
// form açılınca damla söner ve yerine formül karakterlerinden bir daire
// belirir. WebGL açılmazsa hiçbir şey çizilmez, sayfanın düz zemini kalır.
// prefers-reduced-motion'da sürekli çizim yok: tek kare çizilir (form
// açılıp kapanınca yeniden).

const VS = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;
uniform vec2 R;uniform float T,K,S,OY,CS;uniform vec2 M;
const vec3 A=vec3(.98,.698,.345);
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdf(vec3 p){
  p/=S;
  float t=T*1.9;
  vec3 a=vec3(sin(t*.43)*.4+M.x*.22,cos(t*.37)*.28+M.y*.16,sin(t*.31)*.22);
  vec3 b=vec3(cos(t*.33+1.)*.5,sin(t*.51+2.)*.55,cos(t*.27)*.3);
  vec3 c=vec3(sin(t*.57+4.)*.34,cos(t*.45+1.)*.4,sin(t*.39+3.)*.32);
  float d=smin(length(p-a)-.6,length(p-b)-.42,.55);
  d=smin(d,length(p-c)-.36,.5);
  d+=.065*sin(p.x*4.+t*1.3)*sin(p.y*5.-t*.9)*sin(p.z*3.5+t*.7);
  return d*S;
}
vec3 nrm(vec3 p){vec2 e=vec2(.004,-.004);return normalize(e.xyy*sdf(p+e.xyy)+e.yyx*sdf(p+e.yyx)+e.yxy*sdf(p+e.yxy)+e.xxx*sdf(p+e.xxx));}
vec3 irid(float x){
  float h=fract(x);
  vec3 c0=A,c1=vec3(1.,.48,.24),c2=vec3(1.,.5,.68),c3=vec3(.7,.6,1.),c4=vec3(1.,.9,.68);
  vec3 c=mix(c0,c1,smoothstep(.0,.2,h));c=mix(c,c2,smoothstep(.2,.38,h));c=mix(c,c3,smoothstep(.38,.5,h));c=mix(c,c4,smoothstep(.5,.66,h));c=mix(c,c0,smoothstep(.66,.95,h));
  return c;}
void main(){
  vec2 fc=gl_FragCoord.xy;
  vec2 uv=(2.*fc-R)/R.y;
  uv.y-=OY;
  vec3 ro=vec3(0.,0.,3.2),rd=normalize(vec3(uv,-1.9));
  vec3 L=normalize(vec3(-.5,.8,.6));
  vec3 col=vec3(0.);float md=9.;
  float dt=3.4/80.;float tt=1.5;
  for(int i=0;i<80;i++){
    vec3 p=ro+rd*tt;float d=sdf(p);md=min(md,d);
    float g=exp(-abs(d)*70.);
    if(g>.01){
      vec3 n=nrm(p);float fr=1.-abs(dot(n,rd));
      vec3 ic=irid(dot(n,vec3(.35,.7,.25))*1.3+p.y*.6+T*.06);
      float sp=pow(max(dot(reflect(rd,n),L),0.),22.);
      col+=(ic*(pow(fr,3.)*1.5+.12)+vec3(1.,.95,.85)*sp*.9+A*.04)*g*dt*7.;
    }
    if(d<0.)col+=A*.0045;
    tt+=dt;
  }
  col+=A*exp(-max(md,0.)*7.)*.09;
  col*=(1.-K*.9);
  col=1.-exp(-col*1.6);
  float vg=1.-length((2.*fc-R)/R.y)*.35;
  vec3 bg=vec3(.024,.02,.026)+A*.018*vg;
  col+=bg;
  vec2 f=fract(fc/CS)-.5;float dm=smoothstep(.44,.2,length(f));
  col*=mix(.28,1.18,dm);
  col+=A*.03*dm*vg;
  gl_FragColor=vec4(col,1.);
}`;

// Formül dairesinin karakterleri ve satırları (tasarımdaki metinler).
const GLIF = "∑∫≈∆√∞πλμσ≠≤≥⊕⊗∂∇∈∀∃⇒→×·±∧∨¬⊂∘∝".split("");
// Canvas'a CSS sınıfı geçmez: renkler çalışırken token'lardan okunur.
const PALET_TOKENLARI = [
  "--color-brand",
  "--color-chart-1",
  "--color-chart-5",
  "--color-chart-3",
  "--color-buz",
  "--color-foreground",
];
const CEKIRDEK = [
  "Σ günlük(t) = 53 hafta",
  "360° → ort(puan) = 4,2",
  "katılım = aktif / toplam",
  "squad₀₄ · ekip = 12",
  "üretim : 44 / 53",
  "■program izleme■",
  "%85 katılım ≥ hedef",
  "Δ gelişim = +0,4",
  "marketplace : ürün × satış",
  "etkinlik(ay) = 6",
  "e(direktör) ↦ ham veri",
  "yorum = 0",
  "Divizyon · 2026",
];

interface Satir {
  y: number;
  adet: number;
  cekirdek: string;
  yan: { c: string; renk: string; kutu: boolean }[];
}

const yumusat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

export function GirisArkaplani({ form }: { form: boolean }) {
  const kok = useRef<HTMLDivElement>(null);
  const formRef = useRef(form);
  const ciz = useRef<(() => void) | null>(null);

  useEffect(() => {
    formRef.current = form;
    ciz.current?.();
  }, [form]);

  useEffect(() => {
    const root = kok.current!;
    const cv = root.querySelector<HTMLCanvasElement>("canvas[data-gl]")!;
    const gx = root.querySelector<HTMLCanvasElement>("canvas[data-gx]")!;
    const gl = cv.getContext("webgl", {
      antialias: false,
      premultipliedAlpha: false,
    });
    const cx = gx.getContext("2d");
    if (!gl || !cx) return;
    const css = getComputedStyle(root);
    const tok = (n: string) => css.getPropertyValue(n).trim();
    const marka = tok("--color-brand");
    const metin = tok("--color-foreground");
    const PALET = PALET_TOKENLARI.map(tok);
    let pr: WebGLProgram;
    try {
      const sh = (t: number, s: string) => {
        const o = gl.createShader(t)!;
        gl.shaderSource(o, s);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS))
          throw new Error("shader");
        return o;
      };
      pr = gl.createProgram()!;
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("link");
    } catch {
      return;
    }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const pl = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(pl);
    gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(
      ["R", "T", "K", "S", "OY", "CS", "M"].map((n) => [
        n,
        gl.getUniformLocation(pr, n),
      ]),
    );
    root.dataset.hazir = "";

    let dpr = 1;
    let W = 0;
    let H = 0;
    const boyut = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = root.clientWidth;
      H = root.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      gl.viewport(0, 0, cv.width, cv.height);
      gx.width = W * devicePixelRatio;
      gx.height = H * devicePixelRatio;
      cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    };
    boyut();

    let mx = 0;
    let my = 0;
    let sx = 0;
    let sy = 0;
    const hareket = (e: PointerEvent) => {
      const B = root.getBoundingClientRect();
      mx = ((e.clientX - B.left) / B.width) * 2 - 1;
      my = -(((e.clientY - B.top) / B.height) * 2 - 1);
    };
    const cik = () => {
      mx = 0;
      my = 0;
    };
    window.addEventListener("pointermove", hareket);
    document.addEventListener("pointerleave", cik);

    let satirlar: Satir[] = [];
    let geo = "";
    let sonGlif = 0;
    const doldur = (r: Satir, p: number) => {
      const uz = r.cekirdek.replace(/■/g, "").length;
      const yan = Math.max(0, r.adet - (uz ? uz + 2 : 0));
      for (let j = 0; j < yan; j++) {
        if (!r.yan[j] || Math.random() < p)
          r.yan[j] = {
            c: GLIF[(Math.random() * GLIF.length) | 0],
            renk: PALET[(Math.random() * PALET.length) | 0],
            kutu: Math.random() < 0.07,
          };
      }
      r.yan.length = yan;
    };
    const satirKur = (R: number, lh: number, cw: number) => {
      satirlar = [];
      const n = Math.floor((2 * R) / lh);
      for (let i = 0; i < n; i++) {
        const y = -R + lh * (i + 0.5);
        const ch = 2 * Math.sqrt(Math.max(R * R - y * y, 0));
        satirlar.push({ y, adet: Math.floor(ch / cw), cekirdek: "", yan: [] });
      }
      let ci = 0;
      for (const r of satirlar) {
        if (r.adet >= 19)
          r.cekirdek =
            CEKIRDEK.find(
              (c, j) => j >= ci && c.replace(/■/g, "").length + 4 <= r.adet,
            ) ?? "";
        const j = CEKIRDEK.indexOf(r.cekirdek);
        if (j >= 0) ci = (j + 1) % CEKIRDEK.length;
      }
      satirlar.forEach((r) => doldur(r, 1));
    };

    let k = 0;
    const glifCiz = (simdi: number) => {
      cx.clearRect(0, 0, W, H);
      if (k < 0.01) return;
      const R = H * 0.2; // tasarımda 0.24; form başlığıyla çakışmasın
      const cxp = W / 2;
      const cyp = H * 0.32;
      const lh = Math.max(20, R / 8.6);
      cx.font = `500 ${lh * 0.68}px ui-monospace, monospace`;
      const cw = cx.measureText("M").width;
      const key = [R | 0, lh | 0, cw | 0].join();
      if (key !== geo) {
        geo = key;
        satirKur(R, lh, cw);
      }
      if (simdi - sonGlif > 90) {
        sonGlif = simdi;
        satirlar.forEach((r) => doldur(r, 0.18));
      }
      cx.save();
      cx.globalAlpha = k;
      cx.globalAlpha = k * 0.1;
      cx.fillStyle = marka;
      cx.beginPath();
      cx.arc(cxp, cyp, R * 1.08, 0, 7);
      cx.fill();
      cx.textBaseline = "middle";
      const acilis = yumusat((k - 0.1) / 0.9);
      for (const r of satirlar) {
        const gor = yumusat(acilis * 1.6 - (Math.abs(r.y) / R) * 0.6);
        if (gor <= 0) continue;
        const cekirdek = r.cekirdek.replace(/■/g, "");
        const vurgu = r.cekirdek.includes("■");
        const yari = r.yan.length >> 1;
        const ara = cekirdek.length ? 2 : 0;
        let x = cxp - ((r.yan.length + cekirdek.length + ara) * cw) / 2;
        const y = cyp + r.y;
        const koy = (ch: string, renk: string, kutu: boolean) => {
          const dx = (x + cw / 2 - cxp) / (Math.sqrt(R * R - r.y * r.y) + 1);
          cx.globalAlpha =
            k * gor * (0.25 + 0.75 * Math.max(0, 1 - Math.abs(dx) ** 6));
          if (kutu) {
            cx.strokeStyle = renk;
            cx.lineWidth = 1;
            cx.strokeRect(x + 1, y - lh * 0.38, cw - 2, lh * 0.76);
          }
          cx.fillStyle = renk;
          cx.fillText(ch, x, y);
          x += cw;
        };
        for (let j = 0; j < yari; j++)
          koy(r.yan[j].c, r.yan[j].renk, r.yan[j].kutu);
        if (ara) x += cw;
        if (vurgu) {
          cx.globalAlpha = k * gor * 0.85;
          cx.strokeStyle = marka;
          cx.lineWidth = 1.4;
          cx.beginPath();
          cx.roundRect(
            x - cw * 0.35,
            y - lh * 0.44,
            cekirdek.length * cw + cw * 0.7,
            lh * 0.88,
            4,
          );
          cx.stroke();
        }
        for (const ch of cekirdek) koy(ch, vurgu ? marka : metin, false);
        if (ara) x += cw;
        for (let j = yari; j < r.yan.length; j++)
          koy(r.yan[j].c, r.yan[j].renk, r.yan[j].kutu);
      }
      cx.globalAlpha = k * 0.3;
      cx.strokeStyle = marka;
      cx.lineWidth = 1.2;
      cx.beginPath();
      cx.arc(cxp, cyp, R * 1.02, 0, 7);
      cx.stroke();
      cx.restore();
    };

    const kare = (t: number, simdi: number) => {
      const intro = yumusat((t - 1.6) / 1.6);
      const S =
        (0.25 + 0.75 * yumusat(t / 1.4)) *
        (1.15 - 0.4 * intro) *
        (1 - 0.12 * k);
      gl.uniform2f(U.R, cv.width, cv.height);
      gl.uniform1f(U.T, t);
      gl.uniform1f(U.K, k);
      gl.uniform1f(U.S, S);
      gl.uniform1f(U.OY, 0.3 * intro);
      gl.uniform1f(U.CS, 4 * dpr);
      gl.uniform2f(U.M, sx, sy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      glifCiz(simdi);
    };

    const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    const t0 = performance.now();
    let once = t0;
    const dongu = (simdi: number) => {
      const t = (simdi - t0) / 1000;
      const dt = Math.min(0.05, (simdi - once) / 1000);
      once = simdi;
      sx += (mx - sx) * Math.min(1, dt * 2.5);
      sy += (my - sy) * Math.min(1, dt * 2.5);
      k += ((formRef.current ? 1 : 0) - k) * Math.min(1, dt * 2.2);
      kare(t, simdi);
      raf = requestAnimationFrame(dongu);
    };
    const baslat = () => {
      cancelAnimationFrame(raf);
      if (azHareket.matches) {
        // Hareketsiz: girişin son hâli, tek kare.
        k = formRef.current ? 1 : 0;
        kare(3.2, performance.now());
      } else {
        raf = requestAnimationFrame(dongu);
      }
    };
    ciz.current = () => {
      if (azHareket.matches) baslat();
    };
    const yenidenBoyut = new ResizeObserver(() => {
      boyut();
      if (azHareket.matches) baslat();
    });
    yenidenBoyut.observe(root);
    azHareket.addEventListener("change", baslat);
    baslat();

    return () => {
      cancelAnimationFrame(raf);
      yenidenBoyut.disconnect();
      azHareket.removeEventListener("change", baslat);
      window.removeEventListener("pointermove", hareket);
      document.removeEventListener("pointerleave", cik);
      ciz.current = null;
    };
  }, []);

  return (
    <div ref={kok} aria-hidden="true" className="absolute inset-0">
      <canvas data-gl className="absolute inset-0 block size-full" />
      <canvas
        data-gx
        className="pointer-events-none absolute inset-0 block size-full"
      />
    </div>
  );
}
