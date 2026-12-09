const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const dir = path.resolve(__dirname, '..', 'src', 'assets', 'tabbar');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));

for (const f of files) {
  const svg = fs.readFileSync(path.join(dir, f), 'utf8');
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 81 }, background: 'transparent' });
  const pngData = resvg.render().asPng();
  const out = path.join(dir, f.replace(/\.svg$/, '.png'));
  fs.writeFileSync(out, pngData);
  console.log('生成', path.basename(out), pngData.length, 'bytes');
}
