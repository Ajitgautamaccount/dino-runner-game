// Procedural trees: a tiny software rasteriser (z-buffer + light volume) grown from a seeded RNG.
// Units are final pixels; origin is the foot of the trunk, y up, z towards the viewer.
const TW=360,TH=440,TS=2,TSUN=(()=>{const v=[-.5,.74,.5],l=Math.hypot(...v);return v.map(a=>a/l);})();
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));
const mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const vh=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return(vh(i,j)*(1-u)+vh(i+1,j)*u)*(1-v)+(vh(i,j+1)*(1-u)+vh(i+1,j+1)*u)*v;};
const nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l];};
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cl=x=>x<0?0:x>1?1:x;
class Plant{
 constructor(seed,sun=[3,2.7,2.2],sky=[.42,.58,.85]){this.s=seed;this.sun=sun;this.sky=sky;this.W=TW*TS;this.H=TH*TS;this.z=new Float32Array(this.W*this.H).fill(-1e9);this.c=new Float32Array(this.W*this.H*3);this.tubes=[];this.leaves=[];
  this.G=8;this.gx=56;this.gy=60;this.gz=56;this.d=new Float32Array(this.gx*this.gy*this.gz);}
 r(){this.s=(this.s+0x6D2B79F5)|0;let t=Math.imul(this.s^this.s>>>15,1|this.s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
 rr(a,b){return a+(b-a)*this.r();}
 dir(){const u=this.rr(-1,1),a=this.r()*6.2832,q=Math.sqrt(1-u*u);return[q*Math.cos(a),u,q*Math.sin(a)];}
 idx(p){const x=p[0]/this.G+this.gx/2|0,y=p[1]/this.G+2|0,z=p[2]/this.G+this.gz/2|0;return x<0||y<0||z<0||x>=this.gx||y>=this.gy||z>=this.gz?-1:x+this.gx*(y+this.gy*z);}
 // path = [[x,y,z,r],...]; col(a,s,n) gives the linear colour from angle, length and normal
 tube(path,col){this.tubes.push({path,col});}
 leaf(p,d,len,w,col,n,dens=1){this.leaves.push({p,d,len,w,col,n});const i=this.idx([p[0]+d[0]*len/2,p[1]+d[1]*len/2,p[2]+d[2]*len/2]);if(i>=0)this.d[i]+=len*w*dens;}
 march(p,L){let t=0;for(let k=1;k<=14;k++){const i=this.idx([p[0]+L[0]*this.G*k,p[1]+L[1]*this.G*k,p[2]+L[2]*this.G*k]);if(i>=0)t+=this.d[i];}return t;}
 light(p,n,wrap,trans){const j=[p[0]+this.rr(-4,4),p[1]+this.rr(-4,4),p[2]+this.rr(-4,4)];const T=Math.exp(-this.march(j,TSUN)*this.k),A=Math.exp(-this.march(j,[0,1,0])*this.k*.55),F=Math.exp(-this.march(j,[0,.15,1])*this.k*.5);
  const nl=dot3(n,TSUN),df=cl((nl+wrap)/(1+wrap)),b=cl(-nl)*trans;const am=(.35+.65*(n[1]*.5+.5))*(.12+.6*A+.28*F);return[0,1,2].map(i=>this.sun[i]*(df+b*(i==1?1:i==0?.8:.3))*T*.62+this.sky[i]*am*.75);}
 put(x,y,z,c){const X=x|0,Y=y|0;if(X<0||Y<0||X>=this.W||Y>=this.H)return;const i=X+Y*this.W;if(z<=this.z[i])return;this.z[i]=z;this.c[i*3]=c[0];this.c[i*3+1]=c[1];this.c[i*3+2]=c[2];}
 render(k=this.kk||.0055){this.k=k;const S=TS,ox=this.W/2,oy=this.H-6*S;
  for(const {path,col} of this.tubes){let s=0;const tn=path.map((p,i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l];});for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1,n=Math.max(1,Math.ceil((l+a[3]*1.2)*S*1.6));let P;
    let li=null;for(let j=0;j<n;j++){const t=j/n;{const p=tn[i][0]+(tn[i+1][0]-tn[i][0])*t,q=tn[i][1]+(tn[i+1][1]-tn[i][1])*t,l2=Math.hypot(p,q)||1;P=[q/l2,-p/l2];}const x=a[0]+dx*t,y=a[1]+dy*t,z=a[2]+dz*t,r=Math.max(.35,a[3]+(b[3]-a[3])*t),m=Math.ceil(r*S*2.2);
     for(let q=-m;q<=m;q++){const u=q/m,nz=Math.sqrt(1-u*u),nn=nrm([P[0]*u,P[1]*u+.0,nz]);const c=col(Math.asin(u),s+l*t,nn,r);
      if(!li||q%6==0)li=this.light([x+nn[0]*(r+5),y+nn[1]*(r+5),z+nn[2]*(r+5)],nn,.12,0);
      this.put(ox+(x+P[0]*u*r)*S,oy-(y+P[1]*u*r)*S,z+nz*r,[c[0]*li[0],c[1]*li[1],c[2]*li[2]]);}}s+=l;}}
  for(const f of this.leaves){const li=this.light(f.p,f.n,.35,.45),c=[f.col[0]*li[0],f.col[1]*li[1],f.col[2]*li[2]];const n=Math.max(1,Math.ceil(f.len*S*1.1));
   for(let j=0;j<=n;j++){const t=j/n,w=f.w*Math.sin(Math.PI*(.12+.88*t))*S,x=ox+(f.p[0]+f.d[0]*f.len*t)*S,y=oy-(f.p[1]+f.d[1]*f.len*t)*S,z=f.p[2]+f.d[2]*f.len*t;const m=Math.max(.5,w);for(let v=-m;v<=m;v++)for(let u=-m;u<=m;u++)if(u*u+v*v<=m*m+.3)this.put(x+u,y+v,z,c);}}
  const o=document.createElement('canvas');o.width=this.W;o.height=this.H;const g=o.getContext('2d'),im=g.createImageData(this.W,this.H),D=im.data;const T=x=>{x=cl(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14));return 255*Math.pow(x,1/2.2);};
  for(let i=0;i<this.z.length;i++)if(this.z[i]>-1e8){const Y=.25*this.c[i*3]+.65*this.c[i*3+1]+.1*this.c[i*3+2];for(let e=0;e<3;e++)D[i*4+e]=T((this.c[i*3+e]*.8+Y*.2)*.82);D[i*4+3]=255;}g.putImageData(im,0,0);return o;}
 // --- building blocks
 path(p,d,len,r0,r1,wob=.12,up=.05,n=8){const o=[[...p,r0]];let q=[...p];d=nrm(d);for(let i=1;i<=n;i++){const w=this.dir();d=nrm([d[0]+w[0]*wob,d[1]+w[1]*wob+up,d[2]+w[2]*wob]);q=q.map((v,j)=>v+d[j]*len/n);o.push([...q,r0+(r1-r0)*i/n]);}o.d=d;return o;}
 bark(a,b,rough=1){const K=this.r()*99|0;return(t,s,nn,r)=>{const q=t*Math.max(1.6,Math.min(6,r*.42)),f=1-Math.abs(vn(q*1.6+K,s*.075+vn(q,s*.2)*.6)*2-1),g=vn(q*4+K,s*.35),h=vn(q*.5+K,s*.03);return mixc(a,b,cl((Math.pow(1-f,.7)*.75+g*.4-.12)*rough*(.7+.6*h)));};}
 clump(c,R,n,cols,o={}){const {fl=.72,ls=4.2,lw=1.25,hang=0,crown=null}=o;for(let i=0;i<n;i++){const v=this.dir(),q=R*Math.pow(this.r(),.42),p=[c[0]+v[0]*q,c[1]+v[1]*q*fl,c[2]+v[2]*q];let nn=v;if(crown){const e=nrm([p[0]-crown[0],p[1]-crown[1],p[2]-crown[2]]);nn=nrm([v[0]+e[0]*.7,v[1]+e[1]*.7,v[2]+e[2]*.7]);}const w=this.dir();nn=nrm([nn[0]+w[0]*.45,nn[1]+w[1]*.45,nn[2]+w[2]*.45]);
   const d=nrm([this.rr(-1,1),this.rr(-1,.7)-hang,this.rr(-1,1)]);const t=this.r();this.leaf(p,d,ls*this.rr(.7,1.2),lw*this.rr(.8,1.2),mixc(mixc(cols[0],cols[1],t),cols[2]||cols[1],this.r()<.18?.8:0),nn);}}
}
function broad(P,o){const {h=90,r=13,cy=250,rx=130,ry=112,n=70,clR=27,nl=620,cols,bark,fl=.7,hang=0,ls=3.3,lw=1,lean=0,droop=0}=o;
 const top=cy+ry*.55,tr=[];for(let i=0;i<=14;i++){const t=i/14,y=-6+(top+6)*t;tr.push([lean*t*t+Math.sin(t*5+P.s)*4*t,y,Math.cos(t*4)*4*t,i==0?r*1.7:i==1?r*1.18:y<h?r:Math.max(1,r*(1-(y-h)/(top-h))*.85)]);}P.tube(tr,bark);
 const at=y=>{const u=cl((y+6)/(top+6))*14,i=Math.min(13,u|0),f=u-i;return tr[i].map((v,e)=>v+(tr[i+1][e]-v)*f);};const C=[lean*.8,cy-ry*.35,0];
 for(let i=0;i<n;i++){const u=1-2*(i+.5)/n,az=i*2.39996+P.rr(-.3,.3),q=Math.sqrt(1-u*u),m=i%4==0?P.rr(.3,.6):P.rr(.74,1.02),low=u<0?.62:1;
  const c=[C[0]+Math.cos(az)*q*rx*m,cy+u*ry*m*low-droop*q*q*20,Math.sin(az)*q*rx*.8*m];const hd=Math.hypot(c[0]-C[0],c[2]);const b=at(Math.max(h*.8,Math.min(top-6,c[1]-hd*.62)));const pt=[];const R0=Math.min(b[3]*.6,1.2+hd*.035);for(let j=0;j<=9;j++){const t=j/9,e=Math.pow(t,1.35);pt.push([b[0]+(c[0]-b[0])*t+P.rr(-2,2)*t,b[1]+(c[1]-b[1])*(t*.75+e*.25)+Math.sin(t*3.14)*hd*.05,b[2]+(c[2]-b[2])*t,R0*(1-t)+.6]);}P.tube(pt,bark);
  for(let j=0;j<3;j++){const a=P.dir();P.clump([c[0]+a[0]*clR*.6,c[1]+a[1]*clR*.35,c[2]+a[2]*clR*.6],clR*P.rr(.6,.95),nl/3|0,cols.map(v=>v.map(x=>x*(.85+.3*vn(i*3.7,j)))),{crown:C,fl,hang,ls,lw});}}}
