'use strict';
const DB = (() => {
  const K = 'pax2_';
  const get = (k, fb=null) => { try { const r=localStorage.getItem(K+k); return r!==null?JSON.parse(r):fb; } catch{return fb;} };
  const set = (k, v) => { try{localStorage.setItem(K+k,JSON.stringify(v));return true;}catch{return false;} };
  const del = k => localStorage.removeItem(K+k);

  const off = d => { const x=new Date(); x.setDate(x.getDate()+d); return x.toISOString().split('T')[0]; };

  const seed = () => {
    if(get('seeded')) return;
    set('profile',{firstName:'Alex',lastName:'Johnson',email:'admin@proaxis.com',phone:'+1 (555) 012-3456',dept:'Engineering',empId:'EMP-0042',role:'Senior Developer',bio:'Passionate engineer with 5+ years building scalable web applications. Love clean code, great UX, and strong coffee.',avatar:null});
    set('tasks',[
      {id:'t1',title:'Redesign onboarding flow',desc:'Create wireframes and hi-fi prototypes for the new onboarding experience.',priority:'high',status:'inprogress',due:off(1),assignee:'Alex Johnson',created:Date.now()},
      {id:'t2',title:'Refactor authentication module',desc:'Upgrade JWT handling, add refresh tokens and MFA support.',priority:'high',status:'todo',due:off(3),assignee:'Alex Johnson',created:Date.now()-1e5},
      {id:'t3',title:'Write Q2 performance report',desc:'Compile metrics and prepare executive summary slides.',priority:'medium',status:'todo',due:off(5),assignee:'Alex Johnson',created:Date.now()-2e5},
      {id:'t4',title:'Fix mobile responsive bugs',desc:'Resolve CSS breakpoint issues on tablet and mobile.',priority:'medium',status:'done',due:off(-1),assignee:'Alex Johnson',created:Date.now()-3e5},
      {id:'t5',title:'Code review — PR #312',desc:'Review feature branch for the analytics dashboard module.',priority:'low',status:'done',due:off(-2),assignee:'Alex Johnson',created:Date.now()-4e5},
      {id:'t6',title:'Unit tests for payment service',desc:'Achieve 90%+ test coverage on billing and invoicing.',priority:'medium',status:'inprogress',due:off(7),assignee:'Alex Johnson',created:Date.now()-5e5},
    ]);
    const today=new Date(); const att=[];
    for(let i=1;i<=20;i++){
      const d=new Date(today); d.setDate(today.getDate()-i);
      if(d.getDay()===0||d.getDay()===6) continue;
      const ok=Math.random()>.1;
      const ci=ok?`0${8+Math.floor(Math.random()*1)}:${String(Math.floor(Math.random()*59)).padStart(2,'0')} AM`:null;
      const co=ok?`0${5+Math.floor(Math.random()*2)}:${String(Math.floor(Math.random()*59)).padStart(2,'0')} PM`:null;
      att.push({id:'a'+i,date:d.toISOString().split('T')[0],status:ok?'present':'absent',checkin:ci,checkout:co,hours:ok?(7+Math.random()*2).toFixed(1):0});
    }
    set('attendance',att);
    set('reports',[]);
    set('notifs',[
      {id:'n1',title:'Task Due Tomorrow',msg:'"Redesign onboarding flow" is due tomorrow.',icon:'fa-clock',color:'amber',ts:Date.now()-3600000,read:false},
      {id:'n2',title:'Attendance Reminder',msg:"Don't forget to mark today's attendance.",icon:'fa-calendar-check',color:'blue',ts:Date.now()-7200000,read:false},
      {id:'n3',title:'Report Pending',msg:'Submit your daily work report for today.',icon:'fa-file-lines',color:'purple',ts:Date.now()-10800000,read:true},
    ]);
    set('theme','light');
    set('seeded',true);
  };
  return {get,set,del,seed};
})();
