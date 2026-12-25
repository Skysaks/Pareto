// Ce que l'anglais change au-delà de l'écran : la langue de départ, les fichiers, les nombres saisis.
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { FRANCAIS } from "./anglais.mjs";

const ACCUEIL = new URL("../../dist/pareto.html", import.meta.url).href;
const texte = (html: string) => html.replace(/<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, "\n").split("\n").map((l) => l.trim()).filter(Boolean);

test.describe("navigateur anglais", () => {
  test.use({ locale: "en-US" });
  test("l'outil s'ouvre en anglais, le choix d'une langue tient", async ({ page }) => {
    await page.goto(ACCUEIL);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h2").first()).toContainText("What are you negotiating?");
    await page.click("[data-aide]");
    await page.click("[data-langue=long]");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  });
  test("un modèle arrive en anglais, et ses fichiers aussi", async ({ page }) => {
    await page.goto(ACCUEIL);
    await page.click("[data-v=achat]");
    await expect(page.locator("#e-prix-libelle, [data-c=libelle]").first()).toHaveValue("Unit price");
    await page.click("#onglet-plan");
    const [fiche] = await Promise.all([page.waitForEvent("download"), page.click("[data-a=preparation]")]);
    expect(fiche.suggestedFilename()).toBe("supply-contract-preparation-confidential.html");
    const html = readFileSync(await fiche.path(), "utf8");
    expect(html).toContain('lang="en"');
    expect(texte(html).filter((l) => FRANCAIS.test(l))).toEqual([]);
    await page.click("#ouvrir-menu");
    const [csv] = await Promise.all([page.waitForEvent("download"), page.click("#menu [data-a=tableur]")]);
    const t = readFileSync(await csv.path(), "utf8");
    expect(t).toContain("Issue,Unit,I aim for,I accept down to");
    expect(t).toContain("Unit price,€/unit,18,23,9,0.5");
  });
  test("« 12,000 » vaut douze mille, « 1.5 » un et demi", async ({ page }) => {
    await page.goto(ACCUEIL);
    await page.click("[data-v=achat]");
    const c = page.locator("[data-c=ideal]").nth(1);
    await c.fill("12,000"); await c.press("Enter");
    await expect(page.locator("[data-c=ideal]").nth(1)).toHaveValue("12000");
    const p = page.locator("[data-c=ideal]").first();
    await p.fill("18.5"); await p.press("Enter");
    await expect(page.locator("[data-c=ideal]").first()).toHaveValue("18.5");
  });
});

test("ce qu'une personne a écrit ne change pas de langue", async ({ page }) => {
  await page.goto(`${ACCUEIL}#exemple`);
  await page.click("#onglet-enjeux");
  const n = page.locator("[data-c=libelle]").first();
  await n.fill("Remise du vendredi"); await n.press("Enter");
  await page.locator("[data-langue]").first().evaluate((b: HTMLElement) => b.click());
  await expect(n).toHaveValue("Remise du vendredi");
  await expect(page.locator("[data-c=libelle]").nth(2)).toHaveValue("Commitment");
});
