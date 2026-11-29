import { BoxRenderable, InputRenderable, TextRenderable, type BaseRenderable, type RenderContext } from "@opentui/core"

export type RenderableConstructor = new (ctx: RenderContext, options: { id: string }) => BaseRenderable

// Phase 0 covers the elements the wrappers need. The full catalogue moves to a shared seam with Solid's in Phase 1.
const catalogue: Record<string, RenderableConstructor> = {
  box: BoxRenderable,
  text: TextRenderable,
  input: InputRenderable,
}

/** Registers custom renderables as lowercase elements. */
export function extend(objects: Record<string, RenderableConstructor>): void {
  Object.assign(catalogue, objects)
}

export function getRenderableConstructor(name: string): RenderableConstructor | undefined {
  return catalogue[name]
}
