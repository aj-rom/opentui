import {
  BoxRenderable,
  isTextNodeRenderable,
  Renderable,
  setRenderableProp,
  TextNodeRenderable,
  TextRenderable,
  type BaseRenderable,
  type RenderContext,
} from "@opentui/core"
import { getRenderableConstructor } from "./catalogue.js"

/*
 * Svelte builds and fills elements before they are attached anywhere, and it uses comments and blank text nodes as
 * anchors. These nodes mirror Svelte's tree. An element gets its renderable once it joins a tree that is tied to a
 * render context, and blank text and comments never reach the native tree.
 */

export type SvelteChild = SvelteElement | SvelteText | SvelteComment
export type SvelteContainer = SvelteElement | SvelteFragment

// Children are a linked list, so Svelte's sibling walks and anchored inserts take constant time.
abstract class ChildLinks {
  parent: SvelteContainer | null = null
  prev: SvelteChild | null = null
  next: SvelteChild | null = null
}

export class SvelteFragment {
  readonly kind = "fragment"
  readonly parent = null
  firstChild: SvelteChild | null = null
  lastChild: SvelteChild | null = null
}

export class SvelteComment extends ChildLinks {
  readonly kind = "comment"

  constructor(public data: string) {
    super()
  }
}

export class SvelteText extends ChildLinks {
  readonly kind = "text"
  native: TextNodeRenderable | null = null

  constructor(public data: string) {
    super()
  }
}

export class SvelteElement extends ChildLinks {
  readonly kind = "element"
  firstChild: SvelteChild | null = null
  lastChild: SvelteChild | null = null
  readonly props = new Map<string, unknown>()
  readonly listeners = new Map<string, Set<Listener>>()
  ctx: RenderContext | null = null
  /** For <slot-content>, which has no renderable: whether its children are in the native tree. */
  groupAttached = false
  private _renderable: BaseRenderable | null = null

  constructor(readonly name: string) {
    super()
  }

  /** The element's renderable, or `null` until the element joins a mounted tree. */
  get renderable(): BaseRenderable | null {
    return this._renderable
  }

  static root(renderable: BaseRenderable, ctx: RenderContext): SvelteElement {
    const root = new SvelteElement("#root")
    root._renderable = renderable
    root.ctx = ctx
    return root
  }

  /** @internal */
  materialize(ctx: RenderContext): boolean {
    if (this._renderable) return false
    const portal = this.name === PORTAL
    const Constructor = portal ? BoxRenderable : getRenderableConstructor(this.name)
    if (!Constructor) throw new Error(`[@opentui/svelte] Unknown element <${this.name}>`)
    // A portal's container belongs to the scene of its mount point, which can differ from its parent's.
    const mount = portal ? this.props.get(PORTAL_MOUNT) : undefined
    this.ctx = mount instanceof Renderable ? mount.ctx : ctx
    this._renderable = new Constructor(this.ctx, { id: nextId(this.name) })
    for (const [name, value] of this.props) {
      if (!(portal && name === PORTAL_MOUNT)) applyProp(this._renderable, name, value, undefined)
    }
    return true
  }
}

export type SvelteNode = SvelteContainer | SvelteChild

const idCounters = new Map<string, number>()

function nextId(name: string): string {
  const next = (idCounters.get(name) ?? 0) + 1
  idCounters.set(name, next)
  return `${name}-${next}`
}

let warnedStyleString = false

function applyProp(renderable: BaseRenderable, name: string, value: unknown, prev: unknown): void {
  // Svelte adds a scoping class when a component has a <style> block; renderables have no classes.
  if (name === "class") return
  // Svelte turns `style` on elements into a string. Objects only survive as props of the wrapper components.
  if (name === "style" && typeof value === "string") {
    if (!warnedStyleString) {
      warnedStyleString = true
      console.warn(
        "[@opentui/svelte] `style` on a lowercase element arrives as a string; use flat props or <Box style>",
      )
    }
    return
  }
  setRenderableProp(renderable, name, value, prev)
}

