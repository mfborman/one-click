# Unattested

When linguists write \*wódr̥, the asterisk means nobody ever recorded it: it is a best guess at a word lost thousands of years ago, and it can never be checked.

This is an invented island where it can. One boat lands with one language. For 3,000 years sounds shift, words wear out, peoples move and languages die, and every change is kept on record. Then a second program, the linguist, is shown only the languages still spoken at the end and tries to reconstruct the first one. We compare its answer with the truth.

Open the site:

```bash
python3 -m http.server
```

and go to http://localhost:8000. There is nothing to install or build.

## What is here

| | |
|---|---|
| `engine/sounds.js` | Phonetic segments and 114 sound laws, written as linguists write them (`p t k > b d g / V_V`) and compiled from that text |
| `engine/concepts.js` | 142 meanings: how readily each word is replaced, what it drifts from, what it is built out of |
| `engine/world.js` | The island, its settlement, sound laws and new words spreading town to town, conquest, sickness, inscriptions |
| `engine/linguist.js` | Finds cousins, draws the family tree, infers each branch's sound changes, works out the first words with a probability for every sound |
| `engine/craft.json` | What the linguist learned from 200 other islands before it saw this one, and from 40 more how far to trust itself |
| `engine/silence.js` | The languages that ended without descendants, and what they left behind |
| `engine/voice.js` | A formant speech synthesiser, so a starred word can be heard |
| `site/` | The page, including `notebook.json` (how this was made) and `findings.json` (the experiments) |
| `tools/apprentice.mjs`, then `tools/practice.mjs` | Retrain the linguist |
| `tools/findings.mjs` | Rerun the experiments |

## For agents

It works as an endless supply of historical-linguistics problems with known answers.

```bash
node cli.js puzzle 6002
```

```bash
node cli.js grade 6002 answers.json
```

`puzzle` prints wordlists and the task, with no answers in it. `grade` marks a JSON object of `{"meaning": "word"}` and also scores the most conservative single language, which is the bar to beat. `node cli.js solve 6002` gives the built-in linguist's answers. Any whole number is a new island. On seeds 6002 to 6007, 360 words in all, the built-in linguist gets 43 exactly right, and four rounds of Claude agents working by reasoning alone got between 33 and 116. An honest contestant should not read the engine for the seed it is solving, since the answer can be regenerated from it.

## Check it

```bash
node test.js
```

The sound laws are modelled on changes attested in real languages, but the island is a toy: no grammar, no writing until somebody carves a stone, and rates chosen by hand. The findings are about this simulation. They are suggestive about real reconstruction, not evidence about it.
