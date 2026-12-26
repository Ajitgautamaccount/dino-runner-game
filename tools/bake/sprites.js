// Ray-marched 3D models rendered to sprite sheets. World units: see each model.
const MARCH=(model,o)=>`
float d2(vec3 a){return dot(a,a);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/max(k1,1e-4);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2,x2=d2(pa*l2-ba*y),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;
 if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return (sqrt(x2*a2*il2)+y*rr)*il2-r1;}
struct M{vec3 c;float spec;float gloss;float coat;vec3 em;};
vec2 mn(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec3 env(vec3 r,float g){float y=r.y;vec3 sky=mix(vec3(.95,1.,1.08),vec3(.22,.42,.85),sat(y*1.3));vec3 gr=mix(vec3(.30,.29,.27),vec3(.09,.09,.1),sat(-y*2.));vec3 c=mix(gr,sky,smoothstep(-.06*g-.01,.06*g+.01,y));
 c+=vec3(1.5)*smoothstep(.2+g,.0,abs(y-.55))*smoothstep(-.2,.5,r.x*-.4+r.z*.6)*.5;return c;}
${model}
vec3 nor(vec3 p){vec3 n=vec3(0.);for(int i=min(0,V);i<4;i++){vec3 e=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);n+=e*map(p+e*${o.eps||'.002'}).x;}return normalize(n);}
void main(){setup();vec2 uv=gl_FragCoord.xy/R-.5;vec2 q=uv*vec2(${o.w},${o.h})+vec2(${o.cx},${o.cy});
 float yw=${o.yaw||'0.'},pt=${o.pitch||'0.'};vec3 f=vec3(sin(yw)*cos(pt),-sin(pt),-cos(yw)*cos(pt));vec3 rt=normalize(vec3(cos(yw),0.,sin(yw)));vec3 up=cross(rt,f);
 vec3 ro=rt*q.x+up*q.y-f*6.,rd=f;float t=0.;vec2 h;bool hit=false;for(int i=0;i<220;i++){h=map(ro+rd*t);if(h.x<.0007){hit=true;break;}t+=h.x*${o.step||'.8'};if(t>12.)break;}
 if(!hit){O=vec4(0.);return;}
 vec3 p=ro+rd*t,n=nor(p);M m=mat(h.y,p,n);
 vec3 l=normalize(rt*-.42+vec3(0.,.82,0.)-f*.5);
 float sh=1.,s=.02;for(int i=0;i<40;i++){float d=map(p+n*.006+l*s).x;sh=min(sh,.5+.5*d/(.09*s+.001));if(sh<0.||s>2.5)break;s+=clamp(d,.012,.12);}sh=sat(sh);sh=sh*sh*(3.-2.*sh);
 float ao=0.;for(int i=min(1,V+1);i<=5;i++){float r=.045*float(i);ao+=(r-map(p+n*r).x)/r*.24;}ao=sat(1.-ao);ao*=mix(.55,1.,smoothstep(0.,.5,p.y+${o.ground||'0.'}));
 float nl=sat(dot(n,l)),nv=sat(dot(n,-rd));vec3 hv=normalize(l-rd);vec3 rr=reflect(rd,n);
 vec3 sun=vec3(3.1,2.85,2.45);vec3 amb=mix(vec3(.42,.36,.28),vec3(.62,.8,1.12),.5+.5*n.y)*ao;
 vec3 c=m.c*(sun*nl*sh+amb*.95);float fr=pow(1.-nv,5.);
 c+=m.spec*sun*pow(sat(dot(n,hv)),m.gloss)*nl*sh*(m.gloss+8.)/40.;
 c+=mix(m.coat,1.,fr*sign(m.coat))*step(.001,m.coat)*env(rr,.35)*mix(.45,1.,ao);
 c+=vec3(.55,.7,.9)*pow(1.-nv,3.)*.22*ao*sat(n.y+.4);
 c+=m.em;O=vec4(toS(c*.72),1.);}`;

