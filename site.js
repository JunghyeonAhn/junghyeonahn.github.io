/* Interactions for the prerendered pages. Content is already in the HTML; this file only adds behaviour. */
(()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* Language: remember the visitor's choice and send them to the same page in that language next time. */
const lang=document.body.dataset.lang,btn=$("#lang");
if(btn)btn.addEventListener("click",()=>{try{localStorage.setItem("lang",btn.dataset.lang)}catch(e){}});
try{const want=localStorage.getItem("lang");if(want&&want!==lang&&btn&&!sessionStorage.getItem("langHop")){sessionStorage.setItem("langHop","1");location.replace(btn.href+location.hash)}else sessionStorage.removeItem("langHop")}catch(e){}

/* Project list filter */
const chips=$$(".chips button");
chips.forEach(b=>b.addEventListener("click",()=>{const c=b.dataset.c;chips.forEach(x=>x.setAttribute("aria-pressed",x===b));$$("#plist .card").forEach(a=>{a.hidden=!(c==="all"||a.dataset.cat===c)})}));

/* Interactive process diagram */
const box=$(".fx");if(!box)return;
const btns=[...box.querySelectorAll(".fx-track button")],lis=[...box.querySelectorAll(".fx-track li")],panel=box.querySelector(".fx-panel"),play=box.querySelector(".play"),n=btns.length;
const K=JSON.parse(box.dataset.kinds||"{}"),T={play:box.dataset.play,pause:box.dataset.pause};
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;let cur=0,timer=null;
const kind=li=>(li.className.match(/k-(\w)/)||[])[1]||"a";
const show=(i,focus)=>{cur=(i+n)%n;btns.forEach((b,j)=>{b.setAttribute("aria-selected",j===cur);b.tabIndex=j===cur?0:-1;lis[j].classList.toggle("on",j===cur);lis[j].classList.toggle("done",j<cur)});
  box.style.setProperty("--p",n>1?cur/(n-1):1);const li=lis[cur],k=kind(li);
  panel.innerHTML=`<p class="eyebrow"><span class="kd k-${k}">${K[k]||""}</span> ${cur+1} / ${n}</p><h3>${btns[cur].querySelector(".nm").textContent}</h3>${li.querySelector(".fx-d").innerHTML}`;
  panel.setAttribute("aria-labelledby","fx-t"+cur);if(focus)btns[cur].focus()};
const stop=()=>{clearInterval(timer);timer=null;play.textContent=T.play;play.setAttribute("aria-pressed","false")};
const start=()=>{if(cur===n-1)show(0);play.textContent=T.pause;play.setAttribute("aria-pressed","true");timer=setInterval(()=>{if(cur>=n-1){stop();return}show(cur+1)},reduce?3500:2200)};
btns.forEach((b,i)=>{b.onclick=()=>{stop();show(i)};b.onkeydown=e=>{const m={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
  if(m){e.preventDefault();stop();show(cur+m,true)}else if(e.key==="Home"){e.preventDefault();stop();show(0,true)}else if(e.key==="End"){e.preventDefault();stop();show(n-1,true)}}});
box.querySelector('[data-a="prev"]').onclick=()=>{stop();show(cur-1)};box.querySelector('[data-a="next"]').onclick=()=>{stop();show(cur+1)};
play.onclick=()=>timer?stop():start();show(0);
})();
