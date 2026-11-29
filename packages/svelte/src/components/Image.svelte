<script lang="ts">
  import type { ImageRenderable, ImageRenderableOptions } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<ImageRenderableOptions, ImageRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as ImageRenderable
    return () => (ref = undefined)
  }
</script>

<image {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></image>
