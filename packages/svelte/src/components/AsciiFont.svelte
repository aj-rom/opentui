<script lang="ts">
  import type { ASCIIFontOptions, ASCIIFontRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<ASCIIFontOptions, ASCIIFontRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as ASCIIFontRenderable
    return () => (ref = undefined)
  }
</script>

<ascii-font {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></ascii-font>
