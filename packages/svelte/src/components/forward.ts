import { setProp, type SvelteElement } from "../nodes.js"

/**
 * Svelte's spread skips function values unless the key starts with `on`, so props such as `renderBefore` would never
 * reach the renderable. This attachment sets them, and sets them again when they change.
 */
export function forwardFunctionProps(props: Record<string, unknown>) {
  return (node: SvelteElement) => {
    const names: string[] = []
    for (const [name, value] of Object.entries(props)) {
      if (typeof value !== "function" || name.startsWith("on")) continue
      setProp(node, name, value)
      names.push(name)
    }
    return () => {
      for (const name of names) setProp(node, name, undefined)
    }
  }
}
