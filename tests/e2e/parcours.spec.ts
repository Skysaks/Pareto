// Parcours détaillés : non-fuite, fichiers, cas limites, gestes. Fichier construit, ouvert depuis le disque, réseau coupé.
import { expect, test, type Page } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifier } from "../../src/moteur/index.ts";

const PAGE = `${new URL("../../dist/pareto.html", import.meta.url).href}#exemple`;
const dossier = mkdtempSync(join(tmpdir(), "pareto-"));
test.skip(({ isMobile }) => isMobile, "chaque parcours fixe lui-même son écran");

function essai(nom: string, taille: [number, number], f: (p: Page) => Promise<void>, mobile = false) {
  test(nom, async ({ browser }) => {
    const c = await browser.newContext({ viewport: { width: taille[0], height: taille[1] }, isMobile: mobile, hasTouch: mobile, acceptDownloads: true });
    await c.setOffline(true);
    const p = await c.newPage();
    const erreurs: string[] = [];
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") erreurs.push(m.text()); });
    p.on("request", (r) => { if (!/^(file|blob|data):/.test(r.url())) erreurs.push(`requête réseau : ${r.url()}`); });
    await p.goto(PAGE);
    await p.waitForSelector("table.offres");
    await f(p);
    assert.deepEqual(erreurs, [], nom);
    await c.close();
  });
}
const lettres = (p: Page) => p.locator(".pastille").count();
const onglet = (p: Page, v: string) => p.click(`#onglet-${v}`);
const exemple = async (p: Page, v: string) => { await p.click("[data-a=accueil]"); await p.click(v === "vierge" ? "[data-a=vierge]" : `[data-a=exemple][data-v=${v}]`); };
const pasDeDebord = async (p: Page) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "débordement horizontal");
const telecharge = async (p: Page, a: string) => {
  if (a === "fiche") { await p.click("#panneau [data-a=fiche]"); a = "creer-page"; }
  if (["mandat", "enregistrer", "tableur"].includes(a) && !(await p.isVisible("#menu"))) await p.click("#ouvrir-menu");
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("mandat enregistrer tableur".split(" ").includes(a) ? `#menu [data-a=${a}]` : a === "creer-page" ? "[data-a=creer-page]" : `#panneau [data-a=${a}]`)]);
  const f = join(dossier, d.suggestedFilename());
  await d.saveAs(f);
  return { nom: d.suggestedFilename(), texte: readFileSync(f, "utf8"), f };
};

essai("trois offres dès l'ouverture, puis en un clic pour chaque exemple", [1440, 900], async (p) => {
  for (const k of ["saas", "recrutement", "prestation"]) {
    await exemple(p, k);
    assert.equal(await lettres(p), 3);
    assert.equal(await p.locator("table.offres tbody tr").count(), 5);
  }
});

essai("réaction, série suivante, déduction, annulation", [1440, 900], async (p) => {
  const avant = await p.locator("table.offres tbody").innerText();
  await p.click("[data-a=prefere][data-k='1']");
  await p.click("[data-a=ecarte][data-k='1']"); // la même offre ne peut pas être les deux
  assert.equal(await p.getAttribute("[data-a=prefere][data-k='1']", "aria-pressed"), "false");
  await p.click("[data-a=prefere][data-k='2']");
  await p.click("[data-a=suite]");
  assert.match(await p.locator("#panneau h2").innerText(), /Série 2/);
  assert.notEqual(await p.locator("table.offres tbody").innerText(), avant);
  await onglet(p, "autre");
  assert.match(await p.locator(".liste").innerText(), /préfère C, écarte B/);
  await p.click("[data-a=oter-serie]");
  assert.match(await p.locator("#panneau h2").innerText(), /ne savez encore rien/);
  for (let i = 0; i < 12 && await p.isEnabled("#annuler"); i++) await p.click("#annuler");
  await onglet(p, "offres");
  assert.equal(await p.locator("table.offres tbody").innerText(), avant);
});

