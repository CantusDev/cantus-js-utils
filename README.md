# cantus-js-utils

Lightweight standalone JS/TS & DOM sidecar over `stdin`/`stdout` newline-delimited JSON-RPC, compiled to a native binary via `bun build --compile` so low-level projects (Rust, Go, C++, etc.) can execute JS without embedding V8 or QuickJS.

## Methods

| Method | Params | Description |
| :--- | :--- | :--- |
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