function birchBark(P){const w=lin('#e9e4d8'),g=lin('#b9b2a4'),k=lin('#2e2a26'),K=P.r()*50;return(t,s,n,r)=>{const b=Math.sin(s*.55+Math.sin(s*.17+K)*3+K)+Math.sin(s*1.7+t*1.3);if(r>2&&b>1.35&&Math.sin(t*2+s*.3+K)>-.1)return k;return mixc(w,g,cl(Math.sin(s*2.3+t)*.5+.3));};}
function pine(P,o){const {h=380,base=112,snow=1,needles=[lin('#1d3a2a'),lin('#2f5a3c'),lin('#3f6b45')],y0=42}=o;const bk=P.bark(lin('#3a2a20'),lin('#6d5341'));P.tube([[0,-6,0,12],[0,20,0,9],[1,h*.5,0,5.5],[0,h,0,.8]],bk);const W=lin('#f4f8ff');let y=y0;
 while(y<h-4){const f=1-(y-y0)/(h-y0),R=base*Math.pow(f,.92)*P.rr(.72,1.12)+1.5,n=7+f*6|0,a0=P.r()*6.28;for(let i=0;i<n;i++){const a=a0+i*6.283/n+P.rr(-.2,.2),l=R*P.rr(.8,1.1),c=Math.cos(a),s=Math.sin(a);const pt=[];const m=10;for(let j=0;j<=m;j++){const t=j/m;pt.push([c*l*t,y+l*(.10*t-.42*t*t+.10*t*t*t)+P.rr(-.6,.6),s*l*t,1.6*(1-t)*f+.4]);}P.tube(pt,bk);
   const N=l*4.2|0;for(let j=0;j<N;j++){const t=Math.pow(P.r(),.75)*m,k=Math.min(m-1,t|0),u=t-k,q=[0,1,2].map(e=>pt[k][e]+(pt[k+1][e]-pt[k][e])*u);const w=(1.08-t/m)*l*.2+1.5+2*f,sd=P.r()<.5?-1:1,dv=nrm([c*.8-s*sd*1.0,P.rr(-.55,.1),s*.8+c*sd*1.0]);const st=P.rr(0,w);const p=q.map((v,e)=>v+dv[e]*st*(e==1?.5:1));const nn=nrm([c*.6,.75,s*.6]);
     P.leaf(p,nrm([dv[0]+P.rr(-.4,.4),dv[1]-.15,dv[2]+P.rr(-.4,.4)]),P.rr(4,7.5),.62,mixc(needles[0],needles[1],P.r()),nn);
     if(snow&&P.r()<.5*snow*(.35+1.1*vn(i*1.7+y,j/N*3))){P.leaf([p[0],p[1]+P.rr(1.4,3),p[2]],nrm([dv[0],dv[1]*.6,dv[2]]),P.rr(3.5,6),P.rr(1.1,1.9),mixc(W,lin('#cfdcf0'),P.r()*.6),nrm([c*.35,1,s*.35]),.35);}}}
  y+=(6.5+f*12)*P.rr(.8,1.2);}}
