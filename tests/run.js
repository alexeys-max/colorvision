const fs = require('node:fs');
const path = require('node:path');

const unitDir = path.join(__dirname, 'unit');

async function main() {
  if (!fs.existsSync(unitDir)) return;
  const files = fs.readdirSync(unitDir).filter((f) => f.endsWith('.test.js')).sort();
  for (const f of files) {
    await import('file://' + path.join(unitDir, f));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
