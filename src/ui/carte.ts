import * as M from "../moteur/index.ts";
import { calme, echelleTexte } from "./affichage.ts";
import { $, nb, x } from "./dom.ts";
import { calcul, etat, modifier, terminerGeste, valeurs } from "./etat.ts";

/**
 * La carte : chaque point est un accord. À droite, il vaut plus pour moi ; en haut, plus pour l'autre.
 * Deux dimensions suffisent : il n'y a que deux intérêts à comparer, la 3D cacherait des points derrière d'autres.
 */
const DUREE = 550;
const G = { g: 34, d: 12, h: 30, b: 40 };
let k = 1; // taille du texte choisie : marges et étiquettes la suivent
/** Fourchettes et hypothèses : utiles, mais pas au premier regard. */
let incertitudes = false;
export function basculerIncertitudes(): boolean { incertitudes = !incertitudes; peindre(); return incertitudes; }
let toile: HTMLCanvasElement;
let calque: SVGSVGElement;
let bulle: HTMLElement;
let L = 0;
let H = 0;
const px = (v: number) => G.g + (v / 100) * (L - G.g - G.d);
const py = (v: number) => H - G.b - (v / 100) * (H - G.h - G.b);

// Vue affichée : elle glisse vers la dernière croyance, ce qui déforme tout le nuage d'un seul mouvement.
let vue: { w: number[]; bande: M.Bande; bas: number; haut: number } | null = null;
let anim = 0;
let dernierEspace: M.Espace | null = null;

export function installerCarte(): void {
  toile = $("#nuage");
  calque = $("#calque");
  bulle = $("#bulle");
  new ResizeObserver(() => { mesurer(); peindre(); }).observe($("#carte"));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", peindre);
  new MutationObserver(peindre).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
  calque.addEventListener("pointerdown", debutGeste);
  calque.addEventListener("pointermove", survol);
  calque.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") montrer(-1); });
}
function mesurer(): void {
  if (!toile.isConnected) return; // mode rendez-vous : la carte est hors de la page
  const r = $("#carte").getBoundingClientRect();
  k = echelleTexte();
  Object.assign(G, { g: 34 * k, d: 12, h: 30 * k, b: 40 * k });
  L = r.width;
  H = r.height;
  const d = Math.min(devicePixelRatio || 1, 2);
  toile.width = L * d;
  toile.height = H * d;
  toile.getContext("2d")!.setTransform(d, 0, 0, d, 0, 0);
  calque.setAttribute("viewBox", `0 0 ${L} ${H}`);
}

export function actualiserCarte(): void {
  cancelAnimationFrame(anim);
  montrer(-1);
  if (!calcul) { vue = null; peindre(); return; }
  const { croyance: c, bande, espace } = calcul;
  const but = { w: c.moyenne, bande, bas: c.limite.bas, haut: c.limite.haut };
  const de = vue;
  const memeForme = de && dernierEspace === espace && de.w.some((v, i) => Math.abs(v - but.w[i]) > 1e-4);
  dernierEspace = espace;
  if (!memeForme || calme()) { vue = but; peindre(); return; }
  const t0 = performance.now();
  const mix = (a: number[], b: number[], k: number) => b.map((v, i) => (a[i] ?? v) + (v - (a[i] ?? v)) * k);
  const pas = () => {
    const t = Math.min(1, (performance.now() - t0) / DUREE);
    const k = 1 - (1 - t) ** 3;
    vue = {
      w: mix(de.w, but.w, k), bas: de.bas + (but.bas - de.bas) * k, haut: de.haut + (but.haut - de.haut) * k,
      bande: { x: bande.x, bas: mix(de.bande.bas, bande.bas, k), milieu: mix(de.bande.milieu, bande.milieu, k), haut: mix(de.bande.haut, bande.haut, k) },
    };
    peindre();
    if (t < 1) anim = requestAnimationFrame(pas);
  };
  anim = requestAnimationFrame(pas);
}

/** Couleur d'encre résolue : le canevas ne comprend pas light-dark(). */
const encreActuelle = () => getComputedStyle(document.body).color;
const yVue = { e: null as M.Espace | null, y: new Float64Array(0) };

