import type { CliRenderer } from "@opentui/core"
import { getContext } from "svelte"

export const rendererContextKey = Symbol.for("opentui.svelte.renderer")

/** The renderer the current component was mounted into. Call it during component initialisation. */
export function useRenderer(): CliRenderer {
  const renderer = getContext<CliRenderer | undefined>(rendererContextKey)
  if (!renderer) throw new Error("[@opentui/svelte] No renderer found; mount the component with render()")
  return renderer
}
