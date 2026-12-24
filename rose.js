// Plaster drawn as real relief on one shared, hidden WebGL2 canvas: height maps first, then one lamp with ray-marched shadows. Views are copied to ordinary 2D canvases.
window.Plaster = (() => {
  const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;const float PI=3.14159265;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
  // tiling noise, baked once: r soft clouds, g fine grain, b trowel strokes, a small air holes
  const NS = HEAD + `out vec4 o;
float hp(vec2 i,vec2 P){return h1(mod(i,P)*.0731+.37);}
float n(vec2 p,vec2 P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hp(i,P),hp(i+vec2(1,0),P),f.x),mix(hp(i+vec2(0,1),P),hp(i+1.,P),f.x),f.y);}
float fb(vec2 u,vec2 P,int k){float a=.5,s=0.,t=0.;for(int i=0;i<6;i++){if(i>=k)break;s+=a*n(u*P,P);t+=a;a*=.5;P*=2.;}return s/t;}
void main(){vec2 u=gl_FragCoord.xy/1024.;float w=fb(u,vec2(4.),4);vec2 c=u*40.,ci=floor(c);float d=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 q=ci+vec2(i,j);vec2 z=vec2(hp(q,vec2(40.)),hp(q+7.,vec2(40.)));float r=.05+.2*pow(hp(q+13.,vec2(40.)),7.);d=min(d,length(c-q-z)/r);}
o=vec4(fb(u,vec2(8.),6),fb(u+.31,vec2(64.),4),fb(u+vec2(w*.09,w*.05),vec2(5.,18.),5),1.-smoothstep(.6,1.,d));}`;
  const REL = `float tor(float r,float c,float w){float d=(r-c)/w;return w*sqrt(max(0.,1.-d*d));}
float cells(float a,float n){return (fract(a/(2.*PI)*n)-.5);}
float leaf(float a,float r,float r0,float r1,float n,float lob,float amp){
 float t=(r-r0)/(r1-r0);if(t<=0.||t>=1.)return 0.;
 float hw=PI/n*r;float pr=(.46+.78*sin(PI*pow(t,.95)))*sqrt(max(0.,1.-pow(t,5.)));
 float s=abs(a*r)/hw;float u=t*lob-s*.95;float f=.5+.5*cos(2.*PI*u);
 float edge=pr*(.80+.20*pow(f,.55));float k=s/max(edge,.001);float m=smoothstep(1.,.80,k);
 float body=(.50+.50*sqrt(max(0.,1.-k*k*.92)));float fold=mix(1.,.66+.34*pow(f,.7),smoothstep(.10,.42,s));
 float rib=.20*exp(-pow(s/.10,2.))*(1.-t*.8)-.26*exp(-pow((s-.21)/.085,2.))*(1.-t*.8);
 float curl=mix(.42,1.,smoothstep(.12,.80,t))*(1.-.70*smoothstep(.83,1.,t));return m*amp*(body*fold+rib)*curl;}
`;
  const HS = HEAD + REL + `uniform float N,R,S,T;uniform sampler2D NT;out vec4 o;
float H(vec2 p){
 p+=(textureLod(NT,p*.21+.3,1.).rg-.5)*.010;float r=length(p),a=atan(p.y,p.x);if(r>1.04)return 0.;float h=0.;
 h=max(h,.020*smoothstep(1.02,1.008,r));h=max(h,.020+tor(r,.965,.034)*1.05*step(r,1.));h=max(h,.026*smoothstep(.94,.93,r));
 float c=.905;
 for(int i=0;i<5;i++){ if(float(i)>=R)break;
  if(i==0||i==3){float q=floor(2.*PI*c/.062);float id=floor(a/(2.*PI)*q);float x=cells(a,q)*2.*PI*c/q;float d=length(vec2(x+(h1(vec2(id,3.))-.5)*.007,r-c+(h1(vec2(id,8.))-.5)*.004));h=max(h,.026+sqrt(max(0.,.027*.027-d*d))*(1.10+.28*h1(vec2(id,9.))));h=max(h,.026+tor(r,c-.040,.008));c-=.072;}
  else if(i==1){float q=floor(N*4.);float id=floor(a/(2.*PI)*q);float x=cells(a,q)+(h1(vec2(id,7.))-.5)*.05;float w=2.*PI*c/q;vec2 e=vec2(x*w/(w*.31),(r-c)/.050);float d=dot(e,e);h=max(h,.022+(.040+.011*h1(vec2(id,5.)))*sqrt(max(0.,1.-d)));float rg=abs(sqrt(d)-1.27);h=max(h,.022+.017*smoothstep(.20,.0,rg));h=max(h,.022+.020*smoothstep(.09,.0,abs(abs(x)-.5))*smoothstep(.045,.02,abs(r-c)));h=max(h,.026+tor(r,c-.068,.009)*1.1);c-=.106;}
  else if(i==2||i==4){float tw=.62+.38*abs(sin(a*floor(2.*PI*c/.085)*.5+(r-c)/.024*1.05));h=max(h,.024+tor(r,c,.026)*tw*1.25);c-=.060;}
 }
 float r1=c+.018,r0=.235;float dish=.018+.028*(1.-smoothstep(r0,r1,r));h=max(h,dish*step(r,c+.03));
 float st=2.*PI/N,i0=mod(floor((a+st*.5)/st),N),i1=mod(floor(a/st),N);
 float a0=mod(a+st*.5,st)-st*.5+(h1(vec2(i0,1.))-.5)*.10*st,a1=mod(a,st)-st*.5+(h1(vec2(i1,2.))-.5)*.10*st;float wd=min(1.,9./N)*.5+.5;
 float lob=clamp(floor((r1-r0)*10.5),3.,6.);
 h=max(h,dish*.6+leaf(a1,r,r0+.10,r1+.005-.02*h1(vec2(i1,12.)),N,lob,.060*wd*(.86+.26*h1(vec2(i1,4.)))));
 h=max(h,dish*.8+leaf(a0,r,r0-.015,r1-.045-.022*h1(vec2(i0,14.)),N*1.03,lob,.098*wd*(.88+.20*h1(vec2(i0,6.)))));
 if(abs(r-.236)<.02)h=max(h,.045+tor(r,.236,.020)*(.70+.30*abs(sin(a*N*1.5+(r-.236)*70.)))*1.2);
 if(r<.226){float n2=max(6.,floor(N*.5));float s2=2.*PI/n2;h=max(h,.040);
  float b0=mod(a+s2*.5,s2)-s2*.5,b1=mod(a,s2)-s2*.5;
  h=max(h,.040+leaf(b1,r,.03,.222,n2,1.,.055));h=max(h,.056+leaf(b0,r,.02,.185,n2*1.02,1.,.072));}
 if(r<.066)h=max(h,.10+sqrt(.066*.066-r*r)*.95);float bq=cells(a,14.)*2.*PI*.078/14.;float bd=.0165*.0165-bq*bq-(r-.078)*(r-.078);if(bd>0.)h=max(h,.092+1.15*sqrt(bd));
 return h;}
// a length of cornice for the edge of the ceiling. u: 0 at the ceiling, 1 at the wall; v runs along it and repeats
float strip(float u,float v){float h=.10*smoothstep(.0,.02,u);h=max(h,.10+tor(u,.09,.055)*2.);float t=clamp((u-.17)/.20,0.,1.);h=max(h,step(.17,u)*(.16+.26*(1.-sqrt(1.-t*t))));
 h=max(h,step(.40,u)*.46);float d=abs(fract(v*3.)-.5);h=max(h,(.46+.20*smoothstep(.34,.30,d))*smoothstep(.43,.445,u)*step(u,.60));h=max(h,step(.62,u)*.70);
 float e=(u-.75)/.11,x=(fract(v*2.)-.5)/.36;h=max(h,.70+.20*sqrt(max(0.,1.-e*e-x*x)));h=max(h,.70+.07*smoothstep(.16,.05,abs(sqrt(e*e+x*x)-1.22))*step(abs(e),1.2));h=max(h,step(.885,u)*.93+tor(u,.94,.05));return h;}
void main(){vec2 p=(gl_FragCoord.xy/S*2.-1.)*T;float e=T/S*.5;
 float h=(H(p+vec2(e,e))+H(p+vec2(-e,e))+H(p+vec2(e,-e))+H(p-vec2(e,e)))*.25,m=0.;
 // knocks: small breaks on the high edges, with a rough bottom
 vec4 K[6];K[0]=vec4(.955,2.62,.034,.026);K[1]=vec4(.985,-2.36,.026,.02);K[2]=vec4(.90,3.42,.024,.032);K[3]=vec4(.55,2.30,.019,.05);K[4]=vec4(.975,1.73,.022,.024);K[5]=vec4(.80,-2.75,.022,.034);
 float g1=textureLod(NT,p*2.7,0.).r-.5,g2=textureLod(NT,p*1.9,0.).g-.5;
 for(int i=0;i<6;i++){vec4 k=K[i];float d=length(p-k.x*vec2(cos(k.y),sin(k.y)))+g1*.05;float f=k.w+max(0.,d-k.z*.2)*.75+g2*.014;if(d<k.z&&h>f){m=smoothstep(k.z,k.z*.8,d);h=f;}}
 vec4 n=textureLod(NT,p*.9,0.);h+=((n.g-.5)*.0026+(textureLod(NT,p*.33,0.).r-.5)*.006)*step(length(p),1.02);
 h-=n.a*.0045*step(.03,h);vec2 u=gl_FragCoord.xy/S;o=vec4(h,strip(u.x,u.y),m,1.);}`;
  // eight samples on a wall. each lives in a square cell, q from -1 to 1
  const BS = HEAD + REL + `uniform vec2 S,grid;uniform sampler2D NT;out vec4 o;
float bx(vec2 q,vec2 b,float r){vec2 d=abs(q)-b;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float up(float d,float w){return smoothstep(w,-w,d);}
float cornice(vec2 q){if(abs(q.x)>.80||abs(q.y)>.66)return 0.;float y=q.y,h=.06;h=max(h,.06+tor(y,-.58,.06)*.9);float t=clamp((y+.50)/.26,0.,1.);h=max(h,step(-.50,y)*(.08+.10*(1.-sqrt(1.-t*t))));h=max(h,step(-.22,y)*.18);
 float d=abs(fract(q.x*5.)-.5);h=max(h,(.18+.11*up(d-.33,.03))*step(-.18,y)*step(y,.03));h=max(h,step(.04,y)*.30);float e=(y-.19)/.12,x=(fract(q.x*3.75+.5)-.5)/.37;h=max(h,step(.04,y)*(.30+.11*sqrt(max(0.,1.-e*e-x*x))+.035*smoothstep(.16,.05,abs(sqrt(e*e+x*x)-1.24))*step(abs(e),1.05)));
 t=clamp((y-.33)/.22,0.,1.);h=max(h,step(.33,y)*(.37+.12*t*t*(3.-2.*t)));return max(h,step(.56,y)*.53);}
float rose(vec2 q){float r=length(q)/.80,a=atan(q.y,q.x);if(r>1.)return 0.;float h=.05*smoothstep(1.,.985,r);h=max(h,.05+tor(r,.93,.055)*.9);float n=34.;float x=cells(a,n)*2.*PI*.815/n;h=max(h,.05+sqrt(max(0.,.055*.055-x*x-(r-.815)*(r-.815)))*1.1);h=max(h,.05+tor(r,.73,.022)*1.2);
 float st=2.*PI/8.;float a0=mod(a+st*.5,st)-st*.5,a1=mod(a,st)-st*.5;h=max(h,.05+leaf(a1,r,.26,.70,8.,3.,.12));h=max(h,.07+leaf(a0,r,.16,.64,8.,3.,.19));if(r<.17)h=max(h,.15+sqrt(.17*.17-r*r)*.8);return h;}
float arch(vec2 q){if(q.y<-.80)return 0.;float s=q.y>.02?length(q-vec2(0,.02)):abs(q.x);float h=0.;if(s<.76&&s>.44)h=.08;h=max(h,tor(s,.72,.045)*1.2+.08*step(s,.76)*step(.44,s));h=max(h,.08*step(.44,s)*step(s,.76)+tor(s,.60,.06)*1.3);h=max(h,(.08+tor(s,.485,.03)*1.3)*step(.44,s)*step(s,.76));
 float c=up(bx(vec2(abs(q.x)-.60,q.y-.02),vec2(.20,.05),.01),.006);h=max(h,c*.24);c=up(bx(vec2(abs(q.x)-.60,q.y+.045),vec2(.18,.02),.005),.006);h=max(h,c*.19);c=up(bx(vec2(abs(q.x)-.60,q.y+.70),vec2(.20,.09),.005),.006);h=max(h,c*.21);
 float w=.075+(q.y-.45)*.16;c=up(abs(q.x)-w,.008)*step(.45,q.y)*step(q.y,.84);h=max(h,c*(.25+.03*cos(q.x*40.)));return h;}
float corbel(vec2 q){float c=up(bx(q-vec2(0,.68),vec2(.52,.07),.01),.006);float h=c*.52;c=up(bx(q-vec2(0,.565),vec2(.46,.03),.01),.006);h=max(h,c*.46);if(q.y>.54||q.y<-.80)return h;
 float t=(q.y+.80)/1.34,w=.20+.20*smoothstep(0.,.95,t);float x=abs(q.x)/w;if(x<1.){float b=.07+.31*pow(t,1.35)+.05*sin(t*PI*2.);float f=.86+.14*cos(x*PI*3.);b*=mix(1.,f,smoothstep(.0,.2,t));b*=sqrt(1.-pow(x,8.)*.6);h=max(h,b);float l=leaf(atan(q.x,q.y+.86),length(q+vec2(0,.86)),.05,.95,8.,4.,.12);h=max(h,b*.92+l*.75*step(.001,l));}
 h=max(h,step(abs(q.x),w+.045)*(.26+tor(q.y,.40,.13)*1.5));h=max(h,step(abs(q.x),w*.9+.05)*(.03+tor(q.y,-.68,.09)*1.4));return h;}
float niche(vec2 q){float s=q.y>.12?length(q-vec2(0,.12)):abs(q.x);if(q.y<-.72)return up(bx(q-vec2(0,-.77),vec2(.64,.045),.01),.006)*.24;float h=s<.62?.10:0.;h=max(h,step(s,.62)*(.10+tor(s,.575,.04)*1.2));h=max(h,step(s,.62)*(.10+tor(s,.505,.022)*1.2));
 if(s<.47){float k=s/.47;h=.10-.34*sqrt(max(0.,1.-k*k));if(q.y>.12){float a=atan(q.y-.12,q.x);h+=.035*abs(sin(a*7.))*smoothstep(.05,.7,k);}else h+=.012*smoothstep(.03,.0,abs(q.y-.105));}return h;}
float cove(vec2 q){if(abs(q.x)>.80||abs(q.y)>.62)return 0.;float h=.05+tor(q.y,-.56,.05);float t=clamp((q.y+.48)/.90,0.,1.);h=max(h,step(-.50,q.y)*(.07+.42*(1.-sqrt(1.-t*t*.985))));h=max(h,step(.44,q.y)*.50);h=max(h,step(.52,q.y)*.55);return h;}
float dome(vec2 q){float r=length(q)/.82,a=atan(q.y,q.x);if(r>1.)return 0.;float h=.09*smoothstep(1.,.985,r);h=max(h,.09+tor(r,.945,.05)*1.1);h=max(h,.09+tor(r,.865,.022)*1.1);if(r<.84){float k=r/.84,z=sqrt(max(0.,1.-k*k));h=.09-.30*z;float u=acos(clamp(k,0.,1.))/(PI*.5)*4.2;vec2 c=vec2(cells(a,16.),fract(u)-.5);if(u<3.){float d=max(abs(c.x)/.36,abs(c.y)/.34);h-=.032*smoothstep(1.,.93,d)+.018*smoothstep(.66,.60,d);}if(k<.17)h=.02+tor(k,.14,.035)*1.4;if(k<.11)h=-.2;}return h;}
float shade(vec2 q){float h=0.;float y=q.y-.02,w=.70;float e=(q.x*q.x)/(w*w)+(y*y)/(.56*.56);if(y<0.&&e<1.){float z=sqrt(1.-e);float a=atan(q.x,-y+.18);h=.04+.44*pow(z,.8)*(.90+.10*abs(cos(a*9.)));}
 float g=.30+.24*sqrt(max(0.,1.-q.x*q.x/.6));h=max(h,up(bx(q-vec2(0,.05),vec2(.73,.045),.015),.008)*g);float x=(fract(q.x*11.)-.5)/11.;float d=.034*.034-x*x-(q.y-.05)*(q.y-.05);if(abs(q.x)<.71&&d>0.)h=max(h,g+sqrt(d)*1.2);
 float r=length(q-vec2(0,-.60));if(r<.085)h=max(h,.18+sqrt(.085*.085-r*r)*1.6);for(int i=-1;i<2;i++){float l=abs(q.x-float(i)*.62*(1.-(q.y-.09)/.75));if(q.y>.09&&q.y<.80)h=max(h,(.10+.05*abs(sin(q.y*60.)))*up(l-.014,.006));}return max(h,up(length(q-vec2(0,.82))-.09,.01)*.16);}
void main(){vec2 u=gl_FragCoord.xy/S;u.y=1.-u.y;vec2 c=u*grid,id=floor(c);vec2 q=(fract(c)*2.-1.)*vec2(1,-1)*1.06;q+=(textureLod(NT,u*grid*.4,1.).rg-.5)*.016;float i=id.x+id.y*grid.x;
 float h=i<1.?cornice(q):i<2.?rose(q):i<3.?arch(q):i<4.?corbel(q):i<5.?niche(q):i<6.?cove(q):i<7.?dome(q):shade(q);
 vec4 n=textureLod(NT,u*grid*.45,0.);h+=(n.g-.5)*.005+(n.r-.5)*.010*step(.01,h)-n.a*.009*step(.05,h);o=vec4(h*.5,0.,0.,1.);}`;
  const FS = HEAD + `uniform vec2 res,org;uniform vec4 map;uniform float ry,k,tx,pow_,edge,sw,lr,amb,hm;uniform vec3 L;uniform sampler2D M,NT;out vec4 o;
vec4 nt(vec2 p){return textureLod(NT,p,0.);}
vec2 mp(vec2 p){if(ry>0.){float Y=-p.y/ry,w=floor(Y);return vec2(p.x*map.x,1.-(w+min((Y-w)*ry,1.))*map.y);}return p*map.xy+map.zw;}
// nothing stands proud outside a sample's own tile
float own(vec2 p,float l){if(ry<=0.)return 1.;float Y=-p.y/ry,R=1./map.y;if(Y<0.||Y>R)return 0.;return smoothstep(0.,.010+min(.11,exp2(l)*.0028),min(min(p.x,1./map.x-p.x),min(fract(Y)*ry,1.-fract(Y)*ry)));}
float hh(vec2 p,float l){float a=textureLod(M,mp(p),l).x*own(p,l);float u=(-p.x-edge)/sw;if(u>0.)a=max(a,textureLod(M,vec2(min(u,.93),fract(p.y*2.6)),l+3.4).y*sw*1.05);return a;}
vec3 brass(float x,float f){x=clamp(x,-1.,1.);float v=.30+.55*exp(-pow((x+.38)*3.2,2.))+.80*exp(-pow((x-.55)*6.,2.))*f;return vec3(.62,.47,.26)*v+vec3(1.,.93,.78)*pow(max(0.,1.-abs(x-.5)*3.5),3.)*.34*f;}
void main(){
 vec2 fr=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec2 p=(fr-org)/k;p.y=-p.y;
 float px=1./k;float e=max(px,tx)*.9;float l0=max(.55,log2(px/tx));
 float h=hh(p,l0);vec2 g=vec2(hh(p+vec2(e,0),l0)-hh(p-vec2(e,0),l0),hh(p+vec2(0,e),l0)-hh(p-vec2(0,e),l0))/(2.*e);
 float e2=e*4.,l2=l0+2.2;vec2 gs=vec2(hh(p+vec2(e2,0),l2)-hh(p-vec2(e2,0),l2),hh(p+vec2(0,e2),l2)-hh(p-vec2(0,e2),l2))/(2.*e2);
 float fl=1.-smoothstep(.0,.006,abs(h));
 // the flat ceiling: trowel strokes, roller grain, air holes, one old hairline crack
 float tE=.004;vec2 a1=p*vec2(.17,.23)+.13,a2=p*.62;vec4 t0=nt(a1),tx1=nt(a1+vec2(tE,0)),ty1=nt(a1+vec2(0,tE));vec4 f0=nt(a2),fx=nt(a2+vec2(.0015,0)),fy=nt(a2+vec2(0,.0015));
 vec2 tg=vec2(tx1.b-t0.b,ty1.b-t0.b)*.62+vec2(tx1.r-t0.r,ty1.r-t0.r)*.22;tg+=vec2(fx.g-f0.g,fy.g-f0.g)*.16*smoothstep(.012,.002,px*.6)-vec2(fx.a-f0.a,fy.a-f0.a)*.05;g+=fl*tg+(1.-fl)*tg*.22;
 float ck=0.;if(p.x<-1.0&&edge<90.){float y=-.52+(p.x+1.)*.46+(nt(vec2(p.x*.55,.2)).r-.5)*.34+(nt(vec2(p.x*2.1,.7)).r-.5)*.06;float d=abs(p.y-y);ck=smoothstep(px*1.5+.0012,0.,d)*fl*smoothstep(1.0,1.12,-p.x)*(.35+.65*nt(vec2(p.x*.9,.4)).r);g.y+=ck*sign(p.y-y)*.5;}
 vec3 N=normalize(vec3(-g,1.)),Nb=normalize(vec3(-gs,1.));vec3 P=vec3(p,h);vec3 D=L-P;float d=length(D);D/=d;
 // a little of the light goes into the plaster before it comes back, which is what rounds the edges
 float nl=max(mix(dot(N,D),dot(Nb,D),.30)+.03,0.)/1.03;
 float far=min(d*.96,(hm-h)/max(D.z,.02));float sh=1.;
 if(far>0.){float jt=h1(gl_FragCoord.xy),bl=ry>0.?1.5:.55,pn=ry>0.?5.2:8.5;float t=.005+jt*max(.0065,far/50.);for(int i=0;i<44;i++){vec3 c=P+D*t;float s=c.z-hh(c.xy,l0+bl+log2(1.+t*9.)*.7);sh=min(sh,.5+s*(pn/(t+.055)));if(sh<.0||t>far)break;t+=max(.0065,far/50.)+t*.035;}sh=smoothstep(.0,1.,clamp(sh,0.,1.));}
 float b1=hh(p,l0+3.2),b2=hh(p,l0+4.8),b3=hh(p,l0+6.2);
 float ao=clamp(1.-max(0.,b1-h)*11.-max(0.,b2-h)*7.5-max(0.,b3-h)*4.,.16,1.);float ex=clamp((h-b2)*6.,-.05,.12);
 float at=1./(1.+d*d*.34);
 // daylight from a window low on the left: cool, soft, and blocked by whatever stands next to it
 vec2 wd=normalize(vec2(-.86,-.5));float wo=clamp(1.-(hh(p+wd*.03,l0+1.5)-h-.008)*16.-(hh(p+wd*.085,l0+3.)-h-.02)*9.,0.,1.);float wn=max(0.,dot(N,normalize(vec3(wd,.62))));
 vec3 warm=vec3(1.,.915,.775);
 vec3 lt=amb*(vec3(.80,.825,.85)*(.62+.10*N.y)*ao+vec3(.80,.90,1.)*wn*wo*.58)*mix(.35,1.,pow_)+warm*(nl*sh*at*1.22+at*.08*ao)*pow_;
 lt+=vec3(1.,.90,.76)*(1.-sh*nl)*at*.11*ao*pow_;
 float cav=clamp((b1-h)*26.,0.,1.),chip=textureLod(M,mp(p),l0).z*own(p,l0);
 vec3 al=vec3(.900,.900,.882)*(1.+ex*.35)*(.955+.09*t0.r);al*=mix(vec3(1.),vec3(.84,.80,.73),cav*(.35+.75*nt(p*.31).r));al=mix(al,vec3(.95,.93,.90)*(.86+.24*nt(p*2.3).g),chip);al*=1.-ck*.62;al*=1.-f0.a*fl*.10;
 vec3 c=al*lt;
 vec3 Hf=normalize(D+vec3(0,0,1));c+=warm*pow(max(dot(N,Hf),0.),26.)*sh*at*.045*pow_;
 float ld=length(p-L.xy);
 if(lr>0.){vec2 cd=L.xy;float cl=max(length(cd),1e-3);cd/=cl;vec2 q=vec2(dot(p,cd),dot(p,vec2(-cd.y,cd.x)));float tilt=min(1.,cl/.42);
  // brass cup on the boss, then the flex and the shadow it drops
  float w=.0058+px*.25;q.y+=sin(q.x/cl*PI)*.012;float along=step(.02,q.x)*step(q.x,cl-lr*.6);float s=abs(q.y)/w;c*=1.-.42*exp(-pow(q.y/(w*2.4+.012*q.x/cl),2.))*along*sh*(1.-.6*q.x/cl);
  float r0=length(p);float cup=.043;if(r0<cup*1.9)c*=1.-.45*smoothstep(cup*1.9,cup*.9,length(p+cd*.012));if(r0<cup){vec2 u=p/cup;float z=sqrt(1.-dot(u,u));vec3 n=normalize(vec3(u*(1.-.45*step(r0,cup*.55)),z));float f=dot(n,normalize(vec3(cd,.55)));vec3 b=vec3(.58,.43,.23)*(.24+.70*max(f,0.))+vec3(1.,.90,.68)*pow(max(f,0.),18.)*.7;b*=.70+.30*nt(p*9.).r;b*=.75+.25*smoothstep(.03,.07,abs(r0/cup-.56));c=mix(c,b*mix(.45,1.,pow_),smoothstep(cup,cup-px*1.5,r0));}
  if(along>0.){float tw=.72+.28*sin(q.x/w*1.55+q.y/w*1.5);float f=sqrt(max(0.,1.-s*s));vec3 b=vec3(.235,.185,.135)*tw*(.30+.9*f*(.35+1.5*pow_*at))*1.15;c=mix(c,b,smoothstep(1.+px/w,1.-px/w,s));}
  // the gallery that holds the glass
  float gx=(q.x-(cl-lr*1.52*tilt))/(lr*.80*tilt+1e-3);if(gx>0.&&gx<1.){float hw=lr*mix(.20,.50,smoothstep(.0,.55,gx));hw+=lr*.05*step(.74,gx);float y=q.y/hw;vec3 b=brass(y*sign(cd.x+.001),1.)*(.50+.75*gx)*(.86+.14*sin(gx*42.))*(.8+.35*nt(q*5.).r);c=mix(c,b*mix(.4,1.1,pow_),smoothstep(1.+px/hw,1.-px/hw,abs(y)));}
  // opal glass with the light inside it
  float r=ld/lr;if(r<1.08){vec2 u=(p-L.xy)/lr;float z=sqrt(max(0.,1.-r*r));vec2 bl=u+cd*.16;float core=exp(-dot(bl,bl)*2.6);vec3 b=mix(vec3(1.02,.70,.36),vec3(1.75,1.55,1.16),smoothstep(0.,.66,z))+vec3(1.2,1.05,.72)*core;b*=.94+.10*nt(u*.09+.4).r;b=mix(vec3(.60,.585,.55)*(.55+.45*z),b,pow_);b*=1.-.16*smoothstep(.45,.0,z);
   c=mix(c,b,smoothstep(1.+px/lr,1.-px/lr,r));}
  float ha=max(0.,r-.9);c+=vec3(1.,.82,.55)*(.34*exp(-ha*1.5)+.10*exp(-ha*.34))*pow_*smoothstep(.75,1.05,r);
 }else{float v=max(0.,1.-ld*.9);c+=warm*v*v*.03*pow_;}
 c=c/(1.+max(c-.78,0.)*.90);c=pow(max(c,0.),vec3(1./2.2));c+=(h1(gl_FragCoord.xy*.7)-.5)*.014;o=vec4(c,1.);}`;

  const gc = document.createElement('canvas'), gl = gc.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  // no graphics card: the stills are shown instead, drawing this on the processor would freeze the page
  if (!gl || (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))) return null;
  gl.getExtension('OES_texture_float_linear'); const par = gl.getExtension('KHR_parallel_shader_compile'); let dead = false; gc.addEventListener('webglcontextlost', () => dead = true); // shortcut: a lost context leaves the last picture up, rebuild the textures if that shows in the field
  const prog = f => {
    const p = gl.createProgram(), s = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]].map(([t, c]) => { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); gl.attachShader(p, x); return x; });
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; let ok = false;
    return { p, ready() { if (ok) return true; if (par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getShaderInfoLog(s[1]) || gl.getProgramInfoLog(p)); return ok = true; },
      set(o) { for (const n in o) { const v = o[n], l = u[n] ??= [gl.getUniformLocation(p, n)]; if (!l[0]) continue; if (v.tex) { gl.activeTexture(gl.TEXTURE0 + v.unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l[0], v.unit); } else if (v.v3) gl.uniform3fv(l[0], v.v3); else if (typeof v === 'number') gl.uniform1f(l[0], v); else gl[`uniform${v.length}f`](l[0], ...v); } } };
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const target = (w, h, unit, wrap) => { const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA16F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(x => gl.texParameteri(gl.TEXTURE_2D, x, wrap)); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { tex, unit, fb, w, h }; };
  const bake = (P, t, o) => { P.ready(); gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, t.w, t.h); P.set(o); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0 + t.unit); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D); };
  const big = innerWidth > 900, NT = target(1024, 1024, 0, gl.REPEAT); bake(prog(NS), NT, {});
  const A = prog(HS), B = prog(FS), S = big ? 1536 : 1024, T = 1.12, M = target(S, S, 1, gl.CLAMP_TO_EDGE); let bs = null, BT = null, cast = '';
  // draw one view at quality q, then copy it out
  const draw = (cv, P, q, o) => { if (dead || !cv.width) return; const w = Math.max(2, Math.round(cv.width * q)), h = Math.max(2, Math.round(cv.height * q)); if (gc.width < w || gc.height < h) { gc.width = Math.max(gc.width, w); gc.height = Math.max(gc.height, h); } gl.useProgram(P.p); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); P.set({ res: [w, h], NT, ...o }); gl.drawArrays(gl.TRIANGLES, 0, 3); const c = cv.c2 ||= cv.getContext('2d', { alpha: false }); c.imageSmoothingQuality = 'high'; c.drawImage(gc, 0, gc.height - h, w, h, 0, 0, cv.width, cv.height); };
  // gets cheaper when frames run late, and puts the detail back once things are still
  const pace = (lo = .42) => { let q = 1, bad = 0, last = 0; return { get q() { return q; }, tick(t) { const d = t - last; last = t; if (d > 140) return; bad = d > 25 ? bad + (d > 45 ? 2 : 1) : Math.max(0, bad - .3); if (bad > 4 && q > lo) { q = Math.max(lo, q * .78); bad = 0; } }, rest() { return Math.min(1, q * 1.7); } }; };
  return {
    gl, HEAD, prog, draw, pace, big, NT, rose(petals, rings) { const c = petals + '/' + rings; if (c !== cast) { bake(A, M, { N: petals, R: rings, S, T, NT }); cast = c; } },
    ready: () => A.ready() && B.ready(), warm: () => { bs ||= prog(BS); },
    ceiling(cv, q, o) { const m = .5 / T; draw(cv, B, q, { M, map: [m, m, .5, .5], tx: 2 * T / S, ry: 0, k: o.k * q, org: [o.org[0] * q, o.org[1] * q], L: o.lamp, pow_: o.power ?? 1, amb: o.amb ?? 1, edge: o.edge ?? 99, sw: o.sw ?? .2, lr: o.lr ?? 0, hm: .19 }); },
    // o.cell: width of one sample in canvas pixels, o.ry: how much taller its row is, o.at: top left corner
    samples(cv, q, o) {
      const g = [o.cols, 8 / o.cols]; if (!BT || BT.cols !== o.cols) { if (!bs && !this.lit) return false; bs ||= prog(BS); if (!bs.ready()) return false; const c = big ? 512 : 320; BT = Object.assign(target(g[0] * c, g[1] * c, 2, gl.CLAMP_TO_EDGE), { cols: o.cols }); bake(bs, BT, { S: [BT.w, BT.h], grid: g, NT }); }
      draw(cv, B, q, { M: BT, map: [1 / g[0], 1 / g[1], 0, 1], tx: g[0] / BT.w, ry: o.ry, k: o.cell * q, org: [o.at[0] * q, o.at[1] * q], L: o.lamp, pow_: 1, amb: .66, edge: 99, sw: 1, lr: 0, hm: .30 }); return true; }
  };
})();
