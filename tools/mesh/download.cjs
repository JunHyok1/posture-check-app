const fs = require('fs'),
  { sha, tree } = require('./mpfb-index.json'),
  crypto = require('crypto');
Promise.all(
  tree.map(async (e) => {
    const name = e.path.split('/').at(-1);
    const url = 'https://raw.githubusercontent.com/makehumancommunity/mpfb2/' + sha + '/' + e.path;
    const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw Error(name + ' HTTP ' + r.status);
    const b = Buffer.from(await r.arrayBuffer());
    if (
      crypto
        .createHash('sha1')
        .update('blob ' + b.length + '\0')
        .update(b)
        .digest('hex') !== e.sha
    )
      throw Error(name + ' incorrect hash');
    fs.writeFileSync(name, b);
    console.log(name, b.length);
  }),
).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
