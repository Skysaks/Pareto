# User guide

From the first file to the meeting. Allow twenty minutes of thinking for a real negotiation: the tool computes fast, but it cannot decide for you what matters. French version: [GUIDE.md](GUIDE.md).

- [1. Create the file](#1-create-the-file)
- [2. Set the issues](#2-set-the-issues)
- [3. Write your plan B](#3-write-your-plan-b)
- [4. Print the preparation sheet](#4-print-the-preparation-sheet)
- [5. Present three offers](#5-present-three-offers)
- [6. Answer a counter-offer](#6-answer-a-counter-offer)
- [7. Concede in the right order](#7-concede-in-the-right-order)
- [8. After the deal](#8-after-the-deal)
- [Compare offers received](#compare-offers-received)
- [Import a table](#import-a-table)
- [Files: which ones to share](#files-which-ones-to-share)
- [Questions](#questions)

**Language.** The tool opens in English when your browser does not ask for French. The **FR / EN** button in the header switches at any time; on a phone it is in **Aa**. Templates and examples follow the language. What you typed never changes.

## 1. Create the file

The home page asks **"What are you negotiating?"**. Come back to it by touching PARETO, or through the menu. Three ways to start:

- **a job** among eight, with its issues ready. The amounts are examples: replace them all;
- **a table** pasted from Excel or Google Sheets ([format](#import-a-table));
- **a blank page**, one issue at a time.

![Starting points](captures/depart-en.png)

Three to five issues are enough. Below two, there is nothing to trade. Above six, the other side will lose track.

## 2. Set the issues

| Field | The question to ask yourself |
|---|---|
| **I aim for** | What would I be proud to get, and can justify? |
| **I accept down to** | From which value do I refuse, even if everything else is perfect? |
| **Importance** | Moving from my limit to my target *on this issue*: does it matter, compared with the others? |

Judge importance over the whole distance. "Price matters more than timing" means nothing. "Going from €44 to €62 matters more than going from 8 weeks to 2" does.

**Trade-offs.** "If I grant a price below €21, then I get at least 9,000 units." Once written, the rule applies to every offer, and to MANDAT.

**Do they want the same thing as me?** An early start date sometimes suits both. Say so in "Fine settings": otherwise the tool assumes the opposite, and misreads their priorities.

## 3. Write your plan B

In the **Issues** tab, "My plan B: what I have without this deal". A competitor, another client, keeping things as they are: describe it with the same issues. The tool scores it out of 100 and offers to set your reserve on it.

This is the most useful setting. A reserve below your plan B would make you sign something worse than what you already have. A reserve above it would make you refuse a better deal.

No plan B? It is the first thing to build, before the meeting.

## 4. Print the preparation sheet

**Plan** tab, "Preparation sheet to print". It gathers your limits, your plan B, the three offers, the order of concessions, the value of each move and the questions to ask. It is confidential: reread it in the corridor, do not leave it on the table.

## 5. Present three offers

**Offers** tab. All three are worth the same to you, within a few points. Tap a cell to adjust it; "Rebalance" restores the equivalence.

- **Face to face**: "Show to the client" replaces the screen with three options and no private data. They touch the one they prefer. A long press brings you back; a short one asks for confirmation.
- **Remotely**: "Page to send", where they can reply, or "Copy the text". In English or French.

Ask: "Which one suits you best, and which one least?" Record both answers. Ask why, too: their reason is worth more than any computation.

**Never say that the offers are worth the same to you.** That would hand over your priorities.

Then "Propose the next round": three new offers, at the same level for you, adjusted to what they showed.

### The client page

![The client page, with the preferred option selected](captures/page-client-en.png)

"Page to send" asks, without requiring anything, for your name, your e-mail, an expiry date and a word. It creates a file to attach to your message. The client ticks the option they prefer, the one that suits them least and the points to discuss, then **"Reply by e-mail"** opens their mail app with the answer written.

When it arrives, use **"Paste their written reply"** under your offers: their choices are recorded on their own. The last line, such as `[ref. X7K2 B>A ?3]`, says which round it is about; a reply to old offers is refused instead of being misread.

- The page does not tell you whether they opened it. That is deliberate: you will have nothing to hide from them.
- Some company mail systems block `.html` attachments. In that case, use "Copy the text", or share your screen.
- Their reply is not a signature. It says where to go next.

## 6. Answer a counter-offer

"They propose something else": set their requests with the sliders. PARETO says at once what it is **worth to you**, whether it **respects your trade-offs**, and what to ask for in return: **"Accept, provided you get…"**, with a copy button.

It also sharpens the estimate of their priorities. If their requests tell a different story from their choices, the **Other side** tab says so and lets you decide which to trust.

## 7. Concede in the right order

![The concession plan](captures/plan-en.png)

The **Plan** tab gives up to four steps, from your target to your reserve. Each move is smaller than the last: that is what signals a limit. No step takes back what an earlier one gave.

The **exchange rates** convert each move to your main issue. If "six months of commitment" are worth €3.50 per licence, you know at once that trading them for €2 is good business.

### If they ask, ask for

![For each likely request, what to require in return](captures/repliques-en.png)

For each issue, PARETO imagines a clear request and looks for what you must obtain in return to stay at the same level, within one point. Among possible trades it keeps the one that costs the other side least, according to the current estimate. "Copy" gives the sentence, condition first.

If "nothing makes up for it", the answer is no, or a deliberate gesture. One rule: state the condition before the move. "If you commit to 24 months, I can go down to €55."

**In writing**: "Continue in the copilot" passes your limits to [MANDAT](https://github.com/Skysaks/Mandat). You paste each message received, it writes the reply without ever going past them.

## 8. After the deal

Export the file in nego/1 format, then open it in [DÉBRIEF](https://github.com/Skysaks/Debrief) with the transcript or the e-mails. You will see whether a better agreement existed, and when it was lost.

## Compare offers received

![Three fictional offers compared](captures/comparer-en.png)

Three suppliers, two employers, four buyers: menu, **"Compare offers received"**.

1. **Set your issues before opening the offers.** Otherwise you adjust your criteria to your favourite without noticing.
2. **Paste a table**: names in the first row, then one row per issue. Or type them in.
3. **Read the title.** It says who comes first, or that the gap is too thin to decide.

| What you see | What it means |
|---|---|
| **46 to 57** | Something is missing. The score will land between the two depending on the answer: ask. |
| **First in 98% of cases** | The ranking redone 2,000 times, shifting the importance of each criterion by about a third. Below 70%, do not decide on the score. |
| **Exceeds your limit** | The offer is ruled out, however well scored. Either it moves, or your limit was not one. |
| **Any one of these moves puts this offer first** | The smallest effort that would be enough, issue by issue. |

**"Decision sheet"** produces the full table with weights, limits and scores, to keep on file. Telling one bidder what another offers, with figures, may be forbidden by a tender or a confidentiality agreement. Public procurement has its own scoring rules: this tool does not replace them.

## Import a table

Pasted from a spreadsheet, or opened as CSV. One row per issue, twelve at most:

| Issue | Unit | I aim for | I accept down to | Importance (0 to 10) | Rounding | Options |
|---|---|---|---|---|---|---|
| Price | € | 18 | 23 | 9 | 0.5 | |
| Delivery | days | 7 | 21 | 6 | | |
| Warranty | | | | 4 | | 3 years \| 2 years \| 1 year |

Options go from the favourite to the least good. Rounding is optional. Separators: tab, semicolon, comma. Numbers can be written "1,200.50" or "1 200,50".

## Files: which ones to share

| File | Contains your reserve or limits | For |
|---|---|---|
| Page to send, copied text | no | the client |
| PARETO file (`.json`) | **yes** | you, your team |
| Table of issues (`.csv`) | **yes**, your limits | you, your team |
| Preparation sheet (`.html`) | **yes** | you |
| Comparison (`.html`, `.csv`) | **yes**, and everyone's offers | your team |
| nego/1 export (`confidential`) | **yes** | MANDAT, DÉBRIEF |

## Questions

**Does my data go anywhere?** No. The page is not allowed to contact any address, and works without a network.

**Where are my files?** In this browser's storage. Clearing browsing data erases them: save the important ones to a file.

**Why three offers and not one?** A single offer calls for a yes, a no or a discount. Three call for a choice, and the choice is informative.

**"Show uncertainty" displays huge bars.** That is normal before the first reaction: the tool knows nothing about them yet. They narrow with each answer.

**What if they lie?** A consistent lie cannot be detected. The tool believes it, as you would. Check against what they do, not only what they say.

**Faster?** Cmd or Ctrl + K opens the search: a few letters are enough to change tab, record a reaction, create the client page or find a file.
