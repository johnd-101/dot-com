"use client";
import { useEffect, useState } from "react";

/* ============================================================
   1. HELPERS
============================================================ */
const money = (n: any) => "R " + Number(n || 0).toFixed(2);
const arr = (v: any) => Array.isArray(v) ? v : [];

export default function Home() {

/* ============================================================
   2. STATE
============================================================ */
 const [user,setUser]=useState<any>(null),[company,setCompany]=useState<any>(null),[mode,setMode]=useState("login"),[msg,setMsg]=useState("");
 const [clients,setClients]=useState<any[]>([]),[invoices,setInvoices]=useState<any[]>([]),[payments,setPayments]=useState<any[]>([]),[users,setUsers]=useState<any[]>([]),[stock,setStock]=useState<any[]>([]);
 const [creditNotes,setCreditNotes]=useState<any[]>([]),[debitNotes,setDebitNotes]=useState<any[]>([]);
 const [payClientId,setPayClientId]=useState(""),[payInvoiceId,setPayInvoiceId]=useState(""),[reportMonth,setReportMonth]=useState(new Date().toISOString().slice(0,7)),[editClient,setEditClient]=useState<any>(null),[editStock,setEditStock]=useState<any>(null),[editUser,setEditUser]=useState<any>(null),[stockQ,setStockQ]=useState("");
 const [tab,setTab]=useState("dashboard"),[txTab,setTxTab]=useState("invoices"),[txOpen,setTxOpen]=useState(true),[settingsTab,setSettingsTab]=useState("company"),[busy,setBusy]=useState(false),[dark,setDark]=useState(true),[collapsed,setCollapsed]=useState(false),[mounted,setMounted]=useState(false);
 const [invLines,setInvLines]=useState<any[]>([{stockId:"",sku:"",name:"",description:"",category:"",qty:1,price:0,onHand:null}]);
 const [cnLines,setCnLines]=useState<any[]>([{stockId:"",sku:"",name:"",description:"",category:"",qty:1,price:0,onHand:null}]);
 const [cnClientId,setCnClientId]=useState("");
 const [preview,setPreview]=useState<any>(null);

/* ============================================================
   3. THEME + MENU
============================================================ */
 useEffect(()=>{const s=localStorage.getItem("theme");const d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;setDark(d);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";setCollapsed(false);localStorage.setItem("menu","open");setMounted(true);},[]);
 const toggleTheme=()=>{const n=!dark;setDark(n);localStorage.setItem("theme",n?"dark":"light");document.documentElement.classList.toggle("dark",n);document.documentElement.style.colorScheme=n?"dark":"light";};
 const toggleMenu=()=>{const n=!collapsed;setCollapsed(n);localStorage.setItem("menu",n?"collapsed":"open");};

/* ============================================================
   4. DATA LOADING
============================================================ */
 async function load(){
  const me=await fetch("/api/auth/me").then(r=>r.json()).catch(()=>({}));
  setUser(me.user||null);
  if(!me.user){setClients([]);setInvoices([]);setPayments([]);setCreditNotes([]);setDebitNotes([]);setUsers([]);setStock([]);setCompany(null);return;}
  const co=await fetch("/api/company").then(r=>r.json()).catch(()=>({}));
  setCompany(co.company||null);
  const cid=String(co.company?.id||me.user.companyId||me.user.company?.id||"");
  setClients(arr(await fetch("/api/clients").then(r=>r.json()).catch(()=>[])));
  setInvoices(arr(await fetch("/api/invoices").then(r=>r.json()).catch(()=>[])));
  setPayments(arr(await fetch("/api/payments").then(r=>r.json()).catch(()=>[])));
  setCreditNotes(arr(await fetch("/api/credit-notes").then(r=>r.json()).catch(()=>[])));
  setDebitNotes(arr(await fetch("/api/debit-notes").then(r=>r.json()).catch(()=>[])));
  setUsers(arr(await fetch("/api/users").then(r=>r.json()).catch(()=>[])));
  const allStock=arr(await fetch("/api/stock").then(r=>r.json()).catch(()=>[]));
  setStock(cid?allStock.filter((x:any)=>!x.companyId||String(x.companyId)===cid):allStock);
 }
 useEffect(()=>{if(location.search.includes("verified=1"))setMsg("Email verified. You can now log in.");load();},[]);

/* ============================================================
   5. FORM ACTIONS
============================================================ */
 async function submit(e:any,url:string){e.preventDefault();if(busy)return false;setBusy(true);try{const data=Object.fromEntries(new FormData(e.target));const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json().catch(()=>({}));if(!r.ok){setMsg(j.error||"Error");return false;}setMsg(j.message||"Saved");e.target.reset();await load();return true;}catch{setMsg("Network error");return false;}finally{setBusy(false);}}
 // debit notes only now — credit notes use saveCreditNote below
 async function saveNote(e:any,url:string){e.preventDefault();const data=Object.fromEntries(new FormData(e.target));if(!String(data.clientId||"")){setMsg("Select a client.");return;}if(Number(data.amount)<=0){setMsg("Enter an amount greater than 0.");return;}if(!String(data.reason||"").trim()){setMsg("Reason is required for credit / debit notes.");return;}await submit(e,url);}
 async function saveCompany(e:any){e.preventDefault();if(busy)return;setBusy(true);try{const data=Object.fromEntries(new FormData(e.target));const r=await fetch("/api/company",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json().catch(()=>({}));if(!r.ok){setMsg(j.error||"Error");return;}setMsg(j.message||"Company info saved");setCompany(j.company);await load();}finally{setBusy(false);}}
 async function saveClient(e:any){e.preventDefault();if(busy)return;setBusy(true);try{const data=Object.fromEntries(new FormData(e.target));const r=await fetch(editClient?`/api/clients/${editClient.id}`:"/api/clients",{method:editClient?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json().catch(()=>({}));if(!r.ok){setMsg(j.error||"Error");return;}setMsg(j.message||(editClient?"Client updated":"Client added"));setEditClient(null);e.target.reset();await load();}catch{setMsg("Network error");}finally{setBusy(false);}}
 async function deleteClient(x:any){const t=clientTotals(x.id);if(t.inv>0||t.pay>0||t.cr>0||t.dr>0){setMsg(`Cannot delete ${x.name}: client has transactions.`);return;}if(!confirm(`Delete client "${x.name}"?`))return;setBusy(true);try{const r=await fetch(`/api/clients/${x.id}`,{method:"DELETE"});const j=await r.json().catch(()=>({}));if(!r.ok){setMsg(j.error||"Delete failed");return;}setMsg(j.message||"Client deleted");if(editClient?.id===x.id)setEditClient(null);await load();}catch{setMsg("Network error");}finally{setBusy(false);}}
 async function saveStock(e:any){e.preventDefault();if(busy)return;setBusy(true);try{const data=Object.fromEntries(new FormData(e.target));const r=await fetch(editStock?`/api/stock/${editStock.id}`:"/api/stock",{method:editStock?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json().catch(()=>({}));if(!r.ok){setMsg(j.error||"Error saving stock. Is /api/stock created?");return;}setMsg(j.message||(editStock?"Stock updated":"Stock added"));setEditStock(null);e.target.reset();await load();}catch{setMsg("Network error");}finally{setBusy(false);}}
 async function deleteStock(x:any){if(!confirm(`Delete stock item "${x.name}"?`))return;setBusy(true);try{const r=await fetch(`/api/stock/${x.id}`,{method:"DELETE"});const j=await r.json().catch(()=>({}));if(!r.ok){setMsg(j.error||"Delete failed");return;}setMsg(j.message||"Stock deleted");if(editStock?.id===x.id)setEditStock(null);await load();}finally{setBusy(false);}}

 /* ---- invoice + credit-note lines (shared) ---- */
 const blankLine=()=>({stockId:"",sku:"",name:"",description:"",category:"",qty:1,price:0,onHand:null as number|null});
 const setLineIn=(setter:any)=>(i:number,patch:any)=>setter((ls:any[])=>ls.map((l,j)=>j===i?{...l,...patch}:l));
 const pickStockIn=(setter:any)=>(i:number,id:string)=>{
   const setL=setLineIn(setter);
   const x=stock.find((s:any)=>String(s.id)===id);
   if(!x)return setL(i,{stockId:"",sku:"",name:"",category:"",price:0,onHand:null});
   setL(i,{stockId:id,sku:x.sku||"",name:x.name,category:x.category||"",description:x.name,price:Number(x.sellingPrice??x.price??0),onHand:Number(x.quantity??x.qty??0)});
 };
 const setLine=setLineIn(setInvLines),pickStock=pickStockIn(setInvLines);
 const setCnLine=setLineIn(setCnLines),pickCnStock=pickStockIn(setCnLines);
 const invTotal=invLines.reduce((s:number,l:any)=>s+Number(l.qty||0)*Number(l.price||0),0);
 const cnTotal=cnLines.reduce((s:number,l:any)=>s+Number(l.qty||0)*Number(l.price||0),0);

 async function saveInvoice(e:any){e.preventDefault();if(busy)return;
   const lines=invLines.filter((l:any)=>String(l.description||"").trim()&&Number(l.qty)>0);
   if(!lines.length){setMsg("Select stock or type a description on at least one line.");return;}
   const need:Record<string,number>={};
   lines.forEach((l:any)=>{if(l.stockId)need[l.stockId]=(need[l.stockId]||0)+Number(l.qty);});
   for(const [id,q] of Object.entries(need)){
     const x=stock.find((s:any)=>String(s.id)===id);
     const onHand=Number(x?.quantity??x?.qty??0);
     if(x&&q>onHand&&!confirm(`"${x.name}": invoicing ${q} but only ${onHand} on hand. Continue into negative?`))return;
   }
   const fd=new FormData(e.target);setBusy(true);
   try{const r=await fetch("/api/invoices",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
     clientId:fd.get("clientId"),number:fd.get("number"),
     description:lines.map((l:any)=>`${String(l.description).trim()} x${l.qty} @ ${money(l.price)}`).join("\n"),
     amount:invTotal,
     lines:lines.map((l:any)=>({stockId:l.stockId||null,qty:Number(l.qty),price:Number(l.price),description:l.description}))
   })});
    const j=await r.json().catch(()=>({}));
    if(!r.ok){setMsg(j.error||"Error saving invoice");return;}
    setMsg(j.message||"Invoice added — stock reduced");setInvLines([blankLine()]);e.target.reset();await load();
   }catch{setMsg("Network error");}finally{setBusy(false);}
 }

 async function saveCreditNote(e:any){e.preventDefault();if(busy)return;
   const fd=new FormData(e.target);
   if(!cnClientId){setMsg("Select a client.");return;}
   if(!String(fd.get("reason")||"").trim()){setMsg("Reason is required for credit notes.");return;}
   const lines=cnLines.filter((l:any)=>l.stockId&&Number(l.qty)>0);
   const amount=lines.length?cnTotal:Number(fd.get("amount")||0);
   if(amount<=0){setMsg("Add a returned stock line or enter an amount.");return;}
   setBusy(true);
   try{const r=await fetch("/api/credit-notes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
     clientId:cnClientId,number:fd.get("number"),reason:fd.get("reason"),amount,
     lines:lines.map((l:any)=>({stockId:l.stockId,qty:Number(l.qty),price:Number(l.price),description:l.description}))
   })});
    const j=await r.json().catch(()=>({}));
    if(!r.ok){setMsg(j.error||"Error saving credit note");return;}
    setMsg(j.message||"Credit note added — stock increased");setCnLines([blankLine()]);setCnClientId("");e.target.reset();await load();
   }catch{setMsg("Network error");}finally{setBusy(false);}
 }

 async function saveUser(e:any){e.preventDefault();if(busy)return;setBusy(true);try{const data:any=Object.fromEntries(new FormData(e.target));if(editUser&&!String(data.password||"").trim())delete data.password;const r=await fetch(editUser?`/api/users/${editUser.id}`:"/api/users",{method:editUser?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json().catch(()=>({}));if(!r.ok){setMsg(j.error||"Error saving user");return;}setMsg(j.message||(editUser?"User updated":"User created"));setEditUser(null);e.target.reset();await load();}catch{setMsg("Network error");}finally{setBusy(false);}}
 async function deleteUser(x:any){if(String(x.id)===String(user?.id)){setMsg("You cannot delete your own account.");return;}if(!confirm(`Delete user "${x.name}" (${x.email})? They will no longer be able to log in.`))return;setBusy(true);try{const r=await fetch(`/api/users/${x.id}`,{method:"DELETE"});const j=await r.json().catch(()=>({}));if(!r.ok){setMsg(j.error||"Delete failed");return;}setMsg(j.message||"User deleted");if(editUser?.id===x.id)setEditUser(null);await load();}catch{setMsg("Network error");}finally{setBusy(false);}}
/* ============================================================
   6. CALCULATIONS + LOOKUPS
============================================================ */
 const creditTotal=creditNotes.reduce((s,n)=>s+Number(n.amount||0),0),debitTotal=debitNotes.reduce((s,n)=>s+Number(n.amount||0),0);
 const invoiced=invoices.reduce((s,i)=>s+Number(i.amount||0),0),paid=payments.reduce((s,p)=>s+Number(p.amount||0),0),outstanding=invoiced+debitTotal-paid-creditTotal;
 const paidPct=invoiced?Math.min(100,Math.round((paid+creditTotal)/(invoiced+debitTotal||1)*100)):0;
 const companyName=company?.name||user?.companyName||user?.company?.name||"My Company",isAdmin=user?.role==="ADMIN";
 const clientById:Record<string,any>=Object.fromEntries(clients.map((x:any)=>[String(x.id),x]));
 const invoiceById:Record<string,any>=Object.fromEntries(invoices.map((x:any)=>[String(x.id),x]));
 const clientName=(tx:any)=>tx?.client?.name||clientById[String(tx?.clientId)]?.name||(tx?.invoiceId?clientById[String(invoiceById[String(tx.invoiceId)]?.clientId)]?.name:null)||"—";
 const clientEmail=(tx:any)=>tx?.client?.email||clientById[String(tx?.clientId)]?.email||"";
 const clientOf=(tx:any)=>tx?.client||clientById[String(tx?.clientId)]||{};
 const clientInvoices=(id:any)=>invoices.filter((i:any)=>String(i.clientId)===String(id)||String(i.client?.id)===String(id));
 const clientPayments=(id:any)=>payments.filter((p:any)=>String(p.clientId)===String(id)||String(p.client?.id)===String(id)||String(invoiceById[String(p.invoiceId)]?.clientId)===String(id));
 const clientCredits=(id:any)=>creditNotes.filter((n:any)=>String(n.clientId)===String(id)||String(n.client?.id)===String(id));
 const clientDebits=(id:any)=>debitNotes.filter((n:any)=>String(n.clientId)===String(id)||String(n.client?.id)===String(id));
 const clientTotals=(id:any)=>{const inv=clientInvoices(id).reduce((s:number,i:any)=>s+Number(i.amount||0),0);const pay=clientPayments(id).reduce((s:number,p:any)=>s+Number(p.amount||0),0);const cr=clientCredits(id).reduce((s:number,n:any)=>s+Number(n.amount||0),0);const dr=clientDebits(id).reduce((s:number,n:any)=>s+Number(n.amount||0),0);return{inv,pay,cr,dr,bal:inv+dr-pay-cr};};
 const nextNum=(list:any[],prefix:string)=>prefix+String(list.reduce((m:number,i:any)=>{const n=parseInt(String(i.number||"").replace(/\D/g,""),10);return Number.isFinite(n)?Math.max(m,n):m;},0)+1).padStart(3,"0");
 const nextInvoiceNumber=nextNum(invoices,"INV-"),nextCreditNumber=nextNum(creditNotes,"CN-"),nextDebitNumber=nextNum(debitNotes,"DN-");
 const payInvoices=payClientId?invoices.filter((i:any)=>String(i.clientId)===payClientId||String(i.client?.id)===payClientId):invoices;
 const dateStr=(d:any)=>d?new Date(d).toLocaleDateString("en-ZA"):"—";
 const inMonth=(d:any)=>!reportMonth||String(d||"").slice(0,7)===reportMonth;
 const rInvoices=invoices.filter((i:any)=>inMonth(i.createdAt)),rPayments=payments.filter((p:any)=>inMonth(p.createdAt)),rCredits=creditNotes.filter((n:any)=>inMonth(n.createdAt)),rDebits=debitNotes.filter((n:any)=>inMonth(n.createdAt));
 const rInvoiced=rInvoices.reduce((s:number,i:any)=>s+Number(i.amount||0),0),rPaid=rPayments.reduce((s:number,p:any)=>s+Number(p.amount||0),0),rCredit=rCredits.reduce((s:number,n:any)=>s+Number(n.amount||0),0),rDebit=rDebits.reduce((s:number,n:any)=>s+Number(n.amount||0),0);
 const ageBucket=(days:number)=>invoices.filter((i:any)=>{const a=(Date.now()-new Date(i.createdAt).getTime())/86400000;return days===0?a<=30:days===30?a>30&&a<=60:days===60?a>60&&a<=90:a>90;}).reduce((s:number,i:any)=>s+Number(i.amount||0),0);

/* ============================================================
   6b. CHART DATA
============================================================ */
 const stockQty=(x:any)=>Number(x.quantity??x.qty??x.stock??0),stockCost=(x:any)=>Number(x.costPrice??x.cost??0),stockSell=(x:any)=>Number(x.sellingPrice??x.price??0),stockReorder=(x:any)=>Number(x.reorderLevel??x.minQty??5);
 const stockUnits=stock.reduce((s,x)=>s+stockQty(x),0),stockValueCost=stock.reduce((s,x)=>s+stockQty(x)*stockCost(x),0),stockValueSell=stock.reduce((s,x)=>s+stockQty(x)*stockSell(x),0);
 const lowStock=stock.filter(x=>stockQty(x)<=stockReorder(x)),outStock=stock.filter(x=>stockQty(x)<=0);
 const shownStock=stock.filter(x=>!stockQ||`${x.name} ${x.sku||""} ${x.category||""}`.toLowerCase().includes(stockQ.toLowerCase()));
 const months=Array.from({length:6},(_,k)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-(5-k));const key=d.toISOString().slice(0,7);return{key,label:d.toLocaleDateString("en-ZA",{month:"short"}),inv:invoices.filter(i=>String(i.createdAt||"").slice(0,7)===key).reduce((s,i)=>s+Number(i.amount||0),0),pay:payments.filter(p=>String(p.createdAt||"").slice(0,7)===key).reduce((s,p)=>s+Number(p.amount||0),0),clients:clients.filter(x=>String(x.createdAt||"").slice(0,7)===key).length};});
 const maxMonth=Math.max(1,...months.flatMap(m=>[m.inv,m.pay]));
 const clientRows=clients.map(x=>{const t=clientTotals(x.id),invs=clientInvoices(x.id),pays=clientPayments(x.id);const last=(a:any[])=>a.length?[...a].sort((p,q)=>new Date(q.createdAt).getTime()-new Date(p.createdAt).getTime())[0]:null;return{x,t,invCount:invs.length,payCount:pays.length,lastInv:last(invs),lastPay:last(pays)};});
 const topClients=[...clientRows].sort((a,b)=>b.t.inv-a.t.inv).slice(0,6),topDebtors=[...clientRows].filter(r=>r.t.bal>0).sort((a,b)=>b.t.bal-a.t.bal).slice(0,6);
 const clientsOwing=clientRows.filter(r=>r.t.bal>0).length,clientsSettled=clientRows.filter(r=>r.invCount>0&&r.t.bal<=0).length,clientsNoInv=clientRows.filter(r=>r.invCount===0).length;
 const topStock=[...stock].sort((a,b)=>stockQty(b)*stockSell(b)-stockQty(a)*stockSell(a)).slice(0,6);
 const recentTx=[...invoices.map(i=>({d:i.createdAt,type:"Invoice",ref:i.number,client:clientName(i),amount:Number(i.amount||0)})),...payments.map(p=>({d:p.createdAt,type:"Payment",ref:p.reference||"Payment",client:clientName(p),amount:Number(p.amount||0)})),...creditNotes.map(n=>({d:n.createdAt,type:"Credit Note",ref:n.number,client:clientName(n),amount:-Number(n.amount||0)})),...debitNotes.map(n=>({d:n.createdAt,type:"Debit Note",ref:n.number,client:clientName(n),amount:Number(n.amount||0)}))].sort((a,b)=>new Date(b.d).getTime()-new Date(a.d).getTime()).slice(0,8);

/* ============================================================
   7. PDF (EMAIL) - BANKING 1 LINE CENTERED AT BOTTOM
============================================================ */
 async function pdfBase(title:string,sub:string){
  const {jsPDF}=await import("jspdf");const doc=new jsPDF();const W=210,M=16,R=W-M;
  const border=()=>{doc.setDrawColor(67,56,202);doc.setLineWidth(0.7);doc.roundedRect(6,6,198,285,3,3,"S");doc.setDrawColor(203,213,225);doc.setLineWidth(0.25);doc.roundedRect(8.5,8.5,193,280,2,2,"S");doc.setLineWidth(0.2);};
  let showBank=false;
  const footer=()=>{if(showBank&&company?.bankName){const line=`BANKING DETAILS  ·  Bank: ${company.bankName}  ·  Account name: ${company.accountName||companyName}  ·  Account no: ${company.accountNo||""}  ·  Branch code: ${company.branchCode||""}`;doc.setFillColor(248,250,252);doc.setDrawColor(203,213,225);doc.roundedRect(M,262,R-M,9,2,2,"FD");doc.setFont("helvetica","normal");doc.setFontSize(line.length>118?7:8);doc.setTextColor(30,41,59);doc.text(line,105,267.8,{align:"center"});}
   doc.setDrawColor(226,232,240);doc.line(M,276,R,276);doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(148,163,184);doc.text("Thank you for your business.",M,281);doc.text(companyName,R,281,{align:"right"});border();};
  const header=()=>{border();
   const cols=[[79,70,229],[8,145,178],[124,58,237]];cols.forEach((col,i)=>{doc.setFillColor(col[0],col[1],col[2]);doc.rect(M+i*(R-M)/3,12,(R-M)/3+0.3,1.8,"F");});
   doc.setTextColor(15,23,42);doc.setFont("helvetica","bold");doc.setFontSize(18);doc.text(companyName,M,24);
   doc.setFont("helvetica","normal");doc.setFontSize(8.5);doc.setTextColor(100,116,139);
   const info=[company?.tradingName&&`Trading as ${company.tradingName}`,company?.address&&`${company.address}${company.city?", "+company.city:""}${company.postalCode?" "+company.postalCode:""}`,[company?.phone,company?.email,company?.website].filter(Boolean).join("  ·  "),[company?.regNo&&`Reg: ${company.regNo}`,company?.vatNo&&`VAT: ${company.vatNo}`].filter(Boolean).join("  ·  ")].filter(Boolean) as string[];
   info.forEach((l,i)=>doc.text(l,M,29.5+i*4.2));
   doc.setFont("helvetica","bold");doc.setFontSize(16);doc.setTextColor(79,70,229);doc.text(title,R,24,{align:"right"});
   doc.setFontSize(11);doc.setTextColor(15,23,42);doc.text(sub,R,30,{align:"right"});
   doc.setDrawColor(226,232,240);doc.line(M,47,R,47);return 55;};
  let y=header();
  const api:any={doc,M,R,W,
   get y(){return y;},set y(v:number){y=v;},
   need(h:number){if(y+h>255){footer();doc.addPage();y=header();}},
   label(t:string,x:number,yy:number,align:any="left"){doc.setFont("helvetica","bold");doc.setFontSize(7.5);doc.setTextColor(148,163,184);doc.text(t.toUpperCase(),x,yy,{align});},
   text(t:string,x:number,yy:number,size=10,bold=false,color=[30,41,59],align:any="left"){doc.setFont("helvetica",bold?"bold":"normal");doc.setFontSize(size);doc.setTextColor(color[0],color[1],color[2]);doc.text(t,x,yy,{align});},
   tableHead(cols:any[]){api.need(14);doc.setFillColor(67,56,202);doc.rect(M,y,R-M,8,"F");let x=M;cols.forEach(([h,w,a]:any)=>{doc.setFont("helvetica","bold");doc.setFontSize(7.5);doc.setTextColor(255,255,255);doc.text(String(h).toUpperCase(),a==="r"?x+w-3:x+3,y+5.3,{align:a==="r"?"right":"left"});x+=w;});y+=8;},
   tableRow(cols:any[],cells:string[],shade:boolean,rowH=8){api.need(rowH+2);if(shade){doc.setFillColor(248,250,252);doc.rect(M,y,R-M,rowH,"F");}doc.setDrawColor(238,242,247);doc.line(M,y+rowH,R,y+rowH);let x=M;cells.forEach((cell,i)=>{const w=cols[i][1],a=cols[i][2];doc.setFont("helvetica","normal");doc.setFontSize(9.5);doc.setTextColor(30,41,59);const lines=doc.splitTextToSize(String(cell??""),w-6);doc.text(lines,a==="r"?x+w-3:x+3,y+5.3,{align:a==="r"?"right":"left"});x+=w;});y+=rowH;},
   totals(rows:[string,string][],grand:[string,string]){api.need(rows.length*6+16);const x=R-72;y+=3;rows.forEach(([l,v])=>{api.text(l,x,y,9.5);api.text(v,R-3,y,9.5,false,[30,41,59],"right");y+=6;});doc.setFillColor(67,56,202);doc.roundedRect(x,y-4.5,72,10,1.5,1.5,"F");api.text(grand[0],x+3,y+2,10.5,true,[255,255,255]);api.text(grand[1],R-3,y+2,10.5,true,[255,255,255],"right");y+=12;},
   bank(){showBank=true;},
   finish(){footer();return doc;}
  };
  return api;
 }
 async function invoicePdf(i:any){const p=await pdfBase("TAX INVOICE",i.number),cl=clientOf(i);
  p.label("Billed to",p.M,p.y);p.text(clientName(i),p.M,p.y+6,12,true,[15,23,42]);
  if(cl.email)p.text(cl.email,p.M,p.y+11,9,false,[100,116,139]);
  if(cl.phone)p.text(cl.phone,p.M,p.y+15.5,9,false,[100,116,139]);
  p.label("Invoice date",p.R,p.y,"right");p.text(dateStr(i.createdAt),p.R,p.y+6,10,false,[30,41,59],"right");
  p.label("Status",p.R,p.y+12,"right");p.text(String(i.status||"UNPAID"),p.R,p.y+18,10,true,[146,64,14],"right");
  p.y+=26;const cols=[["Description",128,"l"],["Amount",50,"r"]];p.tableHead(cols);
  const desc=String(i.description||"Services rendered");const lines=p.doc.splitTextToSize(desc,122);
  p.tableRow(cols,[desc,money(i.amount)],false,Math.max(9,lines.length*4.6+4));
  p.totals([["Subtotal",money(i.amount)]],["Amount due",money(i.amount)]);p.bank();return p.finish();}
 async function notePdf(n:any,kind:string){const p=await pdfBase(kind.toUpperCase(),n.number),cl=clientOf(n);
  p.label("Client",p.M,p.y);p.text(clientName(n),p.M,p.y+6,12,true,[15,23,42]);
  if(cl.email)p.text(cl.email,p.M,p.y+11,9,false,[100,116,139]);
  p.label("Date",p.R,p.y,"right");p.text(dateStr(n.createdAt),p.R,p.y+6,10,false,[30,41,59],"right");
  p.y+=26;const cols=[["Reason",128,"l"],["Amount",50,"r"]];p.tableHead(cols);
  p.tableRow(cols,[String(n.reason||""),money(n.amount)],false,12);
  p.totals([],["Amount",money(n.amount)]);return p.finish();}
 async function statementPdf(client:any){const t=clientTotals(client.id);const p=await pdfBase("STATEMENT",dateStr(new Date()));
  p.label("Statement for",p.M,p.y);p.text(client.name,p.M,p.y+6,12,true,[15,23,42]);
  if(client.email)p.text(client.email,p.M,p.y+11,9,false,[100,116,139]);
  if(client.phone)p.text(client.phone,p.M,p.y+15.5,9,false,[100,116,139]);
  p.label("Balance due",p.R,p.y,"right");p.text(money(t.bal),p.R,p.y+7,15,true,t.bal>0?[180,83,9]:[67,56,202],"right");
  p.y+=26;const cols=[["Date",24,"l"],["Reference",28,"l"],["Description",58,"l"],["Debit",24,"r"],["Credit",24,"r"],["Balance",20,"r"]];
  p.tableHead(cols);
  const rows=[...clientInvoices(client.id).map((i:any)=>({d:i.createdAt,ref:i.number,desc:String(i.description||"Invoice").split("\n")[0],debit:Number(i.amount||0),credit:0})),...clientPayments(client.id).map((x:any)=>({d:x.createdAt,ref:x.reference||"Payment",desc:"Payment received",debit:0,credit:Number(x.amount||0)})),...clientCredits(client.id).map((n:any)=>({d:n.createdAt,ref:n.number,desc:"Credit note: "+(n.reason||""),debit:0,credit:Number(n.amount||0)})),...clientDebits(client.id).map((n:any)=>({d:n.createdAt,ref:n.number,desc:"Debit note: "+(n.reason||""),debit:Number(n.amount||0),credit:0}))].sort((a,b)=>new Date(a.d).getTime()-new Date(b.d).getTime());
  let bal=0;
  if(!rows.length)p.tableRow(cols,["","No transactions yet.","","","",""],false);
  rows.forEach((r,idx)=>{bal+=r.debit-r.credit;p.tableRow(cols,[dateStr(r.d),r.ref,r.desc,r.debit?money(r.debit):"",r.credit?money(r.credit):"",money(bal)],idx%2===1);});
  p.totals([["Total invoiced",money(t.inv)],["Debit notes",money(t.dr)],["Total paid",money(t.pay)],["Credit notes",money(t.cr)]],["Balance due",money(t.bal)]);p.bank();return p.finish();}
 async function emailDoc(to:string,subject:string,filename:string,build:()=>Promise<any>){
  if(!to){setMsg("Client has no email address. Add it on the Clients tab.");return;}
  setBusy(true);
  try{const doc=await build();const pdfBase64=doc.output("datauristring").split(",")[1];
   const r=await fetch("/api/email-document",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({to,subject,filename,pdfBase64,text:`Please find attached: ${subject}\n\n${companyName}`})});
   const j=await r.json().catch(()=>({}));setMsg(r.ok?j.message||"Email sent":j.error||"Email failed. Check SMTP settings.");
  }catch{setMsg("Email failed. Check SMTP settings.");}finally{setBusy(false);}
 }
 const emailInvoice=(i:any)=>emailDoc(clientEmail(i),`Invoice ${i.number} - ${companyName}`,`${i.number}.pdf`,()=>invoicePdf(i));
 const emailStatement=(x:any)=>emailDoc(x.email,`Statement - ${companyName}`,`Statement-${x.name}.pdf`,()=>statementPdf(x));
 const emailNote=(n:any,kind:string)=>emailDoc(clientEmail(n),`${kind} ${n.number} - ${companyName}`,`${n.number}.pdf`,()=>notePdf(n,kind));

/* ============================================================
   8. PRINT + PREVIEW - BANKING 1 LINE CENTERED AT BOTTOM
============================================================ */
 const esc=(s:any)=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const docCss=`*{box-sizing:border-box}body{font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;margin:0;padding:24px;font-size:13px;background:#fff;line-height:1.55}
 .doc{border:2px solid #4338ca;outline:1px solid #cbd5e1;outline-offset:-9px;border-radius:8px;padding:30px 36px;min-height:calc(100vh - 48px);page-break-after:always;display:flex;flex-direction:column}.doc:last-child{page-break-after:auto}
 .bar{height:5px;background:linear-gradient(90deg,#4f46e5,#0891b2,#7c3aed);border-radius:3px;margin-bottom:26px}
 .top{display:flex;justify-content:space-between;align-items:flex-start;gap:30px}h1{font-size:24px;margin:0;color:#0f172a;line-height:1.2}
 .muted{color:#64748b;font-size:12px;line-height:1.6}.title{text-align:right}.title h2{margin:0;font-size:22px;letter-spacing:3px;color:#4f46e5;line-height:1.2}
 .title .no{font-size:14px;font-weight:600;color:#0f172a;margin-top:4px}.rule{border-bottom:1px solid #e2e8f0;margin:22px 0}
 .cols{display:flex;justify-content:space-between;gap:30px;margin-bottom:24px}.lbl{font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#94a3b8;margin-bottom:5px}
 .name{font-size:15px;font-weight:600;color:#0f172a;line-height:1.4}table{width:100%;border-collapse:collapse;margin:8px 0 18px;border:1px solid #cbd5e1}
 th{background:#4338ca;color:#fff;text-align:left;padding:9px 12px;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;line-height:1.4}
 th.r,td.r{text-align:right;vertical-align:top}td{padding:10px 12px;border-bottom:1px solid #eef2f7;border-left:1px solid #eef2f7;border-right:1px solid #eef2f7;line-height:1.65;vertical-align:top;word-break:break-word}
 td.desc{white-space:pre-line;line-height:1.7;padding-top:11px;padding-bottom:11px}
 tr:nth-child(even) td{background:#f8fafc}.totals{margin-left:auto;width:280px}.totals div{display:flex;justify-content:space-between;padding:6px 12px;line-height:1.5}
 .totals .grand{background:#4338ca;color:#fff;font-weight:700;font-size:15px;border-radius:6px;padding:10px 12px;margin-top:6px}
 .bank{background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:10px 14px;margin-top:auto;text-align:center;font-size:11px;line-height:1.6;white-space:normal;overflow:visible;word-break:break-word}.bank b{color:#4f46e5;letter-spacing:1.5px;font-size:11px}
 .foot{margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:11px;line-height:1.5;display:flex;justify-content:space-between;gap:20px}
 .badge{display:inline-block;padding:2px 10px;border-radius:99px;font-size:11px;font-weight:600;background:#fef3c7;color:#92400e}.badge.paid{background:#e0e7ff;color:#3730a3}
 @page{size:A4;margin:10mm}
 @media print{body{padding:0}.doc{min-height:calc(297mm - 20mm);padding:26px 32px;-webkit-print-color-adjust:exact;print-color-adjust:exact}table,tr,td,.bank,.totals{page-break-inside:avoid}}`; const letterhead=(title:string,sub:string)=>`<div class="bar"></div><div class="top"><div><h1>${esc(companyName)}</h1><div class="muted">${company?.tradingName?`Trading as ${esc(company.tradingName)}<br>`:""}${company?.address?`${esc(company.address)}${company.city?", "+esc(company.city):""}${company.postalCode?" "+esc(company.postalCode):""}<br>`:""}${esc([company?.phone,company?.email,company?.website].filter(Boolean).join("  ·  "))}${company?.regNo||company?.vatNo?`<br>${esc([company?.regNo&&"Reg: "+company.regNo,company?.vatNo&&"VAT: "+company.vatNo].filter(Boolean).join("  ·  "))}`:""}</div></div><div class="title"><h2>${esc(title)}</h2><div class="no">${esc(sub)}</div></div></div><div class="rule"></div>`;
 const bankBox=()=>company?.bankName?`<div class="bank"><b>BANKING DETAILS</b> &nbsp;·&nbsp; Bank: ${esc(company.bankName)} &nbsp;·&nbsp; Account name: ${esc(company.accountName||companyName)} &nbsp;·&nbsp; Account no: <b style="color:#0f172a;letter-spacing:0;font-size:12px">${esc(company.accountNo||"")}</b> &nbsp;·&nbsp; Branch code: ${esc(company.branchCode||"")} &nbsp;·&nbsp; <span class="muted">Use invoice number as reference</span></div>`:"";
 const docFoot=()=>`<div class="foot"><span>Thank you for your business.</span><span>${esc(companyName)}</span></div>`;
 const invoiceHtml=(i:any)=>{const cl=clientOf(i),p=String(i.status||"").toUpperCase().includes("PAID");return`<div class="doc">${letterhead("TAX INVOICE",i.number)}<div class="cols"><div><div class="lbl">Billed to</div><div class="name">${esc(clientName(i))}</div><div class="muted">${esc(cl.email||"")}${cl.phone?"<br>"+esc(cl.phone):""}</div></div><div style="text-align:right"><div class="lbl">Invoice date</div><div>${dateStr(i.createdAt)}</div><div class="lbl" style="margin-top:10px">Status</div><span class="badge ${p?"paid":""}">${esc(i.status||"UNPAID")}</span></div></div><table><tr><th>Description</th><th class="r">Amount</th></tr><tr><td style="white-space:pre-line">${esc(i.description||"Services rendered")}</td><td class="r">${money(i.amount)}</td></tr></table><div class="totals"><div><span>Subtotal</span><span>${money(i.amount)}</span></div><div class="grand"><span>Amount due</span><span>${money(i.amount)}</span></div></div>${bankBox()}${docFoot()}</div>`;};
 const noteHtml=(n:any,kind:string)=>{const cl=clientOf(n);return`<div class="doc">${letterhead(kind.toUpperCase(),n.number)}<div class="cols"><div><div class="lbl">Client</div><div class="name">${esc(clientName(n))}</div><div class="muted">${esc(cl.email||"")}${cl.phone?"<br>"+esc(cl.phone):""}</div></div><div style="text-align:right"><div class="lbl">Date</div><div>${dateStr(n.createdAt)}</div></div></div><table><tr><th>Reason</th><th class="r">Amount</th></tr><tr><td>${esc(n.reason||"")}</td><td class="r">${money(n.amount)}</td></tr></table><div class="totals"><div class="grand"><span>Amount</span><span>${money(n.amount)}</span></div></div>${docFoot()}</div>`;};
 const statementHtml=(client:any)=>{const t=clientTotals(client.id);const rows=[...clientInvoices(client.id).map((i:any)=>({d:i.createdAt,ref:i.number,desc:String(i.description||"Invoice").split("\n")[0],debit:Number(i.amount||0),credit:0})),...clientPayments(client.id).map((p:any)=>({d:p.createdAt,ref:p.reference||"Payment",desc:"Payment received",debit:0,credit:Number(p.amount||0)})),...clientCredits(client.id).map((n:any)=>({d:n.createdAt,ref:n.number,desc:"Credit note: "+(n.reason||""),debit:0,credit:Number(n.amount||0)})),...clientDebits(client.id).map((n:any)=>({d:n.createdAt,ref:n.number,desc:"Debit note: "+(n.reason||""),debit:Number(n.amount||0),credit:0}))].sort((a,b)=>new Date(a.d).getTime()-new Date(b.d).getTime());let bal=0;return`<div class="doc">${letterhead("STATEMENT",dateStr(new Date()))}<div class="cols"><div><div class="lbl">Statement for</div><div class="name">${esc(client.name)}</div><div class="muted">${esc(client.email||"")}${client.phone?"<br>"+esc(client.phone):""}</div></div><div style="text-align:right"><div class="lbl">Balance due</div><div style="font-size:20px;font-weight:700;color:${t.bal>0?"#b45309":"#4338ca"}">${money(t.bal)}</div></div></div><table><tr><th>Date</th><th>Reference</th><th>Description</th><th class="r">Debit</th><th class="r">Credit</th><th class="r">Balance</th></tr>${rows.length?rows.map(r=>{bal+=r.debit-r.credit;return`<tr><td>${dateStr(r.d)}</td><td>${esc(r.ref)}</td><td>${esc(r.desc)}</td><td class="r">${r.debit?money(r.debit):""}</td><td class="r">${r.credit?money(r.credit):""}</td><td class="r">${money(bal)}</td></tr>`;}).join(""):`<tr><td colspan="6" class="muted">No transactions yet.</td></tr>`}</table><div class="totals"><div><span>Total invoiced</span><span>${money(t.inv)}</span></div><div><span>Debit notes</span><span>${money(t.dr)}</span></div><div><span>Total paid</span><span>${money(t.pay)}</span></div><div><span>Credit notes</span><span>${money(t.cr)}</span></div><div class="grand"><span>Balance due</span><span>${money(t.bal)}</span></div></div>${bankBox()}${docFoot()}</div>`;};
 const paymentHtml=(p:any)=>{const cl=clientOf(p),inv=p.invoice||invoiceById[String(p.invoiceId)];return`<div class="doc">${letterhead("RECEIPT",p.reference||"Payment")}<div class="cols"><div><div class="lbl">Received from</div><div class="name">${esc(clientName(p))}</div><div class="muted">${esc(cl.email||"")}${cl.phone?"<br>"+esc(cl.phone):""}</div></div><div style="text-align:right"><div class="lbl">Payment date</div><div>${dateStr(p.paidAt||p.createdAt)}</div><div class="lbl" style="margin-top:10px">Method</div><span class="badge paid">${esc(p.method||"EFT")}</span></div></div><table><tr><th>Description</th><th class="r">Amount</th></tr><tr><td>Payment received${inv?` for invoice ${esc(inv.number)}`:" on account"}${p.reference?`<br><span class="muted">Reference: ${esc(p.reference)}</span>`:""}</td><td class="r">${money(p.amount)}</td></tr></table><div class="totals"><div class="grand"><span>Amount received</span><span>${money(p.amount)}</span></div></div>${bankBox()}${docFoot()}</div>`;};
 const reportHtml=()=>`<div class="doc">${letterhead("FINANCIAL REPORT",reportMonth||"All time")}<table><tr><th>Summary</th><th class="r">Amount</th></tr><tr><td>Invoiced (${rInvoices.length} invoices)</td><td class="r">${money(rInvoiced)}</td></tr><tr><td>Debit notes (${rDebits.length})</td><td class="r">${money(rDebit)}</td></tr><tr><td>Paid (${rPayments.length} payments)</td><td class="r">${money(rPaid)}</td></tr><tr><td>Credit notes (${rCredits.length})</td><td class="r">${money(rCredit)}</td></tr><tr><td>Outstanding (period)</td><td class="r">${money(rInvoiced+rDebit-rPaid-rCredit)}</td></tr><tr><td>Total invoiced (all time)</td><td class="r">${money(invoiced)}</td></tr><tr><td>Total paid (all time)</td><td class="r">${money(paid)}</td></tr><tr><td>Stock on hand (${stockUnits} units)</td><td class="r">${money(stockValueSell)}</td></tr></table><div class="totals"><div class="grand"><span>Total outstanding</span><span>${money(outstanding)}</span></div></div><div class="lbl" style="margin-top:28px">Client balances</div><table><tr><th>Client</th><th class="r">Invoiced</th><th class="r">Paid</th><th class="r">Balance</th></tr>${[...clients].sort((a,b)=>clientTotals(b.id).bal-clientTotals(a.id).bal).map((x:any)=>{const t=clientTotals(x.id);return`<tr><td>${esc(x.name)}</td><td class="r">${money(t.inv)}</td><td class="r">${money(t.pay)}</td><td class="r">${money(t.bal)}</td></tr>`;}).join("")}</table><div class="lbl" style="margin-top:20px">Age analysis</div><table><tr><th>Current (0-30d)</th><th>31-60 days</th><th>61-90 days</th><th>90+ days</th></tr><tr><td>${money(ageBucket(0))}</td><td>${money(ageBucket(30))}</td><td>${money(ageBucket(60))}</td><td>${money(ageBucket(90))}</td></tr></table>${docFoot()}</div>`;
 function printHtml(title:string,body:string){const w=window.open("","_blank","width=850,height=1000");if(!w){setMsg("Allow popups to print.");return;}w.document.write(`<!doctype html><html><head><title>${esc(title)}</title><style>${docCss}</style></head><body>${body}</body></html>`);w.document.close();w.focus();setTimeout(()=>w.print(),300);}
 const printInvoice=(i:any)=>printHtml(`Invoice ${i.number}`,invoiceHtml(i));
 const printStatement=(x:any)=>printHtml(`Statement - ${x.name}`,statementHtml(x));
 const printPayment=(p:any)=>printHtml(`Receipt ${p.reference||""}`,paymentHtml(p));
 const printNote=(n:any,kind:string)=>printHtml(`${kind} ${n.number}`,noteHtml(n,kind));
 const printReport=()=>printHtml(`Financial Report ${reportMonth}`,reportHtml());
 const viewDoc=(title:string,html:string)=>setPreview({title,html});
 const printAllInvoices=()=>invoices.length?printHtml("All Invoices",invoices.map(invoiceHtml).join("")):setMsg("Nothing to print.");
 const printAllStatements=()=>clients.length?printHtml("All Statements",clients.map(statementHtml).join("")):setMsg("Nothing to print.");
 async function emailAllInvoices(){const list=invoices.filter((i:any)=>clientEmail(i));if(!list.length){setMsg("No invoices with a client email address.");return;}if(!confirm(`Email ${list.length} invoice(s)?`))return;for(const i of list)await emailInvoice(i);setMsg(`Emailed ${list.length} invoice(s).`);}
 async function emailAllStatements(){const list=clients.filter((x:any)=>x.email);if(!list.length){setMsg("No clients with an email address.");return;}if(!confirm(`Email ${list.length} statement(s)?`))return;for(const x of list)await emailStatement(x);setMsg(`Emailed ${list.length} statement(s).`);}

/* ============================================================
   9. THEME CLASSES
============================================================ */
 const c=dark?{shell:"bg-neutral-950 text-stone-100",card:"border-white/10 bg-white/5",input:"border-white/10 bg-white/5 text-stone-100 placeholder:text-stone-500",muted:"text-stone-400",faint:"text-stone-500",line:"border-white/10",hover:"hover:bg-white/5",head:"bg-neutral-900",row:"border-white/5 hover:bg-indigo-400/5",track:"bg-white/10"}
 :{shell:"bg-stone-100 text-stone-800",card:"border-stone-200 bg-white/80 shadow-sm",input:"border-stone-200 bg-white text-stone-800 placeholder:text-stone-400",muted:"text-stone-500",faint:"text-stone-400",line:"border-stone-200",hover:"hover:bg-stone-900/5",head:"bg-stone-50",row:"border-stone-100 hover:bg-indigo-700/5",track:"bg-stone-200"};
 const inputCls=`w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-indigo-600/25 ${c.input}`;
 const labelCls=`text-xs font-medium uppercase tracking-widest ${c.faint}`;
 const btnPrimary="rounded-lg bg-gradient-to-r from-indigo-700 to-blue-700 px-4 py-2.5 text-sm font-medium text-white shadow-md transition hover:brightness-110 disabled:opacity-50";
 const cardCls=`rounded-2xl border backdrop-blur ${c.card}`;
 const shell=`min-h-screen antialiased transition-colors ${c.shell}`;
 const iconBtn=`rounded-md border px-2 py-1 text-xs transition ${c.line} ${c.hover}`;

/* ============================================================
   10. LOGIN / REGISTER SCREEN
============================================================ */
 if(!mounted)return<main className="min-h-screen bg-neutral-950"/>;
 if(!user)return(<main className={shell+" grid place-items-center p-4"}><div className="w-full max-w-md">
  <div className="mb-8 text-center"><p className={labelCls}>Jdesign Web Solutions</p><h1 className="mt-2 text-2xl font-medium">Clients <span className="text-indigo-600">·</span> Invoices <span className="text-violet-500">·</span> Payments</h1><div className="mx-auto mt-4 h-px w-12 bg-gradient-to-r from-indigo-600 via-violet-500 to-amber-500"/><p className={`mt-4 text-sm ${c.muted}`}>Sign in to your company workspace.</p></div>
  <form onSubmit={e=>submit(e,mode==="login"?"/api/auth/login":"/api/auth/register")} className={cardCls+" space-y-4 p-6"}>
   <div className={`flex justify-center gap-6 border-b pb-3 ${c.line}`}>{["login","register"].map(m=><button key={m} type="button" onClick={()=>setMode(m)} className={"relative pb-1 text-sm capitalize transition "+(mode===m?"font-medium text-indigo-700 border-b-2 border-indigo-600":c.faint)}>{m==="register"?"Register company":m}</button>)}</div>
   {msg&&<p className="rounded-lg border border-indigo-700/30 bg-indigo-600/10 px-3.5 py-2.5 text-sm text-indigo-800 dark:text-indigo-200">{msg}</p>}
   {mode==="register"&&<><Field label="Company name" labelCls={labelCls}><input name="companyName" placeholder="e.g. Jdesign Web Technologies" required className={inputCls}/></Field><Field label="Your full name" labelCls={labelCls}><input name="name" placeholder="Full name" required className={inputCls}/></Field></>}
   <Field label="Email" labelCls={labelCls}><input name="email" type="email" placeholder="you@company.co.za" required className={inputCls}/></Field>
   <Field label="Password" labelCls={labelCls}><input name="password" type="password" placeholder="••••••••" required className={inputCls}/></Field>
   <button disabled={busy} className={btnPrimary+" w-full py-3"}>{busy?"Please wait…":mode==="login"?"Sign in":"Create company & send verification email"}</button>
   <button type="button" onClick={toggleTheme} className={`w-full pt-1 text-sm transition hover:text-indigo-600 ${c.faint}`}>{dark?"☀  Light mode":"☾  Dark mode"}</button>
  </form></div></main>);

/* ============================================================
   11. MENU DEFINITIONS
============================================================ */
 const tabs=[["dashboard","▦","Dashboard","text-indigo-600"],["clients","◉","Clients","text-violet-500"],["transactions","⇄","Transactions","text-cyan-500"],["stock","▩","Stock","text-lime-500"],["reports","▥","Reports","text-fuchsia-500"],["documents","▧","Documents","text-sky-500"],["settings","⚙","Settings","text-rose-500"]] as const;
 const txTabs=[["invoices","▤","Invoices",invoices.length,"text-cyan-500"],["payments","◐","Payments",payments.length,"text-amber-500"],["credit","↩","Credit Notes",creditNotes.length,"text-indigo-600"],["debit","↪","Debit Notes",debitNotes.length,"text-red-500"]] as const;
 const countFor=(t:string)=>t==="clients"?clients.length:t==="transactions"?invoices.length+payments.length+creditNotes.length+debitNotes.length:t==="stock"?stock.length:t==="settings"?users.length:t==="documents"?invoices.length+clients.length:null;
 const balCell=(x:any)=>{const t=clientTotals(x.id);return<span key={x.id} className={t.bal>0?"font-medium text-amber-600 dark:text-amber-400":"font-medium text-indigo-700 dark:text-indigo-400"}>{money(t.bal)}</span>;};
 const stmtBtns=(x:any)=><span key={"a"+x.id} className="flex gap-1.5"><button className={iconBtn} onClick={()=>viewDoc(`Statement - ${x.name}`,statementHtml(x))}>View</button><button className={iconBtn} onClick={()=>printStatement(x)}>Print</button><button className={iconBtn} disabled={busy} onClick={()=>emailStatement(x)}>Email</button></span>;
 const invBtns=(i:any)=><span key={"a"+i.id} className="flex gap-1.5"><button className={iconBtn} onClick={()=>viewDoc(`Invoice ${i.number}`,invoiceHtml(i))}>View</button><button className={iconBtn} onClick={()=>printInvoice(i)}>Print</button><button className={iconBtn} disabled={busy} onClick={()=>emailInvoice(i)}>Email</button></span>;
 const payBtns=(p:any)=><span key={"a"+p.id} className="flex gap-1.5"><button className={iconBtn} onClick={()=>viewDoc("Receipt",paymentHtml(p))}>View</button><button className={iconBtn} onClick={()=>printPayment(p)}>Print</button></span>;
 const noteBtns=(n:any,kind:string)=><span key={"a"+n.id} className="flex gap-1.5"><button className={iconBtn} onClick={()=>viewDoc(`${kind} ${n.number}`,noteHtml(n,kind))}>View</button><button className={iconBtn} onClick={()=>printNote(n,kind)}>Print</button><button className={iconBtn} disabled={busy} onClick={()=>emailNote(n,kind)}>Email</button></span>;
 const statCards=(items:any[])=> <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{items.map((p:any)=><div key={String(p[0])} className={`${cardCls} border-t-2 p-5 ${p[2]}`}><p className={`text-xs font-medium uppercase tracking-widest ${p[3]}`}>{p[0]}</p><p className="mt-2 truncate text-xl font-medium">{p[1]}</p></div>)}</section>;
 const chartCard=(title:string,sub:string,body:any)=><div className={cardCls+" p-5"}><h2 className="text-base font-medium">{title}</h2><p className={`mb-4 text-xs ${c.faint}`}>{sub}</p>{body}</div>;
 const barRow=(label:string,value:number,max:number,display:string,cls:string)=><div key={label} className="mb-3"><div className="mb-1 flex justify-between gap-3 text-sm"><span className="truncate">{label}</span><span className={`shrink-0 font-medium ${c.muted}`}>{display}</span></div><div className={`h-2.5 overflow-hidden rounded-full ${c.track}`}><div className={"h-full rounded-full transition-all "+cls} style={{width:(max?Math.max(value?4:0,value/max*100):0)+"%"}}/></div></div>;
 const emptyChart=(t:string)=><p className={`py-6 text-center text-sm ${c.faint}`}>{t}</p>;

/* ============================================================
   12. MAIN SCREEN
============================================================ */
 return(<main className={shell}><div className="mx-auto grid w-[96%] max-w- gap-6 p-4 md:p-8">
  <div className={`grid gap-6 ${collapsed?"md:grid-cols-[64px_1fr]":"md:grid-cols-[212px_1fr]"}`}>
  <aside className="h-fit md:sticky md:top-8">
   <div className={`flex items-start ${collapsed?"md:flex-col md:items-center":"justify-between"} gap-3 px-1`}>
    {!collapsed&&<div className="min-w-0"><p className={labelCls}>Company</p><p className="mt-2 truncate text-base font-medium" title={companyName}>{companyName}</p><p className={`truncate text-xs ${c.faint}`}>{user.name} · {user.role||"USER"}</p>{company?.vatNo&&<p className={`truncate text-xs ${c.faint}`}>VAT {company.vatNo}</p>}</div>}
    {collapsed&&<div className="hidden h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-500 text-sm font-medium text-white md:grid" title={companyName}>{companyName.slice(0,1).toUpperCase()}</div>}
    <button onClick={toggleMenu} title={collapsed?"Expand menu":"Collapse menu"} className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-sm transition ${c.line} ${c.hover} ${c.muted}`}>{collapsed?"»":"«"}</button>
   </div>
   <nav className={`mt-6 flex gap-1 overflow-x-auto border-t pt-4 md:flex-col md:overflow-visible ${c.line}`}>
    {tabs.map(([t,icon,label,color])=><div key={t} className="shrink-0">
     <button onClick={()=>{setTab(t);if(t==="transactions")setTxOpen(o=>!o);}} title={label} className={"flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition "+(collapsed?"md:justify-center md:px-0 ":"")+(tab===t?"bg-indigo-600/10 font-medium text-indigo-800 dark:text-indigo-200":`${c.muted} ${c.hover}`)}>
      <span className={color}>{icon}</span>
      {!collapsed&&<span className="flex-1">{label}</span>}
      {!collapsed&&t==="transactions"&&<span className={`text-xs transition-transform ${c.faint} ${txOpen?"":"-rotate-90"}`}>▾</span>}
      {!collapsed&&countFor(t)!==null&&<span className={`text-xs ${c.faint}`}>{countFor(t)}</span>}
      {!collapsed&&t==="stock"&&lowStock.length>0&&<span className="rounded-full bg-amber-500/15 px-1.5 text-xs text-amber-600 dark:text-amber-400">{lowStock.length} low</span>}
     </button>
     {t==="transactions"&&txOpen&&<div className={`mt-1 flex gap-1 md:flex-col ${collapsed?"md:items-center":"md:ml-7 md:border-l md:pl-3"} ${c.line}`}>
      {txTabs.map(([st,sicon,slabel,scount,scolor])=>
       <button key={st} title={slabel} onClick={()=>{setTab("transactions");setTxTab(st);}}
        className={"flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm transition "+(collapsed?"md:justify-center md:px-2 ":"")+(tab==="transactions"&&txTab===st?"bg-indigo-600/10 font-medium text-indigo-800 dark:text-indigo-200":`${c.muted} ${c.hover}`)}>
        <span className={scolor}>{sicon}</span>
        {!collapsed&&<span className="flex-1">{slabel}</span>}
        {!collapsed&&<span className={`text-xs ${c.faint}`}>{scount}</span>}
       </button>)}
     </div>}
    </div>)}
   </nav>
   <div className={`mt-6 space-y-1 border-t pt-4 ${c.line}`}>
    <button onClick={toggleTheme} className={`w-full rounded-lg px-3 py-2 text-sm transition hover:text-indigo-600 ${collapsed?"md:text-center":"text-left"} ${c.muted} ${c.hover}`}>{collapsed?(dark?"☀":"☾"):dark?"☀  Light mode":"☾  Dark mode"}</button>
    <button onClick={async()=>{await fetch("/api/auth/logout",{method:"POST"});location.reload();}} className={`w-full rounded-lg px-3 py-2 text-sm transition hover:text-red-500 ${collapsed?"md:text-center":"text-left"} ${c.muted} ${c.hover}`}>{collapsed?"⎋":"Sign out"}</button>
   </div>
  </aside>

  <section className="min-w-0 space-y-6">
   <header className={`flex flex-wrap items-end justify-between gap-3 border-b pb-5 ${c.line}`}>
    <div><p className={labelCls}>{companyName} · {tab}{tab==="transactions"?" · "+txTab:""}{tab==="settings"?" · "+settingsTab:""}</p><h1 className="mt-1.5 text-2xl font-medium">{companyName}</h1><p className={`mt-0.5 text-sm ${c.muted}`}>Welcome, {user.name}</p></div>
    <p className={`text-sm ${c.muted}`}>Outstanding <span className={"font-medium "+(outstanding>0?"text-amber-600 dark:text-amber-400":"text-indigo-700 dark:text-indigo-400")}>{money(outstanding)}</span></p>
   </header>
   {msg&&<p className="rounded-lg border border-indigo-700/30 bg-indigo-600/10 px-4 py-2.5 text-sm text-indigo-800 dark:text-indigo-200">{msg}</p>}
   {isAdmin&&tab!=="settings"&&(!company?.vatNo||!company?.phone||!company?.address)&&<button onClick={()=>{setTab("settings");setSettingsTab("company");}} className="w-full rounded-lg border border-amber-600/30 bg-amber-500/10 px-4 py-2.5 text-left text-sm text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300">Complete your company info (VAT no, contact details, address) →</button>}
   {tab!=="stock"&&lowStock.length>0&&<button onClick={()=>setTab("stock")} className="w-full rounded-lg border border-lime-600/30 bg-lime-500/10 px-4 py-2.5 text-left text-sm text-lime-700 transition hover:bg-lime-500/20 dark:text-lime-300">{lowStock.length} stock item(s) low{outStock.length?`, ${outStock.length} out of stock`:""} →</button>}

   {tab==="dashboard"&&<>
    {statCards([["Clients",clients.length,"border-t-violet-500","text-violet-500"],["Invoiced",money(invoiced),"border-t-cyan-500","text-cyan-500"],["Paid",money(paid),"border-t-indigo-600","text-indigo-600"],["Outstanding",money(outstanding),"border-t-amber-500","text-amber-500"]])}
    {statCards([["Transactions",invoices.length+payments.length+creditNotes.length+debitNotes.length,"border-t-sky-500","text-sky-500"],["Credit notes",money(creditTotal),"border-t-indigo-600","text-indigo-600"],["Debit notes",money(debitTotal),"border-t-red-500","text-red-500"],["Stock value (selling)",money(stockValueSell),"border-t-emerald-500","text-emerald-500"]])}
    <div className={cardCls+" p-6"}><div className="flex justify-between text-sm"><span className={`font-medium ${c.muted}`}>Collection progress</span><span className="font-medium text-indigo-700 dark:text-indigo-400">{paidPct}% paid</span></div><div className={`mt-3 h-2 overflow-hidden rounded-full ${c.track}`}><div className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-cyan-500 to-violet-500 transition-all" style={{width:paidPct+"%"}}/></div><p className={`mt-3 text-sm ${c.muted}`}>{money(paid)} collected of {money(invoiced)} invoiced.</p></div>
    {chartCard("Transactions — last 6 months","Cyan = invoiced · Indigo = paid",
     <><div className="flex h-44 items-end gap-3">{months.map(m=><div key={m.key} className="flex flex-1 flex-col items-center gap-2"><div className="flex h-36 w-full items-end justify-center gap-1"><div title={`Invoiced ${money(m.inv)}`} className="w-4 rounded-t bg-gradient-to-t from-cyan-700 to-cyan-400 transition-all" style={{height:Math.max(m.inv?6:0,m.inv/maxMonth*100)+"%"}}/><div title={`Paid ${money(m.pay)}`} className="w-4 rounded-t bg-gradient-to-t from-indigo-800 to-indigo-500 transition-all" style={{height:Math.max(m.pay?6:0,m.pay/maxMonth*100)+"%"}}/></div><span className={`text-xs ${c.faint}`}>{m.label}</span></div>)}</div>
     <div className={`mt-3 grid gap-2 border-t pt-3 text-xs sm:grid-cols-3 ${c.line} ${c.muted}`}><span>This month invoiced: <b>{money(months[5].inv)}</b></span><span>This month paid: <b>{money(months[5].pay)}</b></span><span>New clients this month: <b>{months[5].clients}</b></span></div></>)}
    <div className="grid gap-4 xl:grid-cols-2">
     {chartCard("Clients — top by invoiced","Who you invoice the most",topClients.length?topClients.map(r=>barRow(r.x.name,r.t.inv,topClients[0].t.inv,`${r.invCount} inv · ${money(r.t.inv)}`,"bg-gradient-to-r from-violet-600 to-fuchsia-500")):emptyChart("No clients yet."))}
     {chartCard("Clients — biggest balances owing","Who still owes you",topDebtors.length?topDebtors.map(r=>barRow(r.x.name,r.t.bal,topDebtors[0].t.bal,money(r.t.bal),"bg-gradient-to-r from-amber-600 to-red-500")):emptyChart("Nobody owing. 🎉"))}
     {chartCard("Clients — status","Owing / settled / no invoices yet",<>
       {barRow("Owing",clientsOwing,Math.max(1,clients.length),String(clientsOwing),"bg-amber-500")}
       {barRow("Settled",clientsSettled,Math.max(1,clients.length),String(clientsSettled),"bg-indigo-600")}
       {barRow("No invoices yet",clientsNoInv,Math.max(1,clients.length),String(clientsNoInv),"bg-violet-500")}</>)}
     {chartCard("Stock — top value on hand","Qty × selling price",topStock.length?topStock.map(x=>barRow(x.name,stockQty(x)*stockSell(x),Math.max(1,stockQty(topStock[0])*stockSell(topStock[0])),`${stockQty(x)} × ${money(stockSell(x))} = ${money(stockQty(x)*stockSell(x))}`,"bg-gradient-to-r from-lime-600 to-emerald-500")):emptyChart("No stock yet. Add it on the Stock tab."))}
     {chartCard("Age analysis","Invoices by age",<>
       {barRow("Current (0-30d)",ageBucket(0),Math.max(1,invoiced),money(ageBucket(0)),"bg-indigo-600")}
       {barRow("31-60 days",ageBucket(30),Math.max(1,invoiced),money(ageBucket(30)),"bg-cyan-500")}
       {barRow("61-90 days",ageBucket(60),Math.max(1,invoiced),money(ageBucket(60)),"bg-amber-500")}
       {barRow("90+ days",ageBucket(90),Math.max(1,invoiced),money(ageBucket(90)),"bg-red-500")}</>)}
    </div>
    <h2 className="text-base font-medium">Client activity</h2>
    <List c={c} cardCls={cardCls} head={["Client","Loaded on","Invoices","Last invoice","Payments","Last payment","Invoiced","Paid","Balance","Statement"]} rows={[...clientRows].sort((a,b)=>new Date(b.x.createdAt||0).getTime()-new Date(a.x.createdAt||0).getTime()).map(r=>[r.x.name,dateStr(r.x.createdAt),r.invCount,r.lastInv?`${r.lastInv.number} · ${dateStr(r.lastInv.createdAt)}`:"—",r.payCount,r.lastPay?dateStr(r.lastPay.createdAt):"—",money(r.t.inv),money(r.t.pay),balCell(r.x),stmtBtns(r.x)])}/>
    <h2 className="text-base font-medium">Recent transactions</h2>
    <List c={c} cardCls={cardCls} head={["Date","Type","Reference","Client","Amount"]} rows={recentTx.map(t=>[dateStr(t.d),t.type,t.ref,t.client,money(t.amount)])}/>
   </>}

   {tab==="clients"&&<>
    <FormCard title={editClient?`Edit client: ${editClient.name}`:"Add client"} cardCls={cardCls} onSubmit={saveClient} cols="md:grid-cols-4">
     <Field label="Client name" labelCls={labelCls}><input key={"n"+(editClient?.id||"new")} name="name" placeholder="Client name" required defaultValue={editClient?.name||""} className={inputCls}/></Field>
     <Field label="Email" labelCls={labelCls}><input key={"e"+(editClient?.id||"new")} name="email" placeholder="Email" defaultValue={editClient?.email||""} className={inputCls}/></Field>
     <Field label="Phone" labelCls={labelCls}><input key={"p"+(editClient?.id||"new")} name="phone" placeholder="Phone" defaultValue={editClient?.phone||""} className={inputCls}/></Field>
     <div className="flex gap-2 self-end"><button disabled={busy} className={btnPrimary+" flex-1"}>{editClient?"Update client":"Add client"}</button>{editClient&&<button type="button" className={iconBtn+" px-3"} onClick={()=>setEditClient(null)}>Cancel</button>}</div>
    </FormCard>
    <List c={c} cardCls={cardCls} head={["Client","Loaded on","Email","Phone","Invoices","Invoiced","Paid","Balance","Statement","Actions"]} rows={clients.map(x=>{const t=clientTotals(x.id);return[x.name,dateStr(x.createdAt),x.email||"—",x.phone||"—",clientInvoices(x.id).length,money(t.inv),money(t.pay),balCell(x),stmtBtns(x),<span key={"act"+x.id} className="flex gap-1.5"><button className={iconBtn} onClick={()=>{setEditClient(x);window.scrollTo({top:0,behavior:"smooth"});}}>Edit</button><button className={iconBtn+" text-red-500 hover:bg-red-500/10"} disabled={busy} onClick={()=>deleteClient(x)}>Delete</button></span>];})}/></>}

   {tab==="transactions"&&<div className={`flex flex-wrap gap-6 border-b ${c.line}`}>
    {txTabs.map(([t,icon,label,count,color])=>
     <button key={t} onClick={()=>setTxTab(t)} className={"flex items-center gap-2 pb-3 text-sm transition "+(txTab===t?"font-medium text-indigo-700 border-b-2 border-indigo-600":`${c.faint} hover:text-indigo-600`)}>
      <span className={color}>{icon}</span>{label}<span className={`text-xs ${c.faint}`}>{count}</span>
     </button>)}
   </div>}

   {tab==="transactions"&&txTab==="invoices"&&<>
    <form onSubmit={saveInvoice} className={cardCls+" p-5"}>
     <h2 className="mb-4 text-base font-medium">Add invoice</h2>
     <div className="grid gap-3 md:grid-cols-3">
      <Field label="Client" labelCls={labelCls}><select name="clientId" required className={inputCls}><option value="">Select client</option>{clients.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      <Field label="INV No." labelCls={labelCls}><input name="number" value={nextInvoiceNumber} readOnly required className={inputCls+" cursor-not-allowed opacity-80"}/></Field>
      <Field label="Invoice total" labelCls={labelCls}><input value={money(invTotal)} readOnly className={inputCls+" cursor-not-allowed font-medium text-indigo-700 dark:text-indigo-400"}/></Field>
     </div>
     <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w- text-sm">
       <thead><tr>{["Stock item","SKU","Category","On hand","Qty","Selling price","Line total",""].map(h=><th key={h} className={`px-2 py-2 text-left text-xs font-medium uppercase tracking-widest ${c.faint}`}>{h}</th>)}</tr></thead>
       <tbody>{invLines.map((l,i)=><tr key={i} className={`border-t ${c.row}`}>
        <td className="min-w- px-2 py-2">
         <select value={l.stockId} onChange={e=>pickStock(i,e.target.value)} className={inputCls}>
          <option value="">— Select stock / type below —</option>
          {stock.map(x=><option key={x.id} value={x.id}>{x.sku?x.sku+" · ":""}{x.name} — {money(stockSell(x))} ({stockQty(x)} on hand)</option>)}
         </select>
                  <input value={l.description} onChange={e=>setLine(i,{description:e.target.value})} placeholder="Type description — anything you want" className={inputCls+" mt-1.5"}/>
        </td>
        <td className="px-2 py-2"><input value={l.sku} onChange={e=>setLine(i,{sku:e.target.value})} placeholder="SKU" className={inputCls+" w-28"}/></td>
        <td className="px-2 py-2"><input value={l.category} onChange={e=>setLine(i,{category:e.target.value})} placeholder="Category" className={inputCls+" w-32"}/></td>
        <td className="px-2 py-2">{l.onHand===null?"—":<span className={Number(l.qty)>Number(l.onHand)||l.onHand<=0?"font-medium text-red-500":"font-medium text-indigo-700 dark:text-indigo-400"}>{l.onHand}</span>}</td>
        <td className="px-2 py-2"><input type="number" step="0.01" min="0" value={l.qty} onChange={e=>setLine(i,{qty:e.target.value})} className={inputCls+" w-24"}/></td>
        <td className="px-2 py-2"><input type="number" step="0.01" min="0" value={l.price} onChange={e=>setLine(i,{price:e.target.value})} className={inputCls+" w-32"}/></td>
        <td className="whitespace-nowrap px-2 py-2 font-medium">{money(Number(l.qty||0)*Number(l.price||0))}</td>
        <td className="px-2 py-2"><button type="button" className={iconBtn+" text-red-500"} onClick={()=>setInvLines(ls=>ls.length>1?ls.filter((_,j)=>j!==i):[blankLine()])}>✕</button></td>
       </tr>)}</tbody>
      </table>
     </div>
     <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <button type="button" className={iconBtn+" px-4 py-2.5"} onClick={()=>setInvLines(ls=>[...ls,blankLine()])}>+ Add line</button>
      <p className={`text-sm ${c.muted}`}>Total <span className="text-base font-medium text-indigo-700 dark:text-indigo-400">{money(invTotal)}</span></p>
      <button disabled={busy} className={btnPrimary}>Add invoice</button>
     </div>
     {!stock.length&&<p className="mt-3 text-sm text-amber-600 dark:text-amber-400">No stock loaded yet — add items on the Stock tab, or type lines manually above.</p>}
    </form>
    <List c={c} cardCls={cardCls} head={["Number","Client","Date","Items","Amount","Status","Invoice"]} rows={invoices.map(i=>[i.number,clientName(i),dateStr(i.createdAt),<span key={"d"+i.id} className="whitespace-pre-line">{i.description||"—"}</span>,money(i.amount),<Status key={i.id} v={i.status}/>,invBtns(i)])}/></>}
 {tab==="transactions"&&txTab==="payments"&&<>
    <FormCard title="Add payment" cardCls={cardCls} cols="md:grid-cols-5" onSubmit={async(e:any)=>{if(await submit(e,"/api/payments")){setPayClientId("");setPayInvoiceId("");}}}>
     <Field label="Client" labelCls={labelCls}><select name="clientId" required value={payClientId} className={inputCls} onChange={e=>{setPayClientId(e.target.value);const inv=invoiceById[payInvoiceId];if(inv&&String(inv.clientId)!==e.target.value)setPayInvoiceId("");}}><option value="">Select client</option>{clients.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
     <Field label="Invoice" labelCls={labelCls}><select name="invoiceId" value={payInvoiceId} className={inputCls} onChange={e=>{setPayInvoiceId(e.target.value);const inv=invoiceById[e.target.value];if(inv?.clientId)setPayClientId(String(inv.clientId));else if(inv?.client?.id)setPayClientId(String(inv.client.id));}}><option value="">{payClientId?"No invoice (on account)":"Select client first"}</option>{payInvoices.map(i=><option key={i.id} value={i.id}>{i.number} - {clientName(i)} - {money(i.amount)}</option>)}</select></Field>
     <Field label="Amount" labelCls={labelCls}><input name="amount" type="number" step="0.01" placeholder="0.00" required className={inputCls}/></Field>
     <Field label="Reference" labelCls={labelCls}><input name="reference" placeholder="Reference" className={inputCls}/></Field>
     <button disabled={busy} className={btnPrimary+" self-end"}>Add payment</button>
    </FormCard>
    <List c={c} cardCls={cardCls} head={["Client","Date","Invoice","Amount","Method","Reference","Receipt"]} rows={payments.map(p=>[clientName(p),dateStr(p.createdAt),p.invoice?.number||invoiceById[String(p.invoiceId)]?.number||"On account",money(p.amount),p.method||"-",p.reference||"-",payBtns(p)])}/></>}

   {tab==="transactions"&&txTab==="credit"&&<>
 <form onSubmit={saveCreditNote} className={cardCls+" p-5"}>
  <h2 className="mb-4 text-base font-medium">Add credit note — reduces client balance, returns stock</h2>
  <div className="grid gap-3 md:grid-cols-4">
   <Field label="Client *" labelCls={labelCls}><select required value={cnClientId} onChange={e=>setCnClientId(e.target.value)} className={inputCls}><option value="">Select client</option>{clients.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
   <Field label="CN No." labelCls={labelCls}><input name="number" value={nextCreditNumber} readOnly className={inputCls+" cursor-not-allowed opacity-80"}/></Field>
   <Field label="Reason *" labelCls={labelCls}><input name="reason" required placeholder="e.g. Goods returned" className={inputCls}/></Field>
   <Field label="Credit total" labelCls={labelCls}><input value={money(cnTotal)} readOnly className={inputCls+" cursor-not-allowed font-medium text-indigo-700 dark:text-indigo-400"}/></Field>
  </div>
  <div className="mt-5 overflow-x-auto"><table className="w-full min-w- text-sm">
   <thead><tr>{["Returned stock item","On hand","Qty returned","Price","Line total",""].map(h=><th key={h} className={`px-2 py-2 text-left text-xs font-medium uppercase tracking-widest ${c.faint}`}>{h}</th>)}</tr></thead>
   <tbody>{cnLines.map((l,i)=><tr key={i} className={`border-t ${c.row}`}>
    <td className="min-w- px-2 py-2"><select value={l.stockId} onChange={e=>pickCnStock(i,e.target.value)} className={inputCls}>
      <option value="">— No stock return (amount only below) —</option>
      {stock.map(x=><option key={x.id} value={x.id}>{x.sku?x.sku+" · ":""}{x.name} — {money(stockSell(x))} ({stockQty(x)} on hand)</option>)}
     </select></td>
    <td className="px-2 py-2">{l.onHand===null?"—":<span className="font-medium text-emerald-600 dark:text-emerald-400">{l.onHand} → {Number(l.onHand)+Number(l.qty||0)}</span>}</td>
    <td className="px-2 py-2"><input type="number" step="0.01" min="0" value={l.qty} onChange={e=>setCnLine(i,{qty:e.target.value})} className={inputCls+" w-24"}/></td>
    <td className="px-2 py-2"><input type="number" step="0.01" min="0" value={l.price} onChange={e=>setCnLine(i,{price:e.target.value})} className={inputCls+" w-32"}/></td>
    <td className="whitespace-nowrap px-2 py-2 font-medium">{money(Number(l.qty||0)*Number(l.price||0))}</td>
    <td className="px-2 py-2"><button type="button" className={iconBtn+" text-red-500"} onClick={()=>setCnLines(ls=>ls.length>1?ls.filter((_,j)=>j!==i):[blankLine()])}>✕</button></td>
   </tr>)}</tbody></table></div>
  <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
   <button type="button" className={iconBtn+" px-4 py-2.5"} onClick={()=>setCnLines(ls=>[...ls,blankLine()])}>+ Add line</button>
   <Field label="Or manual amount (no stock)" labelCls={labelCls}><input name="amount" type="number" step="0.01" placeholder="0.00" className={inputCls+" w-36"}/></Field>
   <button disabled={busy} className={btnPrimary}>Add credit note</button>
  </div>
 </form>
 {/* existing creditNotes List unchanged */}
</>}

   {tab==="transactions"&&txTab==="credit"&&<>
    <FormCard title="Add credit note — reduces client balance" cardCls={cardCls} cols="md:grid-cols-5" onSubmit={(e:any)=>saveNote(e,"/api/credit-notes")}>
     <Field label="Client *" labelCls={labelCls}><select name="clientId" required className={inputCls}><option value="">Select client</option>{clients.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
     <Field label="CN No." labelCls={labelCls}><input name="number" value={nextCreditNumber} readOnly className={inputCls+" cursor-not-allowed opacity-80"}/></Field>
     <Field label="Amount *" labelCls={labelCls}><input name="amount" type="number" step="0.01" min="0.01" required placeholder="0.00" className={inputCls}/></Field>
     <Field label="Reason *" labelCls={labelCls}><input name="reason" required placeholder="e.g. Goods returned / overcharged" className={inputCls}/></Field>
     <button disabled={busy} className={btnPrimary+" self-end"}>Add credit note</button>
    </FormCard>
    <List c={c} cardCls={cardCls} head={["Number","Client","Date","Reason","Amount","Actions"]} rows={creditNotes.map(n=>[n.number,clientName(n),dateStr(n.createdAt),n.reason||"—",<span key={n.id} className="font-medium text-indigo-700 dark:text-indigo-400">-{money(n.amount)}</span>,noteBtns(n,"Credit Note")])}/></>}

   {tab==="transactions"&&txTab==="debit"&&<>
    <FormCard title="Add debit note — increases client balance" cardCls={cardCls} cols="md:grid-cols-5" onSubmit={(e:any)=>saveNote(e,"/api/debit-notes")}>
     <Field label="Client *" labelCls={labelCls}><select name="clientId" required className={inputCls}><option value="">Select client</option>{clients.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
     <Field label="DN No." labelCls={labelCls}><input name="number" value={nextDebitNumber} readOnly className={inputCls+" cursor-not-allowed opacity-80"}/></Field>
     <Field label="Amount *" labelCls={labelCls}><input name="amount" type="number" step="0.01" min="0.01" required placeholder="0.00" className={inputCls}/></Field>
     <Field label="Reason *" labelCls={labelCls}><input name="reason" required placeholder="e.g. Undercharged / delivery fee" className={inputCls}/></Field>
     <button disabled={busy} className={btnPrimary+" self-end"}>Add debit note</button>
    </FormCard>
    <List c={c} cardCls={cardCls} head={["Number","Client","Date","Reason","Amount","Actions"]} rows={debitNotes.map(n=>[n.number,clientName(n),dateStr(n.createdAt),n.reason||"—",<span key={n.id} className="font-medium text-red-500">+{money(n.amount)}</span>,noteBtns(n,"Debit Note")])}/></>}

   {tab==="stock"&&<>
    {statCards([["Stock items",stock.length,"border-t-lime-500","text-lime-500"],["Units on hand",stockUnits,"border-t-emerald-500","text-emerald-500"],["Value at cost",money(stockValueCost),"border-t-cyan-500","text-cyan-500"],["Value at selling",money(stockValueSell),"border-t-indigo-600","text-indigo-600"]])}
    <FormCard title={editStock?`Edit stock: ${editStock.name}`:"Add stock item"} cardCls={cardCls} onSubmit={saveStock} cols="md:grid-cols-4">
     <Field label="Item name" labelCls={labelCls}><input key={"sn"+(editStock?.id||"new")} name="name" placeholder="Item name" required defaultValue={editStock?.name||""} className={inputCls}/></Field>
     <Field label="SKU / Code" labelCls={labelCls}><input key={"ss"+(editStock?.id||"new")} name="sku" placeholder="SKU" defaultValue={editStock?.sku||""} className={inputCls}/></Field>
     <Field label="Category" labelCls={labelCls}><input key={"sc"+(editStock?.id||"new")} name="category" placeholder="Category" defaultValue={editStock?.category||""} className={inputCls}/></Field>
     <Field label="Quantity on hand" labelCls={labelCls}><input key={"sq"+(editStock?.id||"new")} name="quantity" type="number" step="0.01" placeholder="0" required defaultValue={editStock?stockQty(editStock):""} className={inputCls}/></Field>
     <Field label="Cost price" labelCls={labelCls}><input key={"scp"+(editStock?.id||"new")} name="costPrice" type="number" step="0.01" placeholder="0.00" defaultValue={editStock?stockCost(editStock):""} className={inputCls}/></Field>
     <Field label="Selling price" labelCls={labelCls}><input key={"ssp"+(editStock?.id||"new")} name="sellingPrice" type="number" step="0.01" placeholder="0.00" defaultValue={editStock?stockSell(editStock):""} className={inputCls}/></Field>
     <Field label="Reorder level (low warning)" labelCls={labelCls}><input key={"sr"+(editStock?.id||"new")} name="reorderLevel" type="number" step="0.01" placeholder="5" defaultValue={editStock?stockReorder(editStock):5} className={inputCls}/></Field>
     <div className="flex gap-2 self-end"><button disabled={busy} className={btnPrimary+" flex-1"}>{editStock?"Update stock":"Add stock"}</button>{editStock&&<button type="button" className={iconBtn+" px-3"} onClick={()=>setEditStock(null)}>Cancel</button>}</div>
    </FormCard>
    <div className={cardCls+" p-4"}><input value={stockQ} onChange={e=>setStockQ(e.target.value)} placeholder="Search stock by name, SKU or category…" className={inputCls}/></div>
    <List c={c} cardCls={cardCls} head={["Item","SKU","Category","Qty","Cost","Selling","Value (selling)","Status","Actions"]} rows={shownStock.map(x=>[x.name,x.sku||"—",x.category||"—",<span key={"q"+x.id} className={stockQty(x)<=0?"font-medium text-red-500":stockQty(x)<=stockReorder(x)?"font-medium text-amber-600 dark:text-amber-400":"font-medium text-indigo-700 dark:text-indigo-400"}>{stockQty(x)}</span>,money(stockCost(x)),money(stockSell(x)),money(stockQty(x)*stockSell(x)),<Status key={"st"+x.id} v={stockQty(x)<=0?"OVERDUE":stockQty(x)<=stockReorder(x)?"LOW":"PAID"}/>,<span key={"act"+x.id} className="flex gap-1.5"><button className={iconBtn} onClick={()=>{setEditStock(x);window.scrollTo({top:0,behavior:"smooth"});}}>Edit</button><button className={iconBtn+" text-red-500 hover:bg-red-500/10"} disabled={busy} onClick={()=>deleteStock(x)}>Delete</button></span>])}/>
   </>}

   {tab==="reports"&&<>
    <div className={cardCls+" flex flex-wrap items-end gap-3 p-5"}><Field label="Month" labelCls={labelCls}><input type="month" value={reportMonth} onChange={e=>setReportMonth(e.target.value)} className={inputCls}/></Field><button className={btnPrimary} onClick={()=>viewDoc(`Financial Report ${reportMonth}`,reportHtml())}>View report</button><button className={iconBtn+" px-4 py-2.5"} onClick={printReport}>Print report</button><button className={iconBtn+" px-4 py-2.5"} onClick={()=>setReportMonth("")}>All time</button></div>
    {statCards([["Invoiced (month)",money(rInvoiced),"border-t-cyan-500","text-cyan-500"],["Paid (month)",money(rPaid),"border-t-indigo-600","text-indigo-600"],["Credit notes (month)",money(rCredit),"border-t-indigo-600","text-indigo-600"],["Debit notes (month)",money(rDebit),"border-t-red-500","text-red-500"]])}
    <div className={cardCls+" p-6"}><h2 className="mb-4 text-base font-medium">Age analysis (invoices)</h2><div className="grid gap-3 text-sm sm:grid-cols-4">{[["Current (0-30d)",ageBucket(0)],["31-60 days",ageBucket(30)],["61-90 days",ageBucket(60)],["90+ days",ageBucket(90)]].map((p:any)=><div key={p[0]}><p className={c.faint}>{p[0]}</p><p className="mt-1 font-medium">{money(p[1])}</p></div>)}</div></div>
    <List c={c} cardCls={cardCls} head={["Client","Loaded on","Invoices","Invoiced","Paid","Balance","Statement"]} rows={[...clientRows].sort((a,b)=>b.t.bal-a.t.bal).map(r=>[r.x.name,dateStr(r.x.createdAt),r.invCount,money(r.t.inv),money(r.t.pay),balCell(r.x),stmtBtns(r.x)])}/></>}

   {tab==="documents"&&<>
    <div className={cardCls+" flex flex-wrap gap-3 p-5"}><button className={btnPrimary} onClick={printAllInvoices}>Print all invoices ({invoices.length})</button><button className={iconBtn+" px-4 py-2.5"} disabled={busy} onClick={emailAllInvoices}>Email all invoices</button><button className={btnPrimary} onClick={printAllStatements}>Print all statements ({clients.length})</button><button className={iconBtn+" px-4 py-2.5"} disabled={busy} onClick={emailAllStatements}>Email all statements</button></div>
    <h2 className="text-base font-medium">Invoices</h2>
    <List c={c} cardCls={cardCls} head={["Number","Client","Date","Amount","Status","Actions"]} rows={invoices.map(i=>[i.number,clientName(i),dateStr(i.createdAt),money(i.amount),<Status key={i.id} v={i.status}/>,invBtns(i)])}/>
    <h2 className="text-base font-medium">Credit Notes</h2>
    <List c={c} cardCls={cardCls} head={["Number","Client","Date","Reason","Amount","Actions"]} rows={creditNotes.map(n=>[n.number,clientName(n),dateStr(n.createdAt),n.reason||"—",money(n.amount),noteBtns(n,"Credit Note")])}/>
    <h2 className="text-base font-medium">Debit Notes</h2>
    <List c={c} cardCls={cardCls} head={["Number","Client","Date","Reason","Amount","Actions"]} rows={debitNotes.map(n=>[n.number,clientName(n),dateStr(n.createdAt),n.reason||"—",money(n.amount),noteBtns(n,"Debit Note")])}/>
    <h2 className="text-base font-medium">Statements</h2>
    <List c={c} cardCls={cardCls} head={["Client","Loaded on","Email","Invoices","Invoiced","Paid","Balance","Actions"]} rows={clientRows.map(r=>[r.x.name,dateStr(r.x.createdAt),r.x.email||"—",r.invCount,money(r.t.inv),money(r.t.pay),balCell(r.x),stmtBtns(r.x)])}/>
    <h2 className="text-base font-medium">Payments / receipts</h2>
    <List c={c} cardCls={cardCls} head={["Client","Date","Invoice","Amount","Method","Reference","Receipt"]} rows={payments.map(p=>[clientName(p),dateStr(p.createdAt),p.invoice?.number||invoiceById[String(p.invoiceId)]?.number||"On account",money(p.amount),p.method||"—",p.reference||"—",payBtns(p)])}/></>}

   {tab==="settings"&&<>
    <div className={`flex gap-6 border-b ${c.line}`}>
     {[["company","⌂","Company","text-emerald-500"],["users","⚿","Users","text-rose-500"]].map(([t,icon,label,color])=>
      <button key={t} onClick={()=>setSettingsTab(t)} className={"flex items-center gap-2 pb-3 text-sm transition "+(settingsTab===t?"font-medium text-indigo-700 border-b-2 border-indigo-600":`${c.faint} hover:text-indigo-600`)}>
       <span className={color}>{icon}</span>{label}{t==="users"&&<span className={`text-xs ${c.faint}`}>{users.length}</span>}
      </button>)}
    </div>
       {settingsTab==="users"&&<>
     {isAdmin?<FormCard title={editUser?`Edit user: ${editUser.name}`:`Create user for ${companyName}`} cardCls={cardCls} onSubmit={saveUser} cols="md:grid-cols-5">
      <Field label="Full name" labelCls={labelCls}><input key={"un"+(editUser?.id||"new")} name="name" placeholder="Full name" required defaultValue={editUser?.name||""} className={inputCls}/></Field>
      <Field label="Email" labelCls={labelCls}><input key={"ue"+(editUser?.id||"new")} name="email" type="email" placeholder="Email" required defaultValue={editUser?.email||""} className={inputCls}/></Field>
      <Field label={editUser?"New password (leave blank to keep)":"Password"} labelCls={labelCls}><input key={"up"+(editUser?.id||"new")} name="password" type="password" placeholder={editUser?"•••••••• (unchanged)":"Password"} required={!editUser} className={inputCls}/></Field>
      <Field label="Role" labelCls={labelCls}><select key={"ur"+(editUser?.id||"new")} name="role" defaultValue={editUser?.role||"USER"} disabled={!!editUser&&String(editUser.id)===String(user?.id)} className={inputCls}><option value="USER">User</option><option value="ADMIN">Admin</option></select></Field>
      <div className="flex gap-2 self-end"><button disabled={busy} className={btnPrimary+" flex-1"}>{editUser?"Update user":"Create user"}</button>{editUser&&<button type="button" className={iconBtn+" px-3"} onClick={()=>setEditUser(null)}>Cancel</button>}</div>
      {editUser&&String(editUser.id)===String(user?.id)&&<p className={`text-xs md:col-span-5 ${c.faint}`}>This is your own account — your role is locked so you cannot demote yourself.</p>}
     </FormCard>
     :<p className={`rounded-lg border px-4 py-3 text-sm ${c.line} ${c.muted}`}>Only a company admin can create, edit or delete users. You can see who belongs to {companyName} below.</p>}
     <List c={c} cardCls={cardCls} head={isAdmin?["Name","Email","Role","Actions"]:["Name","Email","Role"]} rows={users.map(u=>{const row=[<span key={"n"+u.id}>{u.name}{String(u.id)===String(user?.id)&&<span className={`ml-2 text-xs ${c.faint}`}>(you)</span>}</span>,u.email,<Status key={u.id} v={u.role}/>];if(isAdmin)row.push(<span key={"act"+u.id} className="flex gap-1.5"><button className={iconBtn} onClick={()=>{setEditUser(u);window.scrollTo({top:0,behavior:"smooth"});}}>Edit</button><button className={iconBtn+" text-red-500 hover:bg-red-500/10 disabled:opacity-40"} disabled={busy||String(u.id)===String(user?.id)} title={String(u.id)===String(user?.id)?"You cannot delete yourself":"Delete user"} onClick={()=>deleteUser(u)}>Delete</button></span>);return row;})}/></>}
    {settingsTab==="company"&&<form key={company?.id||"none"} onSubmit={saveCompany} className={cardCls+" space-y-6 p-6"}>
     <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-medium">Company info</h2>{!isAdmin&&<span className={`text-xs ${c.faint}`}>Read only — only admin can edit</span>}</div>
     <fieldset disabled={!isAdmin} className="space-y-6">
      <div><p className="mb-3 text-xs font-medium uppercase tracking-widest text-indigo-600">Business</p><div className="grid gap-3 md:grid-cols-3">
       <Field label="Company name *" labelCls={labelCls}><input name="name" defaultValue={company?.name||companyName} required className={inputCls}/></Field>
       <Field label="Trading name" labelCls={labelCls}><input name="tradingName" defaultValue={company?.tradingName||""} placeholder="Trading as" className={inputCls}/></Field>
       <Field label="Registration no" labelCls={labelCls}><input name="regNo" defaultValue={company?.regNo||""} placeholder="2020/123456/07" className={inputCls}/></Field>
       <Field label="VAT no" labelCls={labelCls}><input name="vatNo" defaultValue={company?.vatNo||""} placeholder="4xxxxxxxxx" className={inputCls}/></Field>
       <Field label="Tax no" labelCls={labelCls}><input name="taxNo" defaultValue={company?.taxNo||""} placeholder="Tax reference" className={inputCls}/></Field>
       <Field label="Website" labelCls={labelCls}><input name="website" defaultValue={company?.website||""} placeholder="www.company.co.za" className={inputCls}/></Field></div></div>
      <div><p className="mb-3 text-xs font-medium uppercase tracking-widest text-violet-500">Contact details</p><div className="grid gap-3 md:grid-cols-3">
       <Field label="Email" labelCls={labelCls}><input name="email" type="email" defaultValue={company?.email||""} placeholder="info@company.co.za" className={inputCls}/></Field>
       <Field label="Phone" labelCls={labelCls}><input name="phone" defaultValue={company?.phone||""} placeholder="021 000 0000" className={inputCls}/></Field>
       <Field label="Postal code" labelCls={labelCls}><input name="postalCode" defaultValue={company?.postalCode||""} placeholder="8000" className={inputCls}/></Field>
       <div className="md:col-span-2"><Field label="Address" labelCls={labelCls}><input name="address" defaultValue={company?.address||""} placeholder="Street address" className={inputCls}/></Field></div>
       <Field label="City" labelCls={labelCls}><input name="city" defaultValue={company?.city||""} placeholder="Cape Town" className={inputCls}/></Field></div></div>
      <div><p className="mb-3 text-xs font-medium uppercase tracking-widest text-amber-500">Banking details (for invoices)</p><div className="grid gap-3 md:grid-cols-4">
       <Field label="Bank" labelCls={labelCls}><input name="bankName" defaultValue={company?.bankName||""} placeholder="Bank name" className={inputCls}/></Field>
       <Field label="Account name" labelCls={labelCls}><input name="accountName" defaultValue={company?.accountName||""} placeholder="Account holder" className={inputCls}/></Field>
       <Field label="Account no" labelCls={labelCls}><input name="accountNo" defaultValue={company?.accountNo||""} placeholder="Account number" className={inputCls}/></Field>
       <Field label="Branch code" labelCls={labelCls}><input name="branchCode" defaultValue={company?.branchCode||""} placeholder="Branch code" className={inputCls}/></Field></div></div>
     </fieldset>
     {isAdmin&&<button disabled={busy} className={btnPrimary}>{busy?"Saving…":"Save company info"}</button>}
    </form>}
   </>}

   {preview&&<div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-3" onClick={()=>setPreview(null)}>
    <div className="flex h-[80%] w-[80%] max-w-[80%] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={e=>e.stopPropagation()}>
     <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-5 py-3">
      <p className="truncate text-sm font-medium text-stone-800">{preview.title}</p>
      <div className="flex shrink-0 gap-2">
       <button className={btnPrimary} onClick={()=>printHtml(preview.title,preview.html)}>Print</button>
       <button className="rounded-md border border-stone-200 px-3 py-1 text-xs text-stone-600 transition hover:bg-stone-100" onClick={()=>setPreview(null)}>✕ Close</button>
      </div>
     </div>
     <iframe title={preview.title} className="w-full flex-1 bg-slate-200" srcDoc={`<!doctype html><html><head><style>${docCss}</style></head><body>${preview.html}</body></html>`}/>
    </div>
   </div>}
  </section>
  </div>
 </div></main>);
}
/* ============================================================
   13. SMALL COMPONENTS
============================================================ */
function Field({label,labelCls,children}:any){return<label className="space-y-1.5 block"><span className={labelCls}>{label}</span>{children}</label>;}
function FormCard({title,cols,onSubmit,children,cardCls}:any){return<form onSubmit={onSubmit} className={cardCls+" p-5"}><h2 className="mb-4 text-base font-medium">{title}</h2><div className={"grid gap-3 "+cols}>{children}</div></form>;}
function Status({v}:{v:any}){const s=String(v||"").toUpperCase();const cls=s.includes("PAID")||s==="ADMIN"?"border-indigo-700/40 bg-indigo-600/10 text-indigo-800 dark:text-indigo-300":s.includes("OVERDUE")?"border-red-600/30 bg-red-600/10 text-red-600 dark:text-red-300":"border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";return<span className={"rounded-full border px-2 py-0.5 text-xs font-medium uppercase tracking-wider "+cls}>{v==="PAID"?"IN STOCK":v==="OVERDUE"?"OUT":v||"—"}</span>;}
function List({head,rows,c,cardCls}:any){return<div className={cardCls+" max-h- overflow-auto"}><table className="w-full min-w- text-sm"><thead className={`sticky top-0 ${c.head}`}><tr>{head.map((h:string)=><th key={h} className={`px-5 py-3 text-left text-xs font-medium uppercase tracking-widest ${c.faint}`}>{h}</th>)}</tr></thead><tbody>{rows.map((r:any[],i:number)=><tr key={i} className={`border-t transition ${c.row}`}>{r.map((cell,j)=><td key={j} className={"px-5 py-3 "+(j===0?"font-medium":c.muted)}>{cell}</td>)}</tr>)}</tbody></table>{!rows.length&&<div className="p-10 text-center"><p className="text-sm font-medium">Nothing yet</p><p className={`mt-1 text-sm ${c.faint}`}>Add your first record above.</p></div>}</div>;}
