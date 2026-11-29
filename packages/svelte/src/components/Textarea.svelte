<script lang="ts">
  import type { TextareaOptions, TextareaRenderable } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { WrapperProps } from "./types.js"

  let { ref = $bindable(), style, ...rest }: WrapperProps<TextareaOptions, TextareaRenderable> = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as TextareaRenderable
    return () => (ref = undefined)
  }
</script>

<textarea {...style} {...rest} {@attach attachRef} {@attach forwardFunctionProps(rest)}></textarea>
