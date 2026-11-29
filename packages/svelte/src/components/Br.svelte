<script lang="ts">
  import type { LineBreakRenderable, TextNodeOptions } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<TextNodeOptions, LineBreakRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as LineBreakRenderable
    return () => (ref = undefined)
  }
</script>

<br {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)} />