essai("contre-offre : saisie, contradiction signalée, lecture choisie, export et retrait", [390, 844], async (p) => {
  const regler = (i: number, v: number) => p.$eval(`#demande-${i}`, (e: HTMLInputElement, x) => {
    e.value = String(x);
    e.dispatchEvent(new Event("input", { bubbles: true }));
    e.dispatchEvent(new Event("change", { bubbles: true }));
  }, v);
  for (let t = 0; t < 4; t++) {
    // Il choisit toujours le prix le plus bas, mais demande un prix élevé contre une mise en service rapide.
    const prix = await p.$$eval("table.offres tbody tr:first-child td button", (l) => l.map((b) => parseFloat(b.textContent!.replace(",", "."))));
    await p.click(`[data-a=prefere][data-k='${prix.indexOf(Math.min(...prix))}']`);
    const pire = prix.indexOf(Math.max(...prix));
    if (pire !== prix.indexOf(Math.min(...prix))) await p.click(`[data-a=ecarte][data-k='${pire}']`);
    await p.click("[data-a=demande]");
    for (const [i, v] of [14 - t, 1, 4, 0, 0].entries()) await regler(i, v);
    assert.match(await p.locator(".demande").innerText(), /Vaut \d+ pour vous/);
    await pasDeDebord(p);
    await p.click("[data-a=suite]");
  }
  const m = JSON.parse((await telecharge(p, "mandat")).texte);
  assert.deepEqual(verifier(m), []);
  assert.equal(m.coups.filter((c: { partie: string; type: string }) => c.partie === "autre" && c.type === "offre").length, 4);
  await onglet(p, "autre");
  assert.match(await p.locator(".contradiction").innerText(), /ne racontent pas la même histoire/);
  const avant = await p.locator(".poids").innerText();
  await p.click("[data-a=croire][data-v=demandes]");
  assert.notEqual(await p.locator(".poids").innerText(), avant);
  assert.match(await p.locator("#panneau h2").innerText(), /mise en service/);
  await pasDeDebord(p);
  while (await p.locator("[data-a=oter-serie]").count()) await p.locator("[data-a=oter-serie]").first().click();
  assert.equal(await p.locator(".contradiction").count(), 0);
}, true);

essai("mode rendez-vous : aucune trace privée dans la page, le choix du client revient", [1024, 768], async (p) => {
  await p.click("[data-a=rdv]");
  const html = await p.evaluate(() => document.title + document.body.outerHTML.replace(/<script[\s\S]*?<\/script>/g, ""));
  for (const mot of ["réserve", "priorit", "pareto", "poids", "Pour vous", "estimé", "se valent", "visé", "calque", "--v"]) assert.ok(!html.toLowerCase().includes(mot.toLowerCase()), `fuite : ${mot}`);
  assert.equal(await p.locator("#app").count(), 0);
  await p.click("#rdv [data-k='1']");
  await p.click("#quitter"); // un toucher bref ne ferme pas
  assert.equal(await p.locator("#rdv").count(), 1);
  await p.hover("#quitter");
  await p.mouse.down();
  await p.waitForTimeout(900);
  await p.mouse.up();
  assert.equal(await p.locator("#rdv").count(), 0);
  assert.equal(await p.getAttribute("[data-a=prefere][data-k='1']", "aria-pressed"), "true");
});

essai("mode rendez-vous : même écran, au bit près, avec d'autres réserve et priorités", [1024, 768], async (p) => {
  const ecran = async () => {
    await p.click("[data-a=rdv]");
    const h = await p.locator("#rdv").innerHTML();
    await p.focus("#quitter");
    await p.keyboard.down("Enter");
    await p.waitForTimeout(900);
    await p.keyboard.up("Enter");
    return h;
  };
  const a = await ecran();
  // On change tout ce qui est privé en gardant les offres affichées.
  await p.evaluate(() => {
    const e = JSON.parse(localStorage.getItem("pareto/v1")!);
    e.projet.reserve = 51; e.projet.cible = 80; e.projet.ecart = 9;
    e.projet.enjeux.forEach((x: { priorite: number }, i: number) => { x.priorite = 10 - 2 * i; });
    localStorage.setItem("pareto/v1", JSON.stringify(e));
  });
  await p.reload();
  assert.equal(await ecran(), a);
});

