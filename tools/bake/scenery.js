// V: 0 meadow 1 desert 2 snow 3 sunset 4 ocean 5 autumn 6 night(sky only)
const PAL=`
vec3 sunD(){return V==3?normalize(vec3(.35,.16,.62)):V==5?normalize(vec3(-.75,.38,-.3)):V==1?normalize(vec3(-.7,.5,-.35)):normalize(vec3(-.62,.5,-.42));}
vec3 sunC(){return V==3?vec3(3.6,1.35,.45):V==5?vec3(3.3,2.1,1.1):V==1?vec3(3.4,2.5,1.6):V==2?vec3(2.7,2.5,2.4):vec3(3.,2.7,2.2);}
vec3 zen(){return V==0?vec3(.07,.21,.56):V==1?vec3(.12,.29,.6):V==2?vec3(.17,.34,.63):V==3?vec3(.09,.09,.27):V==4?vec3(.03,.2,.58):V==5?vec3(.13,.26,.52):vec3(.004,.008,.03);}
vec3 hor(){return V==0?vec3(.52,.75,.95):V==1?vec3(.95,.78,.58):V==2?vec3(.72,.83,.95):V==3?vec3(1.5,.52,.17):V==4?vec3(.45,.78,.95):V==5?vec3(.98,.76,.52):vec3(.03,.05,.11);}
vec3 haze(){return V==0?vec3(.42,.6,.8):V==1?vec3(.88,.62,.42):V==2?vec3(.62,.74,.9):V==3?vec3(.85,.32,.2):V==4?vec3(.42,.68,.86):vec3(.8,.6,.45);}
`;
const SKY=PAL+`
const float P=8.;
float dens(vec3 p){float base=V==1?.60:V==2?.45:V==3?.51:V==4?.54:V==5?.55:V==6?.6:.515;
 vec3 q=vec3(p.x*1.,p.y*1.5,p.z*.8);float n=fbm(q,P,3);float d=n-base*.875;float hh=(p.y-1.25)/1.1;
 d-=.28*hh*hh*step(0.,hh)+.8*max(0.,-hh);d-=.22*max(0.,.12-hh)*8.*.2;
 if(d<-.12)return 0.;
 d+=(fbm(q*6.+3.,P*6.,4)-.47)*.34;return sat(d*7.);}
void main(){vec2 uv=gl_FragCoord.xy/R;float x=uv.x*P;float y=uv.y;
 vec3 col=mix(hor(),zen(),pow(sat(y*1.02),V==3?.62:.55));
 float sx=V==3?.62:.27, sy=V==3?.17:.8;float dx=abs(uv.x-sx);dx=min(dx,1.-dx);vec2 dv=vec2(dx*R.x/R.y,y-sy);float r=length(dv);
 if(V!=6){col+=sunC()*(.12*exp(-r*4.5)+.35*exp(-r*22.));if(V==3)col+=sunC()*smoothstep(.052,.047,r)*2.2;else col+=sunC()*smoothstep(.034,.03,r)*3.;}
 else{ // stars and moon
  for(int k=0;k<4;k++){float g=R.y/(5.+float(k)*5.);vec2 c=gl_FragCoord.xy/g*(1.+0.*g);c=gl_FragCoord.xy/(4.+float(k)*4.)/ (R.y/912.);vec2 id=floor(c);float h=h1(vec3(id,float(k)+3.));if(h>.988){vec2 o=vec2(h1(vec3(id,11.)),h1(vec3(id,12.)))*.6+.2;float m=pow(h1(vec3(id,13.)),3.);float d=length(c-id-o);col+=mix(vec3(.7,.8,1.),vec3(1.,.85,.65),h1(vec3(id,14.)))*m*exp(-d*d*26.)*1.6;}}
  float b=y-.35-.35*sin(uv.x*6.2831+1.);float mw=exp(-b*b*22.)*fbm(vec3(uv.x*P*2.,y*6.,5.),P*2.,6);mw*=smoothstep(.3,.62,fbm(vec3(uv.x*P*3.,y*9.,8.),P*3.,5));col+=vec3(.16,.17,.3)*mw*.9;
  vec2 mv=vec2((uv.x-.33)*R.x/R.y,y-.74);float mr=length(mv);float mR=.062;col+=vec3(.25,.33,.5)*(.5*exp(-mr*7.)+.25*exp(-mr*2.6));
  if(mr<mR+.002){vec2 q=mv/mR;float z=sqrt(max(0.,1.-dot(q,q)));vec3 n=vec3(q,z);float f=fbm(n*2.2+4.,6);float cr=fbm(n*7.+1.,4);float lit=pow(sat(dot(n,normalize(vec3(-.35,.25,.9)))),.6);vec3 mc=vec3(1.,.97,.9)*(.55+.75*smoothstep(.35,.62,f)+.35*(cr-.5))*lit*1.25;col=mix(col,mc,smoothstep(mR+.002,mR-.002,mr));}
 }
 // volumetric clouds in a slab, orthographic in x so the picture tiles
 float slope=max(y,.004)*.98;vec3 sd=V==6?normalize(vec3(-.4,.7,.3)):V==3?normalize(vec3(.1,-.05,.9)):sunD();vec3 sc=V==6?vec3(.26,.32,.48):sunC();
 float z0=1.15/slope,z1=2.45/slope;z0=max(z0,1.);if(y>.02){z1=min(z1,z0+9.);const int N=110;float dz=(z1-z0)/float(N);float jit=h1(vec3(gl_FragCoord.xy,1.));float tr=1.;vec3 acc=vec3(0.);
  for(int i=0;i<N;i++){float z=z0+(float(i)+jit)*dz;vec3 p=vec3(x+z*.0,slope*z,z);float d=dens(p);if(d>.003){float s=0.;for(int j=1;j<=6;j++){float l=float(j)*float(j)*.022;s+=dens(p+sd*l)*(.022*float(2*j-1));}
    float be=exp(-s*7.)*.8+exp(-s*1.8)*.28;be*=1.-.45*exp(-d*3.);
    float hh=sat((p.y-1.15)/1.);vec3 amb=mix(haze()*.5+zen()*.35,vec3(.75)*hor()+zen()*.6,hh)*(V==6?.35:V==3?.42:.75);
    float ph=V==3?1.+2.2*exp(-r*3.):1.;vec3 c=sc*be*.62*ph+amb;float fog=1.-exp(-z*.035);c=mix(c,hor()*.95,fog);
    float a=1.-exp(-d*dz*(V==2?6.:11.));acc+=tr*a*c;tr*=1.-a;if(tr<.01)break;}}
  float fade=smoothstep(.02,.16,y);col=mix(col,col*tr+acc,fade);}
 // high cirrus
 float ci=fbm(vec3(x*1.,y*9.+fbm(vec3(x*2.,y*4.,2.),P*2.,3)*3.,7.),P,6);ci=smoothstep(.5,.85,ci)*smoothstep(.25,.7,y)*(V==6?.05:.32);col=mix(col,sc*.42+hor()*.2,ci*(V==3?.8:.6));
 O=vec4(toS(col*(V==6?1.6:.82)),1.);O.rgb+=(h1(vec3(gl_FragCoord.xy,9.))-.5)/255.;}
`;
// far mountains (T=0) and nearer hills (T=1); 16 units wide, tileable
const LANDF=PAL+`
float P;
float ridge(vec3 p,float per,int n){float a=.5,s=0.,w=1.;for(int i=0;i<n;i++){float v=1.-abs(ns(p,per)*2.-1.);v*=v;v*=w;w=sat(v*1.9);s+=a*v;p=p*2.+vec3(0.,7.7,3.3);per*=2.;a*=.5;}return s;}
float trees(vec2 p,float per,float f,out float id){float best=0.;id=0.;vec2 q=p*f;vec2 c=floor(q);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=c+vec2(i,j);vec3 hk=vec3(mod(g.x,per*f),g.y,21.);float a=h1(hk),b=h1(hk+7.),e=h1(hk+13.);vec2 o=g+.15+.7*vec2(a,b);float d=length(q-o);float r=.45+.35*e;float hh=(V==5||V==4||V==3||V==0&&e>.62)?sqrt(max(0.,1.-d*d/(r*r)))*.8*(.6+.5*e):max(0.,1.-d/r)*1.65*(.55+.65*e);if(hh>best){best=hh;id=a;}}return best/f;}
float mask(vec2 p){return smoothstep(.46,.56,fbm(vec3(p.x*1.,p.y*1.3,31.),P,4)+(V==0?.03:V==5?.09:V==2?.05:V==1?-.4:V==3?-.02:V==4?.06:0.));}
float land(vec2 p,bool det,out float id,out float tr){id=0.;tr=0.;float h;
 if(T<.5){
  if(V==1){float m=fbm(vec3(p.x*.5,p.y*.6,3.),P*.5,5);float b=smoothstep(.47,.60,m);h=b*1.+smoothstep(.62,.68,m)*.55;h+=.13*fbm(vec3(p*4.,1.),P*4.,5)+.10*m;float st=h*9.;h=mix(h,(floor(st)+smoothstep(.35,.8,fract(st)))/9.,.5*b);h+=(1.-b)*.25*smoothstep(.3,.47,m);h*=1.15;}
  else if(V==4){float m=fbm(vec3(p.x*.5,p.y*.5,5.),P*.5,3);h=smoothstep(.52,.72,m)*(.35+1.5*ridge(vec3(p.x*1.,p.y*1.,3.),P,det?9:6))-.02;}
  else {float w=fbm(vec3(p.x*1.,p.y,9.),P,2)-.5;float r=ridge(vec3(p.x*.5,(p.y+w*.5)*.5,V==5?8.:2.),P*.5,det?10:7);float e=fbm(vec3(p*.5,40.),P*.5,3);h=r*(V==5?1.25:2.15)*(.35+1.2*e)+.1*fbm(vec3(p*3.,4.),P*3.,4);if(V==5)h*=.85;}
  h*=smoothstep(4.,7.,p.y);
 }else{
  float a=V==1?.55:V==4?.36:.62;h=a*fbm(vec3(p.x*.5,p.y*.6,13.),P*.5,4)+.12*fbm(vec3(p.x*2.,p.y*2.,15.),P*2.,4)-.12;
  if(V==1){float w=fbm(vec3(p.x*1.,p.y*1.5,2.),P,3);float s=p.y*2.6+w*3.2;float f=fract(s);h=.33*fbm(vec3(p.x*.5,p.y*.6,13.),P*.5,2)+.13*(f<.72?smoothstep(0.,.72,f):smoothstep(1.,.72,f))+.012*sin((p.y*3.+p.x*.6)*20.+w*30.)*.12;}
  h=mix(h,.02+.03*h,smoothstep(3.1,1.9,p.y));
  if(V==4)h=mix(h,h-.24,smoothstep(3.,2.6,p.y));
  float m=mask(p)*smoothstep(2.4,3.1,p.y);if(m>.01&&V!=1){float t=trees(p,P,V==5||V==3?11.:13.,id);tr=sat(t*13.)*m;h+=t*m*.95;if(det)h+=tr*.012*(ns(vec3(p*90.,1.),P*90.)-.5);}
 }return h;}

void main(){P=16.;vec2 uv=gl_FragCoord.xy/R;float id,tr;vec2 z=T<.5?vec2(4.,13.2):vec2(1.3,8.2);float h=land(vec2(uv.x*P,mix(z.x,z.y,uv.y)),true,id,tr);O=vec4(h,id,tr,1.);}
`;
const LAND=PAL+`float P;
uniform sampler2D F;
#define FR vec2(4096.,2048.)
vec2 zr(){return T<.5?vec2(4.,13.2):vec2(1.3,8.2);}
vec4 fl(vec2 p){vec2 z=zr();vec2 q=vec2(p.x/P,(p.y-z.x)/(z.y-z.x))*FR-.5;vec2 i=floor(q),f=q-i;ivec2 a=ivec2(i);
 #define G(X,Y) texelFetch(F,ivec2((a.x+X+8192)&4095,clamp(a.y+Y,0,2047)),0)
 return mix(mix(G(0,0),G(1,0),f.x),mix(G(0,1),G(1,1),f.x),f.y);}
float lf(vec2 p){return fl(p).x;}
float land(vec2 p,bool d,out float id,out float tr){vec4 v=fl(p);id=v.y;tr=v.z;return v.x;}
void main(){P=16.;vec2 uv=gl_FragCoord.xy/R;float x=uv.x*P;float asp=R.y/R.x*P;float yy=uv.y*asp; // units at z0
 float Z0=T<.5?8.:4.5,zA=T<.5?4.:1.3,zB=T<.5?13.:8.;float hz=T<.5?.42:.62,cam=T<.5?.35:.5;float sl=(yy-hz)/Z0;
 float z=zA,pz=z;bool hit=false;const int N=1100;float dz=(zB-zA)/float(N);
 bool sea=V==4;float idd,tt;
 for(int i=0;i<N;i++){float y=cam+sl*z;if(y>3.4)break;if(lf(vec2(x,z))>y){hit=true;break;}pz=z;z+=dz;}
 if(hit){for(int i=0;i<9;i++){float m=(pz+z)*.5;if(lf(vec2(x,m))>cam+sl*m)z=m;else pz=m;}}
 float seaZ=sl<0.?-cam/sl:1e5;bool wat=sea&&seaZ>zA&&seaZ<(hit?z:1e4);if(wat){z=seaZ;}
 if(!hit&&!wat){O=vec4(0.);return;}
 vec3 sd=sunD(),sc=sunC();vec3 c;vec3 sky=zen()*1.1+hor()*.35;
 if(wat){vec2 p=vec2(x,z);float e=.004;float k=30.;vec3 wp=vec3(x*8.,z*22.,1.);float w1=fbm(wp,P*8.,5),w2=fbm(wp+vec3(.12,0.,0.),P*8.,5),w3=fbm(wp+vec3(0.,.25,0.),P*8.,5);vec3 n=normalize(vec3((w1-w2)*1.8,1.,(w1-w3)*1.6));vec3 rd=normalize(vec3(0.,sl,1.));vec3 rr=reflect(rd,n);float fr=.04+.96*pow(1.-sat(dot(n,-rd)),5.);
  float dep=T<.5?1.:sat((-lf(p))*7.);vec3 deep=vec3(.005,.07,.16),sh=vec3(.03,.42,.42);c=mix(sh,deep,dep)*1.0;c=mix(c,mix(hor(),zen(),sat(rr.y*1.6)),fr*.7);float sp=pow(sat(dot(rr,normalize(vec3(-.15,.35,.9)))),120.);c+=sc*sp*1.2;
  if(T>.5){float f=smoothstep(.045,.0,-lf(p)-.02*w1);c=mix(c,vec3(.95),f*smoothstep(.35,.6,fbm(vec3(x*20.,z*30.,3.),P*20.,4))*.9);}
 }else{vec2 p=vec2(x,z);float id,tr;float e=T<.5?.006:.0035;float h0=land(p,true,id,tr);float a,b;float hx=land(p+vec2(e,0.),true,a,b),hz2=land(p+vec2(0.,e),true,a,b);vec3 n=normalize(vec3(h0-hx,e,h0-hz2));
  // broad normal for shaping, soft shadow
  float sh=1.;vec3 q=vec3(x,h0+.004,z);float st=T<.5?.012:.008;for(int i=1;i<60;i++){float t=st*float(i)*(1.+float(i)*.03);vec3 s=q+sd*t;float d=s.y-lf(s.xz);sh=min(sh,.5+.5*d/(t*.10+.002));if(sh<0.)break;}sh=sat(sh);sh=sh*sh*(3.-2.*sh);
  float ao=0.;for(int i=1;i<=5;i++){float r=(T<.5?.05:.02)*float(i);ao+=sat((lf(p+vec2(r,0.))+lf(p-vec2(r,0.))+lf(p+vec2(0.,r))+lf(p-vec2(0.,r))-4.*h0)/(r*4.));}ao=1./(1.+ao*.55);
  float f1=fbm(vec3(p*6.,2.),P*6.,6),f2=fbm(vec3(p*30.,5.),P*30.,4);float slp=n.y;
  if(T<.5){
   if(V==1){float s=fbm(vec3(h0*22.+f1*1.5,p*.5),0.,4);c=mix(L(vec3(.62,.30,.19)),L(vec3(.88,.62,.42)),s*1.2-.1);c=mix(c,L(vec3(.45,.2,.14)),smoothstep(.6,.75,fract(h0*7.+f1*.6))*.5);c=mix(c,L(vec3(.83,.64,.43)),smoothstep(.75,.95,slp));}
   else{vec3 rock=mix(L(vec3(.36,.35,.36)),L(vec3(.58,.55,.52)),f1);rock*=.75+.5*f2;vec3 veg=V==5?mix(L(vec3(.62,.36,.13)),L(vec3(.45,.42,.18)),f1*1.4-.2):V==4?mix(L(vec3(.14,.34,.13)),L(vec3(.32,.5,.2)),f2):V==3?L(vec3(.25,.26,.16)):mix(L(vec3(.16,.30,.12)),L(vec3(.36,.47,.2)),f1*f2*2.6);
    if(V!=2)veg*=.6+.8*f2;
    float tl=V==5?1.6:V==4?1.5:.78;c=mix(rock,veg,smoothstep(.35,.7,slp+.35*(tl-h0-(f1-.5)*.6)));if(V==3)c=mix(rock*.8,veg,.3);
    float sn=V==2?smoothstep(.28,.5,slp+(f1-.5)*.4):V==0||V==3?smoothstep(.32,.55,slp+(f1-.5)*.5)*smoothstep(.72,1.02,h0+(f1-.5)*.7):0.;c=mix(c,vec3(.86,.9,.96),sn);if(V==4)c=mix(c,L(vec3(.85,.75,.55)),smoothstep(.05,.02,h0));}
  }else{
   vec3 gr=V==0?mix(L(vec3(.25,.42,.11)),L(vec3(.52,.62,.22)),f1*1.3-.1):V==1?mix(L(vec3(.82,.55,.32)),L(vec3(.93,.72,.47)),f1):V==2?vec3(.84,.88,.95):V==3?mix(L(vec3(.4,.34,.14)),L(vec3(.58,.45,.2)),f1):V==4?mix(L(vec3(.25,.45,.14)),L(vec3(.45,.58,.22)),f1):mix(L(vec3(.58,.48,.18)),L(vec3(.72,.55,.24)),f1);
   gr*=V==2||V==1?.95+.1*f2:.55+.9*f2;
   if(V==4)gr=mix(L(vec3(.93,.84,.66))*(.9+.2*f2),gr,smoothstep(.03,.06,h0));
   vec3 tc=V==2?mix(L(vec3(.10,.17,.14)),vec3(.85,.9,.97),smoothstep(.35,.8,slp*.55+f2*.75)):V==5?(id<.3?L(vec3(.78,.26,.09)):id<.6?L(vec3(.88,.52,.12)):id<.82?L(vec3(.85,.66,.2)):L(vec3(.32,.38,.14))):V==3?mix(L(vec3(.18,.2,.08)),L(vec3(.33,.27,.1)),id):V==4?mix(L(vec3(.12,.32,.1)),L(vec3(.3,.48,.15)),id):mix(L(vec3(.09,.21,.08)),L(vec3(.24,.37,.12)),id);
   if(V!=2)tc*=.6+.8*f2;c=mix(gr,tc,smoothstep(.05,.3,tr));if(tr>.05)ao*=.35+.65*sat(tr*1.3);}
  float dif=sat(dot(n,sd));if(V==3)dif=dif*.8+.25*pow(sat(1.-n.y*.6),2.);
  float amb=.5+.5*n.y;c*=sc*dif*sh*.95+sky*amb*ao*.62+haze()*.16*sat(.5-n.z*.5)*ao;
 }
 float k=T<.5?(V==1||V==4?.13:.17):.055;float fog=1.-exp(-(z-zA)*k);if(T<.5)fog=sat(fog+.35*exp(-max(0.,cam+sl*z)*3.5)*(sea?0.4:1.));if(V==3)fog=sat(fog*1.05+(T<.5?.1:.0));
 vec3 hc=haze();if(V==3){float dx=abs(uv.x-.5);hc=mix(vec3(.38,.16,.2),vec3(.95,.36,.16),.5);}
 c=mix(c,hc,fog);O=vec4(toS(c*.95),1.);}
`;
const BN=['meadow','desert','snow','sunset','ocean','autumn','night'];
BN.forEach((b,V)=>{job('sky-'+b,async()=>save(await shade(SKY,2048,456,{V},2),'sky-'+b+'.webp',.86));
 if(V<6){job('far-'+b,async()=>{field(LANDF,4096,2048,{V,T:0});await save(await shade(LAND,2560,400,{V,T:0},2,128),'far-'+b+'.webp',.82);});job('hills-'+b,async()=>{field(LANDF,4096,2048,{V,T:1});await save(await shade(LAND,2560,300,{V,T:1},2,128),'hills-'+b+'.webp',.82);});}});
