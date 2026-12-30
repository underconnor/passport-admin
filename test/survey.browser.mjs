import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile),dist=fileURLToPath(new URL('../dist/',import.meta.url)),session='passport-admin-survey-'+process.pid;
let role='owner',exports=0,forms=[{id:'w26g7m4Q',title:'겨울방학 스터디 모집',question:'주간 모임 시간',open:true,days:['월','화','수','목','금'],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),responseCount:3}];
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
 if(url.pathname==='/v1/auth/session')return json(200,{authenticated:true,authMode:'university',csrfToken:'fixture'});
 if(url.pathname==='/v1/admin/session')return json(200,{authenticated:true,schoolVerified:true,subjectId:'fixture',role,permissions:{read:true,write:role==='owner',manageOperators:role==='owner'},displayName:'합성 운영자',enrolled:true,enrollmentPending:false,bootstrapAvailable:false,mfaRequired:false,authorized:true,mfaVerified:false,mfaVerifiedUntil:null});
 if(url.pathname==='/v1/admin/overview')return json(200,{subjects:3,linked:0,suspended:0,snapshot:null,sync:{enabled:false,running:false,lastSuccessAt:null,lastError:null},servers:[]});
 if(url.pathname==='/v1/admin/surveys'){
  if(req.method==='POST'){let data='';for await(const c of req)data+=c;const v=JSON.parse(data);const form={...forms[0],...v,id:'abcd1234',responseCount:0};forms.push(form);return json(201,{survey:form})}
  return json(200,{surveys:forms});
 }
 if(url.pathname==='/v1/admin/surveys/abcd1234')return json(200,{survey:forms[1],total:0,available:0,unavailable:0,counts:Array(120).fill(0),windows:Array(120).fill(0)});
 if(url.pathname==='/v1/admin/surveys/w26g7m4Q')return json(200,{survey:forms[0],total:3,available:2,unavailable:1,counts:Array.from({length:120},(_,i)=>i===0?2:0),windows:Array(120).fill(0)});
 if(url.pathname==='/v1/admin/surveys/w26g7m4Q/responses')return json(200,{responses:[{name:'합성 응답자',studentId:'20260001',membership:'회원',unavailable:false,slots:[0],days:['11:00–11:30','','','',''],updatedAt:new Date().toISOString()}]});
 if(url.pathname==='/v1/admin/surveys/w26g7m4Q/export'){assert.equal(req.headers['x-csrf-token'],'fixture');assert.equal(role,'owner');exports++;res.writeHead(200,{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});return res.end(Buffer.from('synthetic transport fixture'));}
 if(url.pathname.startsWith('/v1/'))return json(404,{});
 const requested=path.resolve(dist,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!requested.startsWith(dist))return json(404,{});
 try{const data=await readFile(requested);res.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'}[path.extname(requested)]||'application/octet-stream','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'"});res.end(data)}catch{json(404,{})}
});
const browser=async(...args)=>(await run(process.env.PASSPORT_AGENT_BROWSER||'npx',[...(process.env.PASSPORT_AGENT_BROWSER?[]:['--yes','agent-browser@0.38.1']),'--session',session,...args],{timeout:30000,maxBuffer:1e6})).stdout.trim();
const inspect=async expression=>{let value=JSON.parse(await browser('eval',`JSON.stringify(${expression})`));if(typeof value==='string')value=JSON.parse(value);return value};
const until=async expression=>{for(let n=0;n<20;n++){if(await inspect(expression))return;await new Promise(resolve=>setTimeout(resolve,250))}assert.fail(expression)};
const click=name=>browser('find','role','button','click','--name',name);
const open=async url=>{await browser('open','about:blank');await browser('open',url);await browser('wait','--load','networkidle');await click('설문 관리');await until('Boolean(document.querySelector(".survey-card"))')};
test('admin lists surveys in card/list, views summary/question/individual and restricts export',{timeout:180000},async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{
  await open(origin);await browser('set','viewport','1440','900');await browser('screenshot','/tmp/overworld-survey-list-v2.png','--full');
  await click('목록 보기');await until('Boolean(document.querySelector(".survey-list-row"))');await click('카드 보기');
  await browser('click','.survey-card-open');await until('Boolean(document.querySelector(".survey-metric"))');
  assert.equal(await inspect('document.body.textContent.includes("전체 응답")'),true);assert.equal(await inspect('document.querySelector(".survey-link input").value'),'https://overworld.flyjung.kr/s/w26g7m4Q');
  await browser('find','role','tab','click','--name','질문별');await until('document.querySelectorAll(".survey-admin-cell").length===120');
  assert.equal(await inspect('document.querySelector(".survey-admin-cell").textContent'),'2');await browser('screenshot','/tmp/overworld-survey-detail-v2.png','--full');
  await browser('find','role','tab','click','--name','개별 응답');await until('document.body.textContent.includes("합성 응답자")');
  await click('엑셀 다운로드');await until('document.body.textContent.includes("엑셀 파일을 다운로드했습니다")');assert.equal(exports,1);
  await click('← 설문 목록');await click('+ 새 설문');await browser('find','label','설문 제목','fill','테스트 별도 설문');await click('설문 만들고 링크 생성');await until('document.querySelector(".survey-link input")?.value==="https://overworld.flyjung.kr/s/abcd1234"');assert.equal(forms.length,2);
  role='viewer';await open(origin);await browser('click','.survey-card-open');await until('Boolean(document.querySelector(".survey-metric"))');assert.equal(await inspect('[...document.querySelectorAll("button")].some(b=>b.textContent==="엑셀 다운로드")'),false);
  assert.equal(await inspect('[...document.querySelectorAll("[role=tab]")].some(b=>b.textContent==="개별 응답")'),false);await browser('set','viewport','390','844');assert.equal(await inspect('document.documentElement.scrollWidth<=innerWidth'),true);
 }finally{await browser('close').catch(()=>{});await new Promise(r=>server.close(r))}
});
