'use strict';
// ── UTILS ──────────────────────────────────────────────
const U = (() => {
  const fmtDate = s => { if(!s) return '–'; const d=new Date(s+'T00:00:00'); return d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); };
  const fmtTime = (d=new Date()) => d.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:true});
  const fmtDT   = ts => { if(!ts) return '–'; const d=new Date(ts); return d.toLocaleDateString('en-US',{month:'short',day:'numeric'})+', '+fmtTime(d); };
  const dayName = s => new Date(s+'T00:00:00').toLocaleDateString('en-US',{weekday:'long'});
  const today   = () => new Date().toISOString().split('T')[0];
  const id      = () => 'id'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  const esc     = s => String(s||'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
  const greet   = () => { const h=new Date().getHours(); return h<12?'Good morning':h<17?'Good afternoon':'Good evening'; };
  const dueLabel= s => {
    if(!s) return {text:'',cls:''};
    const now=new Date(); now.setHours(0,0,0,0);
    const diff=Math.round((new Date(s+'T00:00:00')-now)/86400000);
    if(diff<0) return {text:`Overdue ${Math.abs(diff)}d`,cls:'overdue'};
    if(diff===0) return {text:'Due today',cls:'soon'};
    if(diff===1) return {text:'Due tomorrow',cls:'soon'};
    return {text:'Due '+fmtDate(s),cls:''};
  };
  const priOrd  = {high:0,medium:1,low:2};
  const debounce= (fn,ms=250) => { let t; return (...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms);}; };
  return {fmtDate,fmtTime,fmtDT,dayName,today,id,esc,greet,dueLabel,priOrd,debounce};
})();

// ── TOAST ──────────────────────────────────────────────
const Toast = (() => {
  const icons = {success:'fa-circle-check',error:'fa-circle-xmark',warning:'fa-triangle-exclamation',info:'fa-circle-info'};
  const show = (msg, type='info') => {
    const c=document.getElementById('toasts'); if(!c) return;
    const el=document.createElement('div'); el.className=`toast ${type}`;
    el.innerHTML=`<div class="toast-ico"><i class="fa-solid ${icons[type]||icons.info}"></i></div><span>${U.esc(msg)}</span>`;
    c.appendChild(el);
    setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),250);},3400);
  };
  return {show};
})();

// ── NOTIFS ─────────────────────────────────────────────
const Notifs = (() => {
  let list=[];
  const load=()=>{ list=DB.get('notifs',[]); };
  const save=()=>DB.set('notifs',list);
  const colorMap={blue:'rgba(59,130,246,.12)',green:'rgba(16,185,129,.12)',amber:'rgba(245,158,11,.12)',purple:'rgba(124,58,237,.12)',red:'rgba(239,68,68,.12)'};
  const iconColorMap={blue:'#3b82f6',green:'#10b981',amber:'#f59e0b',purple:'#7c3aed',red:'#ef4444'};

  const init=()=>{
    load(); render(); updateDot();
    document.getElementById('notifToggle')?.addEventListener('click',e=>{
      e.stopPropagation();
      const p=document.getElementById('notifPanel');
      p.classList.toggle('show');
      if(p.classList.contains('show')){ list.forEach(n=>n.read=true); save(); updateDot(); }
    });
    document.getElementById('clearNotifs')?.addEventListener('click',()=>{ list=[]; save(); render(); updateDot(); });
    document.addEventListener('click',e=>{
      const p=document.getElementById('notifPanel');
      if(!p?.contains(e.target)&&!document.getElementById('notifToggle')?.contains(e.target)) p?.classList.remove('show');
    });
  };

  const add=(title,msg,icon='fa-bell',color='blue')=>{
    load(); list.unshift({id:U.id(),title,msg,icon,color,ts:Date.now(),read:false});
    save(); render(); updateDot();
  };

  const render=()=>{
    const el=document.getElementById('notifList'); if(!el) return; load();
    if(!list.length){ el.innerHTML='<div class="np-empty"><i class="fa-regular fa-bell-slash" style="font-size:28px;display:block;margin-bottom:8px;opacity:.3"></i>No notifications</div>'; return; }
    el.innerHTML=list.map(n=>`
      <div class="np-item${n.read?'':' unread'}">
        <div class="np-ico" style="background:${colorMap[n.color]||colorMap.blue};color:${iconColorMap[n.color]||iconColorMap.blue}"><i class="fa-solid ${n.icon}"></i></div>
        <div class="np-body"><strong>${U.esc(n.title)}</strong><span>${U.esc(n.msg)}</span><time>${U.fmtDT(n.ts)}</time></div>
      </div>`).join('');
  };

  const updateDot=()=>{
    load(); const u=list.filter(n=>!n.read).length;
    const d=document.getElementById('notifBadge');
    if(d){ d.style.display=u>0?'flex':'none'; d.textContent=u; }
  };

  return {init,add,render};
})();