essai("fichiers : client sans fuite, mandat conforme, réimport identique", [1440, 900], async (p) => {
  await p.click("[data-a=prefere][data-k='0']");
  await p.click("[data-a=suite]");
  const client = await telecharge(p, "fiche");
  assert.ok(!/r[ée]serve|priorit|poids|pareto|nego\/1|se valent/i.test(client.texte));
  const m = await telecharge(p, "mandat");
  assert.match(m.nom, /confidentiel/);
  const d = JSON.parse(m.texte);
  assert.deepEqual(verifier(d), []);
  assert.equal(d.coups.length, 3);
  await p.setInputFiles("#fichier", m.f);
  await p.waitForFunction(() => document.querySelector("#toast")?.textContent?.includes("ouverte"));
  assert.equal(await lettres(p), 3);
  const casse = join(dossier, "casse.json");
  writeFileSync(casse, "{\"schema\":\"nego/9\"}");
  await p.setInputFiles("#fichier", casse);
  await p.waitForFunction(() => document.querySelector("#toast")?.textContent?.includes("nego/1"));
});

essai("partir de zéro : deux enjeux ajoutés, trois offres", [390, 844], async (p) => {
  await exemple(p, "vierge");
  await p.click("[data-a=ajouter][data-v=Prix]");
  await p.click("[data-a=ajouter][data-v=Durée]");
  await p.click("[data-a=ajouter][data-v=choix]");
  await onglet(p, "offres");
  assert.equal(await lettres(p), 3);
  await pasDeDebord(p);
}, true);

essai("ajuster une offre, être prévenu du déséquilibre, rééquilibrer", [390, 844], async (p) => {
  await p.click("[data-a=case][data-k='0'][data-i='0']");
  for (let i = 0; i < 8; i++) if (await p.isEnabled("[data-a=moins]")) await p.click("[data-a=moins]");
  assert.match(await p.locator("#panneau").innerText(), /ne se valent plus/);
  await p.click("[data-a=regenerer]");
  assert.ok(!/ne se valent plus/.test(await p.locator("#panneau").innerText()));
}, true);

essai("glisser la réserve et la cible sur la carte", [1440, 900], async (p) => {
  for (const [g, dx] of [["reserve", 90], ["cible", 60]] as const) {
    const b = (await p.locator(`[data-g=${g}] circle`).boundingBox())!;
    const avant = await p.locator("#calque .fort").allTextContents();
    await p.mouse.move(b.x + 8, b.y + 8);
    await p.mouse.down();
    await p.mouse.move(b.x + 8 + dx, b.y + 8, { steps: 8 });
    await p.mouse.up();
    assert.notDeepEqual(await p.locator("#calque .fort").allTextContents(), avant);
  }
  assert.equal(await lettres(p), 3);
});

essai("pire cas : textes très longs, HTML hostile, petit écran, tous les onglets", [360, 640], async (p) => {
  const long = "Responsabilitécontractuelleininterrompue".repeat(1) + "<img src=x onerror=alert(1)>";
  await onglet(p, "enjeux");
  await p.fill("#titre", long + " " + long);
  await p.locator("#titre").blur();
  await p.fill("#e-prix-nom", long);
  await p.locator("#e-prix-nom").blur();
  await p.fill("#e-paiement-o0", "Virementàsoixantejoursfindemoislequinze");
  await p.locator("#e-paiement-o0").blur();
  await p.fill("#e-prix-ideal", "1 250 000,5");
  await p.locator("#e-prix-ideal").blur();
  for (const v of ["offres", "enjeux", "autre", "plan", "preuves"]) { await onglet(p, v); await pasDeDebord(p); }
  assert.equal(await p.locator("#app img").count(), 0);
  await onglet(p, "offres");
  assert.equal(await lettres(p), 3);
  await p.click("[data-a=rdv]");
  await pasDeDebord(p);
  assert.equal(await p.locator("img").count(), 0);
}, true);

