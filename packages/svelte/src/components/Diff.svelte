<script lang="ts">
  import type { DiffRenderable, DiffRenderableOptions } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<DiffRenderableOptions, DiffRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as DiffRenderable
    return () => (ref = undefined)
  }
</script>

<diff {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></diff>
