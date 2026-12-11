"use strict";
(()=>{const search=document.querySelector("#busca"),series=document.querySelector("#serie"),reset=document.querySelector("#limpar"),status=document.querySelector("#status"),heading=document.querySelector("#resultados"),cards=[...document.querySelectorAll("#lista article")],folders=[...document.querySelectorAll("[data-topic]")];
const labels={"trabalhista":"Trabalhista","previdenciario":"Previdenciário","familia-sucessoes":"Família e Sucessões","saude":"Direito da Saúde","imobiliario":"Imobiliário","consumidor":"Consumidor","tecnologia":"Direito e Tecnologia","penal":"Direito Penal"};
const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
let topic="";
function read(){const p=new URLSearchParams(location.search);topic=Object.hasOwn(labels,p.get("assunto"))?p.get("assunto"):"";search.value=p.get("q")||"";series.value=["pop","gamer","analise","instagram"].includes(p.get("serie"))?p.get("serie"):"";}
function filter(sync=false){let count=0;for(const card of cards){card.hidden=!( (!topic||card.dataset.topics.split(" ").includes(topic))&&(!series.value||card.dataset.series===series.value)&&norm(card.textContent).includes(norm(search.value.trim())) );if(!card.hidden)count++;}
for(const f of folders){if(f.dataset.topic===topic)f.setAttribute("aria-current","page");else f.removeAttribute("aria-current");}
heading.textContent=topic?labels[topic]:(!search.value&&!series.value?"Últimas publicações":"Resultados da busca");
status.textContent=count?count+(count===1?" publicação":" publicações"):(topic&&!cards.some(c=>c.dataset.topics.split(" ").includes(topic))?"Ainda não há publicações nesta área. Explore os demais assuntos.":"Nenhum texto corresponde aos filtros. Tente outra palavra ou limpe os filtros.");
reset.hidden=!topic&&!search.value&&!series.value;
if(sync){const url=new URL(location.href);for(const [k,v] of [["assunto",topic],["q",search.value],["serie",series.value]]){if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);}history.replaceState(null,"",url);}}
folders.forEach(f=>f.addEventListener("click",e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();topic=f.dataset.topic;filter(true);}));
search.addEventListener("input",()=>filter(true));series.addEventListener("change",()=>filter(true));reset.addEventListener("click",()=>{topic="";search.value="";series.value="";filter(true);search.focus();});window.addEventListener("popstate",()=>{read();filter();});read();filter();})();