essai("saisie vide ou absurde : un message, jamais une page cassée", [1440, 900], async (p) => {
  await onglet(p, "enjeux");
  await p.fill("#e-prix-ideal", "abc");
  await p.locator("#e-prix-ideal").blur();
  assert.match(await p.locator("#panneau").innerText(), /idéal et une limite/);
  await onglet(p, "offres");
  assert.match(await p.locator("#panneau").innerText(), /Compléter les enjeux/);
  await p.click("#annuler");
  assert.equal(await lettres(p), 3);
});

essai("clavier : curseur, retour à l'état après rechargement", [1440, 900], async (p) => {
  await p.focus("#cible");
  for (let i = 0; i < 5; i++) await p.keyboard.press("ArrowRight");
  await p.locator("#cible").blur();
  assert.match(await p.locator("#calque").innerHTML(), /Visé 69/);
  await p.reload();
  await p.waitForSelector("table.offres");
  assert.match(await p.locator("#calque").innerHTML(), /Visé 69/);
});

essai("modèle métier, plan B, réserve déduite, fiche de préparation", [1440, 900], async (p) => {
  await p.click("[data-a=accueil]");
  assert.equal(await p.locator("[data-a=modele]").count(), 8);
  await p.click("[data-a=modele][data-v=achat]");
  await p.click("#planb summary");
  await p.click("[data-a=planb-creer]");
  await p.selectOption("#pb-0", { index: 0 });
  const v = await p.getAttribute("[data-a=planb-reserve]", "data-v");
  await p.click("[data-a=planb-reserve]");
  assert.equal(await p.inputValue("#reserve"), v);
  await onglet(p, "plan");
  assert.ok(await p.locator(".paliers li").count() >= 2);
  const f = await telecharge(p, "preparation");
  assert.match(f.nom, /confidentielle/);
  assert.ok(!f.texte.includes("<script") && f.texte.includes(`<b>${v}</b>`));
});

essai("coller un tableau : les offres arrivent aussitôt ; il ressort en CSV", [390, 844], async (p) => {
  await p.click("[data-a=accueil]");
  await p.click("#coller summary");
  await p.fill("#tableau", "Prix ; € ; 18 ; 23 ; 9 ; 0,5\nLivraison ; jours ; 7 ; 21 ; 6 ; 2\nGarantie ; ; ; ; 4 ; ; 3 ans | 2 ans | 1 an");
  await p.locator("#tableau").blur();
  await p.waitForSelector("table.offres");
  assert.equal(await lettres(p), 3);
  const f = await telecharge(p, "tableur");
  assert.match(f.texte, /Prix;€;18;23;9;0,5/);
  await exemple(p, "saas");
  await p.setInputFiles("#fichier", f.f);
  await p.waitForFunction(() => document.querySelectorAll("table.offres tbody tr").length === 3);
}, true);

essai("dossiers : gardés, retrouvés après rechargement, enregistrés, rouverts, supprimés", [1440, 900], async (p) => {
  await p.click("[data-a=prefere][data-k='1']");
  await p.click("[data-a=suite]");
  await p.click("#ouvrir-menu");
  await p.click("[data-a=garder]");
  const f = await telecharge(p, "enregistrer");
  await exemple(p, "recrutement");
  await p.reload(); // un exemple intact ne se rouvre pas : on revient à l'accueil, où le dossier attend
  await p.click("#panneau [data-a=reprendre]");
  assert.match(await p.locator("#panneau h2").innerText(), /Série 2/);
  await p.click("#ouvrir-menu");
  await p.click("[data-a=effacer]");
  assert.equal(await p.locator("[data-a=reprendre]").count(), 0);
  await p.keyboard.press("Escape");
  await p.setInputFiles("#fichier", f.f);
  await p.waitForFunction(() => /Série 2/.test(document.querySelector("#panneau h2")?.textContent ?? ""));
});

essai("sa contre-offre appelle une condition, prête à copier", [390, 844], async (p) => {
  await p.click("[data-a=demande]");
  for (const [i, v] of [[0, "0"], [1, "0"]] as const) await p.locator(`#demande-${i}`).fill(v);
  const l = p.locator(".demande .liste li");
  assert.ok(await l.count() >= 1);
  assert.match(await l.first().innerText(), /→/);
  await pasDeDebord(p);
}, true);

