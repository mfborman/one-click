// Turn graded answer sheets into site/contest.json: node tools/contest.mjs <folder with N-agent.json and N-linguist.json> <seed> ...
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const [dir, ...seeds] = process.argv.slice(2);
const grade = (seed, who) => JSON.parse(execFileSync('node', [new URL('../cli.js', import.meta.url).pathname, 'grade', seed, `${dir}/${seed}-${who}.json`], { stdio: ['ignore', 'pipe', 'ignore'] }));
writeFileSync(new URL('../site/contest.json', import.meta.url), JSON.stringify(seeds.map(seed => {
  const a = grade(seed, 'agent'), l = grade(seed, 'linguist');
  return { seed: +seed, of: a.of, agent: { exact: a.exact, sounds: a.sounds }, linguist: { exact: l.exact, sounds: l.sounds }, best: { exact: a.mostOldFashionedLanguage.exact, sounds: a.mostOldFashionedLanguage.sounds },
    words: a.words.map((w, i) => [w.meaning, w.said, w.answer, l.words[i].answer]) };
}), null, 1));
