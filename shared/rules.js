/* CCS SCGSS shared rules: constants, status helpers and form validation.
   Loaded by the server (require) and by the browser (script tag, attaches to window.CCS).
   Contains no storage, no DOM and no network code. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.CCS=root.CCS||{};Object.assign(root.CCS,api)}})(typeof self!=='undefined'?self:this,function(){
"use strict";
const C={};
const now=()=>Date.now();
const money=n=>Number(n||0).toLocaleString('en-PH');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad3=n=>String(n).padStart(3,'0');
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtT=ts=>new Date(ts).toLocaleString('sv-SE',{timeZone:'Asia/Manila',hour12:false}).slice(0,16);
const fmtD=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s||'')))return '';const p=s.split('-');return (+p[2])+' '+MONTHS[p[1]-1]+' '+p[0]};
const fmtSize=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const addWorkdays=(s,n)=>{const d=new Date(s+'T00:00:00Z');while(n>0){d.setUTCDate(d.getUTCDate()+1);const w=d.getUTCDay();if(w!==0&&w!==6)n--}return d.toISOString().slice(0,10)};
const round2=n=>Math.round(n*100)/100;
let DIR=()=>null; /* the page or the server supplies the people directory */
C.setDirectory=f=>{DIR=f};
const acct=e=>DIR(e);
const nameOf=e=>{const a=acct(e);return a?a.name:e};
/* ---------- constants ---------- */
const PROGRAMS=[['BSCS-CSE','BS Computer Science major in Computer Systems Engineering'],['BSCS-NIS','BS Computer Science major in Network and Information Security'],['BSCS-ST','BS Computer Science major in Software Technology'],['BSDS','BS Data Science'],['BSINFSC','BS Information Security'],['BSIS','BS Information Systems'],['BSIET-AD','BS Interactive Entertainment major in Game Art and Design'],['BSIET-GD','BS Interactive Entertainment major in Game Development'],['BSIT','BS Information Technology'],['BSMSCS','BS Computer Science and MS Computer Science']];
/* each degree belongs to a department, and each department has one Department Chair */
const DEPARTMENTS=[['DCT','Department of Computer Technology'],['DST','Department of Software Technology'],['DIT','Department of Information Technology']];
const DEGREE_DEPT={'BSCS-CSE':'DCT','BSCS-NIS':'DCT','BSCS-ST':'DST','BSDS':'DST','BSINFSC':'DIT','BSIS':'DIT','BSIET-AD':'DST','BSIET-GD':'DST','BSIT':'DIT','BSMSCS':'DST'};
const AYS=['2526','2627','2728'], TERMS=['Term1','Term2','Term3'];
/* Grant limit set by the University, by where the activity takes place */
const REGIONS=[['ncr','NCR (Metro Manila)',6000],['luzon','Luzon, outside NCR',8000],['icb','Ilocos, Cagayan or Bicol',10000],['vismin','Visayas or Mindanao',12000],['intl','International',15000]];
const CAP={};REGIONS.forEach(r=>CAP[r[0]]=r[2]);
const regionLabel=k=>{const r=REGIONS.filter(x=>x[0]===k)[0];return r?r[1]:k};
const PAR_DAYS=15; /* the post-activity report and reimbursement requirements are due this many days after the activity */
const ADVISER_ROLES=['adviser','chair','assoc','dean'];
const EXPENSE_TYPES=['Registration fee','Pre-departure fees','Roundtrip airfare','Accommodation']; /* Per diem removed in 1.0.0-rc.5; older records keep theirs */
/* rc.9: every activity needs the letter of acceptance or notification; a conference also needs the paper and the proof of indexing */
const REQ_APP=['Letter of acceptance or notification','Copy of the paper (full text)','Proof of indexing (Scopus, ISI or ASEAN Citation)'];
const ACTIVITY_TYPES=['Conference','Competition','Exhibit','Public forum','Other'];
const isConf=etype=>etype==='Conference';
const reqApp=etype=>isConf(etype)?REQ_APP:REQ_APP.slice(0,1);
const SYSTEM_NAME='CCS Student Grant Support';
/* Post-activity requirements, three uploads:
   1. ONE consolidated PDF holding these documents, in this order (REQ_POST). A missing document is allowed with the student's explanation.
   2. The Post-Activity Report (PDF).
   3. The article write-up (text in the form) and a high-resolution poster or social media graphic. Used for CCS News and Events. */
