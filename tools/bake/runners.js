// Original runner characters, sprite sheets like the T-Rex: 1 unit = 50 game px, feet at y=0, facing +x.
// V: 0 run, 1 idle, 2 jump, 3 duck. T: phase of the cycle.
const IK=`
vec3 ik(vec3 h,inout vec3 e,float a,float b,float s){vec2 d=e.xy-h.xy;float l=max(length(d),1e-3);vec2 u=d/l;l=clamp(l,.35*(a+b),(a+b)*.995);e.xy=h.xy+u*l;float k=(a*a-b*b+l*l)/(2.*l),hh=sqrt(max(0.,a*a-k*k));return vec3(h.xy+u*k+s*vec2(-u.y,u.x)*hh,mix(h.z,e.z,.5));}
`;
// ---------- puppy (beagle colours) and piglet
const QUAD=pig=>MARCH(`${pig?'#define PIG':''}
#ifdef PIG
const vec4 LF=vec4(.31,.30,.12,.0),LH=vec4(.34,.32,.17,.0);const float SY=.84,HY=.86,HS=1.22;
#else
const vec4 LF=vec4(.40,.40,.13,.0),LH=vec4(.42,.42,.25,.0);const float SY=1.02,HY=1.05,HS=1.22;
#endif
vec3 Hp,Sh,J[4],K[4],A[4],To[4],hd,na,nb;float hp,ea,tw,jaw;${IK}
void leg(int i,float ph){bool f=i<2;float z=(i%2==0?1.:-1.)*(f?.13:.14);vec3 j=(f?Sh+vec3(.02,-.08,0.):Hp+vec3(-.04,-.02,0.))+vec3(0.,0.,z);float A0;vec2 t;float dn=V==3?.6:1.;
 #ifdef PIG
 float st=.28;
 #else
 float st=.40;
 #endif
 if(V==1){t=vec2(f?.02:-.06,.045);A0=f?92.:104.;}
 else if(V==2){t=f?vec2(.46,j.y-.52):vec2(-.52,j.y-.62);A0=f?150.:28.;}
 else if(ph<.38){float s=ph/.38;t=vec2(mix(st,-st,s),.045);A0=f?mix(112.,66.,s):mix(122.,56.,s*s*.5+s*.5);}
 else{float s=(ph-.38)/.62;t=vec2(mix(-st,st,smoothstep(0.,1.,s)),.045+(f?.34:.28)*dn*sin(3.1416*pow(s,.85)));A0=f?mix(66.,112.,s)-75.*sin(3.1416*s):mix(56.,122.,s)-40.*sin(3.1416*s);}
 A0=radians(A0);vec3 L=vec3(f?LF.xyz:LH.xyz);vec3 to=vec3(j.x+t.x,t.y,z*1.05);vec3 an=to+L.z*vec3(cos(A0),sin(A0),0.);
 K[i]=ik(j,an,L.x,L.y,f?-1.:1.);J[i]=j;A[i]=an;To[i]=V==2||V==1||ph>=.38?an-L.z*vec3(cos(A0),sin(A0),0.):to;To[i].y=max(To[i].y,.04);}
void setup(){float w=6.28318*T;tw=w;bool r=V==0||V==3;float b=r?.045*sin(w+.6):V==1?.010*sin(w):0.;float q=r?.055*sin(w-.7):0.;
 Hp=vec3(-.42,HY+b-q,0.);Sh=vec3(.36,SY+b+q,0.);if(V==2){Sh.y+=.10;Hp.y-=.06;}if(V==3){Hp.y-=pigv(.22,.34);Sh.y-=pigv(.28,.42);}
 if(V==1){for(int i=0;i<4;i++)leg(i,0.);}else{leg(0,fract(T+.5));leg(1,fract(T+.62));leg(2,T);leg(3,fract(T+.12));}
 na=Sh+vec3(.04,.08,0.);
 #ifdef PIG
 hd=Sh+(V==3?vec3(.52,.08+b,0.):vec3(.50,.32+b*.6,0.));hp=V==3?-.05:V==2?.22:.02+b;
 #else
 hd=Sh+(V==3?vec3(.48,.17+b,0.):vec3(.38,.53+b*.6,0.));hp=V==3?.0:V==2?.24:.04+b;
 #endif
 nb=hd+vec3(-.08,-.06,0.);ea=V==1?.05+.03*sin(w):V==2?1.0:.62+.38*sin(w+1.2);jaw=V==1?.22+.03*sin(w*2.):.34;}
vec3 hsp(vec3 p){p-=hd;p.xy=rot(-hp)*p.xy;return p/HS;}
vec2 map(vec3 p){vec2 o=vec2(1e3,0.);float d;vec3 h=hsp(p);vec3 hz=vec3(h.xy,abs(h.z));
 #ifdef PIG
 d=rc(p,Hp+vec3(.02,.05,0.),Sh+vec3(-.06,.03,0.),.36,.36);d=smin(d,ell(p-mix(Hp,Sh,.5)-vec3(0.,-.06,0.),vec3(.58,.36,.37)),.12);d=smin(d,rc(p,na,nb,.32,.24),.14);
 #else
 d=rc(p,Hp+vec3(.02,.0,0.),Sh+vec3(-.05,-.03,0.),.215,.265);d=smin(d,ell(p-Sh-vec3(.02,-.06,0.),vec3(.27,.30,.25)),.10);d=smin(d,rc(p,na,nb,.20,.145),.14);
 #endif
 for(int i=0;i<4;i++){bool f=i<2;
 #ifdef PIG
  float g=rc(p,J[i]+vec3(0.,.04,-.03*sign(J[i].z)),K[i],f?.19:.23,.10);d=smin(d,g,.10);float s=min(rc(p,K[i],A[i],.10,.068),rc(p,A[i],To[i],.068,.062));d=smin(d,s,.05);
  o=mn(o,vec2(rc(p,To[i]+vec3(.0,.01,.022),To[i]+vec3(.045,-.008,.026),.047,.036)*.9,5.));o=mn(o,vec2(rc(p,To[i]+vec3(.0,.01,-.022),To[i]+vec3(.045,-.008,-.026),.047,.036)*.9,5.));
 #else
  float g=rc(p,J[i]+vec3(0.,.06,-.03*sign(J[i].z)),K[i],f?.14:.19,.082);d=smin(d,g,.09);float s=rc(p,K[i],A[i],.082,.054);s=smin(s,rc(p,A[i],To[i],.054,.055),.03);
  for(int k=-1;k<=1;k++)s=smin(s,length(p-To[i]-vec3(.055+.012*float(1-abs(k)),.004,.034*float(k)))-.038,.03);d=smin(d,s,.05);
 #endif
 }
 #ifdef PIG
 float s=ell(h-vec3(-.02,.01,0.),vec3(.235,.215,.205));s=smin(s,rc(h,vec3(.12,-.04,0.),vec3(.35,-.065,0.),.135,.088),.08);s=smin(s,ell(hz-vec3(.02,-.10,.09),vec3(.16,.11,.09)),.07);
 s=smin(s,rc(h,vec3(.10,-.145,0.),vec3(.27,-.155,0.),.06,.04),.03);s=smin(s,length(vec3(h.x-.385,(h.yz-vec2(-.06,0.))*vec2(1.,.92)))-.0-.096,.02);s=smax(s,h.x-.415,.02);
 s=smax(s,-(length(hz-vec3(.425,-.058,.036))-.024),.012);s=smax(s,-ell(hz-vec3(.18,.055,.175),vec3(.045,.035,.03)),.03);d=smin(d,s*HS,.07);
 {vec3 q=hz-vec3(-.04,.165,.125);q.xy=rot(.30+ea*.35)*q.xy;q.yz=rot(.45)*q.yz;float w=.105*(1.-smoothstep(.0,.27,q.y))+.02;float e=max(max(abs(q.x)-w,abs(q.y-.12)-.14),abs(q.z-.02*cos(q.x*20.))-.014);d=smin(d,e*.8*HS,.04);}
 {vec3 a=Hp+vec3(-.33,.13,0.);for(int i=1;i<=11;i++){float f=float(i)/11.;vec3 b=Hp+vec3(-.33-.20*f,.13+.085*sin(f*8.5)+.05*f,.07*cos(f*8.5)-.07);d=smin(d,rc(p,a,b,.040-.014*f,.039-.014*f),.012);a=b;}}
 if(d<.05){d-=.006*(fbm(p*9.,3)-.45)+.0025*ns(p*vec3(30.,70.,70.));}
 #else
 float s=ell(h-vec3(-.02,.035,0.),vec3(.185,.170,.160));s=smin(s,rc(h,vec3(.10,-.03,0.),vec3(.295,-.045,0.),.098,.070),.06);s=smin(s,ell(hz-vec3(.25,-.055,.035),vec3(.09,.055,.045)),.03);s=smax(s,-ell(hz-vec3(.125,.062,.142),vec3(.05,.036,.035)),.03);
 {vec3 j=h-vec3(.03,-.085,0.);j.xy=rot(jaw)*j.xy;s=smin(s,rc(j,vec3(0.,-.01,0.),vec3(.235,-.012,0.),.055,.034),.018);d=smin(d,s*HS,.05);vec3 t=j-vec3(.0,.028,0.);t.z*=.55;o=mn(o,vec2(rc(t,vec3(.05,.0,0.),vec3(.25,.004,0.),.022,.02)*HS*.8,3.));if(V!=1)o=mn(o,vec2(rc(t,vec3(.25,.004,0.),vec3(.285,-.075,0.),.02,.018)*HS*.8,3.));}
 {vec3 q=hz-vec3(-.055,.135,.125);q.yz=rot(-.22-.25*sat(ea))*q.yz;q.xy=rot(ea)*q.xy;q.z+=.10*q.y*q.y;float e=ell(q-vec3(.0,-.15,.018),vec3(.105,.185,.030));o=mn(o,vec2(e*HS*.8,8.));}
 {float wg=V==1?.35*sin(tw*2.):.22*sin(tw*2.);vec3 a=Hp+vec3(-.19,.10,0.);for(int i=1;i<=6;i++){float f=float(i)/6.;vec3 b=Hp+vec3(-.19-.30*f-.10*f*f,.10+.42*f*f+.04*sin(tw-f*2.),wg*f*f*.8);d=smin(d,rc(p,a,b,.058-.022*(f-.16),.058-.022*f),.03);a=b;}}
 if(d<.05){vec3 u=p;u.xy=rot(.5)*u.xy;d-=.010*(fbm(u*vec3(20.,46.,46.),3)-.4)+.006*(fbm(p*7.,2)-.4);}
 o=mn(o,vec2(ell(h-vec3(.362,-.012,0.),vec3(.036,.032,.042))*HS,2.));
 {vec3 ax=normalize(nb-na);vec3 r=p-na;float t=dot(r,ax);float rr=length(r-ax*t);vec2 e=abs(vec2(t-length(nb-na)*.50,rr-.19))-vec2(.026,.022);o=mn(o,vec2(length(max(e,0.))+min(max(e.x,e.y),0.)-.006,6.));
 o=mn(o,vec2(ell(p-(na+ax*length(nb-na)*.50+normalize(vec3(ax.y,-ax.x,0.))*.235),vec3(.035,.045,.04)),7.));}
 #endif
 o=mn(o,vec2(d*.8,1.));
 #ifdef PIG
 o=mn(o,vec2((length(hz-vec3(.170,.052,.150))-.030)*HS,4.));
 #else
 o=mn(o,vec2((length(hz-vec3(.120,.060,.112))-.036)*HS,4.));
 #endif
 return o;}
M mat(float id,vec3 p,vec3 n){M m;m.em=vec3(0.);m.coat=0.;m.spec=.10;m.gloss=14.;vec3 h=hsp(p);vec3 hz=vec3(h.xy,abs(h.z));bool head=length(h-vec3(.08,0.,0.))<pigv(.38,.30)&&h.x>-.24;
 if(id<1.5){float f=fbm(p*6.,4),g=fbm(p*vec3(22.,40.,40.),3);
 #ifdef PIG
  vec3 c=mix(L(vec3(.84,.50,.45)),L(vec3(.92,.66,.59)),f);vec3 bq=p-mix(Hp,Sh,.5);bq.z=abs(bq.z);float bw=.10*(f-.5)+.03*sin(p.x*19.);float sp=1.-smoothstep(-.015,.015,min(min(length((bq-vec3(-.30,.16,.28))*vec3(1.,1.2,1.))-.17,length((bq-vec3(.14,.26,.18))*vec3(1.,1.1,1.))-.14),length(bq-vec3(.04,-.02,.36))-.055)+bw);c=mix(c,L(vec3(.20,.16,.16)),head?0.:sp*.92);
  if(head){c=mix(c,L(vec3(.93,.55,.52)),smoothstep(.36,.42,h.x)*.8);c=mix(c,L(vec3(.92,.52,.50)),.5*smoothstep(.10,.03,length(hz-vec3(.10,-.07,.17))));c*=mix(1.,.45,smoothstep(.05,.032,length(hz-vec3(.17,.052,.15))));c*=mix(1.,.2,smoothstep(.032,.018,length(hz-vec3(.425,-.058,.036))));c*=mix(1.,.45,smoothstep(.008,.002,abs(h.y+.128+.03*(h.x-.2)))*step(.10,h.x)*step(h.x,.36));}
  if(h.y>.2&&n.z<2.)c=mix(c,L(vec3(.90,.52,.48)),.45);c*=mix(1.,.72,smoothstep(.22,.05,p.y));c*=.82+.32*g;m.c=c;m.spec=.22;m.gloss=20.;
 #else
  vec3 wh=L(vec3(.95,.92,.86)),tn=L(vec3(.74,.46,.22)),bk=L(vec3(.11,.09,.08));float e=(f-.5)*.30;vec3 c;
  if(head){c=mix(tn,L(vec3(.60,.33,.14)),smoothstep(.10,.17,hz.z)*.8);c=mix(c,wh,smoothstep(.12,.17,h.x+e*.4-.6*smoothstep(.02,.10,h.y)*0.-hz.z*.2));c=mix(c,wh,smoothstep(.035,.015,hz.z+e*.1-.02*h.y)*step(0.,h.x));c=mix(c,wh,smoothstep(-.10,-.15,h.y+e*.3)*step(hz.z,.15));c*=mix(1.,.10,smoothstep(.050,.036,length(hz-vec3(.12,.06,.112))));c*=mix(1.,.25,smoothstep(.010,.002,abs(h.y+.088+.25*(h.x-.2)*(h.x-.2)))*step(.12,h.x)*step(h.x,.36));}
  else{float u=(p.x-Hp.x)/(Sh.x-Hp.x);float cy=mix(Hp.y,Sh.y,u);float up=(p.y-cy)+e;c=mix(wh,tn,smoothstep(-.13,-.06,up));c=mix(c,bk,smoothstep(.02,.08,up-.05*sin(u*4.))*smoothstep(1.35,1.15,u+e));c=mix(c,wh,smoothstep(1.02,1.16,u+e)*smoothstep(.22,.05,up));if(p.x<Hp.x-.17&&p.y>Hp.y){float t=length(p-Hp-vec3(-.19,.1,0.));c=mix(bk,wh,smoothstep(.28,.34,t+e*.3));}}
  c*=.62+.72*g;m.c=c;
 #endif
 }
 else if(id<2.5){m.c=L(vec3(.10,.08,.08))*(.7+.6*ns(p*90.));m.spec=1.;m.gloss=40.;m.coat=.04;}
 else if(id<3.5){m.c=L(vec3(.88,.40,.42));m.spec=.6;m.gloss=40.;}
 else if(id<4.5){m.c=L(vec3(.16,.08,.04));vec2 e=h.xy-(pigv(1.,0.)>.5?vec2(.178,.055):vec2(.128,.062));if(length(e)<.014)m.c=vec3(.004);m.spec=2.;m.gloss=120.;m.coat=.06;if(length(e-vec2(-.004,.012))<.007)m.em=vec3(1.1);}
 else if(id<5.5){m.c=L(vec3(.27,.21,.18))*(.7+.5*ns(p*vec3(20.,90.,20.)));m.spec=.4;m.gloss=30.;}
 else if(id<6.5){m.c=L(vec3(.05,.45,.42))*(.8+.3*ns(p*80.));m.spec=.3;}
 else if(id>7.5){m.c=L(vec3(.40,.21,.09))*(.6+.8*fbm(p*vec3(40.,22.,40.),3));m.spec=.12;}
 else{m.c=L(vec3(.95,.70,.22));m.spec=1.5;m.gloss=60.;m.coat=.35;}
 return m;}`.replace('vec3 Hp,Sh',`float pigv(float a,float b){return ${pig?'a':'b'};}\nvec3 Hp,Sh`),{w:'3.2',h:'2.5',cx:'.12',cy:'1.12',yaw:'-.26',pitch:'.10',step:'.75'});

