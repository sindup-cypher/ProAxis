'use strict';
const Charts = (() => {
  const cv = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  const bar = (stats) => {
    const canvas=document.getElementById('barChart'); if(!canvas) return;
    const dpr=window.devicePixelRatio||1;
    const w=canvas.offsetWidth||500, h=200;
    canvas.width=w*dpr; canvas.height=h*dpr;
    canvas.style.width=w+'px'; canvas.style.height=h+'px';
    const ctx=canvas.getContext('2d'); ctx.scale(dpr,dpr);
    ctx.clearRect(0,0,w,h);

    const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const base=Math.max(1,Math.round((stats.total||6)/7));
    const data=days.map(()=>Math.max(0,base+Math.floor(Math.random()*3)-1));
    const todayIdx=new Date().getDay()===0?6:new Date().getDay()-1;
    data[todayIdx]=Math.max(1,stats.done||1);
    const maxV=Math.max(...data,1);
    const pad={t:16,r:16,b:36,l:36};
    const W=w-pad.l-pad.r, H=h-pad.t-pad.b;
    const gap=W/days.length, bw=Math.max(12,gap*0.48);
    const accent=cv('--accent')||'#4f46e5';
    const border=cv('--border')||'#e5e7f0';
    const t3=cv('--t3')||'#9ca3af';

    // Grid
    ctx.strokeStyle=border; ctx.lineWidth=1;
    for(let i=0;i<=4;i++){
      const gy=pad.t+H-(i/4)*H;
      ctx.beginPath(); ctx.moveTo(pad.l,gy); ctx.lineTo(pad.l+W,gy); ctx.stroke();
      ctx.fillStyle=t3; ctx.font='10px Plus Jakarta Sans,sans-serif'; ctx.textAlign='right';
      ctx.fillText(Math.round((i/4)*maxV),pad.l-6,gy+4);
    }

    // Gradient bars
    days.forEach((lbl,i)=>{
      const bh=(data[i]/maxV)*H, by=pad.t+H-bh, bx=pad.l+i*gap+(gap-bw)/2;
      const isToday=i===todayIdx;
      if(isToday){
        const g=ctx.createLinearGradient(0,by,0,by+bh);
        g.addColorStop(0,accent); g.addColorStop(1,accent+'88');
        ctx.fillStyle=g;
      } else { ctx.fillStyle=accent+'28'; }
      const r=Math.min(5,bw/2);
      ctx.beginPath();
      ctx.moveTo(bx+r,by); ctx.lineTo(bx+bw-r,by);
      ctx.quadraticCurveTo(bx+bw,by,bx+bw,by+r);
      ctx.lineTo(bx+bw,by+bh); ctx.lineTo(bx,by+bh); ctx.lineTo(bx,by+r);
      ctx.quadraticCurveTo(bx,by,bx+r,by); ctx.closePath(); ctx.fill();
      if(isToday && data[i]>0){
        ctx.fillStyle=accent; ctx.font='bold 11px Space Grotesk,sans-serif'; ctx.textAlign='center';
        ctx.fillText(data[i],bx+bw/2,by-5);
      }
      ctx.fillStyle=isToday?accent:t3; ctx.font=`${isToday?'bold ':''}11px Plus Jakarta Sans,sans-serif`; ctx.textAlign='center';
      ctx.fillText(lbl,pad.l+i*gap+gap/2,h-10);
    });
  };

  const donut = (bp) => {
    const canvas=document.getElementById('donutChart'); if(!canvas) return;
    const dpr=window.devicePixelRatio||1;
    const w=canvas.offsetWidth||200, h=160;
    canvas.width=w*dpr; canvas.height=h*dpr;
    canvas.style.width=w+'px'; canvas.style.height=h+'px';
    const ctx=canvas.getContext('2d'); ctx.scale(dpr,dpr);
    ctx.clearRect(0,0,w,h);

    const vals=[bp.high||0,bp.inprogress||0,bp.done||0,bp.low||0];
    const colors=['#ef4444','#4f46e5','#10b981','#f59e0b'];
    const labels=['High Priority','In Progress','Completed','Low Priority'];
    const total=vals.reduce((a,b)=>a+b,0)||1;
    const cx=w/2, cy=h/2, r=Math.min(cx,cy)-10;
    let sa=-Math.PI/2;
    vals.forEach((v,i)=>{
      if(v===0) return;
      const sl=(v/total)*2*Math.PI;
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,sa,sa+sl);
      ctx.fillStyle=colors[i]; ctx.fill(); sa+=sl;
    });
    // hole
    ctx.beginPath(); ctx.arc(cx,cy,r*.58,0,2*Math.PI);
    ctx.fillStyle=cv('--surf')||'#fff'; ctx.fill();
    // center text
    ctx.fillStyle=cv('--t1')||'#111'; ctx.font=`bold 20px Space Grotesk,sans-serif`;
    ctx.textAlign='center'; ctx.fillText(total,cx,cy+5);
    ctx.fillStyle=cv('--t3')||'#888'; ctx.font='10px Plus Jakarta Sans,sans-serif';
    ctx.fillText('Tasks',cx,cy+18);

    // Legend
    const leg=document.getElementById('donutLegend'); if(!leg) return;
    leg.innerHTML=labels.map((l,i)=>`<div class="dl-item"><span class="dl-dot" style="background:${colors[i]}"></span>${l} (${vals[i]})</div>`).join('');
  };

  const progBars = (stats) => {
    const el=document.getElementById('progBars'); if(!el) return;
    const t=stats.total||1;
    const rows=[
      {label:'Task Completion',pct:Math.round((stats.done/t)*100),color:'var(--green)'},
      {label:'In Progress',pct:Math.round((stats.inprogress/t)*100),color:'var(--accent)'},
      {label:'High Priority Tasks',pct:Math.round(((stats.byPri?.high||0)/t)*100),color:'var(--red)'},
      {label:'On-time Delivery',pct:Math.round(Math.random()*20+75),color:'var(--amber)'},
    ];
    el.innerHTML=rows.map(r=>`
      <div class="prog-item">
        <div class="prog-header"><span>${r.label}</span><span>${r.pct}%</span></div>
        <div class="prog-track"><div class="prog-fill" style="width:${r.pct}%;background:${r.color}"></div></div>
      </div>`).join('');
  };

  const render = stats => { bar(stats); donut({high:stats.byPri?.high||0,inprogress:stats.inprogress||0,done:stats.done||0,low:stats.byPri?.low||0}); progBars(stats); };
  return {render};
})();