function peindre(): void {
  if (!L || !toile.isConnected) return;
  const g = toile.getContext("2d")!;
  g.clearRect(0, 0, L, H);
  if (!calcul || !vue) { calque.innerHTML = ""; return; }
  const e = calcul.espace;
  if (yVue.e !== e) { yVue.e = e; yVue.y = new Float64Array(e.nb); }
  const y = M.valeursAutre(e, vue.w, yVue.y);
  const f = M.frontiere(e.x, y, e.ordre);
  const r = etat.projet.reserve;

  // Accords dominés : en retrait. Sous la réserve : à peine visibles.
  const encre = encreActuelle();
  g.fillStyle = encre;
  const s = L < 480 ? 1.3 : 1.6;
  const dense = Math.min(1, 9000 / e.nb);
  for (const sous of [true, false]) {
    g.globalAlpha = (sous ? 0.07 : 0.24) * (0.45 + 0.55 * dense);
    for (let k = 0; k < e.nb; k++) if (e.x[k] < r === sous) g.fillRect(px(e.x[k]) - s / 2, py(y[k]) - s / 2, s, s);
  }
  // Frontière : trait plein au-dessus de la réserve.
  g.lineJoin = "round";
  g.strokeStyle = encre;
  for (const sous of [true, false]) {
    g.globalAlpha = sous ? 0.25 : 1;
    g.lineWidth = sous ? 1.5 : 2.5;
    g.beginPath();
    f.filter((k, i) => (sous ? e.x[k] < r || (i > 0 && e.x[f[i - 1]] < r) : e.x[k] >= r)).forEach((k) => g.lineTo(px(e.x[k]), py(y[k])));
    g.stroke();
  }
  g.globalAlpha = 1;
  dessinerCalque();
}

