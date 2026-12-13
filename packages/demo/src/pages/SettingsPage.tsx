import { css, type Component } from "dreamland/core";
import { controller, getTransport } from "..";
import {
	AVAILABLE_TRANSPORTS,
	type AvailableTransports,
	demoSettingsDefaults,
	demoSettingsStore,
	normalizeHomeUrl,
	normalizeMaxRequests,
	normalizeTransport,
	normalizeWispUrl,
} from "../store";
import { themeStore, uiState } from "../themeStore";

const SettingsView: Component<
	{},
	{
		wispUrlInput: string;
		transportInput: AvailableTransports;
		homeUrlInput: string;
		maxRequestsInput: string;
		status: string;
		error: string;
	},
	{}
> = function () {
	this.wispUrlInput ??= demoSettingsStore.wispUrl;
	this.transportInput ??= demoSettingsStore.transport;
	this.homeUrlInput ??= demoSettingsStore.homeUrl;
	this.maxRequestsInput ??= String(demoSettingsStore.maxRequests);
	this.status ??= "";
	this.error ??= "";

	const syncInputsFromStore = () => {
		this.wispUrlInput = demoSettingsStore.wispUrl;
		this.transportInput = demoSettingsStore.transport;
		this.homeUrlInput = demoSettingsStore.homeUrl;
		this.maxRequestsInput = String(demoSettingsStore.maxRequests);
	};

	const applySettings = async () => {
		this.error = "";
		this.status = "Applying settings...";

		try {
			const nextWispUrl = normalizeWispUrl(this.wispUrlInput);
			const nextTransport = normalizeTransport(this.transportInput);
			const nextHomeUrl = normalizeHomeUrl(this.homeUrlInput);
			const nextMaxRequests = normalizeMaxRequests(this.maxRequestsInput);
			const wispChanged = nextWispUrl !== demoSettingsStore.wispUrl;
			const transportChanged = nextTransport !== demoSettingsStore.transport;

			demoSettingsStore.wispUrl = nextWispUrl;
			demoSettingsStore.transport = nextTransport;
			demoSettingsStore.homeUrl = nextHomeUrl;
			demoSettingsStore.maxRequests = nextMaxRequests;

			this.wispUrlInput = nextWispUrl;
			this.transportInput = nextTransport;
			this.homeUrlInput = nextHomeUrl;
			this.maxRequestsInput = String(nextMaxRequests);

			if (wispChanged || transportChanged) {
				controller.setTransport(getTransport());
			}
			this.status =
				wispChanged || transportChanged
					? "Settings saved. Transport updated for new requests."
					: "Settings saved.";
		} catch (error) {
			this.status = "";
			this.error =
				error instanceof Error ? error.message : "Failed to apply settings.";
		}
	};

	const resetDefaults = async () => {
		this.error = "";
		this.status = "Resetting settings...";
		this.wispUrlInput = demoSettingsDefaults.wispUrl;
		this.transportInput = demoSettingsDefaults.transport;
		this.homeUrlInput = demoSettingsDefaults.homeUrl;
		this.maxRequestsInput = String(demoSettingsDefaults.maxRequests);
		await applySettings();
	};

	return (
		<div class="settings-panel">
			<div class="settings-card">
				<div class="settings-header">
					<div>
						<h2>Proxy &amp; Runtime Settings</h2>
						<p>
							Update runtime settings without rebuilding. Wisp changes apply to
							future requests only.
						</p>
					</div>
					<div class="appearance-actions">
						<button
							type="button"
							class="pill-btn"
							on:click={() => {
								uiState.wallpaperModalOpen = true;
							}}
						>
							Wallpapers &amp; Theme
						</button>
						<button
							type="button"
							class={use(themeStore.lowDetail).map(
								(low) => `pill-btn ${low ? "active" : ""}`
							)}
							on:click={() => {
								themeStore.lowDetail = !themeStore.lowDetail;
							}}
						>
							{use(themeStore.lowDetail).map((low) =>
								low ? "Low Detail: On" : "Low Detail: Off"
							)}
						</button>
					</div>
				</div>

				<div class="fields-grid">
					<label class="field">
						<span class="label">Wisp server</span>
						<input
							type="text"
							value={use(this.wispUrlInput)}
							spellcheck={false}
							on:input={(e: InputEvent) => {
								this.wispUrlInput = (e.target as HTMLInputElement).value;
							}}
						/>
						<span class="hint">Example: wss://example.com/wisp/</span>
					</label>

					<label class="field">
						<span class="label">Transport</span>
						<select
							value={use(this.transportInput)}
							on:change={(e: Event) => {
								this.transportInput = (e.target as HTMLSelectElement)
									.value as AvailableTransports;
							}}
						>
							{AVAILABLE_TRANSPORTS.map((option) => (
								<option value={option.value}>{option.label}</option>
							))}
						</select>
						<span class="hint">
							Transport client used to dispatch outbound requests over Wisp.
						</span>
					</label>

					<label class="field">
						<span class="label">Home page URL</span>
						<input
							type="text"
							value={use(this.homeUrlInput)}
							spellcheck={false}
							on:input={(e: InputEvent) => {
								this.homeUrlInput = (e.target as HTMLInputElement).value;
							}}
						/>
						<span class="hint">
							Default fallback destination when launching from the home bar.
						</span>
					</label>

					<label class="field">
						<span class="label">Request log limit</span>
						<input
							type="number"
							min="10"
							max="5000"
							step="10"
							value={use(this.maxRequestsInput)}
							on:input={(e: InputEvent) => {
								this.maxRequestsInput = (e.target as HTMLInputElement).value;
							}}
						/>
						<span class="hint">
							Maximum number of captured requests kept in memory.
						</span>
					</label>
				</div>

				<div class="actions">
					<button type="button" class="primary" on:click={applySettings}>
						Apply Settings
					</button>
					<button type="button" on:click={resetDefaults}>
						Reset Defaults
					</button>
					<button
						type="button"
						on:click={() => {
							syncInputsFromStore();
							this.error = "";
							this.status = "Inputs reverted to saved settings.";
						}}
					>
						Revert Inputs
					</button>
				</div>

				{use(this.error).map((error) =>
					error ? <div class="message error">{error}</div> : null
				)}
				{use(this.status).map((status) =>
					status ? <div class="message status">{status}</div> : null
				)}
			</div>
		</div>
	);
};

