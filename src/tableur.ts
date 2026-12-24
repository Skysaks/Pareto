import { optionsPermises, type EnjeuSaisi } from "./projet.ts";

/**
 * Enjeux ↔ tableau. Coller depuis Excel, Numbers ou Google Sheets, ou ouvrir un CSV.
 * Colonnes, dans l'ordre : enjeu, unité, je vise, j'accepte jusqu'à, importance (0 à 10), arrondi, options (de la préférée à la moins bonne, séparées par « | »).
 */
const TITRES = ["Enjeu", "Unité", "Je vise", "J'accepte jusqu'à", "Importance (0 à 10)", "Arrondi", "Options"];
const MAX = 12;

/** Découpe en respectant les guillemets, y compris les retours à la ligne qu'ils contiennent. */
export function decouper(texte: string): string[][] {
  const propre = texte.replace(/^\uFEFF/, "");
  const tete = propre.split(/\r?\n/).find((l) => l.trim()) ?? "";
  const sep = [";", "\t", ","].map((s) => [s, tete.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const lignes: string[][] = [[""]];
  let cite = false;
  for (let i = 0; i < propre.length; i++) {
    const c = propre[i];
    const l = lignes[lignes.length - 1];
    if (cite) {
      if (c === '"' && propre[i + 1] === '"') { l[l.length - 1] += '"'; i++; } else if (c === '"') cite = false; else l[l.length - 1] += c;
    } else if (c === '"' && l[l.length - 1].trim() === "") { cite = true; l[l.length - 1] = ""; }
    else if (c === sep) l.push("");
    else if (c === "\n") lignes.push([""]);
    else if (c !== "\r") l[l.length - 1] += c;
  }
  return lignes.map((l) => l.map((c) => c.trim())).filter((l) => l.some(Boolean));
}

/** « 12 500,50 », « 9.000 » et « 1,200.5 » : des groupes de trois chiffres exacts sont des milliers, sinon le dernier signe est la décimale. */
export const lireNombre = (s = ""): number => {
  const t = s.replace(/[\s\u00a0\u202f€$£%]/g, "");
  if (t === "") return NaN;
  if (/^-?\d{1,3}([.,])\d{3}(\1\d{3})*$/.test(t)) return Number(t.replace(/[.,]/g, ""));
  return Number(t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, ""));
};

export function lireTableau(texte: string): EnjeuSaisi[] {
  const lignes = decouper(texte);
  if (lignes[0] && /^(enjeu|issue|nom|crit[eè]re)/i.test(lignes[0][0])) lignes.shift();
  if (!lignes.length) throw new Error("Tableau vide.");
  if (lignes.length > MAX) throw new Error(`Trop d'enjeux : ${lignes.length}, pour ${MAX} au plus.`);
  return lignes.map((l, i): EnjeuSaisi => {
    const [libelle, unite = "", vise, limite, importance, pas, options = ""] = l;
    const noms = options.split("|").map((o) => o.trim()).filter(Boolean);
    const p = lireNombre(importance);
    const base = { id: `enjeu${i + 1}`, libelle: libelle.slice(0, 60) || `Enjeu ${i + 1}`, priorite: Number.isFinite(p) ? Math.min(10, Math.max(0, p)) : 5, courbe: "regulier" as const, autreVeut: "inverse" as const };
    if (noms.length) {
      if (noms.length < 2) throw new Error(`Ligne ${i + 1}, « ${base.libelle} » : il faut au moins deux options.`);
      return { ...base, type: "choix", unite: "", ideal: 0, limite: 0, pas: 0, options: noms.map((nom) => ({ nom: nom.slice(0, 60), exclue: false })) };
    }
    const [ideal, borne] = [lireNombre(vise), lireNombre(limite)];
    if (!Number.isFinite(ideal) || !Number.isFinite(borne)) throw new Error(`Ligne ${i + 1}, « ${base.libelle} » : il manque un nombre dans « je vise » ou « j'accepte jusqu'à ».`);
    const a = lireNombre(pas);
    return { ...base, type: "nombre", unite: unite.slice(0, 30), ideal, limite: borne, pas: Number.isFinite(a) && a > 0 ? a : 0, options: [] };
  });
}

/** Une cellule qui commence par = + - @ serait exécutée comme une formule par le tableur : on la désamorce. */
export const celluleCsv = (v: string | number): string => {
  const s = typeof v === "number" ? String(v).replace(".", ",") : /^[=+\-@\t]/.test(v) ? `'${v}` : v;
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function ecrireTableau(enjeux: EnjeuSaisi[]): string {
  const l = enjeux.map((e) => (e.type === "choix" ? [e.libelle, "", "", "", e.priorite, "", optionsPermises(e).join(" | ")] : [e.libelle, e.unite, e.ideal, e.limite, e.priorite, e.pas || "", ""]));
  return "\uFEFF" + [TITRES, ...l].map((r) => r.map(celluleCsv).join(";")).join("\r\n") + "\r\n";
}
