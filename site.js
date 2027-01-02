/* Interactions for the prerendered pages. Content is already in the HTML; this file only adds behaviour. */
(()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* Language: remember the visitor's choice and send them to the same page in that language next time. */
const lang=document.body.dataset.lang,btn=$("#lang");
if(btn)btn.addEventListener("click",()=>{try{localStorage.setItem("lang",btn.dataset.lang)}catch(e){}});
try{const want=localStorage.getItem("lang");if(want&&want!==lang&&btn&&!sessionStorage.getItem("langHop")){sessionStorage.setItem("langHop","1");location.replace(btn.href+location.hash)}else sessionStorage.removeItem("langHop")}catch(e){}

/* Project list filter */
const chips=$$(".chips button");
chips.forEach(b=>b.addEventListener("click",()=>{const c=b.dataset.c;chips.forEach(x=>x.setAttribute("aria-pressed",x===b));
  $$("#plist .prow").forEach(r=>{r.hidden=!(c==="all"||r.dataset.cat===c)});
  $$("#plist .pgroup").forEach(g=>{g.hidden=!g.querySelector(".prow:not([hidden])")})}));

/* Mockup: on phones it starts closed, and opens at its full height so the page has a single scroll */
const phone=matchMedia("(max-width: 767px)"),mock=$(".demo-d");
if(mock&&phone.matches){mock.open=false;const f=mock.querySelector("iframe"),fit=()=>{try{const y=scrollY,doc=f.contentDocument.documentElement;f.style.height="auto";f.style.height=doc.scrollHeight+"px";if(scrollY!==y)scrollTo({top:y,behavior:"instant"})}catch(e){}};
  f.addEventListener("load",()=>{fit();try{new ResizeObserver(fit).observe(f.contentDocument.body)}catch(e){}})}

/* Design diagrams: open one at a time in a viewer. Escape, the close button or a tap outside closes it. */
const dgs=$(".dgs");
if(dgs&&window.HTMLDialogElement){const links=[...dgs.querySelectorAll("a")],v=document.createElement("dialog"),mk=(tag,cls,txt,label)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;if(label)e.setAttribute("aria-label",label);return e};
  const h=mk("div","dgv-h"),name=mk("b"),prev=mk("button","","‹",dgs.dataset.prev),nxt=mk("button","","›",dgs.dataset.next),x=mk("button","",dgs.dataset.close),b=mk("div","dgv-b");let at=0;
  v.className="dgv";[prev,nxt,x].forEach(e=>e.type="button");h.append(name,...(links.length>1?[prev,nxt]:[]),x);b.tabIndex=0;v.append(h,b);document.body.append(v);
  const put=i=>{at=(i+links.length)%links.length;const a=links[at],im=new Image();im.width=a.dataset.w;im.height=a.dataset.h;im.alt=a.dataset.alt;im.src=a.href;name.textContent=a.textContent;v.setAttribute("aria-label",a.textContent);b.replaceChildren(im);b.scrollTo(0,0)};
  links.forEach((a,i)=>a.addEventListener("click",e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();put(i);v.showModal();document.documentElement.style.overflow="hidden"}));
  prev.addEventListener("click",()=>put(at-1));nxt.addEventListener("click",()=>put(at+1));x.addEventListener("click",()=>v.close());
  v.addEventListener("click",e=>{if(e.target===v)v.close()});v.addEventListener("close",()=>{document.documentElement.style.overflow="";links[at].focus()})}

/* Process diagram: a pulse travels the pipeline step by step while it is on screen.
   All step text is always visible, so nothing below moves and nothing has to be clicked to be read.
   Tap a step, drag across the steps, or use the arrow keys to steer the pulse; it carries on after a pause.
   Spring values follow step-progress (line 160/22, node pop 500/14). */
