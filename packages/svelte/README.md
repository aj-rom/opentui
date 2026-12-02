# @opentui/svelte

Svelte 5 support for [OpenTUI](https://github.com/anomalyco/opentui).

> [!WARNING]
> This package is experimental and not yet published. It is built on Svelte's
> [custom renderer API](https://svelte.dev/docs/svelte/custom-renderers), which is itself experimental, so it supports
> only `svelte` 5.59.x.

## Usage

1. Install Svelte next to the package:

```bash
bun install svelte@5.59.2 @opentui/svelte
```

2. Add the preload script to `bunfig.toml`. It compiles `.svelte`, `.svelte.js` and `.svelte.ts` files for OpenTUI, and
   makes `svelte` load its client runtime instead of its server one:

```toml
preload = ["@opentui/svelte/preload"]
```

3. Write a component:

```svelte
<!-- App.svelte -->
<script lang="ts">
  import { Box, Input, Text } from "@opentui/svelte/components"

  let name = $state("")
</script>

<Box style={{ border: true, padding: 1, flexDirection: "column" }}>
  <Input bind:value={name} placeholder="Your name" focused width={20} />
  <Text>Hello {name}</Text>
</Box>
```

4. Mount it from `index.ts`, and run with `bun index.ts`:

```ts
import { render } from "@opentui/svelte"
import App from "./App.svelte"

await render(App)
```

### Node

Node needs the `svelte-custom-renderer` resolve condition and a loader for `.svelte` files and `.svelte.js` modules.
The Node hook adds both. OpenTUI's native library also needs Node's FFI flags:

```bash
node --experimental-ffi --import @opentui/svelte/node-hook index.js
```

`@opentui/svelte/preload` and `@opentui/svelte/bun-plugin` are Bun-only, and throw an error saying so under Node.

### Bundling

Pass the plugin to [Bun.build](https://bun.com/docs/bundler). It compiles the components and bundles Svelte's client
runtime, so the output runs without the preload:

```ts
import sveltePlugin from "@opentui/svelte/bun-plugin"

await Bun.build({
  entrypoints: ["./index.ts"],
  target: "bun",
  outdir: "./build",
  plugins: [sveltePlugin()],
})
```

### svelte-check

Give `svelte-check` the same compiler option the preload uses:

```js
// svelte.config.js
export default {
  compilerOptions: {
    experimental: { customRenderer: "@opentui/svelte/renderer" },
  },
}
```

## Components

`@opentui/svelte/components` exports a typed component for each element:

| Component   | Element      | Component    | Element       |
| ----------- | ------------ | ------------ | ------------- |
| `Box`       | `box`        | `Code`       | `code`        |
| `ScrollBox` | `scrollbox`  | `Diff`       | `diff`        |
| `Text`      | `text`       | `Markdown`   | `markdown`    |
| `Input`     | `input`      | `LineNumber` | `line-number` |
| `Textarea`  | `textarea`   | `AsciiFont`  | `ascii-font`  |
| `Select`    | `select`     | `Image`      | `image`       |
| `TabSelect` | `tab-select` | `Video`      | `video`       |

Inside `Text`, the text modifiers are `Span`, `B` (or `Strong`), `I` (or `Em`), `U`, `A` and `Br`.

`TimeToFirstDraw` (`time-to-first-draw`) shows how long the first frame took. `Portal` renders its children in a box
under the renderer's root, or under the renderable you pass as `mount`, as Solid's `Portal` does. The content keeps
the component's context and state, and the box is destroyed with the block that holds the `Portal`:

```svelte
<script lang="ts">
  import type { BoxRenderable } from "@opentui/core"
  import { Box, Portal, Text } from "@opentui/svelte/components"

  let overlay = $state<BoxRenderable>()
</script>

<Box bind:ref={overlay} position="absolute" />
<Portal mount={overlay}>
  <Text>Rendered inside the overlay box</Text>
</Portal>
```

Use the components by default:

- Every option of the renderable is a prop, such as `width`, `flexDirection`, `fg` or `border`.
- `style` takes an object of the same options, as in the Solid and React adapters. Props win over `style`.
- `bind:ref` gives you the renderable once it is mounted, and `undefined` after it is removed.
- `Input` supports `bind:value`, and `Select` and `TabSelect` support `bind:selectedIndex`. Your own `onInput` or
  `onChange` still runs.

```svelte
<script lang="ts">
  import type { InputRenderable } from "@opentui/core"
  import { Input } from "@opentui/svelte/components"

  let input = $state<InputRenderable>()
  let value = $state("")

  $effect(() => input?.focus())
</script>

<Input bind:ref={input} bind:value onSubmit={(text) => console.log(text)} />
```

## Lowercase elements

Each component's element can be used directly, with the names in the table above, such as `<box>` or
`<tab-select>`. They cost less than the components, which helps in large lists,
but `svelte-check` cannot type them: it checks lowercase tags as HTML and lowercases their attribute names. A few rules
differ from Svelte in the browser:

- A bare attribute means `true`, as in JSX: `<box border>`.
- Static attribute values stay strings, as in JSX. Write numbers and booleans as expressions: `<box height={3}>`, not
  `height="3"`.
- `style` on a lowercase element arrives as a string and is ignored. Use flat props, or `style` on a component.
- `onMouseDown`, `onInput` and other `on*` props become renderable event props. Several listeners on one event, such as
  an `onMouseDown` prop plus an `on()` call from `svelte/events`, all run.
- Text and the text modifiers (`<span>`, `<b>`, `<a href>` and the others) must be inside `<text>`, and other
  elements cannot be. Either mistake throws. Whitespace between elements is ignored.
- A whitespace run in markup text that contains a newline becomes one space, so you can indent text across lines. A
  value inserted with `{expression}` keeps its newlines.
- There is no `bind:this`. Use a component's `bind:ref`, or an `{@attach}` whose node has a `renderable` property.

## Not supported

Svelte rejects these with a compile error in custom renderer components:

- `bind:` on elements
- transitions and animations
- `{@html}`
- `<svelte:window>`, `<svelte:document>`, `<svelte:body>` and `<svelte:head>`

A component's `<style>` block compiles but has no effect.

## API

### `render(component, props?, rendererOrConfig?)`

Mounts `component` into a `CliRenderer`. It creates one from `rendererOrConfig` unless you pass a renderer. Resolves to:

- `exports`: what the component exports
- `unmount()`
- `renderer`

Destroying the renderer unmounts the component. If mounting throws, a renderer that `render()` created is destroyed
before the error is rethrown.

### `testRender(component, props?, options?)`

Mounts `component` into a test renderer from `@opentui/core/testing`. Resolves to the test setup, including:

- `renderOnce`
- `captureCharFrame`
- `mockInput`
- `mockMouse`

It also has `exports` and `unmount()`, as from `render()`.

```ts
import { flushSync } from "svelte"
import { testRender } from "@opentui/svelte"
import App from "./App.svelte"

const app = await testRender(App, {}, { width: 40, height: 10 })
await app.renderOnce()
console.log(app.captureCharFrame())
```

Svelte applies state changes in a microtask. Call `flushSync()` before `renderOnce()` to apply them first.

### `useRenderer()`

Returns the `CliRenderer` the component was mounted into.

### Hooks

Call these while a component initialises, as you would `getContext`. Each one subscribes when the component mounts and
unsubscribes when it is destroyed.

| Hook                                       | Calls back or returns                                                                                                                                                   |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useKeyboard(callback, { release? })`      | Each key press, repeats included. With `release: true`, also key releases, on terminals that report them.                                                               |
| `usePaste(callback)`                       | Each bracketed paste. Read the text with `decodePasteBytes(event.bytes)` from `@opentui/core`.                                                                          |
| `onResize(callback)`                       | The new width and height after a resize.                                                                                                                                |
| `onFocus(callback)`, `onBlur(callback)`    | The terminal window gaining or losing focus.                                                                                                                            |
| `useSelectionHandler(callback)`            | Each text selection.                                                                                                                                                    |
| `useTerminalDimensions()`                  | An object whose `width` and `height` update on resize when read in markup or an effect.                                                                                 |
| `onAnimationTick(fps, callback, options?)` | Calls on the renderer's shared animation clock. `fps` can be a function, so the rate can change; `undefined` pauses. State set in the callback draws in the same frame. |
| `useTimeline(options?)`                    | A `Timeline` on this renderer. It plays on mount unless `autoplay` is `false`, and stops on destroy.                                                                    |

```svelte
<script lang="ts">
  import { useKeyboard, useRenderer, useTerminalDimensions } from "@opentui/svelte"

  const renderer = useRenderer()
  const size = useTerminalDimensions()

  useKeyboard((key) => {
    if (key.name === "q") renderer.destroy()
  })
</script>

<text>{size.width}x{size.height}, press q to quit</text>
```

### Plugin slots

`createSvelteSlotRegistry(renderer, context)` creates the renderer's slot registry, as `createSolidSlotRegistry` does
for Solid. A plugin's slot renderer returns one of these:

- a Svelte component,
- `{ component, props }`, for data the component needs beyond the slot's props, such as a label,
- `null`, to render nothing.

The `<Slot>` renders the component with the slot's props. The renderer runs once per plugin, so the component follows
prop changes itself. A plugin component reads the registry's context with `usePluginContext()`.

Plugin output is layout content: renderables, with any text inside its own `<text>`. A plugin can't know where its
slot sits, so bare text or a span at its top level fails into the placeholder, as in Solid. Don't put a `<Slot>`
inside `<text>`.

```svelte
<!-- App.svelte -->
<script lang="ts">
  import { createSvelteSlotRegistry, provideSlotRegistry, Slot, useRenderer } from "@opentui/svelte"
  import StatusBar from "./StatusBar.svelte"

  const registry = createSvelteSlotRegistry<{ statusbar: { user: string } }>(useRenderer(), { appName: "demo" })
  provideSlotRegistry(registry)
  registry.register({ id: "status", slots: { statusbar: () => StatusBar } })
</script>

<Slot name="statusbar" user="sam" mode="replace">
  <text>Shown when no plugin renders</text>
</Slot>
```

- **`provideSlotRegistry(registry, options?)`** makes the registry the default for `<Slot>`s below, in place of
  Solid's `createSlot(registry)`. Svelte has no public way to bind a prop into a component. Pass `registry` to the
  `<Slot>` directly for typed slot names and props.
- **`mode`** is `append` (the default: the fallback, then every plugin), `replace` (the plugins, or the fallback when
  none renders) or `single_winner` (the first plugin, or the fallback).
- **Failures:**
  - A renderer that throws, or a plugin component that throws while rendering, is reported to the registry's error
    listeners with `phase: "render"` and `source: "svelte"`.
  - In its place, the `<Slot>` renders the `failurePlaceholder` snippet, or the fallback when the failed plugin was
    the only one shown.
  - A placeholder that throws is reported with `phase: "error_placeholder"`.

### Slot trees

`<TreeSlot>` renders a mounted path of core's hierarchical `SlotTree`, as Solid's `createTreeSlot` does. A claim's
`render(input)` returns a component, or `{ component, props }`. The slot renders it with the path's `input` as props.

The slot renders, in order:

1. the `before` claims,
2. the `replace` claim, or else the `prepend` claims, the children and the `append` claims,
3. the `after` claims.

Each claim mounts once, in its own boundary. A failed claim renders the `placeholder` snippet and is reported to the
tree's `onError`. A nested `<TreeSlot>` must extend its parent's path.

```svelte
<script lang="ts">
  import { SlotTree } from "@opentui/core"
  import { provideSlotTree, TreeSlot, type SvelteSlotNode } from "@opentui/svelte"
  import Chip from "./Chip.svelte"

  type Slots = { footer: { user: string }; "footer.status": {} }
  const tree = new SlotTree<SvelteSlotNode, Slots>()
  tree.owner("plugin").claim({ after: "footer.status", render: () => ({ component: Chip, props: { label: "!" } }) })
  provideSlotTree(tree)
</script>

<box flexDirection="row">
  <TreeSlot path="footer" input={{ user: "ava" }}>
    <TreeSlot path="footer.status"><text>status</text></TreeSlot>
  </TreeSlot>
</box>
```

`provideSlotTree(tree, { placeholder })` takes the place of `createTreeSlot(tree, options)`. Pass `tree` to the
`<TreeSlot>` directly for typed paths and inputs.

### Scrollback

`createScrollbackWriter(component, props?, options?)` renders a component once into a scrollback snapshot, as Solid's
`createScrollbackWriter` does, and `writeSvelteToScrollback(renderer, component, props?, options?)` writes one.
`props` can be a function of the scrollback context.

- The component sees a renderer with the snapshot's size, through `useRenderer()` and `useTerminalDimensions()`.
- Without a `height`, the snapshot is measured until its height settles.
- The options are `width`, `height`, `rowColumns`, `startOnNewLine` and `trailingNewline`.

### Runtime plugins

`@opentui/svelte/runtime-plugin-support` lets plugins that an app loads at runtime use the app's own copies of
`@opentui/core`, `@opentui/svelte` and Svelte, as Solid's entry point of the same name does. Those plugins may come
from a `node_modules` folder without either installed. A plugin's `.svelte` files are compiled against the app's
renderer and Svelte runtime. Without this, components from two copies could not render together.

```toml
preload = ["@opentui/svelte/runtime-plugin-support"]
```

To add modules of your own, call `ensureRuntimePluginSupport({ additional })` from
`@opentui/svelte/runtime-plugin-support/configure` before anything imports the entry point. The options are core's:
`additional`, `core`, `preserve` and `rewrite`. Both entry points are Bun-only.

### `extend(renderables)`

Registers custom renderable classes as lowercase elements:

```ts
import { extend } from "@opentui/svelte"

extend({ gauge: GaugeRenderable })
```

`svelte-check` accepts any props on an element it doesn't know, such as `<gauge>`. For typed props and `bind:ref`,
write a wrapper component the way the built-in ones are written. `forwardFunctionProps` passes on function props,
which Svelte's spread drops unless their name starts with `on`:

```svelte
<!-- Gauge.svelte -->
<script lang="ts">
  import type { SvelteElement } from "@opentui/svelte"
  import { forwardFunctionProps, type WrapperProps } from "@opentui/svelte/components"
  import type { GaugeOptions, GaugeRenderable } from "./gauge-renderable.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<GaugeOptions, GaugeRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as GaugeRenderable
    return () => (ref = undefined)
  }
</script>

<gauge {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></gauge>
```

## Examples

`examples/` holds a menu of apps: a counter, an input form, a scroll box of 1000 rows, and a task board. The task
board, in `examples/tasks`, keeps its state in a class with rune fields and combines tabs, a scrolling list, a detail
pane, a dialog in a `Portal`, and a progress bar driven by `onAnimationTick`. From `packages/svelte`:

```bash
bun examples/index.ts
```

## Development

From `packages/svelte`:

```bash
bun test
```

```bash
bun run typecheck
```

```bash
bun run test:js:node
```

`test:js:node` runs the same tests under Node 26 against core's `dist` build.
