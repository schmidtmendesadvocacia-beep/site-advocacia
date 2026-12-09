"use strict";
const $=id=>document.getElementById(id);
const form=$("deadlineForm"),extras=$("extras");
const make=(tag,txt)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;return el};
const links={TJSP:"https://portal.tjsp.jus.br/CanaisComunicacao/SuspensaoPrazos",TRT2:"https://ww2.trt2.jus.br/servicos/agenda/feriados-e-suspensoes-de-expediente/",TJRS:"https://www.tjrs.jus.br/",TJRJ:"https://www.tjrj.jus.br/",TRT4:"https://www.trt4.jus.br/",TRF4:"https://www.trf4.jus.br/"};
const legal={cpc:"Dias úteis: CPC, arts. 219, 220 e 224.",clt:"Dias úteis: CLT, arts. 775 e 775-A.",jec:"Dias úteis: Lei 9.099/1995, art. 12-A. Confirme a suspensão de fim de ano.",cpp:"Dias corridos: CPP, arts. 798 e 798-A. Verifique as exceções legais e o termo inicial."};
const localSource=(url,title)=>{const a=make("a",title);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
function localStatus(){
 const court=$("court").value,uf=$("uf").value,city=$("city").value.trim(),year=$("start").value.slice(0,4),status=$("calendarStatus");
 status.replaceChildren();
 if(!court||!city||!uf||!year){status.textContent="Informe tribunal, UF, localidade da unidade julgadora e data para verificar a cobertura.";return}
 if($("scope").value!=="first"){status.textContent="Os calendários locais cadastrados são de primeira instância. Para as demais instâncias, consulte o portal oficial.";return}
 const calendar=window.SMLocalCalendar?.lookup(court,uf,city,year);
 if(!calendar){status.textContent="Calendário local não validado para esta unidade e ano. A calculadora não exibirá vencimento.";return}
 status.append("Calendário oficial de "+year+" incorporado: ",localSource(calendar.url,calendar.source),". Confira também atos posteriores e da unidade específica.");
}
function sync(){const c=$("court").value,r=$("regime").value;$("legalRule").textContent=legal[r];$("cppExtra").hidden=r!=="cpp";$("jecExtra").hidden=r!=="jec";localStatus();$("officialCalendar").href=links[c]||"https://www.cnj.jus.br/poder-judiciario/tribunais/"}
function invalidate(){$("result").hidden=true;$("empty").hidden=false;$("review").checked=false;$("error").textContent=""}
form.addEventListener("input",e=>{if(e.target.id!=="review"){invalidate();localStatus()}});
$("court").addEventListener("change",()=>{const c=$("court").value;if(c==="TJDFT")$("uf").value="DF";else if(/^TJ[A-Z]{2}$/.test(c))$("uf").value=c.slice(2);sync();invalidate()});
$("regime").addEventListener("change",()=>{sync();invalidate()});
for(const b of document.querySelectorAll("[data-days]"))b.addEventListener("click",()=>{$("days").value=b.dataset.days;invalidate()});
$("addExtra").addEventListener("click",()=>{if(extras.children.length>=100)return;const d=make("div");d.className="extra";d.innerHTML='<div class="two"><label>De<input type="date" data-key="start" min="2026-01-01" max="2027-12-31" required></label><label>Até (inclusive)<input type="date" data-key="end" min="2026-01-01" max="2027-12-31" required></label></div><label>Natureza<select data-key="kind"><option value="closed">Feriado / sem expediente</option><option value="suspend">Suspensão da contagem do prazo</option><option value="edge">Apenas início/vencimento</option></select></label><label>Motivo<input data-key="reason" maxlength="180" required placeholder="Ex.: feriado municipal"></label><label>Referência do ato oficial<input data-key="source" maxlength="300" required placeholder="Ex.: Portaria nº ..."></label>';const start=d.querySelector('[data-key="start"]'),end=d.querySelector('[data-key="end"]');start.addEventListener("change",()=>{if(!end.value||end.value<start.value)end.value=start.value});const b=make("button","Remover");b.type="button";b.className="secondary";b.addEventListener("click",()=>{d.remove();invalidate()});d.append(b);extras.append(d);invalidate();start.focus()});
const format=s=>s.split("-").reverse().join("/");
const weekday=s=>new Intl.DateTimeFormat("pt-BR",{weekday:"long",timeZone:"UTC"}).format(new Date(s+"T00:00:00Z"));
form.addEventListener("submit",e=>{e.preventDefault();$("error").textContent="";$("result").hidden=true;$("empty").hidden=false;try{
if(!$("review").checked)throw Error("Confirme a conferência dos atos oficiais.");
const o={court:$("court").value,uf:$("uf").value,city:$("city").value.trim(),scope:$("scope").value,regime:$("regime").value,start:$("start").value,eventType:$("eventType").value,days:Number($("days").value),cppException:$("cppException").checked,jecRecess:$("jecRecess").checked,extra:[...extras.children].map(d=>Object.fromEntries([...d.querySelectorAll("[data-key]")].map(x=>[x.dataset.key,x.value.trim()])))};
if(!o.uf||!o.city)throw Error("Informe a UF e a localidade.");
if(o.court==="TJDFT"&&$("uf").value!=="DF"||/^TJ[A-Z]{2}$/.test(o.court)&&$("uf").value!==o.court.slice(2))throw Error("A UF deve corresponder ao tribunal estadual selecionado.");
const r=SMDeadline.calculate(o);$("endDate").textContent=format(r.last);$("endWeekday").textContent=weekday(r.last);const sum=$("summary");sum.replaceChildren();for(const [k,v] of [["Tribunal",o.court],["Localidade",$("city").value.trim()+" / "+$("uf").value],["Regime",$("regime").selectedOptions[0].textContent],["Evento informado",format(o.start)],["Publicação presumida",r.pub?format(r.pub):"Não calculada"],["Primeiro dia",format(r.first)],["Prazo",r.days+" dias "+(r.useful?"úteis":"corridos")],["Atos complementares",String(o.extra.length)]])sum.append(make("dt",k),make("dd",v));
const refs=$("localReferences");refs.replaceChildren();for(const x of r.calendars){const li=make("li");li.append(localSource(x.url,x.source));refs.append(li)}
const rows=$("timeline");rows.replaceChildren();for(const x of r.rows){const tr=make("tr");if(x.day!==null)tr.className="counted";const details=make("td",x.status+(x.details?" · "+x.details:""));for(const link of x.links){details.append(" · ",localSource(link.url,"Fonte oficial"))}tr.append(make("td",format(x.date)),make("td",x.day===null?"—":String(x.day)),details);rows.append(tr)}$("revision").textContent="Base consultada em 09/12/2026. Atos posteriores, suspensões específicas da unidade e indisponibilidades dependem de conferência nos canais oficiais."; $("empty").hidden=true;$("result").hidden=false;$("resultTitle").scrollIntoView({block:"start",behavior:"smooth"});
}catch(err){$("error").textContent=err.message||"Não foi possível calcular."}});
$("print").addEventListener("click",()=>{if(!$("result").hidden)window.print()});sync();$("calculate").disabled=!window.SMLocalCalendar;
