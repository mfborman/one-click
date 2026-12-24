// Turn graded answer sheets into site/contest.json: node tools/contest.mjs <folder with N-hint.json, N-plain.json and N-linguist.json> <seed> ...
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const [dir, ...seeds] = process.argv.slice(2);
const grade = (seed, who) => JSON.parse(execFileSync('node', [new URL('../cli.js', import.meta.url).pathname, 'grade', seed, `${dir}/${seed}-${who}.json`], { stdio: ['ignore', 'pipe', 'ignore'] }));
writeFileSync(new URL('../site/contest.json', import.meta.url), JSON.stringify(seeds.map(seed => {
  const [hint, plain, linguist] = ['hint', 'plain', 'linguist'].map(who => grade(seed, who)), best = linguist.mostOldFashionedLanguage, score = g => ({ exact: g.exact, sounds: g.sounds });
  return { seed: +seed, of: hint.of, hint: score(hint), plain: score(plain), linguist: score(linguist), best: score(best),
    words: hint.words.map((w, i) => [w.meaning, w.said, w.answer, plain.words[i].answer, linguist.words[i].answer]) };
}), null, 1));
