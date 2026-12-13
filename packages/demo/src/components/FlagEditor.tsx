import { createStore, css, type Component } from "dreamland/core";
import type { IncumbencyMode, ScramjetFlags } from "@mercuryworkshop/scramjet";
import { defaultConfigDev } from "@mercuryworkshop/scramjet";
import { cachePlugin, controller } from "..";

const flagStore = createStore<ScramjetFlags>(
	{
		...defaultConfigDev.flags,
	},
	{
		ident: "scramjet-flags",
		backing: "localstorage",
		autosave: "auto",
	}
);

const incumbencyModes: Record<IncumbencyMode, string> = {
	pst: "pst (V8 stack traces)",
	stamp: "stamp (every call)",
	lazystamp: "lazystamp (calls that look like they need it)",
	none: "none (no attribution)",
};

if (!Object.hasOwn(incumbencyModes, flagStore.incumbency as string)) {
	flagStore.incumbency = defaultConfigDev.flags.incumbency;
}

const flagDescriptions: Record<keyof ScramjetFlags, string> = {
	syncxhr: "Enable synchronous XMLHttpRequest support",
	disableComputedWrap: "Skip deep js interception for better runtime speed",
	cleanErrors: "prevent sites from noticing scramjet stack frames",
	sourcemaps:
		"prevent sites from noticing javascript transformations (at a performance cost)",
	destructureRewrites:
		"enable support for rewriting es6 destructure syntax (currently experimental)",
	allowInvalidJs:
		"if invalid javascript is evaluated, pass through unsafely instead of throwing",
	encapsulateWorkers:
		"wrap web worker scripts in data urls to prevent scope issues (potentially buggy)",
	rewriterLogs: "Enable rewriter logging (debug feature)",
	captureErrors: "Capture and handle JavaScript errors (debug feature)",
	debugTrampolines: "Show proxied api in stack traces (debug feature)",
	debugSourceURL:
		"Make debugger recognize javascript source urls consistently (debug feature)",
	incumbency:
		"how a stack frame is traced back to the script that owns it, for identifying the incumbent settings object",
};

const FlagEditor: Component<
	{
		inline?: boolean;
	},
	{},
	{
		isOpen: boolean;
		cacheBustStatus: string;
	}
> = function (cx) {
	this.isOpen = false;
	this.cacheBustStatus = "";

	const setFlag = <K extends keyof ScramjetFlags>(
		flag: K,
		value: ScramjetFlags[K]
	) => {
		(flagStore as ScramjetFlags)[flag] = value;
		Object.assign(controller.scramjetConfig.flags, flagStore);
	};

	const resetToDefaults = () => {
		Object.assign(flagStore, {
			...defaultConfigDev.flags,
		});
		Object.assign(controller.scramjetConfig.flags, flagStore);
	};

	const bustCache = async () => {
		this.cacheBustStatus = "Busting…";
		try {
			const ok = await cachePlugin.bust();
			this.cacheBustStatus = ok ? "Cache cleared" : "Nothing to clear";
		} catch (err) {
			console.error("[FlagEditor] cache bust failed:", err);
			this.cacheBustStatus = "Bust failed (see console)";
		}
		setTimeout(() => {
			this.cacheBustStatus = "";
		}, 2000);
	};

	cx.mount = async () => {
		await controller.wait();
		Object.assign(controller.scramjetConfig.flags, flagStore);
	};

	return (
		<div
			class={use(this.inline).map(
				(inline) => `flag-editor ${inline ? "inline" : ""}`
			)}
		>
			<button
				type="button"
				title="Scramjet Feature Flags"
				class={use(this.isOpen).map(
					(open) => `toggle-button ${open ? "open" : ""}`
				)}
				on:click={() => {
					this.isOpen = !this.isOpen;
				}}
			>
				<span class="material-symbols-outlined flag-icon">flag</span>
				<span class="flag-label">Flags</span>
			</button>
			{use(this.isOpen).andThen(
				<div class="editor-panel">
					<div class="header">
						<h3>Scramjet Flags</h3>
						<div class="header-actions">
							<button
								type="button"
								class="cache-bust-button"
								on:click={bustCache}
							>
								Bust Cache
							</button>
							<button
								type="button"
								class="reset-button"
								on:click={resetToDefaults}
							>
								Reset
							</button>
						</div>
					</div>
					{use(this.cacheBustStatus).andThen(
						<div class="cache-bust-status">{use(this.cacheBustStatus)}</div>
					)}
					<div class="flags-list">
						{(Object.keys(flagStore) as Array<keyof ScramjetFlags>).map(
							(flag) =>
								flag === "incumbency" ? (
									<label class="flag-item">
										<div class="flag-info">
											<span class="flag-name">{flag}</span>
											<span class="flag-desc">{flagDescriptions[flag]}</span>
											<select
												value={use(flagStore.incumbency)}
												on:change={(e: Event) =>
													setFlag(
														"incumbency",
														(e.target as HTMLSelectElement)
															.value as IncumbencyMode
													)
												}
											>
												{(Object.keys(incumbencyModes) as IncumbencyMode[]).map(
													(mode) => (
														<option
															value={mode}
															selected={use(flagStore.incumbency).map(
																(m) => m === mode
															)}
														>
															{incumbencyModes[mode]}
														</option>
													)
												)}
											</select>
										</div>
									</label>
								) : (
									<label class="flag-item">
										<input
											type="checkbox"
											checked={use(flagStore[flag])}
											on:change={(e: Event) =>
												setFlag(flag, (e.target as HTMLInputElement).checked)
											}
										/>
										<div class="flag-info">
											<span class="flag-name">{flag}</span>
											<span class="flag-desc">{flagDescriptions[flag]}</span>
										</div>
									</label>
								)
						)}
					</div>
				</div>
			)}
		</div>
	);
};

