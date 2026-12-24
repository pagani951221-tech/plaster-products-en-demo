// A small progressive path tracer for the hearth and the workshop bench. One sample per frame, blended together until the grain is gone, then it stops.
window.Trace = (() => {
  if (!window.Plaster) return null; const { gl, prog, draw, NT, big } = Plaster;
  const TOP = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
out vec4 A;uniform float part;
uniform vec2 res,ctr;uniform float foc,seed,ap,fd;uniform vec3 eye,bu,bv,bw;uniform sampler2D NT;
const float PI=3.14159265;uint st;float R(){st=st*747796405u+2891336453u;uint w=((st>>((st>>28u)+4u))^st)*277803737u;w=(w>>22u)^w;return float(w)*2.3283064e-10;}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 nt(vec2 p){return textureLod(NT,p,0.);}
vec3 sph(){float a=R()*2.*PI,z=R()*2.-1.;return vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);}
float rbox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.))-r;}
// what a ray lands on
struct S{vec3 p,n,al;float ro,f0,me,em;};
`;
  // the scene supplies: float map(vec3), bool hit(ro,rd,out S), vec3 env(rd), the window W0 WU WV WN WE, and the fire G0 GU GV GN GE
  const END = `
float march(vec3 ro,vec3 rd,float tm){float t=.002;for(int i=0;i<84;i++){float d=map(ro+rd*t);if(d<.00035+t*.00012)return t;t+=d*STEP;if(t>tm)break;}return -1.;}
bool clear_(vec3 p,vec3 l,float d){float t=.004;for(int i=0;i<44;i++){float h=map(p+l*t);if(h<.0007)return false;t+=h*STEP+.0004;if(t>d)return true;}return true;}
vec3 nor(vec3 p){vec2 e=vec2(1,-1)*NE;return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
// sheen of a surface too rough to mirror anything, from one point on a light
float gx(vec3 n,vec3 v,vec3 l,float ro){vec3 h=normalize(l+v);float a=ro*ro,k=a*a,c=max(dot(n,h),0.),e=c*c*(k-1.)+1.;return k/(PI*e*e)*.25/max(dot(l,h)*dot(l,h),.12);}
// spreads the samples evenly from one frame to the next, so the grain clears sooner
vec2 ld(float k){return fract(vec2(h1(gl_FragCoord.xy*.37+k),h1(gl_FragCoord.yx*.41+k+3.))+seed*vec2(.7548777,.5698403));}
void main(){
 st=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(seed*7.+3.)*26699u;R();R();
 vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)+(ld(1.)-.5)*1.5;
 vec3 rd=bu*(px.x-ctr.x)/foc-bv*(px.y-ctr.y)/foc+bw,ro=eye;
 if(ap>0.){float a=R()*2.*PI,r=sqrt(R())*ap;vec3 o=(bu*cos(a)+bv*sin(a))*r;rd=normalize(rd*fd-o);ro+=o;}else rd=normalize(rd);
 vec3 a=vec3(0.),f=vec3(0.),T=vec3(1.);float mask=0.;bool sp=true;
 for(int b=0;b<4;b++){
  S s;bool ok=hit(ro,rd,s);
  if(sp&&b>0){float c=dot(rd,WN);if(c<0.){float t=dot(W0-ro,WN)/c;vec3 q=ro+rd*t-W0;float u=dot(q,WU)/dot(WU,WU),v=dot(q,WV)/dot(WV,WV);if(t>0.&&u>0.&&u<1.&&v>0.&&v<1.&&(!ok||t<length(s.p-ro))){a+=min(T*WE,vec3(6.));break;}}}
  if(!ok){a+=T*env(rd);break;}
#ifdef FIRE
  if(s.em>0.){if(b==0){mask=1.;a+=T*.045*env(reflect(rd,s.n));}else if(sp)f+=T*GE;break;}
#endif
  float c=max(dot(s.n,-rd),0.);float fr=s.f0+(1.-s.f0)*pow(1.-c,5.)*(1.-s.ro*.75);
  bool dull=s.ro>.28;vec3 v=-rd,Fc=s.me>.5?s.al:vec3(s.f0+(1.-s.f0)*pow(1.-c,5.)*.6);vec3 al=s.me>.5?vec3(0.):s.al;
  if(!dull&&(s.me>.5||R()<fr)){sp=true;if(s.me>.5)T*=s.al;ro=s.p+s.n*.0015;vec3 r=reflect(rd,s.n);rd=normalize(r+sph()*s.ro*s.ro);if(dot(rd,s.n)<0.)rd=r;continue;}
  sp=false;ro=s.p+s.n*.002;
  if(part<.5){vec2 u=b==0?ld(5.):vec2(R(),R());vec3 q=W0+WU*u.x+WV*u.y-ro;float d=length(q);q/=d;float cs=dot(q,s.n),cl=-dot(q,WN);if(cs>0.&&cl>0.){float w=cs*cl*length(WU)*length(WV)/(d*d);if(clear_(ro,q,d)){vec3 e=T*WE*w*(al/PI+(dull?Fc*gx(s.n,v,q,s.ro):vec3(0.)));a+=min(e,vec3(5.));}}}
#ifdef FIRE
  if(part>.5){vec2 u=b==0?ld(9.):vec2(R(),R());vec3 q=G0+GU*u.x+GV*u.y-ro;float d=length(q);q/=d;float cs=dot(q,s.n),cl=-dot(q,GN);if(cs>0.&&cl>0.){float w=min(cs*cl*length(GU)*length(GV)/(d*d),2.);if(clear_(ro,q,d-.012)){vec3 e=T*GE*w*(al/PI+(dull?Fc*gx(s.n,v,q,s.ro):vec3(0.)));f+=min(e,vec3(4.));}}}
#endif
  if(s.me>.5||(dull&&R()<fr*.6)){if(s.me>.5)T*=s.al;vec3 r=reflect(rd,s.n);rd=normalize(r+sph()*s.ro*s.ro*1.2);if(dot(rd,s.n)<0.)rd=r;continue;}
  T*=s.al;if(b==2){a+=T*env(s.n)*.5;break;}
  rd=normalize(s.n+sph()*.999);
 }
 A=part>.5?vec4(min(f,vec3(8.)),1.):vec4(min(a,vec3(8.)),mask);}`;
  const FIN = `#version 300 es
