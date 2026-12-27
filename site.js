/* Interactions for the prerendered pages. Content is already in the HTML; this file only adds behaviour. */
(()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* Language: remember the visitor's choice and send them to the same page in that language next time. */
const lang=document.body.dataset.lang,btn=$("#lang");
if(btn)btn.addEventListener("click",()=>{try{localStorage.setItem("lang",btn.dataset.lang)}catch(e){}});
try{const want=localStorage.getItem("lang");if(want&&want!==lang&&btn&&!sessionStorage.getItem("langHop")){sessionStorage.setItem("langHop","1");location.replace(btn.href+location.hash)}else sessionStorage.removeItem("langHop")}catch(e){}

/* Project list filter */
const chips=$$(".chips button");
chips.forEach(b=>b.addEventListener("click",()=>{const c=b.dataset.c;chips.forEach(x=>x.setAttribute("aria-pressed",x===b));$$("#plist .card").forEach(a=>{a.hidden=!(c==="all"||a.dataset.cat===c)})}));

/* Process diagram: a pulse travels the pipeline step by step while it is on screen.
   Tap a step, drag across the steps, or use the arrow keys to take over; it resumes after a pause.
   Spring values follow step-progress (line 160/22, node pop 500/14). */
const box=$(".fx");if(!box)return;
const track=box.querySelector(".fx-track"),bar=box.querySelector(".fx-bar"),btns=[...track.querySelectorAll("button")],lis=[...track.querySelectorAll("li")],panel=box.querySelector(".fx-panel"),n=btns.length;
const K=JSON.parse(box.dataset.kinds||"{}"),reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,narrow=matchMedia("(max-width: 767px)");
const kind=li=>(li.className.match(/k-(\w)/)||[])[1]||"a";
const L={x:0,v:0,t:0},pops=lis.map(()=>({x:1,v:0}));
let cur=-1,hold=0,clock=0,next=1.6,visible=false,raf=0,last=0;
const show=(i,focus,user)=>{i=Math.max(0,Math.min(n-1,i));if(user)hold=clock+6;if(i===cur){if(focus)btns[i].focus();return}cur=i;
  btns.forEach((b,j)=>{b.setAttribute("aria-selected",j===cur);b.tabIndex=j===cur?0:-1;lis[j].classList.toggle("on",j===cur);lis[j].classList.toggle("done",j<cur)});
  L.t=n>1?cur/(n-1):1;if(reduce){L.x=L.t;paint()}else{pops[cur].x=.75;pops[cur].v=6}
  const li=lis[cur],k=kind(li);
  if(panel){panel.innerHTML=`<p class="eyebrow"><span class="kd k-${k}">${K[k]||""}</span> ${cur+1} / ${n}</p><h3>${btns[cur].querySelector(".nm").textContent}</h3>${li.querySelector(".fx-d").innerHTML}`;panel.setAttribute("aria-labelledby","fx-t"+cur)}
  if(focus)btns[cur].focus();wake()};
const spring=(s,k,c,dt)=>{const a=-k*(s.x-(s.t??1))-c*s.v;s.v+=a*dt;s.x+=s.v*dt};
const paint=()=>{box.style.setProperty("--p",Math.max(0,Math.min(1,L.x)).toFixed(4));lis.forEach((li,j)=>{li.querySelector(".no").style.scale=pops[j].x.toFixed(4)})};
const loop=t=>{const dt=Math.min(.05,(t-(last||t))/1000);last=t;clock+=dt;
  if(!reduce&&visible&&clock>=hold&&clock>=next){show(cur>=n-1?0:cur+1);next=clock+(cur===n-1?3:1.6)}
  for(let s=0;s<4;s++){spring(L,160,22,dt/4);pops.forEach(p=>spring(p,500,14,dt/4))}
  paint();const still=Math.abs(L.x-L.t)<1e-3&&Math.abs(L.v)<1e-3&&pops.every(p=>Math.abs(p.x-1)<1e-3&&Math.abs(p.v)<1e-3);
  if(visible||!still)raf=requestAnimationFrame(loop);else{raf=0;last=0}};
const wake=()=>{if(!raf&&!reduce){last=0;raf=requestAnimationFrame(loop)}};
/* tap, keys */
btns.forEach((b,i)=>{b.addEventListener("click",()=>show(i,false,true));b.addEventListener("keydown",e=>{const m={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
  if(m){e.preventDefault();show(cur+m,true,true)}else if(e.key==="Home"){e.preventDefault();show(0,true,true)}else if(e.key==="End"){e.preventDefault();show(n-1,true,true)}})});
/* drag across the row (wide layout only; on phones the list is vertical and scrolls normally) */
const at=e=>{const r=track.getBoundingClientRect();return Math.round(Math.max(0,Math.min(1,(e.clientX-r.left-r.width/(2*n))/(r.width-r.width/n)))*(n-1))};
let down=false;
track.addEventListener("pointerdown",e=>{if(narrow.matches||e.button)return;down=true;track.setPointerCapture(e.pointerId);track.classList.add("drag");show(at(e),false,true)});
track.addEventListener("pointermove",e=>{if(down)show(at(e),false,true)});
const up=()=>{down=false;track.classList.remove("drag")};track.addEventListener("pointerup",up);track.addEventListener("pointercancel",up);
/* run only while visible */
if("IntersectionObserver"in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)wake()},{threshold:.35}).observe(box);else visible=true;
show(0);L.x=0;paint();
})();
