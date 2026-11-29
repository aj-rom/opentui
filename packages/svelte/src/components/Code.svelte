<script lang="ts">
  import type { CodeOptions, CodeRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<CodeOptions, CodeRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as CodeRenderable
    return () => (ref = undefined)
  }
</script>

<code {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></code>
