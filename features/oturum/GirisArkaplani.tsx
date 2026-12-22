"use client";

import { useEffect, useRef } from "react";

import { useTema } from "@/components/useTema";
import { temaModu } from "@/lib/tema";

// Giriş arka planı (tuval "Giriş · Damla"): WebGL ile dönen ışıltılı damla.
// Form açılıp kapanınca sahne değişmez. Gece modunda koyu zemin (tasarım),
// Gündüz modunda açık zemin ve moda göre karışım. WebGL açılmazsa çizim yok,
// sayfanın moda uygun düz zemini kalır. prefers-reduced-motion'da sürekli
// çizim yok: tek kare (mod ya da boyut değişince yeniden).

const VS = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;
uniform vec2 R;uniform float T,K,S,OY,CS,D;uniform vec2 M;uniform vec3 BG;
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
  vec2 f=fract(fc/CS)-.5;float dm=smoothstep(.44,.2,length(f));
  if(D>.5){
    // Gündüz: açık zeminde parlama yerine doygun, koyulaştırılmış kabuk;
    // noktalar arası zemin rengi (aydınlık zeminde kirli görünmesin).
    float e=clamp(dot(col,vec3(.299,.587,.114))*1.5,0.,1.);
    vec3 s=pow(clamp(col,0.,1.),vec3(1.7))*1.08;
    vec3 c=mix(BG,s,e*e);
    c=mix(BG,c,mix(.45,1.,dm));
    gl_FragColor=vec4(c,1.);
    return;
  }
  vec3 bg=vec3(.024,.02,.026)+A*.018*vg;
  col+=bg;
  col*=mix(.28,1.18,dm);
  col+=A*.03*dm*vg;
  gl_FragColor=vec4(col,1.);
}`;

const yumusat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

/** "#rrggbb" → 0..1 RGB; çözülemezse null. */
export function hexRgb(renk: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(renk.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function GirisArkaplani() {
  const kok = useRef<HTMLDivElement>(null);
  const tema = useTema();
  const gunduz = temaModu(tema) === "gunduz";
  const gunduzRef = useRef(gunduz);
  const ciz = useRef<(() => void) | null>(null);

  useEffect(() => {
    gunduzRef.current = gunduz;
    ciz.current?.();
  }, [gunduz, tema]);

  useEffect(() => {
    const root = kok.current!;
    const cv = root.querySelector("canvas")!;
    const gl = cv.getContext("webgl", {
      antialias: false,
      premultipliedAlpha: false,
    });
    if (!gl) return;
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
      ["R", "T", "K", "S", "OY", "CS", "M", "D", "BG"].map((n) => [
        n,
        gl.getUniformLocation(pr, n),
      ]),
    );
    cv.dataset.hazir = "";

    let dpr = 1;
    const boyut = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      cv.width = root.clientWidth * dpr;
      cv.height = root.clientHeight * dpr;
      gl.viewport(0, 0, cv.width, cv.height);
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

    const kare = (t: number) => {
      // Damla baştan son yerinde (yazının üstünde) büyür; tasarımdaki
      // ortadan yukarı kayma açılışta başlığın üstüne biniyordu.
      // Boyut ekran yüksekliğine göre; dar ekranda (mobil) genişliğe de
      // sığsın, form başlığıyla arada net boşluk kalsın (QA #313).
      const sigdir = Math.min(1, cv.width / cv.height / 0.85);
      const S = (0.25 + 0.75 * yumusat(t / 1.4)) * 0.62 * sigdir;
      // Gündüz zemini sayfa token'ından (--color-page); okunamazsa krem.
      const bg = hexRgb(
        getComputedStyle(root).getPropertyValue("--color-page"),
      ) ?? [1, 0.988, 0.973];
      gl.uniform2f(U.R, cv.width, cv.height);
      gl.uniform1f(U.T, t);
      gl.uniform1f(U.K, 0);
      gl.uniform1f(U.S, S);
      gl.uniform1f(U.OY, 0.55);
      gl.uniform1f(U.CS, 4 * dpr);
      gl.uniform2f(U.M, sx, sy);
      gl.uniform1f(U.D, gunduzRef.current ? 1 : 0);
      gl.uniform3f(U.BG, bg[0], bg[1], bg[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    const t0 = performance.now();
    let once = t0;
    const dongu = (simdi: number) => {
      const dt = Math.min(0.05, (simdi - once) / 1000);
      once = simdi;
      sx += (mx - sx) * Math.min(1, dt * 2.5);
      sy += (my - sy) * Math.min(1, dt * 2.5);
      kare((simdi - t0) / 1000);
      raf = requestAnimationFrame(dongu);
    };
    const baslat = () => {
      cancelAnimationFrame(raf);
      if (azHareket.matches) kare(3.2);
      else raf = requestAnimationFrame(dongu);
    };
    ciz.current = () => {
      if (azHareket.matches) kare(3.2);
    };
    const yenidenBoyut = new ResizeObserver(() => {
      boyut();
      if (azHareket.matches) kare(3.2);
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
      <canvas className="absolute inset-0 block size-full" />
    </div>
  );
}
