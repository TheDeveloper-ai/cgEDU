import { css, type Component, createState } from "dreamland/core";
import {
	CatchEscapedLinksPlugin,
	ManagedPlugin,
	UrlWatcherPlugin,
} from "@mercuryworkshop/scramjet-utils";
import { versionInfo } from "@mercuryworkshop/scramjet";
import { cachePlugin, controller } from "..";
import { demoSettingsStore, normalizeHomeUrl } from "../store";
import { uiState } from "../themeStore";
import homepage from "./homepage.html?raw";
import type { Frame } from "@mercuryworkshop/scramjet-controller";

function escapeHtml(input: string): string {
	return input
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

class RequestErrorPlugin extends ManagedPlugin {
	constructor() {
		super("cgedu-request-error", []);
	}

	install(frame: Frame): void {
		super.install(frame);
		this.tap(frame.hooks.error.request, (context, props) => {
			props.suppressError = true;

			const dest = context.rawrequest.destination;
			const isNavigation = dest === "document" || dest === "iframe";
			if (!isNavigation) {
				props.setResponse = {
					body: "",
					status: 502,
					statusText: "Bad Gateway",
					headers: [],
				};
				return;
			}

			const reason =
				context.error instanceof Error
					? context.error.message
					: String(context.error || "Unable to connect to remote host");
			const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Unable to reach page - cgEDU</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#050507;color:#eef2f7;font-family:Inter,system-ui,-apple-system,sans-serif}
.card{max-width:460px;width:100%;padding:28px;border-radius:18px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);box-shadow:0 20px 50px rgba(0,0,0,.5)}
h1{margin:0 0 8px;font-size:1.2rem;font-weight:700}
p{margin:0 0 14px;font-size:.9rem;line-height:1.5;color:rgba(238,242,247,.72);word-break:break-word}
.reason{padding:10px 12px;border-radius:10px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.1);font-family:monospace;font-size:.78rem;color:rgba(238,242,247,.82)}
button{margin-top:16px;padding:9px 18px;border:none;border-radius:10px;background:#fff;color:#090c10;font:inherit;font-size:.85rem;font-weight:700;cursor:pointer}
</style>
</head>
<body>
<div class="card">
<h1>This page couldn't be loaded</h1>
<p>The remote server could not be reached or failed to complete the secure connection.</p>
<div class="reason">${escapeHtml(reason)}</div>
<button type="button" onclick="location.reload()">Try again</button>
</div>
</body>
</html>`;
			props.setResponse = {
				body: html,
				status: 502,
				statusText: "Bad Gateway",
				headers: [["content-type", "text/html; charset=utf-8"]],
			};
		});
	}
}

export const browserState = createState({
	url: demoSettingsStore.homeUrl,
	frame: null! as Frame,
});

function resolveInputToUrl(raw: string): string {
	const trimmed = raw.trim();
	if (!trimmed) {
		return normalizeHomeUrl(demoSettingsStore.homeUrl);
	}
	if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
		return normalizeHomeUrl(trimmed);
	}
	if (
		!trimmed.includes(" ") &&
		(/^localhost(:\d+)?(\/|$)/i.test(trimmed) ||
			/^[^\s]+\.[^\s]{2,}(\/.*)?$/.test(trimmed))
	) {
		return normalizeHomeUrl(trimmed);
	}
	return `https://duckduckgo.com/?q=${encodeURIComponent(trimmed)}`;
}

export const Omnibox: Component = function () {
	const navigate = () => {
		let url: string;
		try {
			url = resolveInputToUrl(browserState.url);
		} catch (e) {
			console.error("navigate failed:", e);
			return;
		}
		browserState.url = url;
		demoSettingsStore.homeUrl = url;
		uiState.hasNavigated = true;
		uiState.isLoading = true;
		browserState.frame?.go(url);
	};

	return (
		<form
			class="url-form"
			on:submit={(e: SubmitEvent) => {
				e.preventDefault();
				navigate();
			}}
		>
			<div class="browser-omnibox-shell">
				<div class="omnibox-nav" aria-hidden="true">
					<button
						type="button"
						class="nav-btn"
						title="Back"
						on:click={() => browserState.frame?.back()}
					>
						<span class="material-symbols-outlined">arrow_back</span>
					</button>
					<button
						type="button"
						class="nav-btn"
						title="Forward"
						on:click={() => browserState.frame?.forward()}
					>
						<span class="material-symbols-outlined">arrow_forward</span>
					</button>
					<button
						type="button"
						class="nav-btn"
						title="Reload"
						on:click={() => {
							uiState.isLoading = true;
							browserState.frame?.reload();
						}}
					>
						<span class="material-symbols-outlined">refresh</span>
					</button>
				</div>
				<div class="browser-url-wrap">
					<span class="material-symbols-outlined url-lock" aria-hidden="true">
						lock
					</span>
					<input
						id="search"
						class="url-input"
						type="text"
						value={use(browserState.url)}
						spellcheck="false"
						placeholder="Browse books to read"
					/>
				</div>
			</div>
		</form>
	);
};

Omnibox.style = css`
	:scope {
		display: flex;
		align-items: center;
		min-width: 0;
		width: 100%;
	}
	.browser-omnibox-shell {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 8px;
		min-width: 0;
		flex: 1;
	}
	.omnibox-nav {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.nav-btn {
		width: 34px;
		height: 34px;
		border-radius: 10px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(255, 255, 255, 0.05);
		color: #d4d2e3;
		padding: 0;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		transition: all 0.15s ease;
	}
	.nav-btn:hover {
		background: rgba(255, 255, 255, 0.12);
		border-color: rgba(255, 255, 255, 0.28);
		color: #ffffff;
	}
	.nav-btn .material-symbols-outlined {
		font-size: 17px !important;
		line-height: 1 !important;
	}
	.browser-url-wrap {
		flex: 1;
		min-width: 0;
		height: 36px;
		border-radius: 12px;
		background: rgba(14, 16, 24, 0.78);
		border: 1px solid rgba(255, 255, 255, 0.12);
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 0 12px;
	}
	.browser-url-wrap:focus-within {
		border-color: rgba(255, 255, 255, 0.38);
		background: rgba(8, 9, 14, 0.94);
	}
	.url-lock {
		font-size: 15px !important;
		color: rgba(255, 255, 255, 0.52);
		flex-shrink: 0;
	}
	.url-input {
		box-sizing: border-box;
		width: 100%;
		padding: 0;
		font-family: inherit;
		font-size: 0.86rem;
		border: 0;
		background: transparent;
		color: #f5f6fa;
		outline: none;
	}
	.url-input::placeholder {
		color: #666775;
	}
`;

const BrowserView: Component<
	{
		active: boolean;
	},
	{
		heroInput: string;
		reloading: boolean;
		loadDone: boolean;
	},
	{
		frameel: HTMLIFrameElement;
	}
> = function (cx) {
	this.heroInput ??= "";
	this.reloading ??= false;
	this.loadDone ??= false;

	let loadTimer: number | undefined;

	const triggerLoading = () => {
		clearTimeout(loadTimer);
		this.loadDone = false;
		uiState.isLoading = true;
		loadTimer = window.setTimeout(() => {
			uiState.isLoading = false;
			this.loadDone = true;
			window.setTimeout(() => {
				this.loadDone = false;
			}, 450);
		}, 1400);
	};

	const launchUrl = (raw: string) => {
		let url: string;
		try {
			url = resolveInputToUrl(raw);
		} catch (e) {
			console.error("launchUrl failed:", e);
			return;
		}
		browserState.url = url;
		demoSettingsStore.homeUrl = url;
		uiState.hasNavigated = true;
		triggerLoading();
		browserState.frame?.go(url);
	};

	cx.mount = async () => {
		this.frameel?.addEventListener("load", () => {
			if (uiState.isLoading) {
				clearTimeout(loadTimer);
				uiState.isLoading = false;
				this.loadDone = true;
				window.setTimeout(() => {
					this.loadDone = false;
				}, 450);
			}
		});

		await controller.wait();

		const urlWatcher = new UrlWatcherPlugin((url) => {
			browserState.url = url;
		});
		const catchEscapedLinks = new CatchEscapedLinksPlugin(
			(url) =>
				new URL(`/?goto=${encodeURIComponent(url.href)}`, location.origin)
		);
		const requestErrorPlugin = new RequestErrorPlugin();
		browserState.frame = controller.createFrame(this.frameel, {
			plugins: [
				cachePlugin,
				urlWatcher,
				catchEscapedLinks,
				requestErrorPlugin,
			],
		});

		let realHomepage = homepage;
		realHomepage = realHomepage.replaceAll(
			"{{SCRAMJET_VERSION}}",
			String(versionInfo.version)
		);
		realHomepage = realHomepage.replaceAll(
			"{{SCRAMJET_BUILD}}",
			String(versionInfo.build)
		);
		realHomepage = realHomepage.replaceAll(
			"{{SCRAMJET_DATE_PRETTY}}",
			new Date(versionInfo.date).toLocaleString(undefined, {
				dateStyle: "short",
				timeStyle: "short",
			})
		);
		this.frameel.src = `data:text/html;base64,${btoa(realHomepage)}`;

		const goto = new URL(location.href).searchParams.get("goto");
		if (goto) {
			uiState.hasNavigated = true;
			triggerLoading();
			browserState.frame?.go(goto);
			history.replaceState(null, "", location.href.split("?")[0]);
		}
	};

	return (
		<div
			class={use(this.active).map(
				(active) => `tab-panel browser-view ${active ? "active" : ""}`
			)}
		>
			{/* Hero Home Screen (shown before first navigation or when returning Home) */}
			<div
				class={use(uiState.hasNavigated).map(
					(hasNavigated) => `hero-stage ${hasNavigated ? "hidden" : ""}`
				)}
			>
				<div class="lh-center">
					<div class="lh-logo-wrap">
						<h1 class="lh-logo festive">cgEDU</h1>
						<div class="lh-logo-bar festive" />
						<div class="lh-online-pill">cgEDU &bull; Ready</div>
					</div>

					<form
						class="lh-search"
						on:submit={(e: SubmitEvent) => {
							e.preventDefault();
							launchUrl(this.heroInput || demoSettingsStore.homeUrl);
						}}
					>
						<span
							class="material-symbols-outlined lh-search-ic"
							aria-hidden="true"
						>
							search
						</span>
						<input
							class="search-input"
							type="text"
							spellcheck={false}
							value={use(this.heroInput)}
							placeholder="Browse books to read"
							on:input={(e: InputEvent) => {
								this.heroInput = (e.target as HTMLInputElement).value;
							}}
						/>
						<button type="submit" class="lh-search-go">
							Launch
						</button>
					</form>
				</div>
			</div>

			{/* Active Browser Viewport + Chrome Toolbar */}
			<div
				class={use(uiState.hasNavigated).map(
					(hasNavigated) => `browser-chrome-shell ${hasNavigated ? "open" : ""}`
				)}
			>
				<form
					class="browser-bar"
					on:submit={(e: SubmitEvent) => {
						e.preventDefault();
						launchUrl(browserState.url);
					}}
				>
					<button
						type="button"
						class="nav-btn"
						title="Home"
						on:click={() => {
							uiState.hasNavigated = false;
						}}
					>
						<span class="material-symbols-outlined">home</span>
					</button>
					<button
						type="button"
						class="nav-btn"
						title="Back"
						on:click={() => browserState.frame?.back()}
					>
						<span class="material-symbols-outlined">arrow_back</span>
					</button>
					<button
						type="button"
						class="nav-btn"
						title="Forward"
						on:click={() => browserState.frame?.forward()}
					>
						<span class="material-symbols-outlined">arrow_forward</span>
					</button>
					<button
						type="button"
						class={use(this.reloading).map(
							(r) => `nav-btn ${r ? "spinning" : ""}`
						)}
						title="Reload"
						on:click={() => {
							this.reloading = true;
							triggerLoading();
							browserState.frame?.reload();
							window.setTimeout(() => {
								this.reloading = false;
							}, 550);
						}}
					>
						<span class="material-symbols-outlined">refresh</span>
					</button>

					<div class="browser-url-wrap">
						<span class="material-symbols-outlined url-lock" aria-hidden="true">
							lock
						</span>
						<input
							class="browser-url"
							type="text"
							value={use(browserState.url)}
							spellcheck={false}
							placeholder="Browse books to read"
							on:input={(e: InputEvent) => {
								browserState.url = (e.target as HTMLInputElement).value;
							}}
						/>
					</div>

					<button type="submit" class="bar-go-btn">
						Go
					</button>

					<div
						class={use(uiState.isLoading, this.loadDone).map(
							([loading, done]) =>
								`browser-progress ${loading ? "loading" : done ? "done" : ""}`
						)}
					/>
				</form>

				<div class="browser-views">
					<iframe this={use(this.frameel)} />
				</div>
			</div>
		</div>
	);
};

BrowserView.style = css`
	:scope {
		flex: 1;
		width: 100%;
		min-width: 0;
		min-height: 0;
		display: none;
		flex-direction: column;
		position: relative;
	}
	:scope.active {
		display: flex;
	}

	/* Hero Stage */
	.hero-stage {
		flex: 1;
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 84px 20px 44px;
		box-sizing: border-box;
	}
	.hero-stage.hidden {
		display: none;
	}

	.lh-center {
		position: relative;
		z-index: 5;
		width: min(670px, 92vw);
		text-align: center;
		animation: floatIn 0.7s cubic-bezier(0.2, 0, 0, 1) both;
	}

	.lh-logo-wrap {
		position: relative;
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		margin-bottom: 28px;
	}

	.lh-logo {
		margin: 0;
		font-size: clamp(3.3rem, 7vw, 4.6rem);
		font-weight: 700;
		letter-spacing: -0.045em;
		line-height: 1.04;
		color: #ffffff;
		text-shadow: 0 8px 34px rgba(0, 0, 0, 0.45);
	}

	.lh-logo.festive {
		background: linear-gradient(
			135deg,
			#ffffff 25%,
			#fecaca 55%,
			#bbf7d0 85%,
			#ffffff 100%
		);
		-webkit-background-clip: text;
		-webkit-text-fill-color: transparent;
		text-shadow: none;
		filter: drop-shadow(0 8px 24px rgba(0, 0, 0, 0.45));
	}

	.lh-logo-bar {
		width: 96px;
		height: 3px;
		margin-top: 10px;
		border-radius: 999px;
		background: linear-gradient(
			90deg,
			rgba(255, 255, 255, 0.2),
			#ffffff,
			rgba(255, 255, 255, 0.2)
		);
		box-shadow: 0 0 14px rgba(255, 255, 255, 0.35);
	}

	.lh-logo-bar.festive {
		background: linear-gradient(
			90deg,
			transparent,
			#ef4444,
			#ffffff,
			#22c55e,
			transparent
		);
		box-shadow: 0 0 18px rgba(239, 68, 68, 0.45);
	}

	.lh-online-pill {
		margin-top: 15px;
		padding: 5px 14px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.055);
		backdrop-filter: blur(8px) saturate(140%);
		-webkit-backdrop-filter: blur(8px) saturate(140%);
		border: 1px solid rgba(255, 255, 255, 0.24);
		font-size: 0.78rem;
		font-weight: 550;
		letter-spacing: 0.01em;
		color: rgba(255, 255, 255, 0.88);
		font-variant-numeric: tabular-nums;
	}

	.lh-search {
		display: flex;
		align-items: center;
		gap: 10px;
		height: 56px;
		padding: 6px 7px 6px 18px;
		border-radius: 18px;
		background: rgba(255, 255, 255, 0.055);
		backdrop-filter: blur(12px) saturate(150%);
		-webkit-backdrop-filter: blur(12px) saturate(150%);
		border: 1px solid rgba(255, 255, 255, 0.26);
		box-shadow:
			0 14px 36px rgba(0, 0, 0, 0.3),
			inset 0 1px 0 rgba(255, 255, 255, 0.28);
		transition:
			transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1),
			border-color 0.2s ease,
			background 0.2s ease;
	}

	.lh-search:focus-within {
		transform: translate3d(0, -2px, 0) scale(1.01);
		background: rgba(255, 255, 255, 0.1);
		border-color: rgba(255, 255, 255, 0.52);
		box-shadow:
			0 18px 44px rgba(0, 0, 0, 0.4),
			0 0 0 4px rgba(255, 255, 255, 0.08);
	}

	.lh-search-ic {
		font-size: 20px !important;
		color: rgba(255, 255, 255, 0.65);
		flex-shrink: 0;
	}

	.lh-search .search-input {
		flex: 1;
		min-width: 0;
		height: 100%;
		border: none;
		background: transparent;
		color: #ffffff;
		font: inherit;
		font-size: 0.96rem;
		outline: none;
	}

	.lh-search .search-input::placeholder {
		color: rgba(255, 255, 255, 0.45);
	}

	.lh-search-go {
		height: 42px;
		padding: 0 22px;
		border: none;
		border-radius: 12px;
		background: #ffffff;
		color: #090c10;
		font: inherit;
		font-size: 0.86rem;
		font-weight: 700;
		cursor: pointer;
		box-shadow: 0 4px 16px rgba(255, 255, 255, 0.2);
		transition:
			transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1),
			box-shadow 0.2s ease;
	}

	.lh-search-go:hover {
		transform: scale(1.04);
		box-shadow: 0 6px 22px rgba(255, 255, 255, 0.34);
	}

	.lh-search-go:active {
		transform: scale(0.96);
	}

	.home-sub-actions {
		margin-top: 16px;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 10px;
	}

	.lh-blank-link {
		border: 1px solid rgba(255, 255, 255, 0.24);
		background: rgba(255, 255, 255, 0.055);
		color: #ffffff;
		font: inherit;
		font-size: 0.78rem;
		font-weight: 550;
		padding: 7px 14px;
		border-radius: 999px;
		cursor: pointer;
		backdrop-filter: blur(8px) saturate(140%);
		-webkit-backdrop-filter: blur(8px) saturate(140%);
		transition:
			transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1),
			background 0.2s ease,
			border-color 0.2s ease;
	}

	.lh-blank-link:hover {
		background: rgba(255, 255, 255, 0.14);
		border-color: rgba(255, 255, 255, 0.48);
		transform: translate3d(0, -2px, 0) scale(1.03);
	}

	/* Active Browser Chrome Shell */
	.browser-chrome-shell {
		flex: 1;
		width: 100%;
		min-width: 0;
		min-height: 0;
		display: flex;
		flex-direction: column;
		padding: 76px 14px 14px;
		box-sizing: border-box;
		gap: 10px;
	}

	/* Keep iframe mounted when hero is active without showing it */
	.browser-chrome-shell:not(.open) {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		opacity: 0;
		pointer-events: none;
		padding: 0;
	}

	.browser-bar {
		position: relative;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 12px;
		border-radius: 16px;
		background: rgba(15, 17, 23, 0.82);
		backdrop-filter: blur(18px) saturate(150%);
		-webkit-backdrop-filter: blur(18px) saturate(150%);
		border: 1px solid rgba(255, 255, 255, 0.14);
		box-shadow:
			0 10px 30px rgba(0, 0, 0, 0.35),
			inset 0 1px 0 rgba(255, 255, 255, 0.14);
		overflow: hidden;
	}

	.browser-progress {
		position: absolute;
		left: 0;
		bottom: 0;
		height: 2px;
		width: 0%;
		background: linear-gradient(
			90deg,
			rgba(255, 255, 255, 0.25),
			#ffffff,
			rgba(255, 255, 255, 0.45)
		);
		box-shadow: 0 0 10px rgba(255, 255, 255, 0.75);
		opacity: 0;
		transition:
			width 0.35s cubic-bezier(0.2, 0, 0, 1),
			opacity 0.25s ease;
		pointer-events: none;
	}

	.browser-progress.loading {
		opacity: 1;
		width: 78%;
		transition: width 2.2s cubic-bezier(0.1, 0.7, 0.3, 1);
	}

	.browser-progress.done {
		opacity: 1;
		width: 100%;
		transition:
			width 0.2s ease,
			opacity 0.35s ease 0.2s;
	}

	.browser-bar .nav-btn {
		width: 34px;
		height: 34px;
		border-radius: 10px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(255, 255, 255, 0.05);
		color: #d4d2e3;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		flex-shrink: 0;
		transition: all 0.12s ease-out;
	}

	.browser-bar .nav-btn:hover {
		background: rgba(255, 255, 255, 0.13);
		border-color: rgba(255, 255, 255, 0.28);
		color: #ffffff;
		transform: translateY(-1px);
	}

	.browser-bar .nav-btn:active {
		transform: scale(0.92);
	}

	.browser-bar .nav-btn .material-symbols-outlined {
		font-size: 17px !important;
		line-height: 1 !important;
	}

	.browser-bar .nav-btn.spinning .material-symbols-outlined {
		animation: spinOnce 0.55s cubic-bezier(0.2, 0, 0, 1);
	}

	@keyframes spinOnce {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	.browser-url-wrap {
		flex: 1;
		min-width: 0;
		height: 36px;
		border-radius: 11px;
		background: rgba(10, 11, 16, 0.76);
		border: 1px solid rgba(255, 255, 255, 0.11);
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 0 12px;
		transition:
			border-color 0.2s ease,
			box-shadow 0.2s ease,
			background 0.2s ease;
	}

	.browser-url-wrap:focus-within {
		border-color: rgba(255, 255, 255, 0.36);
		background: rgba(5, 6, 9, 0.94);
		box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.08);
	}

	.url-lock {
		font-size: 15px !important;
		color: #9a9aa6;
		flex-shrink: 0;
	}

	.browser-url {
		width: 100%;
		border: none;
		background: transparent;
		color: #f5f6fa;
		font: inherit;
		font-size: 0.86rem;
		outline: none;
	}

	.browser-url::placeholder {
		color: #666775;
	}

	.bar-go-btn {
		height: 34px;
		padding: 0 16px;
		border-radius: 10px;
		border: none;
		background: #ffffff;
		color: #090c10;
		font: inherit;
		font-size: 0.8rem;
		font-weight: 700;
		cursor: pointer;
		flex-shrink: 0;
		transition: transform 0.15s ease;
	}

	.bar-go-btn:hover {
		transform: scale(1.04);
	}

	.browser-views {
		flex: 1;
		min-width: 0;
		min-height: 0;
		display: flex;
		border-radius: 16px;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: #0a0b10;
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
	}

	iframe {
		background: white;
		flex: 1;
		width: 100%;
		height: 100%;
		border: none;
	}

	@media (max-width: 640px) {
		.browser-chrome-shell {
			padding: 72px 8px 8px;
			gap: 8px;
		}
		.browser-bar {
			padding: 6px 8px;
			gap: 5px;
		}
		.bar-go-btn {
			display: none;
		}
	}
`;

export default BrowserView;
