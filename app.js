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
  window.addEventListener("pointermove",e=>{
    glow.style.opacity=1;
    glow.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;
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
