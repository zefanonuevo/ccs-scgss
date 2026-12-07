/* CCS SCGSS v3.0 screens, part 2: tracking, verification, Summary of Expenses, Google records, notifications, settings, simulation. */
(function(C){
"use strict";
const {$,$$,money,esc,fmtT,fmtD,fmtSize,round2}=C.u;
const E=C.E,D=()=>C.db,R=C.R,ACT=C.ACT,state=C.state,CH=C.CH,CHAIN=C.CHAIN;
const u=()=>state.user,toast=m=>C.toast(m);
const opt=(v,l,sel)=>'<option value="'+esc(v)+'"'+(sel?' selected':'')+'>'+esc(l)+'</option>';
/* a cell that starts with = + - @ (or tab, CR) would run as a formula in Excel or Sheets; a leading ' keeps it as text. Numbers are left alone. */
const csv=rows=>rows.map(r=>r.map(c=>{const n=typeof c==='number';c=String(c==null?'':c);if(!n&&/^[=+\-@\t\r]/.test(c))c="'"+c;return /[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(',')).join('\r\n');
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/csv'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}

/* ---------- tracking table ---------- */
const TF={q:'',g:'',p:'',k:'',f:''};
R.track=function(){
  const all=D().apps,keys=Array.from(new Set(all.map(a=>a.key))).sort();
  const list=all.filter(a=>C.matches(a,TF.q)&&(!TF.g||C.info(a).group===TF.g)&&(!TF.p||a.program===TF.p)&&(!TF.k||a.key===TF.k)&&(!TF.f||C.fundsOf(a).toLowerCase().indexOf(TF.f.toLowerCase())>-1));
  $('#trackBody').innerHTML='<div class="screen"><div class="screen-bar"><b>All applications</b><span class="mono">Role: '+esc(u().label)+'</span></div><div class="screen-body">'+
   '<div class="row"><div class="field"><label for="t_q">Search</label><input id="t_q" type="search" value="'+esc(TF.q)+'" placeholder="Reference, student, activity, program"></div>'+
   '<div class="field"><label for="t_g">Stage</label><select id="t_g"><option value="">All</option>'+[['pending','In approval'],['returned','Returned'],['approved','Approved, report due'],['post','Report or reimbursement'],['completed','Completed'],['rejected','Rejected']].map(g=>opt(g[0],g[1],TF.g===g[0])).join('')+'</select></div>'+
   '<div class="field"><label for="t_p">Degree program</label><select id="t_p"><option value="">All</option>'+C.PROGRAMS.map(p=>opt(p[0],p[0],TF.p===p[0])).join('')+'</select></div>'+
   '<div class="field"><label for="t_k">AY and term</label><select id="t_k"><option value="">All</option>'+keys.map(k=>opt(k,k,TF.k===k)).join('')+'</select></div>'+
   '<div class="field"><label for="t_f">Funding source contains</label><input id="t_f" type="search" value="'+esc(TF.f)+'" placeholder="Any funding source"></div></div>'+
   '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center"><span class="muted">'+list.length+' of '+all.length+' applications</span><button class="btn sec sm" data-act="trkcsv">Export filtered rows (CSV)</button></div>'+
   (list.length?'<div class="tbl"><table><thead><tr><th>Reference</th><th>Student</th><th>Activity</th><th>Stage</th><th>Next action by</th><th>Funding</th><th class="r">Approved (₱)</th><th>RFP</th><th>Updated</th></tr></thead><tbody>'+
   list.sort((a,b)=>b.updated-a.updated).map(a=>{const i=C.info(a);return '<tr><td><button class="lnk mono" data-open="'+a.id+'">'+esc(a.ref)+'</button></td><td>'+esc(a.studentName)+' <span class="muted">· '+a.program+'</span></td><td>'+esc(a.conf.title)+'</td><td><span class="pill '+i.cls+'">'+esc(i.label)+'</span></td><td>'+esc(i.by)+(i.who&&a.status==='pending'?'<div class="muted">'+esc(i.who)+'</div>':'')+'</td><td>'+(C.fundsOf(a)?esc(C.fundsOf(a)):'<span class="muted">Not yet set</span>')+'</td><td class="r num">'+(a.grant?money(a.grant.total):'–')+'</td><td class="mono">'+(a.report?esc(a.report.rfp):'–')+'</td><td class="mono muted">'+fmtT(a.updated).slice(5)+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty-note">No applications match these filters.</div>')+'</div></div>';
};
document.addEventListener('input',e=>{const m={t_q:'q',t_g:'g',t_p:'p',t_k:'k',t_f:'f'};if(m[e.target.id]){TF[m[e.target.id]]=e.target.value;const p=e.target.selectionStart;R.track();const el=$('#'+e.target.id);if(el){el.focus();try{el.setSelectionRange(p,p)}catch(x){}}}});
ACT.trkcsv=()=>{const all=D().apps.filter(a=>C.matches(a,TF.q)&&(!TF.g||C.info(a).group===TF.g)&&(!TF.p||a.program===TF.p)&&(!TF.k||a.key===TF.k));download('applications-'+new Date().toISOString().slice(0,10)+'.csv',csv([C.SHEET_COLS.map(c=>c[0])].concat(all.map(a=>C.SHEET_COLS.map(c=>c[1](a))))))};

/* ---------- verification (Administrative Assistant) ---------- */
const VS={f:'submitted'};
const postApps=()=>D().apps.filter(a=>a.post.status!=='none');
R.verify=function(){
  const all=postApps(),f={submitted:a=>a.post.status==='submitted'||a.status==='verified'&&!a.post.summary,returned:a=>a.post.status==='returned',dean:a=>a.post.status==='dean',verified:a=>a.post.status==='verified'&&!!a.post.summary,all:()=>true};
  if(C.verifySel){VS.sel=C.verifySel;C.verifySel=null}
  const list=all.filter(f[VS.f]);
  $('#verifyBody').innerHTML='<div class="kpis chips">'+[['submitted','For verification'],['returned','Returned to student'],['dean','With the Dean'],['verified','Approved by the Dean'],['all','All reports']].map(c=>'<button type="button" class="kpi" data-act="vfilter" data-f="'+c[0]+'" aria-pressed="'+(VS.f===c[0])+'"><b>'+all.filter(f[c[0]]).length+'</b><span>'+c[1]+'</span></button>').join('')+'</div>'+
   '<div class="card" style="margin-top:14px">'+(list.length?'<div class="tbl"><table class="stk"><thead><tr><th>Reference</th><th>Student</th><th>Activity</th><th class="r">Grant (₱)</th><th class="r">Listed (₱)</th><th>Report</th><th></th></tr></thead><tbody>'+list.map(a=>'<tr'+(a.id===VS.sel?' class="sel"':'')+'><td class="mono">'+esc(a.ref)+'</td><td>'+esc(a.studentName)+'</td><td>'+esc(a.conf.title)+'</td><td class="r num">'+money(a.grant.total)+'</td><td class="r num">'+money(a.post.claimedTotal)+'</td><td>'+(C.info(a).label)+'</td><td><button class="btn sm" data-act="vopen" data-id="'+a.id+'">Open</button></td></tr>').join('')+'</tbody></table></div>':'<div class="empty-note">No reports in this list.</div>')+'</div><div id="vpanel" style="margin-top:14px"></div>';
  if(VS.sel&&D().apps.some(a=>a.id===VS.sel))panel(D().apps.find(a=>a.id===VS.sel));
};
ACT.vfilter=t=>{VS.f=t.dataset.f;VS.sel=null;R.verify()};
ACT.vopen=t=>{VS.sel=t.dataset.id;R.verify();$('#vpanel').scrollIntoView({behavior:'smooth'})};
function panel(a){
  const p=a.post,v=p.verify,legacy=a.status==='verified'&&!p.summary,edit=(a.status==='approved'&&p.status==='submitted'||legacy)&&u().role==='admin',ro=!edit;
  const dis=ro?' disabled':'',done=(a.status==='verified'&&!!p.summary)||a.status==='completed';
  const said=k=>k==='report'?(p.reportId?'<span class="pill p-ok">Uploaded</span>':'<span class="pill p-warn">Missing</span>'):k==='article'?(p.article&&p.posterId?'<span class="pill p-ok">'+C.wordCount(p.article.summary)+' words, graphic</span>':'<span class="pill p-warn">Missing</span>'):(p.docs&&p.docs[k]?'<span class="pill p-ok">Included</span>':'<span class="pill p-warn">Not included</span>');
  const docRows=C.REQ_CHECK.map((r,i)=>'<tr><td>'+(i<C.REQ_POST.length?(i+1)+'. ':'')+r[1]+'</td><td>'+said(r[0])+'</td><td><input type="checkbox" class="vk" data-k="'+r[0]+'" aria-label="Verified: '+r[1]+'"'+(v&&v.checks[r[0]]?' checked':'')+dis+'></td><td><input type="checkbox" class="vq" data-k="'+r[0]+'" aria-label="Return to the student: '+r[1]+'"'+(v&&v.returns&&v.returns[r[0]]?' checked':'')+dis+'></td><td><input class="vr" data-k="'+r[0]+'" aria-label="Remarks for '+r[1]+'" value="'+esc(v&&v.remarks[r[0]]||'')+'" style="width:100%"'+dis+'></td></tr>').join('');
  const itemRows=p.items.map((l,i)=>{
    const w=v&&v.items&&v.items[i],ex=a.expenses.find(e=>e.type===l.type),pre=w&&w.approved!=null?w.approved:l.amount;
    return '<tr><td>'+esc(l.type)+'</td><td><input class="vo" aria-label="OR or invoice number for '+esc(l.type)+'" value="'+esc(w?w.or:l.or)+'" maxlength="40" style="width:100%"'+dis+'></td><td><input class="vm" aria-label="Merchant name for '+esc(l.type)+'" value="'+esc(w?w.merchant:l.merchant)+'" maxlength="80" style="width:100%"'+dis+'></td>'+
     '<td class="r num">'+money(l.amount)+'</td><td class="r"><input class="va" type="number" min="0" step="0.01" value="'+pre+'" aria-label="Approved amount for '+esc(l.type)+'" style="width:110px;text-align:right"'+dis+'></td>'+
     '<td><input class="vf" type="text" maxlength="80" value="'+esc(w&&w.fund?w.fund:a.grant.fund)+'" placeholder="Funding source" aria-label="Funding source for '+esc(l.type)+'" style="width:100%"'+dis+'></td><td><input class="vw" value="'+esc(w&&w.why||'')+'" aria-label="Remarks for '+esc(l.type)+'" style="width:100%"'+dis+'></td></tr>'}).join('');
  $('#vpanel').innerHTML='<div class="screen"><div class="screen-bar"><b>'+esc(a.ref)+' · '+esc(a.studentName)+'</b><span style="display:flex;gap:8px;align-items:center"><span class="mono">'+(ro?'Read only':'Role: Administrative Assistant')+'</span><button type="button" class="btn sm sec" data-act="vfull">'+($('#vpanel').classList.contains('is-full')?'Exit full page':'Full page')+'</button></span></div><div class="screen-body">'+
   '<div class="kpis"><div class="kpi"><b>₱'+money(a.grant.total)+'</b><span>Total amount of grant approved by the Dean</span></div><div class="kpi"><b>₱'+money(p.claimedTotal)+'</b><span>Listed by the student</span></div><div class="kpi"><b id="vs_appr">₱0</b><span>Approved for reimbursement</span></div><div class="kpi"><b id="vs_left">₱0</b><span>Left of the grant</span></div></div>'+
   '<div class="grid g2" style="margin-top:12px"><dl class="who"><dt>Activity</dt><dd>'+esc(a.conf.title)+'</dd><dt>Program</dt><dd>'+a.program+' · '+esc(a.studentName)+'</dd><dt>Report</dt><dd>Version '+p.cycle+' · submitted '+fmtT(p.submittedAt)+'</dd></dl>'+
   '<div>'+(p.missingNote?'<div class="callout">Student\'s explanation for documents not in the PDF: '+esc(p.missingNote)+'</div>':'')+(v&&p.status==='returned'?'<div class="callout">Returned: '+esc(v.overall)+'</div>':'')+(p.deanReturn&&p.status==='submitted'?'<div class="callout warn"><b>Returned by the Dean</b> ('+esc(p.deanReturn.by)+', '+fmtT(p.deanReturn.at)+'): '+esc(p.deanReturn.note)+'</div>':'')+(legacy?'<div class="callout">Verified before the Dean\'s approval step was added. Send the summary to the Dean to get it approved and signed.</div>':'')+'</div></div>'+
   '<h3>Documents</h3>'+C.docsHTML(a,true)+
   '<h3>Document Checklist</h3><p class="muted">Tick each item you verified (1 to 6 are in the consolidated PDF, in order), or flag it to return to the student.</p><div class="tbl"><table class="stk"><thead><tr><th>Item</th><th>Student says</th><th>Verified</th><th>Return</th><th>Remarks, changes or corrections</th></tr></thead><tbody>'+docRows+'</tbody></table></div>'+
   '<h3>Reimbursement per Item</h3><p class="muted">Check each expense against its receipt or invoice in the PDF. You can correct the OR or invoice number, the merchant name, the amount and the funding source, and add a remark for each item.</p><div class="tbl"><table class="stk"><thead><tr><th>Expense</th><th>OR or invoice no.</th><th>Merchant</th><th class="r">Listed (₱)</th><th class="r">Approved (₱)</th><th>Funding source</th><th>Remarks</th></tr></thead><tbody>'+itemRows+'</tbody><tfoot><tr><th colspan="3">Total · grant ₱'+money(a.grant.total)+'</th><th class="r num">'+money(p.claimedTotal)+'</th><th class="r num" id="va_total">0</th><th colspan="2" id="va_note" class="muted" style="text-transform:none;letter-spacing:0;font-weight:400"></th></tr></tfoot></table></div>'+
   (p.article?'<div class="card" style="margin-top:12px">'+C.articleHTML(a)+'</div>':'')+clarifyHTML(a)+
   '<div class="field"><label for="v_overall">Overall remarks</label><textarea id="v_overall" rows="2"'+dis+'>'+esc(v&&v.overall||'')+'</textarea></div><div class="msg" id="v_msg" style="color:var(--bad);font-size:12px"></div>'+
   (edit?'<p class="muted">When all three requirements are verified and the amounts are final, send the validated Summary of Expenses to the Dean. It can be downloaded or printed only after the Dean approves and signs it.</p><div style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn" data-act="vverify">Verify and send the summary to the Dean</button>'+(legacy?'':'<button class="btn warn" data-act="vreturn">Return to student</button><button class="btn sec" data-act="vsave">Save progress</button>')+'</div>'
     :p.status==='dean'?'<div class="callout">Verified by '+esc(v.by)+' on '+fmtT(v.at)+'. The Summary of Expenses (₱'+money(v.total)+') is with <b>'+esc(C.nameOf(a.route.dean))+'</b> for approval and signature.</div>'
     :done&&p.summary?'<div class="callout ok">Approved and signed by '+esc(p.summary.by)+' on '+fmtT(p.summary.at)+'. Reimbursement ₱'+money(v.total)+'.</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"><button class="btn" data-act="rdl" data-id="'+a.id+'">Download the Summary of Expenses</button><button class="btn sec" data-act="rptopen" data-id="'+a.id+'">Open it'+(a.status==='verified'&&u().role==='admin'?' and record the RFP':'')+'</button></div>'
     :done?'<div class="callout ok">Filed at the FAO before the Dean\'s approval step was added.</div>':'<div class="callout">Waiting for the student.</div>')+
   '</div></div>';
  vTotals();
}
/* The Administrative Assistant asks the Dean about a funding source or a final approved amount, without leaving the verification screen */
function clarifyThread(a){
  const d=a.route.dean,list=a.comments.filter(c=>c.topic||c.email===d||(c.to&&c.to.indexOf(d)>-1));
  return list.length?list.map(c=>C.commentItem(c,u().email)).join(''):'<p class="muted">No questions yet.</p>';
}
function clarifyHTML(a){
  const dean=C.nameOf(a.route.dean),items=a.post.items,ask=u().role==='admin';
  return '<div class="card" style="margin-top:12px"><h3>Clarify with the '+(a.route.dean!==D().settings.dean?'approver':'Dean')+'</h3><p class="muted">Ask '+esc(dean)+' about a funding source or a final approved amount. They are notified by email and in-app, and answer in Messages on the application page. The conversation shows here.</p>'+
   '<div class="thread" id="q_thread" style="margin-top:8px">'+clarifyThread(a)+'</div>'+
   (ask?'<div class="row" style="margin-top:10px"><div class="field"><label for="q_item">About</label><select id="q_item"><option value="">All items</option>'+items.map(l=>opt(l.type+' · '+l.or,l.type+' · '+l.or+' · ₱'+money(l.amount))).join('')+'</select></div>'+
   '<div class="field"><label for="q_kind">Topic</label><select id="q_kind"><option>Funding source</option><option>Final approved amount</option><option>Other</option></select></div></div>'+
   '<div class="field" style="margin-top:8px"><label for="q_text">Your question</label><textarea id="q_text" rows="2" placeholder="For example: May the airfare be charged to the College Fund instead of the Dean\'s Office fund?"></textarea></div><div class="msg" id="q_msg" style="color:var(--bad);font-size:12px"></div><button type="button" class="btn sec" data-act="askdean" style="margin-top:6px">Send to '+esc(dean)+'</button>':'')+'</div>';
}
ACT.askdean=async function(){
  const a=D().apps.find(x=>x.id===VS.sel),t=$('#q_text').value,item=$('#q_item').value;
  const r=await E.comment(u(),a,t,[],[a.route.dean],{kind:$('#q_kind').value,item});
  if(r.err){$('#q_msg').textContent=r.err;return}
  $('#q_text').value='';$('#q_msg').textContent='';$('#q_thread').innerHTML=clarifyThread(D().apps.find(x=>x.id===a.id));toast('Sent. '+C.nameOf(a.route.dean)+' was notified by email and in-app. Your entries above are kept.');
};
function vTotals(){const el=$('#va_total');if(!el)return;const t=round2($$('.va').reduce((s,i)=>s+(Number(i.value)||0),0)),a=D().apps.find(x=>x.id===VS.sel),g=a.grant.total,over=t>g;el.textContent=money(t);
  $('#vs_appr').textContent='₱'+money(t);$('#vs_left').textContent='₱'+money(round2(g-t));$('#vs_left').style.color=over?'var(--bad)':'';
  $('#va_note').textContent=over?'Above the ₱'+money(g)+' grant approved by the Dean.':'Within the grant of ₱'+money(g)+'.';$('#va_note').style.color=over?'var(--bad)':''}
document.addEventListener('input',e=>{if(e.target.classList&&e.target.classList.contains('va'))vTotals()});
document.addEventListener('change',e=>{const c=e.target;if(!c.classList)return;
  if(c.classList.contains('vq')&&c.checked){const k=$('.vk[data-k="'+c.dataset.k+'"]');if(k)k.checked=false}
  if(c.classList.contains('vk')&&c.checked){const q=$('.vq[data-k="'+c.dataset.k+'"]');if(q)q.checked=false}});
function vCollect(){return {checks:Object.fromEntries($$('.vk').map(c=>[c.dataset.k,c.checked])),returns:Object.fromEntries($$('.vq').map(c=>[c.dataset.k,c.checked])),remarks:Object.fromEntries($$('.vr').map(i=>[i.dataset.k,i.value])),
  items:$$('.va').map((i,n)=>({approved:i.value,fund:$$('.vf')[n].value,or:$$('.vo')[n].value,merchant:$$('.vm')[n].value,why:$$('.vw')[n].value})),overall:$('#v_overall').value}}
async function vDo(mode,okMsg){const a=D().apps.find(x=>x.id===VS.sel),r=await E.postReview(u(),a,vCollect(),mode);if(r.err){$('#v_msg').textContent=r.err;toast(r.err);return}toast(okMsg);R.verify()}
/* the verification panel, full page and back; inputs keep working */
ACT.vfull=t=>{const p=$('#vpanel'),on=!p.classList.contains('is-full');p.classList.toggle('is-full',on);document.body.classList.toggle('fv-open',on);t.textContent=on?'Exit full page':'Full page';p.scrollTop=0};
ACT.vverify=()=>vDo('verify','Verified and sent to the Dean for approval. The student was notified.');
ACT.vreturn=()=>vDo('return','Returned to the student with the requirements to clarify.');
ACT.vsave=()=>vDo('save','Progress saved.');

/* ---------- Student Grant Support Summary of Expenses ---------- */
const FAO='FAO';
const dShort=ts=>fmtD(fmtT(ts).slice(0,10));
/* an endorser appears with the date they endorsed. If the same person already endorsed as the Thesis Adviser, the repeated step shows that date and says so. */
function signInfo(a,r){
  const d=a.decisions[r];if(!d)return '';
  if(d.d==='skipped'&&d.inPlace)return 'Not required: approves the grant in the Dean\'s place';
  if(d.d==='skipped'){const k=C.CHAIN.find(x=>a.decisions[x]&&a.decisions[x].email===d.email&&a.decisions[x].d==='endorsed');return 'Endorsed on '+(k?dShort(a.decisions[k].at)+' as '+CH[k].label:'')}
  return 'Endorsed on '+dShort(d.at);
}
const apprLabel=a=>a.route.dean!==D().settings.dean?'Associate Dean, approving in the Dean\'s place':'Dean';
const rptItems=a=>a.post.verify.items.filter(x=>x.approved>0); /* the summary carries the final approved amounts only */
C.rptItems=rptItems;
const m2=n=>Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const PHP=n=>'PHP '+m2(n);
const dLong=ts=>dShort(ts);
/* who signs the summary: the Dean's approval since 1.0.0-rc.6; for a report filed before that, the grant approval and its signature */
function soeSigner(a){
  const s=a.post.summary;
  if(s)return {name:s.by,title:s.inPlace?'Associate Dean, for the Dean, College of Computer Studies':'Dean, College of Computer Studies',at:s.at,sig:s.signature};
  return {name:a.grant.by,title:'Dean, College of Computer Studies',at:a.grant.at,sig:a.grant.signature||null};
}
/* endorsers in order; a skipped step shows why */
function endorseCells(a){
  return ['adviser','chair','assoc'].map(r=>({label:CH[r].label,name:C.nameOf(a.route[r]),when:signInfo(a,r)||'–'})).concat([{label:apprLabel(a),name:a.grant.by,when:'Approved on '+dShort(a.grant.at)}]);
}
/* The Student Grant Support Summary of Expenses (renamed rc.9), laid out as the College's form (template received 19 Nov 2026) */
function reportHTML(a){
  const p=a.post,v=p.verify,g=a.grant,items=rptItems(a),sg=soeSigner(a),ec=endorseCells(a);
  return '<div class="paper" id="rptPaper">'+
   '<div class="rp-head"><div class="rp-brand"><img class="rp-logo" src="img/ccs-logo.png" alt="College of Computer Studies"><div><p class="rp-org">De La Salle University · College of Computer Studies</p><h3>Student Grant Support Summary of Expenses</h3></div></div>'+(a.report?'<div class="rp-no"><span>Filed at FAO '+dShort(a.report.at)+'</span><span>RFP '+esc(a.report.rfp)+'</span></div>':'')+'</div>'+
   '<table class="rp"><tr><th>Application Reference<br><span class="muted2">(for CCS use)</span></th><td class="mono">'+esc(a.ref)+'</td><th>Academic Year, Term</th><td>'+esc(C.ayLabel(a.ay).replace('–','-')+', '+a.term.replace('Term','Term '))+'</td></tr>'+
   '<tr><th>Student</th><td>'+esc(a.studentName)+'</td><th>ID Number • Program</th><td>'+esc(a.sid)+' • '+a.program+'</td></tr>'+
   '<tr><th>Thesis Adviser</th><td>'+esc(C.nameOf(a.route.adviser))+'</td><th>Location Category</th><td>'+esc(C.regionLabel(a.conf.scope))+'</td></tr>'+
   '<tr><th>Activity Title</th><td>'+esc(a.conf.title)+'</td><th>Organizer</th><td>'+esc(a.conf.org)+'</td></tr>'+
   '<tr><th>Dates</th><td>'+esc(fmtD(a.conf.start)+' to '+fmtD(a.conf.end))+'</td><th>Venue</th><td>'+esc(a.conf.venue)+'</td></tr>'+
   (a.paper&&a.paper.title?'<tr><th>Paper</th><td colspan="3">'+esc(a.paper.title)+' ('+esc(a.paper.ptype)+', '+esc(a.paper.index)+')</td></tr>':'')+'<tr><th>Type of Activity</th><td colspan="3">'+esc(a.conf.etype)+'</td></tr></table>'+
   '<table class="rp" style="margin-top:10px"><tr><th>Total Approved Grant</th><td class="r"><b>'+PHP(g.total)+'</b></td><th>Funding Source</th><td>'+esc(g.fund)+'</td></tr></table>'+
   '<p class="rp-h">Endorsements and Approval</p><table class="rp rp-sign"><tr>'+ec.map(c=>'<th>'+esc(c.label)+'</th>').join('')+'</tr><tr>'+ec.map(c=>'<td><b>'+esc(c.name)+'</b><br><span class="muted2">'+esc(c.when)+'</span></td>').join('')+'</tr></table>'+
   '<p class="rp-h">Summary of Expenses</p><table class="rp"><tr><th>#</th><th>Expense</th><th>OR or Invoice No.</th><th>Merchant</th><th class="r">Approved Amount (PHP)</th><th>Funding Source</th></tr>'+
   items.map((l,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(l.type)+'</td><td class="mono">'+esc(l.or)+'</td><td>'+esc(l.merchant)+'</td><td class="r">'+m2(l.approved)+'</td><td>'+esc(l.fund)+'</td></tr>').join('')+
   '<tr><th colspan="4">Total Approved Amount for Reimbursement</th><th class="r">'+PHP(v.total)+'</th><th></th></tr></table>'+
   '<table class="rp rp-sign" style="margin-top:14px"><tr><td><b>Prepared by:</b><div class="sigspace"></div><b>'+esc(v.by)+'</b><br>Administrative Assistant<br><span class="muted2">'+dShort(v.at)+'</span></td>'+
   '<td><b>Verified and Approved by:</b><div class="sigspace">'+(p.status==='dean'?'<span class="muted2">Awaiting the Dean\'s signature</span>':/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(sg.sig||'')?'<img class="sigimg" src="'+esc(sg.sig)+'" alt="Signature of '+esc(sg.name)+'">':'')+'</div><b>'+esc(sg.name)+'</b><br>'+esc(sg.title)+'<br><span class="muted2">'+(p.status==='dean'?'Not yet approved':dShort(sg.at))+'</span></td></tr></table>'+
   '<p class="rp-foot">Generated '+fmtT(Date.now())+' from CCS Student Grant Support.</p></div>';
}
C.reportHTML=reportHTML;
/* The downloaded Summary of Expenses: real text, complete borders and the Dean's signature image */
const GREEN=[0.04,0.36,0.27],GREY=[0.93,0.94,0.93];
async function reportPdf(a){
  const p=a.post,v=p.verify,g=a.grant,items=rptItems(a),sg=soeSigner(a),ec=endorseCells(a),P=C.PDF,doc=new P.Doc(),CW=P.W-2*P.M;
  const sig=await P.jpegOf(sg.sig,160,52),logo=await P.jpegOf('img/ccs-logo.png',56,56);
  /* logo on the left, the title right after it (rc.7); no SOE number, the application reference identifies the form */
  const tx=logo?P.M+logo.w+12:P.M,top=30;
  if(logo)doc.image(logo,P.M,top,logo.w,logo.h);
  doc.text('DE LA SALLE UNIVERSITY · COLLEGE OF COMPUTER STUDIES',tx,top+10,8,true,GREEN);
  doc.text('Student Grant Support Summary of Expenses',tx,top+30,15,true);
  if(a.report){const r='Filed at FAO '+dShort(a.report.at)+'  ·  RFP '+a.report.rfp;doc.text(r,P.W-P.M-P.tw(r,7.5,false),top+10,7.5,false,[0.4,0.4,0.4])}
  doc.y=Math.max(top+(logo?logo.h:0),top+52)+14;
  const T=(t,o)=>Object.assign({t,b:true,fill:GREY},o||{}),c4=[110,152,100,153.3];
  doc.table(c4,[
    [T('Application Reference\n(for CCS use)'),a.ref,T('Academic Year, Term'),C.ayLabel(a.ay)+', '+a.term.replace('Term','Term ')],
    [T('Student'),a.studentName,T('ID Number • Program'),a.sid+' • '+a.program],
    [T('Thesis Adviser'),C.nameOf(a.route.adviser),T('Location Category'),C.regionLabel(a.conf.scope)],
    [T('Activity Title'),a.conf.title,T('Organizer'),a.conf.org],
    [T('Dates'),fmtD(a.conf.start)+' to '+fmtD(a.conf.end),T('Venue'),a.conf.venue],
    ...(a.paper&&a.paper.title?[[T('Paper'),{t:a.paper.title+' ('+a.paper.ptype+', '+a.paper.index+')',span:3}]]:[]),
    [T('Type of Activity'),{t:a.conf.etype||'',span:3}]]);
  doc.gap(8);
  doc.table(c4,[[T('Total Approved Grant'),{t:PHP(g.total),b:true},T('Funding Source'),g.fund]]);
  doc.gap(12);doc.block('Endorsements and Approval',10.5,true);doc.gap(2);
  const q=CW/4;
  doc.table([q,q,q,q],[ec.map(c=>T(c.label)),ec.map(c=>({t:c.name,b:true})),ec.map(c=>c.when)],{size:8.5});
  doc.gap(12);doc.block('Summary of Expenses',10.5,true);doc.gap(2);
  const ic=[22,104,86,112,86,105.3];
  doc.table(ic,[[T('#'),T('Expense'),T('OR or Invoice No.'),T('Merchant'),T('Approved Amount (PHP)',{a:'r'}),T('Funding Source')]].concat(
    items.map((l,i)=>[String(i+1),l.type,l.or,l.merchant,{t:m2(l.approved),a:'r'},l.fund]),
    [[T('Total Approved Amount for Reimbursement',{span:4}),T(PHP(v.total),{a:'r'}),T('')]]),{size:8.5});
  doc.gap(16);
  const h2=CW/2,blank={t:''};
  doc.table([h2,h2],[
    [{t:'Prepared by:',b:true},{t:'Verified and Approved by:',b:true}],
    [{t:'\n\n'},sig?{t:'',img:{jpeg:sig,w:sig.w,h:sig.h}}:{t:'\n\n'}],
    [{t:v.by,b:true},{t:sg.name,b:true}],
    ['Administrative Assistant',sg.title],
    [dShort(v.at),dShort(sg.at)]],{size:9});
  doc.gap(8);doc.block('Generated '+fmtT(Date.now())+' from CCS Student Grant Support.',7.5,false,[0.4,0.4,0.4]);
  return doc.finish();
}
/* the summary can be generated only after the Dean approves it (or, for a report filed before rc.6, once filed) */
const soeReady=a=>(a.status==='verified'&&!!a.post.summary)||a.status==='completed';
C.soeReady=soeReady;
function downloadBlob(name,blob){const x=document.createElement('a');x.href=URL.createObjectURL(blob);x.download=name;document.body.appendChild(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(x.href),2000)}
ACT.rdl=t=>{const a=D().apps.find(x=>x.id===(t.dataset.id||state.rpt));if(!a||!soeReady(a))return toast('The Summary of Expenses can be downloaded once the Dean approves it.');reportPdf(a).then(b=>{downloadBlob('SOE-'+a.ref+'.pdf',b);toast('Summary of Expenses downloaded.')}).catch(()=>toast('The summary could not be created. Try again.'))};
ACT.rprint=t=>{const a=D().apps.find(x=>x.id===(t.dataset.id||state.rpt));if(!a||!soeReady(a))return toast('The Summary of Expenses can be printed once the Dean approves it.');
  const w=window.open('','_blank');reportPdf(a).then(b=>{const url=URL.createObjectURL(b);if(w){w.location.href=url}else{downloadBlob('SOE-'+a.ref+'.pdf',b)}setTimeout(()=>URL.revokeObjectURL(url),60000)}).catch(()=>{if(w)w.close();toast('The summary could not be created. Try again.')})};
R.rpt=function(){
  const list=D().apps.filter(soeReady),waiting=D().apps.filter(a=>a.status==='approved'&&a.post.status==='dean');
  if(C.rptSel&&list.some(a=>a.id===C.rptSel))state.rpt=C.rptSel;C.rptSel=null;
  if(!list.some(a=>a.id===state.rpt))state.rpt=list[0]&&list[0].id;
  const wait=waiting.length?'<div class="callout" style="margin-bottom:10px">'+waiting.length+' summar'+(waiting.length===1?'y is':'ies are')+' with the Dean for approval: '+waiting.map(a=>esc(a.ref)).join(', ')+'.</div>':'';
  if(!list.length){$('#rptBody').innerHTML=wait+'<div class="callout">No approved summaries yet. The Summary of Expenses can be downloaded or printed once the Administrative Assistant has verified the three post-activity requirements and the Dean has approved and signed the summary.</div>';return}
  const a=D().apps.find(x=>x.id===state.rpt);
  $('#rptBody').innerHTML=wait+'<div class="row" style="max-width:640px"><div class="field"><label for="r_sel">Application</label><select id="r_sel">'+list.map(x=>opt(x.id,x.ref+' · '+x.studentName+' · ₱'+money(x.post.verify.total)+(x.report?' · RFP '+x.report.rfp:''),x.id===a.id)).join('')+'</select></div></div>'+
   '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0"><button class="btn" data-act="rdl" data-id="'+a.id+'">Download the Summary of Expenses</button><button class="btn sec" data-act="rprint" data-id="'+a.id+'">Print</button><button class="btn sec" data-act="soeview" data-id="'+a.id+'">View full page</button></div>'+
   (a.status==='completed'?'<div class="callout ok">Filed at the '+FAO+' as '+esc(a.report.no)+' on '+fmtT(a.report.at)+' by '+esc(a.report.by)+'. <b>RFP: '+esc(a.report.rfp)+'.</b> The student was emailed to check the status at Window A or B, Finance Office, St. La Salle Hall, in about 5 to 10 business days, and to bring the original receipts or invoices.</div>':
    u().role==='admin'?'<div class="card" style="margin:10px 0"><h4>Mark as Filed at the '+FAO+'</h4><p class="muted">After the Summary of Expenses is submitted to the '+FAO+', record the RFP number here. The student is then emailed with the RFP number and where to check the status.</p>'+
      '<div class="row" style="max-width:420px;margin-top:8px"><div class="field"><label for="r_rfp">RFP number</label><input id="r_rfp" maxlength="40" autocomplete="off"></div></div><div class="msg" id="r_msg" style="color:var(--bad);font-size:12px"></div><button class="btn" style="margin-top:8px" data-act="rfile">Mark filed at '+FAO+' and notify the student</button></div>':'<div class="callout">Waiting for the Administrative Assistant to record the RFP.</div>')+reportHTML(a);
};
document.addEventListener('change',e=>{if(e.target.id==='r_sel'){state.rpt=e.target.value;R.rpt()}});
ACT.rfile=async()=>{const a=D().apps.find(x=>x.id===state.rpt),r=await E.complete(u(),a,{rfp:$('#r_rfp').value});if(r.err){$('#r_msg').textContent=r.err;toast(r.err);return}toast('Filed at the '+FAO+'. The student was notified.');R.rpt()};


/* ---------- Reports (1.0.0-rc.8): monthly and per academic year, for the Dean, Associate Dean and office staff ---------- */
const RP={kind:'month',ym:'',ay:''};
const rpStat=(l,v,sub,tone)=>'<div class="stat'+(tone?' '+tone:'')+'"><span class="stat-l">'+esc(l)+'</span><b>'+v+'</b><span class="stat-s">'+sub+'</span></div>';
const rpTable=(head,rows,foot,cls)=>'<div class="tbl"><table class="stk '+(cls||'')+'"><thead><tr>'+head.map((h,i)=>'<th'+(i&&/₱|Count|Days|Grants|Received|Filed|Apps/.test(h)?' class="r"':'')+'>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
  (rows.length?rows.map(r=>'<tr>'+r.map((c,i)=>'<td'+(i&&(typeof c==='number'||/^(\d+|–)$/.test(c))?' class="r num"':'')+'>'+(typeof c==='number'?money(c):c)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+head.length+'" class="muted">Nothing in this period.</td></tr>')+'</tbody>'+
  (foot?'<tfoot><tr>'+foot.map((c,i)=>'<th'+(i&&(typeof c==='number'||/^\d+$/.test(c))?' class="r num"':'')+'>'+(typeof c==='number'?money(c):c)+'</th>').join('')+'</tr></tfoot>':'')+'</table></div>';
const days=v=>v==null?'–':v+' day'+(v===1?'':'s');
function rpData(){
  const months=C.reportMonths(D().apps);
  if(!RP.ym||months.indexOf(RP.ym)<0)RP.ym=months[0];
  if(!RP.ay){const cur=D().apps.map(a=>a.ay).sort().reverse()[0];RP.ay=C.AYS.indexOf(cur)>-1?cur:'2627'}
  return {months,d:C.reportData(D().apps,RP.kind==='month'?{kind:'month',ym:RP.ym}:{kind:'ay',ay:RP.ay})};
}
const monthName=ym=>['January','February','March','April','May','June','July','August','September','October','November','December'][+ym.slice(5)-1]+' '+ym.slice(0,4);
R.reports=function(){
  const {months,d}=rpData(),c=d.counts,m=d.money,isM=RP.kind==='month';
  const grp=(title,sub,body)=>'<div class="panel" style="margin-top:14px"><h3>'+title+'</h3>'+(sub?'<p class="muted">'+sub+'</p>':'')+body+'</div>';
  const kv=rows=>rows.map(r=>[esc(r.key),r.n,r.amt]);
  $('#repBody').innerHTML=
   '<div class="toolbar" role="group" aria-label="Report period" style="flex-wrap:wrap;align-items:flex-end;gap:10px">'+
    '<div class="seg" role="group" aria-label="Report type" style="margin:0"><button type="button" data-act="rpkind" data-k="month" aria-pressed="'+isM+'">Monthly</button><button type="button" data-act="rpkind" data-k="ay" aria-pressed="'+!isM+'">Academic year</button></div>'+
    (isM?'<div class="field"><label for="rp_m">Month</label><select id="rp_m">'+months.map(x=>opt(x,monthName(x),x===RP.ym)).join('')+'</select></div>'
        :'<div class="field"><label for="rp_ay">Academic year</label><select id="rp_ay">'+C.AYS.map(v=>opt(v,'AY 20'+v.slice(0,2)+'–20'+v.slice(2),v===RP.ay)).join('')+'</select></div>')+
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sec sm" data-act="rpcsv">Download CSV</button><button class="btn sm" data-act="rppdf">Download PDF</button></div>'+
   '</div>'+
   '<p class="muted" style="margin:10px 0 12px"><b>'+esc(isM?monthName(RP.ym):d.label)+'.</b> '+esc(d.basis)+'</p>'+
   '<div class="stats">'+
     rpStat('Applications received',c.received,'Projected ₱'+money(m.projected))+
     rpStat('Grants approved',c.granted,'₱'+money(m.granted)+' granted','')+
     rpStat('Reimbursed',c.reimbursed,'₱'+money(m.reimbursed)+' on Dean-approved summaries')+
     rpStat('Filed at the FAO',c.filed,'RFP numbers recorded')+
     rpStat('Returned or rejected',c.returned+c.rejected,c.returned+' returned · '+c.rejected+' rejected')+
     rpStat('Post-activity reports',c.posted,'submitted by students')+
     rpStat('Average days to grant',d.days.toGrant==null?'–':d.days.toGrant,'from submission to the Dean\'s approval')+
     rpStat('Overdue reports',c.overdue,c.overdue?'past the '+C.PAR_DAYS+'-day deadline today':'none overdue today',c.overdue?'attn':'')+
   '</div>'+
   (isM?'':grp('By term','Applications filed under '+esc(d.label)+', by term.',rpTable(['Term','Apps','Grants','Granted ₱','Reimbursed ₱'],d.byTerm.map(r=>[esc(r.key),String(r.n),String(r.granted),r.amt,r.reimbursed]),
      ['Total',String(d.byTerm.reduce((t,r)=>t+r.n,0)),String(d.byTerm.reduce((t,r)=>t+r.granted,0)),d.byTerm.reduce((t,r)=>round2(t+r.amt),0),d.byTerm.reduce((t,r)=>round2(t+r.reimbursed),0)]))+
     grp('Month by month','August to July. Each figure is counted in the month it happened.',rpTable(['Month','Received','Grants','Granted ₱','Reimbursed ₱','Filed'],d.byMonth.map(r=>[esc(r.key),String(r.received),String(r.granted),r.amt,r.reimbursed,String(r.filed)]))))+
   '<div class="grid g2" style="align-items:start">'+
     grp('Grants by degree program','Grants the Dean approved in this period.',rpTable(['Degree','Grants','Granted ₱'],kv(d.byDegree).map(r=>[r[0],String(r[1]),r[2]]),null,'nocq'))+
     grp('Grants by activity location','',rpTable(['Location','Grants','Granted ₱'],kv(d.byLocation).map(r=>[r[0],String(r[1]),r[2]]),null,'nocq'))+
     grp('Grants by funding source','',rpTable(['Funding source','Grants','Granted ₱'],kv(d.byFund).map(r=>[r[0],String(r[1]),r[2]]),null,'nocq'))+
     grp('Reimbursements by funding source','Summaries of Expenses the Dean approved in this period.',rpTable(['Funding source','Count','Reimbursed ₱'],kv(d.reimbByFund).map(r=>[r[0],String(r[1]),r[2]]),null,'nocq'))+
   '</div>'+
   grp('Turnaround','Calendar days, averaged over this period.','<dl class="who"><dt>Submission to grant</dt><dd>'+days(d.days.toGrant)+'</dd><dt>Grant to filing at the FAO</dt><dd>'+days(d.days.grantToFiled)+'</dd></dl>')+
   grp('Overdue post-activity reports','Approved grants whose report is past due today ('+fmtD(C.manilaToday())+').',
     rpTable(['Reference','Student','Due','Days late'],d.overdue.map(o=>['<a href="#app-'+esc(o.id)+'" class="lnk mono">'+esc(o.ref)+'</a>',esc(o.student),esc(fmtD(o.due)),String(o.days)])))+
   grp('Applications in this report',d.list.length+' application'+(d.list.length===1?'':'s')+(isM?' with activity in this month.':'.'),
     rpTable(['Reference','Student','Degree','Activity','Status','Projected ₱','Granted ₱','Reimbursed ₱','RFP No.'],d.list.map(x=>['<a href="#app-'+esc(x.id)+'" class="lnk mono">'+esc(x.ref)+'</a>',esc(x.student),esc(x.program),esc(x.conference),esc(x.status),x.projected,x.granted==null?'–':x.granted,x.reimbursed==null?'–':x.reimbursed,esc(x.rfp||'–')])));
};
document.addEventListener('change',e=>{if(e.target.id==='rp_m'){RP.ym=e.target.value;R.reports()}if(e.target.id==='rp_ay'){RP.ay=e.target.value;R.reports()}});
ACT.rpkind=t=>{RP.kind=t.dataset.k;R.reports()};
const rpName=()=>'scgss-report-'+(RP.kind==='month'?RP.ym:'AY'+RP.ay);
ACT.rpcsv=()=>{
  const {d}=rpData(),c=d.counts,m=d.money,rows=[['CCS Student Grant Support'],['Report',RP.kind==='month'?monthName(RP.ym):d.label],['Basis',d.basis],['Generated',fmtT(Date.now())],[],
    ['Figure','Count','Amount (PHP)'],['Applications received',c.received,m.projected],['Grants approved',c.granted,m.granted],['Reimbursed (Dean-approved summaries)',c.reimbursed,m.reimbursed],['Filed at the FAO',c.filed,''],['Endorsements',c.endorsed,''],['Returned to student',c.returned,''],['Rejected',c.rejected,''],['Post-activity reports submitted',c.posted,''],['Overdue post-activity reports (today)',c.overdue,''],['Average days: submission to grant',d.days.toGrant==null?'':d.days.toGrant,''],['Average days: grant to FAO filing',d.days.grantToFiled==null?'':d.days.grantToFiled,'']];
  const sec=(t,h,rs)=>{rows.push([],[t],h);rs.forEach(r=>rows.push(r))};
  if(d.byTerm)sec('By term',['Term','Applications','Grants','Granted (PHP)','Reimbursed (PHP)'],d.byTerm.map(r=>[r.key,r.n,r.granted,r.amt,r.reimbursed]));
  if(d.byMonth)sec('Month by month',['Month','Received','Grants','Granted (PHP)','Reimbursed (PHP)','Filed'],d.byMonth.map(r=>[r.key,r.received,r.granted,r.amt,r.reimbursed,r.filed]));
  sec('Grants by degree program',['Degree','Grants','Granted (PHP)'],d.byDegree.map(r=>[r.key,r.n,r.amt]));
  sec('Grants by activity location',['Location','Grants','Granted (PHP)'],d.byLocation.map(r=>[r.key,r.n,r.amt]));
  sec('Grants by funding source',['Funding source','Grants','Granted (PHP)'],d.byFund.map(r=>[r.key,r.n,r.amt]));
  sec('Reimbursements by funding source',['Funding source','Count','Reimbursed (PHP)'],d.reimbByFund.map(r=>[r.key,r.n,r.amt]));
  sec('Overdue post-activity reports',['Reference','Student','Due','Days late'],d.overdue.map(o=>[o.ref,o.student,o.due,o.days]));
  sec('Applications',['Reference','Student','Degree','Activity','Status','Projected (PHP)','Granted (PHP)','Reimbursed (PHP)','RFP No.'],d.list.map(x=>[x.ref,x.student,x.program,x.conference,x.status,x.projected,x.granted==null?'':x.granted,x.reimbursed==null?'':x.reimbursed,x.rfp]));
  download(rpName()+'.csv','﻿'+csv(rows));toast('Report downloaded as CSV.');
};
ACT.rppdf=async()=>{
  const {d}=rpData(),c=d.counts,m=d.money,P=C.PDF,doc=new P.Doc(),CW=P.W-2*P.M,G=[0.93,0.94,0.93],GREEN=[0.04,0.42,0.27];
  const logo=await P.jpegOf('img/ccs-logo.png',48,48),tx=logo?P.M+logo.w+12:P.M,top=30;
  if(logo)doc.image(logo,P.M,top,logo.w,logo.h);
  doc.text('DE LA SALLE UNIVERSITY · COLLEGE OF COMPUTER STUDIES',tx,top+8,8,true,GREEN);
  doc.text('Student Grant Support Report',tx,top+24,15,true);
  doc.text(RP.kind==='month'?'Monthly report · '+monthName(RP.ym):'Academic year report · '+d.label,tx,top+42,11,false);
  doc.y=Math.max(top+(logo?logo.h:0),top+52)+10;
  doc.block(d.basis+' Generated '+fmtT(Date.now())+'.',8,false,[0.4,0.4,0.4]);doc.gap(6);
  const H=t=>({t,b:true,fill:G}),N=v=>({t:typeof v==='number'?money(v):String(v),a:'r'});
  const sec=(t,cols,head,rows)=>{doc.gap(10);doc.block(t,10.5,true);doc.gap(2);doc.table(cols,[head.map((h,i)=>Object.assign(H(h),i?{a:'r'}:{}))].concat(rows.length?rows:[[{t:'Nothing in this period.',span:cols.length}]]),{size:8.5})};
  const w3=[CW-200,80,120];
  sec('Summary',w3,['Figure','Count','Amount (PHP)'],[['Applications received',N(c.received),N(m.projected)],['Grants approved',N(c.granted),N(m.granted)],['Reimbursed (Dean-approved summaries)',N(c.reimbursed),N(m.reimbursed)],['Filed at the FAO',N(c.filed),''],['Returned to student · rejected',N(c.returned+' · '+c.rejected),''],['Post-activity reports submitted',N(c.posted),''],['Overdue post-activity reports (today)',N(c.overdue),''],['Average days: submission to grant',N(d.days.toGrant==null?'-':d.days.toGrant),''],['Average days: grant to FAO filing',N(d.days.grantToFiled==null?'-':d.days.grantToFiled),'']]);
  if(d.byTerm)sec('By term',[CW-330,80,80,85,85],['Term','Applications','Grants','Granted','Reimbursed'],d.byTerm.map(r=>[r.key,N(r.n),N(r.granted),N(r.amt),N(r.reimbursed)]));
  if(d.byMonth)sec('Month by month',[CW-370,70,70,85,85,60],['Month','Received','Grants','Granted','Reimbursed','Filed'],d.byMonth.map(r=>[r.key,N(r.received),N(r.granted),N(r.amt),N(r.reimbursed),N(r.filed)]));
  sec('Grants by degree program',w3,['Degree','Grants','Granted (PHP)'],d.byDegree.map(r=>[r.key,N(r.n),N(r.amt)]));
  sec('Grants by activity location',w3,['Location','Grants','Granted (PHP)'],d.byLocation.map(r=>[r.key,N(r.n),N(r.amt)]));
  sec('Grants by funding source',w3,['Funding source','Grants','Granted (PHP)'],d.byFund.map(r=>[r.key,N(r.n),N(r.amt)]));
  sec('Reimbursements by funding source',w3,['Funding source','Count','Reimbursed (PHP)'],d.reimbByFund.map(r=>[r.key,N(r.n),N(r.amt)]));
  sec('Overdue post-activity reports',[110,CW-290,100,80],['Reference','Student','Due','Days late'],d.overdue.map(o=>[o.ref,o.student,fmtD(o.due),N(o.days)]));
  sec('Applications',[78,92,58,CW-458,70,80,80],['Reference','Student','Degree','Status','Granted','Reimbursed','RFP No.'],d.list.map(x=>[x.ref,x.student,x.program,x.status,N(x.granted==null?'-':x.granted),N(x.reimbursed==null?'-':x.reimbursed),x.rfp||'-']));
  downloadBlob(rpName()+'.pdf',doc.finish());toast('Report downloaded as PDF.');
};

/* ---------- Google Sheet and Drive ---------- */
let drvSel=null;
R.records=function(){
  const live=C.live(),apps=D().apps,files=Object.values(D().files).filter(f=>f.appId&&f.name);
  const folders={};files.forEach(f=>{(folders['CCS-SCGSS/'+f.folder]=folders['CCS-SCGSS/'+f.folder]||[]).push(f)});
  $('#recBody').innerHTML='<div class="callout '+(live?'ok':'info')+'">'+(live?'<b>Live.</b> Every save is also sent to your Google Apps Script web app, which writes the sheet row and the Drive files.':'<b>Google sync is off.</b> This view shows what the Google Sheet and Drive folder will hold. To turn it on, deploy <span class="mono">google/Code.gs</span> and set GAS_URL and GAS_TOKEN in the server settings on the VM.')+'</div>'+
   '<h3 style="margin:16px 0 8px">Google Sheet · One Row per Application</h3><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="btn sec sm" data-act="sheetcsv">Download as CSV</button><span class="muted">'+apps.length+' rows · '+C.SHEET_COLS.length+' columns · rows update on every change</span></div>'+
   '<div class="tbl sheet"><table><thead><tr>'+C.SHEET_COLS.map(c=>'<th>'+esc(c[0])+'</th>').join('')+'</tr></thead><tbody>'+apps.slice().sort((a,b)=>a.ref<b.ref?-1:1).map(a=>'<tr>'+C.SHEET_COLS.map(c=>'<td>'+esc(c[1](a))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
   '<h3 style="margin:22px 0 8px">Google Drive · Designated Folder</h3><div class="grid g2" style="align-items:start"><div class="card">'+Object.keys(folders).sort().map(k=>'<h4 style="margin-top:8px">📁 '+esc(k)+'</h4><ul class="flist">'+folders[k].sort((x,y)=>x.at-y.at).map(f=>'<li><button class="lnk mono" data-act="preview" data-id="'+f.id+'">'+esc(f.name)+'</button> <span class="muted">'+fmtSize(f.size)+' · '+esc(f.by)+(f.superseded?' · replaced':'')+'</span></li>').join('')+'</ul>').join('')+'</div><div>'+C.viewerHTML()+'</div></div>'+
   '<h3 style="margin:22px 0 8px">Sync Log</h3><div class="log">'+(D().syncLog.slice(0,20).map(s=>'<div><span><b>'+esc(s.ref||'')+'</b> · '+esc(s.why)+'</span><span class="mono muted">'+fmtT(s.at)+' · '+s.mode+'</span></div>').join('')||'<div class="muted">No changes yet in this session.</div>')+'</div>';
};
ACT.sheetcsv=()=>download('ccs-scgss-sheet.csv',csv([C.SHEET_COLS.map(c=>c[0])].concat(D().apps.map(a=>C.SHEET_COLS.map(c=>c[1](a))))));

/* ---------- notifications ---------- */
R.notif=function(){
  const mine=D().notifs.filter(n=>n.to===u().email),mail=D().outbox.filter(m=>u().role==='sysadmin'||m.to===u().email);
  $('#notifBody').innerHTML='<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center"><span class="muted">'+mine.filter(n=>!n.read).length+' unread of '+mine.length+'</span><button class="btn sec sm" data-act="readall">Mark all as read</button></div>'+
   '<div class="log" style="max-height:none;margin-top:10px">'+(mine.map(n=>'<div'+(n.read?'':' class="unread"')+'><b>'+esc(n.title)+'</b><span>'+esc(n.body)+'</span><span class="mono muted">'+fmtT(n.at)+' · <button class="lnk" data-act="nopen" data-id="'+n.id+'" data-app="'+n.appId+'">Open application</button></span></div>').join('')||'<div class="muted">No notifications yet.</div>')+'</div>'+
   '<h3 style="margin:22px 0 8px">Email Copies '+(u().role==='sysadmin'?'(all recipients)':'sent to you')+'</h3><p class="muted">Each event sends one email and one in-app notice. These are the emails the system would send'+(C.live()?' (also sent through Google).':' (not sent: Google sync is off).')+'</p>'+
   '<div style="display:grid;gap:8px;margin-top:8px">'+(mail.slice(0,25).map(m=>'<div class="mail"><div class="mail-h"><span><b>To:</b> '+esc(m.to)+' · '+fmtT(m.at)+'</span><span><b>Subject:</b> '+esc(m.subject)+'</span></div><div class="mail-b"><p>'+esc(m.body)+'</p></div></div>').join('')||'<div class="muted">No emails yet.</div>')+'</div>';
};
ACT.readall=async()=>{await E.markRead(u().email);C.refresh()};
ACT.nopen=async t=>{await E.markRead(u().email,t.dataset.id);C.go('app',true,t.dataset.app)};

/* ---------- roles (System Administrator) ---------- */
let PEOPLE=[];const PF={q:'',f:'',sel:new Set()};let CSVTEXT='';
const shown=()=>{const q=PF.q.trim().toLowerCase();return PEOPLE.filter(x=>(!q||(x.name||'').toLowerCase().includes(q)||x.email.includes(q))&&(!PF.f||(PF.f==='_off'?!x.active:x.role===PF.f)))};
function drawUsers(){
  const me=C.me&&C.me.email,list=shown();
  const rows=$('#u_rows');if(!rows)return;
  rows.innerHTML=list.map(x=>{const at='data-email="'+esc(x.email)+'" data-name="'+esc(x.name||'')+'" data-role="'+x.role+'" data-prog="'+esc(x.program||'')+'"',you=x.email===me;
    return '<tr><td><input type="checkbox" class="u-chk" data-email="'+esc(x.email)+'" aria-label="Select '+esc(x.name||x.email)+'"'+(PF.sel.has(x.email)?' checked':'')+(you?' disabled':'')+'></td><td>'+esc(x.name||'')+(you?' <span class="muted">(you)</span>':'')+'</td><td class="mono">'+esc(x.email)+'</td><td>'+esc(C.ROLE_NAME[x.role])+'</td><td>'+esc(x.program||'')+'</td><td>'+(x.active?'<span class="pill p-ok">Active</span>':'<span class="pill p-idle">Switched off</span>')+'</td>'+
    '<td style="white-space:nowrap"><button class="btn sm sec" data-act="useredit" '+at+'>Edit</button> <button class="btn sm sec" data-act="usertoggle" '+at+' data-on="'+(x.active?1:0)+'"'+(you?' disabled':'')+'>'+(x.active?'Switch off':'Switch on')+'</button> <button class="btn sm bad" data-act="userdel" '+at+(you?' disabled':'')+'>Delete</button></td></tr>'}).join('')||'<tr><td colspan="7" class="muted">Nobody matches.</td></tr>';
  $('#u_count').textContent=PEOPLE.length+(list.length!==PEOPLE.length?' · showing '+list.length:'');
  const n=PF.sel.size;$('#u_sel').textContent=n?n+' selected':'None selected';
  $$('#u_bar button').forEach(b=>b.disabled=!n);
  const all=$('#u_all'),sel=list.filter(x=>x.email!==me);all.checked=sel.length>0&&sel.every(x=>PF.sel.has(x.email));all.disabled=!sel.length;
}
function modeNote(){const m=$('#u_mode');if(!m)return;$('#u_modenote').textContent={merge:'People already listed keep their name; their role and department are updated. Nobody is deleted.',sync:'Use this to replace the staff list with the file. Only staff roles (Thesis Adviser, Chair, Associate Dean, Dean, Administrative Assistant) not in the file are deleted. Students and System Administrators are never deleted this way.',remove:'The file can be any list with one email per line (or the same Role,email file). Those people are deleted. Emails that are not on the list are ignored.'}[m.value]}
document.addEventListener('input',e=>{if(e.target.id==='u_q'){PF.q=e.target.value;drawUsers()}});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='u_f'){PF.f=t.value;drawUsers()}
  else if(t.id==='u_mode'){modeNote();$('#u_prev').innerHTML=''}
  else if(t.id==='u_file'){$('#u_prev').innerHTML=''}
  else if(t.id==='u_all'){const me=C.me&&C.me.email;shown().forEach(x=>{if(x.email!==me){if(t.checked)PF.sel.add(x.email);else PF.sel.delete(x.email)}});drawUsers()}
  else if(t.classList&&t.classList.contains('u-chk')){if(t.checked)PF.sel.add(t.dataset.email);else PF.sel.delete(t.dataset.email);drawUsers()}
});
const who=x=>(x.name?x.name+' · ':'')+x.email;
const bulk=async b=>{const r=await C.api.bulk(b);if(!r.body||!r.body.ok)return {err:(r.body&&r.body.error)||'The server did not answer properly. Nothing was changed.'};return r.body};
async function bulkEmails(action,emails,label){
  const dry=await bulk({kind:'emails',action,emails,apply:false});
  if(dry.err){toast(dry.err);return}
  if(!dry.plan.ok){toast(dry.plan.problems[0]||'That is not allowed.');return}
  const names=(action==='delete'?dry.plan.remove:emails.map(e=>PEOPLE.find(x=>x.email===e)).filter(Boolean)).slice(0,8).map(who).join('\n');
  const msg=action==='delete'?'Delete '+emails.length+' '+(emails.length===1?'person':'people')+'?\n\n'+names+(emails.length>8?'\n…':'')+'\n\nThey lose access at once, and their saved draft and signature are removed. Their applications and history stay on record. This cannot be undone.':label+' '+emails.length+' '+(emails.length===1?'person':'people')+'?\n\n'+names+(emails.length>8?'\n…':'');
  if(!window.confirm(msg))return;
  const r=await bulk({kind:'emails',action,emails,apply:true});
  if(r.err){toast(r.err);return}
  await C.api.load();toast(action==='delete'?'Deleted.':'Done.');R.settings();
}
ACT.userdel=t=>bulkEmails('delete',[t.dataset.email]);
ACT.userbulk=t=>{const emails=[...PF.sel];if(!emails.length)return;bulkEmails(t.dataset.do,emails,t.dataset.do==='off'?'Switch off':'Switch on')};
function showPlan(p,box){
  const c=p.counts,bits=[];
  if(c.add)bits.push('<b>'+c.add+'</b> to add');if(c.change)bits.push('<b>'+c.change+'</b> to update');if(c.same)bits.push(c.same+' already the same');
  if(c.remove)bits.push('<b>'+c.remove+'</b> to delete');if(c.notFound)bits.push(c.notFound+' not on the list (ignored)');
  const list=(title,arr,f)=>arr.length?'<details style="margin-top:6px"><summary>'+title+' ('+arr.length+(arr.length>=200?'+':'')+')</summary><div class="mono" style="font-size:12px;margin-top:4px">'+arr.map(f).join('<br>')+'</div></details>':'';
  box.innerHTML=(p.problems.length?'<div class="callout bad"><b>Cannot apply yet.</b><br>'+p.problems.map(esc).join('<br>')+'</div>':'<div class="callout ok">'+(bits.join(' · ')||'Nothing to change.')+'</div>')+
   (p.problems.length&&bits.length?'<p class="muted" style="margin-top:6px">'+bits.join(' · ')+'</p>':'')+
   list('To add',p.add,x=>esc(who(x))+' · '+esc(x.roleName)+(x.program?' '+esc(x.program):''))+list('To update',p.change,x=>esc(who(x))+' · '+esc(x.was)+' → '+esc(x.roleName)+(x.program?' '+esc(x.program):''))+list('To delete',p.remove,x=>esc(who(x))+' · '+esc(x.roleName))+list('Not on the list',p.notFound,esc)+
   (p.ok?'<button class="btn '+(c.remove?'bad':'')+'" style="margin-top:10px" data-act="uimpgo">'+(p.mode==='remove'?'Delete '+c.remove+' people':'Apply')+'</button>':'');
}
ACT.uimpprev=async()=>{
  const f=$('#u_file').files[0],box=$('#u_prev');
  if(!f){box.innerHTML='<div class="callout bad">Choose a CSV file first.</div>';return}
  if(f.size>500000){box.innerHTML='<div class="callout bad">That file is too large (500 KB limit).</div>';return}
  CSVTEXT=await f.text();box.innerHTML='<div class="empty-note">Checking…</div>';
  const r=await bulk({kind:'csv',mode:$('#u_mode').value,csv:CSVTEXT,apply:false});
  if(r.err){box.innerHTML='<div class="callout bad">'+esc(r.err)+'</div>';return}
  showPlan(r.plan,box);
};
ACT.uimpgo=async()=>{
  const mode=$('#u_mode').value,box=$('#u_prev');
  if(mode!=='merge'&&!window.confirm((mode==='remove'?'Delete everyone whose email is in the file?':'Delete the staff who are not in the file?')+'\n\nThey lose access at once. Their applications and history stay on record. This cannot be undone.'))return;
  const r=await bulk({kind:'csv',mode,csv:CSVTEXT,apply:true});
  if(r.err){box.innerHTML='<div class="callout bad">'+esc(r.err)+'</div>';return}
  CSVTEXT='';await C.api.load();toast('Done.');R.settings();
};
R.settings=async function(){
  const box=$('#setBody');box.innerHTML='<div class="empty-note">Loading…</div>';
  const r=await C.api.users();
  if(!r.body||!r.body.ok){box.innerHTML='<div class="callout bad">'+esc((r.body&&r.body.error)||'The roles could not be loaded.')+'</div>';return}
  const {users,roles,programs,departments,audit}=r.body,s=D().settings,nm=e=>{const x=users.find(y=>y.email===e);return x?x.name||x.email:''};
  const need=[['Associate Dean',s.assoc],['Dean',s.dean]].concat(C.DEPARTMENTS.map(d=>['Chair, '+d[0],(s.deptChairs||{})[d[0]]]));
  box.innerHTML='<div class="callout '+(need.every(n=>n[1])?'ok':'bad')+'"><b>Who signs now.</b> '+need.map(n=>esc(n[0])+': '+(n[1]?esc(nm(n[1])||n[1]):'<b>not set</b>')).join(' · ')+'. Applications cannot be submitted while a signer is missing. Each application keeps its own copy of the signers, so changes apply to new applications only.</div>'+
   '<div class="grid g2" style="align-items:start;margin-top:12px"><div class="card"><h3>Add or Change a Person</h3>'+
   '<div class="field"><label for="u_email">DLSU email</label><input id="u_email" autocomplete="off" placeholder="maria.delacruz@dlsu.edu.ph"></div>'+
   '<div class="field" style="margin-top:8px"><label for="u_name">Name</label><input id="u_name" autocomplete="off"></div>'+
   '<div class="row" style="margin-top:8px"><div class="field"><label for="u_role">Role</label><select id="u_role">'+roles.map(x=>opt(x,C.ROLE_NAME[x])).join('')+'</select></div>'+
   '<div class="field"><label for="u_prog">Department (chairs) or degree (students)</label><select id="u_prog"><option value="">None</option><optgroup label="Department (for a Department Chair)">'+C.DEPARTMENTS.map(d=>opt(d[0],d[0]+' · '+d[1])).join('')+'</optgroup><optgroup label="Degree (for a student)">'+C.PROGRAMS.map(p=>opt(p[0],p[0]+' · '+p[1])).join('')+'</optgroup></select></div></div>'+
   '<label style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" id="u_active" checked> Active</label>'+
   '<p class="muted" style="margin-top:6px">Only one Dean, one Associate Dean and one Department Chair per department (DCT, DST, DIT) can be active. Switch the old holder off first.</p>'+
   '<div class="msg" id="u_msg" role="alert" style="color:var(--bad);font-size:12px;margin-top:6px"></div><button class="btn" style="margin-top:8px" data-act="userset">Save</button></div>'+
   '<div class="card"><h3>Recent Changes</h3><div class="log" style="max-height:260px">'+(audit.map(a=>'<div><span><b>'+esc(a.event)+'</b> · '+esc(a.email||'')+' '+esc(a.detail)+'</span><span class="mono muted">'+esc(a.ts.slice(0,16).replace("T"," "))+'</span></div>').join('')||'<div class="muted">Nothing yet.</div>')+'</div></div></div>'+
   '<div class="card" style="margin-top:12px"><h3>Import or Remove with a CSV File</h3>'+
   '<p class="muted">One line per person: <span class="mono">Role,email</span>, and for a Department Chair <span class="mono">Role,email,department</span> (DCT, DST or DIT). Roles: Dean, Associate Dean, Department Chair, Administrative Assistant, Thesis Adviser, System Administrator. Nothing changes until you have seen the preview and pressed Apply.</p>'+
   '<div class="row" style="margin-top:8px"><div class="field"><label for="u_file">CSV file</label><input type="file" id="u_file" accept=".csv,.txt,text/csv,text/plain"></div>'+
   '<div class="field"><label for="u_mode">What should it do?</label><select id="u_mode"><option value="merge">Add new people and update roles</option><option value="sync">Same, and delete staff who are not in the file</option><option value="remove">Delete everyone whose email is in the file</option></select></div></div>'+
   '<p class="muted" id="u_modenote" style="margin-top:6px"></p>'+
   '<button class="btn" style="margin-top:8px" data-act="uimpprev">Preview</button><div id="u_prev" style="margin-top:10px"></div></div>'+
   '<h3 style="margin:18px 0 8px">People with a Role (<span id="u_count">'+users.length+'</span>)</h3>'+
   '<div class="row" style="align-items:flex-end;gap:8px;margin-bottom:8px"><div class="field" style="flex:2"><label for="u_q">Search</label><input id="u_q" autocomplete="off" placeholder="Name or email"></div>'+
   '<div class="field"><label for="u_f">Show</label><select id="u_f"><option value="">Everyone</option>'+roles.map(x=>opt(x,C.ROLE_NAME[x])).join('')+'<option value="_off">Switched off</option></select></div></div>'+
   '<div id="u_bar" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px"><span class="muted" id="u_sel">None selected</span>'+
   '<button class="btn sm sec" data-act="userbulk" data-do="off">Switch off selected</button><button class="btn sm sec" data-act="userbulk" data-do="on">Switch on selected</button><button class="btn sm bad" data-act="userbulk" data-do="delete">Delete selected</button></div>'+
   '<div class="tbl"><table><thead><tr><th style="width:34px"><input type="checkbox" id="u_all" aria-label="Select everyone shown"></th><th>Name</th><th>Email</th><th>Role</th><th>Program</th><th>Status</th><th></th></tr></thead><tbody id="u_rows"></tbody></table></div>'+
   '<p class="muted" style="margin-top:8px">Signing in is done on the CCS portal. A person who is not in this list can sign in to the portal but is refused here. Deleting a person only removes their access (and their saved draft and signature): their applications and history stay on record. To keep someone on record but stop access for now, use Switch off.</p>';
  PEOPLE=users;PF.sel=new Set();drawUsers();modeNote();
};
const saveUser=async u=>{const r=await C.api.setUser(u);if(!r.body||!r.body.ok){const m=(r.body&&r.body.error)||'Not saved.';$('#u_msg').textContent=m;toast(m);return false}await C.api.load();toast('Saved.');R.settings();return true};
ACT.userset=()=>saveUser({email:$('#u_email').value,name:$('#u_name').value,role:$('#u_role').value,program:$('#u_prog').value,active:$('#u_active').checked});
ACT.useredit=t=>{$('#u_email').value=t.dataset.email;$('#u_name').value=t.dataset.name;$('#u_role').value=t.dataset.role;$('#u_prog').value=t.dataset.prog;$('#u_active').checked=true;$('#u_email').focus()};
ACT.usertoggle=t=>saveUser({email:t.dataset.email,name:t.dataset.name,role:t.dataset.role,program:t.dataset.prog,active:t.dataset.on!=='1'});
})(window.CCS);