function palm(P,o){const {h=250,lean=50,n=26,L=140}=o;P.kk=.004;const a=lin('#7d6a55'),b=lin('#b8a68c');const pt=[];for(let i=0;i<=16;i++){const t=i/16;pt.push([lean*(t*t*1.3-.3*t)-lean*.35,-6+(h+6)*t,0,(i==0?12:i==1?9:7.4-2.4*t)]);}P.tube(pt,(t,s)=>{const f=(s/6.5)%1;return mixc(a,b,f<.18?0:.35+.5*f+.15*Math.sin(t*14+s));});const T=pt[16].slice(0,3);
 for(let i=0;i<7;i++){const q=i*.9,c=lin(i%3?'#6d7a2a':'#7a5226');const p=[T[0]+Math.cos(q)*8,T[1]-7,T[2]+Math.sin(q)*8];P.tube([[p[0],p[1]+4,p[2],2],[p[0],p[1]+2,p[2],5.2],[p[0],p[1]-2,p[2],5.6],[p[0],p[1]-5,p[2],2]],()=>c);}
 const C=[lin('#24401a'),lin('#45652a'),lin('#85904a')],old=lin('#a08a4a');for(let i=0;i<n;i++){const k=i/n,az=i*2.39996,el=1.25-1.75*k,l=L*P.rr(.85,1.08)*(.75+.35*Math.sin(k*3));let d=[Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)],p=[...T];const rp=[[...p,1.7]];const N=40;const side=[-Math.sin(az),0,Math.cos(az)];const dead=k>.9;
  for(let j=1;j<=N;j++){const t=j/N;d=nrm([d[0],d[1]-.05-.012*k,d[2]]);p=p.map((v,e)=>v+d[e]*l/N);rp.push([...p,1.6*(1-t)+.3]);if(t<.1)continue;const ll=l*.33*Math.pow(Math.sin(Math.PI*Math.min(1,.1+t*.86)),.7);for(const sd of[-1,1])for(let e=0;e<1;e++){const q=nrm([side[0]*sd*.9+d[0]*.75+P.rr(-.1,.1),-.42-.35*k+P.rr(-.12,.12)+d[1]*.3,side[2]*sd*.9+d[2]*.75+P.rr(-.1,.1)]);const up=nrm([side[0]*sd*.45+d[0]*.1,.9,side[2]*sd*.45+.25]);P.leaf(p.map((v,z)=>v+(e?d[z]*l/N/2:0)),q,ll*P.rr(.85,1.08),.78,dead?mixc(old,C[1],P.r()*.3):mixc(mixc(C[0],C[1],P.r()),C[2],t>.8?.35:.08),up,.5);}}
  P.tube(rp,()=>dead?old:lin('#7d8648'));}}
