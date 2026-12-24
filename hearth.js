// The hearth, its floor, the wall behind and a wood burner for scale, in metres.
window.Hearth = window.Trace && ((cv, state) => {
  const FIREBOX = `const vec3 FH=vec3(.178,.150,.30);`;
  const scene = `#define STEP .94
#define NE .0009
#define FIRE
uniform float th,cor,zc,tn,kind,lip,wood,toff;uniform vec3 E[6],ca,cb,ea,GE;
// the window: in the left wall, or further round to the left when the hearth sits in a corner
#define W0 (cor>.5?vec3(-2.7,.75,2.95):vec3(-2.5,.75,.75))
#define WU (cor>.5?vec3(.55,0.,1.6):vec3(0.,0.,1.7))
#define WN (cor>.5?vec3(.9457,0.,-.3251):vec3(1.,0.,0.))
#define WE (vec3(8.6,9.0,9.5)*(cor>.5?1.75:1.))
const vec3 WV=vec3(0.,1.55,0.);
#define G0 vec3(-.178,th+.315,zc+.204)
const vec3 GU=vec3(.356,0.,0.),GV=vec3(0.,.30,0.),GN=vec3(0.,0.,1.);
float poly(vec2 q){float d=-9.;for(int i=0;i<6;i++)d=max(d,dot(E[i].xy,q)-E[i].z);return d;}
float slab(vec3 p){vec2 w=vec2(poly(p.xz),p.y-th)+.0022;return min(max(w.x,w.y),0.)+length(max(w,0.))-.0022;}
float cyl(vec3 q,float r,float a,float b){vec2 w=vec2(length(q.xz)-r,max(a-q.y,q.y-b));return min(max(w.x,w.y),0.)+length(max(w,0.));}
float stove(vec3 p){vec3 q=p-vec3(0.,th,zc);
 float a=rbox(q-vec3(0.,.445,0.),vec3(.27,.285,.20),.010);
 a=min(a,rbox(q-vec3(0.,.746,.004),vec3(.290,.010,.222),.004));a=min(a,rbox(q-vec3(0.,.085,-.01),vec3(.215,.085,.150),.005));a=min(a,rbox(q-vec3(0.,.158,.012),vec3(.262,.008,.214),.003));
 float d=rbox(q-vec3(0.,.465,.206),vec3(.234,.212,.013),.007);d=max(d,-rbox(q-vec3(0.,.465,.222),vec3(.178,.150,.030),.014));a=min(a,d);
 a=min(a,cap(q,vec3(.207,.395,.252),vec3(.207,.535,.252),.0085));a=min(a,cap(q,vec3(.207,.415,.21),vec3(.207,.415,.252),.005));a=min(a,cap(q,vec3(.207,.515,.21),vec3(.207,.515,.252),.005));
 a=min(a,cap(q,vec3(-.035,.207,.21),vec3(-.035,.207,.236),.0075));
 vec3 f=q-vec3(0.,0.,-.055);a=min(a,cyl(f,.0765,.75,3.));a=min(a,cyl(f,.091,.75,.785)-.002);a=min(a,cyl(f,.0795,1.235,1.262)-.001);return a;}
float map(vec3 p){return min(slab(p),stove(p));}
float march(vec3 ro,vec3 rd,float tm);vec3 nor(vec3 p);
vec3 env(vec3 d){return mix(vec3(.50,.51,.53),vec3(.80,.81,.83),smoothstep(-.2,.9,d.y))*(.62+.22*d.z)*.62;}
float wall(vec3 p){return cor>.5?(p.z-abs(p.x))*.70711:p.z;}
bool hit(vec3 ro,vec3 rd,out S s){
 s.em=0.;s.me=0.;s.f0=.04;s.ro=.6;s.al=vec3(.5);
 float t=1e5;int m=0;vec3 n=vec3(0.);
 if(rd.y<0.){t=-ro.y/rd.y;m=1;n=vec3(0.,1.,0.);}
 if(cor>.5){float a=(ro.x+ro.z)/-(rd.x+rd.z),b=(ro.z-ro.x)/-(rd.z-rd.x);if(a>0.&&a<t){t=a;m=2;n=vec3(.70711,0.,.70711);}if(b>0.&&b<t){t=b;m=2;n=vec3(-.70711,0.,.70711);}}
 else if(rd.z<0.){float u=-ro.z/rd.z;if(u>0.&&u<t){t=u;m=2;n=vec3(0.,0.,1.);}}
 float o=march(ro,rd,min(t,7.));if(o>0.){t=o;m=3;}
 if(m==0)return false;vec3 p=ro+rd*t;s.p=p;s.n=n;if(t>9.)return false;
 if(m==1){ // boards, oiled a while ago
  float b=.118,id=floor(p.x/b),x=fract(p.x/b)*b,L=1.9,z=p.z+h1(vec2(id,3.))*L,iz=floor(z/L),e=fract(z/L)*L,h=h1(vec2(id*1.7,iz+5.));
  vec2 g=vec2(p.x*1.35+h*7.,p.z*.085+h*3.);g.x+=(nt(vec2(p.x*.35+h,p.z*.12)).r-.5)*.16;float r=nt(g).r,f=nt(vec2(p.x*2.6+h,p.z*.10)).g;
  s.al=mix(vec3(.47,.345,.235),vec3(.300,.200,.128),smoothstep(.34,.68,r)*.70+f*.22)*(.88+.22*h);float sm=min(x,b-x);s.al*=1.-.78*smoothstep(.0021,.0008,sm);sm=min(e,L-e);s.al*=1.-.65*smoothstep(.0018,.0007,sm);
  s.al*=.90+.20*nt(p.xz*.21).r;s.ro=.40+.22*nt(p.xz*.5+.2).r;s.n=normalize(vec3((x/b-.5)*.012+(f-.5)*.03,1.,(r-.5)*.02));
 }else if(m==2){ // trowelled plaster over a painted skirting
  vec2 q=vec2(cor>.5?length(p.xz)*sign(p.x):p.x,p.y);vec4 a=nt(q*vec2(.21,.27)),bx=nt(q*vec2(.21,.27)+vec2(.003,0.)),by=nt(q*vec2(.21,.27)+vec2(0.,.003));vec3 tg=cor>.5?normalize(vec3(-n.z,0.,n.x))*-1.:vec3(1.,0.,0.);
  s.al=vec3(.735,.745,.735)*(.96+.07*a.r);s.n=normalize(n-tg*(bx.b-a.b)*2.2-vec3(0.,1.,0.)*(by.b-a.b)*2.2);s.ro=.9;s.f0=.02;
  if(p.y<.135){s.al=vec3(.80,.81,.80)*(.97+.05*nt(q*vec2(.05,1.7)).r);s.ro=.5;s.f0=.04;float y=p.y;float k=smoothstep(.135,.128,y);s.n=normalize(n+vec3(0.,1.,0.)*(1.2*(1.-k)+.9*smoothstep(.112,.104,y)*smoothstep(.092,.100,y)));s.al*=1.-.35*smoothstep(.004,.0,abs(y-.0985));s.al*=1.-.6*smoothstep(.006,.001,y);}
  else s.al*=1.-.30*smoothstep(.142,.135,p.y);
 }else{
  s.n=nor(p);float a=slab(p),b=stove(p);
  if(b<a){vec3 q=p-vec3(0.,th,zc);
   if(abs(q.x)<.166&&abs(q.y-.465)<.138&&q.z>.196&&q.z<.206&&s.n.z>.9){s.em=1.;return true;}
   float u=nt(q.xy*.9+q.z).r;s.al=vec3(.036,.036,.037)*(.8+.5*u);s.ro=.60+.12*u;s.f0=.035;
   s.al=mix(s.al,vec3(.20,.19,.18),smoothstep(.55,.9,nt(q.xz*1.1).g*nt(q.xz*.4+.3).r*1.9)*.35*step(.75,q.y)*step(.9,s.n.y)); // dust on the top plate
   if(q.z>.232){s.me=1.;s.al=vec3(.46,.45,.43);s.ro=.42;}
  }else{
   float e=poly(p.xz);bool top=s.n.y>.6;
   if(e>-lip||!top){
    if(wood>.5){vec2 g=abs(s.n.y)>.6?p.xz:vec2(p.x+p.z,p.y*3.);float r=nt(vec2(g.x*.12+g.y*2.4,g.y*.12+g.x*.05)).r,f=nt(g*vec2(.3,3.)).g;s.al=ea*(.62+.62*r)*(.86+.28*f);s.ro=.36;}
    else{s.me=1.;s.al=ea;s.ro=wood<-.5?.55:.33;if(wood<-.5){s.me=0.;}s.n=normalize(s.n+vec3(0.,(nt(vec2((p.x+p.z)*.02,p.y*9.)).g-.5)*.10,0.));}
    if(top)s.al*=1.-.55*smoothstep(-lip+.0012,-lip,e);
   }else{
    vec2 q=p.xz;if(cor>.5)q=vec2(q.x+q.y,q.y-q.x)*.70711;q.x-=toff;vec2 c=q/tn,id=floor(c),fr=(fract(c)-.5)*tn;vec2 ed=tn*.5-abs(fr);float d=min(ed.x,ed.y);float r1=h1(id+.5),r2=h1(id+7.5);
    vec2 v=q+vec2(r1,r2)*3.;vec3 al;float ro=.5;vec2 bump=vec2(0.);
    if(kind<.5){al=ca*(.90+.2*nt(v*.4).r);ro=.62;bump=(nt(v*1.1).rg-.5)*.03;}
    else if(kind<1.5){float s1=nt(v*1.7).a,s2=nt(v*2.3+.4).a,s3=nt(v*1.2+.2).g;al=ca*(.90+.2*nt(v*.3).r);al=mix(al,cb*.55,smoothstep(.2,.6,s1)*.8);al=mix(al,vec3(.72,.66,.56),smoothstep(.2,.6,s2)*.6);al*=.90+.2*s3;ro=.42;}
    else if(kind<2.5){vec2 w=v*vec2(.8,.5)*(r1>.5?1.:-1.);vec4 z=nt(w);float k=smoothstep(.42,.60,z.r);al=mix(ca,cb,k*.45+.25*z.b)*(.72+.5*nt(v*1.9).g)*(.85+.3*r2);al=mix(al,vec3(.115,.10,.085),smoothstep(.60,.72,nt(w*1.7+.3).r)*.35);vec4 zx=nt(w+vec2(.004,0.)),zy=nt(w+vec2(0.,.004));bump=vec2(zx.b-z.b,zy.b-z.b)*3.2+vec2(zx.r-z.r,zy.r-z.r)*3.0+(nt(v*1.3).rg-.5)*.05;ro=.40;}
    else if(kind<3.5){vec2 w=v*.32;w+=(vec2(nt(v*.22).r,nt(v*.22+.5).r)-.5)*.30;float a1=abs(nt(w).r-.5),a2=abs(nt(w*2.1+.3).r-.5);al=ca*(.95+.06*nt(v*.2).r);al=mix(al,cb*.62,smoothstep(.030,.0,a1)*.75);al=mix(al,cb*.8,smoothstep(.016,.0,a2)*.45);al=mix(al,cb,smoothstep(.10,.0,a1)*.22);ro=.16;}
    else{vec2 w=v*.16;float a=nt(w+.2).r*.62+nt(w*2.3+.6).r*.28+nt(w*6.+.1).g*.10;al=mix(ca,cb,smoothstep(.34,.66,a))*(.94+.10*nt(v*1.4).g);ro=.45;}
    vec3 nn=vec3(-bump.x,1.,-bump.y);if(cor>.5)nn.xz=vec2(nn.x-nn.z,nn.x+nn.z)*.70711;nn.xz+=(vec2(r1,r2)-.5)*.012;
    vec2 bv_=smoothstep(.0055,.0018,ed)*sign(fr)*.55;if(cor>.5)bv_=vec2(bv_.x-bv_.y,bv_.x+bv_.y)*.70711;nn.xz+=bv_;s.n=normalize(nn);
    float g=smoothstep(.0021,.0015,d+(nt(v*2.).g-.5)*.0008);float lu=dot(ca,vec3(.3,.5,.2));vec3 gc=lu>.35?vec3(.50,.49,.47):vec3(.165,.165,.165);al=mix(al,gc*(.8+.4*nt(v*3.).g),g);if(g>.5){ro=.95;s.n=vec3(0.,1.,0.);}
    // a little ash in front of the door
    float dz=p.z-(zc+.24);float ash=smoothstep(.22,.0,abs(p.x-.03))*smoothstep(.26,.03,dz)*step(0.,dz);al=mix(al,vec3(.42,.41,.40),ash*(.16*nt(v*.6).r+.75*smoothstep(.62,.74,nt(v*2.6).g)*.8));
    s.al=al;s.ro=ro;s.f0=.045;
   }
  }
 }
 s.al=pow(s.al,vec3(1.06));return true;}`;
  const live = FIREBOX + `uniform vec2 ctr;uniform float foc,tm,th,zc;uniform vec3 eye,bu,bv,bw,GE;
vec4 nt(vec2 p){return textureLod(NT,p,0.);}
float cp(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.))-r;}
float logs(vec3 p,out float id){float a=cp(p,vec3(-.140,-.112,-.215),vec3(.115,-.098,-.150),.034),b=cp(p,vec3(-.105,-.110,-.105),vec3(.140,-.118,-.225),.031),c=cp(p,vec3(-.085,-.062,-.205),vec3(.108,-.030,-.135),.027);float d=min(a,min(b,c));id=d==a?1.:d==b?2.:3.;return d-(nt(vec2(p.x*1.3+id,p.y*2.+p.z*2.)).r-.5)*.022;}
vec3 inside(vec2 q,vec3 d,float fl){
 vec3 p=vec3(q,0.);d=normalize(d);vec3 t3=vec3((sign(d.x)*FH.x-p.x)/(abs(d.x)<1e-4?1e-4:d.x),(sign(d.y)*FH.y-p.y)/(abs(d.y)<1e-4?1e-4:d.y),-FH.z/d.z);float te=min(t3.x,min(t3.y,t3.z));
 float t=.0,id=0.;bool lg=false;for(int i=0;i<26;i++){float h=logs(p+d*t,id);if(h<.0012){lg=true;break;}t+=h*.85;if(t>te)break;}
 vec3 c;vec3 fc=vec3(.0,-.05,-.16);if(!lg)t=te;vec3 x=p+d*t;float near=1./(1.+dot(x-fc,x-fc)*55.);
 if(lg){vec2 e=vec2(.004,0.);float u;vec3 n=normalize(vec3(logs(x+e.xyy,u)-logs(x-e.xyy,u),logs(x+e.yxy,u)-logs(x-e.yxy,u),logs(x+e.yyx,u)-logs(x-e.yyx,u)));vec2 v=vec2(x.x*.55+id*.3,x.y*1.8+x.z*1.6);float k=nt(v).r,g=nt(v*2.7).g;c=vec3(.050,.038,.032)*(.5+g)*(.35+fl*1.8*max(n.z*.6+n.y*.7,.12));
  float cr=1.-smoothstep(.0,.10,abs(k-.52)*(1.4+g));float hot=smoothstep(.55,-.4,n.y)*.75+.25;float pu=.80+.35*sin(tm*1.3+k*22.);c+=vec3(1.5,.34,.05)*cr*hot*pu*1.15;c+=vec3(.30,.29,.28)*smoothstep(.35,.95,n.y)*smoothstep(.52,.66,g)*.42*fl;}
 else if(te==t3.y&&d.y<0.){float k=nt(x.xz*1.9).r,g=nt(x.xz*3.1+.4).g;c=vec3(.10,.085,.08)*fl*near+vec3(1.7,.42,.07)*smoothstep(.50,.68,k)*(.5+g)*(.75+.3*sin(tm*.9+k*30.))*smoothstep(.19,.06,length(x.xz-vec2(0.,-.16)));}
 else{vec2 b=te==t3.z?x.xy:te==t3.x?x.zy:x.xz;vec2 br=vec2(b.x/.115,b.y/.075);br.x+=.5*mod(floor(br.y),2.);vec2 f=abs(fract(br)-.5);float jo=smoothstep(.485,.465,max(f.x*1.,f.y));vec3 al=vec3(.42,.36,.28)*(.6+.5*nt(b*.9).r)*mix(.45,1.,jo);al*=mix(.25,1.,smoothstep(.35,.62,nt(b*.5+.6).r+.16-b.y*.55));c=al*vec3(1.5,.72,.26)*fl*near*1.05;}
 // flames, front to back
 float len=t,ds=len/16.;vec3 e=vec3(0.);float tr=1.;for(int i=0;i<16;i++){vec3 y=p+d*(float(i)+.5)*ds;float v=(y.y+.115)/.25;if(v<0.)continue;float n1=nt(vec2(y.x*.62+y.z*.9,y.y*.42-tm*.16)).r-.5,n2=nt(vec2(y.x*1.9-y.z*1.4+.3,y.y*.95-tm*.42)).r-.5;float xx=y.x+n1*.26*v+.012*sin(tm*2.1+y.y*22.);
  float w=1.-pow(abs(xx+.008)/.150,2.)-pow((y.z+.165)/.095,2.);float to=.5+.5*cos(xx*46.+n2*3.5+1.2*sin(tm*.7));float D=clamp(w*.95+n2*2.7+to*.55-v*1.42-.10,0.,1.)*smoothstep(0.,.10,v);vec3 cl=mix(vec3(1.25,.27,.035),vec3(1.55,.92,.38),smoothstep(.12,.75,D));e+=cl*D*D*(3.-2.*D)*ds*19.*tr;tr*=1.-min(.6,D*ds*9.);}
 return c*tr+e*fl;}
vec3 live(vec3 a,vec3 f,float m){float fl=1.+.085*sin(tm*6.1)+.060*sin(tm*10.7+1.3)+.045*sin(tm*17.9+.4);vec3 c=a+f*fl;
 if(m>.001){vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec3 rd=bu*(px.x-ctr.x)/foc-bv*(px.y-ctr.y)/foc+bw;vec3 g=vec3(0.,th+.465,zc+.200);float t=(g.z-eye.z)/rd.z;vec2 q=clamp((eye+rd*t-g).xy,-FH.xy*.985,FH.xy*.985);vec3 i=inside(q,rd,fl);
  vec2 ed=(FH.xy-abs(q))/FH.xy;float so=smoothstep(.0,.42,min(ed.x,ed.y)+(nt(q*1.4).r-.5)*.36);i*=mix(vec3(.26,.20,.15),vec3(.97,.95,.92),so);c=mix(c,a+i,m);}
 return c;}`;
  // where the eye stands. the same numbers draw the size lines
  const view = (w, h) => {
    const s = state(), small = cv.clientWidth < 600, yaw = s.corner ? -.16 : -.36, dist = small ? 3.55 : 3.7, foc = (small ? Math.min(w * 1.5, h * 1.6) : Math.min(w * 1.56, h * 1.78)), tgt = [0, 0, s.zc], cy = Math.cos(yaw), sy = Math.sin(yaw);
    const bw = [sy, 0, -cy], bu = [cy, 0, sy], eye = [tgt[0] - bw[0] * dist, 1.52, tgt[2] - bw[2] * dist];
    return s.view ? { ...s.u, GE: [15, 5.6, 1.7], ...s.view(w, h) } : { ...s.u, eye, bu, bv: [0, 1, 0], bw, foc, ctr: [w * (small ? .49 : .47), h * (small ? .03 : .015)], GE: [15, 5.6, 1.7] };
  };
  // room point in millimetres to a pixel, for the overlay
  const at = (u, k) => (x, y, z) => { const d = [x / 1000 - u.eye[0], y / 1000 - u.eye[1], z / 1000 - u.eye[2]], q = d[0] * u.bw[0] + d[1] * u.bw[1] + d[2] * u.bw[2], X = d[0] * u.bu[0] + d[2] * u.bu[2]; return [(u.ctr[0] + u.foc * X / q) * k, (u.ctr[1] - u.foc * d[1] / q) * k]; };
  return Trace(cv, { scene, live, view, fire: true, after: (g, u, k) => state().marks(g, at(u, k)) });
});
