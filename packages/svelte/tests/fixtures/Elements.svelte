<script lang="ts">
  import type { BoxRenderable, InputRenderable } from "@opentui/core"
  import type { SvelteElement } from "@opentui/svelte"
  import { Box } from "@opentui/svelte/components"
  import { on } from "svelte/events"
  import { clicks as clickStore } from "./clicks.svelte.js"

  const name = "Bob"
  const clicks: string[] = []
  const drawBefore = () => {}
  let bordered = $state<BoxRenderable>()
  let input = $state<InputRenderable>()
  let wrapped = $state<BoxRenderable>()

  export const refs = () => ({ bordered, input, wrapped, clicks, drawBefore, count: clickStore.count })

  const setBordered = (node: SvelteElement) => {
    bordered = node.renderable as BoxRenderable
  }
  const listen = (node: SvelteElement) => on(node as never, "MouseDown", () => clicks.push("on"))
  const setInput = (node: SvelteElement) => {
    input = node.renderable as InputRenderable
  }
  const press = () => {
    clicks.push("prop")
    clickStore.count++
  }
</script>

<box border width={14} height={5} flexDirection="column" onMouseDown={press} {@attach setBordered} {@attach listen}>
  <text>
    Hi
    {name}
  </text>
  <input focused width={8} {@attach setInput} />
</box>
<Box bind:ref={wrapped} renderBefore={drawBefore} />
