import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import StoryScene from './StoryScene';

gsap.registerPlugin(ScrollTrigger);

function hasWebGL(): boolean {
	try {
		const canvas = document.createElement('canvas');
		return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
	} catch {
		return false;
	}
}

export default function ScrollStory() {
	const [mounted, setMounted] = useState(false);
	const [webgl, setWebgl] = useState(false);
	const [reduced, setReduced] = useState(false);
	const [active, setActive] = useState(true);
	const [touch, setTouch] = useState(false);
	const progress = useRef(0);
	const rail = useRef<HTMLDivElement>(null);

	useEffect(() => {
		setMounted(true);
		setWebgl(hasWebGL());
		setTouch(window.matchMedia('(pointer: coarse)').matches);

		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		setReduced(mq.matches);
		const onMotion = (event: MediaQueryListEvent) => setReduced(event.matches);
		mq.addEventListener('change', onMotion);

		const story = document.getElementById('story');
		let trigger: ScrollTrigger | undefined;
		let observer: IntersectionObserver | undefined;

		if (story) {
			trigger = ScrollTrigger.create({
				trigger: story,
				start: 'top top',
				end: 'bottom bottom',
				onUpdate: (self) => {
					progress.current = self.progress;
					if (rail.current) rail.current.style.transform = `scaleY(${self.progress})`;
				},
			});

			observer = new IntersectionObserver(
				(entries) => setActive(entries[0]?.isIntersecting ?? false),
				{ rootMargin: '10% 0px' },
			);
			observer.observe(story);
		}

		return () => {
			mq.removeEventListener('change', onMotion);
			trigger?.kill();
			observer?.disconnect();
		};
	}, []);

	return (
		<div
			className="absolute inset-0 bg-[#04090f] bg-cover bg-center"
			style={{ backgroundImage: "url('/images/poster.jpg')" }}
		>
			{mounted && webgl && (
				<StoryScene
					active={active}
					reduced={reduced}
					shadows={!touch}
					progressRef={progress}
				/>
			)}

			<div className="pointer-events-none absolute right-5 top-1/2 hidden h-40 w-px -translate-y-1/2 bg-white/15 md:block">
				<div
					ref={rail}
					className="h-full w-full origin-top bg-teal-300"
					style={{ transform: 'scaleY(0)' }}
				/>
			</div>
		</div>
	);
}
