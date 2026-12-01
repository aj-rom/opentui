import { render } from "@opentui/svelte"
import App from "./App.svelte"

// Run from packages/svelte with `bun examples/index.ts`; the package's bunfig.toml preloads the Svelte compiler.
await render(App, {}, { targetFps: 30 })
