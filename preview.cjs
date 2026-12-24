// Serve only the self-contained preview to this computer.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const file = ['PostureCheck-Preview.html','../PostureCheck-Preview.html'].map(f=>path.resolve(__dirname,f)).find(f=>fs.existsSync(f));
if(!file)throw Error('Place PostureCheck-Preview.html beside preview.cjs');
const server=http.createServer((req,res)=>{
 if(req.url!=='/'){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Permissions-Policy':'camera=(self), microphone=()'});
 fs.createReadStream(file).pipe(res);
});
// A stable origin keeps IndexedDB recordings reachable after relaunch.
server.once('error',err=>{
 if(err.code==='EADDRINUSE')console.error('8085 포트가 사용 중입니다. 실행 중인 미리보기를 확인하세요.');
 else throw err;
 process.exitCode=1;
});
server.listen(Number(process.env.PORT || 8085),'127.0.0.1',()=>{
 const url='http://localhost:'+server.address().port+'/';
 console.log('PostureCheck  '+url+'  (Ctrl+C to stop)');
 if(process.platform==='win32'&&process.argv.includes('--open')){
 require('node:child_process').execFile('explorer.exe',[url],{windowsHide:true},()=>{});
 }
});
