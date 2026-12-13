import { css, type Component } from "dreamland/core";

interface StarFlake {
	x: number;
	y: number;
	dx: number;
	dy: number;
	size: number;
	alpha: number;
	twinkle: number;
	swayAmp: number;
	swayFreq: number;
	speed: number;
	col: { r: number; g: number; b: number };
}

export const ThemeBackground: Component<
	{},
	{},
	{
		canvasEl: HTMLCanvasElement;
	}
> = function (cx) {
	cx.mount = () => {
		const canvas = this.canvasEl;
		const ctx = canvas?.getContext("2d");
		if (!canvas || !ctx) return;

		const pointer = { x: -9999, y: -9999, active: false };
		const onPointerMove = (e: PointerEvent) => {
			pointer.x = e.clientX;
			pointer.y = e.clientY;
			pointer.active = true;
		};
		const onPointerLeave = () => {
			pointer.active = false;
		};

		window.addEventListener("pointermove", onPointerMove, { passive: true });
		window.addEventListener("pointerdown", onPointerMove, { passive: true });
		document.addEventListener("mouseleave", onPointerLeave);
		window.addEventListener("blur", onPointerLeave);

		let w = 0;
		let h = 0;
		let flakes: StarFlake[] = [];
		let t = 0;
		let raf = 0;

		const colors = [
			{ r: 255, g: 255, b: 255 },
			{ r: 239, g: 68, b: 68 },
			{ r: 34, g: 197, b: 94 },
		];

		const makeFlake = (y: number): StarFlake => {
			const depth = Math.random() * 0.85 + 0.35;
			const rPick = Math.random();
			const col =
				rPick < 0.65
					? colors[0]
					: rPick < 0.83
						? colors[1]
						: colors[2];
			return {
				x: Math.random() * w,
				y,
				dx: 0,
				dy: 0,
				size: (Math.random() * 1.9 + 0.65) * depth,
				alpha: (Math.random() * 0.55 + 0.25) * depth,
				twinkle: Math.random() * Math.PI * 2,
				swayAmp: Math.random() * 0.55 + 0.16,
				swayFreq: Math.random() * 1.0 + 0.5,
				speed: (Math.random() * 0.5 + 0.16) * depth,
				col,
			};
		};

		const fit = () => {
			const nw = window.innerWidth;
			const nh = window.innerHeight;
			if (!nw || !nh) return;
			const first = flakes.length === 0;
			if (canvas.width !== nw || canvas.height !== nh) {
				canvas.width = nw;
				canvas.height = nh;
			}
			if (nw !== w || nh !== h) {
				w = nw;
				h = nh;
				const count = Math.min(140, Math.floor((w * h) / 7600));
				flakes = flakes.filter((s) => s.x <= w + 16);
				while (flakes.length > count) flakes.pop();
				while (flakes.length < count) {
					flakes.push(
						makeFlake(first ? Math.random() * h : -14 - Math.random() * h * 0.3)
					);
				}
			}
		};

		fit();
		window.addEventListener("resize", fit);

		const draw = () => {
			raf = requestAnimationFrame(draw);
			t += 0.013;
			fit();
			if (!w || !h) return;

			ctx.clearRect(0, 0, w, h);

			const rx = w * (0.24 + Math.sin(t * 0.7) * 0.11);
			const ry = h * (0.3 + Math.cos(t * 0.5) * 0.08);
			const redGlow = ctx.createRadialGradient(
				rx,
				ry,
				0,
				rx,
				ry,
				Math.max(w, h) * 0.52
			);
			redGlow.addColorStop(0, "rgba(220, 38, 38, 0.2)");
			redGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
			ctx.fillStyle = redGlow;
			ctx.fillRect(0, 0, w, h);

			const gx = w * (0.76 + Math.cos(t * 0.65) * 0.11);
			const gy = h * (0.38 + Math.sin(t * 0.55) * 0.08);
			const greenGlow = ctx.createRadialGradient(
				gx,
				gy,
				0,
				gx,
				gy,
				Math.max(w, h) * 0.52
			);
			greenGlow.addColorStop(0, "rgba(22, 163, 74, 0.2)");
			greenGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
			ctx.fillStyle = greenGlow;
			ctx.fillRect(0, 0, w, h);

			for (let i = 0; i < flakes.length; i++) {
				const s = flakes[i];
				s.y += s.speed;
				s.x += Math.sin(t * s.swayFreq + s.twinkle) * s.swayAmp;
				s.twinkle += 0.03;

				if (s.y > h + 16) {
					s.y = -14;
					s.x = Math.random() * w;
					s.dx = 0;
					s.dy = 0;
				}

				if (pointer.active) {
					const dist = Math.hypot(s.x - pointer.x, s.y - pointer.y);
					const radius = 145;
					if (dist < radius && dist > 0.01) {
						const force = (1 - dist / radius) * 14;
						s.dx += (((s.x - pointer.x) / dist) * force - s.dx) * 0.15;
						s.dy += (((s.y - pointer.y) / dist) * force - s.dy) * 0.15;
					} else {
						s.dx *= 0.91;
						s.dy *= 0.91;
					}
				} else {
					s.dx *= 0.91;
					s.dy *= 0.91;
				}

				const fx = s.x + s.dx;
				const fy = s.y + s.dy;
				const a = s.alpha * (0.72 + 0.28 * Math.sin(s.twinkle));
				ctx.fillStyle = `rgba(${s.col.r}, ${s.col.g}, ${s.col.b}, ${a.toFixed(3)})`;
				ctx.beginPath();
				ctx.arc(fx, fy, s.size, 0, Math.PI * 2);
				ctx.fill();
			}
		};

		draw();

		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener("resize", fit);
			window.removeEventListener("pointermove", onPointerMove);
			window.removeEventListener("pointerdown", onPointerMove);
			document.removeEventListener("mouseleave", onPointerLeave);
			window.removeEventListener("blur", onPointerLeave);
		};
	};

	return (
		<div class="theme-bg-root" aria-hidden="true">
			<div class="backdrop" />
			<canvas class="space-canvas" this={use(this.canvasEl)} />
		</div>
	);
};

ThemeBackground.style = css`
	:scope {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		overflow: hidden;
	}
	.backdrop {
		position: absolute;
		inset: 0;
		background-color: #050507;
		background-image:
			radial-gradient(
				circle at 18% 22%,
				rgba(239, 68, 68, 0.42) 0%,
				transparent 46%
			),
			radial-gradient(
				circle at 82% 24%,
				rgba(16, 185, 129, 0.38) 0%,
				transparent 48%
			),
			linear-gradient(145deg, #1b0810 0%, #091d14 52%, #190811 100%);
	}
	.space-canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
`;