type Listener = (...args: unknown[]) => unknown

/**
 * Svelte can add several listeners for one event, for example `onMouseDown` and an `on()` call in an attachment. A
 * renderable takes one handler per event prop, so the prop holds a dispatcher that calls every listener in order.
 */
export function addListener(element: SvelteElement, type: string, listener: Listener): void {
  let listeners = element.listeners.get(type)
  if (!listeners) {
    const set = new Set<Listener>()
    listeners = set
    element.listeners.set(type, set)
    setProp(element, `on${type}`, (...args: unknown[]) => {
      let result: unknown
      for (const current of [...set]) result = current(...args)
      return result
    })
  }
  listeners.add(listener)
}

export function removeListener(element: SvelteElement, type: string, listener: Listener): void {
  const listeners = element.listeners.get(type)
  if (!listeners?.delete(listener) || listeners.size > 0) return
  element.listeners.delete(type)
  setProp(element, `on${type}`, undefined)
}

export function setProp(element: SvelteElement, name: string, value: unknown): void {
  const prev = element.props.get(name)
  if (value === undefined) element.props.delete(name)
  else element.props.set(name, value)
  if (element.name === PORTAL && name === PORTAL_MOUNT) {
    // A mount bound with bind:ref usually arrives after the portal mounted, so the container moves to it.
    if (element.renderable && isMounted(element)) placePortal(element)
    return
  }
  if (element.renderable) applyProp(element.renderable, name, value, prev)
}

/*
 * <portal> renders its children into a container box under its `mount` renderable, or under the root, instead of
 * under its parent, as Solid's Portal does. The container never sits among its siblings' native nodes, so it is
 * skipped when they look for an anchor, and only its mount point holds it.
 */
const PORTAL = "portal"
const PORTAL_MOUNT = "mount"

function rootOf(node: SvelteElement): BaseRenderable | null {
  let current: SvelteContainer = node
  while (current.kind === "element" && current.parent) current = current.parent
  return current.kind === "element" && current.name === "#root" ? current.renderable : null
}

function isMounted(node: SvelteElement): boolean {
  return rootOf(node) !== null
}

function placePortal(portal: SvelteElement): void {
  const mount = (portal.props.get(PORTAL_MOUNT) as BaseRenderable | undefined) ?? rootOf(portal)
  const container = portal.renderable!
  if (!mount || container.parent === mount) return
  mount.add(container)
}

function canHoldText(renderable: BaseRenderable | null): boolean {
  return renderable instanceof TextRenderable || isTextNodeRenderable(renderable)
}

function isBlank(text: string): boolean {
  return text.trim() === ""
}

function orphanTextError(text: string, parent: SvelteElement): Error {
  if (parent.name === GROUP) {
    return new Error(`[@opentui/svelte] A slot plugin rendered text "${text}" outside <text>; wrap it in <text>`)
  }
  return new Error(`[@opentui/svelte] Text "${text}" must be inside <text>, found inside <${parent.name}>`)
}

/*
 * <slot-content> wraps what a slot plugin or tree slot claim renders. It has no renderable: its children go into the
 * native tree of its nearest ancestor that has one, in order, so it adds nothing to the layout. A plugin cannot know
 * its host, so its content is checked as layout content, renderables with text inside their own <text>, as it is
 * inserted here: inside the plugin's <svelte:boundary>, before the host's subtree is attached.
 */
const GROUP = "slot-content"

/** The element whose renderable holds `element`'s native children, or null while it is not attached. */
function nativeHost(element: SvelteElement): SvelteElement | null {
  if (element.name !== GROUP) return element.renderable ? element : null
  if (!element.groupAttached || element.parent?.kind !== "element") return null
  return nativeHost(element.parent)
}

function nativeOf(node: SvelteChild): BaseRenderable | null {
  if (node.kind === "element") return node.name === PORTAL || node.name === GROUP ? null : node.renderable
  if (node.kind === "text") return node.native
  return null
}

