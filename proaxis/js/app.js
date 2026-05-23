'use strict';
// ── REPORTS ────────────────────────────────────────────
const Reports = (() => {
  let list=[];
  const load=()=>{list=DB.get('reports',[]);};
  const save=()=>DB.set('reports',list);
  const init=()=>{
    load();
    const rd=document.getElementById('rDate'); if(rd) rd.value=U.today();
    document.getElementById('reportForm')?.addEventListener('submit',onSubmit);
    render();
  };
  const onSubmit=e=>{
    e.preventDefault();
    const tasks=document.getElementById('rTasks').value.trim();
    const date=document.getElementById('rDate').value;
    if(!tasks||!date){Toast.show('Please fill required fields','error');return;}
    list.unshift({id:U.id(),date,tasks,challenges:document.getElementById('rChallenges').value.trim(),plan:document.getElementById('rPlan').value.trim(),score:+document.getElementById('rScore').value,hours:parseFloat(document.getElementById('rHours').value)||0,ts:Date.now()});
    save(); document.getElementById('reportForm').reset(); document.getElementById('rDate').value=U.today();
    Toast.show('Report submitted successfully!','success');
    Notifs.add('Report Submitted','Daily report for '+U.fmtDate(date)+' was submitted.','fa-file-lines','purple');
    render();
  };
  const render=()=>{
    load();
    const el=document.getElementById('reportHistory'); if(!el) return;
    if(!list.length){el.innerHTML='<div style="text-align:center;padding:40px;color:var(--t3)"><i class="fa-solid fa-file-circle-xmark" style="font-size:32px;display:block;margin-bottom:10px;opacity:.25"></i>No reports yet</div>';return;}
    el.innerHTML=list.map(r=>`<div class="rep-item">
      <div class="rep-item-top"><span class="rep-date"><i class="fa-regular fa-calendar"></i> ${U.fmtDate(r.date)}</span><span class="rep-score">${'⭐'.repeat(r.score)} (${r.score}/5)</span></div>
      <div class="rep-text"><strong>Completed:</strong> ${U.esc(r.tasks)}</div>
      ${r.challenges?`<div class="rep-text" style="margin-top:4px"><strong>Challenges:</strong> ${U.esc(r.challenges)}</div>`:''}
      ${r.plan?`<div class="rep-text" style="margin-top:4px"><strong>Tomorrow:</strong> ${U.esc(r.plan)}</div>`:''}
      <div class="rep-hours"><i class="fa-regular fa-clock"></i> ${r.hours}h worked · ${U.fmtDT(r.ts)}</div>
    </div>`).join('');
  };
  return {init,render};
})();

