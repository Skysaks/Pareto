import { echapper } from "../moteur/client.ts";

export { echapper as x };
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;

/** Met à jour `cible` d'après `html` en ne touchant qu'à ce qui change. Le champ en cours de saisie est laissé tranquille. */
export function rendre(cible: Element, html: string): void {
  const t = document.createElement("template");
  t.innerHTML = html;
  fusion(cible, t.content);
}

function fusion(a: Node, b: Node): void {
  const vieux = [...a.childNodes];
  const neufs = [...b.childNodes];
  neufs.forEach((n, i) => {
    const v = vieux[i];
    if (!v) a.appendChild(n);
    else if (v.nodeType !== n.nodeType || v.nodeName !== n.nodeName || (v as Element).id !== (n as Element).id) a.replaceChild(n, v);
    else if (v.nodeType === Node.TEXT_NODE) { if (v.nodeValue !== n.nodeValue) v.nodeValue = n.nodeValue; }
    else if (v instanceof Element && n instanceof Element) { attributs(v, n); fusion(v, n); }
  });
  for (const v of vieux.slice(neufs.length)) a.removeChild(v);
}

function attributs(v: Element, n: Element): void {
  for (const { name } of [...v.attributes]) if (!n.hasAttribute(name) && !(name === "open" && v instanceof HTMLDetailsElement)) v.removeAttribute(name);
  for (const { name, value } of [...n.attributes]) if (v.getAttribute(name) !== value) v.setAttribute(name, value);
  if (v instanceof HTMLInputElement && v !== document.activeElement) {
    v.value = n.getAttribute("value") ?? "";
    v.checked = n.hasAttribute("checked");
  }
  if (v instanceof HTMLSelectElement) {
    const o = [...(n as HTMLSelectElement).options].findIndex((q) => q.hasAttribute("selected"));
    queueMicrotask(() => { if (o >= 0) v.selectedIndex = o; });
  }
}

/** Un champ laissé vide n'a pas de nombre : on le dit au lieu de casser la page. */
export const nb = (v: number, d = 0) => !Number.isFinite(v) ? "?" : v.toLocaleString("fr-FR", { maximumFractionDigits: d });
