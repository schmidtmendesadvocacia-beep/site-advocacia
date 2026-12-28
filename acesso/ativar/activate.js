"use strict";
const $=id=>document.getElementById(id),cfg=window.ACCESS_CONFIG||{};
const fragment=new URLSearchParams(location.hash.slice(1));
const type=fragment.get("type")||"invite";
let hash=fragment.get("token"),token=null,busy=false;
history.replaceState(null,"",location.pathname);
const say=x=>{$("status").textContent=x};
if(hash&&/^[A-Za-z0-9_.-]{20,512}$/.test(hash)&&["invite","recovery"].includes(type)&&cfg.enabled===true)$("activateButton").disabled=false;else say("Convite inválido ou ausente. Solicite novo convite ao escritório.");
async function auth(path,method,body,session){const headers={apikey:cfg.publishableKey,"Content-Type":"application/json"};if(session)headers.Authorization="Bearer "+session;const r=await fetch(cfg.url+"/auth/v1"+path,{method,headers,body:JSON.stringify(body),credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"});if(!r.ok){
 const data=await r.json().catch(()=>null);
 if(r.status===429)throw Error("Aguarde alguns minutos antes de tentar novamente.");
 if(path==="/verify"&&data?.error_code==="otp_expired")throw Error("Este link expirou ou já foi usado. Peça ao escritório um novo link para o mesmo cadastro.");
 if(path==="/user"&&["weak_password","same_password"].includes(data?.error_code))throw Error("Escolha uma nova senha forte e diferente da anterior.");
 throw Error(path==="/verify"?"Não foi possível validar o link. Confira se você abriu o mais recente enviado pelo escritório.":"Não foi possível salvar a senha. Tente novamente ou consulte o escritório.");
}const t=await r.text();return t?JSON.parse(t):null}
$("activateForm").addEventListener("submit",async(e)=>{e.preventDefault();if(busy||$("activateButton").disabled||(!hash&&!token))return;const f=new FormData(e.currentTarget),p=String(f.get("password"));if(p!==String(f.get("confirm"))||p.length<16||!/[A-Z]/.test(p)||!/[a-z]/.test(p)||!/[0-9]/.test(p)||!/[!@#$%^&*()_+\-=\[\]{};:'",.<>/?\\|`~]/.test(p)){say("Confira as senhas e os requisitos.");return}busy=true;$("activateButton").disabled=true;try{if(!token){const x=await auth("/verify","POST",{token_hash:hash,type});token=x.access_token;hash=null;if(!token)throw Error("Convite inválido.");}await auth("/user","PUT",{password:p},token);const old=token;token=null;$("activateForm").reset();$("activateForm").hidden=true;$("next").hidden=false;say("Senha definida. Configure o autenticador antes de acessar seus documentos.");await fetch(cfg.url+"/auth/v1/logout?scope=local",{method:"POST",headers:{apikey:cfg.publishableKey,Authorization:"Bearer "+old},credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"}).catch(()=>{})}catch(err){say(err.message);$("activateButton").disabled=!hash&&!token}finally{busy=false}});
window.addEventListener("pagehide",()=>{hash=null;token=null;$("activateForm").reset()});