function saguaro(P,o){const {h=230,r=17,arms}=o;const g=lin('#5c6f45'),d=lin('#2a3a26'),sp=lin('#c9b98a');const col=(t,s)=>{const f=Math.cos(t*11);const q=Math.sin(s*1.05)>.72&&f>.82;return q?sp:mixc(d,g,cl(.5+.6*f)*(.85+.15*Math.sin(s*.13)));};
 const cap=(pts)=>{const e=pts[pts.length-1],b=pts[pts.length-2],D=nrm([e[0]-b[0],e[1]-b[1],e[2]-b[2]]);const o=pts.slice();for(let i=1;i<=10;i++){const a=i/10*1.5708;o.push([e[0]+D[0]*e[3]*Math.sin(a),e[1]+D[1]*e[3]*Math.sin(a),e[2]+D[2]*e[3]*Math.sin(a),Math.max(.4,e[3]*Math.cos(a))]);}return o;};
 P.tube(cap([[0,-6,0,r*.86],[0,h*.35,0,r],[1,h*.7,0,r*1.02],[2,h,0,r*.9]]),col);
 for(const [y,sd,out,ht,rr,z] of arms){const p=[];for(let i=0;i<=12;i++){const a=i/12*1.5708;p.push([sd*(r*.5+(out-r*.5)*Math.sin(a)),y+(out*.55)*(1-Math.cos(a)),z*Math.sin(a),rr*(.82+.18*i/12)]);}p.push([sd*out,y+out*.55+ht*.5,z,rr*1.03],[sd*(out-1),y+out*.55+ht,z,rr*.92]);P.tube(cap(p),col);}
 for(let i=0;i<26;i++){const a=P.r()*6.28;P.leaf([2+Math.cos(a)*r*.5*P.r(),h+r*.75,Math.sin(a)*r*.5],nrm([Math.cos(a),1.2,Math.sin(a)]),4,1.3,lin('#fff4e2'),[0,1,0]);}}