const REQ_POST=[['accept','Proof of acceptance or invitation'],['receipts','Official receipts or invoices'],['billing','Billing statements'],['itin','Itinerary receipts'],['fx','Peso conversion rate'],['sid','Student ID']];
/* what the Administrative Assistant checks: the six documents in the PDF, then the two other uploads */
const REQ_CHECK=REQ_POST.concat([['report','Post-Activity Report (PDF)'],['article','Article write-up and social media graphic']]);
const ARTICLE_WORDS=[300,500];
const wordCount=t=>(String(t||'').trim().match(/\S+/g)||[]).length;
const CHAIN=['adviser','chair','assoc','dean'];
const CH={adviser:{label:'Thesis Adviser',verb:'Endorse'},chair:{label:'Department Chair',verb:'Endorse'},assoc:{label:'Associate Dean',verb:'Endorse'},dean:{label:'Dean',verb:'Approve'}};
const ROLE_NAME={student:'Student',adviser:'Thesis Adviser',chair:'Department Chair',assoc:'Associate Dean',dean:'Dean',admin:'Administrative Assistant',sysadmin:'System Administrator'};
/* Data Privacy Notice, wording from the College (received 4 Dec 2026). Shown as a heading per part. */
const PRIVACY_PARTS=[
 ['','De La Salle University – College of Computer Studies ("the College") processes your personal information in compliance with the Data Privacy Act of 2012 (RA 10173).'],
 ['What We Collect','Your full name, DLSU email address, student ID number, degree program, year level, conference and research paper details, expense breakdowns, uploaded supporting documents, and your digital signature (if provided). The system also automatically logs actions taken on your application, including timestamps and IP addresses.'],
 ['Why We Collect It','Solely to evaluate and endorse your application for funding from the College budget, forward endorsed requests to the University for final approval and disbursement, send you status updates, and maintain academic and financial audit records.'],
 ['Who Can Access It','Your Thesis Adviser, Department Chair, Associate Dean, Dean, Administrative Assistant, and System Administrator (restricted strictly to the applications they handle), as well as the central University offices responsible for final grant approval, accounting, and disbursement.'],
 ['How It Is Stored & Shared','Data is stored on College servers with working copies in the College\'s official Google Workspace (Sheets and Drive), which also generates email notifications. Notification emails include your name, reference number, and event title, but omit financial amounts. Under the University\'s enterprise agreement with Google, data may be processed on secure servers outside the Philippines.'],
 ['How Long We Keep It','System access logs are retained for 12 months. Application and endorsement records are kept in accordance with the University\u2019s official records retention schedule for audit purposes, after which they are securely deleted or anonymized.'],
 ['Your Rights Under RA 10173','You have the right to be informed, access and request a copy of your data, correct inaccuracies, object to processing, withdraw consent, request erasure or blocking (subject to legal and audit retention rules), exercise data portability, claim indemnification for damages, and file a complaint with the National Privacy Commission (privacy.gov.ph).'],
 ['Note','Withdrawing consent or requesting deletion after submission will halt the evaluation or endorsement of your application, though records required for University financial audits remain on file.'],
 ['','To exercise your rights or raise privacy concerns, contact the DLSU Data Protection Officer through the University Data Privacy Office.']];
