<div align="center">

# cantus-js-utils

**a tiny standalone sidecar for running scripts & dom without embedding an engine.**

[![Bun](https://img.shields.io/badge/Bun-compile-fbf0df?logo=bun&logoColor=black)](https://bun.sh)
[![License](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)

</div>

---

`cantus-js-utils` lets Rust, Go, or C++ services (such as [`cantus-yt`](https://github.com/CantusDev/cantus-yt)) execute JavaScript, DOM scripts, HTTP requests, and crypto helpers over newline-delimited JSON-RPC without embedding V8 or QuickJS.

## Methods

| Method | Params | Description |
| --- | --- | --- |
| `ping` | — | Health check (`"pong"`) |
| `eval` | `code`, `args?`, `dom?`, `url?` | Evaluate a JS expression (`dom: true` enables `window`/`document` via `jsdom`) |
| `exec` | `code`, `fn`, `args?`, `dom?`, `url?` | Execute multi-statement JS and call `fn(...args)` |
| `call` | `module`, `fn?`, `args?` | Dynamically import `module` and call `fn(...args)` |
| `fetch` | `url`, `method?`, `headers?`, `body?` | Perform an HTTP request and return `{ status, headers, body }` |
| `hash` | `algo?`, `input`, `key?` | Hash (`sha256`, `md5`, `sha1`, ...) or HMAC when `key` is set |
| `totp` | `secret`, `encoding?`, `step?`, `digits?`, `ts?` | Generate TOTP (`utf8`, `hex`, or `base32`) |
| `base64` | `action?`, `input` | Encode or decode UTF-8 ↔ Base64 |

## Build

```bash
bun install
bun run build
# Output: ./dist/cantus-js-utils
```

## License

Licensed under **AGPL-3.0** — see [`LICENSE`](LICENSE).
