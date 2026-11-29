import { baseRenderableCatalogue, type BaseRenderable, type RenderContext } from "@opentui/core"

// Options are typed loosely, as in Solid: elements are built with an id and receive the rest as props.
export type RenderableConstructor = new (ctx: RenderContext, options: any) => BaseRenderable

// Svelte uses the shared element names as they are, kebab-case included (`<tab-select>`).
const catalogue: Record<string, RenderableConstructor> = { ...baseRenderableCatalogue }

/** Registers custom renderables as lowercase elements. */
export function extend(objects: Record<string, RenderableConstructor>): void {
  Object.assign(catalogue, objects)
}

export function getRenderableConstructor(name: string): RenderableConstructor | undefined {
  return catalogue[name]
}
