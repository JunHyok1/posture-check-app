import { threeBundle, glb, humanAsset } from './threeBundle';
export const viewerHtml = (future = false) => `<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:system-ui,'Malgun Gothic',sans-serif;color:#1a2439;font-size:12px}
body{background:radial-gradient(ellipse at 48% 39%,white 20%,#f4f6fa 100%)}
button{display:grid;place-items:center;cursor:pointer;background:white;color:inherit;border:0;font:inherit;font-weight:600;transition:color .18s,background .18s}
button:active{background:#eef4ff}
button:focus-visible{outline:2px solid #2563ff}
#studio{position:absolute;inset:0}
#studio canvas{width:100%;height:100%;display:block;cursor:grab;touch-action:none}
#studio canvas:active{cursor:grabbing}
#tools,#views,#info{box-shadow:0 3px 13px #33476c12,0 0 0 1px #16295408;background:#fff;position:absolute}
#tools{z-index:2;top:12px;right:12px;border-radius:14px;overflow:hidden}
#tools button{height:38px;width:38px}
#tools button+button{border-top:1px solid #edf0f5}
svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#views{display:flex;bottom:12px;left:50%;transform:translateX(-50%);border-radius:24px;padding:4px;gap:2px}
#views button{width:58px;height:34px;color:#697386;border-radius:21px}
#views [aria-pressed=true]{background:#eaf1ff;color:#225afe}
#hint{position:absolute;bottom:62px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:5px 10px;background:#fffffff2;border-radius:12px;color:#66748b;pointer-events:none;font-size:11px;display:flex;align-items:center;gap:5px}
#hint svg{width:16px;height:16px}
.intro{animation:fade 3.5s ease both}
@keyframes fade{0%{opacity:0;transform:translateX(-55%)}15%,84%{opacity:1;transform:translateX(-50%)}100%{opacity:0}}
#studio{bottom:48px}
.pin{position:absolute;transform:translate(-50%,-50%);background:transparent;width:50px;height:36px;padding:0}
.pin:before{content:'';height:1px;width:var(--distance);background:#6a96e7;position:absolute;left:50%;transform-origin:0 50%;transform:rotate(var(--angle));pointer-events:none}
.pin:after{position:relative;content:attr(data-title);color:#245acb;border-radius:14px;padding:5px 10px;line-height:16px;background:#fff;box-shadow:0 1px 7px #29468113,0 0 0 1px #dfe9ff}
.pin[aria-expanded=true]:after{background:#2563ff;color:white}
#info{border-radius:14px;padding:12px;width:min(156px,52%);text-align:left;display:block;justify-items:stretch;word-break:keep-all;animation:pop .2s ease-out}
#area{width:100%;display:flex;justify-content:space-between;font-size:14px}
#area:after{content:'×';color:#8993a4}
#description{width:100%;display:block;line-height:1.55;font-weight:400;margin-top:5px;color:#536078}
@keyframes pop{from{transform:scale(.95) translateY(4px);opacity:.2}}
[hidden],body:not([data-mode=home]) .pin,body:not([data-mode=home]) #hint,body[data-mode=exercise] #views{display:none!important}
body[data-mode=exercise] #studio{bottom:0}
body[data-mode=replay] #tools button{height:33px;width:34px}
@media(prefers-reduced-motion:reduce){*,:before{transition:none!important;animation:none!important}}
#stages,#stageTag{display:none}
body[data-mode=future] #studio{top:48px;bottom:138px}
body[data-mode=future] #views{bottom:100px}
body[data-mode=future] #stageTag{display:grid;gap:3px;position:absolute;top:14px;left:16px;pointer-events:none}
#stageTitle{font-size:18px;line-height:25px;font-weight:700;letter-spacing:-.6px;color:#235bdf}
#basis{color:#647086;font-size:12px}
body[data-mode=future] #stages{display:block;position:absolute;inset:auto 0 0;height:82px;padding:4px 22px;background:#fff;border-top:1px solid #edf1f8}
#stages input{width:100%;appearance:none;-webkit-appearance:none;cursor:pointer;touch-action:none;margin:0;height:38px;background:transparent}
#stages input::-webkit-slider-runnable-track{height:6px;border-radius:8px;background:linear-gradient(to right,#2563ff var(--fill,0%),#e2e8f2 var(--fill,0%))}
#stages input::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:18px;height:18px;border:3px solid white;border-radius:50%;background:#2563ff;box-shadow:0 1px 6px #0c255f54;margin-top:-6px}
#stages input::-moz-range-track{height:6px;border-radius:8px;background:linear-gradient(to right,#2563ff var(--fill,0%),#e2e8f2 var(--fill,0%))}
#stages input::-moz-range-thumb{background:#2563ff;border:3px solid white;border-radius:50%}
#steps{display:flex;justify-content:space-between;margin:-4px -8px 0}
#steps button{background:transparent;min-height:35px;padding:0 8px 5px;font-size:13px;font-weight:500;color:#647086}
#steps button[aria-pressed=true]{color:#235bdf;font-weight:700}
@media(max-width:305px){#stageTitle{font-size:15px}}
body[data-mode=shop]{background:radial-gradient(ellipse at 48% 34%,#fff 0%,#eff4ff 72%,#e7efff 100%)}
body[data-mode=shop] #views{display:none}
body[data-mode=shop] #studio{bottom:0}
body[data-mode=shop] #tools{border-radius:14px}
body[data-mode=room],body[data-mode=compare]{background:radial-gradient(ellipse at 55% 35%,#fff,#edf3fb)}
body:is([data-mode=room],[data-mode=compare]) #studio{bottom:0}
body:is([data-mode=room],[data-mode=compare]) #views,body[data-mode=compare] #tools{display:none}
body[data-mode=room] #tools{top:auto;bottom:30px;right:16px}
body[data-mode=room][data-playback=true] #tools{bottom:116px}
body[data-mode=room] #tools button{width:40px;height:40px}
</style>
<body>
<div id="studio"><button class="pin" data-part="neck" data-title="목" aria-label="목 정보"></button><button class="pin" data-part="shoulder" data-title="어깨" aria-label="어깨 정보"></button></div>
<div id="stageTag" aria-live="polite"><span id="basis"></span><strong id="stageTitle">현재 자세</strong></div>
<div id="stages">
<input type="range" min="0" max="1" step="0.001" value="0" id="timeline" aria-label="자세와 노화 변화 예시">
<div id="steps" role="group" aria-label="자세 변화 단계"><button>현재</button><button>다음 단계</button></div>
</div>
<div id="hint"><svg viewBox="0 0 24 24"><path d="M5 7c-5 2-4 8 5 8h6l-3-3m3 3-3 3M19 14c5-3 2-8-6-8H8l3-3M8 6l3 3"/></svg>드래그해서 돌려 보세요</div>
<div id="tools"><button id="in" aria-label="확대"><svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></svg></button><button id="out" aria-label="축소"><svg viewBox="0 0 24 24"><path d="M4 12h16"/></svg></button><button id="reset" aria-label="처음 시점"><svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg></button></div>
<div id="views"><button data-yaw="0">정면</button><button data-yaw="-1.57079632679" aria-pressed="true">측면</button><button data-yaw="3.14159265359">후면</button></div>
<button id="info" hidden><strong id="area"></strong><span id="description"></span></button>
<script type="application/octet-stream" id="asset">${future ? humanAsset : glb}</script>
<script>window.queue=[];window.cmd=d=>queue.push(d);addEventListener('message',e=>{if(e.source===parent&&e.data)window.cmd(e.data)});</script>
<script>${threeBundle}</script></body></html>`;
