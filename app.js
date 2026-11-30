const $ = (id) => document.getElementById(id);
const currency = (n) => new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(n||0));
let parsed = null;

function parsePhrase(raw) {
  const s = raw.toLowerCase().replace(/₹/g," rupees ").replace(/,/g," ");
  const kind = /\b(sold|sell|sale|becha|बेचा)\b/.test(s) ? "sale" :
    /\b(waste|spoiled|rotten|kharab|फेंक|खराब)\b/.test(s) ? "waste" :
    /\b(expense|spent|transport| किराया|kharcha|खर्च)\b/.test(s) ? "expense" : "purchase";
  const numbers = [...s.matchAll(/\d+(?:\.\d+)?/g)].map(m=>({value:Number(m[0]),index:m.index}));
  if (!numbers.length) return {error:"I couldn't find a quantity or amount. Please include both, then check the fields."};
  const unitMatch = s.match(/\b(kg|kgs|kilo|kilogram|dozen|piece|pieces|crate|packet|litre|liter)\b/);
  const unit = unitMatch ? (["kilo","kilogram","kgs"].includes(unitMatch[1])?"kg":unitMatch[1]) : "unit";
  const quantity = numbers.length > 1 ? numbers[0].value : 1;
  const amount = numbers.length > 1 ? numbers[numbers.length-1].value : numbers[0].value;
  let item = "general item";
  const known = ["tomatoes","tomato","potatoes","potato","onions","onion","apples","apple","bananas","banana","आलू","टमाटर","प्याज"];
  const found = known.find(w=>s.includes(w));
  if(found) item = ({tomato:"tomatoes",potato:"potatoes",onion:"onions",apple:"apples",banana:"bananas"}[found]||found);
  else if(kind==="expense") item="general expense";
  const note = raw.trim();
  return {kind,item,quantity,unit,amount,note};
}

function showReview(data) {
  if(data.error){$("message").textContent=data.error;return;}
  parsed=data;
  $("kind").value=data.kind; $("item").value=data.item; $("quantity").value=data.quantity;
  $("unit").value=data.unit; $("amount").value=data.amount; $("note").value=data.note||"";
  $("review").classList.remove("hidden"); $("message").textContent="Please check the details before saving.";
}
$("parse").addEventListener("click",()=>showReview(parsePhrase($("phrase").value)));
$("phrase").addEventListener("keydown",e=>{if(e.key==="Enter")$("parse").click();});

$("save").addEventListener("click", async ()=>{
  const payload={kind:$("kind").value,item:$("item").value,quantity:$("quantity").value,unit:$("unit").value,amount:$("amount").value,note:$("note").value};
  try{
    const r=await fetch("/api/transactions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const data=await r.json(); if(!r.ok) throw new Error(data.error||"Could not save");
    $("message").textContent="Saved successfully. Your totals and stock have been updated.";
    $("review").classList.add("hidden"); $("phrase").value=""; await refresh();
  }catch(e){$("message").textContent=e.message;}
});

async function refresh(){
  const [s,t,k]=await Promise.all([fetch("/api/summary").then(r=>r.json()),fetch("/api/transactions").then(r=>r.json()),fetch("/api/stock").then(r=>r.json())]);
  $("sales").textContent=currency(s.sales); $("purchases").textContent=currency(s.purchases);
  $("expenses").textContent=currency(s.expenses); $("net").textContent=currency(s.estimated_net);
  $("count").textContent=`${s.transaction_count} ENTRIES`;
  $("history").innerHTML=t.transactions.length?t.transactions.map(x=>`<div class="history-row"><div><strong>${escapeHtml(x.item)}</strong><small>${escapeHtml(x.quantity)} ${escapeHtml(x.unit)} · ${new Date(x.created_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</small></div><div style="text-align:right"><span class="tag">${escapeHtml(x.kind)}</span><strong style="display:block;margin-top:5px">${currency(x.amount)}</strong></div></div>`).join(""):'<p class="empty">Your saved entries will appear here.</p>';
  $("stock").innerHTML=k.stock.length?k.stock.map(x=>`<div class="stock-row"><div><strong>${escapeHtml(x.item)}</strong><small>Available stock</small></div><span class="qty">${Number(x.available).toLocaleString("en-IN")} ${escapeHtml(x.unit)}</span></div>`).join(""):'<p class="empty">No stock recorded yet. Add a purchase to get started.</p>';
}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

document.querySelectorAll("[data-question]").forEach(b=>b.addEventListener("click",async()=>{
  const q=b.dataset.question.toLowerCase(), s=await fetch("/api/summary").then(r=>r.json()), stock=await fetch("/api/stock").then(r=>r.json());
  let answer;
  if(q.includes("stock")) answer=stock.stock.length?stock.stock.map(x=>`${x.item}: ${x.available} ${x.unit}`).join(" · "):"No stock has been recorded yet.";
  else if(q.includes("net")) answer=`Your estimated net for today is ${currency(s.estimated_net)}. This is sales minus purchases and expenses, not formal accounting profit.`;
  else answer=`You recorded ${currency(s.sales)} in sales today across ${s.transaction_count} entries.`;
  $("answer").textContent=answer;
  if("speechSynthesis" in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(answer));}
}));

const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SpeechRecognition){
  const recognition=new SpeechRecognition(); recognition.lang="hi-IN"; recognition.interimResults=false; recognition.maxAlternatives=1;
  $("mic").addEventListener("click",()=>{
    try{$("voice-title").textContent="Listening…";$("mic").classList.add("listening");recognition.start();}catch(e){$("voice-title").textContent="Please try again";}
  });
  recognition.onresult=e=>{const text=e.results[0][0].transcript;$("phrase").value=text;$("voice-title").textContent="I heard you";showReview(parsePhrase(text));};
  recognition.onerror=()=>{$("voice-title").textContent="Voice input unavailable";$("message").textContent="Try typing your entry instead.";};
  recognition.onend=()=>{$("mic").classList.remove("listening");if($("voice-title").textContent==="Listening…")$("voice-title").textContent="Tap to speak";};
}else{
  $("mic").addEventListener("click",()=>{$("voice-title").textContent="Voice input not supported here";$("message").textContent="Please use Chrome or type your transaction below.";});
}
refresh().catch(()=>{$("message").textContent="Could not connect to the local service. Refresh the page.";});
