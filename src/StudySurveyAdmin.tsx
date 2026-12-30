import { Fragment, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "./api";
import "./study-survey.css";
type Summary = { survey: { title:string; days:string[] }; total:number; available:number; unavailable:number; counts:number[] };
const endpoint="/admin/surveys/winter-study";
const time=(t:number)=>String(11+Math.floor(t/2)).padStart(2,"0")+":"+(t%2?"30":"00");
export function StudySurveyAdmin({csrfToken,canWrite,onError}:{csrfToken:string;canWrite:boolean;onError:(failure:unknown)=>void}) {
  const [data,setData]=useState<Summary|null>(null),[error,setError]=useState(""),[refresh,setRefresh]=useState(0),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  const callback=useRef(onError);callback.current=onError;
  const request=useRef<AbortController|null>(null);
  useEffect(()=>{const controller=new AbortController();setError("");setData(null);api<Summary>(endpoint,{signal:controller.signal}).then(v=>{if(!controller.signal.aborted)setData(v)}).catch(e=>{if(!controller.signal.aborted){setError(errorMessage(e));callback.current(e)}});return()=>controller.abort()},[refresh]);
  useEffect(()=>()=>request.current?.abort(),[]);
  async function download(){if(!canWrite||busy||!data)return;const controller=new AbortController();request.current=controller;setBusy(true);setNotice("");setError("");try{const file=await api<Blob>(endpoint+"/export",{method:"POST",body:{},csrfToken,responseType:"blob",signal:controller.signal,timeoutMs:60_000});if(controller.signal.aborted)return;const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download="겨울방학_스터디_설문.xlsx";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice("엑셀 파일을 다운로드했습니다.");}catch(e){if(!controller.signal.aborted){setError(errorMessage(e));callback.current(e)}}finally{if(!controller.signal.aborted)setBusy(false)}}
  const peak=Math.max(1,...(data?.counts??[]));
  return <section className="panel survey-admin"><div className="stats-toolbar"><div><h2>{data?.survey.title??"설문"}</h2><p>한국시간 · 평일 11:00–23:00</p></div><div className="stats-toolbar-actions">{canWrite&&<button disabled={busy||!data} onClick={()=>void download()}>{busy?"준비 중…":"엑셀 다운로드"}</button>}<button disabled={busy} onClick={()=>setRefresh(v=>v+1)}>새로고침</button></div></div>
  {error&&<p role="alert" className="notice notice-error">{error}</p>}{notice&&<p role="status" className="notice notice-success">{notice}</p>}
  {data?<><div className="survey-admin-counts"><strong>전체 {data.total}명</strong><strong>참여 가능 {data.available}명</strong><strong>참여 어려움 {data.unavailable}명</strong></div><div className="survey-admin-grid"><span>KST</span>{data.survey.days.map(d=><strong key={d}>{d}</strong>)}{Array.from({length:24},(_,i)=><Fragment key={i}><span>{time(i)}</span>{data.survey.days.map((d,j)=>{const n=data.counts[j*24+i]??0;return <span key={d} title={d+" "+time(i)+" "+n+"명"} className={"survey-admin-cell heat-"+(n?Math.ceil(n/peak*5):0)}>{n}</span>})}</Fragment>)}</div><p className="survey-admin-hint">엑셀에는 응답자별 이름·학번·제출 당시 회원 여부·요일별 선택 시간과 시간대별 집계가 포함됩니다. 운영자 권한이 있어야 내려받을 수 있습니다.</p></>:!error?<p aria-busy="true">응답을 불러오는 중…</p>:null}</section>;
}
