const nodemailer = require('nodemailer');
const address = 'bigolo1@naver.com';
const areas = {civil:'민사', criminal:'경찰 수사/형사 공판', 'school-violence':'학교폭력/교권침해', administrative:'행정/노동', other:'기타'};
const attempts = new Map();

module.exports = async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  const finish = status => {
    res.statusCode = status;
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({ok:status===200}));
  };
  if(req.method !== 'POST') return finish(405);
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) return finish(415);
  if(req.headers.origin && req.headers.origin !== 'https://'+req.headers.host &&
     req.headers.origin !== 'http://localhost:4173') return finish(403);
  if(Number(req.headers['content-length'])>24000) return finish(413);
  const {area,client,phone,message,consent,website}=req.body||{};
  if(website || consent!=='on' || typeof area!=='string' || !Object.hasOwn(areas,area) ||
    ![client,phone,message].every(v=>typeof v==='string' && v.trim()) ||
    client.length>40 || /[\r\n]/.test(client) || message.length>3000 ||
    !/^[0-9 -]{8,20}$/.test(phone) || !/^\d{8,12}$/.test(phone.replace(/[ -]/g,''))) return finish(400);
  const pass=process.env.NAVER_APP_PASSWORD;
  if(!pass) return finish(503);
  const ip=req.headers['x-real-ip']||req.socket.remoteAddress;
  const now=Date.now();
  for(const [key,item] of attempts) if(item.until<=now) attempts.delete(key);
  const item=attempts.get(ip)||{count:0,until:now+600000};
  attempts.set(ip,item);
  if(++item.count>5) return finish(429);
  try {
    const mail=nodemailer.createTransport({
      host:'smtp.naver.com',port:587,secure:false,requireTLS:true,
      auth:{user:address,pass},connectionTimeout:6000,greetingTimeout:6000,socketTimeout:12000
    });
    const result=await mail.sendMail({
      from:address,to:address,subject:'[쉴드 상담 신청] '+areas[area],
      text:['상담 분야  '+areas[area],'성함  '+client,'연락처  '+phone,'','상담 내용',message].join('\n')
    });
    return finish(result.accepted.includes(address)?200:502);
  } catch {return finish(502)}
};