// ---------- T-Rex. 1 unit = 50 game px, feet at y=0, hip at x=0, facing +x. V: 0 run 1 idle 2 jump 3 duck
const TREX=MARCH(`
vec3 hip,H0,Kn[2],An[2],To[2],Td[2];float jaw,tw,lowr;vec3 ch,n1,n2,hd;float hp;
void leg(int i,float ph){float z=i==0?.2:-.2;float A;vec2 t;float pt=0.;if(ph<.45){float s=ph/.45;t=vec2(mix(.44,-.46,s),.06);A=mix(122.,52.,s*s*.5+s*.5);pt=-.5*smoothstep(.7,1.,s);}
 else{float s=(ph-.45)/.55;t=vec2(mix(-.46,.44,smoothstep(0.,1.,s)),.06+(V==3?.24:.40)*sin(3.1416*pow(s,.8)));A=mix(52.,122.,s)-42.*sin(3.1416*s);pt=mix(-.5,.1,s)-.9*sin(3.1416*s);}
 A=radians(A);vec2 an=t+.34*vec2(cos(A),sin(A));vec2 h=hip.xy+vec2(0.,-.02);vec2 d=an-h;float l=length(d);float a=.44,b=.42;l=clamp(l,.56,(a+b)*.995);vec2 u=normalize(d);an=h+u*l;float k=(a*a-b*b+l*l)/(2.*l);float hh=sqrt(max(0.,a*a-k*k));vec2 kn=h+u*k+vec2(-u.y,u.x)*hh;
 Kn[i]=vec3(kn,z*1.15);An[i]=vec3(an,z);To[i]=vec3(t,z);Td[i]=vec3(cos(pt),sin(pt),0.);}
void setup(){float w=6.28318*T;lowr=V==3?.20:0.;hip=vec3(0.,1.0-lowr+(V==0||V==3?.035*cos(2.*w+.6):V==1?.008*sin(w):.02),0.);
 if(V==1){leg(0,.17);leg(1,.29);}else if(V==2){leg(0,.80);leg(1,.52);}else{leg(0,T);leg(1,fract(T+.5));}
 float b=V==0||V==3?.025*cos(2.*w+1.6):V==1?.012*sin(w):.03;
 ch=hip+(V==3?vec3(.56,-.02+b,0.):vec3(.50,.17+b,0.));n1=ch+(V==3?vec3(.27,.10,0.):vec3(.24,.24,0.));n2=n1+(V==3?vec3(.24,.06,0.):vec3(.13,.24+b,0.));hd=n2+vec3(.12,.05+b*.6,0.);hp=V==3?-.05:V==2?.16:-.07+b;jaw=V==2?.52:V==1?.10+.06*sin(w):.22+.08*sin(2.*w);tw=w;}
const float HS=1.24;vec3 hsp(vec3 p){p-=hd;p.xy=rot(-hp)*p.xy;return p/HS;}
float cells(vec3 p){vec3 i=floor(p),f=p-i;float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 o=vec3(h1(i+g),h1(i+g+37.),h1(i+g+71.));float d=d2(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
vec2 map(vec3 p){
 vec3 q=vec3(p.xy,p.z/.86);float d=rc(q,hip+vec3(-.02,.05,0.),ch,.285,.275);
 d=smin(d,rc(q,hip+vec3(.15,-.05,0.),ch+vec3(-.05,-.10,0.),.22,.22),.15);
 d=smin(d,rc(q,ch+vec3(.04,.05,0.),n1,.235,.18),.16);d=smin(d,rc(q,n1,n2,.175,.15),.12);d=smin(d,rc(q,n2,hd+vec3(.02,0.,0.),.15,.14),.08);
 vec3 a=hip+vec3(-.1,.06,0.);float r=.245;for(int i=1;i<=6;i++){float f=float(i);vec3 b=hip+vec3(-.1-.285*f,.06+.012*f*f-.01*f+.03*sin(tw*2.-f*.7)*f*.18,.035*f*sin(tw-f*.55));float r2=.245*pow(1.-f/6.35,1.05);d=smin(d,rc(q,a,b,r,r2),.05);a=b;r=r2;}
 // legs
 for(int i=0;i<2;i++){float z=i==0?.17:-.17;vec3 hh=vec3(hip.xy,z)+vec3(0.,.0,0.);float g=rc(p,hh,Kn[i],.245,.125);d=smin(d,g,.09);
  float s=rc(p,Kn[i],An[i],.125,.062);s=smin(s,rc(p,Kn[i]+vec3(-.03,-.04,0.),mix(Kn[i],An[i],.55)+vec3(-.035,0.,0.),.10,.07),.06);s=smin(s,rc(p,An[i],To[i],.06,.062),.05);
  for(int k=-1;k<=1;k++){vec3 dr=normalize(Td[i]+vec3(0.,0.,.42*float(k)));vec3 e=To[i]+dr*.19;e.y=max(e.y,.035);s=smin(s,rc(p,To[i],e,.055,.034),.035);}
  d=smin(d,s,.05);}
 // arms
 for(int i=0;i<2;i++){float z=i==0?1.:-1.;vec3 s=ch+vec3(.12,-.12,.2*z),e=s+vec3(.03,-.15,.03*z),h=e+vec3(.13,.02+.02*sin(tw*2.),0.);d=smin(d,rc(p,s,e,.07,.045),.05);d=smin(d,rc(p,e,h,.042,.028),.02);}
 // skull
 vec3 h=hsp(p);vec3 hq=vec3(h.xy,h.z/(.98-.42*smoothstep(.05,.45,h.x)));
 float s=rc(hq,vec3(.0,.02,0.),vec3(.22,.035,0.),.155,.135);s=smin(s,rc(hq,vec3(.2,.03,0.),vec3(.47,.0,0.),.125,.085),.08);s=smax(s,-(h.y+.055+.02*sin(h.x*9.)),.03);
 s=smin(s,rc(vec3(h.xy,abs(h.z)),vec3(.06,.145,.075),vec3(.2,.155,.07),.035,.02),.03);s=smin(s,ell(vec3(h.x-.43,h.y-.075,abs(h.z)-.03),vec3(.05,.025,.02)),.03);
 s=smax(s,-ell(vec3(h.x-.27,h.y-.05,abs(h.z)-.145),vec3(.07,.04,.03)),.03);
 d=smin(d,s*HS,.05);
 vec3 j=h-vec3(-.02,-.06,0.);j.xy=rot(jaw)*j.xy;vec3 jq=vec3(j.xy,j.z/(.95-.45*smoothstep(.05,.45,j.x)));float jw=rc(jq,vec3(0.,-.03,0.),vec3(.41,-.055,0.),.10,.05);jw=smax(jw,j.y+.028,.02);d=smin(d,jw*HS,.035);
 // skin relief
 if(d<.05){d-=.0028*smoothstep(0.,.35,cells(p*36.));d-=.010*(fbm(p*vec3(5.,9.,7.),3)-.45);}
 vec2 o=vec2(d*.9,1.);
 // mouth lining, tongue
 float ml=rc(jq,vec3(.02,.0,0.),vec3(.34,-.035,0.),.055,.03);o=mn(o,vec2(ml*HS,2.));
 // teeth
 float zw=.088*(1.-.42*smoothstep(.05,.45,h.x)*1.);{vec3 t=h;t.z=abs(t.z);float id=clamp(floor(t.x/.045),3.,10.);float lx=t.x-(id+.5)*.045;float zz=mix(.112,.045,smoothstep(.12,.5,(id+.5)*.045));float ln=.008+.045*h1(vec3(id,3.,1.));float e=rc(vec3(lx,t.y,t.z-zz),vec3(0.,-.045,0.),vec3(-.006,-.06-ln,0.),.014,.003);o=mn(o,vec2(e*.95,3.));}
 {vec3 t=j;t.z=abs(t.z);float id=clamp(floor(t.x/.045),3.,8.);float lx=t.x-(id+.5)*.045;float zz=mix(.095,.035,smoothstep(.12,.45,(id+.5)*.045));float e=rc(vec3(lx,t.y,t.z-zz),vec3(0.,-.035,0.),vec3(-.004,-.004+.02*h1(vec3(id,5.,2.)),0.),.012,.003);o=mn(o,vec2(e*.95,3.));}
 // eye
 o=mn(o,vec2(length(vec3(h.x-.135,h.y-.085,abs(h.z)-.112))*HS-.036*HS,4.));
 // claws
 for(int i=0;i<2;i++){for(int k=-1;k<=1;k++){vec3 dr=normalize(Td[i]+vec3(0.,0.,.42*float(k)));vec3 e=To[i]+dr*.19;e.y=max(e.y,.035);o=mn(o,vec2(rc(p,e+dr*.01+vec3(0.,.008,0.),e+dr*.095-vec3(0.,.022,0.),.026,.004),5.));}
  float z=i==0?1.:-1.;vec3 hn=ch+vec3(.28,-.25+.02*sin(tw*2.),.23*z);for(int k=0;k<2;k++)o=mn(o,vec2(rc(p,hn,hn+vec3(.05,-.05-.02*float(k),.02*float(k)*z),.016,.004),5.));}
 return o;}
M mat(float id,vec3 p,vec3 n){M m;m.em=vec3(0.);m.coat=0.;m.spec=.12;m.gloss=18.;vec3 h=hsp(p);
 if(id<1.5){float f=fbm(p*vec3(6.,6.,6.),5),g=fbm(p*30.,3);float ce=cells(p*36.);
  float back=smoothstep(-.35,.65,n.y+(f-.5)*.9);vec3 dk=L(vec3(.21,.21,.14)),md=L(vec3(.46,.42,.28)),lt=L(vec3(.80,.71,.54));
  vec3 c=mix(lt,md,smoothstep(-.75,-.1,n.y+(f-.5)*.5));c=mix(c,dk,back*.85);
  float st=smoothstep(.52,.66,fbm(vec3(p.x*7.+p.y*1.5,p.y*1.6,p.z*2.),3)+.12*n.y);c=mix(c,L(vec3(.15,.13,.08)),st*smoothstep(-.35,.3,n.y)*.75);
  c=mix(c,L(vec3(.58,.33,.16)),smoothstep(.5,.7,f)*.35);
  if(h.x>-.1&&length(h)<.6){c=mix(c,L(vec3(.50,.26,.13)),smoothstep(.08,.17,h.y)*.5);c*=mix(1.,.35,smoothstep(.055,.035,length(vec3(h.x-.135,h.y-.085,abs(h.z)-.108))-.0));c*=mix(1.,.15,smoothstep(.022,.012,length(vec3(h.x-.49,h.y-.045,abs(h.z)-.045))));}
  c*=.72+.36*smoothstep(0.,.3,ce);c*=.75+.5*g;m.c=c;m.spec=.22;m.gloss=22.;}
 else if(id<2.5){m.c=L(vec3(.62,.20,.20))*(.6+.5*fbm(p*20.,3));m.spec=.6;m.gloss=50.;}
 else if(id<3.5){m.c=L(vec3(.95,.90,.76));m.spec=.5;m.gloss=60.;}
 else if(id<4.5){vec2 e=vec2(h.x-.142,h.y-.088);float r=length(e);m.c=r<.021?mix(L(vec3(.98,.72,.12)),L(vec3(.75,.35,.05)),r/.021):vec3(.02);if(abs(e.x)<.006*sqrt(max(0.,1.-e.y*e.y/.0004)))m.c=vec3(.005);m.spec=2.5;m.gloss=140.;m.coat=.05;}
 else{m.c=L(vec3(.22,.19,.16));m.spec=.7;m.gloss=50.;}
 return m;}`,{w:'4.0',h:'2.4',cx:'.04',cy:'1.13',yaw:'-.24',pitch:'.10'});

