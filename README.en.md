# PARETO — prepare a negotiation, and find out what matters to the other side

[![CI](https://github.com/Skysaks/Pareto/actions/workflows/ci.yml/badge.svg)](https://github.com/Skysaks/Pareto/actions/workflows/ci.yml)

> Version française : [README.md](README.md). Interface in English and French: the page follows your browser, and the **FR / EN** button switches at any time.

**Open the tool**: [skysaks.github.io/Pareto](https://skysaks.github.io/Pareto/?lang=en) · standalone file: [`dist/pareto.html`](dist/pareto.html), download and open, offline, no account or install.

**[User guide](docs/GUIDE.en.md)** · [Method and validation](docs/METHOD.en.md) · [Changelog](CHANGELOG.md) and [accessibility](docs/ACCESSIBILITE.md) (French)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/captures/index-bureau-en.png">
  <img src="docs/captures/demo-en.webp" alt="PARETO in action: a job picked, three offers, the client's reaction, their estimated priorities, the concession plan" width="100%">
</picture>

<!-- suite -->
Four tools that follow each other, and each work on their own:

| Prepare | Negotiate | Analyse | Accept |
|:--:|:--:|:--:|:--:|
| **PARETO**<br>three offers worth the same to you | [MANDAT](https://github.com/Skysaks/Mandat/blob/main/README.en.md)<br>without exceeding what was authorised | [DÉBRIEF](https://github.com/Skysaks/Debrief/blob/main/README.en.md)<br>what was conceded, with quotes | [RECETTE](https://github.com/Skysaks/Recette/blob/main/README.en.md)<br>the AI agent before trusting it with the exchange |
<!-- /suite -->

> © 2026 Florian Iglesias — All rights reserved. Public for portfolio purposes only: no licence is granted. See [LICENSE](LICENSE).

## What it is for

A negotiation is rarely about price alone. Timing, volume, contract length and payment count too. Conceding what costs you little and matters a lot to them makes both sides better off, provided you know what matters to them.

| When | What PARETO does |
|---|---|
| **The day before** | Turns your goals, limits and plan B into one walk-away number. Prints a preparation sheet. |
| **Several offers received** | Scores them on your criteria, says whether the ranking holds, and what to ask each of them. |
| **Opening** | Suggests three different offers worth the same to you, on a screen, or on a page where the client chooses and replies. |
| **During** | Infers their priorities from their reactions. Says what their counter-offer is worth, and what to ask for in return. |
| **When you must concede** | Gives the order of concessions, and for each likely request, what to ask for in return. |

Eight starting points by job: supplier purchase, client renewal, freelance work, salary, player contract, commercial lease, sponsorship, property sale. Or paste a table from a spreadsheet.

| Comparing offers received | The concession plan |
|---|---|
| ![Three fictional offers ranked, with the move that would change the order](docs/captures/comparer-en.png) | ![Concession plan, from 64 down to 37 points, and what each move is worth](docs/captures/plan-en.png) |

## Start in five minutes

1. **Open [PARETO](https://skysaks.github.io/Pareto/?lang=en)** and pick what you are negotiating.
2. **Replace the amounts**: what you aim for, the worst you accept, what matters.
3. **Describe your plan B**: what you have if you do not sign. The tool derives your reserve from it.
4. **Show the three offers**, or send the page, in French or English. Note which one they prefer.
5. **Propose the next set**: same value for you, better fitted to them.

On a phone, "Add to Home Screen" installs the tool: it then opens without a network.

## What is inside

- **Three equivalent offers** (MESO, *multiple equivalent simultaneous offers*), adjustable cell by cell.
- **An estimate of their priorities**, with its uncertainty, from their choices and counter-offers. Flags contradictions between the two.
- **An answer to a counter-offer**: "accept, provided that…", ready to copy.
- **Comparison of offers received**: suppliers, employers, buyers. Scores on your criteria, broken limits, the one move that would change the order, and a decision sheet for the file.
- **Direct hand-off to the [MANDAT copilot](https://github.com/Skysaks/Mandat)**, with your limits and the chosen offer.
- **A concession plan and exchange rates**: what each move is worth, converted to your main issue ("six months of commitment are worth €3.50 per licence").
- **Mandatory conditions**: "under €21 only for 9,000 units". No offer can forget them.
- **An interactive client page**: they choose, comment and reply by e-mail. No account, no tracking, and nothing of yours: no reserve, priority or computed value. Pasted into the tool, their reply becomes a reaction.
- **"If they ask, ask for"**: the trade to demand for each likely request, with the sentence to say.
- **Files kept in the browser**, saved to reopen or share internally, issue table for spreadsheets.
- **Export to [MANDAT](https://github.com/Skysaks/Mandat)**, which negotiates within these bounds, and to **[DÉBRIEF](https://github.com/Skysaks/Debrief)**, which compares the signed deal with what was possible.

![The client page: three options, the preferred one selected, points to discuss](docs/captures/page-client-en.png)

## What its estimates are worth

> **Simulations, not real negotiations.** The counterparts are programs with known priorities, 1,000 negotiations per profile. Nothing here proves the tool works with a person.

Error is the mean gap per issue between estimated and true priority, in points out of 100. Naive: every issue counts the same.

**What works**

<!-- marche -->
- With a sincere counterpart, the error drops from 13.3 to 11.1 after one reaction and 6.7 after five. The estimate beats the naive one in 95% of cases. An average gain is expected here, since simulator and model share the same assumptions: the size of the gain is the useful information.
- At equal value for me, the best deal is worth 9.9 more points to them after two reactions, out of 13.8 possible. With a dominant priority: 16.2 out of 22.3.
- With irregular satisfaction, which the model does not expect, the error still falls to 7.2.
<!-- /marche -->

**What does not**

<!-- echecs -->
- **Consistent liar.** The tool believes them. Error of 20.9 against 13.3, and 20.9 points lost for the other side. Nothing in the tool detects it, unless their counter-offers tell another story.
- **Always the best price.** Someone who picks on price out of tactics or habit pushes the estimate to 20.2, worse than naive, and to 22.1 if their counter-offers do the same.
- **Near-equal priorities.** The naive guess is already right (5.0), and the tool adds almost nothing: 5.5 after two reactions, 4.8 after five, 5.8 with counter-offers.
- **Random reactions.** The error rises to 14.8. The model widens its uncertainty, but not enough.
- **The "no better than chance" alert misses a lot.** After five reactions it shows for 33% of random counterparts, 4% of sincere ones and 3% of liars.
- **The displayed uncertainty is too narrow when one priority dominates.** The "80%" interval then holds the truth 73% of the time, against 89% in the favourable case.
<!-- /echecs -->

Full tables, detailed computation, and what your own offers reveal about you: [docs/METHOD.en.md](docs/METHOD.en.md).

## For everyone

The **Aa** button sets text up to 145%, spacing, stronger contrast, light or dark, and no animation. Everything works from the keyboard, and the map is also available as a table. CI checks every screen with axe-core, down to 320 px wide.

No real screen reader has been tried yet, so no conformance is claimed. Details (French): [docs/ACCESSIBILITE.md](docs/ACCESSIBILITE.md).

## Limits

- **The numbers are yours.** A badly set reserve or importance gives a precise, wrong result.
- **Independent issues.** Value is additive. Only conditions link two issues.
- **They want the opposite of you** on each issue, unless told otherwise. Getting this wrong clearly degrades the estimate.
- **Their satisfaction moves evenly** between your two bounds. Anything they would want beyond is invisible.
- **Their walk-away level is a guess** until they reject a whole set.
- **Preferring is not accepting.** The tool gives no probability of signing.
- **Your offers talk about you.** Two sets of equivalent offers are almost enough to reveal your priorities to anyone who knows they are equivalent. The client screen never says so; neither should you.
- **The comparison scores what you declared important**, nothing else: neither a bidder's reliability nor its financial health.
- **Template amounts are examples**, not market references. Nothing here is legal or financial advice.
- **Two parties only.**
- **Automated tests run on Chromium** (desktop and emulated mobile); Safari and Firefox are not covered by CI.

## Privacy

Everything is computed in the browser and nothing is sent: the page is not allowed to contact any address. Your files stay in this browser's local storage. On a shared device, save them to a file and delete them from the menu. Continuing in the copilot leaves your limits in that same storage for the time it takes to open the other page, which erases them at once.

Saved files, the issue table, the preparation sheet and the nego/1 export contain your reserve or limits: they are not for the client. Only the client page and its text are. Vulnerability reports: [SECURITY.md](SECURITY.md).

## Development

Node 22 (see `.nvmrc`). No runtime dependency; TypeScript, esbuild and Playwright are for development only.

```bash
npm ci
npm run dev        # http://localhost:5173, rebuilt on every change in src/
npm run build      # src/ → dist/pareto.html (single file, embedded font)
npm run verify     # no external resource, size budget, no personal data
npm test           # types, engine, plan, format, non-leakage, desktop and mobile journeys, accessibility
npm run simuler    # 1,000 negotiations per profile, about an hour on 2 cores
npm run publier    # documentation figures and samples, from the results
```

CI replays everything on each push except the simulations. Modules: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (French). Format shared by the three tools: [docs/FORMAT.md](docs/FORMAT.md) (French).

## Licence

© 2026 Florian Iglesias — All rights reserved ([LICENSE](LICENSE)). The Inter font remains under the SIL Open Font License 1.1 ([docs/licences/](docs/licences/)).