function joshua(P){const bk=P.bark(lin('#5a4632'),lin('#a08562'));const C=[lin('#4f6236'),lin('#8f9c5c')];const grow=(p,d,l,r,k)=>{const q=P.path(p,d,l,r,r*.85,.12,.1);P.tube(q,bk);const e=q[q.length-1];if(k==0||(k<2&&P.r()<.2)){for(let i=0;i<420;i++){let v=P.dir();const f=nrm([v[0]+q.d[0]*.75,v[1]+q.d[1]*.75,v[2]+q.d[2]*.75]);const b=P.rr(-16,3);P.leaf([e[0]+q.d[0]*b,e[1]+q.d[1]*b,e[2]+q.d[2]*b],f,P.rr(12,21),.85,mixc(C[0],C[1],P.r()),nrm([f[0],f[1]+.3,f[2]]),.35);}for(let i=0;i<160;i++){const b=P.rr(-l*.8,-14),v=P.dir();P.leaf([e[0]+q.d[0]*b,e[1]+q.d[1]*b,e[2]+q.d[2]*b],nrm([v[0],-.8,v[2]]),P.rr(7,12),.7,lin('#a58c5e'),v,.3);}return;}
  const n=k==3?4:2+(P.r()<.5),a0=P.r()*6.28;for(let i=0;i<n;i++){const a=a0+i*6.283/n;grow(e.slice(0,3),[q.d[0]*.5+Math.cos(a)*.85,.75,q.d[2]*.5+Math.sin(a)*.85],l*P.rr(.65,.9),r*.78,k-1);}};
 grow([0,-6,0],[.05,1,0],86,12,3);}
function acacia(P,o){const {h=95,w=145,top=205,cols}=o;const bk=P.bark(lin('#3d2c20'),lin('#7d6048'));const t=P.path([0,-6,0],[o.lean||.12,1,0],h,11,8,.07,.03);t[0][3]=15;P.tube(t,bk);const e=t[t.length-1];for(let i=0;i<9;i++){const a=i*2.4+P.r()*.4,R=w*Math.sqrt((i+.7)/9.4),T=[Math.cos(a)*R*.82,top+P.rr(-8,12)-R*.09,Math.sin(a)*R*.7];const pt=[];for(let j=0;j<=10;j++){const u=j/10,v=Math.pow(u,1.5);pt.push([e[0]+(T[0]-e[0])*u+P.rr(-1.5,1.5)*u,e[1]+(T[1]-e[1])*(u*.55+Math.sin(u*1.57)*.45),e[2]+(T[2]-e[2])*u,5.5*(1-v)+1]);}P.tube(pt,bk);
  for(let k=0;k<5;k++){const b=P.r()*6.28,q=P.rr(8,34),c=[T[0]+Math.cos(b)*q,T[1]+P.rr(-2,10),T[2]+Math.sin(b)*q];P.tube([[pt[7][0],pt[7][1],pt[7][2],2],[...c,.6]],bk);P.clump(c,27,460,cols,{fl:.32,ls:2.8,lw:.95,crown:[0,top-90,0]});}}}