essai("client anglophone : page en anglais", [1440, 900], async (p) => {
  await p.click("[data-a=langue][data-v=en]");
  const f = await telecharge(p, "fiche");
  assert.match(f.texte, /<html lang="en">/);
  await p.click("[data-a=rdv]");
  assert.match(await p.locator("#rdv").innerText(), /Which one suits you best/);
});

essai("page du client : il choisit, sa réponse revient dans l'outil, une réponse d'une autre série est refusée", [1440, 900], async (p) => {
  await p.click("#panneau [data-a=fiche]");
  await p.fill("#envoi-courriel", "moi@");
  await p.click("[data-a=creer-page]");
  await expect(p.locator("#envoi-alerte")).toContainText("incomplète");
  await p.fill("#envoi-courriel", "moi@example.com");
  await p.fill("#envoi-de", "Camille");
  await p.fill("#envoi-mot", "Comme convenu au téléphone.");
  await p.fill("#envoi-jusquau", "2020-01-31");
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("[data-a=creer-page]")]);
  const f = join(dossier, "client-interactif.html");
  await dl.saveAs(f);

  const c = await p.context().newPage(), erreurs: string[] = [];
  c.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); }); // une violation de CSP s'écrit ici
  c.on("pageerror", (e) => erreurs.push(e.message));
  await c.goto(`file://${f}`);
  await expect(c.locator("header")).toContainText("Valable jusqu'au 31 janvier 2020");
  await expect(c.locator("#passee")).toBeVisible();
  await c.click("#copier");
  await expect(c.locator("#dit")).toContainText("Choisissez d'abord une formule");
  await c.check("section:nth-child(2) input[name=p]");
  await c.check("section:nth-child(1) input[name=m]");
  await c.check("input[name=d] >> nth=1");
  await c.fill("#mot", "Budget validé en février.");
  await c.click("summary");
  const reponse = await c.locator("#apercu").innerText();
  expect(reponse).toMatch(/Je préfère la formule B\.[\s\S]*Budget validé[\s\S]*\[réf\. [2-9A-Z]{4} B>A \?2\]$/);
  await expect(c.locator("#mail")).toBeVisible();
  assert.deepEqual(erreurs, []);
  await c.close();

  const coller = async (t: string) => { if (!(await p.isVisible("#reponse-client"))) await p.click("#coller-reponse summary"); await p.fill("#reponse-client", t); await p.press("#reponse-client", "Tab"); };
  await coller("La B me va bien.");
  await expect(p.locator("#toast")).toContainText("Pas de référence");
  await coller(`Bonjour,\n> ${reponse.replace(/\n/g, "\n> ")}`);
  await expect(p.locator("#toast")).toContainText("il préfère l'offre B");
  await expect(p.locator("[data-a=prefere][data-k='1']")).toHaveAttribute("aria-pressed", "true");
  await expect(p.locator("[data-a=ecarte][data-k='0']")).toHaveAttribute("aria-pressed", "true");
  await expect(p.locator("#panneau")).toContainText("Il veut parler de");
  await p.click("[data-a=suite]");
  await coller(reponse);
  await expect(p.locator("#toast")).toContainText("série 1, déjà passée");
});

essai("page du client sans programme : lisible, sans bouton mort", [1440, 900], async (p) => {
  const f = await telecharge(p, "fiche"), c = await p.context().browser()!.newContext({ javaScriptEnabled: false }), q = await c.newPage();
  await q.goto(`file://${f.f}`);
  await expect(q.locator("section")).toHaveCount(3);
  await expect(q.locator("button:visible, input:visible")).toHaveCount(0);
  await c.close();
});

