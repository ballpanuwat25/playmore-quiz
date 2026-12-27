// node build.cjs : packs src/, fonts/ and ../characters/svg into one self-contained index.html.
// One file, because some viewers (the Claude app's browser, chat previews) skip separate script files,
// and because embedded pictures keep "save image" working when the page is opened from disk.
const fs = require('fs'), path = require('path');
const { TYPES } = require('./src/data.js');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const svg = f => 'data:image/svg+xml,' + read(f).replace(/\s+/g, ' ')
  .replace(/"/g, "'").replace(/[%#<>&?{}|\\^`[\]]/g, encodeURIComponent);

const art = { logo: svg('img/logo.svg'), bottle: svg('img/bottle.svg') };
for (const t of TYPES) art[t.id] = svg(`../characters/svg/${t.file}.svg`);

const css = read('src/style.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) =>
  `url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, f)).toString('base64')})`);
const code = { 'data.js': read('src/data.js'), 'characters.js': `const ART = ${JSON.stringify(art)};`, 'app.js': read('src/app.js') };

const page = read('src/page.html')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`)
  .replace('href="img/bottle.svg"', () => `href="${art.bottle}"`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => {
    if (code[f].includes('</script')) throw Error(`${f} contains a closing script tag`);
    return `<script>\n${code[f]}\n</script>`;
  });
if (/(src|href)="(?!data:|\$)[^"]+\.(js|css|svg|woff2)"/.test(page)) throw Error('something is still loaded from a separate file');
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
console.log(`index.html ${Math.round(page.length / 1024)} KB`);
