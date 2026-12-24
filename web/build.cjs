const fs = require('node:fs'),
  path = require('node:path'),
  esbuild = require('esbuild');
process.chdir(__dirname);
const alias = Object.fromEntries(
  [
    'react-native-svg',
    'react-native',
    'react-native-safe-area-context',
    '@react-native-async-storage/async-storage',
    'expo-font',
    '@expo-google-fonts/noto-sans-kr',
    'expo-linear-gradient',
  ].map((k) => [k, path.resolve('host.jsx')]),
);
const js = esbuild.buildSync({
  stdin: {
    contents:
      "import React from 'react';import{createRoot}from'react-dom/client';import App from '../App.js';createRoot(document.getElementById('app')).render(<App/>);",
    resolveDir: __dirname,
    loader: 'jsx',
  },
  resolveExtensions: ['.web.jsx', '.web.js', '.jsx', '.js', '.mjs', '.json'],
  bundle: true,
  minify: true,
  loader: { '.js': 'jsx', '.png': 'dataurl', '.jpg': 'dataurl' },
  write: false,
  nodePaths: [path.resolve('node_modules')],
  define: { 'process.env.NODE_ENV': '"production"' },
  alias,
}).outputFiles[0].text;
const licenses =
  fs.readFileSync('../MEDIAPIPE-LICENSE.txt', 'utf8') +
  '\n' +
  fs.readFileSync('../THREE-LICENSE.txt', 'utf8') +
  '\n' +
  ['react', 'react-dom', 'scheduler']
    .map((name) => fs.readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
    .join('\n');
const pack = (f) => fs.readFileSync('node_modules/@mediapipe/tasks-vision/' + f).toString('base64');
const mp = JSON.stringify({
  api: pack('vision_bundle.mjs'),
  loader: pack('wasm/vision_wasm_internal.js'),
  wasm: pack('wasm/vision_wasm_internal.wasm'),
  model: fs.readFileSync('pose_full.task').toString('base64'),
});
const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>자세 체크</title><style>
@font-face{font-family:NotoLocal;src:local("Noto Sans KR"),local("Noto Sans KR Regular");font-weight:100 900}
*{box-sizing:border-box;margin:0;border:0 solid;padding:0;scrollbar-width:none;-webkit-user-select:none;user-select:none}input{user-select:text;-webkit-user-select:text}
body{background:#f6f8fc;font-family:NotoLocal,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#0f1b33;display:grid;place-items:center;height:100dvh}
div,button{display:flex;flex-direction:column;position:relative;flex-shrink:0;min-width:0}
button{font:inherit;color:inherit;cursor:pointer;background:transparent;align-items:stretch;touch-action:manipulation}
button:active{opacity:.66}button:focus-visible{outline:2px solid #2563ff;outline-offset:-2px}
span{white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}
img{position:relative;min-width:0;flex-shrink:0}
#app{height:min(844px,100dvh);width:min(390px,100vw);overflow:hidden;background:white;border-radius:32px;box-shadow:0 0 0 1px #e6eaf2,0 14px 64px #1832640a}
@keyframes scan{from{transform:translateY(-64px)}to{transform:translateY(405px)}}
@media(max-width:520px){#app{width:100vw;height:100dvh;border-radius:0}}
</style></head><body><div id="app"></div><script type="application/json" id="mp-offline">${mp}</script><script>${js.replaceAll('</body>', '<\\/body>').replaceAll('</script', '<\\/script')}</script><!--${licenses}--></body></html>`;
fs.mkdirSync('../dist', { recursive: true });
fs.writeFileSync('../dist/index.html', html);