const PRIVACY='Data Privacy Notice. '+PRIVACY_PARTS.map(p=>(p[0]?p[0]+': ':'')+p[1]).join(' ');
const PRIVACY_CONSENT='I have read and understood the Data Privacy Notice, and I consent to the collection and processing of my personal information as described for the evaluation and endorsement of my funding request.';
const BRAND_AGREEMENT='I agree to properly acknowledge my institutional affiliation by stating De La Salle University, the College of Computer Studies, and my degree program on all presentation materials and publications, and by displaying the official DLSU and CCS logos in accordance with University branding guidelines.';
const PRIVACY_VERSION='2026-12-04';
Object.assign(C,{PAR_DAYS,ADVISER_ROLES,PROGRAMS,DEPARTMENTS,DEGREE_DEPT,AYS,TERMS,CAP,REGIONS,regionLabel,EXPENSE_TYPES,REQ_APP,ACTIVITY_TYPES,isConf,reqApp,SYSTEM_NAME,REQ_POST,REQ_CHECK,ARTICLE_WORDS,wordCount,CHAIN,CH,ROLE_NAME,PRIVACY_PARTS,PRIVACY_CONSENT,BRAND_AGREEMENT,PRIVACY,PRIVACY_VERSION,acct,nameOf,now});
C.u={money,esc,pad3,fmtT,fmtD,fmtSize,addWorkdays,round2,now};
/* ---------- status, steps, helpers ---------- */
const STEP_LABELS=['Submitted','Thesis Adviser','Department Chair','Associate Dean','Dean','Post-activity report','Verified','Filed at FAO'];
function info(a){
  switch(a.status){
    case 'pending':{const s=CHAIN[a.stage];return {label:'Pending: '+CH[s].label,cls:'p-wait',by:CH[s].label,who:nameOf(a.route[s]),group:'pending'}}
    case 'returned':{const s=a.returned&&a.returned.role||CHAIN[a.stage];return {label:'Returned by '+CH[s].label,cls:'p-warn',by:'Student',who:a.studentName,group:'returned'}}
    case 'rejected':return {label:'Rejected',cls:'p-bad',by:'None',who:'',group:'rejected'};
    case 'approved':
      if(a.post.status==='submitted')return {label:'Post-activity report: for verification',cls:'p-wait',by:'Administrative Assistant',who:'',group:'post'};
      if(a.post.status==='returned')return {label:'Post-activity report returned',cls:'p-warn',by:'Student',who:a.studentName,group:'post'};
      if(a.post.status==='dean')return {label:'Summary of Expenses: with the Dean for approval',cls:'p-wait',by:'Dean',who:nameOf(a.route.dean),group:'post'};
      return {label:'Approved: report due',cls:'p-ok',by:'Student',who:a.studentName,group:'approved'};
    case 'verified':return {label:a.post.summary?'Summary of Expenses approved: RFP to record':'Verified: send the Summary of Expenses to the Dean',cls:'p-ok',by:'Administrative Assistant',who:'',group:'post'};
    case 'completed':return {label:'Filed at FAO'+(a.report&&a.report.rfp?' · RFP '+a.report.rfp:''),cls:'p-ok',by:'None',who:'',group:'completed'};
  }
  return {label:a.status,cls:'p-idle',by:'',who:'',group:''};
}
function stepState(a){ /* returns array of '', 'done', 'now', 'bad' for the 8 steps */
  const s=STEP_LABELS.map(()=>''),mark=(n,state)=>{for(let i=0;i<n;i++)s[i]='done';s[n]=state};
  if(a.status==='pending'||a.status==='returned')mark(1+a.stage,'now');
  else if(a.status==='rejected')mark(1+a.stage,'bad');
  else if(a.status==='approved')mark(5,'now');
  else if(a.status==='verified')mark(7,'now');
  else if(a.status==='completed')s.fill('done');
  return s;
}
const total=(list,k)=>round2(list.reduce((t,x)=>t+(Number(x[k])||0),0));
const projected=a=>total(a.expenses,'amount');
const grantTotal=a=>a.grant?a.grant.total:0;
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dueDate=a=>addDays(a.conf.end,PAR_DAYS);
const manilaToday=()=>new Date(now()+288e5).toISOString().slice(0,10);
const daysBetween=(from,to)=>Math.round((Date.UTC(+to.slice(0,4),+to.slice(5,7)-1,+to.slice(8,10))-Date.UTC(+from.slice(0,4),+from.slice(5,7)-1,+from.slice(8,10)))/864e5);
const fundsOf=a=>a.grant?a.grant.fund:'';
Object.assign(C,{tidyName,info,stepState,STEP_LABELS,projected,grantTotal,dueDate,addDays,total,fundsOf,manilaToday,daysBetween});
/* ---------- validation ---------- */
/** "Last Name, First Name MI", for example Dela Cruz, Juan P. (the middle initial is optional). Returns the tidied name, or '' when it is not in that form. */
function tidyName(n){n=String(n==null?'':n).trim().replace(/\s+/g,' ');const m=/^([^,\d]{2,}),\s*([^,\d]{2,})$/u.exec(n);return m&&/\p{L}/u.test(m[1])&&/\p{L}/u.test(m[2])&&n.length<=80?m[1].trim()+', '+m[2].trim():''}
function validateForm(f){
  const e=[],add=(step,id,msg)=>e.push({step,id,msg}),req=(v,step,id,msg)=>{if(!String(v==null?'':v).trim())add(step,id,msg)};
  if(!tidyName(f.name))add(0,'f_name','Enter your name as Last Name, First Name MI, for example Dela Cruz, Juan P.');
  req(f.ay,0,'f_ay','Select the academic year.');req(f.term,0,'f_term','Select the term.');req(f.sid,0,'f_sid','Enter your student ID number.');req(f.prog,0,'f_prog','Select your degree program.');
  req(f.year,0,'f_year','Select your year level.');req(f.adv,0,'f_adv','Select your thesis adviser.');req(f.conf,0,'f_conf','Enter the activity title.');
  req(f.start,0,'f_start','Enter the start date.');req(f.end,0,'f_end','Enter the end date.');
  /* closed lists and dates are checked against the allowed values: the screens and the Sheet trust them (security review, 4 Dec 2026) */
  if(f.ay&&AYS.indexOf(f.ay)<0)add(0,'f_ay','Select the academic year from the list.');
  if(f.term&&TERMS.indexOf(f.term)<0)add(0,'f_term','Select the term from the list.');
  if(f.scope&&!CAP[f.scope])add(0,'f_scope','Select where the activity takes place from the list.');
  const isDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v))&&!isNaN(Date.parse(v));
  if(f.start&&!isDate(f.start))add(0,'f_start','Enter the start date as a date.');
  if(f.end&&!isDate(f.end))add(0,'f_end','Enter the end date as a date.');
  if(!Array.isArray(f.exp))f.exp=[];
  if(f.exp.length>EXPENSE_TYPES.length+1||f.exp.some(x=>!x||EXPENSE_TYPES.concat('Per diem').indexOf(x.type)<0||String(x.remarks||'').length>200))add(2,'ex_0','One of the expense rows is not valid. Reload the page and try again.');
  [['etype','f_etype'],['index','f_index'],['cls','f_title'],['ptype','f_title'],['year','f_year'],['prog','f_prog'],['adv','f_adv'],['name','f_name']].forEach(k=>{if(String(f[k[0]]==null?'':f[k[0]]).length>200)add(0,k[1],'One of the entries is too long (200 characters at most).')});
  if(f.start&&f.end&&f.end<f.start)add(0,'f_end','The end date is before the start date.');
  req(f.venue,0,'f_venue','Enter the venue.');req(f.org,0,'f_org','Enter the organizer.');req(f.etype,0,'f_etype','Select the type of activity.');if(f.etype&&ACTIVITY_TYPES.indexOf(f.etype)<0)add(0,'f_etype','Select the type of activity from the list.');req(f.scope,0,'f_scope','Select where the activity takes place.');
  [['sid','f_sid'],['conf','f_conf'],['venue','f_venue'],['org','f_org'],['title','f_title'],['cof','f_title'],['cos','f_title']].forEach(k=>{if(String(f[k[0]]==null?'':f[k[0]]).length>200)add(0,k[1],'One of the entries is too long (200 characters at most).')});
  /* publication details are asked only for a conference (rc.9) */
  if(isConf(f.etype)){req(f.index,1,'f_index','Select where the paper is indexed.');req(f.title,1,'f_title','Enter the title of the paper.')}
  const t=round2(f.exp.reduce((s,x)=>s+(Number(x.amount)||0),0)),cap=CAP[f.scope];
  if(f.exp.some(x=>Number(x.amount)<0))add(2,'ex_0','Amounts cannot be negative.');
  else if(!(t>0))add(2,'ex_0','Enter at least one projected expense amount.');
  else if(cap&&t>cap)add(2,'ex_0','The proposed budget of ₱'+money(t)+' is above the ₱'+money(cap)+' limit for '+regionLabel(f.scope)+'. Reduce the amounts to ₱'+money(cap)+' or less.');
  if(!f.file)add(3,'f_filebtn','Attach the single PDF that holds the required documents.');
  if(!f.attConfirm)add(3,'f_attconfirm','Confirm that every required document is attached.');
  if(!f.privacy)add(4,'f_privacy','Accept the data privacy notice to submit.');
  if(!f.brand)add(4,'f_brand','Tick this box to confirm the branding requirements.');
  return e;
}
C.validateForm=validateForm;

