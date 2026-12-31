// A stand-in for the public link: TLS + HTTP/2 like Cloudflare, one round trip of delay per request, one shared upload limit.
import http2 from "node:http2"; import http from "node:http"; import net from "node:net"; import fs from "node:fs";
const PORT=+process.env.TPORT||8443, RTT=+process.env.RTT||80, MBIT=+process.env.MBIT||20, TO=+process.env.TO||8787;
let stats={requests:0,bytes:0,by:{}}; let free=0; // time when the line is free again
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const agent=new http.Agent({keepAlive:true,maxSockets:64});
async function line(n){ const now=performance.now(); free=Math.max(free,now)+n*8/(MBIT*1000); const wait=free-now; if(wait>2) await sleep(wait); }
const server=http2.createSecureServer({key:fs.readFileSync("k.pem"),cert:fs.readFileSync("c.pem"),allowHTTP1:true,settings:{initialWindowSize:4<<20}});
server.on("request",(req,res)=>{
  const host=req.headers[":authority"]||req.headers.host;
  if(req.url==="/__stats"){res.setHeader("content-type","application/json");res.end(JSON.stringify(stats));return;}
  if(req.url==="/__reset"){stats={requests:0,bytes:0,by:{}};res.end("ok");return;}
  const h={}; for(const [k,v] of Object.entries(req.headers)) if(!k.startsWith(":")&&k!=="connection") h[k]=v;
  h.host=host; h["x-forwarded-proto"]="https"; h["cf-ray"]="x"; h["x-forwarded-for"]="1.2.3.4";
  const up=http.request({host:"127.0.0.1",port:TO,path:req.url,method:req.method,headers:h,agent},async(r)=>{
    stats.requests++; const key=decodeURIComponent(req.url.split("?")[0]).split("/").slice(1,3).join("/"); const b=(stats.by[key]??=[0,0]); b[0]++;
    await sleep(RTT);
    const out={}; for(const [k,v] of Object.entries(r.headers)) if(!["connection","transfer-encoding","keep-alive"].includes(k)) out[k]=v;
    res.writeHead(r.statusCode,out);
    try{ for await(const c of r){ stats.bytes+=c.length; b[1]+=c.length; await line(c.length); if(!res.write(c)) await Promise.race([new Promise(d=>res.once("drain",d)),new Promise(d=>res.once("close",d))]); if(res.destroyed) break; } }catch{}
    res.end();
  });
  up.on("error",()=>{try{res.writeHead(502);res.end()}catch{}}); req.pipe(up);
});
server.on("upgrade",(req,s,head)=>{ const c=net.connect(TO,"127.0.0.1",()=>{ let t=`${req.method} ${req.url} HTTP/1.1\r\n`; for(let i=0;i<req.rawHeaders.length;i+=2) t+=`${req.rawHeaders[i]}: ${req.rawHeaders[i+1]}\r\n`; c.write(t+"X-Forwarded-Proto: https\r\nCF-Ray: x\r\n\r\n"); c.write(head); s.pipe(c); c.pipe(s);}); c.on("error",()=>s.destroy()); s.on("error",()=>c.destroy()); });
server.on("sessionError",()=>{}); server.on("error",()=>{});
server.listen(PORT,()=>console.log("tunnel",PORT,RTT,MBIT));
