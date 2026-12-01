<script lang="ts">
  import type { InputRenderable, InputRenderableOptions } from "@opentui/core"
  import type { SvelteElement } from "../nodes.js"
  import { forwardFunctionProps } from "./forward.js"
  import type { FocusableWrapperProps } from "./types.js"

  type Props = FocusableWrapperProps<InputRenderableOptions, InputRenderable> & {
    /** Bind with `bind:value` to keep it in step with what the user types. */
    value?: string
    onInput?: (value: string) => void
    onChange?: (value: string) => void
    onSubmit?: (value: string) => void
  }

  let { ref = $bindable(), value = $bindable(""), style, onInput, ...rest }: Props = $props()

  const attachRef = (node: SvelteElement) => {
    ref = node.renderable as InputRenderable
    return () => (ref = undefined)
  }

  const handleInput = (next: string) => {
    value = next
    onInput?.(next)
  }
</script>

<input {...style} {...rest} {value} onInput={handleInput} {@attach attachRef} {@attach forwardFunctionProps(rest)} />