SettingsView.style = css`
	:scope {
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		overflow: auto;
		color: #f5f6fa;
		font-family: "Inter", system-ui, -apple-system, sans-serif;
		box-sizing: border-box;
	}

	.settings-panel {
		width: 100%;
		display: flex;
		justify-content: center;
		align-items: flex-start;
		padding-bottom: 24px;
	}

	.settings-card {
		width: min(820px, 100%);
		padding: 26px 28px;
		border-radius: 22px;
		background: rgba(14, 16, 22, 0.78);
		backdrop-filter: blur(20px) saturate(150%);
		-webkit-backdrop-filter: blur(20px) saturate(150%);
		border: 1px solid rgba(255, 255, 255, 0.14);
		box-shadow:
			0 20px 54px rgba(0, 0, 0, 0.48),
			inset 0 1px 0 rgba(255, 255, 255, 0.14);
	}

	.settings-header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 14px;
		margin-bottom: 22px;
		padding-bottom: 16px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.1);
	}

	.settings-header h2 {
		margin: 0 0 6px;
		font-size: 1.25rem;
		font-weight: 700;
		letter-spacing: -0.02em;
		color: #ffffff;
	}

	.settings-header p {
		margin: 0;
		color: rgba(255, 255, 255, 0.64);
		line-height: 1.45;
		font-size: 0.84rem;
		max-width: 48ch;
	}

	.appearance-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.pill-btn {
		height: 34px;
		padding: 0 14px;
		border-radius: 999px;
		border: 1px solid rgba(255, 255, 255, 0.2);
		background: rgba(255, 255, 255, 0.06);
		color: #f5f6fa;
		font: inherit;
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s ease;
	}

	.pill-btn:hover {
		background: rgba(255, 255, 255, 0.14);
		border-color: rgba(255, 255, 255, 0.38);
	}

	.pill-btn.active {
		background: #ffffff;
		color: #090c10;
		border-color: #ffffff;
	}

	.fields-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px 20px;
	}

	@media (max-width: 700px) {
		.fields-grid {
			grid-template-columns: 1fr;
		}
		.settings-card {
			padding: 20px 18px;
		}
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.label {
		font-size: 0.82rem;
		font-weight: 600;
		color: rgba(255, 255, 255, 0.9);
	}

	input,
	select {
		width: 100%;
		height: 44px;
		padding: 0 14px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.05);
		color: #ffffff;
		font: inherit;
		font-size: 0.86rem;
		outline: none;
		box-sizing: border-box;
		transition:
			border-color 0.2s ease,
			background 0.2s ease,
			box-shadow 0.2s ease;
	}

	input:focus,
	select:focus {
		border-color: rgba(255, 255, 255, 0.45);
		background: rgba(255, 255, 255, 0.09);
		box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.08);
	}

	select {
		appearance: none;
		-webkit-appearance: none;
		-moz-appearance: none;
		background-image:
			linear-gradient(45deg, transparent 50%, #9a9aa6 50%),
			linear-gradient(135deg, #9a9aa6 50%, transparent 50%);
		background-position:
			calc(100% - 16px) 50%,
			calc(100% - 11px) 50%;
		background-size:
			5px 5px,
			5px 5px;
		background-repeat: no-repeat;
		padding-right: 32px;
		cursor: pointer;
	}

	select option {
		background: #12141c;
		color: #f5f6fa;
	}

	.hint {
		color: rgba(255, 255, 255, 0.52);
		font-size: 0.75rem;
		line-height: 1.35;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 22px;
		padding-top: 16px;
		border-top: 1px solid rgba(255, 255, 255, 0.1);
	}

	.actions button {
		height: 38px;
		padding: 0 18px;
		border: 1px solid rgba(255, 255, 255, 0.16);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.06);
		color: #f5f6fa;
		cursor: pointer;
		font: inherit;
		font-size: 0.82rem;
		font-weight: 600;
		transition: all 0.18s ease;
	}

	.actions button:hover {
		background: rgba(255, 255, 255, 0.13);
		border-color: rgba(255, 255, 255, 0.32);
	}

	.actions button.primary {
		border-color: #ffffff;
		background: #ffffff;
		color: #090c10;
		font-weight: 700;
		box-shadow: 0 4px 16px rgba(255, 255, 255, 0.18);
	}

	.actions button.primary:hover {
		transform: scale(1.02);
		box-shadow: 0 6px 22px rgba(255, 255, 255, 0.28);
	}

	.message {
		margin-top: 14px;
		padding: 10px 14px;
		border-radius: 12px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: rgba(255, 255, 255, 0.05);
		font-size: 0.82rem;
	}

	.message.error {
		border-color: rgba(248, 113, 113, 0.45);
		background: rgba(239, 68, 68, 0.12);
		color: #fecaca;
	}

	.message.status {
		border-color: rgba(52, 211, 153, 0.35);
		background: rgba(16, 185, 129, 0.1);
		color: #bbf7d0;
	}
`;

export default SettingsView;