// ---------- Snake. 1 unit = 50px, faces +x
const SNAKE=MARCH(`
const int N=26;vec3 S[27];float Rr[27];vec3 hd,hdir;
void setup(){float w=6.28318*T;for(int i=0;i<=N;i++){float f=float(i)/float(N);float up=smoothstep(.70,1.,f);float x=-1.12+f*2.05-up*.12;
  float z=.23*sin(f*13.-w)*(1.-up)*smoothstep(0.,.15,f);float y=.115+up*up*.62+.03*sin(f*13.-w+1.)*0.;x+=.10*sin(up*3.14159);Rr[i]=.118*smoothstep(-.06,.42,f)*(1.-.32*smoothstep(.8,1.,f))+.012;S[i]=vec3(x,Rr[i]+up*.68,z);}
 hd=S[N];hdir=vec3(1.,-.08,0.);}
vec3 hs(vec3 p){p-=hd;p.xy=rot(.06+.05*sin(6.28318*T))*p.xy;return p;}
float gU;
vec2 map(vec3 p){float d=9.;for(int i=0;i<N;i++){float e=rc(p,S[i],S[i+1],Rr[i],Rr[i+1]+1e-4);if(e<d){gU=float(i)+sat(dot(p-S[i],S[i+1]-S[i])/d2(S[i+1]-S[i]));}d=min(d,e);}
 vec3 h=hs(p);float s=ell(h-vec3(.06,.02,0.),vec3(.15,.085,.115));s=smin(s,ell(h-vec3(.19,.0,0.),vec3(.12,.06,.075)),.07);s=smin(s,ell(vec3(h.x-.13,h.y-.075,abs(h.z)-.065),vec3(.05,.022,.025)),.02);d=smin(d,s,.07);
 d+=.0035*smoothstep(.004,.0,abs(h.y+.022-.02*sin(h.x*12.))-.001)*step(.02,h.x);
 vec2 o=vec2(d*.92,1.);o=mn(o,vec2(length(vec3(h.x-.155,h.y-.045,abs(h.z)-.082))-.025,2.));
 float tl=.13*smoothstep(-.3,.6,sin(6.28318*T*2.));if(tl>.01){float t=rc(h,vec3(.28,-.02,0.),vec3(.3+tl,-.02-tl*.15,0.),.008,.007);t=min(t,rc(vec3(h.xy,abs(h.z)),vec3(.3+tl,-.02-tl*.15,0.),vec3(.36+tl,-.01-tl*.15,.035),.007,.004));t=min(t,rc(h,vec3(.3+tl,-.02-tl*.15,0.),vec3(.36+tl,.02-tl*.15,0.),.007,.004));o=mn(o,vec2(t,3.));}
 return o;}
M mat(float id,vec3 p,vec3 n){M m;m.em=vec3(0.);m.coat=.03;m.spec=.6;m.gloss=40.;map(p);float u=gU;vec3 h=hs(p);
 if(id<1.5){int i=int(clamp(u,0.,25.));vec3 ax=normalize(S[i+1]-S[i]);vec3 c0=mix(S[i],S[i+1],fract(u));vec3 r=p-c0;vec3 sd=normalize(cross(ax,vec3(0.,1.,0.)));vec3 uu=cross(sd,ax);float a=atan(dot(r,sd),dot(r,uu));
  vec2 g=vec2(u*2.6,a*5.5);vec2 k=vec2(g.x+g.y,g.x-g.y)*.5;vec2 ff=abs(fract(k)-.5);float sc=smoothstep(.5,.38,max(ff.x,ff.y));
  float dm=abs(fract(u*.34)-.5)*2.;float pat=smoothstep(.10,.0,dm*1.1+abs(a)*.62-.75);
  vec3 c=mix(L(vec3(.40,.58,.20)),L(vec3(.10,.24,.09)),pat);c=mix(c,L(vec3(.90,.78,.28)),smoothstep(.12,.05,abs(dm*1.1+abs(a)*.62-.80))*.8);c=mix(c,L(vec3(.88,.86,.62)),smoothstep(1.75,2.2,abs(a)));
  if(h.x>-.02&&length(h)<.4){c=mix(L(vec3(.36,.55,.18)),L(vec3(.86,.85,.6)),smoothstep(-.015,-.03,h.y));c=mix(c,L(vec3(.08,.16,.06)),smoothstep(.02,.012,abs(h.y-.045+(h.x-.155)*-.1))*step(h.x,.155));sc=smoothstep(0.,.3,ns(h*60.));}
  c*=.5+.6*sc;c*=.8+.4*fbm(p*14.,3);m.c=c;}
 else if(id<2.5){vec2 e=vec2(h.x-.158,h.y-.047);m.c=length(e)<.02?L(vec3(.95,.70,.1)):vec3(.02);if(abs(e.x)<.0055)m.c=vec3(.004);m.spec=2.5;m.gloss=140.;}
 else{m.c=L(vec3(.75,.08,.12));}
 return m;}`,{w:'3.0',h:'1.4',cx:'.12',cy:'.55',yaw:'-.18',pitch:'.30',step:'.75'});