/* ---------- reports (1.0.0-rc.8): monthly and per academic year ----------
   period = {kind:'month', ym:'2026-10'} or {kind:'ay', ay:'2627'}.
   Monthly: what HAPPENED in that calendar month (Manila time), across every application.
   Per academic year: every application filed under that academic year (all terms), whatever month it happened in. */
const manilaYM=ts=>ts?new Date(ts+288e5).toISOString().slice(0,7):'';
const manilaDay=ts=>ts?new Date(ts+288e5).toISOString().slice(0,10):'';
const AY_MONTHS=ay=>{const y=2000+(+ay.slice(0,2));const out=[];for(let i=0;i<12;i++){const m=(7+i)%12+1,yy=m>=8?y:y+1;out.push(yy+'-'+String(m).padStart(2,'0'))}return out}; /* August to July */
function reportData(apps,period,today){
  today=today||manilaToday();
  const isM=period.kind==='month',cohort=isM?apps:apps.filter(a=>a.ay===period.ay);
  const inP=ts=>!!ts&&(!isM||manilaYM(ts)===period.ym);
  const histIn=(a,act)=>a.history.filter(h=>h.action===act&&inP(h.at)).length;
  const sum=(xs,f)=>round2(xs.reduce((t,x)=>t+(Number(f(x))||0),0));
  const avg=xs=>xs.length?Math.round(xs.reduce((t,x)=>t+x,0)/xs.length*10)/10:null;
  const received=cohort.filter(a=>inP(a.created));
  const granted=cohort.filter(a=>a.grant&&inP(a.grant.at));
  const posted=cohort.filter(a=>a.post&&a.post.submittedAt&&inP(a.post.submittedAt));
  const reimb=cohort.filter(a=>a.post&&a.post.summary&&inP(a.post.summary.at));
  const filed=cohort.filter(a=>a.report&&inP(a.report.at));
  const overdue=cohort.filter(a=>a.status==='approved'&&(a.post.status==='none'||!a.post.status||a.post.status==='returned')&&dueDate(a)<today);
  const by=(xs,key,val)=>{const o={};xs.forEach(a=>{const k=key(a)||'(none)';o[k]=o[k]||{n:0,amt:0};o[k].n++;o[k].amt=round2(o[k].amt+(Number(val(a))||0))});return Object.keys(o).sort((x,y)=>o[y].amt-o[x].amt||o[y].n-o[x].n||x.localeCompare(y)).map(k=>({key:k,n:o[k].n,amt:o[k].amt}))};
  const vt=a=>a.post.verify&&a.post.verify.total||0;
  const d={
    period,label:isM?(MONTHS[+period.ym.slice(5)-1]+' '+period.ym.slice(0,4)):('AY 20'+period.ay.slice(0,2)+'–20'+period.ay.slice(2)),
    basis:isM?'Activity in this month (Manila time), across every application.':'Every application filed under this academic year, all terms.',
    counts:{received:received.length,endorsed:cohort.reduce((t,a)=>t+histIn(a,'Endorsed'),0),returned:cohort.reduce((t,a)=>t+histIn(a,'Returned to student'),0),
      rejected:cohort.reduce((t,a)=>t+histIn(a,'Rejected'),0),granted:granted.length,posted:posted.length,reimbursed:reimb.length,filed:filed.length,overdue:overdue.length},
    money:{projected:sum(received,projected),granted:sum(granted,a=>a.grant.total),reimbursed:sum(reimb,vt)},
    days:{toGrant:avg(granted.map(a=>daysBetween(manilaDay(a.created),manilaDay(a.grant.at)))),
      grantToFiled:avg(filed.filter(a=>a.grant).map(a=>daysBetween(manilaDay(a.grant.at),manilaDay(a.report.at))))},
    byDegree:by(granted,a=>a.program,a=>a.grant.total),
    byLocation:by(granted,a=>regionLabel(a.conf.scope),a=>a.grant.total),
    byFund:by(granted,a=>a.grant.fund,a=>a.grant.total),
    reimbByFund:by(reimb,a=>a.grant&&a.grant.fund,vt),
    overdue:overdue.map(a=>({ref:a.ref,id:a.id,student:a.studentName,due:dueDate(a),days:daysBetween(dueDate(a),today)})).sort((x,y)=>y.days-x.days),
    list:cohort.filter(a=>inP(a.created)||(a.grant&&inP(a.grant.at))||(a.post&&a.post.summary&&inP(a.post.summary.at))||(a.report&&inP(a.report.at))).sort((x,y)=>x.ref<y.ref?-1:1)
      .map(a=>({id:a.id,ref:a.ref,student:a.studentName,program:a.program,conference:a.conf.title,status:info(a).label,projected:projected(a),granted:a.grant?a.grant.total:null,reimbursed:a.post&&a.post.summary?vt(a):null,rfp:a.report?a.report.rfp:''}))
  };
  if(!isM){
    d.byTerm=TERMS.map(t=>{const xs=cohort.filter(a=>a.term===t);return {key:t.replace('Term','Term '),n:xs.length,granted:xs.filter(a=>a.grant).length,amt:sum(xs.filter(a=>a.grant),a=>a.grant.total),reimbursed:sum(xs.filter(a=>a.post&&a.post.summary),vt)}});
    d.byMonth=AY_MONTHS(period.ay).map(ym=>({key:MONTHS[+ym.slice(5)-1]+' '+ym.slice(0,4),received:cohort.filter(a=>manilaYM(a.created)===ym).length,
      granted:cohort.filter(a=>a.grant&&manilaYM(a.grant.at)===ym).length,amt:sum(cohort.filter(a=>a.grant&&manilaYM(a.grant.at)===ym),a=>a.grant.total),
      reimbursed:sum(cohort.filter(a=>a.post&&a.post.summary&&manilaYM(a.post.summary.at)===ym),vt),filed:cohort.filter(a=>a.report&&manilaYM(a.report.at)===ym).length}));
  }
  return d;
}
/* the months that have any activity, newest first, for the month picker */
const reportMonths=apps=>{const s=new Set([manilaYM(now())]);apps.forEach(a=>{[a.created,a.grant&&a.grant.at,a.post&&a.post.submittedAt,a.post&&a.post.summary&&a.post.summary.at,a.report&&a.report.at].forEach(t=>{if(t)s.add(manilaYM(t))})});return Array.from(s).filter(Boolean).sort().reverse()};
Object.assign(C,{reportData,reportMonths,manilaYM,AY_MONTHS});