// ---------- two-legged helpers. LS scales the stride, LA/LB thigh and shin
const BIPED=(LS,LA,LB)=>`${IK}
vec3 hip,Kn[2],An[2];vec2 Fd[2];float tw,ln;
void leg(int i,float ph,float zz){float z=i==0?zz:-zz;vec2 t;float pt;float S=${LS};
 if(ph<.36){float s=ph/.36,k=smoothstep(.55,1.,s);t=vec2(mix(.36,-.44,s)*S,.095+.15*k);pt=mix(.18,0.,smoothstep(0.,.25,s))-.9*k;}
 else{float s=(ph-.36)/.64;t=vec2(mix(-.44,.36,smoothstep(0.,1.,s))*S,mix(.245,.10,s)+(V==3?.20:.46)*S*sin(3.1416*pow(s,.78)));pt=mix(-.9,.18,s)-.75*sin(3.1416*s);}
 if(V==1){t=vec2(i==0?.07:-.07,.095);pt=0.;}
 if(V==2){t=i==0?vec2(.26,hip.y-.44*S):vec2(-.50*S,hip.y-.60*S);pt=i==0?-.15:-1.15;}
 vec3 a=vec3(hip.x+t.x,t.y,z);vec3 h=hip+vec3(0.,0.,z);Kn[i]=ik(h,a,${LA},${LB},1.);An[i]=a;Fd[i]=vec2(cos(pt),sin(pt));}
float shoe(vec3 p,int i,out float sole){vec3 q=p-An[i];vec2 u=Fd[i];q.xy=vec2(dot(q.xy,u),dot(q.xy,vec2(-u.y,u.x)));float d=rc(vec3(q.xy,q.z*1.1),vec3(-.035,-.022,0.),vec3(.115,-.042,0.),.056,.040);d=smin(d,rc(q,vec3(0.,.03,0.),vec3(-.005,-.02,0.),.046,.05),.03);
 sole=max(box(q-vec3(.045,-.072,0.),vec3(.135,.017,.052),.016),-1.);return max(d,-(q.y+.066));}
`;
const HUMAN=hero=>MARCH(`${hero?'#define HERO':''}
vec3 ch,nk,hd,Sd[2],El[2],Hn[2];float hp;${BIPED('1.','.47','.46')}
void setup(){float w=6.28318*T;tw=w;bool r=V==0||V==3;hip=vec3(0.,V==3?.70:1.0,0.);if(r)hip.y+=.035*sin(2.*w-1.2)-.01;if(V==2)hip.y+=.02;ln=V==0?.20:V==3?.98:V==2?.16:.02;
 float b=V==1?.008*sin(w):0.;leg(0,T,.095);leg(1,fract(T+.5),.095);vec2 u=vec2(sin(ln),cos(ln));ch=hip+vec3(u*.36,0.)+vec3(0.,b,0.);nk=hip+vec3(u*.57,0.)+vec3(0.,b,0.);
 float hl=ln*(V==3?.55:.3);hd=nk+vec3(sin(hl),cos(hl),0.)*.215+vec3(.02,0.,0.);hp=V==2?.12:V==3?-.10:-.03;
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;float a=V==1?.04+.03*sin(w):V==2?(i==0?-.9:1.15):-1.*s*cos(w)-.12;float fl=V==1?.22:1.55+(r?.35*sin(-s*cos(w)*1.2):0.);if(V==3)a+=.35;
  float tl=s*(r?.05*cos(w):0.);Sd[i]=nk+vec3(-u*.09,0.)+vec3(-tl,0.,s*.205);El[i]=Sd[i]+vec3(.285*sin(a),-.285*cos(a),s*(V==1?.05:.06));Hn[i]=El[i]+vec3(.255*sin(a+fl),-.255*cos(a+fl),-s*(V==1?.01:.06));}}
const float HS=1.16;vec3 hsp(vec3 p){p-=hd;p.xy=rot(-hp)*p.xy;return p/HS;}
vec2 map(vec3 p){vec2 o=vec2(1e3,0.);vec3 h=hsp(p),hz=vec3(h.xy,abs(h.z));
 // torso
 vec3 k=vec3(1.,1.,.70);float t=rc(p*k,hip*k+vec3(0.,.03,0.),ch*k,.118,.140);t=smin(t,rc(p*k,ch*k,nk*k-vec3(sin(ln),cos(ln),0.)*.07,.138,.105),.06);
 for(int i=0;i<2;i++){t=smin(t,length(p-Sd[i])-.078,.09);}
 // limbs
 float g=1e3,sh=1e3,sk=1e3;
 for(int i=0;i<2;i++){vec3 H=hip+vec3(0.,0.,An[i].z);float l=rc(p,H,Kn[i],.115,.068);l=smin(l,rc(p,Kn[i],An[i],.066,.040),.03);l=smin(l,rc(p,mix(Kn[i],An[i],.15)+vec3(-.025,0.,0.),mix(Kn[i],An[i],.5)+vec3(-.022,0.,0.),.052,.045),.04);
  float so;float f=shoe(p,i,so);o=mn(o,vec2(f*.85,4.));o=mn(o,vec2(so*.85,7.));
  float a=rc(p,Sd[i],El[i],.068,.047);a=smin(a,rc(p,El[i],Hn[i],.050,.032),.025);vec3 fd=normalize(Hn[i]-El[i]);float hn=rc(p,Hn[i]+fd*.02,Hn[i]+fd*.065,.040,.036);
 #ifdef HERO
  g=min(g,l);g=min(g,a);o=mn(o,vec2(hn*.9,8.));{vec3 ax=normalize(Hn[i]-El[i]),r=p-El[i];float tt=dot(r,ax);float cu=max(abs(length(r-ax*tt)-.052)-.008,abs(tt-.18)-.05);o=mn(o,vec2(cu*.9,8.));}
  {vec3 ax=normalize(An[i]-Kn[i]),r=p-Kn[i];float tt=dot(r,ax);float cu=max(abs(length(r-ax*tt)-.064)-.012,abs(tt-.36)-.08);o=mn(o,vec2(cu*.8,4.));o=mn(o,vec2(ell(p-Kn[i]-vec3(.03,0.,0.),vec3(.06,.075,.06)),8.));}
 #else
  g=min(g,min(l,smin(a,hn,.02)));vec3 e=mix(H,Kn[i],.62);float s1=rc(p,H+vec3(0.,.02,0.),e,.135,.118);vec3 ax=normalize(Kn[i]-H);s1=max(s1,dot(p-e,ax));s1-=.010*(fbm(p*vec3(14.,6.,14.),2)-.4);sh=smin(sh,s1,.03);
 #endif
 }
 #ifdef HERO
 g=smin(g,t,.05);g=smin(g,rc(p,nk,hd+vec3(-.02,-.08,0.),.070,.066),.04);
 {float s=ell(h-vec3(0.,.01,0.),vec3(.140,.168,.128));s=smin(s,rc(h,vec3(.02,-.08,0.),vec3(.075,-.115,0.),.085,.052),.04);s=smin(s,rc(h,vec3(-.10,.12,0.),vec3(.06,.165,0.),.02,.012),.03);g=smin(g,s*HS,.03);
  float v=ell(h-vec3(.035,.018,0.),vec3(.122,.045,.120));v=max(v,-(h.x-.02));o=mn(o,vec2(v*HS*.9,6.));}
 {vec2 u=vec2(sin(ln),cos(ln));vec3 r=p-hip;float y=dot(r.xy,u),x=dot(r.xy,vec2(u.y,-u.x));float bl=max(abs(length(vec2(x,r.z*.72))-.128)-.012,abs(y-.05)-.028);o=mn(o,vec2(bl*.8,8.));}
 {vec3 c0=nk+vec3(.0,.035,0.);vec3 q=p-c0;q.xy=rot(ln*.6)*q.xy;float tr=length(vec2(length(q.xz*vec2(1.,.92))-.095,q.y*.8))-.034-.008*sin(atan(q.z,q.x)*9.+q.y*40.);o=mn(o,vec2(tr*.75,9.));
  for(int m=0;m<2;m++){vec3 a=c0+vec3(-.09,.0,.02);float fm=float(m);for(int i=1;i<=7;i++){float f=float(i)/7.;float wv=V==1?.02*sin(tw-f*3.):.085*f*sin(tw*2.-f*5.+fm*.9);vec3 b=c0+(V==1?vec3(-.09-.10*f,-.42*f*(1.-.2*fm)+wv,.03+.03*fm):vec3(-.09-(.72-.16*fm)*f,.04*f-.11*fm*f+wv,.02+.10*f*sin(tw-f*3.+fm)));vec3 z=vec3(1.,1.,2.6);float e=rc(p*z,a*z,b*z,.036+.022*f,.036+.022*f);o=mn(o,vec2(e*.36,9.));a=b;}}}
 g-=.0018*smoothstep(.2,.8,ns(p*70.));o=mn(o,vec2(g*.9,1.));
 #else
 {float s=t-.012-.012*(fbm(p*vec3(9.,5.,9.),3)-.45);vec2 u=vec2(sin(ln),cos(ln));float y=dot(p.xy-hip.xy,u);s=max(s,-(y-.03));float nr=length(vec3((p-nk).xy,p.z*.8))-.115;s=max(s,-nr);for(int i=0;i<2;i++)s=max(s,-(length(p-Sd[i]-vec3(0.,0.,.03*sign(Sd[i].z)))-.085));o=mn(o,vec2(s*.8,2.));g=smin(g,t,.02);}
 sh=smin(sh,max(rc(p*k,hip*k,hip*k+vec3(sin(ln),cos(ln),0.)*.07,.140,.130),dot(p.xy-hip.xy,vec2(sin(ln),cos(ln)))-.07),.04);o=mn(o,vec2(sh*.8,3.));
 g=smin(g,rc(p,nk+vec3(-.01,-.03,0.),hd+vec3(-.025,-.08,0.),.062,.056),.05);
 {float s=ell(h,vec3(.132,.160,.120));s=smin(s,rc(hz,vec3(.02,-.085,.03),vec3(.082,-.128,.0),.062,.036),.045);s=smin(s,rc(h,vec3(.122,.018,0.),vec3(.150,-.034,0.),.012,.019),.018);s=smin(s,ell(hz-vec3(.128,-.036,.014),vec3(.015,.012,.012)),.01);s=smin(s,ell(h-vec3(.126,-.080,0.),vec3(.018,.015,.034)),.012);s=smin(s,rc(hz,vec3(.122,.045,.02),vec3(.098,.045,.075),.013,.012),.015);s=smax(s,-ell(hz-vec3(.125,.017,.048),vec3(.022,.018,.026)),.012);s=smin(s,ell(hz-vec3(-.012,-.008,.122),vec3(.028,.042,.014)),.01);g=smin(g,s*HS,.02);
  float hr=ell(h-vec3(-.022,.034,0.),vec3(.150,.160,.136));hr=smax(hr,.095-h.y-max(0.,(.045-h.x)*3.2),.02);hr-=.016*(fbm(h*vec3(28.),3)-.3);hr=max(hr,-(h.y+.10));o=mn(o,vec2(hr*HS*.7,5.));
  float bd=max(abs(ell(h-vec3(-.012,.03,0.),vec3(.150,.170,.139)))-.007,abs(h.y-.088-.12*h.x)-.020);o=mn(o,vec2(bd*HS*.8,8.));
  o=mn(o,vec2((length(hz-vec3(.098,.016,.050))-.024)*HS,6.));}
 o=mn(o,vec2(g*.9,1.));
 #endif
 return o;}
M mat(float id,vec3 p,vec3 n){M m;m.em=vec3(0.);m.coat=0.;m.spec=.14;m.gloss=18.;vec3 h=hsp(p),hz=vec3(h.xy,abs(h.z));vec2 u=vec2(sin(ln),cos(ln));vec3 r=p-hip;float y=dot(r.xy,u),x=dot(r.xy,vec2(u.y,-u.x));float f=fbm(p*8.,3);
 #ifdef HERO
 if(id<1.5){m.c=L(vec3(.10,.30,.34))*(.75+.5*f);float hex=ns(p*vec3(60.));m.c*=.75+.45*hex;m.spec=.55;m.gloss=26.;m.coat=.03;bool body=length(h)>.2&&y>.05&&y<.60&&abs(p.z)<.22;if(body&&x>0.){float v=abs(abs(p.z)-.0-(y-.20)*.45);m.c=mix(m.c,L(vec3(.96,.62,.12)),smoothstep(.020,.012,v)*step(.2,y)*step(y,.47));}if(body&&abs(abs(p.z)-.16)<.05&&y<.4)m.c*=.45;if(length(h)<.22){m.c=L(vec3(.07,.20,.24))*(.8+.4*f);if(h.y>.135&&hz.z<.03)m.c=L(vec3(.96,.62,.12));}}
 else if(id<4.5){m.c=L(vec3(.16,.17,.19))*(.7+.5*f);m.spec=.7;m.gloss=30.;m.coat=.05;}
 else if(id<6.5){m.c=L(vec3(.25,.75,.80))*.35;m.em=L(vec3(.45,.95,.95))*.55;m.spec=2.;m.gloss=90.;m.coat=.25;}
 else if(id<7.5){m.c=L(vec3(.90,.55,.12));}
 else if(id<8.5){m.c=L(vec3(.93,.58,.12))*(.8+.35*f);m.spec=.7;m.gloss=30.;m.coat=.05;}
 else{m.c=L(vec3(.92,.44,.10))*(.65+.6*fbm(p*vec3(12.,26.,12.),3));m.spec=.08;}
 #else
 if(id<1.5){vec3 sk=L(vec3(.66,.44,.31));m.c=sk*(.86+.28*f);m.spec=.32;m.gloss=22.;if(length(h)<.24){m.c=mix(m.c,L(vec3(.62,.33,.26)),.35*smoothstep(.07,.02,length(hz-vec3(.09,-.045,.075))));m.c=mix(m.c,L(vec3(.52,.24,.22)),smoothstep(.018,.010,length((h.xy-vec2(.128,-.080))*vec2(.7,1.)))*.9);m.c=mix(m.c,L(vec3(.07,.05,.04)),smoothstep(.011,.006,abs(hz.y-.050+.10*(hz.z-.05)))*step(.02,hz.z)*step(hz.z,.085)*step(.07,h.x));m.c=mix(m.c,L(vec3(.20,.13,.10)),smoothstep(.0,.05,.03-h.x-abs(h.y+.05)*.0)*smoothstep(-.02,.04,h.y)*.4);}
  for(int i=0;i<2;i++){float d=dot(p-Kn[i],normalize(An[i]-Kn[i]));if(d>.34&&length(p-An[i])<.13)m.c=L(vec3(.93))*(.75+.3*ns(p*vec3(20.,120.,20.)));}}
 else if(id<2.5){m.c=L(vec3(.10,.52,.50))*(.82+.35*f);float s=abs(p.z);if(abs(y-.30)<.030)m.c=L(vec3(.95,.95,.92));if(abs(y-.255)<.008)m.c=L(vec3(.98,.65,.15));m.c*=.9+.15*ns(p*120.);m.spec=.12;}
 else if(id<3.5){m.c=L(vec3(.09,.11,.19))*(.8+.45*f);m.spec=.15;}
 else if(id<4.5){m.c=L(vec3(.97,.52,.10))*(.85+.25*f);for(int i=0;i<2;i++){vec3 q=p-An[i];float a=dot(q.xy,Fd[i]),b=dot(q.xy,vec2(-Fd[i].y,Fd[i].x));if(length(q)<.2&&a>.0&&a<.085&&b>-.045&&abs(q.z-An[i].z*0.)<.03&&fract(a*42.)<.5)m.c=L(vec3(.97));}m.spec=.3;}
 else if(id<5.5){m.c=L(vec3(.10,.065,.045))*(.5+.9*fbm(h*45.,3));m.spec=.35;m.gloss=22.;}
 else if(id<6.5){vec2 e=vec2(h.x-.119,h.y-.016);float rr=length(hz-vec3(.119,.016,.053));m.c=L(vec3(.93,.92,.90));if(rr<.0135)m.c=L(vec3(.22,.12,.05));if(rr<.007)m.c=vec3(.004);m.spec=2.;m.gloss=120.;m.coat=.04;}
 else if(id<7.5){m.c=L(vec3(.95,.95,.93));}
 else{m.c=L(vec3(.97,.60,.12))*(.8+.35*ns(h*vec3(50.,160.,50.)));m.spec=.06;}
 #endif
 return m;}`,{w:'2.8',h:'2.5',cx:'-.02',cy:'1.12',yaw:'-.30',pitch:'.08',step:'.75'});