function baobab(P,cols){const bk=P.bark(lin('#6b5443'),lin('#a08873'),.9);P.tube([[0,-6,0,40],[0,20,0,34],[0,70,0,36],[1,120,0,33],[0,160,0,25],[0,178,0,14]],bk);const tips=[];const g=(p,d,l,r,k)=>{const q=P.path(p,d,l,r,r*.55,.16,.06);P.tube(q,bk);const e=q[q.length-1];if(!k){tips.push(e);return;}for(let i=0;i<3;i++){const a=P.r()*6.28;g(e.slice(0,3),[q.d[0]+Math.cos(a)*.7,q.d[1]*.7+.2,q.d[2]+Math.sin(a)*.7],l*P.rr(.6,.8),r*.55,k-1);}};
 for(let i=0;i<8;i++){const a=i*2.4;g([Math.cos(a)*14,150+P.rr(-8,12),Math.sin(a)*14],[Math.cos(a),.55,Math.sin(a)],62*P.rr(.8,1.1),10,2);}for(const t of tips)P.clump(t.slice(0,3),15,120,cols,{fl:.6,ls:3.4,lw:1.1,crown:[0,150,0]});}
const HL=(...a)=>a.map(lin);
const FOREST={
 meadow:{sun:[3,2.7,2.2],t:[
  P=>broad(P,{cols:HL('#33491d','#566f2e','#7f8f45'),bark:P.bark(lin('#2b221b'),lin('#8a7560'))}),
  P=>broad(P,{h:120,r:7.5,cy:265,rx:82,ry:140,n:62,clR:21,nl:420,cols:HL('#4b6428','#728a3a','#a0ab58'),bark:birchBark(P),hang:.8,ls:2.9,droop:1,lean:10}),
  P=>broad(P,{h:75,r:16,cy:215,rx:148,ry:104,n:84,clR:28,cols:HL('#2b431c','#47632a','#6d8240'),bark:P.bark(lin('#2a211a'),lin('#7f6c58'))})]},
 desert:{sun:[3.4,2.5,1.6],t:[
  P=>saguaro(P,{h:250,r:17,arms:[[88,1,50,92,12,6],[118,-1,46,70,11.5,10],[150,1,34,38,9.5,-8]]}),
  P=>joshua(P),
  P=>saguaro(P,{h:205,r:18,arms:[[78,-1,50,84,12.5,8],[104,1,44,50,11,4]]})]},
 snow:{sun:[2.5,2.35,2.3],sky:[.5,.64,.92],t:[P=>pine(P,{h:385,base:112}),P=>pine(P,{h:320,base:122}),P=>pine(P,{h:405,base:92})]},
 sunset:{sun:[3.7,1.75,.8],sky:[.42,.36,.55],t:[
  P=>acacia(P,{cols:HL('#33401d','#59602c','#7f7a3c')}),P=>baobab(P,HL('#3f5020','#6d7a34','#93903f')),P=>acacia(P,{h:120,w:128,top:235,lean:-.2,cols:HL('#38421e','#5f602c','#857a3a')})]},
 ocean:{sun:[3,2.8,2.4],t:[P=>palm(P,{h:255,lean:62}),P=>palm(P,{h:205,lean:-48,L:118,n:20}),P=>palm(P,{h:290,lean:30,L:110,n:24})]},
 autumn:{sun:[3.2,2.4,1.55],t:[
  P=>broad(P,{h:80,cy:240,rx:126,ry:112,cols:HL('#7d2614','#a9421d','#cc7033'),bark:P.bark(lin('#2b221b'),lin('#83705c'))}),
  P=>broad(P,{h:85,cy:252,rx:130,ry:116,cols:HL('#a35a1a','#c9852c','#dcae50'),bark:P.bark(lin('#2e241c'),lin('#8a755f'))}),
  P=>broad(P,{h:120,r:7.5,cy:265,rx:82,ry:138,n:62,clR:21,nl:420,cols:HL('#b08a24','#d1ab3e','#e6cf78'),bark:birchBark(P),hang:.8,ls:2.9,droop:1,lean:-10})]}
};
Object.keys(FOREST).forEach((b,i)=>job('trees-'+b,async()=>{const c=document.createElement('canvas');c.width=TW*3;c.height=TH;const g=c.getContext('2d');g.imageSmoothingQuality='high';FOREST[b].t.forEach((f,j)=>{const P=new Plant(101+i*31+j*7,FOREST[b].sun,FOREST[b].sky);f(P);g.drawImage(P.render(),j*TW,0,TW,TH);});await save(c,'trees-'+b+'.webp',.86);}));
