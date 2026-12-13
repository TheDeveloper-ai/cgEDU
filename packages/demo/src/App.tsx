import { css, type Component } from "dreamland/core";
import { ThemeBackground } from "./components/ThemeBackground";
import BrowserView from "./pages/BrowserView";
import { uiState } from "./themeStore";

const App: Component<{}, {}, {}> = function () {
	return (
		<div class="app-shell">
			<ThemeBackground />

			{/* Minimal Top-Center Floating Dynamic Island (Browser only) */}
			<nav id="globalRail" class="lh-rail" aria-label="Browser Navigation">
				<div class="lh-rail-items">
					<button
						type="button"
						title="cgEDU Browser"
						class="lh-nav-item active"
						on:click={() => {
							uiState.hasNavigated = false;
						}}
					>
						<span class="material-symbols-outlined">public</span>
						<span class="nav-label">Browser</span>
					</button>
				</div>
			</nav>

			{/* Browser View */}
			<div class="tab-panel browser-panel active">
				<BrowserView active={true} />
			</div>
		</div>
	);
};

App.style = css`
	:scope {
		width: 100vw;
		height: 100vh;
		display: flex;
		flex-direction: column;
		margin: 0;
		overflow: hidden;
		position: relative;
		padding: 0;
		background: #050507;
		box-sizing: border-box;
	}

	.material-symbols-outlined {
		font-family: "Material Symbols Outlined";
		font-weight: normal;
		font-style: normal;
		font-size: 18px;
		line-height: 1;
		letter-spacing: normal;
		text-transform: none;
		display: inline-block;
		white-space: nowrap;
		word-wrap: normal;
		direction: ltr;
		-webkit-font-smoothing: antialiased;
	}

	/* Floating Top-Center Crystal Dynamic Island */
	.lh-rail {
		position: fixed;
		top: 14px;
		left: 50%;
		transform: translate3d(-50%, 0, 0);
		height: 52px;
		padding: 0 10px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.055);
		backdrop-filter: blur(14px) saturate(155%);
		-webkit-backdrop-filter: blur(14px) saturate(155%);
		border: 1px solid rgba(255, 255, 255, 0.25);
		box-shadow:
			0 14px 34px rgba(0, 0, 0, 0.35),
			inset 0 1px 0 rgba(255, 255, 255, 0.3);
		display: inline-flex;
		align-items: center;
		gap: 6px;
		z-index: 12000;
		animation: islandEnter 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
		transition:
			transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1),
			background 0.25s ease,
			border-color 0.25s ease;
	}

	.lh-rail:hover {
		transform: translate3d(-50%, 1px, 0) scale(1.015);
		background: rgba(255, 255, 255, 0.085);
		border-color: rgba(255, 255, 255, 0.42);
	}

	.lh-rail-items {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		height: 100%;
	}

	.lh-nav-item {
		height: 37px;
		padding: 0 15px;
		border-radius: 999px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		color: #ffffff;
		background: linear-gradient(
			135deg,
			rgba(220, 38, 38, 0.42),
			rgba(22, 163, 74, 0.42)
		);
		border: 1px solid rgba(255, 255, 255, 0.46);
		gap: 6px;
		cursor: pointer;
		font: inherit;
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
		transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	.lh-nav-item:hover {
		transform: translate3d(0, -1px, 0) scale(1.03);
	}

	.nav-label {
		font-size: 0.77rem;
		font-weight: 650;
		color: #ffffff;
		white-space: nowrap;
	}

	.tab-panel {
		position: relative;
		z-index: 5;
		flex: 1;
		width: 100%;
		min-width: 0;
		min-height: 0;
		display: flex;
		flex-direction: column;
	}
`;

export default App;