function dessinerCalque(): void {
  const { projet: p, lot, reaction } = etat;
  const { bande: b, bas, haut, w } = vue!;
  const e = calcul!.espace;
  const large = L > 520 * k, serre = L < 330 * k; // serré : les étiquettes se marcheraient dessus
  const X0 = px(0);
  const X1 = px(100);
  const Y0 = py(0);
  const Y1 = py(100);
  const i0 = Math.max(0, b.x.findIndex((v) => v >= p.reserve));
  const pts = (l: number[], inverse = false) => { const q = b.x.map((v, i) => `${px(v).toFixed(1)},${py(l[i]).toFixed(1)}`).slice(i0); return (inverse ? q.reverse() : q).join(" "); };
  const cible = Math.max(p.cible, p.reserve + p.ecart / 2);
  const c0 = px(Math.max(p.reserve, cible - p.ecart / 2));
  const c1 = px(Math.min(100, cible + p.ecart / 2));
  const pour = (t: M.Termes) => { const u = e.enjeux.map((j) => M.utilite(j, e.nego.positions[e.autre].utilites[j.id], t[j.id])); return u.reduce((q, v, i) => q + v * w[i], 0); };
  const pointille = calcul!.croyance.limite.informee ? "" : ' stroke-dasharray="3 5"';
  const mil = (bas + haut) / 2;
  const grad = [0, 25, 50, 75, 100];

  const passes = p.tours.flatMap((t) => t.offres.map((o, i) => {
    const v = M.valeurTotale(e.enjeux, e.nego.positions[e.moi], o);
    return `<circle cx="${px(v)}" cy="${py(pour(o))}" r="4" class="passee${t.preferee === i ? " aimee" : ""}"/>`;
  })).join("");

  // Ses contre-offres : un losange, relié d'une série à l'autre. On voit s'il avance vers vous.
  const demandes = [...p.tours.map((t) => t.demande), reaction.demande].filter((o) => !!o).map((o) => ({ X: px(M.valeurTotale(e.enjeux, e.nego.positions[e.moi], o)), Y: py(pour(o)) }));
  const sesDemandes = demandes.length ? `<polyline points="${demandes.map((o) => `${o.X.toFixed(1)},${o.Y.toFixed(1)}`).join(" ")}" class="chemin"/>${demandes.map((o, i) => `<path d="M0-8L8 0L0 8L-8 0Z" transform="translate(${o.X.toFixed(1)},${o.Y.toFixed(1)})" class="demandee${i === demandes.length - 1 ? " derniere" : ""}"/>`).join("")}` : "";

  const offres = lot.map((o, i) => {
    const v = valeurs(o);
    return { i, X: px(v.moi), Y: py(pour(o)), h: py(v.haut), b: py(v.bas) };
  });
  // Les trois offres ont par construction presque la même abscisse : on les étale pour les lire, un filet mène à la vraie place.
  const centre = Math.min(X1 - 44, Math.max(X0 + 44, offres.reduce((q, o) => q + o.X, 0) / (offres.length || 1)));
  const place = offres.map((o) => ({ ...o, D: centre + (o.i - (offres.length - 1) / 2) * 31 }));

  // La bande dit ce qu'on pourrait lui offrir si l'on connaissait ses priorités ; elle rejoint la frontière quand on les apprend.
  const ib = b.x.findIndex((v) => v >= Math.max(p.reserve + 6, 44));
  const flou = incertitudes || calcul!.croyance.limite.informee;
  const etiquette = incertitudes && !serre && ib > 0 && b.haut[ib] - b.bas[ib] > 4
    ? `<text x="${px(b.x[ib]) + 8}" y="${Math.max(Y1 + 34, py(b.haut[ib]) - 8)}" class="legende-carte">${large ? "Possible si vous connaissiez ses priorités" : "Si vous le connaissiez"}</text>` : "";
  calque.innerHTML = `
  <defs><linearGradient id="lim" x1="0" y1="${py(haut)}" x2="0" y2="${py(bas)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--lui)" stop-opacity="0"/><stop offset="1" stop-color="var(--lui)" stop-opacity=".1"/></linearGradient></defs>
  ${grad.map((v) => `<line x1="${X0}" x2="${X1}" y1="${py(v)}" y2="${py(v)}" class="grille"/><text x="${X0 - 7}" y="${py(v) + 4 * k}" text-anchor="end">${v}</text><text x="${px(v)}" y="${Y0 + 17 * k}" text-anchor="middle">${v}</text>`).join("")}
  <rect x="${X0}" y="${Y1}" width="${px(p.reserve) - X0}" height="${Y0 - Y1}" class="hors"/>
  ${flou ? `<rect x="${X0}" y="${py(haut)}" width="${X1 - X0}" height="${Math.max(0, Y0 - py(haut))}" fill="url(#lim)"/>
  <line x1="${X0}" x2="${X1}" y1="${py(mil)}" y2="${py(mil)}" class="limite"${pointille}/>` : ""}
  <rect x="${c0}" y="${Y1}" width="${Math.max(2, c1 - c0)}" height="${Y0 - Y1}" class="cible"/>
  ${incertitudes ? `<polygon points="${pts(b.haut)} ${pts(b.bas, true)}" class="bande"/>` : ""}
  <line x1="${px(p.reserve)}" x2="${px(p.reserve)}" y1="${Y1 - 4}" y2="${Y0}" class="reserve"/>
  ${passes}
  ${sesDemandes}
  ${place.map((o) => `<g>${incertitudes ? `<line x1="${o.D}" x2="${o.D}" y1="${o.h}" y2="${o.b}" class="doute"/>` : ""}<line x1="${o.X}" x2="${o.D}" y1="${o.Y}" y2="${o.Y}" class="rappel"/><circle cx="${o.D}" cy="${o.Y}" r="13" class="offre${reaction.preferee === o.i ? " aimee" : reaction.ecartee === o.i || reaction.aucune ? " ecartee" : ""}"/><text x="${o.D}" y="${o.Y + 5}" text-anchor="middle" class="lettre">${"ABC"[o.i]}</text></g>`).join("")}
  ${flou && !serre ? `<text x="${X1}" y="${py(mil) + 17 * k}" text-anchor="end" class="legende-carte">${calcul!.croyance.limite.informee ? "Sa limite estimée" : large ? "Sa limite, encore inconnue (hypothèse)" : "Sa limite (hypothèse)"}</text>` : ""}
  ${etiquette}
  <text x="${px(100)}" y="${H - 5}" text-anchor="end" class="legende-carte">${serre ? "Pour vous" : "Valeur pour vous"}</text>
  <text x="${2}" y="${13 * k}" class="legende-carte">${serre ? "Pour l'autre" : "Valeur pour l'autre, estimée"}</text>
  <g class="poignee" data-g="reserve" transform="translate(${px(p.reserve)},${Y0})"><rect x="-22" y="-30" width="44" height="52" fill="transparent"/><circle r="8"/></g>
  <text x="${px(p.reserve)}" y="${Y0 + 33 * k}" text-anchor="middle" class="fort moi">Réserve ${nb(p.reserve)}</text>
  <g class="poignee noire" data-g="cible" transform="translate(${(c0 + c1) / 2},${Y1})"><rect x="-22" y="-24" width="44" height="52" fill="transparent"/><circle r="8"/></g>
  <text x="${Math.min((c0 + c1) / 2, X1 - 26)}" y="${Y1 - 14}" text-anchor="middle" class="fort">Visé ${nb(p.cible)}</text>`;
}

