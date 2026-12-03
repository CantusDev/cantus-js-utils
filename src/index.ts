import { createHash, createHmac } from "node:crypto";
import { createInterface } from "node:readline";
import { JSDOM } from "jsdom";

const decodeBase32 = (input: string): Buffer => {
	const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
	const clean = input.toUpperCase().replace(/=+$/, "");
	let bits = 0;
	let value = 0;
	const out: number[] = [];
	for (const ch of clean) {
		const idx = alphabet.indexOf(ch);
		if (idx === -1) continue;
		value = (value << 5) | idx;
		bits += 5;
		if (bits >= 8) {
			out.push((value >>> (bits - 8)) & 0xff);
			bits -= 8;
		}
	}
	return Buffer.from(out);
};

let domReady = false;
const ensureDom = (url?: string) => {
	if (domReady) return;
	const dom = new JSDOM("<!doctype html><html><body></body></html>", {
		url: url || "https://localhost/",
	});
	Object.assign(globalThis, {
		window: dom.window,
		document: dom.window.document,
	});
	domReady = true;
};

type RpcReq = {
	id?: string | number | null;
	method: string;
	params?: Record<string, unknown>;
};

const writeResp = (id: unknown, payload: Record<string, unknown>) => {
	const out = id !== undefined ? { id, ...payload } : payload;
	process.stdout.write(`${JSON.stringify(out)}\n`);
};

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", async (line) => {
	const trimmed = line.trim();
	if (!trimmed) return;

	let req: RpcReq;
	try {
		req = JSON.parse(trimmed);
	} catch (err) {
		writeResp(null, { error: String(err) });
		return;
	}

	const { id, method, params = {} } = req;
	try {
		if (method === "ping") {
			writeResp(id, { result: "pong" });
			return;
		}

		if (method === "eval") {
			if (params.dom === true) {
				ensureDom(typeof params.url === "string" ? params.url : undefined);
			}
			const code = String(params.code ?? "");
			const fn = new Function("args", `"use strict"; return (${code});`);
			const result = await fn(params.args);
			writeResp(id, { result: result ?? null });
			return;
		}

		if (method === "call") {
			const modPath = String(params.module ?? "");
			const fnName = String(params.fn ?? "default");
			const args = Array.isArray(params.args) ? params.args : [];
			const mod = await import(modPath);
			const target = mod[fnName];
			if (typeof target !== "function") {
				throw new Error(`function '${fnName}' not found in '${modPath}'`);
			}
			const result = await target(...args);
			writeResp(id, { result: result ?? null });
			return;
		}

		if (method === "exec") {
			if (params.dom === true) {
				ensureDom(typeof params.url === "string" ? params.url : undefined);
			}
			const code = String(params.code ?? "");
			const fnName = String(params.fn ?? "");
			const args = Array.isArray(params.args) ? params.args : [];
			const runner = new Function(`${code}\nreturn ${fnName};`);
			const target = runner();
			if (typeof target !== "function") {
				throw new Error(`function '${fnName}' not found after exec`);
			}
			const result = await target(...args);
			writeResp(id, { result: result ?? null });
			return;
		}

		if (method === "fetch") {
			const url = String(params.url ?? "");
			const resp = await fetch(url, {
				method: String(params.method ?? "GET"),
				headers: (params.headers as Record<string, string> | undefined) ?? {},
				body: params.body !== undefined ? String(params.body) : undefined,
			});
			const body = await resp.text();
			writeResp(id, {
				result: {
					status: resp.status,
					headers: Object.fromEntries(resp.headers.entries()),
					body,
				},
			});
			return;
		}

		if (method === "hash") {
			const algo = String(params.algo ?? "sha256");
			const input = String(params.input ?? "");
			const digest = params.key
				? createHmac(algo, String(params.key)).update(input).digest("hex")
				: createHash(algo).update(input).digest("hex");
			writeResp(id, { result: digest });
			return;
		}

		if (method === "totp") {
			const rawSecret = String(params.secret ?? "");
			const secret =
				params.encoding === "base32"
					? decodeBase32(rawSecret)
					: Buffer.from(rawSecret, params.encoding === "hex" ? "hex" : "utf8");
			const step = Number(params.step ?? 30);
			const digits = Number(params.digits ?? 6);
			const counter = Math.floor(Number(params.ts ?? Date.now()) / 1000 / step);
			const buf = Buffer.alloc(8);
			buf.writeBigUInt64BE(BigInt(counter));
			const hmac = createHmac("sha1", secret).update(buf).digest();
			const offset = hmac[hmac.length - 1] & 0x0f;
			const code =
				(((hmac[offset] & 0x7f) << 24) |
					(hmac[offset + 1] << 16) |
					(hmac[offset + 2] << 8) |
					hmac[offset + 3]) %
				10 ** digits;
			writeResp(id, { result: String(code).padStart(digits, "0") });
			return;
		}

		if (method === "base64") {
			const input = String(params.input ?? "");
			const result =
				params.action === "decode"
					? Buffer.from(input, "base64").toString("utf8")
					: Buffer.from(input, "utf8").toString("base64");
			writeResp(id, { result });
			return;
		}

		writeResp(id, { error: `unknown method: ${method}` });
	} catch (err) {
		writeResp(id, { error: err instanceof Error ? err.message : String(err) });
	}
});
