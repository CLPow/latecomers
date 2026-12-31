import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';

const runs = [
  ['landlords', ['20', 'mixed']],
  ['mean-meme-card-club', []],
  ['tunnel-traitors', ['20', 'mixed']],
  ['meowltdown', ['20', 'mixed']],
  ['deal-rush', ['20']],
  ['undercover', ['2']],
  ['draw-and-guess', ['2']],
  ['number-bomb', ['2']],
  ['truth-or-dare', ['2']],
  ['mind-meld', ['2']],
  ['werewolf', ['2']],
  ['mahjong', ['400']],
  ['mahjong', [], 'cup'],
  ['mahjong', [], 'rules'],
  ['one-left', ['2', '2,4,10,20']],
  ['look-busy', ['2']],
  ['lift-panic', ['2']],
  ['one-more-step', ['2']],
  ['who-buys-tea', ['2']],
  ['snap-bell', ['2']],
  ['noise-mimic', ['2']],
  ['crazy-court', ['2']],
  ['draw-and-pass', ['2']],
  ['made-up-facts', ['2']],
  ['fine-tuning', ['5']],
  ['know-it-all', ['4']],
  ['loaded-favours', ['4']],
  ['lanterns-out', ['2']],
  ['black-ledger', ['10']],
  ['big-two', ['2']],
  ['big-two', ['1'], 'floor'],
  ['red-eye', ['1']],
  ['red-eye', ['2'], 'rush'],
  ['cellar-list', ['2']],
  ['wild-heart', ['1']],
  ['wild-heart', ['1'], 'floor'],
  ['velvet-case', ['1']],
];
const only = process.argv.slice(2);
const queue = runs.filter(([g]) => !only.length || only.includes(g));
let bad = 0;
const run = ([g, args, file = 'sim']) => new Promise((done) => {
  const t = Date.now();
  let out = '';
  const c = spawn(process.execPath, [`tests/${file}.js`, ...args], { cwd: g });
  c.stdout.on('data', (d) => { out += d; });
  c.stderr.on('data', (d) => { out += d; });
  c.on('close', (code) => {
    if (code !== 0) bad++;
    console.log(`\n=== ${g} ${file} ${code === 0 ? 'ok' : 'FAILED'} ${((Date.now() - t) / 1000).toFixed(1)}s\n${out.trimEnd()}`);
    done();
  });
});
const worker = async () => { while (queue.length) await run(queue.shift()); };
await Promise.all(Array.from({ length: Math.max(1, Math.min(6, availableParallelism() - 2)) }, worker));
process.exit(bad ? 1 : 0);
