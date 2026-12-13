import { css, type Component } from "dreamland/core";

const LoadInterstitial: Component<{
	status: string;
}> = function () {
	return (
		<dialog class="signin">
			<div class="lsi-orb" aria-hidden="true">
				<span class="lsi-spinner" />
			</div>
			<h1>cgEDU</h1>
			<div class="lsi-bar" aria-hidden="true" />
			<p>{use(this.status)}</p>
		</dialog>
	);
};

LoadInterstitial.style = css`
	:scope {
		width: min(410px, 92vw);
		padding: 32px 28px 28px;
		border: 1px solid rgba(255, 255, 255, 0.22);
		border-radius: 26px;
		text-align: center;
		background: linear-gradient(
			155deg,
			rgba(20, 25, 34, 0.86) 0%,
			rgba(10, 12, 18, 0.94) 100%
		);
		backdrop-filter: blur(24px) saturate(175%);
		-webkit-backdrop-filter: blur(24px) saturate(175%);
		box-shadow:
			0 28px 70px rgba(0, 0, 0, 0.65),
			0 0 36px rgba(220, 38, 38, 0.14),
			0 0 36px rgba(22, 163, 74, 0.14),
			inset 0 1px 0 rgba(255, 255, 255, 0.24);
		color: #f5f6fa;
		font-family: "Inter", system-ui, sans-serif;
		overflow: visible;
	}
	.lsi-orb {
		width: 52px;
		height: 52px;
		margin: 0 auto 14px;
		border-radius: 18px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: linear-gradient(
			135deg,
			rgba(220, 38, 38, 0.34),
			rgba(22, 163, 74, 0.34)
		);
		border: 1px solid rgba(255, 255, 255, 0.25);
		box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
	}
	.lsi-spinner {
		width: 22px;
		height: 22px;
		border-radius: 50%;
		border: 2.5px solid rgba(255, 255, 255, 0.22);
		border-top-color: #ffffff;
		animation: lsiSpin 0.8s linear infinite;
	}
	@keyframes lsiSpin {
		to {
			transform: rotate(360deg);
		}
	}
	h1 {
		margin: 0;
		font-size: 1.75rem;
		font-weight: 700;
		letter-spacing: -0.04em;
		background: linear-gradient(
			135deg,
			#ffffff 25%,
			#fecaca 60%,
			#bbf7d0 95%
		);
		-webkit-background-clip: text;
		-webkit-text-fill-color: transparent;
	}
	.lsi-bar {
		width: 68px;
		height: 3px;
		margin: 10px auto 16px;
		border-radius: 999px;
		background: linear-gradient(
			90deg,
			transparent,
			#ef4444,
			#ffffff,
			#22c55e,
			transparent
		);
	}
	p {
		margin: 0;
		font-size: 0.88rem;
		color: rgba(255, 255, 255, 0.72);
		line-height: 1.45;
	}
	:modal[open] {
		animation: sheetPop 0.32s cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	:modal::backdrop {
		background: rgba(4, 5, 10, 0.72);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}
`;

export default LoadInterstitial;
