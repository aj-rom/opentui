import {
  baseRenderableCatalogue,
  TimeToFirstDrawRenderable,
  type BaseRenderable,
  type RenderContext,
} from "@opentui/core"

// Options are typed loosely, as in Solid: elements are built with an id and receive the rest as props.
export type RenderableConstructor = new (ctx: RenderContext, options: any) => BaseRenderable

// Svelte uses the shared element names as they are, kebab-case included (`<tab-select>`).
// React and Solid register <time-to-first-draw> from their TimeToFirstDraw modules; Svelte has no import to hang it on,
// so it is in the catalogue from the start.
const catalogue: Record<string, RenderableConstructor> = {
  ...baseRenderableCatalogue,
  "time-to-first-draw": TimeToFirstDrawRenderable,
}

/** Registers custom renderables as lowercase elements. */
export function extend(objects: Record<string, RenderableConstructor>): void {
  Object.assign(catalogue, objects)
}

export function getRenderableConstructor(name: string): RenderableConstructor | undefined {
  return catalogue[name]
}