// ── CALENDAR ───────────────────────────────────────────
const Cal = (() => {
  let cy,cm,sel;
  const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const init=()=>{
    const n=new Date(); cy=n.getFullYear(); cm=n.getMonth(); sel=U.today();
    document.getElementById('calPrev')?.addEventListener('click',()=>{cm--;if(cm<0){cm=11;cy--;}render();});
    document.getElementById('calNext')?.addEventListener('click',()=>{cm++;if(cm>11){cm=0;cy++;}render();});
    render();
  };
  const render=()=>{
    const t=document.getElementById('calMonthYear'); if(t) t.textContent=MONTHS[cm]+' '+cy;
    const g=document.getElementById('calGrid'); if(!g) return;
    const tasks=DB.get('tasks',[]); const td={};
    tasks.forEach(t=>{if(t.due){td[t.due]=td[t.due]||[];td[t.due].push(t);}});
    const first=new Date(cy,cm,1).getDay(); const days=new Date(cy,cm+1,0).getDate();
    const today=U.today(); let html='';
    for(let i=0;i<first;i++) html+='<div class="cal-day empty"></div>';
    for(let d=1;d<=days;d++){
      const ds=`${cy}-${String(cm+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const cls=[ds===today?'today':'',ds===sel&&ds!==today?'selected':'',td[ds]?.length?'has-tasks':''].filter(Boolean).join(' ');
      html+=`<div class="cal-day ${cls}" data-date="${ds}">${d}</div>`;
    }
    g.innerHTML=html;
    g.querySelectorAll('.cal-day:not(.empty)').forEach(el=>el.addEventListener('click',()=>{sel=el.dataset.date;render();showTasks(sel);}));
    showTasks(sel);
  };
  const showTasks=ds=>{
    const lbl=document.getElementById('calSelDate'); if(lbl) lbl.textContent=U.fmtDate(ds);
    const el=document.getElementById('calTaskList'); if(!el) return;
    const tasks=DB.get('tasks',[]).filter(t=>t.due===ds);
    if(!tasks.length){el.innerHTML='<div class="cal-no-tasks"><i class="fa-regular fa-calendar-xmark"></i>No tasks due on this date</div>';return;}
    el.innerHTML=tasks.map(t=>`<div class="cal-task-item ${t.priority}"><div><div style="font-size:13px;font-weight:600;color:var(--t1)">${U.esc(t.title)}</div><div style="font-size:11px;color:var(--t2);margin-top:3px">${t.priority} priority · ${t.status}</div></div></div>`).join('');
  };
  return {init,render};
})();

// ── PROFILE ────────────────────────────────────────────
const Profile = (() => {
  let data={};
  const load=()=>{data=DB.get('profile',{firstName:'Alex',lastName:'Johnson',email:'admin@proaxis.com',phone:'',dept:'Engineering',empId:'EMP-0042',role:'Senior Developer',bio:'',avatar:null});};
  const save=()=>DB.set('profile',data);

  const COVER_URL='https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80';
  const TEAM_IMGS=[
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&q=80',
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&q=80',
  ];

  const init=()=>{
    load(); render();
    document.getElementById('editProfBtn')?.addEventListener('click',enableEdit);
    document.getElementById('cancelProfEdit')?.addEventListener('click',()=>render());
    document.getElementById('profileForm')?.addEventListener('submit',onSave);
    document.getElementById('profCamBtn')?.addEventListener('click',()=>document.getElementById('profAvatarInput').click());
    document.getElementById('profAvatarInput')?.addEventListener('change',onAvatar);
  };

  const enableEdit=()=>{
    ['pfFirst','pfLast','pfEmail','pfPhone','pfDept','pfEmpId','pfBio'].forEach(id=>{const e=document.getElementById(id);if(e)e.disabled=false;});
    document.getElementById('profFormBtns').style.display='flex';
    document.getElementById('editProfBtn').style.display='none';
  };

  const onSave=e=>{
    e.preventDefault();
    data.firstName=document.getElementById('pfFirst').value.trim();
    data.lastName=document.getElementById('pfLast').value.trim();
    data.email=document.getElementById('pfEmail').value.trim();
    data.phone=document.getElementById('pfPhone').value.trim();
    data.dept=document.getElementById('pfDept').value.trim();
    data.empId=document.getElementById('pfEmpId').value.trim();
    data.bio=document.getElementById('pfBio').value.trim();
    save(); render(); syncTopbar(); Toast.show('Profile updated!','success');
  };

  const onAvatar=e=>{
    const f=e.target.files[0]; if(!f) return;
    const r=new FileReader(); r.onload=ev=>{data.avatar=ev.target.result;save();renderAvatars();syncTopbar();Toast.show('Photo updated!','success');};
    r.readAsDataURL(f);
  };

  const renderAvatars=()=>{
    const init=((data.firstName||'A')[0]+(data.lastName||'J')[0]).toUpperCase();
    ['profAvatarBig','sbAvatarEl','tbAvatarEl'].forEach(id=>{
      const el=document.getElementById(id); if(!el) return;
      if(data.avatar) el.innerHTML=`<img src="${data.avatar}" alt="avatar"/>`;
      else el.textContent=init;
    });
  };

  const render=()=>{
    load();
    const full=(data.firstName||'Alex')+' '+(data.lastName||'Johnson');
    const se=(id,v)=>{const e=document.getElementById(id);if(e){e.value=v||'';e.disabled=true;}};
    se('pfFirst',data.firstName);se('pfLast',data.lastName);se('pfEmail',data.email);
    se('pfPhone',data.phone);se('pfDept',data.dept);se('pfEmpId',data.empId);
    const bio=document.getElementById('pfBio');if(bio){bio.value=data.bio||'';bio.disabled=true;}
    document.getElementById('profFormBtns').style.display='none';
    document.getElementById('editProfBtn').style.display='';
    const pn=document.getElementById('profNameBig');if(pn)pn.textContent=full;
    const pr=document.getElementById('profRoleBig');if(pr)pr.textContent=data.role||'Employee';

    // Profile card cover
    const pc=document.querySelector('.prof-cover');
    if(pc) pc.innerHTML=`<img src="${COVER_URL}" alt="cover" style="width:100%;height:100%;object-fit:cover;border-radius:var(--r) var(--r) 0 0;opacity:.45"/>`;

    renderAvatars();

    // Stats
    const ts=Tasks.getStats(); const as=Attendance.stats();
    const ps=document.getElementById('profStats');
    if(ps) ps.innerHTML=[{v:ts.total,l:'Total Tasks'},{v:ts.done,l:'Completed'},{v:as.rate+'%',l:'Attendance'},{v:as.hours+'h',l:'Hours Logged'}]
      .map(x=>`<div class="prof-stat"><div class="prof-stat-val">${x.v}</div><div class="prof-stat-lbl">${x.l}</div></div>`).join('');

    // Team section
    const tm=document.getElementById('teamSection');
    if(tm) tm.innerHTML=TEAM_IMGS.map((img,i)=>`<img src="${img}" alt="team" class="team-img" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid var(--surf);margin-left:${i?-10:0}px"/>`).join('');
  };

  const syncTopbar=()=>{
    load();
    const tn=document.getElementById('tbUserName');if(tn)tn.textContent=data.firstName||'Alex';
    const sn=document.getElementById('sbProfName');if(sn)sn.textContent=(data.firstName||'Alex')+' '+(data.lastName||'Johnson');
    const sr=document.getElementById('sbProfRole');if(sr)sr.textContent=data.role||'Employee';
    renderAvatars();
  };

  const getProfile=()=>{load();return data;};
  return {init,render,syncTopbar,getProfile};
})();

// ── DASHBOARD ──────────────────────────────────────────
const Dashboard = (() => {
  const refresh=()=>{
    const s=Tasks.getStats(); const as=Attendance.stats();

    // KPIs
    anim('kpiTotal',s.total); anim('kpiDone',s.done); anim('kpiPending',s.pending);
    const ka=document.getElementById('kpiAttend');if(ka)ka.textContent=as.rate+'%';

    // Recent tasks
    const rt=document.getElementById('recentTaskList');
    if(rt){
      if(!s.recent.length){rt.innerHTML='<p style="text-align:center;padding:20px;color:var(--t3);font-size:13px">No tasks yet.</p>';return;}
      const sl={todo:'To Do',inprogress:'In Progress',done:'Done'};
      rt.innerHTML=s.recent.map(t=>`<div class="rt-item">
        <span class="rt-pri ${t.priority}"></span>
        <span class="rt-title">${U.esc(t.title)}</span>
        <span class="rt-due">${t.due?U.fmtDate(t.due):''}</span>
        <span class="rt-chip ${t.status}">${sl[t.status]||t.status}</span>
      </div>`).join('');
    }

    Attendance.renderDashToday();
    Charts.render(s);
  };

  const anim=(id,target)=>{
    const el=document.getElementById(id);if(!el)return;
    const cur=parseInt(el.textContent)||0;if(cur===target){el.textContent=target;return;}
    const step=Math.max(1,Math.ceil(Math.abs(target-cur)/18)); let v=cur;
    const t=setInterval(()=>{v=v<target?Math.min(v+step,target):Math.max(v-step,target);el.textContent=v;if(v===target)clearInterval(t);},28);
  };
  return {refresh};
})();

// ── APP ────────────────────────────────────────────────
const App = (() => {
  const PAGES=['dashboard','tasks','attendance','reports','calendar','profile'];
  let booted=false;

  const boot=()=>{
    if(booted){navigate('dashboard');return;}
    booted=true;
    applyTheme(DB.get('theme','light'));
    startClock();
    Profile.init(); Profile.syncTopbar();
    Notifs.init();
    Tasks.init();
    Attendance.init();
    Reports.init();
    Cal.init();

    document.querySelectorAll('.sb-link').forEach(el=>{
      el.addEventListener('click',e=>{e.preventDefault();navigate(el.dataset.page);closeSb();});
    });
    document.querySelectorAll('[data-page]:not(.sb-link)').forEach(el=>{
      el.addEventListener('click',e=>{if(['A','BUTTON'].includes(el.tagName))e.preventDefault();navigate(el.dataset.page);});
    });
    document.getElementById('hamburger')?.addEventListener('click',openSb);
    document.getElementById('sbClose')?.addEventListener('click',closeSb);
    document.getElementById('sbOverlay')?.addEventListener('click',closeSb);
    document.getElementById('logoutBtn')?.addEventListener('click',()=>Auth.logout());
    document.getElementById('themeBtn')?.addEventListener('click',toggleTheme);
    window.addEventListener('resize',U.debounce(()=>Dashboard.refresh(),200));
    navigate('dashboard');
  };

  const navigate=pg=>{
    if(!PAGES.includes(pg))pg='dashboard';
    document.querySelectorAll('.sb-link').forEach(el=>el.classList.toggle('active',el.dataset.page===pg));
    document.querySelectorAll('.page-section').forEach(s=>s.classList.remove('active'));
    const sec=document.getElementById('pg-'+pg);if(sec)sec.classList.add('active');
    const titles={dashboard:'Dashboard',tasks:'Task Manager',attendance:'Attendance Tracker',reports:'Work Reports',calendar:'Calendar',profile:'My Profile'};
    const tb=document.getElementById('tbTitle');if(tb)tb.textContent=titles[pg]||pg;
    const sub=document.getElementById('tbSub');
    if(sub){const p=Profile.getProfile();sub.textContent=U.greet()+', '+(p.firstName||'Alex')+'!';}
    if(pg==='tasks')Tasks.render();
    if(pg==='attendance')Attendance.render();
    if(pg==='reports')Reports.render();
    if(pg==='calendar')Cal.render();
    if(pg==='profile')Profile.render();
    if(pg==='dashboard')setTimeout(()=>Dashboard.refresh(),60);
  };

  const openSb=()=>{document.getElementById('sidebar').classList.add('open');document.getElementById('sbOverlay').classList.add('show');document.body.style.overflow='hidden';};
  const closeSb=()=>{document.getElementById('sidebar').classList.remove('open');document.getElementById('sbOverlay').classList.remove('show');document.body.style.overflow='';};

  const toggleTheme=()=>{
    const dark=document.documentElement.getAttribute('data-theme')==='dark';
    applyTheme(dark?'light':'dark'); DB.set('theme',dark?'light':'dark');
    setTimeout(()=>Dashboard.refresh(),100);
  };
  const applyTheme=t=>{
    document.documentElement.setAttribute('data-theme',t);
    const ico=document.getElementById('themeIco');const lbl=document.getElementById('themeLabel');
    if(ico)ico.className=t==='dark'?'fa-solid fa-sun':'fa-solid fa-moon';
    if(lbl)lbl.textContent=t==='dark'?'Light Mode':'Dark Mode';
  };

  const startClock=()=>{
    const tick=()=>{const el=document.getElementById('clock');if(!el)return;const n=new Date();el.textContent=n.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true})+' · '+n.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});};
    tick();setInterval(tick,1000);
  };

  return {boot,navigate};
})();

