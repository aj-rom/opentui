import { baseRenderableCatalogue } from "@opentui/core"
import type { RenderableConstructor } from "../types/elements.js"

export {
  BoldSpanRenderable,
  ItalicSpanRenderable,
  LineBreakRenderable,
  LinkRenderable,
  UnderlineSpanRenderable,
  type LinkOptions,
} from "@opentui/core"

export const textNodeKeys = ["span", "b", "strong", "i", "em", "u", "a"] as const
export type TextNodeKey = (typeof textNodeKeys)[number]

// Solid names the kebab-case elements with underscores.
const {
  "ascii-font": ascii_font,
  "tab-select": tab_select,
  "line-number": line_number,
  ...sharedComponents
} = baseRenderableCatalogue

export const baseComponents = { ...sharedComponents, ascii_font, tab_select, line_number }

type ComponentCatalogue = Record<string, RenderableConstructor>

export const componentCatalogue: ComponentCatalogue = { ...baseComponents }

/**
 * Extend the component catalogue with new renderable components
 *
 * @example
 * ```tsx
 * // Extend with an object of components
 * extend({
 *   consoleButton: ButtonRenderable,
 *   customBox: CustomBoxRenderable
 * })
 * ```
 */
export function extend<T extends ComponentCatalogue>(objects: T): void {
  Object.assign(componentCatalogue, objects)
}

export function getComponentCatalogue(): ComponentCatalogue {
  return componentCatalogue
}

export type { ExtendedComponentProps, ExtendedIntrinsicElements, RenderableConstructor } from "../types/elements.js"
