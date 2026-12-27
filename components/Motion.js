"use client";
import { useEffect } from "react";

// Soft "arrive" motion for sections as they scroll into view. The classes are
// added by script only, so the page reads fine without JavaScript, and
// nothing moves for people who ask for reduced motion.
const TARGETS = [
  ".site .sec-title", ".site .sec-sub", ".site .piece", ".site .pcard", ".site .look",
  ".site .demo .stage", ".site .promise-photos > span", ".site .promise-copy li",
  ".site .visit-card", ".site .steps4", ".site .facts", ".site .custom", ".site .pgrid > *",
].join(",");

export default function Motion() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new WeakSet();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target; io.unobserve(el);
        el.classList.add("in");
        setTimeout(() => { el.classList.remove("rv", "in"); el.style.transitionDelay = ""; }, 1500);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    const scan = () => {
      document.querySelectorAll(TARGETS).forEach((el) => {
        if (seen.has(el)) return; seen.add(el);
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.9) return; // already on screen: leave it alone
        const sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.transitionDelay = Math.min(sibs, 5) * 70 + "ms";
        el.classList.add("rv"); io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(() => scan());
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}