// ---------- Birds, facing -x. V: robin bluejay parrot eagle crow flamingo. 1 unit = 26px. T: wing phase
const BIRD=MARCH(`
float a1,a2,cz,sz;vec3 bd;
void setup(){float w=6.28318*T;a1=.18+.78*cos(w);a2=a1*.55+.55*cos(w-1.25)-.12;bd=vec3(0.,-.06*cos(w),0.);}
float sp(){return V==3?1.55:V==5?1.35:V==4?1.2:V==2?1.1:1.;}
float gS,gX,gL;
float wing(vec3 p){p.z=abs(p.z);p-=vec3(-.12,.10,.12);float s=sp();float l1=.42*s,l2=.68*s;
 vec3 q=p;q.yz=rot(-a1)*q.yz;// inner
 vec3 r=q-vec3(0.,0.,l1);r.yz=rot(-(a2-a1))*r.yz;float inn=step(r.z,0.)*step(q.z,l1+.02);
 vec3 u=q.z<l1?q:r;float t=q.z<l1?q.z/l1*.38:.38+.62*sat(r.z/l2);
 float ch=(V==3?.60:V==5?.5:.52)*(1.-.12*t)*mix(1.,sqrt(max(0.,1.-pow(t,3.2))),.95);
 float sweep=.30*t*t-.12*sin(t*3.14);float x=u.x-sweep+.16;
 float fg=smoothstep(.45,1.,t);float fz=(q.z<l1?q.z:l1+r.z)*(V==3?8.5:11.)+x*3.*fg;float sc=abs(fract(fz)-.5);
 float notch=(V==3||V==4)?.38:.18;float c2=ch*(1.-notch*fg*smoothstep(.25,.5,sc)-.07*smoothstep(.2,.5,sc));
 float dx=max(-x,x-c2);float over=max(q.z<l1?-q.z:r.z-l2,0.);
 float th=.035*(1.-t*.7)*(1.-.75*sat(x/ch))+.006;float camb=.09*sin(sat(x/ch)*2.6)*(1.-.4*t);float d=max(abs(u.y-camb)-th,dx*.8);d=max(d,q.z<l1?-q.z:r.z-l2);gS=t;gX=x/ch;gL=sc;return d*.55;}
vec2 map(vec3 p){p-=bd;float d=1e3;vec2 o;
 float fat=V==0?1.12:V==3?1.12:V==5?.95:1.;d=ell(p,vec3(.50,.215*fat,.20*fat));vec3 hc=vec3(-.50,.13,0.);float hr=V==3?.155:V==2?.165:V==5?.09:.148;
 if(V==5){d=min(d,1e3);vec3 a=vec3(-.40,.05,0.),b=vec3(-.70,.13,0.),c=vec3(-1.02,.10,0.);hc=vec3(-1.22,.16,0.);d=smin(d,rc(p,a,b,.10,.055),.12);d=smin(d,rc(p,b,c,.055,.045),.04);d=smin(d,rc(p,c,hc,.045,.05),.05);}
 d=smin(d,length(p-hc)-hr,V==5?.04:.16);
 if(V==1)d=smin(d,rc(p,hc+vec3(.02,.08,0.),hc+vec3(.22,.24,0.),.07,.012),.05);
 // tail
 vec3 t=p-vec3(.40,.02,0.);float tl=V==2?1.0:V==5?.22:V==1?.62:V==3?.46:.50;float u=sat(t.x/tl);float wd=V==2?mix(.10,.03,u):V==3?mix(.09,.27,u):mix(.08,.17,u);float ta=max(max(abs(t.y+.06*u*(V==2?2.5:1.))-.022*(1.-.6*u)-.008,abs(t.z)-wd),max(-t.x-.05,t.x-tl+.06*smoothstep(.2,.5,abs(fract(t.z*13.)-.5))));d=smin(d,ta*.8,.07);
 d-=.006*fbm(p*vec3(9.,18.,18.),3);o=vec2(d*.9,1.);
 float w=wing(p);o=mn(o,vec2(w,2.));if(w<d+.03){float s=smin(d*.9,w,.05);if(s<o.x)o.x=s;}
 // beak
 vec3 b=p-hc;float bk;if(V==2){bk=rc(b,vec3(-.12,.02,0.),vec3(-.20,-.01,0.),.075,.05);bk=smin(bk,rc(b,vec3(-.20,-.01,0.),vec3(-.205,-.12,0.),.045,.008),.03);bk=min(bk,rc(b,vec3(-.12,-.06,0.),vec3(-.16,-.09,0.),.04,.02));}
 else if(V==3){bk=rc(b,vec3(-.12,.0,0.),vec3(-.24,-.005,0.),.058,.04);bk=smin(bk,rc(b,vec3(-.24,-.005,0.),vec3(-.275,-.075,0.),.034,.006),.03);}
 else if(V==5){bk=rc(b,vec3(-.05,.0,0.),vec3(-.15,-.03,0.),.045,.036);bk=smin(bk,rc(b,vec3(-.15,-.03,0.),vec3(-.20,-.12,0.),.036,.010),.03);}
 else if(V==4)bk=rc(b,vec3(-.10,.0,0.),vec3(-.31,-.03,0.),.052,.010);else bk=rc(b,vec3(-.11,.0,0.),vec3(-.24,-.01,0.),.034,.006);
 o=mn(o,vec2(bk,3.));
 o=mn(o,vec2(length(vec3(b.x+(V==5?.03:.065),b.y-.035,abs(b.z)-hr*.80))-(V==5?.018:.03),4.));
 // legs
 vec3 g=vec3(p.xy,abs(p.z)-.07);float lg=V==5?rc(g,vec3(.35,-.08,0.),vec3(1.35,.02,0.),.022,.016):rc(g,vec3(.18,-.17,0.),vec3(.40,-.17,0.),.022,.014);if(V==5)lg=min(lg,rc(g,vec3(1.35,.02,0.),vec3(1.52,-.01,0.),.022,.01));if(V==3){lg=min(lg,rc(g,vec3(.38,-.17,0.),vec3(.46,-.24,0.),.03,.008));}o=mn(o,vec2(lg,5.));
 return o;}
M mat(float id,vec3 p,vec3 n){M m;m.em=vec3(0.);m.coat=0.;m.spec=.10;m.gloss=14.;p-=bd;vec3 c;float f=fbm(p*vec3(14.,30.,30.),4);
 float fe=abs(fract(p.x*11.+2.*fbm(p*9.,2)+abs(p.y)*3.)-.5);
 if(id<1.5){vec3 q=p;
  if(V==0){c=mix(L(vec3(.40,.33,.27)),L(vec3(.88,.38,.12)),smoothstep(.06,-.04,q.y-.35*smoothstep(.0,-.6,q.x)*.35)*smoothstep(.42,.2,q.x));c=mix(c,L(vec3(.18,.16,.15)),smoothstep(-.33,-.48,q.x)*smoothstep(.05,.12,q.y));c=mix(c,L(vec3(.93)),smoothstep(.22,.38,q.x)*smoothstep(-.02,-.12,q.y));}
  else if(V==1){c=mix(L(vec3(.18,.42,.82)),L(vec3(.92,.93,.95)),smoothstep(.02,-.07,q.y));float r=length(q.xy-vec2(-.33,.06));c=mix(c,vec3(.02),smoothstep(.045,.02,abs(r-.19))*step(q.y,.1)*.9);if(q.x>.42){float b=abs(fract(q.x*8.)-.5);c=mix(L(vec3(.16,.40,.85)),vec3(.01,.02,.05),smoothstep(.36,.45,b));if(q.x>.9)c=vec3(.85);}}
  else if(V==2){c=L(vec3(.85,.08,.07));c=mix(c,L(vec3(.95,.93,.88)),smoothstep(.10,.07,length(q-vec3(-.57,.12,.13*sign(q.z)))));if(q.x>.38)c=mix(c,L(vec3(.10,.30,.80)),smoothstep(.02,.10,abs(q.z)+(q.x-.4)*.05));}
  else if(V==3){c=L(vec3(.27,.17,.10))*(.7+.6*f);c=mix(c,L(vec3(.97,.96,.93)),smoothstep(-.28,-.36,q.x+.05*sin(q.y*60.)));c=mix(c,L(vec3(.97,.96,.93)),smoothstep(.40,.47,q.x+.03*sin(q.z*60.)));}
  else if(V==4){c=L(vec3(.10,.10,.13));m.spec=.45;m.gloss=22.;}
  else c=mix(L(vec3(.98,.55,.55)),L(vec3(.98,.75,.72)),f);
  c*=.62+.5*f+.25*smoothstep(.5,.2,fe);}
 else if(id<2.5){wing(p);float t=gS,x=gX;float ln=smoothstep(.5,.40,gL);float cov=smoothstep(.45,.38,x+.05*sin(t*60.));
  if(V==0)c=mix(L(vec3(.30,.25,.21)),L(vec3(.45,.37,.30)),cov);
  else if(V==1){float b=abs(fract(x*7.)-.5);c=mix(L(vec3(.13,.38,.85)),vec3(.01,.02,.06),smoothstep(.38,.46,b)*(1.-cov)*.8);c=mix(c,L(vec3(.30,.52,.88)),cov*.7);c=mix(c,vec3(.9),smoothstep(.90,.96,x)*step(t,.6));}
  else if(V==2)c=cov>.5?(x<.22?L(vec3(.86,.10,.07)):L(vec3(.98,.78,.08))):L(vec3(.07,.28,.82));
  else if(V==3)c=mix(L(vec3(.15,.10,.07)),L(vec3(.40,.27,.15)),cov*(.5+f));
  else if(V==4){c=L(vec3(.08,.08,.11));m.spec=.5;m.gloss=22.;}
  else c=mix(vec3(.02),mix(L(vec3(.98,.42,.45)),L(vec3(.99,.66,.65)),cov),smoothstep(.62,.55,x*(.75+.4*t)));
  c*=(.45+.65*ln)*(.7+.6*f);if(n.y<0.)c=mix(c,c*1.25+.02,.6);}
 else if(id<3.5){vec3 hc=vec3(V==5?-1.22:-.5,.14,0.);c=V==0?L(vec3(.95,.72,.15)):V==3?L(vec3(.98,.74,.08)):V==2?(p.y>.06?L(vec3(.94,.90,.80)):vec3(.02)):V==5?(p.x<-1.375?vec3(.02):L(vec3(.98,.80,.75))):vec3(.025);m.spec=.6;m.gloss=50.;}
 else if(id<4.5){c=V==3?L(vec3(.9,.7,.15)):vec3(.008);if(V==3&&length(p.xy-vec2(-.572,.168))<.015)c=vec3(.005);m.spec=2.5;m.gloss=120.;}
 else c=V==5?L(vec3(.93,.42,.45)):V==3?L(vec3(.95,.72,.1)):vec3(.10,.07,.05);
 m.c=c;return m;}`,{w:'3.7',h:'2.9',cx:'.12',cy:'.06',yaw:'.42',pitch:'.22',step:'.75',ground:'9.'});