essai("répliques : dans le plan, et dans la fiche à imprimer", [1440, 900], async (p) => {
  await onglet(p, "plan");
  const l = p.locator(".repliques li");
  expect(await l.count()).toBeGreaterThan(2);
  await expect(l.first()).toContainText("→");
  const f = await telecharge(p, "preparation");
  assert.match(f.texte, /S'il demande, demandez/);
});

essai("Ctrl + K : aller à un onglet, noter une réaction, muet pendant un rendez-vous", [1440, 900], async (p) => {
  await p.keyboard.press("ControlOrMeta+k");
  await p.keyboard.type("prefere b");
  await p.keyboard.press("Enter");
  await expect(p.locator("[data-a=prefere][data-k='1']")).toHaveAttribute("aria-pressed", "true");
  await p.click("[data-palette]");
  await p.keyboard.type("concessions");
  await p.keyboard.press("Enter");
  await expect(p.locator("#panneau h2")).toContainText("céder");
  await onglet(p, "offres");
  await p.keyboard.press("ControlOrMeta+k");
  await p.keyboard.type("montrer");
  await p.keyboard.press("Enter");
  await expect(p.locator("#rdv")).toBeVisible();
  await p.keyboard.press("ControlOrMeta+k");
  await expect(p.locator("#palette")).toHaveCount(0);
});

test("comparer des offres reçues, puis négocier avec l'une d'elles", async ({ page }) => {
  await page.goto(PAGE);
  await page.click("#ouvrir-menu");
  await page.click("[data-a=nouveau]");
  await page.click("[data-a=modele][data-v=achat]");
  await page.click("#ouvrir-menu");
  await page.click("#menu [data-v=comparer]");
  await page.fill("#recues", "Enjeu;Atelier Nord;Mécanor\nPrix unitaire;18;25\nVolume garanti;5000;5000\nDélai de paiement;60;60\nDélai de livraison;10;7\nGarantie;24;36");
  await page.locator("#recues").blur();
  await expect(page.locator("#panneau h2")).toContainText("Atelier Nord est la seule à respecter vos limites");
  await page.fill("#r-1-0", "18,5");
  await page.press("#r-1-0", "Enter");
  await expect(page.locator("#panneau h2")).not.toContainText("seule");
  await expect(page.locator(".classement > li")).toHaveCount(2);
  const attente = page.waitForEvent("download");
  await page.click("[data-a=comparatif]");
  expect((await attente).suggestedFilename()).toContain("comparatif-confidentiel");
});

test("en ligne : le copilote reçoit le mandat et l'offre choisie, DÉBRIEF renvoie des enjeux", async ({ page }) => {
  const html = readFileSync(new URL("../../dist/pareto.html", import.meta.url), "utf8");
  await page.route("https://skysaks.github.io/**", (r) => r.fulfill({ contentType: "text/html", body: html }));
  await page.goto("https://skysaks.github.io/Pareto/#exemple");
  await page.click("[data-a=copilote]");
  await page.waitForURL("https://skysaks.github.io/Mandat/copilote.html");
  const recu = await page.evaluate(() => JSON.parse(localStorage.getItem("passage/1")!));
  expect(recu.pour).toBe("mandat");
  expect(recu.contenu.nego.schema).toBe("nego/1");
  expect(page.url()).not.toContain("#");
  await page.evaluate(() => localStorage.setItem("passage/1", JSON.stringify({ pour: "pareto", le: Date.now(), contenu: { titre: "Orvane", role: "acheteur", tableau: "Enjeu;Unité;Je vise;J'accepte jusqu'à;Importance\nPrix;€;18;23;5\nDélai;jours;7;21;5" } })));
  await page.goto("https://skysaks.github.io/Pareto/");
  await expect(page.locator("#panneau h2").first()).toContainText("Ce que vous négociez");
  await expect(page.locator("#panneau input[data-a=titre]")).toHaveValue("Orvane");
});

test("un champ vidé, puis annuler deux fois : la page tient", async ({ page }) => {
  const erreurs: string[] = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  await page.goto(PAGE);
  await page.click("#onglet-enjeux");
  const c = page.locator("[data-c=ideal]").first();
  await c.fill(""); await c.press("Enter");
  await page.locator("[data-c=libelle]").first().fill("Loyer"); await page.keyboard.press("Enter");
  await page.click("#annuler");
  await expect(page.locator("[data-c=ideal]").first()).toHaveValue("");
  await page.click("#annuler");
  await expect(page.locator("[data-c=ideal]").first()).not.toHaveValue("");
  expect(erreurs).toEqual([]);
});
