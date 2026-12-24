// This isolated document runs in WebView on mobile and in an iframe on web.
// Only the task runtime and weights are downloaded. Camera data stays local.
// Automatic analysis returns body landmarks only: no image, no face mesh,
// and of the head only the nose and ears, which orient the head.
export const html = `<!doctype html><meta name="viewport" content="width=device-width">
<script>
const send=data=>window.ReactNativeWebView?window.ReactNativeWebView.postMessage(JSON.stringify(data)):parent.postMessage(data,'*');
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
canvas.width=360;canvas.height=480;
let bounds=[0,0,1,1];
async function draw(uri,scaleFactor=1){
 const im=new Image();
 await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=reject;im.src=uri});
 const scale=Math.min(360/im.width,480/im.height)*scaleFactor,w=im.width*scale,h=im.height*scale;
 bounds=[(360-w)/720,(480-h)/960,(360+w)/720,(480+h)/960];
 ctx.fillStyle="#888";ctx.fillRect(0,0,360,480);
 ctx.drawImage(im,(360-w)/2,(480-h)/2,w,h);
}
async function load(offline){
 if(offline){
   const packed=JSON.parse(offline);
   const url=(key,type)=>URL.createObjectURL(new Blob([Uint8Array.from(atob(packed[key]),c=>c.charCodeAt(0))],{type}));
   const {PoseLandmarker}=await import(url('api','text/javascript'));
   return PoseLandmarker.createFromOptions({wasmLoaderPath:url('loader','text/javascript'),wasmBinaryPath:url('wasm','application/wasm')},{
     baseOptions:{delegate:'CPU',modelAssetPath:url('model','application/octet-stream')},
     runningMode:'VIDEO',minTrackingConfidence:.6,numPoses:1,minPoseDetectionConfidence:.55,minPosePresenceConfidence:.55});
 }
 const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/';
 const {FilesetResolver,PoseLandmarker}=await import(base+'vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks(base+'wasm');
 return PoseLandmarker.createFromOptions(files,{
 baseOptions:{delegate:'CPU',modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task'},
 runningMode:'VIDEO',minTrackingConfidence:.6,numPoses:1,minPoseDetectionConfidence:.55,minPosePresenceConfidence:.55});
}
const xy=p=>[p.x,p.y];
function confidence(p){return p && p.x>bounds[0] && p.x<bounds[2] && p.y>bounds[1] && p.y<bounds[3] ? p.visibility||0 : 0}
let side;
function locate(l){
 if(!l)return null;
 const quality=i=>Math.min(confidence(l[i]),confidence(l[i+4]));
 const i=side|| (quality(7)>quality(8)?7:8);
 if(quality(i)<.55)return null;
 const e=l[i],s=l[i+4],opposite=l[i===7?12:11],nose=l[0];
 const length=Math.hypot((s.x-e.x)*360,(s.y-e.y)*480);
 if(s.y<=e.y||length<25||confidence(nose)<.5)return null;
 // Require profile, not frontal shoulders or a foreshortened nose-to-ear line.
 if(confidence(opposite)>.5 && Math.abs(s.x-opposite.x)*360>length*.88)return null;
 // A bowed head reduces the horizontal nose projection. Keep the vertical component,
 // while rejecting frontal shots using paired ear and shoulder separation.
 if(confidence(l[15-i])>.5 && Math.abs(l[7].x-l[8].x)*360>length*.43)return null;
 if(Math.abs(nose.x-e.x)*360<Math.max(6,length*.065)||Math.hypot((nose.x-e.x)*360,(nose.y-e.y)*480)<length*.175)return null;
 side=i;
 const hip=l[i+16];
 function arm(j){
   return [j,j+2,j+4].every(k=>confidence(l[k])>.72)?[xy(l[j]),xy(l[j+2]),xy(l[j+4])]:null;
 }
 return {ear:xy(e),shoulder:xy(s),nose:xy(nose),left:arm(11),right:arm(12),hip:confidence(hip)>.72 && hip.y<bounds[3]-.04?xy(hip):null}
}
// Optional manual initialization for offline use. Match against the original
// texture at each point, never fill in a missing landmark by interpolation.
function pixels(){
 const data=ctx.getImageData(0,0,360,480).data,out=new Uint8Array(180*240);
 for(let i=0;i<out.length;i++){
 const j=8*(i%180)+2880*Math.floor(i/180);
 out[i]=(data[j]+2*data[j+1]+data[j+2])/4;
 }return out;
}
function tracker(gray,point){
 let x=Math.round(point[0]*180),y=Math.round(point[1]*240);
 const ok=(u,v)=>u>=10&&u<170&&v>=10&&v<230;
 if(!ok(x,y))throw Error('edge');
 const offsets=[];
 for(let j=-10;j<=10;j+=2)for(let i=-10;i<=10;i+=2)offsets.push(j*180+i);
 const n=offsets.length,ref=offsets.map(o=>gray[y*180+x+o]),mean=ref.reduce((a,b)=>a+b)/n;
 const patch=ref.map(a=>a-mean),energy=patch.reduce((a,b)=>a+b*b,0);
 if(energy<25*n)throw Error('texture');
 return function(next){
 let best=-1,bx=x,by=y;
 function search(cx,cy,d,step){
 for(let v=cy-d;v<=cy+d;v+=step)for(let u=cx-d;u<=cx+d;u+=step){
 if(!ok(u,v))continue;
 let sum=0,sq=0,cross=0;
 for(let k=0;k<n;k++){const a=next[v*180+u+offsets[k]];sum+=a;sq+=a*a;cross+=a*patch[k]}
 const corr=cross/Math.sqrt(energy*(sq-sum*sum/n));
 if(corr>best){best=corr;bx=u;by=v}
 }}
 search(x,y,18,2);search(bx,by,2,1);
 if(best<.68)return null;
 x=bx;y=by;return [x/180,y/240]
 }
}
let started=false;
window.run=async function({frames,marks,offline}){
 if(started)return;started=true;
 let detector,findEar,findShoulder,missed=0,margin=1;
 const points=Array(frames.length).fill(null);
 try{
 if(!marks){
 try{detector=await Promise.race([load(offline),new Promise((_,fail)=>setTimeout(()=>fail(Error('timeout')),16000))])}
 catch(e){console.warn('Pose load',String(e).slice(0,130));send({error:'load'});return}
 }
 for(let i=0;i<frames.length;i++){
 if(!frames[i])continue;
 await draw(frames[i],margin);
 if(marks){
 const gray=pixels();
 if(!findEar){findEar=tracker(gray,marks[0]);findShoulder=tracker(gray,marks[1])}
 const ear=findEar(gray),shoulder=findShoulder(gray);
 if(ear&&shoulder)points[i]={ear,shoulder};
 }else{
 const found=detector.detectForVideo(canvas,Math.round((i+.5)*30000/frames.length));
 points[i]=locate(found.landmarks[0]);
 // If a close crop fails before initial lock, retry with a border around the same field of view.
 // The scale is uniform and bounds exclude the new margins from all landmark checks.
 if(!side && !found.landmarks[0] && ++missed%3===0)margin=margin===1?.76:1;

 }
 send({progress:i+1});
 await new Promise(r=>setTimeout(r,0));
 }
 send({points});
 }catch(e){send({error:marks?'track':'detect'})}finally{detector?.close()}
};
window.addEventListener('message',e=>{if(e.source===parent&&e.data?.frames)window.run(e.data)});
</script>`;
