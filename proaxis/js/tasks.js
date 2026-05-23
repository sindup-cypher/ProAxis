'use strict';
const Tasks = (() => {
  let tasks=[], delId=null, dragId=null, sq='', fs='', fp='', sort='newest';

  const load=()=>{ tasks=DB.get('tasks',[]); };
  const save=()=>DB.set('tasks',tasks);

  const init=()=>{ load(); bindEvents(); render(); };

  const bindEvents=()=>{
    document.getElementById('openAddTask')?.addEventListener('click',()=>openModal());
    document.getElementById('closeTaskModal')?.addEventListener('click',closeModal);
    document.getElementById('cancelTaskModal')?.addEventListener('click',closeModal);
    document.getElementById('taskForm')?.addEventListener('submit',onSave);
    document.getElementById('taskSearch')?.addEventListener('input',U.debounce(e=>{
      sq=e.target.value.trim().toLowerCase();
      const cb=document.getElementById('clearSearch');
      if(cb) cb.style.display=sq?'block':'none';
      render();
    }));
    document.getElementById('clearSearch')?.addEventListener('click',()=>{
      document.getElementById('taskSearch').value=''; sq='';
      document.getElementById('clearSearch').style.display='none'; render();
    });
    document.getElementById('fltStatus')?.addEventListener('change',e=>{fs=e.target.value;render();});
    document.getElementById('fltPriority')?.addEventListener('change',e=>{fp=e.target.value;render();});
    document.getElementById('fltSort')?.addEventListener('change',e=>{sort=e.target.value;render();});
    document.getElementById('closeConfirm')?.addEventListener('click',closeConfirm);
    document.getElementById('cancelConfirm')?.addEventListener('click',closeConfirm);
    document.getElementById('doDelete')?.addEventListener('click',()=>{ if(delId){tasks=tasks.filter(t=>t.id!==delId);save();render();Toast.show('Task deleted','warning');delId=null;} closeConfirm(); });
  };

  const filtered=()=>{
    let a=[...tasks];
    if(sq) a=a.filter(t=>t.title.toLowerCase().includes(sq)||(t.desc||'').toLowerCase().includes(sq));
    if(fs) a=a.filter(t=>t.status===fs);
    if(fp) a=a.filter(t=>t.priority===fp);
    a.sort((x,y)=>{
      if(sort==='newest') return y.created-x.created;
      if(sort==='oldest') return x.created-y.created;
      if(sort==='due') return (x.due||'9')<(y.due||'9')?-1:1;
      if(sort==='priority') return U.priOrd[x.priority]-U.priOrd[y.priority];
      return 0;
    });
    return a;
  };

  const render=()=>{
    load();
    const all=filtered();
    ['todo','inprogress','done'].forEach(s=>{
      const col=document.getElementById('cards'+s.charAt(0).toUpperCase()+s.slice(1).replace('progress','Progress'));
      const cnt=document.getElementById('cnt'+s.charAt(0).toUpperCase()+s.slice(1).replace('progress','Progress').replace('done','Done'));
      if(!col) return;
      const grp=all.filter(t=>t.status===s);
      if(cnt) cnt.textContent=grp.length;
      if(!grp.length){
        col.innerHTML=`<div class="kb-empty"><i class="fa-regular fa-rectangle-list"></i><span>${sq?'No matches':'Drop tasks here'}</span></div>`;
      } else {
        col.innerHTML=grp.map((t,i)=>cardHtml(t,i)).join('');
        col.querySelectorAll('.task-card').forEach(c=>{ c.addEventListener('dragstart',onDS); c.addEventListener('dragend',onDE); });
        col.querySelectorAll('.tc-btn.edit').forEach(b=>b.addEventListener('click',()=>openModal(b.dataset.id)));
        col.querySelectorAll('.tc-btn.del').forEach(b=>b.addEventListener('click',()=>{delId=b.dataset.id;openConfirm();}));
      }
    });
    document.querySelectorAll('.kb-cards').forEach(z=>{ z.addEventListener('dragover',onDO); z.addEventListener('dragleave',onDL); z.addEventListener('drop',onDrop); });
    const b=document.getElementById('taskBadge'); if(b) b.textContent=tasks.filter(t=>t.status!=='done').length;
    Dashboard.refresh();
  };

  const cardHtml=(t,i)=>{
    const {text,cls}=U.dueLabel(t.due);
    const pe={high:'🔴',medium:'🟡',low:'🟢'};
    return `<div class="task-card" data-id="${t.id}" data-pri="${t.priority}" draggable="true" style="animation:fadeUp .25s ease ${i*.04}s both">
      <div class="tc-top">
        <span class="tc-title">${U.esc(t.title)}</span>
        <div class="tc-actions">
          <button class="tc-btn edit" data-id="${t.id}" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="tc-btn del" data-id="${t.id}" title="Delete"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      </div>
      ${t.desc?`<div class="tc-desc">${U.esc(t.desc)}</div>`:''}
      <div class="tc-meta">
        <span class="tc-tag ${t.priority}">${pe[t.priority]} ${t.priority}</span>
        ${t.assignee?`<span style="font-size:11px;color:var(--t3)"><i class="fa-regular fa-user"></i> ${U.esc(t.assignee)}</span>`:''}
        ${t.due?`<span class="tc-due ${cls}"><i class="fa-regular fa-calendar-days"></i> ${text||U.fmtDate(t.due)}</span>`:''}
      </div>
    </div>`;
  };

  // Drag & Drop
  const onDS=e=>{ dragId=e.currentTarget.dataset.id; e.currentTarget.classList.add('dragging'); e.dataTransfer.effectAllowed='move'; };
  const onDE=e=>{ e.currentTarget.classList.remove('dragging'); document.querySelectorAll('.kb-cards').forEach(c=>c.classList.remove('drag-over')); dragId=null; };
  const onDO=e=>{ e.preventDefault(); document.querySelectorAll('.kb-cards').forEach(c=>c.classList.remove('drag-over')); e.currentTarget.classList.add('drag-over'); };
  const onDL=e=>e.currentTarget.classList.remove('drag-over');
  const onDrop=e=>{
    e.preventDefault();
    const ns=e.currentTarget.dataset.status;
    if(dragId&&ns){ const t=tasks.find(x=>x.id===dragId); if(t&&t.status!==ns){ t.status=ns; save(); render(); Toast.show('Task moved to '+ns.replace('inprogress','In Progress'),'success'); } }
    document.querySelectorAll('.kb-cards').forEach(c=>c.classList.remove('drag-over'));
  };

  const openModal=(id=null)=>{
    document.getElementById('taskForm').reset();
    document.getElementById('tTitleErr').textContent='';
    if(id){
      const t=tasks.find(x=>x.id===id); if(!t) return;
      document.getElementById('taskModalTitle').textContent='Edit Task';
      document.getElementById('taskId').value=t.id;
      document.getElementById('tTitle').value=t.title;
      document.getElementById('tDesc').value=t.desc||'';
      document.getElementById('tPriority').value=t.priority;
      document.getElementById('tStatus').value=t.status;
      document.getElementById('tDue').value=t.due||'';
      document.getElementById('tAssignee').value=t.assignee||'';
    } else {
      document.getElementById('taskModalTitle').textContent='New Task';
      document.getElementById('taskId').value='';
      document.getElementById('tDue').value=U.today();
    }
    document.getElementById('taskModal').classList.add('show');
  };
  const closeModal=()=>document.getElementById('taskModal').classList.remove('show');
  const openConfirm=()=>document.getElementById('confirmModal').classList.add('show');
  const closeConfirm=()=>document.getElementById('confirmModal').classList.remove('show');

  const onSave=e=>{
    e.preventDefault();
    const title=document.getElementById('tTitle').value.trim();
    const pri=document.getElementById('tPriority').value;
    if(!title){document.getElementById('tTitleErr').textContent='Title is required';return;}
    if(!pri){document.getElementById('tTitleErr').textContent='Please select a priority';return;}
    const id=document.getElementById('taskId').value;
    const data={title,desc:document.getElementById('tDesc').value.trim(),priority:pri,status:document.getElementById('tStatus').value,due:document.getElementById('tDue').value,assignee:document.getElementById('tAssignee').value.trim()};
    if(id){const idx=tasks.findIndex(t=>t.id===id);if(idx>-1)tasks[idx]={...tasks[idx],...data};Toast.show('Task updated!','success');}
    else{tasks.unshift({id:U.id(),created:Date.now(),...data});Toast.show('Task added!','success');Notifs.add('New Task','\"'+title+'\" added to your board.','fa-circle-check','green');}
    save(); closeModal(); render();
  };

  const getStats=()=>{
    load();
    return {total:tasks.length,done:tasks.filter(t=>t.status==='done').length,pending:tasks.filter(t=>t.status!=='done').length,inprogress:tasks.filter(t=>t.status==='inprogress').length,byPri:{high:tasks.filter(t=>t.priority==='high').length,medium:tasks.filter(t=>t.priority==='medium').length,low:tasks.filter(t=>t.priority==='low').length},recent:[...tasks].sort((a,b)=>b.created-a.created).slice(0,5)};
  };
  return {init,render,getStats};
})();