/* the columns written to the Google Sheet, one row per application. getFiles() returns the files table. */
C.makeSheetCols=function(getFiles){
const SHEET_COLS=[
 ['Reference',a=>a.ref],['Student email',a=>a.studentEmail],['Academic year',a=>a.ay],['Term',a=>a.term],['Status',a=>info(a).label],['Student',a=>a.studentName],['Student ID',a=>a.sid],['Degree program',a=>a.program],['Year level',a=>a.year],
 ['Thesis Adviser',a=>nameOf(a.route.adviser)],['Department Chair',a=>nameOf(a.route.chair)],['Associate Dean',a=>nameOf(a.route.assoc)],['Dean',a=>nameOf(a.route.dean)],
 ['Activity',a=>a.conf.title],['Type of activity',a=>a.conf.etype],['Start date',a=>a.conf.start],['End date',a=>a.conf.end],['Venue',a=>a.conf.venue],['Organizer',a=>a.conf.org],['Activity location',a=>regionLabel(a.conf.scope)],
 ['Paper title',a=>a.paper.title],['Paper type',a=>a.paper.ptype],['Classification',a=>a.paper.cls],['Indexed in',a=>a.paper.index],['Co-authors (faculty)',a=>a.paper.coF],['Co-authors (student)',a=>a.paper.coS],
 ['Projected total (PHP)',a=>projected(a)],
 ...EXPENSE_TYPES.map((t,i)=>['Projected: '+t,a=>a.expenses[i]?a.expenses[i].amount:'']),
 ['Adviser decision',a=>dec(a,'adviser')],['Chair decision',a=>dec(a,'chair')],['Associate Dean decision',a=>dec(a,'assoc')],['Dean decision',a=>dec(a,'dean')],
 ['Grant approved (PHP)',a=>a.grant?a.grant.total:''],['Grant funding source',a=>fundsOf(a)],['Report due',a=>a.status==='approved'?dueDate(a):''],['Dean e-signature',a=>a.grant?'Signed '+fmtT(a.grant.at):''],
 ['Post-activity status',a=>a.post.status],['Article: activity title',a=>a.post.article?a.post.article.title:''],['Article: activity date',a=>a.post.article?a.post.article.date:''],['Article: activity location',a=>a.post.article?a.post.article.location:''],['Article: summary and key learnings',a=>a.post.article?a.post.article.summary:''],['Article: words',a=>a.post.article?wordCount(a.post.article.summary):''],['Actual claimed (PHP)',a=>a.post.claimedTotal||''],['Receipts (OR or invoice, merchant, amount)',a=>(a.post.items||[]).map(x=>x.or+' · '+x.merchant+' · '+x.amount).join(' | ')],['Reimbursement approved (PHP)',a=>a.post.verify&&a.post.verify.total!=null?a.post.verify.total:''],['Verified by',a=>a.post.verify&&a.post.verify.by||''],['Report no.',a=>a.report?a.report.no:''],['RFP no.',a=>a.report?a.report.rfp:''],['RFP recorded',a=>a.report?fmtT(a.report.at):''],
 ['Files',a=>Object.values(getFiles()).filter(f=>f.appId===a.id&&f.name).map(f=>f.name).join(' | ')],['Privacy consent',a=>a.privacy?fmtT(a.privacy.at):''],['Submitted',a=>fmtT(a.created)],['Last updated',a=>fmtT(a.updated)]
];
function dec(a,r){const d=a.decisions[r];return d?d.d+' '+fmtT(d.at):''}
  return SHEET_COLS;
};
return C;
});
