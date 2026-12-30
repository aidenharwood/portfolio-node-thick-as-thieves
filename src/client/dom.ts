export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

type Props = Partial<{ id: string; className: string; type: string; value: string; maxLength: number; placeholder: string; disabled: boolean; checked: boolean; onclick: () => void }>
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | string = {}, ...children: (Node | string | null)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  Object.assign(node, typeof props === 'string' ? { className: props } : props)
  node.append(...children.filter((c) => c !== null))
  return node
}

/** For drawings made of numbers and fixed colours. Never pass it anything a player typed. */
export function svg(viewBox: string, inner: string, className = ''): SVGSVGElement {
  const holder = document.createElement('div')
  holder.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" class="${className}" aria-hidden="true">${inner}</svg>`
  return holder.firstElementChild as SVGSVGElement
}
