// Turn graded answer sheets into site/contest.json.
// node tools/contest.mjs <folder> <seed> ...   with N-hint.json, N-hint2.json, N-plain.json, N-plain2.json, N-linguist.json for each seed N
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const [dir, ...seeds] = process.argv.slice(2), short = w => w.replaceAll('ː', '');
const grade = (seed, who) => JSON.parse(execFileSync('node', [new URL('../cli.js', import.meta.url).pathname, 'grade', seed, `${dir}/${seed}-${who}.json`], { stdio: ['ignore', 'pipe', 'ignore'] }));
writeFileSync(new URL('../site/contest.json', import.meta.url), JSON.stringify(seeds.map(seed => {
  const g = Object.fromEntries(['hint', 'hint2', 'plain', 'plain2', 'linguist'].map(who => [who, grade(seed, who)]));
  const score = x => ({ exact: x.exact, nearly: x.words.filter(w => short(w.said) === short(w.answer)).length, sounds: x.sounds }); // nearly: right apart from how long the vowels are
  return { seed: +seed, of: g.hint.of, hint: [score(g.hint), score(g.hint2)], plain: [score(g.plain), score(g.plain2)], linguist: [score(g.linguist)],
    words: g.hint.words.map((w, i) => [w.meaning, w.said, ...['hint', 'hint2', 'plain', 'plain2', 'linguist'].map(k => g[k].words[i].answer)]) };
}), null, 1));
