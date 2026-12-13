const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');

function findPython() {
  for (const bin of process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python']) {
    const check = spawnSync(bin, ['--version'], { stdio: 'ignore' });
    if (check.status === 0) return bin;
  }
  throw new Error('Python 3 interpreter not found in PATH');
}

const py = findPython();
const env = { ...process.env, PYTHONUTF8: '1' };

const suites = [
  [py, ['tests/cro_home_regression.py']],
  [py, ['tests/links_regression.py']],
  [py, ['tests/anchors_regression.py']],
  [py, ['tests/seo_local_regression.py']],
  [py, ['tests/integration_regression.py']],
  [process.execPath, ['tests/product_cart_regression.js']],
  [process.execPath, ['tests/combo_configurator_regression.js']],
  [process.execPath, ['tests/redirect_regression.js']]
];

for (const [cmd, args] of suites) {
  const res = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', env });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
}