precision highp float;precision highp sampler2D;uniform vec2 res;uniform sampler2D TA,TF,NT;out vec4 o;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
//LIVE
vec3 tone(vec3 c){c*=1.5;c=(c*(2.51*c*.62+.03))/(c*(2.43*c*.62+.59)+.14)*1.02;return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){vec2 u=gl_FragCoord.xy/res;vec4 a=texture(TA,u);vec3 c=a.rgb;c=live(c,texture(TF,u).rgb,a.a);vec2 v=(u-.5)*vec2(res.x/res.y,1.);c*=1.-.10*dot(v,v);c=tone(c);c+=(h1(gl_FragCoord.xy*.7)-.5)*.018;o=vec4(c,1.);}`;
  let scrolled = 0; addEventListener('scroll', () => scrolled = performance.now(), { passive: true });
  const tex = (w, h) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)); return t; };
  // view(): camera and scene uniforms for the current size. after(ctx): anything drawn on top. fire: keeps running while it is on screen
  return (cv, { scene, live = 'vec3 live(vec3 a,vec3 f,float m){return a;}', view, after, fire, want = big ? 220 : 90 }) => {
    let P, Q, w = 0, h = 0, ta, tf, fa, ff, n = 0, shown = 0, on = false, raf = 0, q = 1, last = 0, slow = 0, vu = null, t0 = performance.now(), failed = false, per = 1;
    const size = () => { const d = Math.min(devicePixelRatio || 1, big ? 1.6 : 1.7), cw = Math.round(cv.clientWidth * d), ch = Math.round(cv.clientHeight * d); if (!cw) return false; if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; shown = shown ? -1 : 0; } const nw = Math.round(cw * q), nh = Math.round(ch * q);
      if (nw !== w || nh !== h) { if (ta) { gl.deleteTexture(ta); if (tf !== ta) gl.deleteTexture(tf); } w = nw; h = nh; fa ||= gl.createFramebuffer(); ff ||= gl.createFramebuffer(); ta = tex(w, h); tf = fire ? tex(w, h) : ta; [[fa, ta], [ff, tf]].forEach(([b, t]) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); n = 0; } return true; };
    const pass = (b, part, k) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b); P.set({ part, seed: k }); if (k) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (k + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); };
    // on a phone the firelight takes every second turn, it is soft and settles sooner
    const sample = () => { if (!n || !vu) vu = view(w, h); gl.useProgram(P.p); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, w, h); P.set({ res: [w, h], ap: 0, fd: 1, NT, ...vu }); pass(fa, 0, n); if (fire && (big || n % 2 === 0)) pass(ff, 1, big ? n : n / 2); gl.bindFramebuffer(gl.FRAMEBUFFER, null); n++; };
    const show = now => { draw(cv, Q, 1, { TA: { tex: ta, unit: 3 }, TF: { tex: tf, unit: 4 }, ...vu, tm: (now - t0) / 1000 % 600, ...(() => { const k = cv.width / w; return { foc: vu.foc * k, ctr: [vu.ctr[0] * k, vu.ctr[1] * k] }; })() }); after && after(cv.c2, vu, cv.width / w); cv.classList.add('live'); shown = n; };
    const step = now => {
      raf = 0; if (!on || document.hidden || failed) return; if (!P) { if (!Plaster.lit) { setTimeout(ask, 120); return; } warm(); }
      try { if (!P.ready() || !Q.ready()) { setTimeout(ask, 90); return; } } catch (e) { failed = true; console.warn(e); return; }
      if (!size()) return; const dt = now - last; last = now;
      const busy = performance.now() - scrolled < 130;
      if (n < want && !(busy && n > 1)) {
        // an ordinary phone gets a smaller picture sooner
        if (n > 2 && dt < 900) { slow = dt > 55 ? slow + 1 : 0; if (slow > 3 && q > .45) { q *= .75; slow = 0; ask(); return; } }
        if (n > 5) per = dt < 19 ? Math.min(4, per + .2) : dt > 24 ? Math.max(1, per - 1) : per; for (let i = n < 3 && dt < 40 ? 2 : Math.floor(per); i-- > 0;) sample();
      }
      // until the grain settles the last picture, or the still, stays up
      if (n >= 16 || shown < 0) show(now); if (n < want || (fire && !Core.RM)) ask();
    };
    const warm = () => { if (P) return; P = prog(TOP + scene + END); Q = prog(FIN.replace('//LIVE', live)); };
    const ask = () => { if (!raf) raf = requestAnimationFrame(step); };
    new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) ask(); }, { rootMargin: '25% 0px' }).observe(cv);
    document.addEventListener('visibilitychange', ask); addEventListener('resize', () => { n = 0; ask(); });
    return { warm, redo() { n = 0; ask(); }, get n() { return n; } };
  };
})();