const box=$(".fx");if(!box)return;
const track=box.querySelector(".fx-track"),lis=[...track.querySelectorAll("li:not(.fx-bar)")],btns=lis.map(li=>li.querySelector("button")),nos=lis.map(li=>li.querySelector(".no")),n=lis.length;
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,column=matchMedia("(max-width: 1100px)");
const L={x:0,v:0,t:0},pops=lis.map(()=>({x:1,v:0}));
let cur=-1,hold=0,clock=0,next=1.6,visible=false,raf=0,last=0;
/* Where step i sits along the line, 0 to 1. In a column the steps have different heights, so measure them. */
const along=i=>{if(n<2)return 1;if(!column.matches)return i/(n-1);const y=lis.map(li=>li.offsetTop),len=y[n-1]-y[0];track.style.setProperty("--len",len+"px");return (y[i]-y[0])/len};
const show=(i,focus,user)=>{i=Math.max(0,Math.min(n-1,i));if(user)hold=clock+6;if(i===cur){if(focus)btns[i].focus();return}cur=i;
  lis.forEach((li,j)=>{li.classList.toggle("on",j===cur);li.classList.toggle("done",j<cur);j===cur?btns[j].setAttribute("aria-current","step"):btns[j].removeAttribute("aria-current")});
  L.t=along(cur);if(reduce){L.x=L.t;paint()}else{pops[cur].x=.75;pops[cur].v=6}
  if(focus)btns[cur].focus();wake()};
const spring=(s,k,c,dt)=>{const a=-k*(s.x-(s.t??1))-c*s.v;s.v+=a*dt;s.x+=s.v*dt};
const paint=()=>{box.style.setProperty("--p",Math.max(0,Math.min(1,L.x)).toFixed(4));nos.forEach((el,j)=>{el.style.scale=pops[j].x.toFixed(4)})};
const loop=t=>{const dt=Math.min(.05,(t-(last||t))/1000);last=t;clock+=dt;
  if(visible&&clock>=hold&&clock>=next){show(cur>=n-1?0:cur+1);next=clock+(cur===n-1?3:1.6)}
  for(let s=0;s<4;s++){spring(L,160,22,dt/4);pops.forEach(p=>spring(p,500,14,dt/4))}
  paint();const still=Math.abs(L.x-L.t)<1e-3&&Math.abs(L.v)<1e-3&&pops.every(p=>Math.abs(p.x-1)<1e-3&&Math.abs(p.v)<1e-3);
  if(visible||!still)raf=requestAnimationFrame(loop);else{raf=0;last=0}};
const wake=()=>{if(!raf&&!reduce){last=0;raf=requestAnimationFrame(loop)}};
/* tap, keys */
lis.forEach((li,i)=>{li.addEventListener("click",()=>show(i,false,true));btns[i].addEventListener("keydown",e=>{const to={ArrowRight:cur+1,ArrowDown:cur+1,ArrowLeft:cur-1,ArrowUp:cur-1,Home:0,End:n-1}[e.key];
  if(to!==undefined){e.preventDefault();show(to,true,true)}})});
/* drag along the row (row layout only; the column scrolls normally). Text can still be selected below the line. */
const at=e=>{const r=track.getBoundingClientRect();return Math.floor(Math.max(0,Math.min(.999,(e.clientX-r.left)/r.width))*n)};
let down=false;
track.addEventListener("pointerdown",e=>{if(column.matches||e.button||e.target.closest(".fx-d"))return;down=true;track.setPointerCapture(e.pointerId);track.classList.add("drag");show(at(e),false,true)});
track.addEventListener("pointermove",e=>{if(down)show(at(e),false,true)});
const up=()=>{down=false;track.classList.remove("drag")};track.addEventListener("pointerup",up);track.addEventListener("pointercancel",up);
/* keep the line on its step when the layout changes, and run only while visible */
addEventListener("resize",()=>{L.t=along(cur);if(reduce){L.x=L.t;paint()}else wake()});
if("IntersectionObserver"in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)wake()},{threshold:.2}).observe(box);else visible=true;
show(0);L.x=0;paint();
})();
