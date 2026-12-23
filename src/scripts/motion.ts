import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

declare global {
	interface Window {
		__lenis?: Lenis;
	}
}

if (!prefersReduced && !window.__lenis) {
	const lenis = new Lenis({ lerp: 0.1 });
	window.__lenis = lenis;
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((time) => {
		lenis.raf(time * 1000);
	});
	gsap.ticker.lagSmoothing(0);
}

const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));

if (revealEls.length && !prefersReduced && 'IntersectionObserver' in window) {
	const io = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					entry.target.classList.add('is-visible');
					io.unobserve(entry.target);
				}
			}
		},
		{ rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
	);

	for (const el of revealEls) {
		el.classList.add('reveal-init');
		io.observe(el);
	}
}

window.addEventListener('load', () => ScrollTrigger.refresh());