FlagEditor.style = css`
	:scope {
		position: fixed;
		top: 1em;
		right: 1em;
		z-index: 12000;
		color: #f5f6fa;
		font-family: "Inter", system-ui, -apple-system, sans-serif;
		font-size: 14px;
		max-width: 400px;
	}

	:scope.inline {
		position: relative;
		top: auto;
		right: auto;
		display: inline-flex;
		align-items: center;
		max-width: none;
	}

	.toggle-button {
		height: 37px;
		padding: 0 12px;
		border-radius: 999px;
		border: 1px solid transparent;
		background: rgba(255, 255, 255, 0.04);
		color: rgba(255, 255, 255, 0.9);
		cursor: pointer;
		font: inherit;
		font-size: 0.77rem;
		font-weight: 600;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		white-space: nowrap;
		transition:
			transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1),
			background 0.2s ease,
			border-color 0.2s ease,
			color 0.2s ease;
	}

	.toggle-button:hover {
		color: #ffffff;
		background: rgba(255, 255, 255, 0.16);
		transform: translate3d(0, -1px, 0) scale(1.04);
	}

	.toggle-button.open {
		background: rgba(255, 255, 255, 0.18);
		border-color: rgba(255, 255, 255, 0.42);
		color: #ffffff;
	}

	.flag-icon {
		font-size: 16px !important;
		line-height: 1;
	}

	.editor-panel {
		position: absolute;
		top: calc(100% + 12px);
		right: 0;
		width: min(370px, 88vw);
		padding: 16px;
		max-height: 66vh;
		overflow-y: auto;
		background: linear-gradient(
			155deg,
			rgba(18, 22, 28, 0.92) 0%,
			rgba(10, 12, 16, 0.96) 100%
		);
		backdrop-filter: blur(22px) saturate(165%);
		-webkit-backdrop-filter: blur(22px) saturate(165%);
		border: 1px solid rgba(255, 255, 255, 0.22);
		border-radius: 20px;
		box-shadow:
			0 22px 54px rgba(0, 0, 0, 0.62),
			inset 0 1px 0 rgba(255, 255, 255, 0.22);
		z-index: 13000;
		animation: sheetPop 0.24s cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}

	.header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		margin-bottom: 12px;
		padding-bottom: 10px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.1);
	}

	.header h3 {
		margin: 0;
		font-size: 0.96rem;
		font-weight: 700;
		color: #ffffff;
	}

	.header-actions {
		display: flex;
		gap: 6px;
	}

	.reset-button,
	.cache-bust-button {
		height: 28px;
		padding: 0 10px;
		border-radius: 999px;
		font: inherit;
		font-size: 0.74rem;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s ease;
	}

	.reset-button {
		background: rgba(255, 255, 255, 0.08);
		border: 1px solid rgba(255, 255, 255, 0.18);
		color: #f5f6fa;
	}

	.reset-button:hover {
		background: rgba(255, 255, 255, 0.16);
		border-color: rgba(255, 255, 255, 0.36);
	}

	.cache-bust-button {
		background: rgba(239, 68, 68, 0.2);
		border: 1px solid rgba(248, 113, 113, 0.36);
		color: #fecaca;
	}

	.cache-bust-button:hover {
		background: rgba(239, 68, 68, 0.34);
		border-color: rgba(248, 113, 113, 0.6);
	}

	.cache-bust-status {
		font-size: 0.76rem;
		color: #86efac;
		text-align: right;
		margin-bottom: 8px;
		font-family: "JetBrains Mono", monospace;
	}

	.flags-list {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.flag-item {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		cursor: pointer;
		padding: 9px 10px;
		border-radius: 12px;
		border: 1px solid transparent;
		transition: background 0.18s ease, border-color 0.18s ease;
	}

	.flag-item:hover {
		background: rgba(255, 255, 255, 0.06);
		border-color: rgba(255, 255, 255, 0.1);
	}

	.flag-item input[type="checkbox"] {
		margin-top: 2px;
		width: 15px;
		height: 15px;
		accent-color: #ffffff;
		cursor: pointer;
		flex-shrink: 0;
	}

	.flag-item select {
		margin-top: 6px;
		padding: 6px 10px;
		background: rgba(255, 255, 255, 0.07);
		border: 1px solid rgba(255, 255, 255, 0.18);
		border-radius: 10px;
		color: #ffffff;
		font-family: "JetBrains Mono", monospace;
		font-size: 0.75rem;
		cursor: pointer;
		outline: none;
	}

	.flag-info {
		display: flex;
		flex-direction: column;
		gap: 2px;
		flex: 1;
	}

	.flag-name {
		font-weight: 600;
		color: #ffffff;
		font-family: "JetBrains Mono", monospace;
		font-size: 0.8rem;
	}

	.flag-desc {
		font-size: 0.74rem;
		color: rgba(255, 255, 255, 0.62);
		line-height: 1.4;
	}
`;

export default FlagEditor;