// ---------- running foil-balloon numbers
const NUM=two1=>MARCH(`${two1?'#define N21':''}
vec3 bs,Sd[2],El[2],Hn[2];float sq,hp;${BIPED('.74','.34','.34')}
void setup(){float w=6.28318*T;tw=w;bool r=V==0||V==3;hip=vec3(0.,V==3?.46:.73,0.);if(r)hip.y+=.03*sin(2.*w-1.2);ln=V==0?.10+.03*sin(2.*w):V==3?.16:V==2?-.06:.02*sin(w);sq=V==3?.64:V==1?1.+.008*sin(w):V==2?1.03:1.+.025*sin(2.*w-.6);bs=hip+vec3(0.,-.04,0.);
 leg(0,T,.09);leg(1,fract(T+.5),.09);
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;float a=V==1?.10:V==2?(i==0?-1.1:1.6):-1.*s*cos(w);float fl=V==1?.35:1.45;Sd[i]=bs+vec3(-.02,.50*sq,s*.13);El[i]=Sd[i]+vec3(.21*sin(a),-.21*cos(a),s*.10);Hn[i]=El[i]+vec3(.20*sin(a+fl),-.20*cos(a+fl),0.);}}
float sg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,q=p-a;return length(q-e*sat(dot(q,e)/dot(e,e)));}
float two(vec2 p,float s){p.x/=s;float a=atan(p.y-.87,p.x);float R=.255;float d=length(p-vec2(0.,.87));float arc=a>-.60&&a<2.95?abs(d-R):min(length(p-vec2(0.,.87)-R*vec2(cos(-.60),sin(-.60))),length(p-vec2(0.,.87)-R*vec2(cos(2.95),sin(2.95))));d=smin(arc,sg(p,vec2(0.,.87)+R*vec2(cos(-.60),sin(-.60)),vec2(-.24,.17)),.06);return smin(d,sg(p,vec2(-.24,.16),vec2(.27,.16)),.05)*s;}
float one(vec2 p){return smin(sg(p,vec2(0.,.16),vec2(0.,1.11)),sg(p,vec2(0.,1.10),vec2(-.17,.93)),.05);}
vec3 loc(vec3 p){p-=bs;p.xy=rot(ln)*p.xy;p.y/=sq;return p;}
vec2 map(vec3 p){vec2 o;vec3 q=loc(p);float e;
 #ifdef N21
 float a=two(q.xy+vec2(.33,0.),.92),b=one(q.xy-vec2(.36,0.));e=min(a,b);const float rr=.135;
 #else
 e=two(q.xy,1.12);const float rr=.165;
 #endif
 float d=length(vec2(e,q.z*1.05))-rr;float ed=smoothstep(.55,1.05,e/rr);
 float wr=fbm(vec3(q.xy*7.,q.z*3.),2)-.45;float cr=ns(vec3(q.xy*24.,1.));d+=ed*.016*cr-.010*wr;
 float fl=max(abs(q.z)-.006,e-rr-.018);d=min(d,fl);o=vec2(d*min(sq,.8)*.85,1.);
 for(int i=0;i<2;i++){vec3 H=hip+vec3(0.,0.,An[i].z);H.y+=.05;float l=rc(p,H,Kn[i],.074,.054);l=smin(l,rc(p,Kn[i],An[i],.053,.036),.02);l-=.005*(fbm(p*vec3(16.),2)-.4);o=mn(o,vec2(l*.9,3.));float so;float f=shoe(p,i,so);o=mn(o,vec2(f*.85,4.));o=mn(o,vec2(so*.85,7.));
  float s=rc(p,Sd[i],El[i],.042,.034);s=smin(s,rc(p,El[i],Hn[i],.034,.027),.02);o=mn(o,vec2(s*.9,3.));vec3 fd=normalize(Hn[i]-El[i]);o=mn(o,vec2(rc(p,Hn[i]+fd*.01,Hn[i]+fd*.055,.042,.040)*.9,8.));}
 return o;}
M mat(float id,vec3 p,vec3 n){M m;m.em=vec3(0.);m.coat=0.;m.spec=.14;m.gloss=18.;float f=fbm(p*8.,3);
 if(id<1.5){vec3 q=loc(p);vec3 ti=L(vec3(1.,.74,.26));
 #ifdef N21
  ti=q.x>.08?L(vec3(.36,.66,.98)):L(vec3(.96,.52,.60));
 #endif
  vec3 rd=vec3(sin(-.24)*cos(.08),-sin(.08),-cos(-.24)*cos(.08));vec3 rf=reflect(rd,n);vec3 ev=env(rf,.10);float lum=dot(ev,vec3(.33));ev=mix(ev,vec3(lum),.75);float nv=sat(dot(n,-rd));m.c=ti*.30;m.em=ev*mix(ti,vec3(1.),pow(1.-nv,5.))*.85;m.spec=2.2;m.gloss=70.;}
 else if(id<3.5){m.c=L(vec3(.13,.14,.18))*(.75+.5*f);m.spec=.2;}
 else if(id<4.5){m.c=L(${two1?'vec3(.20,.45,.90)':'vec3(.90,.28,.16)'})*(.85+.25*f);for(int i=0;i<2;i++){vec3 q=p-An[i];float a=dot(q.xy,Fd[i]),b=dot(q.xy,vec2(-Fd[i].y,Fd[i].x));if(length(q)<.2&&a>.0&&a<.085&&b>-.045&&abs(q.z-An[i].z*0.)<.03&&fract(a*42.)<.5)m.c=L(vec3(.97));}m.spec=.3;}
 else{m.c=L(vec3(.94,.94,.92))*(.85+.2*f);}
 return m;}`,{w:'2.8',h:'2.5',cx:'0.',cy:'1.12',yaw:'-.24',pitch:'.08',step:'.75'});

