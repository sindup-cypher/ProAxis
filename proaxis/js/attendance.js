'use strict';
const Attendance = (() => {
  let recs=[];
  const load=()=>{ recs=DB.get('attendance',[]); };
  const save=()=>DB.set('attendance',recs);

  const init=()=>{ load(); bindEvents(); render(); };

  const bindEvents=()=>{ document.getElementById('checkBtn')?.addEventListener('click',toggle); };

  const todayRec=()=>recs.find(r=>r.date===U.today());

  const toggle=()=>{
    const now=U.fmtTime(); const t=U.today(); let r=todayRec();
    if(!r){
      r={id:U.id(),date:t,status:'present',checkin:now,checkout:null,hours:0};
      recs.unshift(r); save();
      Toast.show('Checked in at '+now,'success');
      Notifs.add('Checked In','Attendance marked at '+now+'.','fa-user-check','green');
    } else if(!r.checkout){
      r.checkout=now;
      // calc hours simply
      const parse=s=>{const m=s.match(/(\d+):(\d+)\s*(AM|PM)/i);if(!m)return 0;let h=+m[1],mn=+m[2];if(m[3].toUpperCase()==='PM'&&h!==12)h+=12;if(m[3].toUpperCase()==='AM'&&h===12)h=0;return h+mn/60;};
      const diff=parse(now)-parse(r.checkin); r.hours=diff>0?diff.toFixed(1):'0.0';
      save();
      Toast.show('Checked out — '+r.hours+'h worked today','info');
    }
    render(); Dashboard.refresh();
  };

  const stats=()=>{
    load();
    const p=recs.filter(r=>r.status==='present').length;
    const a=recs.filter(r=>r.status==='absent').length;
    const t=p+a||1;
    const h=recs.filter(r=>r.hours>0).reduce((s,r)=>s+parseFloat(r.hours||0),0).toFixed(1);
    return {present:p,absent:a,rate:Math.round((p/t)*100),hours:h};
  };

  const render=()=>{
    load();
    const r=todayRec();
    const btn=document.getElementById('checkBtn');
    const icon=document.getElementById('attBannerIcon');
    const statusH=document.getElementById('attBannerStatus');
    const subH=document.getElementById('attBannerSub');

    if(!r||!r.checkin){
      if(btn){btn.innerHTML='<i class="fa-solid fa-right-to-bracket"></i> Check In';btn.disabled=false;}
      if(icon) icon.innerHTML='<i class="fa-solid fa-user-clock" style="font-size:28px;opacity:.8"></i>';
      if(statusH) statusH.textContent='Not Checked In Yet';
      if(subH) subH.textContent='Mark your attendance for '+U.fmtDate(U.today());
    } else if(!r.checkout){
      if(btn){btn.innerHTML='<i class="fa-solid fa-right-from-bracket"></i> Check Out';btn.disabled=false;}
      if(icon) icon.innerHTML='<i class="fa-solid fa-circle-check" style="font-size:28px;opacity:.9"></i>';
      if(statusH) statusH.textContent='Currently Working';
      if(subH) subH.textContent='Checked in at '+r.checkin+' · Have a productive day!';
    } else {
      if(btn){btn.innerHTML='<i class="fa-solid fa-check"></i> Day Complete';btn.disabled=true;}
      if(icon) icon.innerHTML='<i class="fa-solid fa-star" style="font-size:28px;opacity:.9"></i>';
      if(statusH) statusH.textContent='Great Work Today!';
      if(subH) subH.textContent=r.checkin+' – '+r.checkout+' · '+r.hours+' hours logged';
    }

    const s=stats();
    const sv=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
    sv('attPresent',s.present); sv('attAbsent',s.absent); sv('attRate',s.rate+'%'); sv('attHours',s.hours+'h');

    renderTable();
    renderDashToday();
  };

  const renderTable=()=>{
    const tb=document.getElementById('attBody'); if(!tb) return;
    const sorted=[...recs].sort((a,b)=>b.date>a.date?1:-1);
    if(!sorted.length){tb.innerHTML='<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--t3)">No records yet</td></tr>';return;}
    tb.innerHTML=sorted.map(r=>`<tr>
      <td>${U.fmtDate(r.date)}</td><td>${U.dayName(r.date)}</td>
      <td><span class="status-chip ${r.status}">${r.status==='present'?'✓ Present':'✗ Absent'}</span></td>
      <td>${r.checkin||'–'}</td><td>${r.checkout||'–'}</td><td>${r.hours?r.hours+'h':'–'}</td>
    </tr>`).join('');
  };

  const renderDashToday=()=>{
    const el=document.getElementById('todayStatus'); if(!el) return;
    const r=todayRec();
    if(!r){ el.innerHTML=`<div class="ts-emoji">⏰</div><div class="ts-label">Not checked in</div><div class="ts-sub">Mark today's attendance</div>`; return; }
    if(!r.checkout){ el.innerHTML=`<div class="ts-emoji">🟢</div><div class="ts-label">Working</div><div class="ts-sub">Since ${r.checkin}</div>`; return; }
    el.innerHTML=`<div class="ts-emoji">✅</div><div class="ts-label">Day complete</div><div class="ts-sub">${r.hours}h logged today</div>`;
  };

  return {init,render,stats,renderDashToday};
})();
