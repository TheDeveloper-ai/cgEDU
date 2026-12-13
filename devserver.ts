import fs from "node:fs/promises";
import path from "node:path";
import { execSync } from "node:child_process";
import http from "node:http";
import chalk from "chalk";
import { createServer } from "vite";
import { rspack } from "@rspack/core";
import {
	server as wisp,
	logging as wispLogging,
} from "@mercuryworkshop/wisp-js/server";
import {
	normalizeWebsocketUrl,
	warnOnUrlEscape,
	runRspack,
	black,
	printBanner,
} from "./devlib.ts";

const wasmStubPath = path.resolve("packages/core/dist/scramjet.wasm");
try {
	await fs.access(wasmStubPath);
} catch {
	await fs.mkdir(path.dirname(wasmStubPath), { recursive: true });
	await fs.writeFile(
		wasmStubPath,
		Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00])
	);
}

const { default: rspackConfig } = await import("./rspack.config.ts");

const image = await fs.readFile("./assets/scramjet-mini-noalpha.png");

function gitInfo(cmd: string, fallback: string) {
	try {
		return execSync(cmd, { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).replace(
			/\r?\n|\r/g,
			""
		);
	} catch {
		return fallback;
	}
}

const commit = gitInfo("git rev-parse --short HEAD", "local");
const branch = gitInfo("git rev-parse --abbrev-ref HEAD", "main");
const packagejson = JSON.parse(await fs.readFile("./package.json", "utf-8"));
const version = packagejson.version;

const PORT = Number(process.env.PORT || process.env.DEMO_PORT || 3000);

if (process.env.VITE_WISP_URL) {
	process.env.VITE_WISP_URL = normalizeWebsocketUrl(process.env.VITE_WISP_URL);
}

const DEMO_CONFIGS = new Set([
	"scramjet-iife",
	"scramjet-iife-bundled",
	"scramjet-esmodule",
	"scramjet-esmodule-bundled",
	"scramjet-controller",
	"scramjet-utils-iife",
	"scramjet-utils-esmodule",
]);
const activeRspackConfigs = rspackConfig.filter(
	(c) => c.name && DEMO_CONFIGS.has(c.name)
);

// Run an initial rspack build before starting Vite so static assets in dist/ exist
await new Promise<void>((resolve, reject) => {
	const compiler = rspack(activeRspackConfigs);
	compiler.run((err, stats) => {
		compiler.close((closeErr) => {
			if (err || closeErr) {
				reject(err || closeErr);
				return;
			}
			if (stats?.hasErrors()) {
				console.error(stats.toString({ colors: true, modules: false }));
			}
			resolve();
		});
	});
});

wispLogging.set_level(wispLogging.ERROR);
wisp.options.allow_private_ips = true;
wisp.options.allow_loopback_ips = true;

const vite = await createServer({
	configFile: "./packages/demo/vite.config.ts",
	root: "./packages/demo",
	server: {
		middlewareMode: true,
		hmr: false,
		allowedHosts: true,
	},
});

warnOnUrlEscape(vite);

const httpServer = http.createServer(vite.middlewares);

httpServer.on("upgrade", (req, socket, head) => {
	if (req.url?.startsWith("/wisp/")) {
		wisp.routeRequest(req, socket, head);
	} else {
		socket.destroy();
	}
});

await new Promise<void>((resolve) => {
	httpServer.listen(PORT, "0.0.0.0", () => resolve());
});

const accent = (text: string) => chalk.hex("#f1855bff").bold(text);
const highlight = (text: string) => chalk.hex("#fdd76cff").bold(text);
const urlColor = (text: string) => chalk.hex("#64DFDF").underline(text);
const connector = chalk.hex("#8D99AE").dim("@");

const lines = [
	black()(`${highlight("SCRAMJET DEV SERVER")}`),
	black()(`${accent("demo")} ${connector} ${urlColor(`http://0.0.0.0:${PORT}/`)}`),
	black()(`${accent("wisp")} ${connector} ${urlColor(`ws://0.0.0.0:${PORT}/wisp/`)}`),
	black()(chalk.dim(`[${branch}] ${commit} scramjet/${version}`)),
];

runRspack(activeRspackConfigs);

printBanner(image, lines);