/** The first native node in `node`, looking into <slot-content>. */
function firstNative(node: SvelteChild): BaseRenderable | null {
  if (node.kind !== "element" || node.name !== GROUP) return nativeOf(node)
  for (let child = node.firstChild; child; child = child.next) {
    const native = firstNative(child)
    if (native) return native
  }
  return null
}

/**
 * The native node that `node` must be placed before: the first later sibling that reached the native tree, continuing
 * past the end of an enclosing <slot-content>, whose children share its parent's native tree.
 */
function nativeAnchor(node: SvelteChild): BaseRenderable | undefined {
  for (let current: SvelteChild = node; ; ) {
    for (let sibling = current.next; sibling; sibling = sibling.next) {
      const native = firstNative(sibling)
      if (native) return native
    }
    const parent = current.parent
    if (parent?.kind !== "element" || parent.name !== GROUP) return undefined
    current = parent
  }
}

function placeNative(host: SvelteElement, native: BaseRenderable, node: SvelteChild): void {
  const anchor = nativeAnchor(node)
  if (anchor) host.renderable!.insertBefore(native, anchor)
  else host.renderable!.add(native)
}

/** Gives `node` and its unmounted descendants native nodes under the attached `parent`. */
function attach(parent: SvelteElement, node: SvelteChild): void {
  if (node.kind === "comment") return
  const host = nativeHost(parent)!

  if (node.kind === "text") {
    if (!canHoldText(host.renderable)) {
      // Blank text that moved out of a <text> leaves its native node behind.
      detachNative(node)
      node.native = null
      return
    }
    node.native ??= TextNodeRenderable.fromString(node.data, { id: nextId("text-node") })
    placeNative(host, node.native, node)
    return
  }

  if (node.name === GROUP) {
    // Attaching, or moving, a group places each of its children.
    node.groupAttached = true
    for (let child = node.firstChild; child; child = child.next) attach(node, child)
    return
  }

  const created = node.materialize(host.ctx!)
  const renderable = node.renderable!
  if (node.name === PORTAL) {
    placePortal(node)
    if (created) for (let child = node.firstChild; child; child = child.next) attach(node, child)
    return
  }
  placeNative(host, renderable, node)
  // An element that already had a renderable kept its native children while it moved.
  if (created) for (let child = node.firstChild; child; child = child.next) attach(node, child)
}

function detachVirtual(node: SvelteChild): void {
  const parent = node.parent
  if (!parent) return
  if (node.prev) node.prev.next = node.next
  else parent.firstChild = node.next
  if (node.next) node.next.prev = node.prev
  else parent.lastChild = node.prev
  node.parent = node.prev = node.next = null
}

function linkBefore(parent: SvelteContainer, node: SvelteChild, anchor: SvelteChild | null): void {
  // An anchor that is not a child of `parent` appends, as an index lookup that missed did before.
  const before = anchor?.parent === parent ? anchor : null
  node.parent = parent
  node.next = before
  node.prev = before ? before.prev : parent.lastChild
  if (node.prev) node.prev.next = node
  else parent.firstChild = node
  if (before) before.prev = node
  else parent.lastChild = node
}

function detachNative(node: SvelteChild): void {
  if (node.kind === "element" && node.name === GROUP) {
    node.groupAttached = false
    for (let child = node.firstChild; child; child = child.next) detachNative(child)
    return
  }
  const native = nativeOf(node)
  native?.parent?.remove(native)
}

type TextRole = "text" | "span" | "other" | "unknown"

/** Whether an element holds text (`<text>`, spans), is a span, or neither; known from its tag before it mounts. */
function textRole(element: SvelteElement): TextRole {
  if (element.renderable) {
    if (isTextNodeRenderable(element.renderable)) return "span"
    return element.renderable instanceof TextRenderable ? "text" : "other"
  }
  if (element.name === PORTAL || element.name === GROUP) return "other"
  const Constructor = getRenderableConstructor(element.name)
  if (!Constructor) return "unknown"
  if (Constructor === TextNodeRenderable || Constructor.prototype instanceof TextNodeRenderable) return "span"
  if (Constructor === TextRenderable || Constructor.prototype instanceof TextRenderable) return "text"
  return "other"
}

