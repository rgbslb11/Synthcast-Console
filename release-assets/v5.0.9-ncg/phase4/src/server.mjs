import http from 'node:http';
import {readFileSync} from 'node:fs';
import {timingSafeEqual,createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {gzipSync} from 'node:zlib';
import {LocalStore,RELEASE,SESSION,GAME,Refusal} from './local-store.mjs';
const files=new Map([['/','index.html'],['/chairman','index.html'],['/public','index.html'],['/app.mjs','app.mjs'],['/views.mjs','views.mjs'],['/style.css','style.css']]);
const type=f=>f.endsWith('.mjs')?'text/javascript; charset=utf-8':f.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8';
const hash=s=>createHash('sha256').update(s).digest();
export function createServer(store,{token,scheduler=true}={}){
 if(typeof token!=='string'||token.length<16)throw Error('QA token must be at least 16 characters');
 const subscribers=new Set(), snapshots=new Map();let queue=Promise.resolve(),lastPerf=performance.now(),fault=null;
 const auth=req=>{const a=req.headers.authorization;return typeof a==='string'&&timingSafeEqual(hash(a),hash('Bearer '+token))};
 const send=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))};
 const snapshotResponse=(req,res,chairman)=>{
  const rev=store.head().revision, bucket=Math.floor(Date.now()/1000), key=chairman?'chairman':'public';let c=snapshots.get(key);
  if(!c||c.rev!==rev||c.bucket!==bucket){const body=Buffer.from(JSON.stringify(store.snapshot(chairman)));c={rev,bucket,body,gzip:gzipSync(body,{level:3})};snapshots.set(key,c)}
  const compressed=String(req.headers['accept-encoding']??'').split(',').some(x=>x.trim()==='gzip');const bytes=compressed?c.gzip:c.body;
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Accept-Encoding','Content-Length':bytes.length,'X-Content-Type-Options':'nosniff',...(compressed?{'Content-Encoding':'gzip'}:{})});res.end(bytes);
 };
 const broadcast=()=>{const h=store.head(),msg='data: '+JSON.stringify({releaseId:RELEASE,sessionId:SESSION,gameId:GAME,revision:h.revision,highWatermark:store.high(),committedAt:h.committed})+'\n\n';for(const res of subscribers){if(!res.write(msg)){subscribers.delete(res);res.end()}}};
 const serial=fn=>{const p=queue.then(fn);queue=p.catch(()=>{});return p};
 const timer=scheduler?setInterval(()=>serial(()=>{const now=performance.now(),elapsed=Math.floor((now-lastPerf)/1000);if(elapsed>0){lastPerf+=elapsed*1000;try{store.advance(elapsed);fault=null}catch(e){fault=e.message;console.error('QA scheduler stopped progression:',fault);clearInterval(timer)}}broadcast()}).catch(console.error),1000):null;
 const server=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://127.0.0.1'),path=u.pathname,method=req.method;
   if(method==='GET'&&files.has(path)){const f=files.get(path);res.writeHead(200,{'Content-Type':type(f),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"});res.end(readFileSync(new URL(f,import.meta.url)));return}
   if(method==='GET'&&path==='/api/hints'){res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'});res.write(': NCG QA\n\n');subscribers.add(res);req.on('close',()=>subscribers.delete(res));broadcast();return}
   if(method==='GET'&&path==='/api/health'){send(res,200,{releaseId:RELEASE,environment:'QA_ONLY',scheduler:scheduler?(fault?'BLOCKED':'RUNNING'):'DISABLED',revision:store.head().revision});return}
   const chairman=path.startsWith('/api/chairman/');if(chairman&&!auth(req)){send(res,401,{error:'AUTH_REQUIRED'});return}
   if(method==='GET'&&['/api/public/snapshot','/api/chairman/snapshot'].includes(path)){snapshotResponse(req,res,chairman);return}
   if(method==='GET'&&['/api/public/events','/api/chairman/events'].includes(path)){
    if(u.searchParams.get('run')!==store.head().game.runId){send(res,409,{error:'WRONG_RUN'});return}
    const after=Number(u.searchParams.get('after')??0),through=Number(u.searchParams.get('through')??store.high()),limit=Number(u.searchParams.get('limit')??50);send(res,200,store.events({after,through,limit,chairman}));return;
   }
   if(method==='GET'&&path==='/api/chairman/receipt'){const row=store.db.prepare('SELECT response FROM receipts WHERE key=?').get(u.searchParams.get('key')??'');send(res,row?200:404,row?JSON.parse(row.response):{error:'NOT_FOUND'});return}
   if(method==='POST'&&path==='/api/chairman/command'){
    if(fault){send(res,503,{error:'QA_SCHEDULER_BLOCKED'});return}
    if(req.headers['content-type']!=='application/json'){send(res,415,{error:'JSON_REQUIRED'});return}
    let body='';for await(const chunk of req){body+=chunk;if(body.length>32768)throw new Refusal('PAYLOAD_TOO_LARGE',413)}
    let data;try{data=JSON.parse(body)}catch{throw new Refusal('INVALID_JSON')}
    const rec=await serial(()=>store.command(data));broadcast();send(res,200,rec);return
   }
   send(res,method==='GET'?404:405,{error:'NOT_ALLOWED'});
  }catch(e){send(res,e.status??503,{error:e instanceof Refusal?e.message:'LOCAL_AUTHORITY_BLOCKED'});if(!(e instanceof Refusal))console.error(e)}
 });
 server.on('close',()=>{if(timer)clearInterval(timer);for(const r of subscribers)r.end();subscribers.clear()});return server;
}
if(process.argv[1]&&new URL('file://'+process.argv[1]).href===import.meta.url){process.umask(0o077);const store=new LocalStore(process.env.NCG_QA_DB??'ncg-local-qa.sqlite');const server=createServer(store,{token:process.env.NCG_QA_TOKEN});server.listen(Number(process.env.PORT??8765),'127.0.0.1',()=>console.log('QA Chairman http://127.0.0.1:'+server.address().port+'/chairman ; public /public'));}
