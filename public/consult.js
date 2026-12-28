const form=document.querySelector('form');
const button=form.querySelector('button');
const statusBox=form.querySelector('[role=status]');
const field=form.elements.area;
const area=new URLSearchParams(location.search).get('area');
if([...field.options].some(o=>o.value===area)) field.value=area;
button.disabled=false;
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(button.disabled) return;
  const data=Object.fromEntries(new FormData(form));
  if(!data.client.trim()||!data.message.trim()||!/^[0-9 -]+$/.test(data.phone)||!/[0-9]/.test(data.phone)){
    statusBox.textContent='성함, 연락처와 상담 내용을 확인해 주세요.';
    return;
  }
  button.disabled=true;
  statusBox.textContent='상담 신청을 보내고 있습니다.';
  try{
    const response=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    if(!response.ok||!(await response.json()).ok) throw Error();
    form.reset();
    statusBox.textContent='상담 신청이 접수되었습니다. 남겨주신 연락처로 연락드리겠습니다.';
    button.textContent='신청 완료';
  }catch{
    statusBox.textContent='접수를 확인하지 못했습니다. 입력 내용은 그대로 남아 있습니다. 아래에서 메일 앱을 열어 직접 전송하거나 전화해 주세요.';
    const email=document.createElement('a');
    const phone=document.createElement('a');
    email.className=phone.className='btn';
    email.textContent='메일 앱으로 직접 보내기 ↗';
    email.href='mailto:bigolo1@naver.com';
    email.addEventListener('click',event=>{
      event.preventDefault();
      if(!form.reportValidity()) return;
      const current=Object.fromEntries(new FormData(form));
      const topic=field.selectedOptions[0].textContent;
      const body=['상담 분야  '+topic,'성함  '+current.client,'연락처  '+current.phone,'',current.message].join('\n');
      location.href='mailto:bigolo1@naver.com?subject='+encodeURIComponent('[쉴드 상담 신청] '+topic)+'&body='+encodeURIComponent(body);
    });
    phone.href='tel:050713465792';
    phone.textContent='전화 0507-1346-5792';
    statusBox.append(email,phone);
    button.disabled=false;
  }
});