/*
 * Placement is checked as a node is inserted under an element, mounted or not, rather than when the renderables are
 * created. Svelte builds a tree before attaching it, so the renderables of a whole subtree are created at its
 * topmost insert; checked there, the error would surface far from its cause and outside any <svelte:boundary> around
 * it. Core alone only warns and drops the child, which hides the mistake.
 */
function checkPlacement(parent: SvelteElement, child: SvelteChild): void {
  if (child.kind === "comment") return
  const parentRole = textRole(parent)
  if (parentRole === "unknown") return
  const holdsText = parentRole !== "other"
  if (child.kind === "text") {
    if (!holdsText && !isBlank(child.data)) throw orphanTextError(child.data, parent)
    return
  }
  if (child.name === PORTAL) return
  if (child.name === GROUP) {
    if (holdsText) throw new Error(`[@opentui/svelte] A slot cannot be inside <${parent.name}>`)
    return
  }
  const childRole = textRole(child)
  if (childRole === "span" && !holdsText) {
    if (parent.name === GROUP) {
      throw new Error(`[@opentui/svelte] A slot plugin rendered <${child.name}> outside <text>; wrap it in <text>`)
    }
    throw new Error(`[@opentui/svelte] <${child.name}> must be inside <text>, found inside <${parent.name}>`)
  }
  if (childRole !== "span" && childRole !== "unknown" && holdsText) {
    throw new Error(`[@opentui/svelte] <${child.name}> cannot be inside <${parent.name}>; only text and spans can`)
  }
}

function insertChild(parent: SvelteContainer, child: SvelteChild, anchor: SvelteChild | null): void {
  if (parent.kind === "element") checkPlacement(parent, child)
  // Placing a node before itself leaves it where it is.
  if (child === anchor) return
  detachVirtual(child)
  linkBefore(parent, child, anchor)
  if (parent.kind === "element" && nativeHost(parent)) attach(parent, child)
  else detachNative(child)
}

export function insert(parent: SvelteContainer, node: SvelteNode, anchor: SvelteChild | null): void {
  if (node.kind !== "fragment") {
    insertChild(parent, node, anchor)
    return
  }
  // Inserting a fragment moves its children and leaves it empty.
  for (let child = node.firstChild; child; child = node.firstChild) {
    detachVirtual(child)
    insertChild(parent, child, anchor)
  }
}

export function remove(node: SvelteChild): void {
  detachVirtual(node)
  detachNative(node)
  // Svelte calls remove only for nodes it discards (moves go through insert), so the subtree is destroyed now. That
  // also stops work a renderable started, such as an image load, as soon as its block is gone.
  if (node.kind === "element") destroyElement(node)
}

function destroyElement(element: SvelteElement): void {
  if (element.name === GROUP) {
    // Its children's natives sit in the host, outside any renderable of the group's own.
    for (let child = element.firstChild; child; child = child.next) {
      if (child.kind === "element") destroyElement(child)
    }
    return
  }
  destroyPortalsIn(element)
  element.renderable?.destroyRecursively()
}

// Portal containers live under their mount point, outside the native subtree of the element being destroyed.
function destroyPortalsIn(element: SvelteElement): void {
  for (let child = element.firstChild; child; child = child.next) {
    if (child.kind !== "element") continue
    if (child.name === PORTAL) destroyElement(child)
    else destroyPortalsIn(child)
  }
}

export function setText(node: SvelteText | SvelteComment, text: string): void {
  node.data = text
  if (node.kind === "comment") return
  if (node.native) {
    node.native.replace(text, 0)
    return
  }
  const parent = node.parent
  if (parent?.kind === "element" && !isBlank(text)) {
    const role = textRole(parent)
    if (role === "other") throw orphanTextError(text, parent)
  }
}