// ── AUTH ───────────────────────────────────────────────
const Auth = (() => {
  const EMAIL='admin@proaxis.com', PASS='Admin@123';

  const init=()=>{
    document.getElementById('eyeBtn')?.addEventListener('click',()=>{
      const pw=document.getElementById('lPass'); const ico=document.querySelector('#eyeBtn i');
      pw.type=pw.type==='password'?'text':'password';
      ico.className=pw.type==='password'?'fa-regular fa-eye':'fa-regular fa-eye-slash';
    });

    document.getElementById('loginForm')?.addEventListener('submit',e=>{
      e.preventDefault(); clearErr();
      const email=document.getElementById('lEmail').value.trim();
      const pass=document.getElementById('lPass').value;
      let ok=true;
      if(!email){setErr('lEmailErr','Email is required');ok=false;}
      else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setErr('lEmailErr','Enter a valid email');ok=false;}
      if(!pass){setErr('lPassErr','Password is required');ok=false;}
      if(!ok)return;

      const btn=document.getElementById('loginBtn');
      btn.disabled=true;
      btn.innerHTML='<i class="fa-solid fa-spinner" style="animation:spin .6s linear infinite"></i> Signing in…';

      setTimeout(()=>{
        if(email===EMAIL&&pass===PASS){
          DB.set('session',{email,ts:Date.now()});
          doLogin();
        } else {
          btn.disabled=false;
          btn.innerHTML='<span>Sign In</span><i class="fa-solid fa-arrow-right-long"></i>';
          setErr('lEmailErr','Invalid email or password');
          setErr('lPassErr','Please check your credentials');
        }
      },900);
    });

    // Auto-login on existing session
    if(DB.get('session')) doLogin();
  };

  const doLogin=()=>{
    document.getElementById('loginPage').style.display='none';
    document.getElementById('appShell').style.display='flex';
    App.boot();
  };

  const logout=()=>{
    DB.del('session');
    document.getElementById('appShell').style.display='none';
    document.getElementById('loginPage').style.display='grid';
    document.getElementById('loginForm').reset(); clearErr();
    const btn=document.getElementById('loginBtn');
    btn.disabled=false; btn.innerHTML='<span>Sign In</span><i class="fa-solid fa-arrow-right-long"></i>';
    Toast.show('Signed out successfully','info');
  };

  const clearErr=()=>{document.getElementById('lEmailErr').textContent='';document.getElementById('lPassErr').textContent='';};
  const setErr=(id,msg)=>{const e=document.getElementById(id);if(e)e.textContent=msg;};
  return {init,logout};
})();

document.addEventListener('DOMContentLoaded',()=>{DB.seed();Auth.init();});
