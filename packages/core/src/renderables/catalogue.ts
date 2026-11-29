import { ASCIIFontRenderable } from "./ASCIIFont.js"
import { BoxRenderable } from "./Box.js"
import { CodeRenderable } from "./Code.js"
import { DiffRenderable } from "./Diff.js"
import { ImageRenderable } from "./Image.js"
import { InputRenderable } from "./Input.js"
import { LineNumberRenderable } from "./LineNumberRenderable.js"
import { MarkdownRenderable } from "./Markdown.js"
import { ScrollBoxRenderable } from "./ScrollBox.js"
import { SelectRenderable } from "./Select.js"
import { TabSelectRenderable } from "./TabSelect.js"
import { TextareaRenderable } from "./Textarea.js"
import { TextRenderable } from "./Text.js"
import {
  BoldSpanRenderable,
  ItalicSpanRenderable,
  LineBreakRenderable,
  LinkRenderable,
  SpanRenderable,
  UnderlineSpanRenderable,
} from "./TextModifiers.js"
import { VideoRenderable } from "./Video.js"

/**
 * The elements framework adapters offer by default, by element name. Each adapter copies it into its own catalogue,
 * which `extend()` can add to; Solid renames the kebab-case entries.
 */
export const baseRenderableCatalogue = {
  box: BoxRenderable,
  text: TextRenderable,
  code: CodeRenderable,
  diff: DiffRenderable,
  markdown: MarkdownRenderable,
  input: InputRenderable,
  select: SelectRenderable,
  textarea: TextareaRenderable,
  scrollbox: ScrollBoxRenderable,
  "ascii-font": ASCIIFontRenderable,
  "tab-select": TabSelectRenderable,
  "line-number": LineNumberRenderable,
  image: ImageRenderable,
  video: VideoRenderable,

  // Text modifiers
  span: SpanRenderable,
  br: LineBreakRenderable,
  b: BoldSpanRenderable,
  strong: BoldSpanRenderable,
  i: ItalicSpanRenderable,
  em: ItalicSpanRenderable,
  u: UnderlineSpanRenderable,
  a: LinkRenderable,
}