const grid=async(name,src,w,h,cols,cells,ss,q)=>{const c=document.createElement('canvas');c.width=w*cols;c.height=h*Math.ceil(cells.length/cols);const g=c.getContext('2d');for(let i=0;i<cells.length;i++)g.drawImage(await shade(src,w,h,cells[i],ss,128),(i%cols)*w,(i/cols|0)*h);await save(c,name,q);};
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
// 0-11 run, 12-15 idle, 16 jump, 17-? duck run (8)
job('trex',()=>grid('trex.webp',TREX,400,240,5,[...range(12,i=>({V:0,T:i/12})),...range(4,i=>({V:1,T:i/4})),{V:2,T:.1},...range(8,i=>({V:3,T:i/8}))],2,.9));
job('snake',()=>grid('snake.webp',SNAKE,300,140,4,range(8,i=>({T:i/8})),2,.9));
job('birds',()=>grid('birds.webp',BIRD,240,188,8,range(48,i=>({V:i/8|0,T:(i%8)/8})),2,.88));

// ---------- Vehicles, facing -x, 1 unit = 20px, ground y=0. V: 0 car 1 suv 2 police 3 sports 4 bus 5 truck 6 fire engine 7 ladder truck. C1 paint
const CARS=MARCH(`
float poly(vec2 p,vec2 v[8]){float d=d2(vec3(p-v[0],0.)),s=1.;for(int i=0,j=7;i<8;j=i,i++){vec2 e=v[j]-v[i],w=p-v[i];vec2 b=w-e*sat(dot(w,e)/max(dot(e,e),1e-6));d=min(d,dot(b,b));bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;}return s*sqrt(d);}
float ext(float d,float z,float hw,float r){vec2 w=vec2(d+r,abs(z)-hw+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
vec2 LB[8],GH[8],WN[8];float hw,wr,wx1,wx2,wx3;bool big;
void setup(){big=V>=4;wx3=99.;
 if(V==0||V==2){hw=.80;wr=.34;wx1=-1.12;wx2=1.10;LB=vec2[8](vec2(-1.78,.24),vec2(-1.80,.70),vec2(-1.62,.86),vec2(-.85,1.0),vec2(1.35,1.06),vec2(1.72,1.0),vec2(1.80,.66),vec2(1.74,.24));GH=vec2[8](vec2(-1.0,.90),vec2(-.34,1.50),vec2(-.1,1.58),vec2(.55,1.58),vec2(.85,1.52),vec2(1.42,1.02),vec2(1.40,.90),vec2(0.,.90));}
 else if(V==1){hw=.86;wr=.40;wx1=-1.16;wx2=1.14;LB=vec2[8](vec2(-1.82,.34),vec2(-1.85,.90),vec2(-1.72,1.10),vec2(-.95,1.20),vec2(1.6,1.24),vec2(1.80,1.14),vec2(1.84,.8),vec2(1.78,.34));GH=vec2[8](vec2(-1.05,1.1),vec2(-.52,1.76),vec2(-.3,1.85),vec2(1.2,1.85),vec2(1.45,1.76),vec2(1.72,1.2),vec2(1.70,1.1),vec2(0.,1.1));}
 else if(V==3){hw=.88;wr=.36;wx1=-1.24;wx2=1.22;LB=vec2[8](vec2(-2.0,.16),vec2(-2.05,.38),vec2(-1.75,.58),vec2(-.75,.80),vec2(1.2,.92),vec2(1.88,.94),vec2(1.95,.7),vec2(1.86,.2));GH=vec2[8](vec2(-1.0,.72),vec2(-.15,1.18),vec2(.1,1.23),vec2(.38,1.22),vec2(.7,1.13),vec2(1.6,.92),vec2(1.5,.8),vec2(0.,.72));}
 else{hw=.95;wr=.42;wx1=V==4?-1.55:-1.62;wx2=V==4?1.35:1.25;if(V==7){wx3=1.95;wx2=1.05;}for(int i=0;i<8;i++){LB[i]=vec2(0.);GH[i]=vec2(0.);}}}
float bx(vec3 p,vec2 a,vec2 b,float w,float r){return box(p-vec3((a+b)*.5,0.),vec3((b-a)*.5,w),r);}
float wheels(vec3 p,float r,float w){vec3 q=vec3(p.xy,abs(p.z)-hw+.13);float d=1e3;for(int i=0;i<3;i++){float x=i==0?wx1:i==1?wx2:wx3;if(x>50.)continue;vec2 e=vec2(length(q.xy-vec2(x,wr))-r,abs(q.z)-w);d=min(d,length(max(e+.04,0.))+min(max(e.x+.04,e.y+.04),0.)-.04);}return d;}
vec2 map(vec3 p){vec2 o=vec2(1e3,0.);float d;float az=abs(p.z);
 if(!big){float tp=1.-.16*pow(abs(p.x)/1.9,4.);d=ext(poly(p.xy,LB),p.z/tp,hw-.05*smoothstep(.6,1.1,p.y)+.02*exp(-40.*(p.y-.62)*(p.y-.62)),.10);
  if(V==3){d=smin(d,length((p-vec3(1.2,.72,sign(p.z)*.66))*vec3(.55,1.2,1.))-.27,.12);d=smin(d,length((p-vec3(-1.24,.56,sign(p.z)*.66))*vec3(.6,1.3,1.))-.24,.12);}
  d=max(d,-wheels(p,wr+.07,.32));d+=.012*smoothstep(.014,.0,min(abs(p.x+.52-.1*(p.y-.6)),abs(p.x-.42)))*step(abs(p.y-.75),V==1?.45:.4)*step(.6,az);o=vec2(d*.8,1.);
  float g=ext(poly(p.xy,GH),p.z,hw-.06-.30*smoothstep(LB[3].y-.1,GH[3].y+.1,p.y),.09);o=mn(o,vec2(g*.8,2.));
  float m=ell(p-vec3(-.62,LB[3].y+.10,sign(p.z)*(hw+.06)),vec3(.09,.075,.10));o=mn(o,vec2(m,1.));
  d=box(p-vec3(0.,V==3?.2:V==1?.36:.28,0.),vec3(1.72,.07,hw-.04),.05);d=max(d,-wheels(p,wr+.06,.32));o=mn(o,vec2(d,7.));
  if(V==1){d=rc(vec3(p.xy,az),vec3(-.2,1.90,.52),vec3(1.2,1.90,.52),.025,.025);o=mn(o,vec2(d,8.));}
  if(V==2){d=box(p-vec3(.12,1.66,0.),vec3(.12,.07,.46),.05);o=mn(o,vec2(d,p.z>0.?10.:9.));}
  if(V==3){d=box(p-vec3(1.78,1.10,0.),vec3(.13,.02,.78),.02);d=min(d,box(vec3(p.xy,az)-vec3(1.74,1.0,.55),vec3(.05,.10,.02),.01));o=mn(o,vec2(d,1.));}
  float hx=LB[1].x+(V==3?.32:.12),hy=V==3?.52:LB[1].y+.02;d=ell(vec3(p.xy,az)-vec3(hx,hy,hw-.24),V==3?vec3(.20,.07,.13):vec3(.13,.10,.20));o=mn(o,vec2(d,5.));
  d=box(vec3(p.xy,az)-vec3(LB[6].x-.05,LB[5].y-.16,hw-.22),vec3(.06,.08,.18),.03);o=mn(o,vec2(d,6.));
  d=box(p-vec3(LB[0].x+.02,.42,0.),vec3(.05,V==3?.06:.10,.42),.02);o=mn(o,vec2(d,7.));}
 else if(V==4){d=bx(p,vec2(-2.45,.32),vec2(2.45,2.42),hw,.16);d=max(d,-wheels(p,wr+.07,.34));o=vec2(d,1.);d=box(p-vec3(.4,2.46,0.),vec3(1.2,.09,.6),.06);o=mn(o,vec2(d,11.));}
 else if(V==5){d=bx(p,vec2(-2.35,.42),vec2(-1.02,1.98),hw-.06,.16);d=max(d,dot(p.xy-vec2(-2.35,1.15),normalize(vec2(-1.,.28))));d=max(d,-wheels(p,wr+.07,.34));o=vec2(d*.9,1.);d=bx(p,vec2(-.92,.72),vec2(2.35,2.28),hw,.05);d+=.008*smoothstep(.3,.5,abs(fract(p.x*4.)-.5))*step(hw-.04,az);o=mn(o,vec2(d,11.));d=bx(p,vec2(-1.6,.45),vec2(2.25,.70),.55,.03);o=mn(o,vec2(d,7.));d=smin(d,bx(p,vec2(-1.7,1.9),vec2(-1.1,2.16),.6,.14),.05);o=mn(o,vec2(max(d,-p.y+1.7),1.));}
 else{d=bx(p,vec2(-2.4,.36),vec2(-1.0,2.0),hw,.12);float e=bx(p,vec2(-.95,.42),vec2(2.4,V==6?1.92:1.35),hw,.07);d=min(d,e);d=max(d,-wheels(p,wr+.07,.34));o=vec2(d*.9,1.);
  d=box(p-vec3(-1.75,2.08,0.),vec3(.14,.08,.62),.05);o=mn(o,vec2(d,abs(fract(p.z*2.2)-.5)<.25?10.:9.));
  if(V==6){vec3 q=p-vec3(.6,2.06,.35);float l=min(rc(vec3(q.x,q.y,abs(q.z)-.2),vec3(-1.4,0.,0.),vec3(1.7,0.,0.),.045,.045),max(length(vec2(fract(q.x*4.)-.5,q.y*4.))/4.-.03,max(abs(q.z)-.2,abs(q.x)-1.5)));o=mn(o,vec2(l*.8,8.));}
  else{vec3 q=p-vec3(1.9,1.55,0.);o=mn(o,vec2(bx(p,vec2(1.45,1.3),vec2(2.2,1.75),.5,.08),1.));q.xy=rot(.13)*q.xy;q.y-=.25;float l=1e3;for(int k=0;k<2;k++){float yy=float(k)*.26;l=min(l,rc(vec3(q.x,q.y-yy,abs(q.z)-.36),vec3(-4.1,0.,0.),vec3(.3,0.,0.),.045,.045));}float fx=(fract(q.x*2.8)-.5)/2.8;float s=abs(fract(q.x*1.4)-.5)*2.;l=min(l,max(rc(vec3(fx,q.y,abs(q.z)-.36),vec3(-.17,.0,0.),vec3(.17,.26,0.),.022,.022),max(q.x-.3,-q.x-4.)));l=min(l,max(length(vec2(fx,q.y))-.025,max(abs(q.z)-.36,max(q.x-.3,-q.x-4.))));o=mn(o,vec2(l*.8,8.));o=mn(o,vec2(box(q-vec3(-4.2,.16,0.),vec3(.28,.26,.42),.05),11.));}}
 if(big){float hy=V==4?.72:.80,fx=V==4?-2.43:V==5?-2.36:-2.39;d=box(vec3(p.xy,az)-vec3(fx,hy,hw-.27),vec3(.05,.10,.16),.04);o=mn(o,vec2(d,5.));d=box(vec3(p.xy,az)-vec3(V==5?2.32:2.40,.85,hw-.14),vec3(.05,.13,.08),.02);o=mn(o,vec2(d,6.));
  d=box(p-vec3(fx,.45,0.),vec3(.09,.12,hw-.03),.05);o=mn(o,vec2(d,V>5?8.:7.));d=box(vec3(p.xy,az)-vec3(fx+.02,1.5,hw+.13),vec3(.05,.17,.07),.03);o=mn(o,vec2(d,7.));}
 float t=wheels(p,wr,.13);vec3 q=vec3(p.xy,az-hw+.0);float x=abs(p.x-wx1)<abs(p.x-wx2)?wx1:wx2;if(abs(p.x-wx3)<abs(p.x-x))x=wx3;vec2 c=q.xy-vec2(x,wr);float r=length(c);t=max(t,-max(r-wr*.68,-(q.z+.05)));o=mn(o,vec2(t,3.));
 float an=atan(c.y,c.x);float n=big?8.:V==3?5.:6.;float sp=abs(fract(an/6.28318*n)-.5)/n*6.28318*r;float rim=max(abs(q.z+.05+.03*(r/wr))-.02,r-wr*.67);float hole=max(.035+.02*r/wr-sp,max(wr*.16-r,r-wr*.60));rim=max(rim,-(.0-hole)*1.);rim=max(max(abs(q.z+.05)-.03,r-wr*.68),min(-(sp-.045),0.)<0.&&r>wr*.17&&r<wr*.58?(sp-.045)*.6:-1.);o=mn(o,vec2(rim,4.));
 o=mn(o,vec2(max(r-wr*.66,abs(q.z+.13)-.02),7.));return o;}
M mat(float id,vec3 p,vec3 n){M m;m.em=vec3(0.);m.spec=.8;m.gloss=90.;m.coat=.055;vec3 paint=C1;float az=abs(p.z);
 vec3 gl=vec3(.010,.016,.02);
 if(id<1.5||(id>1.5&&id<2.5)){m.c=paint;bool glass=false;
  if(!big){if(id>1.5){float d=poly(p.xy,GH);bool side=abs(n.z)>.55;if(side)glass=d<-.075&&p.y>LB[3].y+.035&&abs(p.x-(V==3?.55:.36))>.04&&(V!=1||abs(p.x-1.12)>.04);else glass=p.y>LB[3].y+(V==3?-.03:.03)&&p.y<GH[3].y-.055&&az<hw-.32+.12*(GH[3].y-p.y)&&abs(n.x)>.3;}
   if(V==2){if(id<1.5&&p.x>-.55&&p.x<.95)m.c=L(vec3(.93));else m.c=L(vec3(.03,.045,.09));if(id>1.5)m.c=L(vec3(.93));if(id<1.5&&abs(n.z)>.6&&abs(p.y-.62)<.05)m.c=L(vec3(.05,.2,.7));}
   if(abs(n.z)>.6&&id<1.5&&abs(p.y-LB[3].y+.12)<.018&&(abs(p.x-.25)<.09||abs(p.x-1.12)<.08)&&V!=3){m.c=vec3(.5);}
   if(V==3&&id<1.5&&abs(n.z)>.4&&abs(p.x-.78)<.16&&abs(p.y-.60)<.10+.3*(p.x-.78)*.3){m.c=vec3(.01);m.coat=0.;}}
  else if(V==4){if(abs(n.z)>.6)glass=p.y>1.30&&p.y<2.08&&abs(p.x+.05)<2.25&&abs(fract(p.x*1.25+.1)-.5)<.46;else if(n.x<-.5)glass=p.y>1.05&&p.y<2.15&&az<.84;else if(n.x>.5)glass=p.y>1.4&&p.y<2.1&&az<.7;if(!glass){if(abs(p.y-1.06)<.07)m.c=L(vec3(.95));if(p.y>2.12)m.c=mix(paint,L(vec3(.95)),.85);}
    if(n.x<-.5&&p.y>2.16&&p.y<2.34&&az<.6){m.c=vec3(.01);if(fract(p.z*9.)<.6&&p.y>2.2&&p.y<2.3)m.em=vec3(1.4,.6,.05);}}
  else{bool cab=p.x<(V==5?-1.05:-1.02);if(cab){if(abs(n.z)>.6)glass=p.y>1.22&&p.y<1.82&&p.x>-2.12+(p.y-1.2)*.22&&p.x<-1.18&&(V==5||abs(p.x+1.62)>.035);else if(n.x<-.5)glass=p.y>1.14&&p.y<1.84&&az<.82;}
   if(V>=6&&!glass){if(abs(p.y-.98)<.075)m.c=L(vec3(.95,.93,.88));if(abs(p.y-.86)<.02)m.c=L(vec3(.95,.8,.15));
    if(!cab&&abs(n.z)>.6&&p.y>.5){float fx=abs(fract((p.x+.95)/.84)-.5);bool door=V==6?p.y>1.12&&p.y<1.80:p.y>1.08&&p.y<1.28;if(p.x<2.36&&door&&fx<.45){float l=fract(p.y*13.);m.c=L(vec3(.62,.64,.66))*(.55+.5*smoothstep(0.,.3,l)*smoothstep(1.,.8,l));m.spec=.9;}}
    if(n.x<-.5&&p.y>.62&&p.y<1.05&&az<.45){m.c=vec3(.03)+.5*step(.6,fract(p.y*12.));}}
   if(V==5&&n.x<-.5&&p.y>.62&&p.y<1.0&&az<.5)m.c=vec3(.02)+.08*step(.6,fract(p.y*14.));}
  if(glass){m.c=gl+.02*smoothstep(.3,.7,fbm(p*3.,2));m.coat=.11;m.gloss=200.;m.spec=1.4;}
  else m.c*=.93+.07*ns(p*4.);if(!glass&&p.y<.45)m.c*=mix(.6,1.,smoothstep(.2,.5,p.y+.1*fbm(p*9.,2)));}
 else if(id<3.5){m.c=vec3(.016)*(.7+.6*ns(p*20.));m.coat=0.;m.spec=.12;m.gloss=12.;}
 else if(id<4.5){m.c=big?vec3(.45):vec3(.52,.53,.56);m.coat=.35;m.spec=1.2;m.gloss=50.;}
 else if(id<5.5){m.c=vec3(.75,.8,.85);m.em=vec3(.75,.78,.75);m.coat=.12;}
 else if(id<6.5){m.c=L(vec3(.75,.03,.03));m.em=vec3(.35,.008,.005);}
 else if(id<7.5){m.c=vec3(.018);m.coat=.02;m.spec=.2;m.gloss=20.;}
 else if(id<8.5){m.c=vec3(.62,.64,.67);m.coat=.4;m.spec=1.2;}
 else if(id<9.5){m.c=vec3(.7,.01,.01);m.em=vec3(1.1,.03,.02);}
 else if(id<10.5){m.c=vec3(.01,.05,.8);m.em=vec3(.02,.12,1.5);}
 else{m.c=L(vec3(.90,.91,.92));m.spec=.25;m.gloss=30.;if(V==5&&abs(n.z)>.6&&abs(p.y-1.0)<.06)m.c=C1;}
 return m;}`,{w:'6.0',h:'3.2',cx:'0.',cy:'1.32',yaw:'.36',pitch:'.13',step:'.7',eps:'.004'});
