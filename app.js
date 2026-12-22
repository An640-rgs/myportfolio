const menuIcon=document.getElementById("menuIcon");
const navMenu=document.getElementById("navMenu");
if(menuIcon&&navMenu){menuIcon.addEventListener("click",()=>{const open=navMenu.classList.toggle("active");menuIcon.setAttribute("aria-expanded",String(open));});navMenu.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{navMenu.classList.remove("active");menuIcon.setAttribute("aria-expanded","false");}));}
const words=["Python Development","Data Analytics","Machine Learning","Web Development"];
const typeDiv=document.getElementById("typewriter");
if(typeDiv){let wordIndex=0,charIndex=0,deleting=false;function type(){const word=words[wordIndex];typeDiv.textContent=word.substring(0,charIndex);if(!deleting&&charIndex<word.length){charIndex++;setTimeout(type,85);}else if(!deleting){deleting=true;setTimeout(type,1150);}else if(charIndex>0){charIndex--;setTimeout(type,42);}else{deleting=false;wordIndex=(wordIndex+1)%words.length;setTimeout(type,250);}}type();}
const year=document.getElementById("year");if(year)year.textContent=new Date().getFullYear();

/* ========== Animations ========== */
const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer=window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* Scroll reveal with stagger */
document.querySelectorAll(".section-kicker,.section-heading,.section-lead,.about-copy,.skill-card,.project-card,.education-item,.contact-inner>h2,.contact-inner>p,.contact-inner>.button,.contact-email").forEach(el=>{
  el.classList.add("reveal");
  const index=[...el.parentElement.children].filter(c=>c.tagName===el.tagName&&c.className.split(" ")[0]===el.className.split(" ")[0]).indexOf(el);
  el.style.setProperty("--d",`${Math.max(index,0)*0.12}s`);
});
document.querySelectorAll(".pills").forEach(group=>[...group.children].forEach((pill,i)=>pill.style.setProperty("--i",i)));

/* Number count-up */
function countUp(el){
  const target=Number(el.dataset.count),from=Number(el.dataset.from||0),suffix=el.dataset.suffix||"";
  const decimals=(el.dataset.count.split(".")[1]||"").length;
  if(reducedMotion)return;
  let start;
  function step(time){
    start??=time;
    const t=Math.min((time-start)/1400,1);
    el.textContent=(from+(target-from)*(1-Math.pow(1-t,3))).toFixed(decimals)+suffix;
    if(t<1)requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

const revealer=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(!entry.isIntersecting)return;
  entry.target.classList.add("in");
  if(entry.target.dataset.count)countUp(entry.target);
  entry.target.querySelectorAll("[data-count]").forEach(countUp);
  revealer.unobserve(entry.target);
}),{threshold:0.15});
document.querySelectorAll(".reveal").forEach(el=>revealer.observe(el));

/* Highlight the current section in the navigation */
const spy=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(!entry.isIntersecting)return;
  navMenu.querySelectorAll("a").forEach(a=>a.classList.toggle("current",a.getAttribute("href")===`#${entry.target.id}`));
}),{rootMargin:"-45% 0px -50% 0px"});
document.querySelectorAll("main section[id]").forEach(section=>spy.observe(section));

/* Scroll progress bar */
const progress=document.querySelector(".progress");
function updateProgress(){
  const max=document.documentElement.scrollHeight-window.innerHeight;
  progress.style.transform=`scaleX(${max>0?window.scrollY/max:0})`;
}
window.addEventListener("scroll",updateProgress,{passive:true});
updateProgress();

/* Mouse effects (desktop only) */
if(finePointer&&!reducedMotion){
  const glow=document.querySelector(".cursor-glow");
  const layers=[[".monogram",14],[".orbit-one",-10],[".orbit-two",-18],[".spark-one",30],[".spark-two",-30]].map(([selector,depth])=>[document.querySelector(selector),depth]);
  window.addEventListener("pointermove",e=>{
    glow.style.opacity=1;
    glow.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;
    const x=e.clientX/window.innerWidth-0.5,y=e.clientY/window.innerHeight-0.5;
    layers.forEach(([el,depth])=>el.style.marginLeft=`${x*depth*2}px`);
    layers.forEach(([el,depth])=>el.style.marginTop=`${y*depth*2}px`);
  },{passive:true});

  document.querySelectorAll(".skill-card,.project-card").forEach(card=>{
    card.addEventListener("pointermove",e=>{
      const r=card.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      card.style.setProperty("--mx",`${x}px`);
      card.style.setProperty("--my",`${y}px`);
      card.style.transform=`perspective(800px) rotateX(${(0.5-y/r.height)*7}deg) rotateY(${(x/r.width-0.5)*7}deg) translateY(-5px)`;
    });
    card.addEventListener("pointerleave",()=>card.style.transform="");
  });

  document.querySelectorAll(".button").forEach(button=>{
    button.addEventListener("pointermove",e=>{
      const r=button.getBoundingClientRect();
      button.style.transform=`translate(${(e.clientX-r.left-r.width/2)*0.18}px,${(e.clientY-r.top-r.height/2)*0.3}px)`;
    });
    button.addEventListener("pointerleave",()=>button.style.transform="");
  });
}

/* Neural-network style particles behind the hero */
const canvas=document.querySelector(".hero-canvas");
if(canvas&&!reducedMotion){
  const ctx=canvas.getContext("2d");
  let width=0,height=0,points=[],frame=0,visible=true;
  const mouse={x:-999,y:-999};
  function resize(){
    const ratio=Math.min(window.devicePixelRatio||1,2);
    width=canvas.clientWidth;height=canvas.clientHeight;
    canvas.width=width*ratio;canvas.height=height*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    points=Array.from({length:Math.min(Math.floor(width/18),75)},()=>({x:Math.random()*width,y:Math.random()*height,vx:(Math.random()-0.5)*0.35,vy:(Math.random()-0.5)*0.35}));
  }
  function line(a,b,alpha){
    ctx.strokeStyle=`rgba(167,139,250,${alpha})`;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  function draw(){
    ctx.clearRect(0,0,width,height);
    points.forEach((p,i)=>{
      p.x+=p.vx;p.y+=p.vy;
      if(p.x<0||p.x>width)p.vx*=-1;
      if(p.y<0||p.y>height)p.vy*=-1;
      ctx.fillStyle="rgba(196,181,253,.55)";
      ctx.beginPath();ctx.arc(p.x,p.y,1.6,0,Math.PI*2);ctx.fill();
      for(let j=i+1;j<points.length;j++){
        const d=Math.hypot(p.x-points[j].x,p.y-points[j].y);
        if(d<120)line(p,points[j],(1-d/120)*0.22);
      }
      const m=Math.hypot(p.x-mouse.x,p.y-mouse.y);
      if(m<180)line(p,mouse,(1-m/180)*0.55);
    });
    frame=visible?requestAnimationFrame(draw):0;
  }
  window.addEventListener("pointermove",e=>{const r=canvas.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top;},{passive:true});
  let lastWidth=window.innerWidth;
  window.addEventListener("resize",()=>{if(window.innerWidth!==lastWidth){lastWidth=window.innerWidth;resize();}});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible&&!frame)frame=requestAnimationFrame(draw);}).observe(canvas);
  resize();
}
