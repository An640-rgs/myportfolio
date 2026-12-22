const menuIcon=document.getElementById("menuIcon");
const navMenu=document.getElementById("navMenu");
if(menuIcon&&navMenu){menuIcon.addEventListener("click",()=>{const open=navMenu.classList.toggle("active");menuIcon.setAttribute("aria-expanded",String(open));});navMenu.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{navMenu.classList.remove("active");menuIcon.setAttribute("aria-expanded","false");}));}
const words=["Python Development","Data Analytics","Machine Learning","Web Development"];
const typeDiv=document.getElementById("typewriter");
if(typeDiv){let wordIndex=0,charIndex=0,deleting=false;function type(){const word=words[wordIndex];typeDiv.textContent=word.substring(0,charIndex);if(!deleting&&charIndex<word.length){charIndex++;setTimeout(type,85);}else if(!deleting){deleting=true;setTimeout(type,1150);}else if(charIndex>0){charIndex--;setTimeout(type,42);}else{deleting=false;wordIndex=(wordIndex+1)%words.length;setTimeout(type,250);}}type();}
const year=document.getElementById("year");if(year)year.textContent=new Date().getFullYear();