const HEX=h=>[1,3,5].map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));
const CC=['#D32F2F','#1565C0','#F2C21A','#2E7D32','#6A1B9A','#EF6C00','#0097A7','#D8487E'].map(HEX);
job('cars',()=>grid('cars.webp',CARS,312,166,8,[...[0,1,4,5].flatMap(V=>CC.map(C1=>({V,C1}))),...[2,3,6,7].map(V=>({V,C1:HEX('#C4161C')}))],2,.9));

// ---------- Road strip: 1024x104 logical (y 442..546), top is ragged verge with alpha. V biome
const ROAD=`
float fb(vec2 u,float per,int n){return fbm(vec3(u.x*per,u.y*per*R.y/R.x,float(V)*7.3),per,n);}
void main(){vec2 u=gl_FragCoord.xy/R;float y=(1.-u.y)*104.;float x=u.x*1024.;
 vec3 g1,g2;if(V==0){g1=vec3(.20,.33,.08);g2=vec3(.42,.53,.18);}else if(V==1){g1=vec3(.66,.47,.28);g2=vec3(.88,.69,.44);}else if(V==2){g1=vec3(.76,.83,.93);g2=vec3(.97,.98,1.);}else if(V==3){g1=vec3(.45,.33,.13);g2=vec3(.78,.60,.27);}else if(V==4){g1=vec3(.80,.68,.47);g2=vec3(.97,.89,.70);}else{g1=vec3(.36,.24,.08);g2=vec3(.72,.42,.13);}
 bool grass=V==0||V==3||V==5;
 float big=fb(u,12.,4),fine=fb(u,256.,3),mid=fb(u,64.,4);
 vec3 gc=mix(L(g1),L(g2),sat(.5+1.6*(big-.5)+1.3*(mid-.5)));
 if(grass){float bl=fbm(vec3(u.x*512.,y*.16+3.*mid,3.),512.,2);gc*=.45+1.15*bl;}else gc*=.80+.42*fine;
 if(V==5){float lf=smoothstep(.62,.68,fb(u,180.,2));gc=mix(gc,mix(L(vec3(.80,.24,.07)),L(vec3(.95,.66,.15)),step(.5,fb(u+.37,90.,2))),lf*.9);}
 if(V==0){float fl=smoothstep(.745,.76,fb(u+.11,150.,1));gc=mix(gc,mix(vec3(.9,.85,.8),L(vec3(.98,.82,.2)),step(.5,fb(u+.2,30.,1))),fl*.8);}
 // ragged top edge
 float blade=grass?fbm(vec3(u.x*340.,0.,1.),340.,2)*9.+fbm(vec3(u.x*40.,0.,2.),40.,3)*9.:fbm(vec3(u.x*24.,0.,1.),24.,4)*14.;float top=18.-blade;float al=smoothstep(top-.5,top+.8,y);
 gc*=mix(1.25,.85,smoothstep(8.,26.,y));
 // road from ~23 to ~90
 float e1=23.+2.4*(fb(u,40.,4)-.5)*2.+(grass||V==2?2.2*(fb(u,150.,2)-.5)*2.:3.*(big-.5)),e2=91.+3.5*(fb(u+.5,34.,4)-.5)*2.;
 float ag=fbm(vec3(u.x*900.,y*1.0,5.),900.,2);float d=(y-e1)/(e2-e1);
 vec3 as=L(vec3(.335,.34,.35))*(.72+.55*ag)*(.86+.28*big+.10*(mid-.5));
 as*=1.-.20*(exp(-pow((d-.30)/.09,2.))+exp(-pow((d-.72)/.10,2.)));// tyre tracks
 float sp=ns(vec3(u.x*1024.,y*1.4,9.),1024.);as+=.10*smoothstep(.86,.97,sp);as*=1.-.4*smoothstep(.2,.06,sp);
 float cr=abs(fb(u,16.,5)-.5);as*=1.-.5*smoothstep(.0045,.001,cr)*smoothstep(.5,.6,fb(u+.3,9.,2));
 float wear=smoothstep(.30,.52,fb(u,120.,3)*.6+ag*.4+.12);
 float dash=smoothstep(0.,1.2,26.-abs(mod(x,128.)-64.))*smoothstep(0.,.8,1.7-abs(y-55.));as=mix(as,L(vec3(.93,.91,.85))*(.8+.3*ag),dash*wear);
 float ed=smoothstep(0.,.7,.9-abs(y-28.5))+smoothstep(0.,.8,1.4-abs(y-84.5));as=mix(as,L(vec3(.93,.91,.85))*(.8+.3*ag),sat(ed)*wear);
 as*=mix(.92,1.06,d);
 if(V==2){float s=smoothstep(.50,.66,fb(u,20.,5)+.22*abs(d-.5)*2.-.03);as=mix(as,L(vec3(.88,.92,.97))*(.85+.2*fine),s*.85);}
 if(V==1||V==4){float s=smoothstep(.52,.72,fb(u,18.,5)+.20*pow(abs(d-.5)*2.,2.));as=mix(as,mix(L(g1),L(g2),.6)*(.8+.4*fine),s*.75);}
 if(V==5){float lf=smoothstep(.71,.75,fb(u+.6,170.,2));as=mix(as,L(vec3(.85,.45,.10))*(.7+.6*fine),lf);}
 float inr=smoothstep(0.,1.2,y-e1)*smoothstep(0.,1.6,e2-y);
 float gv=smoothstep(4.,0.,e1-y+2.*(fine-.5))+smoothstep(6.,0.,y-e2+3.*(fine-.5));vec3 grv=mix(L(vec3(.42,.38,.32)),L(vec3(.62,.58,.5)),fine);if(V!=2)gc=mix(gc,grv,sat(gv)*.6);
 vec3 c=mix(gc,as,inr);c*=1.-.35*smoothstep(3.,0.,abs(y-e1-1.))*float(grass);
 c*=mix(.95,1.12,smoothstep(20.,104.,y));if(V==3)c*=vec3(1.12,.92,.74);if(V==5)c*=vec3(1.06,.98,.88);
 O=vec4(toS(c*2.15),1.)*al;}`;
BN.slice(0,6).forEach((b,V)=>job('road-'+b,async()=>save(await shade(ROAD,2048,208,{V},2),'road-'+b+'.webp',.86)));
