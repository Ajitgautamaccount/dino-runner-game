const JOBS=[];const log=m=>fetch('/log',{method:'POST',body:String(m)});
const glc=document.createElement('canvas');const gl=glc.getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:true,antialias:false});
const GL_COMMON=`#version 300 es
precision highp float;precision highp int;out vec4 O;uniform vec2 R;uniform vec2 off;uniform int V;uniform float T;uniform vec3 C1;
#define sat(x) clamp(x,0.,1.)
float h1(vec3 p){uvec3 q=uvec3(ivec3(floor(p)+vec3(4096.)));q=q*uvec3(1597334673U,3812015801U,2798796415U);uint n=(q.x^q.y^q.z)*1597334673U;n^=n>>15;n*=2246822519U;n^=n>>13;return float(n&0xffffffU)/16777215.;}
float PX=0.; // x period (0 = none)
float ns(vec3 p,float per){vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);
 float x0=i.x,x1=i.x+1.;if(per>0.){x0=mod(x0,per);x1=mod(x1,per);}
 #define H(a,b,c) h1(vec3(a,i.y+b,i.z+c))
 return mix(mix(mix(H(x0,0.,0.),H(x1,0.,0.),f.x),mix(H(x0,1.,0.),H(x1,1.,0.),f.x),f.y),mix(mix(H(x0,0.,1.),H(x1,0.,1.),f.x),mix(H(x0,1.,1.),H(x1,1.,1.),f.x),f.y),f.z);}
float ns(vec3 p){return ns(p,0.);}
float fbm(vec3 p,float per,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*ns(p,per);p=p*2.+vec3(0.,17.3,9.1);per*=2.;a*=.5;}return s;}
float fbm(vec3 p,int n){return fbm(p,0.,n);}
vec3 aces(vec3 x){return sat((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14));}
vec3 toS(vec3 c){return pow(aces(c),vec3(1./2.2));}
vec3 L(vec3 c){return pow(c,vec3(2.2));}
`;
const progs={};
function prog(src){if(progs[src])return progs[src];const t0=performance.now();setTimeout(()=>log('compile '+(performance.now()-t0|0)+'ms'));const p=gl.createProgram();
 for(const [t,s] of [[gl.VERTEX_SHADER,'#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,GL_COMMON+src]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o)+(gl.isContextLost()?' LOST':''));gl.attachShader(p,o);}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 return progs[src]=p;}
const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
// main() in the shader uses gl_FragCoord.xy/R (y up) and writes premultiplied colour. ss = supersampling factor.
async function shade(src,w,h,u={},ss=2,tile=256){const p=prog(src);const W=w*ss,H=h*ss;glc.width=W;glc.height=H;gl.viewport(0,0,W,H);gl.useProgram(p);
 const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 const U=n=>gl.getUniformLocation(p,n);gl.uniform2f(U('R'),W,H);gl.uniform1i(U('V'),u.V||0);gl.uniform1f(U('T'),u.T||0);gl.uniform3fv(U('C1'),u.C1||[1,1,1]);
 gl.clearColor(0,0,0,0);gl.disable(gl.SCISSOR_TEST);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.SCISSOR_TEST);
 const px=new Uint8Array(4);
 for(let y=0;y<H;y+=tile)for(let x=0;x<W;x+=tile){gl.scissor(x,y,tile,tile);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);}
 if(gl.isContextLost())throw new Error('context lost');
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(glc,0,0,w,h);return c;}
// evaluates `src` once into a float texture (tileable in x) and binds it to unit 0
gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');let ftex=null;
function field(src,w,h,u={}){const p=prog(src);if(ftex)gl.deleteTexture(ftex);ftex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ftex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,null);
 for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,ftex,0);gl.useProgram(p);gl.viewport(0,0,w,h);const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 gl.uniform2f(gl.getUniformLocation(p,'R'),w,h);gl.uniform1i(gl.getUniformLocation(p,'V'),u.V||0);gl.uniform1f(gl.getUniformLocation(p,'T'),u.T||0);gl.enable(gl.SCISSOR_TEST);const px=new Float32Array(4);
 for(let y=0;y<h;y+=512)for(let x=0;x<w;x+=512){gl.scissor(x,y,512,512);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(x,y,1,1,gl.RGBA,gl.FLOAT,px);}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);}
async function save(c,name,q=.85){const b=await new Promise(r=>c.toBlob(r,'image/webp',q));await fetch('/save?n='+name,{method:'POST',body:b});}
const job=(name,run)=>JOBS.push({name,run});
