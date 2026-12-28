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
  const pass=process.env.NAVER_APP_PASSWORD?.replace(/\s/g,'');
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
      auth:{user:address,pass},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:12000
    });
    const result=await mail.sendMail({
      from:address,to:address,subject:'[쉴드 상담 신청] '+areas[area],
      text:['상담 분야  '+areas[area],'성함  '+client,'연락처  '+phone,'','상담 내용',message].join('\n')
    });
    if (!result.accepted.some(a=>a.toLowerCase()===address)) {
      console.error('consult: recipient not accepted');
      return finish(502);
    }
    console.info('consult: SMTP accepted');
    return finish(200);
   } catch (error) {
    // Never log the message body, credentials, raw server reply or applicant data.
    const response=String(error.response||'');
    const reason=[
      [/overseas|foreign|abroad|country|region/i,'region'],
      [/application.password|app.password|two.step|2.step/i,'app-password'],
      [/disabled|not enabled|enable smtp|not allowed to use/i,'smtp-disabled'],
      [/invalid login|authentication failed|incorrect password|bad credentials|username and password/i,'credentials'],
      [/block|restricted|ip address/i,'blocked'],
      [/quota|too many/i,'limit']
    ].find(([pattern])=>pattern.test(response))?.[1]||'unknown';
    const code=/^[A-Z0-9_]+$/.test(error.code)?error.code:'UNKNOWN';
    const stage=String(error.command||'').split(' ')[0].replace(/[^A-Z]/g,'');
    console.error('consult: SMTP failure',code,Number(error.responseCode)||0,stage,reason);
    return finish(502);
  }
};
