import fs from "node:fs/promises";
import path from "node:path";
import { rspack } from "@rspack/core";
import { build as viteBuild } from "vite";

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

const DEMO_CONFIGS = new Set([
	"scramjet-iife",
	"scramjet-iife-bundled",
	"scramjet-esmodule",
	"scramjet-esmodule-bundled",
	"scramjet-controller",
	"scramjet-utils-iife",
	"scramjet-utils-esmodule",
]);

const configs = rspackConfig.filter((c) => c.name && DEMO_CONFIGS.has(c.name));

await new Promise<void>((resolve, reject) => {
	const compiler = rspack(configs);
	compiler.run((err, stats) => {
		compiler.close((closeErr) => {
			if (err || closeErr) {
				reject(err || closeErr);
				return;
			}
			if (stats?.hasErrors()) {
				console.error(stats.toString({ colors: true, modules: false }));
				reject(new Error("Rspack build failed"));
				return;
			}
			resolve();
		});
	});
});

await viteBuild({
	configFile: "./packages/demo/vite.config.ts",
	root: "./packages/demo",
});
