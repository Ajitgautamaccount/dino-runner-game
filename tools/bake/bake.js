// Regenerates the artwork in /assets. Usage: node tools/bake/bake.js [job filter]
// Serves this folder to headless Chrome, which ray-marches each picture on the GPU and posts it back.
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const filter=process.argv[2]||'', outDir=process.argv[3]||path.join(__dirname,'../../assets');
const CH=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const prof=fs.mkdtempSync(path.join(os.tmpdir(),'bake-'));let child;
const stop=()=>{try{spawn('taskkill',['/PID',child.pid,'/T','/F'],{stdio:'ignore'})}catch(e){}child.kill();setTimeout(()=>{try{fs.rmSync(prof,{recursive:true,force:true})}catch(e){}process.exit()},700);};
setTimeout(()=>{console.log('TIMEOUT');stop();},+(process.env.LIMIT||55)*1000);
const srv=http.createServer((q,r)=>{
  const u=new URL(q.url,'http://x');
  if(q.method==='POST'){const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{const d=Buffer.concat(b);
    if(u.pathname==='/save'){const n=path.basename(u.searchParams.get('n'));fs.writeFileSync(path.join(outDir,n),d);console.log('saved',n,(d.length/1024|0)+'KB');}
    else console.log(d.toString().slice(0,1500));
    r.end('ok');if(u.pathname==='/done'){stop();}});return;}
  const f=path.join(__dirname,u.pathname==='/'?'bake.html':path.basename(u.pathname));
  if(!fs.existsSync(f)){r.statusCode=404;return r.end();}
  r.setHeader('content-type',f.endsWith('.html')?'text/html':'text/javascript');r.end(fs.readFileSync(f));
}).listen(0,'127.0.0.1',()=>{
  child=spawn(CH,['--headless=new','--no-first-run','--disable-extensions','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--user-data-dir='+prof,`http://127.0.0.1:${srv.address().port}/?f=${encodeURIComponent(filter)}`],{stdio:'ignore'});
});
