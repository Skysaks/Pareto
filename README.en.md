# PARETO — three offers worth the same to you, different to them

[![CI](https://github.com/Skysaks/Pareto/actions/workflows/ci.yml/badge.svg)](https://github.com/Skysaks/Pareto/actions/workflows/ci.yml)

> Version française : [README.md](README.md). The interface is in French.

**Demo**: [skysaks.github.io/Pareto](https://skysaks.github.io/Pareto/) · standalone file: [`dist/pareto.html`](dist/pareto.html) (download and open, offline, no install).

![PARETO on desktop: the deal map, three offers and their uncertainty](docs/captures/index-bureau.png)

> © 2026 Florian Iglesias — All rights reserved. Public for portfolio purposes only: no licence is granted. See [LICENSE](LICENSE).

## The problem

Most negotiation calculators reason about one price: my limit, yours, the zone in between. Real negotiations also cover timing, volume, contract length and payment. Conceding what costs me little and matters a lot to the other side creates value, provided I know what matters to them.

PARETO applies MESO (*multiple equivalent simultaneous offers*): put several offers of equal value to you on the table at once. The other side picks, and the pick tells you about their priorities.

## Try it

Three fictional examples are filled in: SaaS subscription, hiring, services. Three offers appear as soon as it opens.

1. **Enjeux** (issues): what you aim for, the worst you accept, what matters.
2. **Offres** (offers): three ready proposals, adjustable cell by cell.
3. **Montrer au client** (show the client): a screen with no private data. They tap their favourite.
4. **Il propose autre chose ?** (their counter-offer): note it down. It sharpens the estimate and is checked against their choices.
5. **Proposer la suite** (next set): same level for you, better fitted to them.

![The client-facing screen](docs/captures/rendez-vous.png)

## Method

**Value of a deal.** A weighted sum, `V = Σ weightᵢ × utilityᵢ`, from 0 (all my limits) to 100 (all my ideals). Importance is set on the full swing, for example "from €44 to €62", because a weight means nothing without the range it measures.

**Possible deals.** The engine enumerates the combinations allowed by my limits and my conditions, up to 30,000. Beyond that it coarsens the finest issue.

**Pareto frontier.** A deal is dominated if another is at least as good for both and better for one. One sort, one sweep, checked against an all-pairs comparison.

**Three offers.** Among deals at the target value (within the allowed spread) and above my reserve, the engine looks for the trio most likely to contain a good offer for the other side, whose choice teaches the most, and that does not put me at my limit everywhere. Any two offers differ on at least two issues, each by a quarter of its range. Each offer is, under at least one plausible hypothesis about them, within 2 points of the best deal at that level.

**Bayesian inference.** 8,000 hypotheses about the other side: priorities (highly contrasted, any, or near-equal, in equal shares), sharpness of choice, share of random replies, walk-away level. Each reaction reweights them with a logit choice model:

`P(prefers k) = (1 − h) × exp(U_k / t) / Σ exp(U_j / t) + h / 3`

The random share `h` is estimated too, so contradictory reactions widen the uncertainty instead of creating false certainty. "None of these" informs their walk-away level.

**Counter-offers.** What the other side asks for is evidence too. PARETO compares their request with about sixty other deals that would cost me roughly as much: why that one? Same choice model, assumed half as sharp.

**Contradictions.** Their choices and their requests are explained together, then separately. If two unrelated sets of priorities explain everything better than one (at least twice as well), PARETO flags it and lets you decide what to trust: everything, their choices, or their requests.

**The map.** Two dimensions, on purpose: there are only two interests to compare, and 3D would hide points behind others. The orange band shows what would be possible if I knew their priorities. It closes in on the frontier as I learn them.

## Validation

> **Simulations, not real negotiations.** The counterparts are programs with known priorities. Nothing here proves the tool works with a person.

Mean error per issue on priorities, in points out of 100. Lower is better. Naive: every issue counts the same.

<!-- erreurs -->
| Simulated counterpart | Naive | 1 | 2 | 3 | 5 reactions | Beats naive at 5 |
|---|--:|--:|--:|--:|--:|--:|
| Sincere, varied priorities | 13.3 | 11.1 | 9.1 | 7.9 | 6.7 | 95% |
| Sincere, one dominant priority | 18.8 | 16.1 | 13.2 | 11.3 | 9.1 | 99% |
| Sincere, near-equal priorities | 5.0 | 5.5 | 5.5 | 5.2 | 4.8 | 56% |
| Uneven satisfaction (model is wrong) | 13.0 | 11.2 | 9.3 | 8.3 | 7.2 | 92% |
| One issue misread (model is wrong) | 13.1 | 12.1 | 11.2 | 10.6 | 10.1 | 68% |
| Hesitant, 1 reply in 3 random | 13.3 | 12.6 | 11.8 | 11.3 | 10.6 | 75% |
| Purely random | 13.3 | 14.0 | 14.6 | 14.7 | 14.8 | 34% |
| Always picks the best price | 13.3 | 14.1 | 15.8 | 17.7 | 20.2 | 14% |
| Consistent liar | 13.3 | 16.1 | 18.3 | 19.6 | 20.9 | 1% |
<!-- /erreurs -->

What the other side gains, at equal value for me, compared with the naive computation:

<!-- gains -->
| Simulated counterpart | 1 | 2 | 3 | 5 reactions | Maximum possible |
|---|--:|--:|--:|--:|--:|
| Sincere, varied priorities | +6.9 | +9.9 | +11.0 | +12.2 | +13.8 |
| Sincere, near-equal priorities | −0.1 | +0.5 | +1.0 | +1.5 | +2.5 |
| Hesitant, 1 reply in 3 random | +2.1 | +4.2 | +5.3 | +7.1 | +13.8 |
| Consistent liar | −10.1 | −15.2 | −18.6 | −20.9 | +13.8 |
<!-- /gains -->

### What counter-offers change

Same error measure. Each round, the counterpart reacts to the three offers, then makes a request of their own.

<!-- contre -->
| Simulated counterpart | Choices, 2 rounds | + counter-offers, 2 rounds | Choices, 5 rounds | + counter-offers, 5 rounds | Contradiction flagged, 3 / 5 rounds |
|---|--:|--:|--:|--:|--:|
| Sincere, varied priorities | 9.1 | 6.9 | 6.7 | 5.6 | 2% / 7% |
| Sincere, one dominant priority | 13.2 | 9.4 | 9.1 | 6.5 | 2% / 6% |
| Sincere, near-equal priorities | 5.5 | 5.6 | 4.8 | 5.8 | 7% / 15% |
| Uneven satisfaction (model is wrong) | 9.3 | 7.3 | 7.2 | 6.0 | 4% / 10% |
| One issue misread (model is wrong) | 11.2 | 8.9 | 10.1 | 8.3 | 20% / 28% |
| Hesitant, 1 reply in 3 random | 11.8 | 9.2 | 10.6 | 7.2 | 17% / 28% |
| Purely random | 14.6 | 14.6 | 14.8 | 14.6 | 16% / 17% |
| Always picks the best price | 15.8 | 18.4 | 20.2 | 22.1 | 1% / 2% |
| Consistent liar | 18.3 | 21.5 | 20.9 | 24.6 | 4% / 7% |
| Lies in choices only | 18.3 | 14.0 | 20.9 | 13.9 | 80% / 95% |
<!-- /contre -->

<!-- contre-lecture -->
- With a sincere counterpart, counter-offers bring the error from 9.1 to 6.9 after two rounds.
- Someone who hides their priorities when choosing but asks for what they really want is flagged 95% of the time after five rounds, against 7% false alarms with a sincere one.
- **A liar who lies the same way in both is still invisible** (7%), and more evidence makes it worse: error of 24.6 against 20.9 without counter-offers. No computation can tell a consistent lie from different priorities.
<!-- /contre-lecture -->

### What works

<!-- marche -->
- With a sincere counterpart, the error drops from 13.3 to 11.1 after one reaction and 6.7 after five. The estimate beats the naive one in 95% of cases. An average gain is expected here, since simulator and model share the same assumptions: the size of the gain is the useful information.
- At equal value for me, the best deal is worth 9.9 more points to them after two reactions, out of 13.8 possible. With a dominant priority: 16.2 out of 22.3.
- With irregular satisfaction, which the model does not expect, the error still falls to 7.2.
<!-- /marche -->

### What does not

<!-- echecs -->
- **Consistent liar.** The tool believes them. Error of 20.9 against 13.3, and 20.9 points lost for the other side. Nothing in the tool detects it, unless their counter-offers tell another story.
- **Always the best price.** Someone who picks on price out of tactics or habit pushes the estimate to 20.2, worse than naive, and to 22.1 if their counter-offers do the same.
- **Near-equal priorities.** The naive guess is already right (5.0), and the tool adds almost nothing: 5.5 after two reactions, 4.8 after five, 5.8 with counter-offers.
- **Random reactions.** The error rises to 14.8. The model widens its uncertainty, but not enough.
- **The "no better than chance" alert misses a lot.** After five reactions it shows for 33% of random counterparts, 4% of sincere ones and 3% of liars.
- **The displayed uncertainty is too narrow when one priority dominates.** The "80%" interval then holds the truth 73% of the time, against 89% in the favourable case.
<!-- /echecs -->

## Your offers also talk about you

Meeting mode removes the reserve, priorities and computed values from the document. The test is strict: changing every private setting while keeping the same offers produces a **byte-identical** client file.

One leak remains that no code can close. Equivalent offers reveal their author's priorities to anyone who knows they are equivalent. Worst simulated case, where the other side also knows my bounds:

<!-- fuite -->
| Allowed spread | Naive | 1 set | 2 sets | 3 sets | Top priority found, 1 / 2 sets |
|---|--:|--:|--:|--:|--:|
| 2 points | 9.9 | 9.2 | 1.7 | 0.7 | 48% / 95% |
| 4 points | 9.9 | 9.2 | 2.5 | 1.1 | 50% / 94% |
| 8 points | 9.9 | 9.2 | 3.8 | 2.0 | 54% / 93% |
<!-- /fuite -->

<!-- fuite-lecture -->
With a 4-point spread, one set reveals little: the error stays close to naive, even though the top priority is found 50% of the time against 20% by chance. Two sets are almost enough to reveal everything.
<!-- /fuite-lecture -->

Hence two rules: the client screen never says the offers are equivalent, and the app repeats the warning from the second set on. A wider spread reduces the leak without removing it.

## Assumptions and limits

- **Independent issues.** Value is additive. Only conditions ("if monthly payment, then 24 months minimum") link two issues.
- **They want the opposite of me** on each issue, unless told otherwise. Getting this wrong clearly degrades the estimate.
- **Their satisfaction moves evenly** between my two bounds. Anything they would want beyond is invisible.
- **The frontier is an estimate.** It depends on their assumed priorities and moves with each reaction.
- **Their walk-away level is a guess** until they reject a whole set.
- **Preferring is not accepting.** The tool gives no probability of signing.
- **Two parties only**, and no legal or financial advice.
- **Automated tests run on Chromium** (desktop and emulated mobile); Safari and Firefox are not covered by CI.
- **On a shared device**, your input stays in the browser's local storage. The long press that closes meeting mode prevents slips, not curiosity.

Experiments with human negotiators exist on the MESO method itself: Leonardelli, Gu, McRuer, Medvec and Galinsky, "Multiple equivalent simultaneous offers (MESOs) reduce the negotiator dilemma", *Organizational Behavior and Human Decision Processes*, 152, 2019. They do not cover this tool.

## nego/1 format

PARETO reads and writes the format shared with MANDAT and DÉBRIEF, with no added key. MANDAT's mandate check accepted all three samples and derives the same number of permitted deals as PARETO. Points the format leaves open, and how they are read: [docs/FORMAT.md](docs/FORMAT.md) (French). The export contains the reserve, so its file name says `confidentiel`.

## Build and test

Node 22 (see `.nvmrc`). No runtime dependency; TypeScript, esbuild and Playwright are for development only.

```bash
npm ci
npm run dev        # http://localhost:5173, rebuilt on every change in src/
npm run build      # src/ → dist/pareto.html (single file, embedded font)
npm run verify     # no external resource, size budget, no personal data
npm test           # types, engine, format, non-leakage, desktop and mobile journeys
npm run simuler    # 1,000 negotiations per profile, about an hour on 2 cores
npm run publier    # README figures and samples, from the results
```

CI replays everything on each push except the simulations. Modules and computations: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (French).

## Security and privacy

Everything is computed in the browser and nothing is sent. The sample situations are fictional. Vulnerability reports: [SECURITY.md](SECURITY.md).

## Licence

© 2026 Florian Iglesias — All rights reserved ([LICENSE](LICENSE)). The Inter font remains under the SIL Open Font License 1.1 ([docs/licences/](docs/licences/)).
