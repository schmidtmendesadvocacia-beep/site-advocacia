"use strict";
(function(root){
const DAY=86400000;
const iso=d=>new Date(d).toISOString().slice(0,10);
function date(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error("Informe uma data válida.");const d=Date.parse(s+"T00:00:00Z");if(!Number.isFinite(d)||iso(d)!==s||s<"2026-01-01"||s>"2027-12-31")throw Error("A edição inicial cobre apenas 2026 e 2027.");return d}
const md=d=>iso(d).slice(5);
const weekend=d=>[0,6].includes(new Date(d).getUTCDay());
const national={"01-01":"Confraternização Universal","04-21":"Tiradentes","05-01":"Dia do Trabalho","09-07":"Independência do Brasil","10-12":"Nossa Senhora Aparecida","11-02":"Finados","11-15":"Proclamação da República","11-20":"Consciência Negra","12-25":"Natal"};
const sp={"2026":{"02-16":"Carnaval","02-17":"Carnaval","04-02":"Endoenças","04-03":"Sexta-feira da Paixão","04-20":"Suspensão do expediente","06-04":"Corpus Christi","06-05":"Suspensão do expediente","07-09":"Data Magna de SP","07-10":"Suspensão do expediente","10-30":"Dia do Servidor (transferido)","12-07":"Suspensão do expediente","12-08":"Dia da Justiça"},"2027":{"02-08":"Carnaval","02-09":"Carnaval","03-25":"Endoenças","03-26":"Sexta-feira da Paixão","05-27":"Corpus Christi","05-28":"Suspensão do expediente","07-09":"Data Magna de SP","09-06":"Suspensão do expediente","10-11":"Suspensão do expediente","10-28":"Dia do Servidor","11-01":"Suspensão do expediente","12-08":"Dia da Justiça"}};
const spPartial={"2026-02-18":"Cinzas: expediente reduzido","2027-02-10":"Cinzas: expediente reduzido"};
const federal={"2026":{"02-16":"Carnaval","02-17":"Carnaval","04-01":"Semana Santa","04-02":"Semana Santa","04-03":"Semana Santa","04-04":"Semana Santa","04-05":"Páscoa"},"2027":{"02-08":"Carnaval","02-09":"Carnaval","03-24":"Semana Santa","03-25":"Semana Santa","03-26":"Semana Santa","03-27":"Semana Santa","03-28":"Páscoa"}};
const sources={national:"Leis 662/1949, 6.802/1980 e 14.759/2023",sp26:"TJSP: Prov. CSM 2.813/2025 e 2.845/2026",sp27:"TJSP: Prov. CSM 2.850/2026",federal:"Lei 5.010/1966, art. 62",recess:"Suspensão legal de prazos de 20/12 a 20/01"};
function isFederal(c){return /^TRF[1-6]$/.test(c)||["STF","STJ","TST"].includes(c)}
function closure(d,c,extra,local){const s=iso(d),m=md(d),y=s.slice(0,4),rows=[];
 if(weekend(d))rows.push({kind:"closed",reason:new Date(d).getUTCDay()===0?"Domingo":"Sábado",source:"Calendário civil"});
 if(national[m])rows.push({kind:"closed",reason:national[m],source:sources.national});
 if(c==="TJSP"){if(sp[y]?.[m])rows.push({kind:"closed",reason:sp[y][m],source:y==="2026"?sources.sp26:sources.sp27});if(spPartial[s])rows.push({kind:"edge",reason:spPartial[s],source:y==="2026"?sources.sp26:sources.sp27})}
 if(isFederal(c)){const name=federal[y]?.[m]||({"08-11":"Dia do Advogado","11-01":"Feriado forense","12-08":"Dia da Justiça"})[m];if(name)rows.push({kind:"closed",reason:name,source:sources.federal})}
 if((c==="TJSP"||isFederal(c))&&(m>="12-20"||m<="01-06"))rows.push({kind:"closed",reason:"Recesso sem expediente ordinário",source:c==="TJSP"?(y==="2026"?sources.sp26:sources.sp27):sources.federal});
 rows.push(...(local.days[m]||[]));
 for(const e of extra)if(s>=e.start&&s<=e.end)rows.push({kind:e.kind,reason:e.reason,source:e.source||"Informado pelo usuário"});
 return rows}
function calculate(o){
 const start=date(o.start),n=Number(o.days),regime=o.regime,c=o.court;
 if(!Number.isInteger(n)||n<1||n>365)throw Error("Informe de 1 a 365 dias inteiros.");
 if(!["cpc","clt","jec","cpp"].includes(regime)||!["event","availability","first"].includes(o.eventType)||!c)throw Error("Confira os parâmetros.");
 if(!Array.isArray(o.extra)||o.extra.length>100)throw Error("Limite de 100 atos complementares.");
 for(const e of o.extra){date(e.start);date(e.end);if(e.end<e.start||!["closed","suspend","edge"].includes(e.kind)||!e.reason?.trim()||e.reason.length>180||String(e.source||"").length>300)throw Error("Confira as datas, o tipo e o motivo dos atos complementares.")}
 const useful=regime!=="cpp",recess=regime==="cpp"?!o.cppException:regime==="jec"?o.jecRecess!==false:true;
 const limit=date("2027-12-31"),rows=[];let cursor=start,pub=null,first=null,last=null,count=0;
 if(o.scope!=="first")throw Error("Calendário local não validado para esta instância. Nenhuma data final foi exibida.");
 const calendars=new Map();
 const inspect=d=>{if(d>limit)throw Error("O resultado ultrapassa a cobertura temporal (31/12/2027). Não foi calculado.");const y=iso(d).slice(0,4);
 if(!calendars.has(y)){
  const calendar=root.SMLocalCalendar?.lookup(c,o.uf,o.city,y);
  if(!calendar)throw Error("Calendário local não validado para "+o.city+" / "+o.uf+" ("+c+", "+y+"). Nenhuma data final foi exibida. Consulte o calendário oficial.");
  calendars.set(y,calendar);
 }
 return closure(d,c,o.extra,calendars.get(y))};
 const susp=(d,items)=>{const m=md(d);return [...items.filter(x=>x.kind==="suspend"),...(recess&&(m>="12-20"||m<="01-20")?[{kind:"suspend",reason:"Suspensão de prazos de 20/12 a 20/01",source:regime==="cpp"?"CPP, art. 798-A":regime==="clt"?"CLT, art. 775-A":regime==="jec"?"CPC, art. 220 (aplicação a confirmar no JEC)":"CPC, art. 220"}]:[])]};
 const closed=x=>x.some(i=>i.kind==="closed"),edge=x=>x.some(i=>i.kind==="edge");
 const row=(d,status,items,idx=null)=>rows.push({date:iso(d),status,day:idx,details:items.map(x=>x.reason+" ("+x.source+")").join("; "),links:[...new Map(items.filter(x=>x.url).map(x=>[x.url,{url:x.url,source:x.source}])).values()]});
 if(o.eventType==="availability"){
 row(cursor,"Disponibilização",inspect(cursor));cursor+=DAY;
 while(true){const x=inspect(cursor);if(!closed(x)){pub=iso(cursor);row(cursor,"Publicação presumida",x);cursor+=DAY;break}row(cursor,"Sem publicação (dia não útil)",x);cursor+=DAY}
 }else if(o.eventType==="event"){row(cursor,"Data do evento (excluída)",inspect(cursor));cursor+=DAY}
 // Na modalidade primeiro dia, a data é a primeira data já confirmada pelo usuário.
 while(true){const x=inspect(cursor),z=susp(cursor,x);
 if(!closed(x)&&!edge(x)&&!z.length){first=iso(cursor);break}
 if(o.eventType==="first")throw Error("O primeiro dia informado conflita com o calendário. Revise a data ou os atos.");
 row(cursor,"Início adiado",[...x,...z.filter(i=>!x.includes(i))]);cursor+=DAY}
 while(count<n){const x=inspect(cursor),z=susp(cursor,x);
 if(z.length){row(cursor,"Prazo suspenso",[...x,...z.filter(i=>!x.includes(i))]);cursor+=DAY;continue}
 if(useful&&closed(x)){row(cursor,"Não computado",x);cursor+=DAY;continue}
 if(count===n-1&&(closed(x)||edge(x))&&useful){row(cursor,"Vencimento adiado",x);cursor+=DAY;continue}
 count++;row(cursor,"Dia computado",x,count);last=iso(cursor);cursor+=DAY;
 }
 // CPP: dias corridos são computados durante o curso; prorrogação do vencimento.
 if(!useful){let d=date(last),x=inspect(d),z=susp(d,x);if(closed(x)||edge(x)||z.length){let k=d+DAY;while(true){x=inspect(k);z=susp(k,x);if(!closed(x)&&!edge(x)&&!z.length){row(k,"Vencimento prorrogado",[],null);last=iso(k);break}row(k,"Vencimento adiado",[...x,...z.filter(i=>!x.includes(i))]);k+=DAY}}}
 return {first,last,pub,rows,useful,days:n,calendars:[...calendars.values()].map(({source,url})=>({source,url}))};
}
root.SMDeadline={calculate,iso,date};
})(typeof window!=="undefined"?window:globalThis);
