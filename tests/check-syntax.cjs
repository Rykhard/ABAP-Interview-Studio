const fs = require('node:fs');
const {spawnSync} = require('node:child_process');
const vm = require('node:vm');

const sources = ['src', 'scripts', 'server', 'functions/api'].flatMap(directory =>
  fs.readdirSync(directory, {recursive: true}).filter(name => /\.[cm]?js$/.test(name)).map(name => `${directory}/${name}`));
for (const source of sources) {
  const result = spawnSync(process.execPath, ['--check', source], {stdio: 'inherit'});
  if (result.status !== 0) process.exit(1);
}
// Check both compiled locale branches, including source-expression translations.
for (const filename of ['START_HERE.html', 'coding.html', 'interview.html', '404.html', 'privacy.html']) {
  const html = fs.readFileSync('public/' + filename, 'utf8');
  for (const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (!match[1].includes('application/json')) new vm.Script(match[2], {filename});
  }
}
console.log('Source and generated JavaScript syntax passed.');
