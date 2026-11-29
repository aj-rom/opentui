import type { RenderContext } from "../types.js"
import { TextAttributes } from "../types.js"
import { TextNodeRenderable, type TextNodeOptions } from "./TextNode.js"

// The span-like elements framework adapters place inside <text>. They take a render context first so that every
// catalogue entry has one constructor shape, but text nodes do not use it.

export class SpanRenderable extends TextNodeRenderable {
  constructor(_ctx: RenderContext | null, options: TextNodeOptions) {
    super(options)
  }
}

export class BoldSpanRenderable extends SpanRenderable {
  constructor(ctx: RenderContext | null, options: TextNodeOptions) {
    super(ctx, options)
    this.attributes = (this.attributes || 0) | TextAttributes.BOLD
  }
}

export class ItalicSpanRenderable extends SpanRenderable {
  constructor(ctx: RenderContext | null, options: TextNodeOptions) {
    super(ctx, options)
    this.attributes = (this.attributes || 0) | TextAttributes.ITALIC
  }
}

export class UnderlineSpanRenderable extends SpanRenderable {
  constructor(ctx: RenderContext | null, options: TextNodeOptions) {
    super(ctx, options)
    this.attributes = (this.attributes || 0) | TextAttributes.UNDERLINE
  }
}

export class LineBreakRenderable extends SpanRenderable {
  constructor(ctx: RenderContext | null, options: TextNodeOptions) {
    super(ctx, options)
    this.add()
  }

  public override add(): number {
    return super.add("\n")
  }
}

export interface LinkOptions extends TextNodeOptions {
  href: string
}

export class LinkRenderable extends SpanRenderable {
  constructor(ctx: RenderContext | null, options: LinkOptions) {
    super(ctx, { ...options, link: { url: options.href } })
  }

  /** The link target. Setting it after construction updates the link. */
  public set href(url: string | undefined) {
    this.link = url === undefined ? undefined : { url }
  }

  public get href(): string | undefined {
    return this.link?.url
  }
}
