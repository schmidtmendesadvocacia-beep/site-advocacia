"use strict";
const URL_BASE="https://sgulnikixsfyxtchzcrn.supabase.co/auth/v1";
const KEY="sb_publishable_BkM3ac8GNhGczN0wfHefWA_mf79X-qZ";
const $=id=>document.getElementById(id);
let token=null,factor=null,epoch=0,timer=null,busy=false,verificationStarted=false;
const say=t=>{$("status").textContent=t};
async function request(path,{method="GET",body,auth=true}={}){
 const current=epoch;const headers={apikey:KEY,Accept:"application/json"};
 if(auth){if(!token)throw Error("Sessão encerrada.");headers.Authorization="Bearer "+token}
 if(body!==undefined)headers["Content-Type"]="application/json";
 const response=await fetch(URL_BASE+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"});
 if(current!==epoch)throw Error("Sessão encerrada.");
 if(!response.ok)throw Error(response.status===429?"Aguarde antes de tentar novamente.":"Não foi possível concluir a operação. Confira suas credenciais ou o código e tente novamente.");
 if(response.status===204)return null;return response.json()
}
function clear(){epoch++;clearTimeout(timer);token=null;factor=null;verificationStarted=false;$("secret").value="";$("enroll").reset();$("enroll").hidden=true;$("login").reset();$("login").hidden=false}
async function finish(message,removePending=false){const old=token,id=factor,canRemove=removePending&&!verificationStarted;clear();if(old){const headers={apikey:KEY,Authorization:"Bearer "+old};const options={headers,credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"};if(canRemove&&id)await fetch(URL_BASE+"/factors/"+encodeURIComponent(id),{...options,method:"DELETE"}).catch(()=>{});await fetch(URL_BASE+"/logout?scope=local",{...options,method:"POST"}).catch(()=>{})}say(message)}
function timeout(){clearTimeout(timer);timer=setTimeout(()=>{finish("Sessão encerrada por inatividade. Entre novamente.",true)},600000)}
async function run(fn){if(busy)return;busy=true;$("start").disabled=true;$("verify").disabled=true;$("cancel").disabled=true;try{await fn()}catch(e){say(e.message||"Operação não concluída.")}finally{busy=false;$("start").disabled=false;$("verify").disabled=false;$("cancel").disabled=false}}
$("start").disabled=false;
$("login").addEventListener("submit",e=>{e.preventDefault();run(async()=>{try{const d=new FormData(e.currentTarget);const email=String(d.get("email")).trim(),password=String(d.get("password"));$("login").reset();const session=await request("/token?grant_type=password",{method:"POST",auth:false,body:{email,password}});token=session.access_token;if(!token)throw Error("Não foi possível autenticar.");timeout();const user=await request("/user");if(!user.email_confirmed_at||user.is_anonymous)throw Error("Conta não autorizada para configurar o autenticador.");if((user.factors||[]).some(f=>f.status==="verified")){await finish("Esta conta já possui um segundo fator verificado. Não foi alterada.");return}const enrolled=await request("/factors",{method:"POST",body:{factor_type:"totp",friendly_name:"Schmidt Mendes "+crypto.randomUUID().slice(0,8)}});factor=enrolled.id;const secret=enrolled.totp?.secret;if(!factor||!secret||!/^[A-Z2-7]+$/i.test(secret))throw Error("Não foi possível obter a chave do autenticador.");$("secret").value=secret;$("login").hidden=true;$("enroll").hidden=false;say("Configure a chave no autenticador e digite o código.");timeout()}catch(err){await finish(err.message||"Não foi possível entrar.",true)}})});
$("enroll").addEventListener("submit",e=>{e.preventDefault();run(async()=>{if(!token||!factor)return;const code=String(new FormData(e.currentTarget).get("code"));e.currentTarget.elements.namedItem("code").value="";if(!/^[0-9]{6}$/.test(code))throw Error("Informe seis dígitos.");timeout();const path="/factors/"+encodeURIComponent(factor);const challenge=await request(path+"/challenge",{method:"POST",body:{}});verificationStarted=true;const verified=await request(path+"/verify",{method:"POST",body:{challenge_id:challenge.id,code}});if(!verified.access_token)throw Error("Verificação não concluída.");token=verified.access_token;const verifiedFactor=factor;factor=null;const user=await request("/user");if(!(user.factors||[]).some(f=>f.id===verifiedFactor&&f.status==="verified"))throw Error("Não foi possível confirmar o cadastro. Consulte o escritório.");await finish("Autenticador cadastrado com sucesso! Sessão encerrada. Volte ao portal para acessar sua conta.")})});
$("copy").addEventListener("click",async()=>{try{if(!$("secret").value)return;await navigator.clipboard.writeText($("secret").value);say("Chave copiada. Cole somente no seu aplicativo autenticador.")}catch{$("secret").select();say("Copie a chave selecionada manualmente.")}});
$("cancel").addEventListener("click",()=>run(()=>finish("Configuração cancelada.",true)));
window.addEventListener("pagehide",clear);
