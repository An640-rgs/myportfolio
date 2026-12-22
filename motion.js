// Scroll-driven and space-themed motion (GSAP)
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);

  // Shooting stars at random moments
  const sky = document.querySelector(".shooting");
  function shoot() {
    if (!document.hidden) {
      const star = document.createElement("i");
      star.style.left = `${30 + Math.random() * 70}%`;
      star.style.top = `${Math.random() * 45}%`;
      sky.appendChild(star);
      gsap.fromTo(star, { x: 0, y: 0, opacity: 1 },
        { x: -520, y: 300, opacity: 0, duration: 1.3, ease: "power1.in", onComplete: () => star.remove() });
    }
    gsap.delayedCall(1.2 + Math.random() * 3, shoot);
  }
  shoot();

  // Hero drifts away as you leave orbit
  gsap.to(".hero-art", { yPercent: 25, scale: 0.8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero-copy", { yPercent: -12, opacity: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "center top+=200", end: "bottom top", scrub: true } });

  // Skill solar system spins up into view
  gsap.from(".solar", { scale: 0.6, rotate: -60, opacity: 0, ease: "none", scrollTrigger: { trigger: ".solar", start: "top bottom", end: "top 55%", scrub: 1 } });

  // Rocket flies down the education timeline
  gsap.fromTo(".timeline-rocket", { top: "0%" }, { top: "100%", ease: "none", scrollTrigger: { trigger: ".education-list", start: "top 70%", end: "bottom 50%", scrub: 0.6 } });

  // Planet rises behind the contact section
  gsap.from(".horizon", { yPercent: 60, ease: "none", scrollTrigger: { trigger: ".contact-section", start: "top bottom", end: "bottom bottom", scrub: true } });

  // Back-to-top rocket launches off the screen
  const launcher = document.querySelector(".launcher");
  ScrollTrigger.create({ start: 500, end: "max", onToggle: self => launcher.classList.toggle("show", self.isActive) });
  launcher.addEventListener("click", () => {
    gsap.timeline()
      .to(launcher.firstElementChild, { y: -window.innerHeight, duration: 0.8, ease: "power2.in" })
      .set(launcher.firstElementChild, { y: 0 });
  });
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
