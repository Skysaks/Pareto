import { echapper as x, ficheClient, pageClient, type Enjeu, type FicheClient, type Termes } from "../moteur/index.ts";

/**
 * Mode rendez-vous. L'application privée est retirée de la page, pas masquée :
 * rien de confidentiel ne reste dans le document pendant qu'on montre l'écran.
 */
export function ouvrirRdv(titre: string, enjeux: Enjeu[], offres: Termes[], fin: (choix: number | null) => void): void {
  const f: FicheClient = ficheClient(titre, enjeux, offres);
  const prive = [...document.body.childNodes];
  const titrePage = document.title;
  const haut = scrollY;
  let choix: number | null = null;

  const r = document.createElement("div");
  r.id = "rdv";
  r.innerHTML = `<header><h1>${x(f.titre)}</h1><p>${f.offres.length > 1 ? "Plusieurs formules possibles. Laquelle vous convient le mieux ?" : "Notre proposition."}</p></header>
  <main>${f.offres.map((o, i) => `<button data-k="${i}" aria-pressed="false"><h2>Formule ${o.lettre}</h2><span>${x(o.accroche)}</span>${o.lignes.map((l) => `<div><i>${x(l.libelle)}</i><b>${x(l.valeur)}</b></div>`).join("")}</button>`).join("")}</main>
  <footer><button id="quitter">Maintenir pour fermer</button></footer>`;
  r.querySelector("main")!.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-k]");
    if (!b) return;
    const k = Number(b.dataset.k);
    choix = choix === k ? null : k;
    r.querySelectorAll<HTMLElement>("[data-k]").forEach((q) => q.setAttribute("aria-pressed", String(Number(q.dataset.k) === choix)));
  });

  const fermer = () => {
    document.body.replaceChildren(...prive);
    document.title = titrePage;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    scrollTo(0, haut);
    fin(choix);
  };
  // Un appui long : le client ne revient pas à l'écran privé en touchant par mégarde.
  const q = r.querySelector<HTMLElement>("#quitter")!;
  let t = 0;
  const debut = () => { clearTimeout(t); q.classList.add("tenu"); t = window.setTimeout(fermer, 700); };
  const relache = () => { clearTimeout(t); q.classList.remove("tenu"); };
  q.addEventListener("pointerdown", debut);
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) q.addEventListener(ev, relache);
  q.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) debut(); });
  q.addEventListener("keyup", relache);
  q.addEventListener("contextmenu", (e) => e.preventDefault());

  document.body.replaceChildren(r);
  document.title = f.titre;
  scrollTo(0, 0);
  void document.documentElement.requestFullscreen?.().catch(() => {});
}

export const fichierClient = (titre: string, enjeux: Enjeu[], offres: Termes[]) => pageClient(ficheClient(titre, enjeux, offres));
export function texteClient(titre: string, enjeux: Enjeu[], offres: Termes[]): string {
  const f = ficheClient(titre, enjeux, offres);
  return [f.titre, ...f.offres.map((o) => [`Formule ${o.lettre} (${o.accroche})`, ...o.lignes.map((l) => `- ${l.libelle} : ${l.valeur}`)].join("\n"))].join("\n\n");
}
