// Chaque écran, dans trois modes d'affichage, puis au clavier seul.
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { controlerPages, parcourirAuClavier } from "./a11y.mjs";
import { controlerAnglais } from "./anglais.mjs";

const ACCUEIL = new URL("../../dist/pareto.html", import.meta.url).href, EXEMPLE = `${ACCUEIL}#exemple`;
const onglet = (v: string) => (p: Page) => p.click(`#onglet-${v}`);

const ETATS: Parameters<typeof controlerPages>[0] = {
  "accueil": { url: ACCUEIL },
  "enjeux d'un modèle": { url: ACCUEIL, faire: async (p: Page) => { await p.click("[data-v=achat]"); await p.click(".enjeu details summary"); await p.click("#planb summary"); await p.click("[data-a=planb-creer]"); } },
  "offres": { url: EXEMPLE },
  "offres, carte ouverte et contre-offre": { url: EXEMPLE, faire: async (p: Page) => { if (await p.isVisible("#plier-carte")) await p.click("#plier-carte"); await p.click("#incertitudes"); await p.click("[data-a=demande]"); await p.click("[data-a=case][data-k='0'][data-i='0']"); } },
  "carte en tableau": { url: EXEMPLE, faire: async (p: Page) => { if (await p.isVisible("#plier-carte")) await p.click("#plier-carte"); await p.click("[data-a=vue-carte][data-v=tableau]"); } },
  "l'autre": { url: EXEMPLE, faire: async (p: Page) => { await p.click("[data-a=prefere][data-k='1']"); await p.click("[data-a=suite]"); await onglet("autre")(p); } },
  "plan": { url: EXEMPLE, faire: onglet("plan") },
  "fiabilité": { url: EXEMPLE, faire: onglet("preuves") },
  "menu": { url: EXEMPLE, faire: (p: Page) => p.click("#ouvrir-menu") },
  "offres reçues": { url: EXEMPLE, faire: async (p: Page) => { await p.click("#ouvrir-menu"); await p.click("#menu [data-v=comparer]"); await p.click("[data-a=recues-exemple]"); } },
  "rendez-vous": { url: EXEMPLE, faire: async (p: Page) => { await p.click("[data-a=rdv]"); await p.click("#quitter"); } },
  "page à envoyer": { url: EXEMPLE, faire: (p: Page) => p.click("#panneau [data-a=fiche]") },
  "réponse collée": { url: EXEMPLE, faire: async (p: Page) => { await p.click("#coller-reponse summary"); await p.click("[data-a=prefere][data-k='1']"); } },
  "recherche": { url: EXEMPLE, faire: (p: Page) => p.keyboard.press("ControlOrMeta+k") },
  "page du client": { sansAnglais: true, url: EXEMPLE, faire: async (p: Page) => {
    await p.click("#panneau [data-a=fiche]");
    await p.fill("#envoi-courriel", "moi@example.com"); await p.fill("#envoi-de", "Camille"); await p.fill("#envoi-mot", "Comme convenu."); await p.fill("#envoi-jusquau", "2099-01-31");
    const [d] = await Promise.all([p.waitForEvent("download"), p.click("[data-a=creer-page]")]);
    await p.setContent(readFileSync(await d.path(), "utf8").replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, "")); // axe s'injecte ; la CSP a son propre test
    await p.check("section:nth-child(2) input[name=p]"); await p.click("summary");
  } },
  "affichage et aide": { url: EXEMPLE, faire: (p: Page) => p.click("[data-aide]") },
  "définition": { url: EXEMPLE, faire: (p: Page) => p.click("#panneau .mot") },
};
controlerPages(ETATS);
controlerAnglais(ETATS);

test("au clavier seul : partir d'un métier, régler un enjeu, noter une réaction", async ({ page }) => {
  await page.goto(ACCUEIL);
  await page.keyboard.press("Tab");
  await expect(page.locator(".passer")).toBeFocused();
  await page.focus("[data-v=achat]");
  await page.keyboard.press("Enter");
  await expect(page.locator("#panneau h2")).toBeFocused();
  await page.focus("#e-prix-p");
  const avant = await page.getAttribute("#e-prix-p", "aria-valuetext");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Tab");
  expect(await page.getAttribute("#e-prix-p", "aria-valuetext")).not.toBe(avant);
  await page.focus("#onglet-enjeux");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#onglet-offres")).toBeFocused();
  await page.focus("[data-a=prefere][data-k='0']");
  await page.keyboard.press("Space");
  await page.focus("[data-a=suite]");
  await page.keyboard.press("Enter");
  await expect(page.locator("#panneau h2")).toContainText("Série 2");
});

test("chaque arrêt de la touche Tab est visible, avec un repère", async ({ page }) => {
  await page.goto(EXEMPLE);
  const vus = await parcourirAuClavier(page);
  expect(vus.length).toBeGreaterThan(20);
  expect(vus.filter((z) => !z.visible || !z.repere)).toEqual([]);
});

test("le menu retient le focus, Échap le rend au bouton", async ({ page }) => {
  await page.goto(EXEMPLE);
  await page.click("#ouvrir-menu");
  await expect(page.locator("#titre-menu")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("#ouvrir-menu")).toBeFocused();
});

test("la carte dit la même chose en tableau", async ({ page }) => {
  await page.goto(EXEMPLE);
  if (await page.isVisible("#plier-carte")) await page.click("#plier-carte");
  await page.click("[data-a=vue-carte][data-v=tableau]");
  const offre = page.locator("#tableau-carte tbody tr").first();
  await expect(offre).toContainText("Offre A");
  const prix = await page.locator("table.offres tbody tr:first-child td button").first().innerText();
  await expect(offre.locator("td").nth(2)).toContainText(prix.trim());
  expect(await page.locator("#tableau-carte tbody tr").count()).toBeGreaterThan(5);
});

test("rendez-vous : fermeture possible sans maintenir un appui", async ({ page }) => {
  await page.goto(EXEMPLE);
  await page.click("[data-a=rdv]");
  await page.click("#quitter");
  await page.click("#confirmer");
  await expect(page.locator("#panneau")).toBeVisible();
});
