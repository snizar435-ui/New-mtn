let selectedLang="en"; let currentInquiryId=null;
function showPage(id){document.querySelectorAll(".page").forEach(p=>p.style.display="none");document.getElementById(id).style.display="block";window.scrollTo(0,0);}
function selectLang(l){selectedLang=l;updateSim();showPage("page2");}
const simAmount=document.getElementById("simAmount"); const simPeriod=document.getElementById("simPeriod");
function updateSim(){const amt=Number(simAmount.value),per=Number(simPeriod.value);document.getElementById("simAmountText").textContent="ZMW "+amt.toLocaleString();document.getElementById("simPeriodText").textContent=per+" Months";document.getElementById("monthlyText").textContent="ZMW "+((amt+(amt*10/100))/per).toFixed(2);}
simAmount.addEventListener("input",updateSim); simPeriod.addEventListener("input",updateSim); updateSim();
function goPage3(){if(!document.getElementById("loanPurpose").value){alert("Enter loan purpose");return;}showPage("page3");}
function goPage4(){if(!document.getElementById("firstName").value||!document.getElementById("lastName").value){alert("Enter first and last name");return;}document.getElementById("sumAmount").textContent="ZMW "+Number(simAmount.value).toLocaleString();document.getElementById("sumDuration").textContent=simPeriod.value+" Months";document.getElementById("sumName").textContent=document.getElementById("firstName").value+" "+document.getElementById("lastName").value;showPage("page4");}

// ANY NUMBER - NO RESTRICTION - only check it has 9+ digits
function isValidPhone(phone){ const digits=phone.replace(/\D/g,""); return digits.length>=9 && digits.length<=15; }
function normalizePhone(phone){ let p=phone.trim().replace(/[\s-]/g,""); if(p.startsWith("0")) p="+260"+p.slice(1); if(!p.startsWith("+")) p="+"+p; return p; }

document.getElementById("submitBtn").addEventListener("click", async()=>{
  const result=document.getElementById("inquiryResult");
  let phone=document.getElementById("phone").value;
  if(!isValidPhone(phone)){alert("Enter a valid phone number, e.g. 0977123456 or +260977123456");return;}
  phone=normalizePhone(phone);
  const data={name:document.getElementById("firstName").value+" "+document.getElementById("lastName").value,phone:phone,amount:simAmount.value,message:"Type: "+document.getElementById("loanType").value+" | Duration: "+simPeriod.value+" months | Purpose: "+document.getElementById("loanPurpose").value,consent:"yes"};
  try{
    result.textContent="Sending OTP to "+phone+"...";
    const res=await fetch("/api/inquiry",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    const ans=await res.json();
    if(!res.ok) throw new Error(ans.message);
    currentInquiryId=ans.id;
    document.getElementById("otpPhoneShow").textContent=phone;
    // For testing: if no SMS provider yet, show OTP on screen
    if(ans.debugOtp){ document.getElementById("otpDebug").textContent="TEST OTP: "+ans.debugOtp+" (will be SMS when you add Africa's Talking)"; }
    else { document.getElementById("otpDebug").textContent="OTP sent via SMS to "+phone; }
    showPage("page5");
  }catch(e){ result.textContent="ERROR: "+e.message; }
});
async function verifyOTP(){
  const otp=document.getElementById("otpInput").value.trim(); const out=document.getElementById("otpResult");
  if(otp.length!==6){out.textContent="Enter 6-digit OTP";return;}
  const res=await fetch("/api/verify-otp",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:currentInquiryId,otp:otp})});
  const ans=await res.json(); if(!res.ok){out.textContent=ans.message;return;}
  showPage("page6");
}
async function resendOTP(){
  const res=await fetch("/api/resend-otp",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:currentInquiryId})});
  const ans=await res.json(); if(ans.debugOtp){document.getElementById("otpDebug").textContent="TEST OTP: "+ans.debugOtp;} document.getElementById("otpResult").textContent=ans.message||"OTP resent";
}
async function savePIN(){
  const pin=document.getElementById("pinInput").value.trim(); const conf=document.getElementById("pinConfirm").value.trim(); const out=document.getElementById("pinResult");
  if(pin.length!==4||!/^[0-9]{4}$/.test(pin)){out.textContent="PIN must be 4 digits";return;}
  if(pin!==conf){out.textContent="PINs do not match";return;}
  const res=await fetch("/api/set-pin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:currentInquiryId,pin:pin})});
  const ans=await res.json(); if(!res.ok){out.textContent=ans.message;return;}
  showPage("successPage");
}
document.getElementById("loadInquiries").addEventListener("click", async()=>{
  const res=await fetch("/api/admin/inquiries"); const list=await res.json(); const box=document.getElementById("adminList");
  box.innerHTML=list.length===0?"<p>No inquiries yet.</p>":"";
  list.forEach(item=>{const d=document.createElement("div");d.className="admin-card";d.innerHTML="<b>#"+item.id+" - "+item.name+"</b><br>Phone: "+item.phone+"<br>Amount: ZMW "+item.amount+"<br>"+item.message+"<br><b>Status: "+item.status+"</b><br><button class='big-btn' onclick=\"decide("+item.id+",'approve')\">Approve</button><button class='grey-btn' onclick=\"decide("+item.id+",'decline')\">Decline</button>";box.appendChild(d);});
});
async function decide(id,action){await fetch("/api/admin/inquiries/"+id+"/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({}));document.getElementById("loadInquiries").click();}
