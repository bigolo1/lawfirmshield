const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const consult=require('./api/consult');
const redirects=require('./vercel.json').redirects;
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.svg':'image/svg+xml','.xml':'application/xml'};
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const route=url.pathname.replace(/\/?$/,'/');
  const redirect=redirects.find(r=>r.source===route);
  if(redirect) return res.writeHead(308,{Location:redirect.destination}).end();
  if(route==='/api/consult/'){
    let raw='';
    req.setEncoding('utf8');
    for await(const part of req){
      raw+=part;
      if(raw.length>24000) return res.writeHead(413).end();
    }
    try{req.body=JSON.parse(raw||'{}')}catch{return res.writeHead(400).end()}
    return consult(req,res);
  }
  const file=path.join(__dirname,'public',route==='/'||route==='/contact/'?route+'index.html':url.pathname);
  if(!fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
  res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT||4173);
