export {
  BoldSpanRenderable,
  ItalicSpanRenderable,
  LineBreakRenderable,
  LinkRenderable,
  SpanRenderable,
  UnderlineSpanRenderable,
  type LinkOptions,
} from "@opentui/core"

export const textNodeKeys = ["span", "b", "strong", "i", "em", "u", "br", "a"] as const
export type TextNodeKey = (typeof textNodeKeys)[number]
