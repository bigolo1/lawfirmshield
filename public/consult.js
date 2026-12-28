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
  if(!data.client.trim()||!data.message.trim()||!/^\d{8,12}$/.test(data.phone.replace(/[ -]/g,''))){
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
    statusBox.textContent='접수를 확인하지 못했습니다. 입력 내용은 이 화면에 남아 있습니다. 0507-1346-5792 또는 bigolo1@naver.com으로 문의해 주세요.';
    button.disabled=false;
  }
});