// --- Gestes ---
function versX(ev: PointerEvent): number {
  const r = calque.getBoundingClientRect();
  return ((ev.clientX - r.left - G.g) / (L - G.g - G.d)) * 100;
}
function debutGeste(ev: PointerEvent): void {
  const quoi = (ev.target as Element).closest<SVGElement>("[data-g]")?.dataset.g as "reserve" | "cible" | undefined;
  if (!quoi || !calcul) { survol(ev, true); return; }
  ev.preventDefault();
  montrer(-1);
  calque.setPointerCapture(ev.pointerId);
  const bouge = (e: PointerEvent) => {
    const v = Math.round(Math.min(95, Math.max(quoi === "cible" ? etat.projet.reserve : 5, versX(e))));
    if (v !== etat.projet[quoi]) modifier((p) => { p[quoi] = v; if (quoi === "reserve") p.cible = Math.max(p.cible, v); }, { direct: true });
  };
  const fin = () => {
    calque.removeEventListener("pointermove", bouge);
    calque.removeEventListener("pointerup", fin);
    calque.removeEventListener("pointercancel", fin);
    terminerGeste();
  };
  calque.addEventListener("pointermove", bouge);
  calque.addEventListener("pointerup", fin);
  calque.addEventListener("pointercancel", fin);
}

function survol(ev: PointerEvent, touche = false): void {
  if (!calcul || calque.hasPointerCapture(ev.pointerId) || (ev.pointerType !== "mouse" && !touche)) return;
  const r = calque.getBoundingClientRect();
  const mx = ev.clientX - r.left;
  const my = ev.clientY - r.top;
  const { espace: e, y, frontiere } = calcul;
  const d = (k: number) => Math.hypot(px(e.x[k]) - mx, py(y[k]) - my);
  let k = -1;
  let min = touche ? 26 : 16;
  for (const o of etat.lot) { const q = M.trouver(e, o); if (q >= 0 && d(q) < min) { min = d(q); k = q; } }
  if (k < 0) for (const q of frontiere) if (d(q) < min) { min = d(q); k = q; }
  if (k < 0) for (let q = 0; q < e.nb; q++) { const v = d(q); if (v < min) { min = v; k = q; } }
  montrer(k);
}
function montrer(k: number): void {
  if (!bulle) return;
  if (k < 0 || !calcul) { bulle.hidden = true; return; }
  const { espace: e, y, frontiere } = calcul;
  const t = M.termesDe(e, k);
  const v = valeurs(t);
  const i = etat.lot.findIndex((o) => e.enjeux.every((j) => o[j.id] === t[j.id]));
  const statut = i >= 0 ? `Offre ${"ABC"[i]}` : v.moi < etat.projet.reserve ? "Sous votre réserve" : frontiere.includes(k) ? "Un des meilleurs accords" : "Il existe mieux pour vous deux";
  bulle.innerHTML = `<b>${statut}</b><p>Pour vous ${nb(v.moi)}, pour l'autre ${nb(v.autre)} (${nb(v.bas)} à ${nb(v.haut)})</p><dl>${e.enjeux.map((j) => `<div><dt>${x(j.libelle)}</dt><dd>${x(M.ecrire(j, t[j.id]))}</dd></div>`).join("")}</dl>`;
  bulle.hidden = false;
  const X = px(e.x[k]);
  const Y = py(y[k]);
  const { offsetWidth: a, offsetHeight: b } = bulle;
  bulle.style.left = `${Math.max(4, Math.min(L - a - 4, X > L / 2 ? X - a - 18 : X + 18))}px`;
  bulle.style.top = `${Math.max(4, Math.min(H - b - 4, Y - b / 2))}px`;
}