const POSES=[...range(12,i=>({V:0,T:i/12})),...range(4,i=>({V:1,T:i/4})),{V:2,T:.1},...range(8,i=>({V:3,T:i/8}))];
const TEST=[POSES[0],POSES[3],POSES[6],POSES[12],POSES[16],POSES[18]];
for(const [n,src,w] of [['puppy',QUAD(false),320],['piglet',QUAD(true),320],['runner',HUMAN(false),280],['hero',HUMAN(true),280],['two',NUM(false),280],['twentyone',NUM(true),280]]){
 job(n,()=>grid(n+'.webp',src,w,250,5,POSES,2,.88));job('t_'+n,()=>grid('t_'+n+'.webp',src,w,250,3,TEST,2,.9));}

// ---------- turning wheels: the same vehicles with everything but the wheels left out. One file per V, 24 steps = one full turn, on two lines (rolling to the left)
const WHEELS=CARS.replace('float an=atan(c.y,c.x);','float an=atan(c.y,c.x)-T*6.28318;')
 .replace('M m=mat(h.y,p,n);',`{float x=abs(p.x-wx1)<abs(p.x-wx2)?wx1:wx2;if(abs(p.x-wx3)<abs(p.x-x))x=wx3;vec2 c=p.xy-vec2(x,wr);if(length(c)>wr*1.03||p.z<hw-.32||h.y<2.5||(h.y>4.5&&h.y<6.5)||h.y>7.5){O=vec4(0.);return;}}M m=mat(h.y,p,n);
 if(h.y<3.5){float x=abs(p.x-wx1)<abs(p.x-wx2)?wx1:wx2;if(abs(p.x-wx3)<abs(p.x-x))x=wx3;vec2 c=p.xy-vec2(x,wr);float r=length(c)/wr,a=mod(atan(c.y,c.x)-T*6.28318,6.28318);if(n.z>.5&&r>.74&&r<.92&&(a<.9||abs(a-3.6)<.25))m.c=vec3(.72);}
 else if(h.y<4.5)m.c*=1.35;`);
const wheelJob=(name,vs,fr)=>async()=>{const c=document.createElement('canvas');const co=Math.min(fr,12),rw=Math.ceil(fr/12);c.width=312*co;c.height=66*rw*vs.length;const g=c.getContext('2d');
 for(let r=0;r<vs.length;r++)for(let i=0;i<fr;i++){const t=document.createElement('canvas');t.width=312;t.height=66;const k=t.getContext('2d');
  for(let s=0;s<3;s++){k.globalAlpha=1/(s+1);k.drawImage(await shade(WHEELS,312,166,{V:vs[r],T:(i+(s-1)*.35)/24},2,166),0,-100);}g.drawImage(t,i%12*312,(r*rw+Math.floor(i/12))*66);}
 await save(c,name,.88);};
for(const v of range(8,i=>i))job('wheels-'+v,wheelJob('wheels-'+v+'.webp',[v],24));job('t_wheels',wheelJob('t_wheels.webp',[0,3,5],3));
