import { TextRenderable, type RenderContext, type TextOptions } from "@opentui/core"

export interface GaugeOptions extends TextOptions {
  level?: number
}

/** A custom renderable for the extend() test: draws `level` hashes. */
export class GaugeRenderable extends TextRenderable {
  private _level = 0

  constructor(ctx: RenderContext, options: GaugeOptions) {
    super(ctx, options)
    this.level = options.level ?? 0
  }

  get level(): number {
    return this._level
  }

  set level(value: number) {
    this._level = value
    this.content = "#".repeat(value)
  }
}
