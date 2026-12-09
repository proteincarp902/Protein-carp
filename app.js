

const app = document.getElementById("app");

let chefSections = [];
let chefs = [];
let warehouseItems = [];
let menuItems = [];
let warehouseOrders = [];
let dismissedAlerts = [];
let cleaningTasks = [];
let cleaningLogs = [];
let operationTasks = [];
let operationLogs = [];
let productionLogs = [];
let wasteLogs = [];
let warehouseStaff = [];
let internalDestinations = [];
let internalIssues = [];

let systemSettings = {
  adminPassword: "0000",
  warehousePassword: "1111",
  orderCounter: 1001
};

let currentChef = null;
let currentCart = [];
let productionDraft = [];
let internalIssueCart = [];
let operationRunDraft = {};

var chatMessages = [], branches = [], currentBranch = "main", settingsBranch = "main", pcScope = "all", pcRaw = {};
let currentBackFn = "renderHome()";
let isPhoneBack = false;

let lastWarehouseNewCount = null;
let lastSystemCounts = null;
let uxAudioContext = null;

function ensureUxStyle(){
  if(document.getElementById("proteinUxStyle")) return;
  const style=document.createElement("style");
  style.id="proteinUxStyle";
  style.textContent=`
    .order-badge{position:absolute;top:17px;right:50%;transform:translateX(43px);min-width:28px;height:28px;padding:0 8px;border-radius:999px;background:#E53935;color:#fff;border:3px solid #fff;box-shadow:0 10px 20px rgba(229,57,53,.28);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;z-index:5}
    .warehouse-home-card{overflow:visible!important}
    #toastHost{position:fixed;top:18px;left:18px;z-index:99999;display:grid;gap:10px;max-width:min(360px,calc(100vw - 36px))}
    .toast-item{display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.96);border:1px solid rgba(255,255,255,.8);box-shadow:0 18px 45px rgba(18,51,37,.18);border-radius:20px;padding:12px 14px;transform:translateY(-12px);opacity:0;transition:.25s ease;backdrop-filter:blur(14px)}
    .toast-item.show{transform:translateY(0);opacity:1}
    .toast-icon{width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#43A94D;color:white;font-weight:900;flex:none}
    .toast-warn .toast-icon{background:#F4C542;color:#1B4D32}
    .toast-error .toast-icon{background:#E53935}
    .toast-text{font-weight:900;color:#1B4D32;line-height:1.6}
    .task-list{display:grid;gap:12px}
    .task-check-card{display:grid!important;grid-template-columns:auto 1fr;gap:12px;align-items:center;background:rgba(255,255,255,.94);border:1px solid rgba(255,255,255,.78);border-radius:24px;padding:16px;box-shadow:0 10px 28px rgba(18,51,37,.10);margin:0!important;color:#1B4D32}
    .task-check-card input{display:none}
    .task-check-ui{width:28px;height:28px;border-radius:9px;border:2px solid #43A94D;display:inline-flex;align-items:center;justify-content:center;background:white}
    .task-check-card input:checked + .task-check-ui{background:#43A94D;border-color:#43A94D}
    .task-check-card input:checked + .task-check-ui::after{content:"✓";color:white;font-weight:900}
    .task-text{display:grid;gap:3px}
    .task-text small{color:#72806D;font-weight:800;font-size:14px}
    .issue-box{background:rgba(255,246,214,.55)!important;border:1px solid rgba(244,197,66,.32)!important}
    .issue-row{display:grid;grid-template-columns:1fr 120px;gap:10px;align-items:center;border-bottom:1px solid #e5eadb;padding:10px 0}
    .issue-row input{margin:0!important;text-align:center}
    .issued-display{text-align:left;display:grid;gap:4px}
    .issued-display b:last-child{color:#2E7D32}

    .admin-actions{position:relative;margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .admin-menu-wrap{position:relative;display:inline-block}
    .admin-menu-btn{min-width:44px!important;padding:8px 12px!important;font-size:20px!important;line-height:1!important}
    .admin-menu{display:none;position:absolute;right:0;left:auto;top:48px;bottom:auto;min-width:190px;width:max-content;max-width:260px;background:rgba(255,255,255,.98);border:1px solid rgba(18,51,37,.12);box-shadow:0 18px 45px rgba(18,51,37,.18);border-radius:18px;padding:8px;z-index:999999}
    .admin-menu.show{display:grid;gap:6px}
    .admin-menu .btn{width:100%;min-height:40px;font-size:14px;padding:8px 12px;text-align:right}
    .printed-chip{display:inline-flex;align-items:center;gap:5px;border-radius:999px;background:#EFF9F0;color:#1B4D32;font-weight:900;padding:6px 10px;font-size:12px}
    .danger-btn{color:#B91C1C!important}
    @media(max-width:700px){.issue-row{grid-template-columns:1fr}.issue-row input{text-align:right}}
  `;
  document.head.appendChild(style);
}

function showToast(message, type="success"){
  ensureUxStyle();
  let host=document.getElementById("toastHost");
  if(!host){host=document.createElement("div");host.id="toastHost";document.body.appendChild(host);}
  const item=document.createElement("div");
  item.className=`toast-item toast-${type}`;
  item.innerHTML=`<div class="toast-icon">${type==="error"?"!":type==="warn"?"⚠":"✓"}</div><div class="toast-text">${message}</div>`;
  host.appendChild(item);
  setTimeout(()=>item.classList.add("show"),20);
  setTimeout(()=>{item.classList.remove("show");setTimeout(()=>item.remove(),280);},2600);
}

function notifyWarehouseNewOrder(order){
  if(document.querySelector(".pc60-tabs,.pc60-login")) return;
  showToast(`📦 طلب جديد للمستودع${order?.section ? " - "+order.section : ""}${order?.chefName ? " / "+order.chefName : ""}`,"warn");
  try{if(navigator.vibrate) navigator.vibrate([140,60,140]);}catch(e){}
  try{
    uxAudioContext = uxAudioContext || new (window.AudioContext||window.webkitAudioContext)();
    const ctx=uxAudioContext, osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type="sine"; osc.frequency.value=880;
    gain.gain.setValueAtTime(0.0001,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.16,ctx.currentTime+0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.28);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime+0.3);
  }catch(e){}
}

function getCleaningBnText(text){return cleaningBn[text] || "";}

function notifySystem(message,type="warn"){
  if(document.querySelector(".pc60-tabs,.pc60-login")) return;
  showToast(message,type);
  try{if(navigator.vibrate) navigator.vibrate([100,50,100]);}catch(e){}
  try{
    uxAudioContext = uxAudioContext || new (window.AudioContext||window.webkitAudioContext)();
    const ctx=uxAudioContext, osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type="sine"; osc.frequency.value=740;
    gain.gain.setValueAtTime(0.0001,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12,ctx.currentTime+0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.22);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime+0.24);
  }catch(e){}
}

let pcNotifyArmed = false, pcArmTimer = null;
function pcNotifyTouch(){
  if(pcNotifyArmed) return;
  clearTimeout(pcArmTimer);
  pcArmTimer = setTimeout(()=>{ pcNotifyArmed = true; lastSystemCounts = null; try{ checkSystemNotifications(); }catch(e){} }, 1500);
}

function checkSystemNotifications(){
  if(!pcNotifyArmed) return;
  const counts={
    warehouse: warehouseOrders.filter(o=>o.status==="جديد").length,
    production: productionLogs.length,
    waste: wasteLogs.length,
    internal: internalIssues.length,
    cleaning: cleaningLogs.length,
    operations: operationLogs.length
  };
  if(lastSystemCounts===null){lastSystemCounts={...counts};return;}
  if(counts.warehouse>lastSystemCounts.warehouse){
    const newest=[...warehouseOrders].filter(o=>o.status==="جديد").sort((a,b)=>getTimeValue(b)-getTimeValue(a))[0];
    notifyWarehouseNewOrder(newest);
  }
  if(counts.production>lastSystemCounts.production) notifySystem("🍽️ إنتاج جديد مرفوع للإدارة","warn");
  if(counts.waste>lastSystemCounts.waste) notifySystem("⚠️ تالف / هدر جديد","warn");
  if(counts.internal>lastSystemCounts.internal) notifySystem("📤 صرف داخلي جديد","warn");
  if(counts.cleaning>lastSystemCounts.cleaning) notifySystem("🧹 تقرير نظافة جديد","warn");
  if(counts.operations>lastSystemCounts.operations) notifySystem("⚙️ تقرير تشغيل جديد","warn");
  lastSystemCounts={...counts};
}

function getTimeValue(x){
  return Number(x?.timeMs || x?.issuedAtMs || x?.archivedAtMs || x?.deletedAtMs || x?.createdAtMs || (x?.createdAt?.seconds ? x.createdAt.seconds*1000 : 0) || 0);
}

function sortNewest(list){
  return [...(list||[])].sort((a,b)=>getTimeValue(b)-getTimeValue(a));
}

document.addEventListener("click",function(e){
  if(!e.target.closest(".admin-menu-wrap")){
    closeAdminMenus();
  }
});

async function markPrinted(collectionName,id){
  const {db,doc,updateDoc}=window.firebaseDB;
  await updateDoc(doc(db,collectionName,id),{printed:true,printedAtText:nowText(),printedAtMs:Date.now()});
}

async function deletePrintedItem(collectionName,id,afterFn="renderAdmin"){
  const sourceMap={
    production_logs:productionLogs,
    waste_logs:wasteLogs,
    warehouse_orders:warehouseOrders,
    internal_issues:internalIssues,
    cleaning_logs:cleaningLogs,
    operation_logs:operationLogs
  };
  const item=(sourceMap[collectionName]||[]).find(x=>x.id===id);
  if(!item?.printed){
    showToast("اطبع العملية أولاً قبل الحذف","error");
    return;
  }
  if(!(await pcConfirm("سيتم حذف العملية المطبوعة فقط. هل أنت متأكد؟",{danger:true}))) return;
  const {db,doc,deleteDoc}=window.firebaseDB;
  await deleteDoc(doc(db,collectionName,id));
  showToast("تم حذف العملية المطبوعة");
  try{ new Function(afterFn+"()")(); }catch(e){ renderAdmin(); }
}

async function deleteAllPrinted(collectionName,afterFn="renderAdmin"){
  const sourceMap={
    production_logs:productionLogs,
    waste_logs:wasteLogs,
    warehouse_orders:warehouseOrders,
    internal_issues:internalIssues,
    cleaning_logs:cleaningLogs,
    operation_logs:operationLogs
  };
  const list=(sourceMap[collectionName]||[]).filter(x=>x.printed);
  if(!list.length){showToast("لا توجد عمليات مطبوعة للحذف","warn");return;}
  if(!(await pcConfirm(`سيتم حذف ${list.length} عملية مطبوعة فقط. هل أنت متأكد؟`,{danger:true}))) return;
  const {db,doc,deleteDoc}=window.firebaseDB;
  for(const item of list){ await deleteDoc(doc(db,collectionName,item.id)); }
  showToast("تم حذف جميع العمليات المطبوعة");
  try{ new Function(afterFn+"()")(); }catch(e){ renderAdmin(); }
}

function buildCleaningLogReport(log){
  return `
    <div class="card">
      <h3>${escapeHtml(shiftLabels[log.shift]?.ar || "النظافة")}</h3>
      <div class="meta">${escapeHtml(log.createdAtText||"")}</div>
      <table>
        <thead><tr><th>المهمة</th><th>الحالة</th></tr></thead>
        <tbody>${(log.entries||[]).map(e=>`<tr><td>${escapeHtml(e.nameAr||"")}</td><td>${e.done?"تم":"لم يتم"}</td></tr>`).join("")}</tbody>
      </table>
    </div>`;
}

function printProductionLog(id){
  const log=productionLogs.find(x=>x.id===id); if(!log)return;
  markPrinted('production_logs',id);
  openPrintReport("تقرير إنتاج", buildProductionReport([log]));
}
function printWasteLog(id){
  const log=wasteLogs.find(x=>x.id===id); if(!log)return;
  markPrinted('waste_logs',id);
  openPrintReport("تقرير تالف وهدر", buildWasteReport([log]));
}
function printOperationLog(id){
  const log=operationLogs.find(x=>x.id===id); if(!log)return;
  markPrinted('operation_logs',id);
  openPrintReport("تقرير تشغيل", buildOperationsReport([log]));
}
function printCleaningLog(id){
  const log=cleaningLogs.find(x=>x.id===id); if(!log)return;
  markPrinted('cleaning_logs',id);
  openPrintReport("تقرير نظافة", buildCleaningLogReport(log));
}

const shiftLabels = {
  morning:{ ar:"صباح", bn:"সকাল" },
  afternoon:{ ar:"ظهر", bn:"দুপুর" },
  night:{ ar:"ليل", bn:"রাত" }
};

const cleaningBn = {
  "دورات المياه":"টয়লেট পরিষ্কার",
  "تنظيف الأرضية":"মেঝে পরিষ্কার",
  "تنظيف الأرضيات":"মেঝে পরিষ্কার",
  "تنظيف الطاولات":"টেবিল পরিষ্কার",
  "تنظيف الثلاجات":"ফ্রিজ পরিষ্কার",
  "تنظيف المغاسل":"বেসিন পরিষ্কার",
  "منطقة التحضير":"প্রস্তুতি এলাকা পরিষ্কার",
  "سلات النفايات":"ডাস্টবিন পরিষ্কার"
};

function smartBack(){
  try{ new Function(currentBackFn || "renderHome()")(); }
  catch(e){ renderHome(); }
}

window.addEventListener("popstate", function(){
  isPhoneBack = true;
  smartBack();
  setTimeout(()=>{ isPhoneBack = false; }, 50);
});

function todayDate(){
  return new Date().toLocaleDateString("ar-SA",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
}

function nowText(){
  return new Date().toLocaleString("ar-SA");
}

function timeOnly(){
  return new Date().toLocaleTimeString("ar-SA",{hour:"2-digit",minute:"2-digit"});
}

function waitForFirebase(){
  return new Promise(resolve=>{
    const timer=setInterval(()=>{
      if(window.firebaseDB){
        clearInterval(timer);
        resolve(window.firebaseDB);
      }
    },100);
  });
}

function pageLayout(title, content, backFn="renderHome()"){
  currentBackFn = backFn;
  if(!isPhoneBack) history.pushState({page:title},"");
  const hasOwnHead = /pc17-simple-head|pc17-topbar|pc18-dash-head|pc19-warehouse-head|pc21-admin-head|pc27-head|pc60-bar|pc105-start/.test(content);
  app.innerHTML = `
    <main class="app${hasOwnHead ? " has-own-head" : ""}">
      ${hasOwnHead ? "" : `<header class="page-head">
        <button class="pc50-back" onclick="smartBack()" aria-label="رجوع"><i class="fa-solid fa-arrow-right"></i></button>
        <h2>${title}</h2>
        <span class="pc50-head-space"></span>
      </header>`}
      ${content}
    </main>
  `;
  try{ window.scrollTo(0,0); }catch(e){}
}

var pcRefreshTimer = null;
function pcQueueRefresh(){
  if(pcRefreshTimer) return;
  pcRefreshTimer = setTimeout(()=>{ pcRefreshTimer = null; refreshViews(); }, 120);
}

async function initCloud(){
  const { db, doc, getDoc, setDoc, collection, onSnapshot } = await waitForFirebase();

  onSnapshot(doc(db,"settings","payrollEmployeeMetadata"),snap=>{
    pcHrPayrollMetadata=snap.exists()?snap.data():{rows:[],importedAtMs:0}; pcQueueRefresh();
  },err=>console.warn("Payroll metadata could not load",err.code));
  const settingsRef = doc(db,"settings","system");
  getDoc(settingsRef).then(snap=>{ if(!snap.exists()) return setDoc(settingsRef,systemSettings); }).catch(()=>{});
  onSnapshot(settingsRef,s=>{
    if(s.exists()) systemSettings = {...systemSettings,...s.data()};
  });

  const listen = (name, setter) => {
    onSnapshot(collection(db,name), snap=>{
      const arr=[];
      snap.forEach(d=>arr.push({id:d.id,...d.data()}));
      setter(arr);
      pcLoaded.add(name);
      pcCacheSoon();
      pcNotifyTouch();
      pcQueueRefresh();
    });
  };

  const plain = (key,set)=>v=>{ pcRaw[key] = v; set(v); };
  const scoped = (key,set)=>v=>{ pcRaw[key] = v; set(pcInScope(v)); if(key==="chefs") pcPurgeChefCodes(v); };

  listen("chef_sections", scoped("chefSections", v=>chefSections=v));
  listen("chefs", scoped("chefs", v=>chefs=v));
  listen("warehouse_items", plain("warehouseItems", v=>warehouseItems=v));
  listen("menu_items", plain("menuItems", v=>menuItems=v));
  listen("warehouse_orders", scoped("warehouseOrders", v=>warehouseOrders=v));
  listen("dismissed_alerts", v=>dismissedAlerts=v);
  listen("cleaning_tasks", scoped("cleaningTasks", v=>cleaningTasks=v));
  listen("cleaning_logs", scoped("cleaningLogs", v=>cleaningLogs=v));
  listen("operation_tasks", scoped("operationTasks", v=>operationTasks=v));
  listen("operation_logs", scoped("operationLogs", v=>operationLogs=v));
  listen("production_logs", scoped("productionLogs", v=>productionLogs=v));
  listen("waste_logs", scoped("wasteLogs", v=>wasteLogs=v));
  listen("warehouse_staff", v=>warehouseStaff=v);
  listen("internal_destinations", v=>internalDestinations=v);
  listen("internal_issues", scoped("internalIssues", v=>internalIssues=v));
  listen("chat_messages", v=>chatMessages=v);
  listen("branches", plain("branches", v=>branches=v));
  listen("branch_stock_moves", plain("branchStockMoves", v=>branchStockMoves=v));
  listen("stock_transfers", plain("stockTransfers", v=>stockTransfers=v));
  listen("hr_employees", plain("hrEmployees", v=>hrEmployees=v));
  listen("hr_attendance", plain("hrAttendance", v=>hrAttendance=v));
  listen("hr_leaves", plain("hrLeaves", v=>hrLeaves=v));
  listen("hr_docs", plain("hrDocs", v=>hrDocs=v));
  listen("section_items", plain("sectionItems", v=>sectionItems=v));
  listen("acc_suppliers", plain("accSuppliers", v=>accSuppliers=v));
  listen("acc_supplier_tx", plain("accSupplierTx", v=>accSupplierTx=v));
  listen("acc_sales", plain("accSales", v=>accSales=v));
  listen("acc_expenses", plain("accExpenses", v=>accExpenses=v));
  listen("acc_accounts", plain("accAccounts", v=>accAccounts=v));
  listen("acc_accounts_v2", plain("accAccountsV2", v=>accAccountsV2=v));
}

function pcBaseRefreshViews(){
  checkSystemNotifications();
  if(document.getElementById("sectionsContainer")) drawSections();
  if(document.getElementById("chefSection")) drawChefSectionOptions();
  if(document.getElementById("chefsContainer")) drawChefs();
  if(document.getElementById("warehouseItemsContainer")) drawWarehouseItems();
  if(document.getElementById("menuItemsContainer")) drawMenuItems();
  if(document.getElementById("chefSectionsView")) drawChefSectionsView();
  if(document.getElementById("warehouseOrdersBox")) drawWarehouseOrders();
  if(document.getElementById("adminAlertsBox")) drawAdminAlerts();
  if(document.getElementById("cleaningTasksContainer")) drawCleaningTasks();
  if(document.getElementById("cleaningAdminBox")) drawCleaningAdmin();
  if(document.getElementById("operationTasksContainer")) drawOperationTasks();
  if(document.getElementById("operationAdminBox")) drawOperationAdmin();
  if(document.getElementById("operationRunBox")) drawOperationRunBox();
  if(document.getElementById("productionAdminBox")) drawProductionAdmin();
  if(document.getElementById("wasteAdminBox")) drawWasteAdmin();
  if(document.getElementById("pcStoreSecBox")) pcDrawStoreSections();
  if(document.getElementById("pcHrEmpBox") && document.activeElement?.id !== "pcHrSearch") pcHrDrawEmployees();
  if(document.getElementById("pcHrReportBox")) pcHrDrawReport();
  if(document.getElementById("pcPayrollBox")) pcPayrollDraw();
  { const hb = document.getElementById("pcHrAttBox"); if(hb){ if(document.getElementById("pcHrScopeBox")) hb.innerHTML = pcHrBodyHtml(); else pcHrDrawAttendance(); } }
  if(document.getElementById("pcHrLeaveBox")) pcHrDrawLeaves();
  if(document.getElementById("pcRqBox") && !document.getElementById("pcSheetHost")?.children.length) pcRqDraw();
  if(document.getElementById("pcHrDocBox") && document.activeElement?.id !== "pcHrDocSearch") pcHrDrawDocs();
  if(document.getElementById("pcHrKioskBox")) pcHrDrawKiosk();
  if(document.getElementById("pcAccBox") && typeof pcAccDraw === "function") pcAccDraw();
  if(document.getElementById("pcSiBox") && !document.getElementById("pcSheetHost")?.children.length){ const y = window.scrollY; pcSiDraw(); window.scrollTo(0, y); }
  if(document.getElementById("pcEmpWait")) pcEmpResume();
  if(document.getElementById("pcStartWait")) pcStartDecide();
  if(document.getElementById("pcOrderBox")) pcOrdDraw(false);
  if(document.getElementById("pcSiBox") && !pcSi.dirty) pcSiDraw();
  if(document.getElementById("pcStoreBox")){
    if(document.activeElement && document.activeElement.id === "pcStoreSearch") pcStoreDrawBalRows(); else pcDrawStore();
  }
  if(document.getElementById("internalIssueAdminBox")) drawInternalIssueAdmin();
  if(document.getElementById("warehouseStaffBox")) drawWarehouseStaff();
  if(document.getElementById("internalDestinationsBox")) drawInternalDestinations();
}

function renderSettingsSections(){pcSettingsEnter();settingsShell("sections","إدارة الأقسام",`${pcSettingsBar("renderSettingsSections")}<div class="premium-toolbar pc95-bar"><input id="sectionSearch" placeholder="بحث عن قسم" oninput="drawSections()"><button class="btn btn-main" onclick="pc95SectionEdit()">إضافة قسم</button></div><div id="sectionsContainer"></div><div id="pc129Depts"></div>`);drawSections();pc129Draw();}


function drawSections(){
  const box=document.getElementById("sectionsContainer"); if(!box) return;
  const q=(document.getElementById("sectionSearch")?.value||"").trim().toLowerCase();
  const list=chefSections.filter(s=>(s.name||"").toLowerCase().includes(q));
  box.innerHTML = list.length ? `<section class="pc94-list">${list.map(s=>`
    <button type="button" class="pc94-row" data-id="${escapeHtml(s.id)}" onclick="pc95SectionEdit(this.dataset.id)">
      <span class="pc94-emo">${escapeHtml(s.icon||"🍽️")}</span>
      <span class="pc94-txt"><b>${escapeHtml(s.name||"")}</b><small>${pc95SectionBranches(s)}</small></span>
      <i class="fa-solid fa-chevron-left pc94-chev"></i></button>`).join("")}</section>` : `<div class="placeholder">لا توجد أقسام</div>`;
}

function renderSettingsChefs(){pcSettingsEnter();settingsShell("chefs","إدارة الشيفات",`${pcSettingsBar("renderSettingsChefs")}<div class="premium-toolbar"><input id="chefSettingsSearch" placeholder="بحث باسم الشيف أو القسم" oninput="drawChefs()"><button class="btn btn-main" onclick="pcHrEditEmployee(null,{role:'شيف'})">إضافة شيف</button></div><p class="pc85-hint">بيانات الشيف الوظيفية (الجوال، الرقم الوظيفي، الدوام) تُدار من الإعدادات ← الموارد البشرية.</p><div id="chefForm" class="premium-form hide"><label>اسم الشيف</label><input id="chefName" placeholder="مثال: أحمد"><label>الفرع</label><select id="chefBranch" onchange="drawChefSectionOptions()"></select><label>القسم</label><select id="chefSection"></select><button class="btn btn-main" onclick="addChef()">حفظ الشيف</button></div><div id="chefsContainer" class="premium-table-wrap"></div>`);drawChefSectionOptions();drawChefs();}

function drawChefSectionOptions(){
  const bsel=document.getElementById("chefBranch");
  if(bsel && !bsel.options.length){
    bsel.innerHTML = pcActiveBranches().map(b=>`<option value="${escapeHtml(b.id)}">${escapeHtml(b.name||"")}</option>`).join("");
    bsel.value = pcActiveBranches().some(b=>b.id===settingsBranch) ? settingsBranch : (pcActiveBranches()[0]?.id || "main");
  }
  const select=document.getElementById("chefSection");
  if(!select) return;
  const branchId = bsel?.value || settingsBranch;
  const names = [...new Set((pcRaw.chefSections||chefSections||[]).filter(s=>pcBranchOf(s)===branchId).map(s=>String(s.name||"").trim()).filter(Boolean))];
  select.innerHTML = names.length ? names.map(n=>`<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("") : `<option value="">لا توجد أقسام في هذا الفرع</option>`;
}

async function addChef(){
  const name=document.getElementById("chefName").value.trim();
  const section=document.getElementById("chefSection").value;
  const branchId=document.getElementById("chefBranch")?.value || settingsBranch;
  if(!name){ showToast("اكتب اسم الشيف","error"); return; }
  if(!branchId){ showToast("اختر الفرع","error"); return; }
  if(!section){ showToast("اختر القسم — لا توجد أقسام في هذا الفرع","error"); return; }
  if((pcRaw.chefs||chefs).some(c=>c.name===name && c.section===section && pcBranchOf(c)===branchId)){
    showToast("الاسم موجود في هذا القسم","error");
    return;
  }
  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"chefs"),{name,section,branchId,createdAt:serverTimestamp()});
  document.getElementById("chefName").value="";
  showToast(`تمت إضافة ${name} إلى ${section} · ${pcBranchName(branchId)}`);
}

function drawChefs(){const box=document.getElementById("chefsContainer"); if(!box)return; const q=(document.getElementById("chefSettingsSearch")?.value||"").trim().toLowerCase(); const list=chefs.filter(c=>String(c.name||"").toLowerCase().includes(q)||String(c.section||"").toLowerCase().includes(q)); box.innerHTML=list.length?`<table class="premium-table"><thead><tr><th>الشيف</th><th>الفرع</th><th>القسم</th><th>الرقم الوظيفي</th><th>الدوام</th><th>الجوال</th><th>إجراء</th></tr></thead><tbody>${list.map(c=>{const e=(typeof pcHrEmp==="function"&&c.employeeId)?pcHrEmp(c.employeeId):null; const x=e||{}; return `<tr><td><b>${escapeHtml(c.name||"")}</b>${c.inactive?` <small>(غير نشط)</small>`:""}${x.email?`<br><small dir="ltr">${escapeHtml(x.email)}</small>`:""}</td><td>${escapeHtml(pcBranchName(pcBranchOf(c)))}</td><td>${escapeHtml(c.section||"")}</td><td>${escapeHtml(x.odooEmployeeId||"—")}</td><td>${e?pcChefShiftText(x):"—"}</td><td dir="ltr">${escapeHtml(x.phone||"—")}</td><td><button class="mini-btn" data-id="${escapeHtml(c.id)}" data-emp="${escapeHtml(c.employeeId||"")}" onclick="this.dataset.emp?pcHrEditEmployee(this.dataset.emp):pcEditChef(this.dataset.id)">تعديل</button> <button class="mini-danger" onclick="deleteDocByPath('chefs','${c.id}')">حذف</button></td></tr>`;}).join("")}</tbody></table>`:`<div class="placeholder">لا يوجد شيفات</div>`;}

function renderSettingsWarehouseItems(){settingsShell("warehouse","أصناف المستودع",`<div class="premium-toolbar"><input id="warehouseSearch" placeholder="بحث بالكود أو العربي أو English أو القسم" oninput="pcWhSearchSoon()"><button class="btn btn-main pcad-open" onclick="pcAdOpen()"><i class="fa-solid fa-wand-magic-sparkles"></i> التوزيع التلقائي للأقسام</button><button class="btn btn-main" onclick="document.getElementById('warehouseItemForm').classList.toggle('hide')">إضافة صنف</button><button class="btn btn-light" onclick="openSettingsTab('excel')">استيراد Excel</button><button class="btn btn-light" onclick="exportWarehouseCSV()">تصدير Excel</button><button class="btn btn-light" onclick="pc132Open()"><i class="fa-solid fa-tags"></i> إدارة التصنيفات</button></div><div id="pc117BarWh"></div><div id="warehouseItemForm" class="premium-form hide"><label>الكود اختياري</label><input id="warehouseItemCode" placeholder="مثال: 4016"><label>اسم الصنف عربي / English</label><input id="warehouseItemName" placeholder="مثال: بصل برياني / Onion Biryani"><label>الاسم بالأوردو (اختياري)</label><input id="warehouseItemUr" lang="ur"><label>الاسم بالبنغالي (اختياري)</label><input id="warehouseItemBn" lang="bn" dir="ltr"><label>الوحدة</label><select id="warehouseItemUnit"><option>كجم</option><option>جرام</option><option>لتر</option><option>مل</option><option>حبة</option><option>علبة</option><option>كيس</option><option>كرتون</option><option>صندوق</option><option>ربطة</option></select><label>التصنيف (اختياري، يُخمَّن تلقائياً إن تُرك فارغاً)</label>${pcCatSelect("warehouseItemCategory","")}<label>الكمية المتاحة (اختياري، يظهر للمستودع ويُخصم عند الصرف)</label><input id="warehouseItemStock" type="number" min="0" step="any" inputmode="decimal" placeholder="اتركها فارغة إن لم تريد التتبع"><label>الأقسام التي يظهر فيها</label>${pcItemSecChecks("pcNewWhSec", pc117.wh.link ? [pc117.wh.link] : [])}<button class="btn btn-main" onclick="addWarehouseItem()">حفظ الصنف</button></div><div id="warehouseItemsContainer" class="premium-table-wrap"></div>`);drawWarehouseItems();pcWhRestore();}

async function addWarehouseItem(){const rawName=document.getElementById("warehouseItemName").value.trim(); const code=document.getElementById("warehouseItemCode").value.trim(); const unit=document.getElementById("warehouseItemUnit").value; const category=pcCatRead("warehouseItemCategory"); const stockRaw=(document.getElementById("warehouseItemStock")?.value||"").trim(); const stockQty=stockRaw!==""&&isFinite(Number(stockRaw))?Number(stockRaw):null; const names=splitArEn(rawName); const nameAr=names.ar,nameEn=names.en; if(!nameAr&&!nameEn)return; if(code&&warehouseItems.some(i=>String(i.code||"")===code)){showToast("كود الصنف مستخدم","error");return;} const {db,addDoc,collection,serverTimestamp}=window.firebaseDB; const nameUr=(document.getElementById("warehouseItemUr")?.value||"").trim(), nameBn=(document.getElementById("warehouseItemBn")?.value||"").trim(); const ref=await addDoc(collection(db,"warehouse_items"),{name:nameAr||nameEn,nameAr:nameAr||nameEn,nameEn,nameUr,nameBn,code,unit,category,...(stockQty!==null?{stockQty}:{}),createdAt:serverTimestamp()}); const secs=pcItemSecRead("pcNewWhSec"); if(secs.size){ try{ await pcItemSecWrite("wh", ref.id, secs); }catch(e){ console.error(e); showToast("أضيف الصنف لكن تعذر ربطه بالأقسام","error"); } } document.getElementById("warehouseItemName").value=""; document.getElementById("warehouseItemCode").value=""; showToast("تم إضافة الصنف");}

function renderSettingsCleaning(){pcSettingsEnter();settingsShell("cleaning","عناصر النظافة",`${pcSettingsBar("renderSettingsCleaning")}<div class="premium-toolbar"><input id="cleaningTaskSearch" placeholder="بحث عن مهمة" oninput="drawCleaningTasks()"><button class="btn btn-main" onclick="document.getElementById('cleaningTaskForm').classList.toggle('hide')">إضافة مهمة</button></div><div id="cleaningTaskForm" class="premium-form hide"><label>اسم المهمة بالعربي</label><input id="cleaningTaskName" placeholder="مثال: دورات المياه"><label>ترجمة المهمة بالبنغالي</label><input id="cleaningTaskBn" placeholder="مثال: টয়লেট পরিষ্কার"><label>الورديات</label><label><input id="cleanMorning" type="checkbox" checked> صباح</label><label><input id="cleanAfternoon" type="checkbox" checked> ظهر</label><label><input id="cleanNight" type="checkbox" checked> ليل</label><button class="btn btn-main" onclick="addCleaningTask()">حفظ المهمة</button></div><div id="cleaningTasksContainer" class="premium-table-wrap"></div>`);drawCleaningTasks();}

async function addCleaningTask(){
  const nameAr=document.getElementById("cleaningTaskName").value.trim();
  const nameBn=document.getElementById("cleaningTaskBn")?.value.trim() || "";
  if(!nameAr) return;
  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"cleaning_tasks"),{
    branchId:settingsBranch,
    nameAr,
    nameBn,
    morning:document.getElementById("cleanMorning").checked,
    afternoon:document.getElementById("cleanAfternoon").checked,
    night:document.getElementById("cleanNight").checked,
    createdAt:serverTimestamp()
  });
  document.getElementById("cleaningTaskName").value="";
  if(document.getElementById("cleaningTaskBn")) document.getElementById("cleaningTaskBn").value="";
}

function drawCleaningTasks(){const box=document.getElementById("cleaningTasksContainer"); if(!box)return; const q=(document.getElementById("cleaningTaskSearch")?.value||"").trim().toLowerCase(); const list=cleaningTasks.filter(t=>String(t.nameAr||"").toLowerCase().includes(q)||String(t.nameBn||"").toLowerCase().includes(q)); if(!list.length){box.innerHTML=`<div class="placeholder">لا توجد مهام نظافة</div>`;return;} box.innerHTML=`<table class="premium-table"><thead><tr><th>المهمة</th><th>البنغالي</th><th>الورديات</th><th>إجراء</th></tr></thead><tbody>${list.map(t=>`<tr><td><b>${escapeHtml(t.nameAr||"")}</b></td><td>${escapeHtml(t.nameBn||getCleaningBnText(t.nameAr)||"-")}</td><td>${t.morning?"صباح ":""} ${t.afternoon?"ظهر ":""} ${t.night?"ليل":""}</td><td><button class="mini-danger" onclick="deleteDocByPath('cleaning_tasks','${t.id}')">حذف</button></td></tr>`).join("")}</tbody></table>`;}

function renderSettingsOperations(){pcSettingsEnter();settingsShell("operations","مهام التشغيل",`${pcSettingsBar("renderSettingsOperations")}<div class="premium-toolbar"><input id="operationTaskSearch" placeholder="بحث عن مهمة" oninput="drawOperationTasks()"><button class="btn btn-main" onclick="document.getElementById('operationTaskForm').classList.toggle('hide')">إضافة مهمة</button></div><div id="operationTaskForm" class="premium-form hide"><label>اسم المهمة</label><input id="operationTaskName" placeholder="مثال: تشغيل الشوايات"><label>الفترة / الوقت</label><input id="operationTaskPeriod" placeholder="مثال: قبل الافتتاح أو 12 ظهر أو قبل الإغلاق"><button class="btn btn-main" onclick="addOperationTask()">حفظ المهمة</button></div><div id="operationTasksContainer" class="premium-table-wrap"></div>`);drawOperationTasks();}

async function addOperationTask(){
  const name=document.getElementById("operationTaskName").value.trim();
  const period=document.getElementById("operationTaskPeriod").value.trim();
  if(!name||!period) return;
  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"operation_tasks"),{name,period,branchId:settingsBranch,createdAt:serverTimestamp()});
  document.getElementById("operationTaskName").value="";
  document.getElementById("operationTaskPeriod").value="";
}

function drawOperationTasks(){const box=document.getElementById("operationTasksContainer"); if(!box)return; const q=(document.getElementById("operationTaskSearch")?.value||"").trim().toLowerCase(); const list=operationTasks.filter(t=>String(t.name||"").toLowerCase().includes(q)||String(t.period||"").toLowerCase().includes(q)); if(!list.length){box.innerHTML=`<div class="placeholder">لا توجد مهام تشغيل</div>`;return;} box.innerHTML=`<table class="premium-table"><thead><tr><th>المهمة</th><th>الفترة</th><th>إجراء</th></tr></thead><tbody>${list.map(t=>`<tr><td><b>${escapeHtml(t.name||"")}</b></td><td>${escapeHtml(t.period||"")}</td><td><button class="mini-danger" onclick="deleteDocByPath('operation_tasks','${t.id}')">حذف</button></td></tr>`).join("")}</tbody></table>`;}

function renderSettingsInternalIssue(){settingsShell("internal","إعدادات الصرف الداخلي",`<div class="excel-grid"><div class="premium-card"><h3>موظفي المستودع</h3><input id="warehouseStaffName" placeholder="اسم موظف المستودع"><button class="btn btn-main" onclick="addWarehouseStaff()">إضافة موظف</button><div id="warehouseStaffBox" style="margin-top:14px"></div></div><div class="premium-card"><h3>جهات الصرف</h3><input id="internalDestinationName" placeholder="مثال: مطبخ العمال"><button class="btn btn-main" onclick="addInternalDestination()">إضافة جهة</button><div id="internalDestinationsBox" style="margin-top:14px"></div></div></div>`);drawWarehouseStaff();drawInternalDestinations();}

async function addWarehouseStaff(){
  const name=document.getElementById("warehouseStaffName").value.trim();
  if(!name) return;
  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"warehouse_staff"),{name,createdAt:serverTimestamp()});
  document.getElementById("warehouseStaffName").value="";
}

function drawWarehouseStaff(){
  const box=document.getElementById("warehouseStaffBox");
  if(!box) return;
  box.innerHTML = warehouseStaff.length ? warehouseStaff.map(s=>`
    <div class="panel" style="margin-bottom:8px">
      <b>${s.name}</b>
      <button class="btn btn-light" style="float:left" onclick="deleteDocByPath('warehouse_staff','${s.id}')">🗑</button>
    </div>
  `).join("") : `<div class="panel placeholder">لا يوجد موظفين</div>`;
}

async function addInternalDestination(){
  const name=document.getElementById("internalDestinationName").value.trim();
  if(!name) return;
  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"internal_destinations"),{name,createdAt:serverTimestamp()});
  document.getElementById("internalDestinationName").value="";
}

function drawInternalDestinations(){
  const box=document.getElementById("internalDestinationsBox");
  if(!box) return;
  box.innerHTML = internalDestinations.length ? internalDestinations.map(d=>`
    <div class="panel" style="margin-bottom:8px">
      <b>${d.name}</b>
      <button class="btn btn-light" style="float:left" onclick="deleteDocByPath('internal_destinations','${d.id}')">🗑</button>
    </div>
  `).join("") : `<div class="panel placeholder">لا توجد جهات صرف</div>`;
}

function renderSettingsPasswords(){settingsShell("passwords","الصلاحيات وكلمات المرور",`<div class="premium-form"><label>كلمة مرور الإدارة</label><input id="adminPasswordInput" type="password" placeholder="كلمة مرور الإدارة"><label>كلمة مرور المستودع</label><input id="warehousePasswordInput" type="password" placeholder="كلمة مرور المستودع"><button class="btn btn-main" onclick="savePasswords()">حفظ كلمات المرور</button></div>
  <div class="premium-form pc121-key"><h3>ترجمة الملاحظات تلقائيًا</h3>
    <p class="pc85-hint">الملاحظات وأسباب الهدر ورسائل الدردشة تظهر بلغة القارئ. بدون مفتاح يظهر بجوارها زر «ترجم» يفتح Google Translate. مع مفتاح Microsoft Azure Translator (أو Google Cloud) تُترجم تلقائيًا. مع Azure استخدم الباقة المجانية F0 حتى لا تُحسب أي تكلفة.</p>
    <label>مزوّد الترجمة</label><select id="pcTrProv" onchange="pcNoteProvUi()"><option value="azure" ${pcNoteProv()==="azure"?"selected":""}>Microsoft Azure Translator</option><option value="google" ${pcNoteProv()==="google"?"selected":""}>Google Cloud Translation</option></select>
    <label>المفتاح (Key)</label><input id="pcTrKey" dir="ltr" autocomplete="off" placeholder="KEY 1" value="${escapeHtml(systemSettings.translateKey||"")}">
    <div id="pcTrRegWrap"><label>المنطقة (Location / Region)</label><input id="pcTrReg" dir="ltr" autocomplete="off" placeholder="مثال: westeurope أو uaenorth أو global" value="${escapeHtml(systemSettings.translateRegion||"")}"></div>
    <div class="pc114-row"><button class="btn btn-light" onclick="pcNoteKeyTest()">اختبار المفتاح</button><button class="btn btn-main" onclick="pcNoteKeySave()">حفظ المفتاح</button></div></div>`);setTimeout(pcNoteProvUi,0);}

async function savePasswords(){
  const adminPassword=document.getElementById("adminPasswordInput").value.trim();
  const warehousePassword=document.getElementById("warehousePasswordInput").value.trim();
  const {db,doc,setDoc}=window.firebaseDB;
  await setDoc(doc(db,"settings","system"),{
    adminPassword:adminPassword||systemSettings.adminPassword,
    warehousePassword:warehousePassword||systemSettings.warehousePassword,
    orderCounter:systemSettings.orderCounter||1001
  },{merge:true});
  showToast("تم حفظ كلمات المرور");
}

async function submitProductionCore(){
  if(!productionDraft.length || !currentChef) return;

  const note=document.getElementById("productionNote")?.value.trim() || "";
  const timeMs=Date.now();

  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"production_logs"),{
    chefName:currentChef.name,
    chefId:currentChef.id,
    section:currentChef.section,
    branchId:currentBranch,
    items:[...productionDraft],
    consume:pc127ConsumeOf(productionDraft, true).lines,
    consumeMissing:pc127ConsumeOf(productionDraft, true).missing,
    note,
    createdAtText:nowText(),
    timeMs,
    expiresAtMs:timeMs + (24*60*60*1000),
    createdAt:serverTimestamp()
  });

  showToast("تم رفع الإنتاج للإدارة");
  productionDraft=[];
  renderProduction();
}

function getChefRecentProduction(){
  const now=Date.now();
  return productionLogs
    .filter(l=>pcMine(l) && (l.expiresAtMs||0)>now)
    .sort((a,b)=>(b.timeMs||0)-(a.timeMs||0))[0];
}

function formatRemaining(ms){
  if(ms<=0) return "انتهى";
  const h=Math.floor(ms/3600000);
  const m=Math.floor((ms%3600000)/60000);
  const s=Math.floor((ms%60000)/1000);
  return `${h}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
}

function drawCart(){
  const box=document.getElementById("cartBox");
  if(!currentCart.length){
    box.innerHTML="السلة فارغة";
    return;
  }

  box.innerHTML=currentCart.map((i,index)=>`
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e5eadb;padding:8px 0;gap:10px">
      <span>${i.name}</span>
      <b>${i.qty} ${i.unit||""}</b>
      <button class="btn btn-light" onclick="removeFromCart(${index})">حذف</button>
    </div>
  `).join("");
}

function removeFromCart(index){
  currentCart.splice(index,1);
  drawCart();
}

function renderWarehouseMenu(){
  pageLayout("المستودع", `
    <section class="grid">
      <div class="card" onclick="renderWarehouseOrders()"><div class="icon"><i class="fa-solid fa-boxes-stacked"></i></div><div class="card-title">طلبات الشيفات</div></div>
      <div class="card" onclick="renderInternalIssue()"><div class="icon"><i class="fa-solid fa-arrow-up-from-bracket"></i></div><div class="card-title">صرف داخلي</div></div>
    </section>
  `,"renderGateway()");
}

function renderWarehouseOrders(){
  pageLayout("طلبات الشيفات", `<div id="warehouseOrdersBox" class="grid"></div>`,"renderWarehouseMenu()");
  drawWarehouseOrders();
}

function getOrderIssueSummary(order){
  const items = order.items || [];
  const totalRequested = items.reduce((sum,item)=>sum + Number(item.qty || 0),0);
  const totalIssued = items.reduce((sum,item)=>sum + Number(item.issuedQty ?? item.qty ?? 0),0);
  if(items.length && totalIssued === 0) return "لم يصرف";
  if(totalIssued < totalRequested) return "صرف جزئي";
  return "صرف كامل";
}

function getOrderItemDisplay(item){
  if(item.issuedQty === undefined || item.issuedQty === null){
    return `<b>${item.qty} ${item.unit||""}</b>`;
  }
  return `<div class="issued-display"><b>مطلوب: ${item.qty} ${item.unit||""}</b><b>مصروف: ${item.issuedQty} ${item.unit||""}</b></div>`;
}

function renderOrderCard(order,isChefView){
  const issueSummary = order.issueStatus || getOrderIssueSummary(order);
  const isDone = order.status==="تم الاستلام" || order.status==="مؤرشف";

  return `
    <div class="panel">
      <h2><i class="fa-solid fa-boxes-stacked"></i> طلبية من قسم ${order.section}</h2>
      <p style="font-weight:800;margin-top:8px"><i class="fa-solid fa-utensils"></i> الشيف: ${order.chefName}</p>
      <p style="color:#7b8674;margin-top:4px">🆔 ${order.orderId||order.id}</p>
      <p style="color:#7b8674;margin-top:4px">🕒 ${order.createdAtText||""}</p>

      <div style="margin-top:12px">
        ${(order.items||[]).map((item,i)=>`
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e5eadb;padding:8px 0;gap:12px">
            <span>${i+1}- ${item.name}</span>
            ${getOrderItemDisplay(item)}
          </div>
        `).join("")}
      </div>

      ${order.note ? `<p style="margin-top:12px;color:#7b8674">ملاحظة: ${order.note}</p>` : ""}
      ${order.issuedAtText ? `<p style="margin-top:8px;color:#7b8674;font-weight:800">اعتماد الصرف: ${order.issuedAtText}</p>` : ""}
      ${pc85ReviewHtml(order)}

      <h3 style="margin-top:12px">الحالة: ${order.status}</h3>
      ${(order.status==="جاهز" || order.status==="تم الاستلام" || order.status==="مؤرشف") ? `<h3 style="margin-top:8px">${issueSummary}</h3>` : ""}

      ${isChefView && order.status==="جاهز" ? `<button class="btn btn-main" style="margin-top:12px" onclick="receiveOrder('${order.id}')">تم الاستلام</button>` : ""}

      ${!isChefView && !isDone ? `
        ${order.status !== "جاهز" ? `
          <div class="panel issue-box" style="margin-top:14px">
            <h3><i class="fa-solid fa-clipboard-check"></i> المصروف الفعلي</h3>
            <p style="color:#7b8674;font-weight:800;margin:8px 0 12px">اكتب الكمية التي خرجت فعلياً من المستودع، وليس الكمية المطلوبة.</p>
            ${(order.items||[]).map((item,i)=>`
              <div class="issue-row">
                <div>
                  <b>${item.name}</b>
                  <div style="color:#7b8674;font-weight:800;margin-top:4px">المطلوب: ${item.qty} ${item.unit||""}</div>
                </div>
                <input id="issued_${order.id}_${i}" type="number" min="0" step="any" value="${item.issuedQty ?? item.qty ?? 0}" placeholder="مصروف">
              </div>
            `).join("")}
            <button class="btn btn-main" style="margin-top:12px" onclick="approveWarehouseIssue('${order.id}')">اعتماد الصرف الفعلي</button>
          </div>
        ` : `
          <div style="margin-top:12px;display:grid;gap:8px">
            <button class="btn btn-light" onclick="printWarehouseOrder('${order.id}')">🖨 طباعة الطلب</button>
          </div>
        `}
      ` : ""}
    </div>
  `;
}

async function approveWarehouseIssue(id){
  const order = warehouseOrders.find(o=>o.id===id);
  if(!order) return;
  const issuedItems = (order.items||[]).map((item,index)=>{
    const input = document.getElementById(`issued_${id}_${index}`);
    const issuedQty = Number(input?.value || 0);
    return {...item, issuedQty: issuedQty < 0 ? 0 : issuedQty};
  });
  const requestedTotal = issuedItems.reduce((sum,item)=>sum + Number(item.qty || 0),0);
  const issuedTotal = issuedItems.reduce((sum,item)=>sum + Number(item.issuedQty || 0),0);
  let issueStatus = "صرف كامل";
  if(issuedTotal === 0) issueStatus = "لم يصرف";
  else if(issuedTotal < requestedTotal) issueStatus = "صرف جزئي";
  const {db,doc,updateDoc}=window.firebaseDB;
  await updateDoc(doc(db,"warehouse_orders",id),{items:issuedItems,issueStatus,status:"جاهز",issuedAtText:nowText(),issuedAtMs:Date.now()});
  showToast("تم اعتماد الصرف الفعلي");
}

async function receiveOrder(id){
  const {db,doc,updateDoc}=window.firebaseDB;
  await updateDoc(doc(db,"warehouse_orders",id),{status:"تم الاستلام"});
  renderMyOrders();
}

function drawInternalCart(){
  const box=document.getElementById("internalCartBox");
  if(!box) return;

  if(!internalIssueCart.length){
    box.innerHTML="السلة فارغة";
    return;
  }

  box.innerHTML=internalIssueCart.map((i,index)=>`
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e5eadb;padding:8px 0;gap:10px">
      <span>${i.name}</span>
      <b>${i.qty} ${i.unit||""}</b>
      <button class="btn btn-light" onclick="removeInternalItem(${index})">حذف</button>
    </div>
  `).join("");
}

function removeInternalItem(index){
  internalIssueCart.splice(index,1);
  drawInternalCart();
}

function renderCleaningLang(lang){
  pageLayout(lang==="bn"?"পরিষ্কার":"النظافة", `
    <section class="grid">
      <div class="card" onclick="renderCleaningShift('${lang}','morning')"><div class="card-title">${lang==="bn"?shiftLabels.morning.bn:shiftLabels.morning.ar}</div></div>
      <div class="card" onclick="renderCleaningShift('${lang}','afternoon')"><div class="card-title">${lang==="bn"?shiftLabels.afternoon.bn:shiftLabels.afternoon.ar}</div></div>
      <div class="card" onclick="renderCleaningShift('${lang}','night')"><div class="card-title">${lang==="bn"?shiftLabels.night.bn:shiftLabels.night.ar}</div></div>
    </section>
  `,"renderCleaning()");
}

function renderCleaningShift(lang,shift){
  ensureUxStyle();
  const tasks=cleaningTasks.filter(t=>t[shift]);
  pageLayout(lang==="bn"?`${shiftLabels[shift].bn} - পরিষ্কার`:`${shiftLabels[shift].ar} - النظافة`, `
    <div class="task-list">
      ${tasks.length ? tasks.map(t=>`
        <label class="task-check-card">
          <input type="checkbox" class="cleanTaskCheck" value="${t.id}">
          <span class="task-check-ui"></span>
          <span class="task-text">
            <b>${t.nameAr}</b>
            ${(t.nameBn || getCleaningBnText(t.nameAr)) ? `<small>${t.nameBn || getCleaningBnText(t.nameAr)}</small>` : ""}
          </span>
        </label>
      `).join("") : `<div class="panel placeholder">${lang==="bn"?"কোনো কাজ নেই":"لا توجد مهام لهذه الوردية"}</div>`}
      <button class="btn btn-main" onclick="submitCleaning('${shift}')">${lang==="bn"?"সম্পন্ন":"✅ تم التنفيذ"}</button>
    </div>
  `,`renderCleaningLang('${lang}')`);
}

async function submitCleaning(shift){
  const checks=Array.from(document.querySelectorAll(".cleanTaskCheck"));
  const doneIds=checks.filter(c=>c.checked).map(c=>c.value);
  const tasks=cleaningTasks.filter(t=>t[shift]);

  const entries=tasks.map(t=>({taskId:t.id,nameAr:t.nameAr,done:doneIds.includes(t.id)}));

  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"cleaning_logs"),{
    branchId:currentBranch,
    shift,entries,createdAtText:nowText(),timeMs:Date.now(),createdAt:serverTimestamp()
  });

  showToast("تم حفظ النظافة");
  renderCleaning();
}

function getOperationPeriods(){
  return [...new Set(operationTasks.map(t=>t.period).filter(Boolean))];
}

function drawOperationRunBox(){
  ensureUxStyle();
  const box=document.getElementById("operationRunBox");
  if(!box) return;

  if(!operationTasks.length){
    box.innerHTML=`<div class="panel placeholder">لا توجد مهام تشغيل</div>`;
    return;
  }

  const periods=getOperationPeriods();

  box.innerHTML=`
    ${periods.map(period=>{
      const tasks=operationTasks.filter(t=>t.period===period);
      return `
        <div class="panel" style="margin-bottom:14px">
          <h3>${period}</h3>
          <div style="margin-top:12px">
            ${tasks.map(t=>`
              <label class="task-check-card">
                <input type="checkbox" ${operationRunDraft[t.id] ? "checked" : ""} onchange="markOperationDraft('${t.id}',this.checked)">
                <span class="task-check-ui"></span>
                <span class="task-text"><b>${t.name}</b><small>${period}</small></span>
              </label>
            `).join("")}
          </div>
        </div>
      `;
    }).join("")}

    <div class="panel" style="margin-bottom:14px">
      <label>ملاحظات التشغيل</label>
      <textarea id="operationNote" placeholder="اكتب ملاحظات التشغيل هنا (اختياري)"></textarea>
    </div>

    <button class="btn btn-main" onclick="submitOperationRun()">رفع للإدارة</button>
  `;
}

function markOperationDraft(taskId,checked){
  if(checked) operationRunDraft[taskId]=true;
  else delete operationRunDraft[taskId];
}

async function submitOperationRun(){
  const operatorName=document.getElementById("operatorName")?.value.trim();
  const note=document.getElementById("operationNote")?.value.trim() || "";

  if(!operatorName){
    showToast("اكتب اسم مسؤول التشغيل أولاً","error");
    return;
  }

  const selectedIds=Object.keys(operationRunDraft).filter(id=>operationRunDraft[id]);
  if(!selectedIds.length){
    showToast("حدد مهام التشغيل أولاً","error");
    return;
  }

  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  const batchId=`OP-${Date.now()}`;
  const timeMs=Date.now();
  const createdAtText=nowText();
  const completedAtText=timeOnly();

  for(const taskId of selectedIds){
    const task=operationTasks.find(t=>t.id===taskId);
    if(!task) continue;

    await addDoc(collection(db,"operation_logs"),{
    branchId:currentBranch,
      batchId,
      taskId:task.id,
      taskName:task.name,
      period:task.period,
      done:true,
      operatorName,
      note,
      completedAtText,
      createdAtText,
      timeMs,
      createdAt:serverTimestamp()
    });
  }

  showToast("تم رفع التشغيل للإدارة");
  operationRunDraft={};
  renderOperations();
}

function getAlert(order){
  let text="";
  if(order.status==="جديد") text=`طلب جديد من ${order.section}`;
  if(order.status==="قيد التجهيز") text=`طلب ${order.section} قيد التجهيز`;
  if(order.status==="جاهز") text=`طلب ${order.section} جاهز للاستلام`;
  if(order.status==="متأخر") text=`طلب ${order.section} متأخر`;
  if(order.status==="تم الاستلام") text=`تم استلام طلب من ${order.section}`;
  return {key:`${order.id}-${order.status}`,orderId:order.id,text,sub:`${order.chefName} - ${order.orderId||order.id}`};
}

async function dismissAlert(key){
  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  if(dismissedAlerts.some(a=>a.key===key)) return;
  await addDoc(collection(db,"dismissed_alerts"),{key,createdAt:serverTimestamp()});
}

function drawAdminAlerts(){
  const box=document.getElementById("adminAlertsBox");
  if(!box) return;
  const hidden=dismissedAlerts.map(a=>a.key);
  const alerts=[];
  warehouseOrders.forEach(order=>{const a=getAlert(order); if(a.text) alerts.push({...a,time:getTimeValue(order)});});
  productionLogs.forEach(l=>alerts.push({key:`production-${l.id}`,text:"إنتاج جديد",sub:`${l.section||""} - ${l.chefName||""}`,time:getTimeValue(l),action:`renderAdminProduction()`}));
  wasteLogs.forEach(l=>alerts.push({key:`waste-${l.id}`,text:"تالف / هدر",sub:`${l.section||""} - ${l.chefName||""}`,time:getTimeValue(l),action:`renderAdminWaste()`}));
  internalIssues.forEach(l=>alerts.push({key:`internal-${l.id}`,text:"صرف داخلي",sub:`${l.destination||""} - ${l.staff||""}`,time:getTimeValue(l),action:`renderAdminInternalIssue()`}));
  cleaningLogs.forEach(l=>alerts.push({key:`cleaning-${l.id}`,text:"تقرير نظافة",sub:`${shiftLabels[l.shift]?.ar||""}`,time:getTimeValue(l),action:`renderAdminCleaning()`}));
  operationLogs.forEach(l=>alerts.push({key:`operation-${l.id}`,text:"تقرير تشغيل",sub:`${l.period||""} - ${l.operatorName||""}`,time:getTimeValue(l),action:`renderAdminOperations()`}));
  const visible=sortNewest(alerts).filter(a=>!hidden.includes(a.key)).slice(0,20);
  box.innerHTML=visible.length ? visible.map(a=>`
    <div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;background:#f9fbf5;border:1px solid #e5eadb;border-radius:18px;padding:14px;margin-bottom:10px">
      <div onclick="${a.orderId ? `renderOrderDetails('${a.orderId}')` : (a.action||'renderAdmin()')}" style="cursor:pointer">
        <b>${a.text}</b><div style="color:#7b8674;font-weight:700;margin-top:4px">${a.sub||""}</div>
      </div>
      <button class="btn btn-light" onclick="dismissAlert('${a.key}')">×</button>
    </div>`).join("") : `<div class="placeholder">لا توجد تنبيهات</div>`;
}

function renderOrderDetails(id){
  const order=warehouseOrders.find(o=>o.id===id);
  if(!order) return renderAdmin();
  pageLayout(order.orderId||order.id, `${renderOrderCard(order,false)}`,"renderAdmin()");
}

function renderAdminProduction(){
  pageLayout("تقرير الإنتاج", `<div id="productionAdminBox"></div>`,"renderAdmin()");
  drawProductionAdmin();
}

function renderAdminWaste(){
  pageLayout("تقرير التالف والهدر", `<div id="wasteAdminBox"></div>`,"renderAdmin()");
  drawWasteAdmin();
}

function renderAdminWarehouse(){
  pageLayout("المستودع", `
    <section class="grid">
      <div class="card" onclick="renderAdminWarehouseArchive()"><div class="icon"><i class="fa-solid fa-boxes-stacked"></i></div><div class="card-title">طلبات الشيفات</div></div>
      <div class="card" onclick="renderAdminInternalIssue()"><div class="icon"><i class="fa-solid fa-arrow-up-from-bracket"></i></div><div class="card-title">الصرف الداخلي</div></div>
      <div class="card" onclick="printWarehouseReport()"><div class="icon"><i class="fa-solid fa-file-pdf"></i></div><div class="card-title">طباعة تقرير المستودع</div></div>
    </section>
  `,"renderAdmin()");
}

function renderAdminWarehouseArchive(){
  pageLayout("طلبات الشيفات", `<div id="warehouseArchiveBox"></div>`,"renderAdminWarehouse()");
  drawWarehouseArchive();
}

function drawWarehouseArchive(){
  const box=document.getElementById("warehouseArchiveBox");
  if(!box) return;

  const archived = sortNewest(warehouseOrders.filter(o=>["جاهز","تم الاستلام","مؤرشف","محذوف"].includes(o.status) || o.issuedAtText));

  if(!archived.length){
    box.innerHTML=`<div class="panel placeholder">لا توجد طلبات شيفات</div>`;
    return;
  }

  box.innerHTML = `
    <div class="panel" style="margin-bottom:14px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
      <h3>طلبات الشيفات</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-light danger-btn" onclick="deleteAllPrinted('warehouse_orders','renderAdminWarehouseArchive')">🗑 حذف جميع العمليات المطبوعة</button>
      </div>
    </div>
    ${archived.map(order=>`
      <div class="panel" style="margin-bottom:14px">
        <h3>طلب شيفات - ${order.section}</h3>
        <p style="color:#7b8674;font-weight:800">الشيف: ${order.chefName}</p>
        <p style="color:#7b8674;font-weight:800">رقم الطلب: ${order.orderId||order.id}</p>
        <p style="color:#7b8674;font-weight:800">وقت الاستلام: ${order.archivedAtText||order.issuedAtText||order.createdAtText||""}</p>
        <div style="margin-top:12px">
          ${(order.items||[]).map((item,i)=>`
            <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e5eadb;padding:8px 0">
              <span>${i+1}- ${item.name}</span>
              <b>${item.issuedQty !== undefined ? `مطلوب: ${item.qty} / مصروف: ${item.issuedQty}` : `${item.qty} ${item.unit||""}`}</b>
            </div>`).join("")}
        </div>
        ${order.note ? `<p style="margin-top:12px;color:#7b8674">ملاحظة: ${order.note}</p>` : ""}
        ${adminActionMenu('warehouse_orders',order.id,`printWarehouseOrder('${order.id}')`,!!order.printed,'renderAdminWarehouseArchive')}
      </div>`).join("")}
  `;
}

function renderAdminInternalIssue(){
  pageLayout("الصرف الداخلي", `<div id="internalIssueAdminBox"></div>`,"renderAdminWarehouse()");
  drawInternalIssueAdmin();
}

function drawInternalIssueAdmin(){
  const box=document.getElementById("internalIssueAdminBox");
  if(!box) return;

  if(!internalIssues.length){
    box.innerHTML=`<div class="panel placeholder">لا يوجد صرف داخلي</div>`;
    return;
  }

  const logs=sortNewest(internalIssues);

  box.innerHTML=`
    <div class="panel" style="margin-bottom:14px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
      <h3>الصرف الداخلي</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-main" onclick="printReport('internal')">🖨 طباعة التقرير</button>
        <button class="btn btn-light danger-btn" onclick="deleteAllPrinted('internal_issues','renderAdminInternalIssue')">🗑 حذف جميع العمليات المطبوعة</button>
      </div>
    </div>
    ${logs.map(log=>`
      <div class="panel" style="margin-bottom:14px">
        <h3>${log.destination}</h3>
        <p style="color:#7b8674;font-weight:800;margin-top:6px">صرف بواسطة: ${log.staff || ""}</p>
        <p style="color:#7b8674;font-weight:800">${log.createdAtText || ""}</p>
        <div style="margin-top:12px">
          ${(log.items||[]).map(i=>`
            <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e5eadb;padding:8px 0">
              <span>${i.name}</span><b>${i.qty} ${i.unit||""}</b>
            </div>`).join("")}
        </div>
        ${log.note ? `<p style="margin-top:12px;color:#7b8674">ملاحظة: ${log.note}</p>` : ""}
        ${adminActionMenu('internal_issues',log.id,`printInternalIssue('${log.id}')`,!!log.printed,'renderAdminInternalIssue')}
      </div>`).join("")}
  `;
}

function renderAdminCleaning(){
  pageLayout("تقرير النظافة", `<div id="cleaningAdminBox"></div>`,"renderAdmin()");
  drawCleaningAdmin();
}

function drawCleaningAdmin(){
  const box=document.getElementById("cleaningAdminBox");
  if(!box) return;

  if(!cleaningLogs.length){
    box.innerHTML=`<div class="panel placeholder">لا يوجد تقارير نظافة</div>`;
    return;
  }

  const logs=sortNewest(cleaningLogs);

  box.innerHTML=`
    <div class="panel" style="margin-bottom:14px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
      <h3>تقرير النظافة</h3>
      <button class="btn btn-light danger-btn" onclick="deleteAllPrinted('cleaning_logs','renderAdminCleaning')">🗑 حذف جميع العمليات المطبوعة</button>
    </div>
    ${logs.map(log=>{
      const total=log.entries?log.entries.length:0;
      const done=log.entries?log.entries.filter(e=>e.done).length:0;
      const status=total>0&&done===total?"مكتمل":"ناقص";
      return `
        <div class="panel" style="margin-bottom:12px">
          <h3>${shiftLabels[log.shift]?.ar || "النظافة"}</h3>
          <p style="font-weight:900;margin-top:8px">${status}</p>
          <p style="color:#7b8674;font-weight:800">${log.createdAtText||""}</p>
          <div style="margin-top:12px">
            ${(log.entries||[]).map(e=>`
              <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e5eadb;padding:8px 0">
                <span>${e.nameAr}</span><b>${e.done?"تم":"لم يتم"}</b>
              </div>`).join("")}
          </div>
          ${adminActionMenu('cleaning_logs',log.id,`printCleaningLog('${log.id}')`,!!log.printed,'renderAdminCleaning')}
        </div>`;
    }).join("")}
  `;
}

function renderAdminOperations(){
  pageLayout("تقرير التشغيل", `<div id="operationAdminBox"></div>`,"renderAdmin()");
  drawOperationAdmin();
}

function drawOperationAdmin(){
  const box=document.getElementById("operationAdminBox");
  if(!box) return;

  if(!operationLogs.length){
    box.innerHTML=`<div class="panel placeholder">لا توجد تقارير تشغيل</div>`;
    return;
  }

  const logs=sortNewest(operationLogs);

  box.innerHTML=`
    <div class="panel" style="margin-bottom:14px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
      <h3>تقرير التشغيل</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-main" onclick="printReport('operations')">🖨 طباعة التقرير</button>
        <button class="btn btn-light danger-btn" onclick="deleteAllPrinted('operation_logs','renderAdminOperations')">🗑 حذف جميع العمليات المطبوعة</button>
      </div>
    </div>
    ${logs.map(log=>`
      <div class="panel" style="margin-bottom:14px">
        <h3>${log.period||"تشغيل"}</h3>
        <div style="border-bottom:1px solid #e5eadb;padding:10px 0">
          <div style="display:flex;justify-content:space-between;gap:10px"><span>${log.taskName||""}</span><b>${log.done?"تم":"لم يتم"}</b></div>
          <div style="color:#7b8674;font-weight:800;margin-top:4px">${log.completedAtText||log.createdAtText||""} - ${log.operatorName||""}</div>
          ${log.note ? `<div style="color:#7b8674;margin-top:6px">📝 ${log.note}</div>` : ""}
        </div>
        ${adminActionMenu('operation_logs',log.id,`printOperationLog('${log.id}')`,!!log.printed,'renderAdminOperations')}
      </div>`).join("")}
  `;
}

function itemsTable(items, withUnit=true){
  const hasIssued = (items||[]).some(item=>item.issuedQty !== undefined && item.issuedQty !== null);
  return `
    <table>
      <thead><tr><th>#</th><th>الصنف</th>${hasIssued ? "<th>المطلوب</th><th>المصروف</th>" : "<th>الكمية</th>"}${withUnit ? "<th>الوحدة</th>" : ""}</tr></thead>
      <tbody>
        ${(items||[]).map((item,i)=>`<tr><td>${i+1}</td><td>${escapeHtml(item.name || item.productName || "")}</td>${hasIssued ? `<td>${escapeHtml(item.qty || "")}</td><td>${escapeHtml(item.issuedQty ?? item.qty ?? "")}</td>` : `<td>${escapeHtml(item.qty || "")}</td>`}${withUnit ? `<td>${escapeHtml(item.unit || "")}</td>` : ""}</tr>`).join("")}
      </tbody>
    </table>`;
}

function buildProductionReport(source=productionLogs){
  if(!source.length) return `<div class="card">لا يوجد إنتاج</div>`;
  return sortNewest(source).map(log=>`
    <div class="card">
      <h3>${escapeHtml(log.section)} - ${escapeHtml(log.chefName)}</h3>
      <div class="meta">${escapeHtml(log.createdAtText||"")}</div>
      ${itemsTable(log.items, false)}
      ${log.note ? `<div class="note"><b>ملاحظة:</b> ${pcNoteHtml(log.note)}</div>` : ""}
    </div>
  `).join("");
}

function buildWasteReport(source=wasteLogs){
  if(!source.length) return `<div class="card">لا يوجد تالف أو هدر</div>`;
  return sortNewest(source).map(log=>`
    <div class="card">
      <h3>${escapeHtml(log.section)} - ${escapeHtml(log.chefName)}</h3>
      <div class="meta">${escapeHtml(log.createdAtText||"")}</div>
      <table>
        <thead><tr><th>الصنف</th><th>الكمية</th><th>السبب</th></tr></thead>
        <tbody>
          <tr>
            <td>${escapeHtml(log.productName||"")}</td>
            <td>${escapeHtml(log.qty||"")}</td>
            <td>${pcNoteHtml(log.reason||"")}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `).join("");
}

function buildOperationsReport(source=operationLogs){
  if(!source.length) return `<div class="card">لا يوجد تشغيل</div>`;
  return sortNewest(source).map(log=>`
    <div class="card">
      <h3>${escapeHtml(log.period||"تشغيل")}</h3>
      <table>
        <tbody>
          <tr><th>المهمة</th><td>${escapeHtml(log.taskName||"")}</td></tr>
          <tr><th>المسؤول</th><td>${escapeHtml(log.operatorName||"")}</td></tr>
          <tr><th>الوقت</th><td>${escapeHtml(log.createdAtText||log.completedAtText||"")}</td></tr>
          <tr><th>الحالة</th><td>${log.done ? "تم" : "لم يتم"}</td></tr>
          ${log.note ? `<tr><th>الملاحظات</th><td>${pcNoteHtml(log.note)}</td></tr>` : ""}
        </tbody>
      </table>
    </div>
  `).join("");
}

async function deleteDocByPath(collectionName,id){
  const {db,doc,deleteDoc}=window.firebaseDB;
  await deleteDoc(doc(db,collectionName,id));
}

function normalizeText(v){return String(v??"").trim();}
function splitArEn(value){const raw=normalizeText(value); if(!raw)return{ar:"",en:""}; const p=raw.split("/").map(x=>x.trim()).filter(Boolean); return p.length>=2?{ar:p[0],en:p.slice(1).join(" / ")}:{ar:raw,en:""};}
function itemDisplayName(i){return i.nameAr||i.name||i.ar||"";}
function itemDisplayEn(i){return i.nameEn||i.en||"";}
function itemCode(i){return i.code||"";}
function escapeHtml(value){return String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");}

function setSettingsTab(tab){localStorage.setItem("pcSettingsTab",tab);}
function settingsStatsCards(){return `<div class="settings-stats"><div><span>الشيفات</span><b>${chefs.length}</b></div><div><span>أصناف المستودع</span><b>${warehouseItems.length}</b></div><div><span>أصناف الإنتاج</span><b>${menuItems.length}</b></div><div><span>الأقسام</span><b>${chefSections.length}</b></div></div>`;}

function csvEscape(v){const s=String(v??""); return /[",\n]/.test(s)?`"${s.replaceAll('"','""')}"`:s;}
function downloadTextFile(filename,text){const blob=new Blob([text],{type:"text/csv;charset=utf-8"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);}
function exportWarehouseCSV(){const rows=[["code","arabic","english","unit","category","quantity"],...warehouseItems.map(i=>[itemCode(i),itemDisplayName(i),itemDisplayEn(i),i.unit||"",i.category||"",pc86Stock(i)===null?"":pc86Stock(i)])]; downloadTextFile("warehouse-items.csv",rows.map(r=>r.map(csvEscape).join(",")).join("\n"));}
function exportMenuCSV(){const rows=[["code","arabic","english","section"],...menuItems.map(i=>[itemCode(i),i.nameAr||"",i.nameEn||"",i.section||""])]; downloadTextFile("menu-items.csv",rows.map(r=>r.map(csvEscape).join(",")).join("\n"));}
function parseExcelRows(file){return new Promise((resolve,reject)=>{if(!window.XLSX){reject(new Error("مكتبة Excel غير محملة"));return;} const reader=new FileReader(); reader.onload=e=>{try{const data=new Uint8Array(e.target.result); const wb=XLSX.read(data,{type:"array"}); const sheet=wb.Sheets[wb.SheetNames[0]]; resolve(XLSX.utils.sheet_to_json(sheet,{header:1,defval:""}));}catch(err){reject(err)}}; reader.onerror=reject; reader.readAsArrayBuffer(file);});}
function detectExcelColumns(header){const n=header.map(x=>String(x||"").trim().toLowerCase()); const find=keys=>n.findIndex(h=>keys.some(k=>h.includes(k))); return{code:find(["code","كود","الكود","رمز"]),ar:find(["arabic","عربي","العربي","اسم عربي","الاسم العربي"]),en:find(["english","انجليزي","الإنجليزي","الانجليزي","اسم انجليزي","الاسم الإنجليزي"]),unit:find(["unit","وحدة","الوحدة"]),section:find(["section","قسم","القسم"]),category:find(["category","تصنيف","التصنيف","الفئة","فئة"]),stock:find(["quantity","stock","الكمية","كمية","المتوفر","المتاح","الرصيد"])};}
function getExcelCell(row,idx){return idx>=0?normalizeText(row[idx]):"";}

function renderSettingsMenuItems(){settingsShell("menu","أصناف المنيو والإنتاج",`<div class="premium-toolbar"><input id="menuSearch" placeholder="بحث بالكود أو العربي أو English أو القسم" oninput="drawMenuItems()"><button class="btn btn-main" onclick="document.getElementById('menuItemForm').classList.toggle('hide')">إضافة صنف</button><button class="btn btn-light" onclick="openSettingsTab('excel')">استيراد Excel</button><button class="btn btn-light" onclick="exportMenuCSV()">تصدير Excel</button></div><div id="pc117BarMenu"></div><div id="menuItemForm" class="premium-form hide"><label>الكود اختياري</label><input id="menuItemCode" placeholder="مثال: CK001"><label>اسم الصنف عربي / English</label><input id="menuItemName" placeholder="مثال: تشيز كيك فراولة / Strawberry Cheesecake"><label>الاسم بالأوردو (اختياري)</label><input id="menuItemUr" lang="ur"><label>الاسم بالبنغالي (اختياري)</label><input id="menuItemBn" lang="bn" dir="ltr"><label>الوحدة</label><select id="menuItemUnit">${Object.keys(PC70_UNITS).map(u=>`<option ${u==="حبة"?"selected":""}>${u}</option>`).join("")}</select><label>الأقسام التي يظهر فيها</label>${pcItemSecChecks("pcNewMenuSec", pc117.menu.link ? [pc117.menu.link] : [])}<button class="btn btn-main" onclick="addMenuItem()">حفظ الصنف</button></div><div id="menuItemsContainer" class="premium-table-wrap"></div>`);drawMenuItems();}
async function addMenuItem(){const rawName=document.getElementById("menuItemName").value.trim(); const code=document.getElementById("menuItemCode").value.trim(); const secs=pcItemSecRead("pcNewMenuSec"); const section=[...secs][0]||""; const names=splitArEn(rawName); const nameAr=names.ar,nameEn=names.en; if(!nameAr&&!nameEn)return; if(code&&menuItems.some(i=>String(i.code||"")===code)){showToast("كود الصنف مستخدم","error");return;} const {db,addDoc,collection,serverTimestamp}=window.firebaseDB; const unit=document.getElementById("menuItemUnit")?.value||"حبة"; const nameUr=(document.getElementById("menuItemUr")?.value||"").trim(), nameBn=(document.getElementById("menuItemBn")?.value||"").trim(); const ref=await addDoc(collection(db,"menu_items"),{code,nameAr:nameAr||nameEn,nameEn,nameUr,nameBn,unit,section,createdAt:serverTimestamp()}); if(secs.size){ try{ await pcItemSecWrite("menu", ref.id, secs); }catch(e){ console.error(e); showToast("أضيف الصنف لكن تعذر ربطه بالأقسام","error"); } } document.getElementById("menuItemName").value=""; document.getElementById("menuItemCode").value=""; showToast("تم إضافة صنف الإنتاج");}

function renderSettingsAbout(){settingsShell("about","حول البرنامج",`<div class="about-card"><img src="assets/logo.png" onerror="this.style.display='none'"><h2>Protein & Carb Operations</h2><p>نظام إدارة التشغيل والإنتاج</p><div class="about-info"><div><span>اسم المنشأة</span><b>Protein & Carb</b></div><div><span>الإصدار</span><b>Premium V1.0</b></div><div><span>حالة النظام</span><b>متصل</b></div><div><span>المطور</span><b>Mimoon Mohammad</b></div><div><span>Email</span><b>mimoon7113@gmail.com</b></div></div></div>${settingsStatsCards()}`);}

let pcSelectedProductionItemId = null;
let pcSelectedWarehouseItemId = null;
let pcActiveChefSectionName = "";

function pc17DateKeyFromMs(ms){
  if(!ms) return "";
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function pc17TodayKey(){
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function pc17DateKey(obj){
  return pc17DateKeyFromMs(getTimeValue(obj));
}

function pc17ItemName(item){
  return item?.nameAr || item?.name || item?.ar || item?.productName || "";
}

function pc17ItemEn(item){
  return item?.nameEn || item?.en || "";
}

function pc17SectionIcon(sectionName){
  const n = String(sectionName || "");
  if(n.includes("حلا") || n.includes("حلويات")) return "fa-cake-candles";
  if(n.includes("مخبوز") || n.includes("فرن")) return "fa-bread-slice";
  if(n.includes("منيو") || n.includes("وجبات")) return "fa-book-open";
  if(n.includes("بوفيه")) return "fa-bowl-food";
  if(n.includes("مشوي") || n.includes("شوي")) return "fa-fire-burner";
  if(n.includes("سلطة")) return "fa-leaf";
  return "fa-utensils";
}

function pc17ChefProductionToday(){
  if(!currentChef) return [];
  const key = pc17TodayKey();
  return (productionLogs||[]).filter(log=>{
    const sameChef = pcMine(log);
    return sameChef && pc17DateKey(log) === key;
  });
}

function pc17ChefWasteToday(){
  if(!currentChef) return [];
  const key = pc17TodayKey();
  return (wasteLogs||[]).filter(log=>{
    return String(log.chefName||"") === String(currentChef.name||"") && pc17DateKey(log) === key;
  });
}

function pc17ChefStatus(){
  const logs = pc17ChefProductionToday();
  if(!logs.length) return {label:"معلق", cls:"pending", qty:0, logs};
  if(logs.some(x=>x.noProduction)) return {label:"لا يوجد إنتاج", cls:"none", qty:0, logs};
  let qty=0;
  logs.forEach(log=>(log.items||[]).forEach(i=>qty+=Number(i.qty||0)));
  return {label:"تم رفع الإنتاج", cls:"done", qty, logs};
}

function pc17SectionStats(sectionName){
  const sectionChefs = (chefs||[]).filter(c=>c.section===sectionName && pcBranchOf(c)===currentBranch);
  const key = pc17TodayKey();
  const logs = (productionLogs||[]).filter(log=>String(log.section||"")===String(sectionName||"") && pcBranchOf(log)===currentBranch && pc17DateKey(log)===key);
  const doneNames = new Set(logs.map(x=>String(x.chefName||"")));
  const done = doneNames.size;
  const total = sectionChefs.length;
  let label = "يحتاج متابعة", cls = "attention";
  if(!total){ label="لا يوجد شيفات"; cls="muted"; }
  else if(done >= total){ label="جاهز"; cls="ready"; }
  else if(done > 0){ label="قيد العمل"; cls="working"; }
  return {total, done, label, cls};
}

function pc17MenuForChef(){
  return pcSecProducts(currentChef?.section || "");   /* only the section's own finished products */
}

function pc17WarehouseForChef(){
  const section = currentChef?.section || "";
  if(typeof pcSecFilter === "function"){ const f = pcSecFilter(section, "raw", warehouseItems||[]); if(f) return f; }
  return (warehouseItems||[]).filter(i=>!i.section || i.section===section);
}

async function submitNoProductionToday(){
  if(!currentChef) return;
  if(!(await pcConfirm("تأكيد تسجيل: لا يوجد إنتاج لهذا اليوم؟",{title:"لا يوجد إنتاج اليوم",okText:"تسجيل"}))) return;
  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"production_logs"),{
    chefName:currentChef.name,
    chefId:currentChef.id,
    section:currentChef.section,
    branchId:currentBranch,
    items:[],
    note:"لا يوجد إنتاج اليوم",
    noProduction:true,
    createdAt:serverTimestamp(),
    createdAtMs:Date.now(),
    createdAtText:nowText()
  });
  productionDraft=[];
  showToast("تم تسجيل لا يوجد إنتاج اليوم");
  renderChefDashboard(currentChef);
}

async function submitWarehouseOrderCore(){
  if(!currentChef) return;
  if(!currentCart || !currentCart.length){
    showToast("السلة فارغة","error");
    return;
  }
  const items=currentCart
    .filter(i=>Number(i.qty||0)>0)
    .map(i=>({
      itemId:i.itemId||i.id||"",
      code:i.code||"",
      name:i.name||"",
      nameEn:i.nameEn||"",
      qty:Number(i.qty||0),
      unit:i.unit||"",
      baseUnit:i.baseUnit||"",
      qtyBase:(i.qtyBase==null?null:i.qtyBase),
      ...(i.supplyRequested ? {supplyRequested:true} : {})
    }));
  if(!items.length){
    showToast("اكتب الكميات أولاً","error");
    return;
  }
  const note=document.getElementById("warehouseOrderNote")?.value?.trim() || "";
  const g = await pcGeoCheck(currentBranch, "الطلب", "record");
  const {db,addDoc,collection,serverTimestamp,doc,setDoc}=window.firebaseDB;
  const orderId = systemSettings.orderCounter || 1001;
  try{ await setDoc(doc(db,"settings","system"),{orderCounter:orderId+1},{merge:true}); }catch(e){}
  await addDoc(collection(db,"warehouse_orders"),{
    orderId,
    chefName:currentChef.name,
    chefId:currentChef.id,
    section:currentChef.section,
    branchId:currentBranch,
    items,
    note,
    status:"جديد",
    issueStatus:"بانتظار الصرف",
    ...(g.geo ? {geo:g.geo} : {}),
    createdAt:serverTimestamp(),
    createdAtMs:Date.now(),
    createdAtText:nowText()
  });
  currentCart=[];
  showToast("تم إرسال الطلب للمستودع");
  if(pcStoreBackFromOrder()) return;
  renderChefDashboard(currentChef);
}

const pc18OldRenderAdmin = typeof renderAdmin === "function" ? renderAdmin : null;

let pc19WarehouseTab = "sum";
let pc19OpenWarehouseOrderId = null;
let pc19IssueDraft = {};

function pc19OrderTime(o){
  return o.createdAtText || o.issuedAtText || o.archivedAtText || "";
}

function pc19OrderNo(o){
  return o.orderId || o.id || "-";
}

function pc19OrderStatus(o){
  return o.issueStatus || o.status || "جديد";
}

function pc19WarehouseCounts(){
  const list = warehouseOrders || [];
  return {
    newOrders: list.filter(o=>o.status==="جديد" || !o.status).length,
    inProgress: list.filter(o=>String(o.issueStatus||"").includes("قيد") || o.status==="قيد الصرف").length,
    doneToday: list.filter(o=>o.status==="تم الاستلام" || o.status==="تم الصرف" || String(o.issueStatus||"").includes("تم")).length,
    internal: (internalIssues||[]).length
  };
}

function pc19FilteredOrders(){
  const list = sortNewest((warehouseOrders||[]).filter(o=>o.status!=="محذوف"));
  if(pc19WarehouseTab==="new") return list.filter(o=>o.status==="جديد" || !o.status);
  if(pc19WarehouseTab==="progress") return list.filter(o=>String(o.issueStatus||"").includes("قيد") || o.status==="قيد الصرف");
  if(pc19WarehouseTab==="done") return list.filter(o=>o.status==="تم الاستلام" || o.status==="تم الصرف" || String(o.issueStatus||"").includes("تم"));
  return list;
}

function renderWarehouse(){
  if(!pc126Can()) return renderWarehouseGate();
  pcSetScope("all");
  pc19OpenWarehouseOrderId = null;
  const c = pc19WarehouseCounts();

  pageLayout("المستودع", `
    <section class="pc19-warehouse-page">
      <div class="pc19-warehouse-head">
        <button onclick="renderGateway()"><i class="fa-solid fa-arrow-right"></i></button>
        <div>
          <span>Protein & Carb Operations</span>
          <h1>المستودع</h1>
          <small>${todayDate()}</small>
        </div>
        <button onclick="renderInternalIssue()"><i class="fa-solid fa-arrow-up-from-bracket"></i></button>
      </div>

      <section class="pc19-warehouse-hero">
        <div>
          <span>ملخص المستودع</span>
          <h2>طلبات وصرف اليوم</h2>
        </div>
      </section>

      <section class="pc19-warehouse-kpis">
        <div><i class="fa-solid fa-file-circle-plus"></i><span>طلبات جديدة</span><b>${c.newOrders}</b></div>
        <div><i class="fa-solid fa-hourglass-half"></i><span>قيد الصرف</span><b>${c.inProgress}</b></div>
        <div><i class="fa-solid fa-circle-check"></i><span>تم التسليم</span><b>${c.doneToday}</b></div>
        <div><i class="fa-solid fa-arrow-right-arrow-left"></i><span>صرف داخلي</span><b>${c.internal}</b></div>
      </section>

      <section class="pc19-tabs">
        <button class="${pc19WarehouseTab==="new"?"active":""}" onclick="pc19WarehouseTab='new';drawWarehouseOrders()">جديد</button>
        <button class="${pc19WarehouseTab==="progress"?"active":""}" onclick="pc19WarehouseTab='progress';drawWarehouseOrders()">قيد الصرف</button>
        <button class="${pc19WarehouseTab==="done"?"active":""}" onclick="pc19WarehouseTab='done';drawWarehouseOrders()">تم التسليم</button>
        <button class="${pc19WarehouseTab==="sum"?"active":""}" onclick="pc19WarehouseTab='sum';drawWarehouseOrders()"><i class="fa-solid fa-layer-group"></i> الطلب المجمّع</button>
        <button onclick="renderInternalIssue()">صرف داخلي</button>
      </section>

      <div id="warehouseOrdersBox"></div>
    </section>
    ${typeof pc18BottomNav==="function" ? pc18BottomNav("warehouse") : ""}
  `,"renderGateway()");

  drawWarehouseOrders();
}

function drawWarehouseOrders(){
  const box = document.getElementById("warehouseOrdersBox");
  if(!box) return;

  document.querySelectorAll(".pc19-tabs button").forEach(b=>{ const m = (b.getAttribute("onclick")||"").match(/pc19WarehouseTab='(\w+)'/); if(m) b.classList.toggle("active", m[1]===pc19WarehouseTab); });
  if(pc19WarehouseTab === "sum"){ box.innerHTML = pcBranchChips(pc19Branch,"pc19SetBranch") + pc126Html(); return; }
  const orders = pc19FilteredOrders().filter(o=>pc19Branch==="all" || pcBranchOf(o)===pc19Branch);
  const chips = pcBranchChips(pc19Branch,"pc19SetBranch");
  if(!orders.length){
    box.innerHTML = `${chips}<div class="pc19-empty">لا توجد طلبات في هذا التصنيف</div>`;
    return;
  }

  box.innerHTML = `
    ${chips}
    ${pc90OutSummary(orders)}
    <div class="pc19-orders-list">
      ${orders.slice(0,pc19Lim).map(o=>pc19OrderCard(o)).join("")}
    </div>
    ${orders.length>pc19Lim ? `<button type="button" class="pc60-more-btn" onclick="pc19Lim+=30;drawWarehouseOrders()">عرض المزيد (${orders.length-pc19Lim})</button>` : ""}
  `;
}

function pc19SetBranch(v){ pc19Branch = v; drawWarehouseOrders(); }

function pc19OrderCard(o){
  const opened = pc19OpenWarehouseOrderId === o.id;
  const items = o.items || [];
  return `
    <article class="pc19-order-card ${opened ? "open" : ""}">
      <div class="pc19-order-head">
        <div>
          <span>طلب #${escapeHtml(pc19OrderNo(o))}</span>
          <h3>${escapeHtml(o.section || "قسم غير محدد")}</h3>
          ${pcBranchTag(o)}
        </div>
        <em>${escapeHtml(pc19OrderStatus(o))}</em>
      </div>

      <div class="pc19-order-meta">
        <span><i class="fa-solid fa-user"></i> ${escapeHtml(o.chefName || "")}</span>
        <span><i class="fa-solid fa-clock"></i> ${escapeHtml(pc19OrderTime(o))}</span>
      </div>

      ${pc90OrderWarn(items)}
      <div class="pc19-order-items">
        ${items.slice(0, opened ? items.length : 3).map((i,idx)=>`
          <div class="${pc90ItemOut(i)?"pc90-out":""}">
            <b>${escapeHtml(i.name || i.productName || "")}${pc90ItemOut(i)?`<span class="pc90-tag">غير متوفر</span>`:""}${i.supplyRequested?`<span class="pc90-tag pc91-req">طلب توفير</span>`:""}</b>
            <span>${escapeHtml(i.qty || "")} ${escapeHtml(i.unit || "")}</span>
          </div>
        `).join("")}
        ${!opened && items.length > 3 ? `<small>+ ${items.length-3} أصناف أخرى</small>` : ""}
      </div>

      ${opened ? pc19OrderIssueForm(o) : `
        <button class="pc19-open-btn" onclick="renderOrder('${o.id}','warehouse')">${(o.status==="جديد"||!o.status) ? "فتح الطلب وتسليمه" : "عرض الطلب"}</button>
      `}
    </article>
  `;
}

function pc19OrderIssueForm(o){
  const items = o.items || [];
  return `
    <div class="pc19-issue-form">
      <h4>صرف الطلب</h4>
      <div class="pc19-issue-head-row">
        <span>الصنف</span>
        <span>المطلوب</span>
        <span>المصروف</span>
      </div>
      ${items.map((i,idx)=>{
        const key = `${o.id}_${idx}`;
        const val = pc19IssueDraft[key] ?? i.issuedQty ?? i.qty ?? "";
        return `
          <div class="pc19-issue-row ${pc90ItemOut(i)?"pc90-out":""}">
            <div>
              <b>${escapeHtml(i.name || i.productName || "")}${pc90ItemOut(i)?`<span class="pc90-tag">غير متوفر</span>`:""}${i.supplyRequested?`<span class="pc90-tag pc91-req">طلب توفير</span>`:""}</b>
              <small>${escapeHtml(i.unit || "")}</small>${pc86StockLine(i)}
            </div>
            <span>${escapeHtml(i.qty || "")}</span>
            <input type="number" min="0" inputmode="numeric" value="${escapeHtml(val)}" onchange="pc19IssueDraft['${key}']=Number(this.value||0)">
          </div>
        `;
      }).join("")}

      <textarea id="pc19OrderNote_${o.id}" placeholder="ملاحظة للمستودع / الإدارة">${escapeHtml(o.issueNote || "")}</textarea>

      <div class="pc19-order-actions">
        <button class="pc19-secondary" onclick="pc19OpenWarehouseOrderId=null;drawWarehouseOrders()">إغلاق</button>
        <button class="pc19-main" onclick="pc19ConfirmIssueOrder('${o.id}')">صرف الطلب</button>
      </div>
    </div>
  `;
}

async function pc19ConfirmIssueOrder(orderId){
  const order = (warehouseOrders||[]).find(o=>o.id===orderId);
  if(!order) return;

  const items = (order.items||[]).map((i,idx)=>{
    const key = `${orderId}_${idx}`;
    const issuedQty = Number(pc19IssueDraft[key] ?? i.issuedQty ?? i.qty ?? 0);
    return {...i, issuedQty};
  });

  const note = document.getElementById("pc19OrderNote_"+orderId)?.value?.trim() || "";
  const {db,doc,updateDoc}=window.firebaseDB;

  await updateDoc(doc(db,"warehouse_orders",orderId),{
    items,
    issueNote:note,
    issueStatus:"تم الصرف",
    status:"تم الصرف",
    issuedAtMs:Date.now(),
    issuedAtText:nowText()
  });
  await pc86Deduct(items);

  pc19OpenWarehouseOrderId = null;
  showToast("تم صرف الطلب");
  drawWarehouseOrders();
}

let pc19SelectedInternalItemId = null;

function renderInternalIssue(){
  internalIssueCart = internalIssueCart || [];

  pageLayout("صرف داخلي", `
    <section class="pc19-internal-page">
      <div class="pc19-warehouse-head">
        <button onclick="renderWarehouse()"><i class="fa-solid fa-arrow-right"></i></button>
        <div>
          <span>المستودع</span>
          <h1>صرف داخلي</h1>
          <small>${todayDate()}</small>
        </div>
        <button onclick="renderGateway()"><i class="fa-solid fa-house"></i></button>
      </div>

      <section class="pc19-panel">
        <label>موظف المستودع</label>
        <select id="pc19InternalStaff">
          <option value="">اختر الموظف</option>
          ${(warehouseStaff||[]).map(s=>`<option>${escapeHtml(s.name||"")}</option>`).join("")}
        </select>

        <label>جهة الصرف</label>
        <select id="pc19InternalDestination">
          <option value="">اختر الجهة</option>
          ${(internalDestinations||[]).map(d=>`<option>${escapeHtml(d.name||"")}</option>`).join("")}
        </select>
      </section>

      <section class="pc19-panel">
        <div class="pc19-panel-head"><h3>الأصناف</h3></div>
        <input id="pc19InternalSearch" placeholder="بحث عن صنف" oninput="pc19DrawInternalItems()">
        <div id="pc19InternalItemsBox"></div>
      </section>

      <section class="pc19-panel">
        <div class="pc19-panel-head"><h3>سلة الصرف الداخلي</h3></div>
        <div id="pc19InternalCartBox"></div>
        <textarea id="pc19InternalNote" placeholder="ملاحظة"></textarea>
        <button class="pc19-main full" onclick="pc19SubmitInternalIssue()">اعتماد الصرف الداخلي</button>
      </section>
    </section>
    ${typeof pc18BottomNav==="function" ? pc18BottomNav("warehouse") : ""}
  `,"renderWarehouse()");

  pc19DrawInternalItems();
  pc19DrawInternalCart();
}

function pc19DrawInternalItems(){
  const box = document.getElementById("pc19InternalItemsBox");
  if(!box) return;

  const q = (document.getElementById("pc19InternalSearch")?.value||"").trim().toLowerCase();
  const list = (warehouseItems||[]).filter(i=>
    String(i.name||i.nameAr||"").toLowerCase().includes(q) ||
    String(i.nameEn||"").toLowerCase().includes(q) ||
    String(i.code||"").toLowerCase().includes(q)
  ).slice(0,120);

  if(!list.length){
    box.innerHTML = `<div class="pc19-empty">لا توجد أصناف</div>`;
    return;
  }

  box.innerHTML = `
    <div class="pc19-select-list">
      ${list.map(i=>`
        <div class="pc19-select-row ${pc19SelectedInternalItemId===i.id ? "open" : ""}">
          <button onclick="pc19SelectedInternalItemId='${i.id}';pc19DrawInternalItems()">
            <div>
              <b>${escapeHtml(i.nameAr||i.name||"")}</b>
              <small>${escapeHtml([i.code,i.nameEn,i.unit].filter(Boolean).join(" • "))}</small>
            </div>
            <i class="fa-solid fa-chevron-left"></i>
          </button>
          ${pc19SelectedInternalItemId===i.id ? `
            <div class="pc19-inline-add">
              <input id="pc19InternalQty_${i.id}" type="number" min="1" inputmode="numeric" placeholder="الكمية">
              <button onclick="pc19AddInternalItem('${i.id}')">إضافة</button>
            </div>
          ` : ""}
        </div>
      `).join("")}
    </div>
  `;
}

function pc19AddInternalItem(id){
  const item = (warehouseItems||[]).find(i=>i.id===id);
  if(!item) return;
  const qty = Number(document.getElementById("pc19InternalQty_"+id)?.value || 0);
  if(!qty || qty <= 0){
    showToast("اكتب الكمية أولاً","error");
    return;
  }

  const existing = internalIssueCart.find(x=>x.itemId===id);
  if(existing){
    existing.qty = Number(existing.qty||0) + qty;
  }else{
    internalIssueCart.push({
      itemId:id,
      code:item.code||"",
      name:item.nameAr||item.name||"",
      nameEn:item.nameEn||"",
      unit:item.unit||"",
      qty
    });
  }

  pc19SelectedInternalItemId = null;
  pc19DrawInternalItems();
  pc19DrawInternalCart();
  showToast("تمت إضافة الصنف");
}

function pc19DrawInternalCart(){
  const box = document.getElementById("pc19InternalCartBox");
  if(!box) return;

  if(!internalIssueCart.length){
    box.innerHTML = `<div class="pc19-empty">السلة فارغة</div>`;
    return;
  }

  box.innerHTML = `
    <div class="pc19-cart-list">
      ${internalIssueCart.map((i,idx)=>`
        <div class="pc19-cart-row">
          <div><b>${escapeHtml(i.name||"")}</b><small>${escapeHtml([i.code,i.unit].filter(Boolean).join(" • "))}</small></div>
          <input type="number" min="1" inputmode="numeric" value="${escapeHtml(i.qty||1)}" onchange="internalIssueCart[${idx}].qty=Number(this.value||1)">
          <button onclick="internalIssueCart.splice(${idx},1);pc19DrawInternalCart()"><i class="fa-solid fa-xmark"></i></button>
        </div>
      `).join("")}
    </div>
  `;
}

async function pc19SubmitInternalIssue(){
  const staff = document.getElementById("pc19InternalStaff")?.value || "";
  const destination = document.getElementById("pc19InternalDestination")?.value || "";
  const note = document.getElementById("pc19InternalNote")?.value?.trim() || "";

  if(!staff || !destination){
    showToast("اختر الموظف والجهة","error");
    return;
  }

  if(!internalIssueCart.length){
    showToast("السلة فارغة","error");
    return;
  }

  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"internal_issues"),{
    branchId:currentBranch,
    staff,
    destination,
    items:internalIssueCart,
    note,
    createdAt:serverTimestamp(),
    createdAtMs:Date.now(),
    createdAtText:nowText()
  });

  internalIssueCart = [];
  showToast("تم اعتماد الصرف الداخلي");
  renderWarehouse();
}

let pc21AdminUnlocked = false;

function pc21GoSection(type){
  if(type === "warehouse"){
    if(typeof renderAdminWarehouse === "function") return renderAdminWarehouse();
    if(typeof renderWarehouse === "function") return renderWarehouse();
  }
  if(type === "production"){
    if(typeof renderAdminProduction === "function") return renderAdminProduction();
  }
  if(type === "waste"){
    if(typeof renderAdminWaste === "function") return renderAdminWaste();
  }
  if(type === "cleaning"){
    if(typeof renderAdminCleaning === "function") return renderAdminCleaning();
    if(typeof renderCleaning === "function") return renderCleaning();
  }
  if(type === "operations"){
    if(typeof renderAdminOperations === "function") return renderAdminOperations();
    if(typeof renderOperations === "function") return renderOperations();
  }
  if(type === "reports"){
    if(typeof renderAdminPDF === "function") return renderAdminPDF();
  }
  if(type === "archive"){
    if(typeof renderAdminArchive === "function") return renderAdminArchive();
    if(typeof showToast === "function") return showToast("الأرشيف غير مفعل بعد");
  }
}

var PC18_NAV = [
  ["home","fa-house","الرئيسية","renderHome()"],
  ["cleaning","fa-broom","النظافة","renderCleaning()"],
  ["operations","fa-gears","التشغيل","renderOperations()"]];
function pc18BottomNav(active="home"){
  if(!PC18_NAV.some(n=>n[0]===active)) return "";
  return `
    <nav class="pc18-bottom-nav">
      ${PC18_NAV.map(n=>`<button class="${active===n[0]?"active":""}" type="button" onclick="${n[3]}"><i class="fa-solid ${n[1]}"></i><span>${n[2]}</span></button>`).join("")}
    </nav>
  `;
}

function pc21SafeList(name){
  try{
    if(typeof window !== "undefined" && Array.isArray(window[name])) return window[name];
  }catch(e){}
  try{
    if(name === "productionLogs" && typeof productionLogs !== "undefined" && Array.isArray(productionLogs)) return productionLogs;
    if(name === "wasteLogs" && typeof wasteLogs !== "undefined" && Array.isArray(wasteLogs)) return wasteLogs;
    if(name === "warehouseOrders" && typeof warehouseOrders !== "undefined" && Array.isArray(warehouseOrders)) return warehouseOrders;
    if(name === "cleaningLogs" && typeof cleaningLogs !== "undefined" && Array.isArray(cleaningLogs)) return cleaningLogs;
    if(name === "operationLogs" && typeof operationLogs !== "undefined" && Array.isArray(operationLogs)) return operationLogs;
    if(name === "internalIssues" && typeof internalIssues !== "undefined" && Array.isArray(internalIssues)) return internalIssues;
    if(name === "chefs" && typeof chefs !== "undefined" && Array.isArray(chefs)) return chefs;
    if(name === "operationTasks" && typeof operationTasks !== "undefined" && Array.isArray(operationTasks)) return operationTasks;
    if(name === "cleaningTasks" && typeof cleaningTasks !== "undefined" && Array.isArray(cleaningTasks)) return cleaningTasks;
    if(name === "dailyArchives" && typeof dailyArchives !== "undefined" && Array.isArray(dailyArchives)) return dailyArchives;
    if(name === "archives" && typeof archives !== "undefined" && Array.isArray(archives)) return archives;
  }catch(e){}
  return [];
}

function pc21SafeSettings(){
  try{
    if(typeof systemSettings !== "undefined" && systemSettings) return systemSettings;
  }catch(e){}
  try{
    if(typeof window !== "undefined" && window.systemSettings) return window.systemSettings;
  }catch(e){}
  return {};
}

function pc21TodayKey(){
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function pc21DateKey(obj){
  try{
    if(typeof pc17DateKey === "function") return pc17DateKey(obj);
  }catch(e){}
  try{
    if(typeof getTimeValue === "function"){
      const ms = getTimeValue(obj);
      if(ms){
        const d = new Date(ms);
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      }
    }
  }catch(e){}
  return "";
}

function pc21CheckAdminPassword(){
  const input = document.getElementById("pc21AdminPassword");
  const pass = input ? input.value.trim() : "";
  const correct = String(pc21SafeSettings().adminPassword || "");
  if(!pcEmpIsAdmin() && pass !== correct){
    if(typeof showToast === "function") showToast("كلمة المرور غير صحيحة","error");
    else alert("كلمة المرور غير صحيحة");
    return;
  }
  try{
    pc21OpenAdmin();
  }catch(err){
    console.error("Admin open error:", err);
    if(typeof showToast === "function") showToast("حدث خطأ في فتح الإدارة","error");
    else alert("حدث خطأ في فتح الإدارة");
  }
}

function renderAdminGate(){
  const bottom = typeof pc18BottomNav === "function" ? pc18BottomNav("admin") : "";

  app.innerHTML = `
    <main class="app">
      <section class="pc21-admin-gate">
        <div class="pc21-admin-gate-card">
          <div class="pc21-admin-gate-icon"><i class="fa-solid fa-shield-halved"></i></div>
          <h2>الإدارة</h2>
          <p>أدخل كلمة مرور الإدارة للمتابعة</p>
          <input id="pc21AdminPassword" type="password" placeholder="كلمة مرور الإدارة" autocomplete="current-password">
          <button id="pc21AdminLogin" class="btn btn-main" type="button">دخول الإدارة</button>
        </div>
      </section>
    </main>
    ${bottom}
  `;

  setTimeout(()=>{
    const input = document.getElementById("pc21AdminPassword");
    const btn = document.getElementById("pc21AdminLogin");
    input?.focus();
    btn?.addEventListener("click", pc21CheckAdminPassword);
    input?.addEventListener("keydown", e=>{
      if(e.key === "Enter") pc21CheckAdminPassword();
    });
  }, 0);
}

function renderAdmin(){
  try{
    return pc21OpenAdmin();
  }catch(err){
    console.error("Admin render error:", err);
    if(typeof showToast === "function") showToast("تعذر فتح الإدارة","error");
  }
}

function pc22EnsureAdminStyle(){
  return;
  if(document.getElementById("pc22AdminStyle")) return;
  const st = document.createElement("style");
  st.id = "pc22AdminStyle";
  st.textContent = `
    .pc21-admin-page{padding-bottom:112px!important}
    .pc21-admin-grid{
      display:grid!important;
      grid-template-columns:repeat(2,minmax(0,1fr))!important;
      gap:12px!important;
      align-items:stretch!important;
      margin-top:10px!important;
      clear:both!important;
    }
    .pc21-admin-card{
      position:relative!important;
      min-height:136px!important;
      border:0!important;
      background:rgba(255,255,255,.94)!important;
      border:1px solid rgba(255,255,255,.78)!important;
      border-radius:28px!important;
      box-shadow:var(--shadow-soft,0 14px 35px rgba(18,51,37,.10))!important;
      padding:16px 10px!important;
      display:grid!important;
      place-items:center!important;
      text-align:center!important;
      gap:6px!important;
      color:var(--green-dark,#2f5f1f)!important;
      font-weight:900!important;
      cursor:pointer!important;
      overflow:hidden!important;
      z-index:1!important;
    }
    .pc21-admin-card::before{
      content:""!important;
      position:absolute!important;
      width:94px!important;
      height:94px!important;
      border-radius:50%!important;
      background:rgba(244,197,66,.15)!important;
      top:-44px!important;
      right:-36px!important;
      z-index:0!important;
    }
    .pc21-admin-card-icon{
      position:relative!important;
      z-index:1!important;
      width:62px!important;
      height:62px!important;
      border-radius:50%!important;
      background:linear-gradient(135deg,var(--green-dark,#2f5f1f),#113820)!important;
      color:var(--gold,var(--yellow,#f4c542))!important;
      border:3px solid rgba(244,197,66,.72)!important;
      display:flex!important;
      align-items:center!important;
      justify-content:center!important;
      font-size:25px!important;
      box-shadow:0 12px 24px rgba(18,51,37,.14)!important;
    }
    .pc21-admin-card b,
    .pc21-admin-card span,
    .pc21-admin-card em{position:relative!important;z-index:2!important}
    .pc21-admin-card b{color:var(--green-dark,#2f5f1f)!important;font-size:17px!important;font-weight:900!important}
    .pc21-admin-card span{color:var(--muted,#7b8674)!important;font-size:12px!important;font-weight:900!important}
    .pc21-admin-card em{
      position:absolute!important;
      top:12px!important;
      left:12px!important;
      min-width:28px!important;
      height:28px!important;
      border-radius:999px!important;
      background:var(--green-soft,#e8f4df)!important;
      color:var(--green-dark,#2f5f1f)!important;
      border:3px solid white!important;
      display:flex!important;
      align-items:center!important;
      justify-content:center!important;
      font-style:normal!important;
      font-size:11px!important;
      font-weight:900!important;
      padding:0 7px!important;
    }
    .pc21-admin-card.warn em{background:#FFF6D6!important;color:#8A6500!important}
    .pc21-admin-card.danger em{background:#FFF1F1!important;color:#B91C1C!important}
    .pc21-admin-head{position:relative!important;z-index:5!important}
    .pc21-admin-head button{position:relative!important;z-index:10!important}
    .pc21-admin-hero,.pc21-alert-grid,.pc21-admin-section-title,.pc21-admin-grid{position:relative!important;z-index:1!important}
    @media(max-width:380px){
      .pc21-admin-grid{grid-template-columns:1fr!important}
    }
  `;
  document.head.appendChild(st);
}

function pc22OpenReports(){
  if(typeof renderAdminPDF === "function"){
    return renderAdminPDF();
  }
  if(typeof showToast === "function") showToast("التقارير غير مفعلة بعد");
}

function pc22OpenWarehousePremium(){
  if(typeof renderWarehouse === "function"){
    return renderWarehouse();
  }
  if(typeof showToast === "function") showToast("واجهة المستودع غير موجودة","error");
}

function pc22CheckWarehousePassword(){
  const input = document.getElementById("pc22WarehousePassword");
  const pass = input ? input.value.trim() : "";
  const correct = String(pc21SafeSettings().warehousePassword || "");
  if(!pcEmpIsAdmin() && pass !== correct){
    if(typeof showToast === "function") showToast("كلمة المرور غير صحيحة","error");
    else alert("كلمة المرور غير صحيحة");
    return;
  }
  pc22OpenWarehousePremium();
}

function renderWarehouseGate(){
  const bottom = typeof pc18BottomNav === "function" ? pc18BottomNav("warehouse") : "";

  app.innerHTML = `
    <main class="app">
      <section class="pc21-admin-gate">
        <div class="pc21-admin-gate-card">
          <div class="pc21-admin-gate-icon"><i class="fa-solid fa-boxes-stacked"></i></div>
          <h2>المستودع</h2>
          <p>أدخل كلمة مرور المستودع للمتابعة</p>
          <input id="pc22WarehousePassword" type="password" placeholder="كلمة مرور المستودع" autocomplete="current-password">
          <button id="pc22WarehouseLogin" class="btn btn-main" type="button">دخول المستودع</button>
        </div>
      </section>
    </main>
    ${bottom}
  `;

  setTimeout(()=>{
    const input = document.getElementById("pc22WarehousePassword");
    const btn = document.getElementById("pc22WarehouseLogin");
    input?.focus();
    btn?.addEventListener("click", pc22CheckWarehousePassword);
    input?.addEventListener("keydown", e=>{
      if(e.key === "Enter") pc22CheckWarehousePassword();
    });
  }, 0);
}

let pc24ActiveAdminPanel = "";

function pc24SafeList(name){
  if(typeof pc21SafeList === "function") return pc21SafeList(name);
  try{
    if(name === "productionLogs" && Array.isArray(productionLogs)) return productionLogs;
    if(name === "wasteLogs" && Array.isArray(wasteLogs)) return wasteLogs;
    if(name === "warehouseOrders" && Array.isArray(warehouseOrders)) return warehouseOrders;
    if(name === "cleaningLogs" && Array.isArray(cleaningLogs)) return cleaningLogs;
    if(name === "operationLogs" && Array.isArray(operationLogs)) return operationLogs;
    if(name === "internalIssues" && Array.isArray(internalIssues)) return internalIssues;
    if(name === "chefs" && Array.isArray(chefs)) return chefs;
    if(name === "operationTasks" && Array.isArray(operationTasks)) return operationTasks;
    if(name === "cleaningTasks" && Array.isArray(cleaningTasks)) return cleaningTasks;
    if(name === "dailyArchives" && Array.isArray(dailyArchives)) return dailyArchives;
    if(name === "archives" && Array.isArray(archives)) return archives;
  }catch(e){}
  return [];
}

function pc24TodayKey(){
  if(typeof pc21TodayKey === "function") return pc21TodayKey();
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function pc24DateKey(x){
  if(typeof pc21DateKey === "function") return pc21DateKey(x);
  if(typeof pc17DateKey === "function") return pc17DateKey(x);
  try{
    const ms = typeof getTimeValue === "function" ? getTimeValue(x) : (x.createdAtMs || x.timeMs || 0);
    if(ms){
      const d = new Date(ms);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    }
  }catch(e){}
  return "";
}

function pc24Today(list){
  const key = pc24TodayKey();
  return (list || []).filter(x => pc24DateKey(x) === key);
}

function pc24ProductionQty(list){
  let total = 0;
  (list || []).forEach(log => (log.items || []).forEach(i => total += Number(i.qty || 0)));
  return total;
}

function pc24AdminStats(){
  const prodToday = pc24Today(pc24SafeList("productionLogs"));
  const wasteToday = pc24Today(pc24SafeList("wasteLogs"));
  const whToday = pc24Today(pc24SafeList("warehouseOrders"));
  const cleanToday = pc24Today(pc24SafeList("cleaningLogs"));
  const opsToday = pc24Today(pc24SafeList("operationLogs"));
  const internalToday = pc24Today(pc24SafeList("internalIssues"));
  const chefsList = pc24SafeList("chefs");
  const operationTasksList = pc24SafeList("operationTasks");
  const cleaningTasksList = pc24SafeList("cleaningTasks");

  const pendingChefs = pc24PendingChefs(prodToday, chefsList);
  const missingTasks = [...pc24MissingCleaning(cleanToday, cleaningTasksList), ...pc24MissingOperations(opsToday, operationTasksList)];

  return {
    newWarehouse:pc24SafeList("warehouseOrders").filter(o => o.status === "جديد" || !o.status).length,
    warehouseToday:whToday.length,
    productionQty:pc24ProductionQty(prodToday),
    productionLogs:prodToday.length,
    pendingChefs:pendingChefs.length,
    waste:wasteToday.length,
    cleaning:cleanToday.length,
    operations:opsToday.length,
    internal:internalToday.length,
    incomplete:missingTasks.length,
    archives:pc24SafeList("dailyArchives").length || pc24SafeList("archives").length || 0,
    pendingRows:pendingChefs,
    missingRows:missingTasks,
    topItems:pc24TopItems(prodToday)
  };
}

function pc24PendingChefs(prodToday, chefsList){
  return (chefsList || []).filter(c=>{
    return !(prodToday || []).some(log =>
      pcMine(log,c)
    );
  }).map(c=>({
    title:c.name || "شيف بدون اسم",
    meta:c.section || "قسم غير محدد",
    icon:"fa-user-clock"
  }));
}

function pc24ShiftName(shift){
  try{
    if(typeof shiftLabels !== "undefined" && shiftLabels[shift]?.ar) return shiftLabels[shift].ar;
  }catch(e){}
  const map = {morning:"قبل الافتتاح", afternoon:"منتصف اليوم", night:"الإغلاق"};
  return map[shift] || shift || "النظافة";
}

function pc24TimeValue(x){
  try{
    if(typeof getTimeValue === "function") return getTimeValue(x);
  }catch(e){}
  return x.createdAtMs || x.timeMs || 0;
}

function pc24MissingCleaning(cleanToday, cleaningTasksList){
  const rows = [];
  const shifts = ["morning","afternoon","night"];
  const logs = cleanToday || [];
  const tasks = cleaningTasksList || [];

  shifts.forEach(shift=>{
    const shiftTasks = tasks.filter(t=>t[shift]);
    if(!shiftTasks.length) return;

    const shiftLogs = logs.filter(l=>l.shift === shift).sort((a,b)=>pc24TimeValue(a)-pc24TimeValue(b));
    const latest = shiftLogs[shiftLogs.length-1];

    if(!latest){
      rows.push({
        title:`النظافة - ${pc24ShiftName(shift)}`,
        meta:`لم يرفع التقرير • ${shiftTasks.length} مهام`,
        icon:"fa-broom"
      });
      return;
    }

    (latest.entries || []).filter(e=>!e.done).forEach(e=>{
      rows.push({
        title:e.nameAr || e.name || "مهمة نظافة",
        meta:`النظافة • ${pc24ShiftName(shift)}`,
        icon:"fa-broom"
      });
    });
  });

  return rows;
}

function pc24MissingOperations(opsToday, operationTasksList){
  const rows = [];
  const logs = opsToday || [];
  (operationTasksList || []).forEach(t=>{
    const done = logs.some(l=>{
      const sameId = String(l.taskId || "") === String(t.id || "");
      const sameName = String(l.taskName || "") === String(t.name || "");
      return (sameId || sameName) && l.done !== false;
    });

    if(!done){
      rows.push({
        title:t.name || "مهمة تشغيل",
        meta:`التشغيل • ${t.period || t.time || "بدون وقت"}`,
        icon:"fa-industry"
      });
    }
  });
  return rows;
}

function pc24TopItems(prodToday){
  const map = {};
  (prodToday || []).forEach(log=>{
    (log.items || []).forEach(i=>{
      const name = i.name || i.productName || "صنف غير محدد";
      if(!map[name]) map[name] = {title:name, qty:0, icon:"fa-ranking-star"};
      map[name].qty += Number(i.qty || 0);
    });
  });
  return Object.values(map).sort((a,b)=>b.qty-a.qty).slice(0,8).map(x=>({
    title:x.title,
    meta:`${x.qty} كمية`,
    icon:x.icon
  }));
}

function pc24ToggleAdminPanel(panel){
  pc24ActiveAdminPanel = pc24ActiveAdminPanel === panel ? "" : panel;
  pc21OpenAdmin();
}

function pc24SummaryCard(type, title, value, meta, state){
  const active = pc24ActiveAdminPanel === type;
  const canOpen = ["pending","missing","topItems"].includes(type);
  return `
    <button type="button" class="pc24-summary-card ${state || ""} ${active ? "active" : ""}" ${canOpen ? `onclick="pc24ToggleAdminPanel('${type}')"` : ""}>
      <span>${title}</span>
      <b>${value}</b>
      <small>${meta}</small>
      ${canOpen ? `<i class="fa-solid ${active ? "fa-chevron-up" : "fa-chevron-down"}"></i>` : ""}
    </button>
  `;
}

function pc24Panel(title, rows, emptyText){
  if(!pc24ActiveAdminPanel) return "";
  return `
    <section class="pc24-drop-panel">
      <div class="pc24-drop-head">
        <h3>${title}</h3>
        <button type="button" onclick="pc24ActiveAdminPanel='';pc21OpenAdmin()"><i class="fa-solid fa-xmark"></i></button>
      </div>
      ${
        rows && rows.length
        ? `<div class="pc24-drop-list">${rows.map(r=>`
            <div class="pc24-drop-row">
              <i class="fa-solid ${r.icon || "fa-circle-info"}"></i>
              <div>
                <b>${escapeHtml(r.title || "")}</b>
                <small>${escapeHtml(r.meta || "")}</small>
              </div>
            </div>
          `).join("")}</div>`
        : `<div class="pc24-empty">${emptyText}</div>`
      }
    </section>
  `;
}

function pc24ActivePanelHtml(s){
  if(pc24ActiveAdminPanel === "pending") return pc24Panel("إنتاج معلق", s.pendingRows, "لا يوجد إنتاج معلق");
  if(pc24ActiveAdminPanel === "missing") return pc24Panel("مهام ناقصة", s.missingRows, "لا توجد مهام ناقصة");
  if(pc24ActiveAdminPanel === "topItems") return pc24Panel("أكثر الأصناف إنتاجاً", s.topItems, "لا توجد بيانات إنتاج اليوم");
  return "";
}

function pc24SectionStatus(type, s){
  if(type === "warehouse") return `${s.newWarehouse} جديد • ${s.internal} داخلي`;
  if(type === "production") return s.pendingChefs ? `${s.pendingChefs} معلق` : `${s.productionQty} اليوم`;
  if(type === "waste") return `${s.waste} اليوم`;
  if(type === "cleaning") return s.cleaning ? `${s.cleaning} تقارير` : "بانتظار";
  if(type === "operations") return s.operations ? `${s.operations} تقارير` : "بانتظار";
  if(type === "reports") return "PDF يومي";
  if(type === "archive") return s.archives ? `${s.archives} أيام` : "أيام سابقة";
  return "";
}

function pc24SectionBadge(type, s){
  if(type === "warehouse") return (s.newWarehouse || s.internal) ? (s.newWarehouse || s.internal) : "";
  if(type === "production") return s.pendingChefs ? s.pendingChefs : "✓";
  if(type === "waste") return s.waste || "";
  if(type === "cleaning") return s.cleaning || "";
  if(type === "operations") return s.operations || "";
  if(type === "reports") return "PDF";
  if(type === "archive") return s.archives || "";
  return "";
}

function pc24SectionState(type, s){
  if(type === "production" && s.pendingChefs) return "warn";
  if(type === "warehouse" && (s.newWarehouse || s.internal)) return "warn";
  if(type === "waste" && s.waste) return "danger";
  return "";
}

function pc21AdminSectionCard(type, icon, title, s){
  const status = pc24SectionStatus(type, s);
  const badge = pc24SectionBadge(type, s);
  const state = pc24SectionState(type, s);
  return `
    <button class="pc21-admin-card ${state}" type="button" onclick="pc21GoSection('${type}')">
      <div class="pc21-admin-card-icon"><i class="fa-solid ${icon}"></i></div>
      <b>${title}</b>
      <span>${status}</span>
      ${badge !== "" && badge !== null && badge !== undefined ? `<em>${badge}</em>` : ""}
    </button>
  `;
}

function pc24EnsureStyle(){
  return;
  if(document.getElementById("pc24AdminStyle")) return;
  const st = document.createElement("style");
  st.id = "pc24AdminStyle";
  st.textContent = `
    .pc21-admin-page{padding-bottom:150px!important}
    .pc21-admin-grid{
      display:grid!important;
      grid-template-columns:repeat(2,minmax(0,1fr))!important;
      gap:12px!important;
      align-items:stretch!important;
      margin-top:10px!important;
      padding-bottom:40px!important;
    }
    .pc21-admin-card{
      width:100%!important;
      min-width:0!important;
      min-height:136px!important;
      position:relative!important;
      z-index:1!important;
      overflow:hidden!important;
    }
    .pc24-summary-grid{
      display:grid!important;
      grid-template-columns:repeat(2,minmax(0,1fr))!important;
      gap:12px!important;
      margin-bottom:14px!important;
    }
    .pc24-summary-card{
      border:0!important;
      background:rgba(255,255,255,.94)!important;
      border:1px solid rgba(255,255,255,.78)!important;
      border-radius:26px!important;
      box-shadow:var(--shadow-soft,0 14px 35px rgba(18,51,37,.10))!important;
      padding:15px!important;
      text-align:right!important;
      position:relative!important;
      color:var(--green-dark,#2f5f1f)!important;
      cursor:pointer!important;
      min-height:104px!important;
      overflow:hidden!important;
      z-index:1!important;
    }
    .pc24-summary-card.warn{background:#FFF6D6!important}
    .pc24-summary-card.danger{background:#FFF1F1!important}
    .pc24-summary-card.active{outline:3px solid rgba(244,197,66,.35)!important}
    .pc24-summary-card span{display:block;color:var(--muted,#7b8674);font-weight:900;font-size:12px}
    .pc24-summary-card b{display:block;color:var(--green-dark,#2f5f1f);font-size:31px;font-weight:900;line-height:1.1}
    .pc24-summary-card small{color:var(--muted,#7b8674);font-weight:800}
    .pc24-summary-card > i{position:absolute;top:14px;left:14px;color:var(--green-dark,#2f5f1f);font-size:14px}
    .pc24-drop-panel{
      background:rgba(255,255,255,.94)!important;
      border:1px solid rgba(255,255,255,.78)!important;
      border-radius:28px!important;
      box-shadow:var(--shadow-soft,0 14px 35px rgba(18,51,37,.10))!important;
      padding:16px!important;
      margin:0 0 16px!important;
      position:relative!important;
      z-index:2!important;
      clear:both!important;
    }
    .pc24-drop-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
    .pc24-drop-head h3{color:var(--green-dark,#2f5f1f);font-size:22px;font-weight:900}
    .pc24-drop-head button{
      width:38px;height:38px;border:0;border-radius:14px;
      background:var(--green-soft,#e8f4df);color:var(--green-dark,#2f5f1f);
      display:flex;align-items:center;justify-content:center
    }
    .pc24-drop-list{display:grid;gap:9px}
    .pc24-drop-row{
      display:flex;align-items:center;gap:10px;padding:10px;border-radius:18px;
      background:rgba(239,249,240,.65);border:1px solid rgba(67,169,77,.12)
    }
    .pc24-drop-row > i{
      width:38px;height:38px;border-radius:14px;background:white;color:var(--green-dark,#2f5f1f);
      display:flex;align-items:center;justify-content:center;flex:none
    }
    .pc24-drop-row b{display:block;color:var(--green-dark,#2f5f1f);font-weight:900;font-size:14px}
    .pc24-drop-row small{display:block;color:var(--muted,#7b8674);font-weight:800;font-size:12px;margin-top:2px}
    .pc24-empty{
      padding:16px;border-radius:20px;background:var(--green-soft,#e8f4df);
      color:var(--green-dark,#2f5f1f);font-weight:900;text-align:center
    }

    /* Fix print/delete buttons hidden behind next cards */
    .report-card,.report-section,.admin-report-card,.pc18-dash-card,.pc20-report-card,.panel,.card{
      overflow:visible!important;
      height:auto!important;
      max-height:none!important;
    }
    .report-actions,.card-actions,.print-actions,.admin-actions,.archive-actions,
    .report-card .actions,.panel .actions,.card .actions{
      position:relative!important;
      z-index:20!important;
      display:flex!important;
      flex-wrap:wrap!important;
      gap:10px!important;
      margin-top:12px!important;
      margin-bottom:14px!important;
      clear:both!important;
    }
    .report-actions button,.card-actions button,.print-actions button,.admin-actions button,.archive-actions button,
    .report-card .actions button,.panel .actions button,.card .actions button{
      position:relative!important;
      z-index:21!important;
      pointer-events:auto!important;
    }
    @media(max-width:360px){
      .pc21-admin-grid,.pc24-summary-grid{grid-template-columns:1fr!important}
    }
  `;
  document.head.appendChild(st);
}

function pc21OpenAdmin(){
  if(typeof pc22EnsureAdminStyle === "function") pc22EnsureAdminStyle();
  pc24EnsureStyle();

  pc21AdminUnlocked = true;
  const s = pc24AdminStats();
  const bottom = typeof pc18BottomNav === "function" ? pc18BottomNav("admin") : "";

  app.innerHTML = `
    <main class="app">
      <section class="pc21-admin-page">
        <div class="pc21-admin-head">
          <button id="pc21AdminBack" type="button"><i class="fa-solid fa-arrow-right"></i></button>
          <div>
            <span>Protein & Carb Operations</span>
            <h1>الإدارة</h1>
            <small>${typeof todayDate === "function" ? todayDate() : ""}</small>
          </div>
          <button id="pc21AdminReport" type="button"><i class="fa-solid fa-file-pdf"></i></button>
        </div>

        <section class="pc21-admin-hero">
          <span>ملخص التشغيل</span>
          <h2>مركز المتابعة</h2>
          <p>الحالات المهمة والمهام الناقصة في مكان واحد.</p>
        </section>

        <section class="pc24-summary-grid">
          ${pc24SummaryCard("warehouse","طلبات جديدة",s.newWarehouse,"المستودع",s.newWarehouse ? "warn" : "")}
          ${pc24SummaryCard("pending","إنتاج معلق",s.pendingChefs,"الشيفات",s.pendingChefs ? "warn" : "")}
          ${pc24SummaryCard("waste","هدر اليوم",s.waste,"عملية",s.waste ? "danger" : "")}
          ${pc24SummaryCard("missing","مهام ناقصة",s.incomplete,"متابعة",s.incomplete ? "warn" : "")}
        </section>

        ${pc24ActivePanelHtml(s)}

        <section class="pc24-summary-grid">
          ${pc24SummaryCard("topItems","أكثر الأصناف إنتاجاً",s.topItems.length,"عرض القائمة","")}
        </section>

        ${pc51AdminGroupsHtml(s)}
      </section>
    </main>
    ${bottom}
  `;

  setTimeout(()=>{
    document.getElementById("pc21AdminBack")?.addEventListener("click", ()=>renderGateway());
    document.getElementById("pc21AdminReport")?.addEventListener("click", ()=>typeof pc22OpenReports === "function" ? pc22OpenReports() : pc21GoSection("reports"));
  }, 0);
}

function pc25EnsureInlineAdminMenuStyle(){
  if(document.getElementById("pc25InlineAdminMenuStyle")) return;

  const st = document.createElement("style");
  st.id = "pc25InlineAdminMenuStyle";
  st.textContent = `
    .admin-actions{
      position:relative!important;
      display:flex!important;
      align-items:center!important;
      justify-content:flex-end!important;
      gap:10px!important;
      margin-top:14px!important;
      margin-bottom:0!important;
      overflow:visible!important;
      clear:both!important;
      z-index:3!important;
    }

    .admin-menu-wrap{
      position:relative!important;
      display:grid!important;
      gap:10px!important;
      width:auto!important;
      max-width:min(280px,100%)!important;
      overflow:visible!important;
      z-index:4!important;
    }

    .admin-menu-btn{
      min-width:48px!important;
      width:48px!important;
      height:48px!important;
      border-radius:50%!important;
      padding:0!important;
      font-size:22px!important;
      line-height:1!important;
      justify-self:end!important;
      box-shadow:0 10px 22px rgba(18,51,37,.10)!important;
      position:relative!important;
      z-index:5!important;
    }

    .admin-inline-menu{
      display:none;
      position:relative!important;
      right:auto!important;
      left:auto!important;
      top:auto!important;
      bottom:auto!important;
      width:min(260px, calc(100vw - 60px))!important;
      background:rgba(255,255,255,.98)!important;
      border:1px solid rgba(18,51,37,.12)!important;
      box-shadow:0 14px 32px rgba(18,51,37,.14)!important;
      border-radius:20px!important;
      padding:10px!important;
      z-index:6!important;
      margin-top:0!important;
      justify-self:end!important;
      overflow:visible!important;
    }

    .admin-inline-menu.show{
      display:grid!important;
      gap:8px!important;
    }

    .admin-inline-menu .btn{
      width:100%!important;
      min-height:44px!important;
      font-size:14px!important;
      padding:10px 14px!important;
      text-align:center!important;
      border-radius:16px!important;
      position:relative!important;
      z-index:7!important;
      pointer-events:auto!important;
    }

    .report-card,
    .report-section,
    .admin-report-card,
    .pc18-dash-card,
    .pc20-report-card,
    .panel,
    .card,
    .pc19-order-card{
      overflow:visible!important;
      height:auto!important;
      max-height:none!important;
      position:relative!important;
    }

    .printed-chip{
      position:relative!important;
      z-index:5!important;
    }
  `;
  document.head.appendChild(st);
}

function closeAdminMenus(){
  document.querySelectorAll(".admin-menu,.admin-inline-menu").forEach(m=>m.classList.remove("show"));
}

function toggleAdminMenu(id){
  document.querySelectorAll(".admin-menu,.admin-inline-menu").forEach(m=>{
    if(m.id !== id) m.classList.remove("show");
  });
  const el = document.getElementById(id);
  if(el) el.classList.toggle("show");
}

function adminActionMenu(collectionName,id,printFn,printed=false,afterFn="renderAdmin"){
  pc25EnsureInlineAdminMenuStyle();
  const menuId = `inline_menu_${collectionName}_${id}`.replace(/[^a-zA-Z0-9_]/g,"_");

  return `
    <div class="admin-actions">
      ${printed ? `<span class="printed-chip">✓ مطبوع</span>` : ``}
      <div class="admin-menu-wrap" onclick="event.stopPropagation()">
        <button type="button" class="btn btn-light admin-menu-btn" onclick="toggleAdminMenu('${menuId}')">⋮</button>
        <div class="admin-inline-menu" id="${menuId}">
          <button type="button" class="btn btn-light" onclick="${printFn}">🖨 طباعة</button>
          <button type="button" class="btn btn-light danger-btn" onclick="deletePrintedItem('${collectionName}','${id}','${afterFn}')">🗑 حذف بعد الطباعة</button>
        </div>
      </div>
    </div>
  `;
}

function pc26SafeList(name){
  if(typeof pc21SafeList === "function") return pc21SafeList(name);
  try{
    if(name === "productionLogs" && Array.isArray(productionLogs)) return productionLogs;
    if(name === "wasteLogs" && Array.isArray(wasteLogs)) return wasteLogs;
    if(name === "warehouseOrders" && Array.isArray(warehouseOrders)) return warehouseOrders;
    if(name === "internalIssues" && Array.isArray(internalIssues)) return internalIssues;
    if(name === "cleaningLogs" && Array.isArray(cleaningLogs)) return cleaningLogs;
    if(name === "operationLogs" && Array.isArray(operationLogs)) return operationLogs;
    if(name === "chefs" && Array.isArray(chefs)) return chefs;
  }catch(e){}
  return [];
}

function pc26DateKey(obj){
  if(typeof pc24DateKey === "function") return pc24DateKey(obj);
  if(typeof pc21DateKey === "function") return pc21DateKey(obj);
  if(typeof pc17DateKey === "function") return pc17DateKey(obj);
  try{
    const ms = typeof getTimeValue === "function" ? getTimeValue(obj) : (obj.createdAtMs || obj.issuedAtMs || obj.timeMs || 0);
    if(ms){
      const d = new Date(ms);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    }
  }catch(e){}
  return "";
}

function pc26TodayKey(){
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function pc26Today(list){
  const key = pc26TodayKey();
  return (list || []).filter(x => pc26DateKey(x) === key);
}

function pc26Text(v){
  return escapeHtml(v ?? "");
}

function pc26Qty(items){
  let n = 0;
  (items || []).forEach(i => n += Number(i.qty || 0));
  return n;
}

function pc26IssuedQty(items){
  let n = 0;
  (items || []).forEach(i => n += Number(i.issuedQty ?? i.qty ?? 0));
  return n;
}

function pc26ReportStats(){
  const warehouse = pc26Today(pc26SafeList("warehouseOrders"));
  const internal = pc26Today(pc26SafeList("internalIssues"));
  const production = pc26Today(pc26SafeList("productionLogs"));
  const waste = pc26Today(pc26SafeList("wasteLogs"));
  const cleaning = pc26Today(pc26SafeList("cleaningLogs"));
  const operations = pc26Today(pc26SafeList("operationLogs"));

  let productionQty = 0;
  production.forEach(log => productionQty += pc26Qty(log.items || []));

  return {
    warehouseCount: warehouse.length,
    internalCount: internal.length,
    productionCount: production.length,
    productionQty,
    wasteCount: waste.length,
    cleaningCount: cleaning.length,
    operationsCount: operations.length
  };
}

function pc26SummaryCards(stats){
  return `
    <section class="pdf-summary">
      <div><span>طلبات المستودع</span><b>${stats.warehouseCount}</b></div>
      <div><span>الصرف الداخلي</span><b>${stats.internalCount}</b></div>
      <div><span>إنتاج اليوم</span><b>${stats.productionQty}</b></div>
      <div><span>الهدر</span><b>${stats.wasteCount}</b></div>
      <div><span>النظافة</span><b>${stats.cleaningCount}</b></div>
      <div><span>التشغيل</span><b>${stats.operationsCount}</b></div>
    </section>
  `;
}

function pc26ItemsTable(items, withUnit=true){
  const list = items || [];
  if(!list.length) return `<div class="pdf-empty">لا توجد أصناف</div>`;
  const hasIssued = list.some(i => i.issuedQty !== undefined && i.issuedQty !== null);
  return `
    <table class="pdf-table">
      <thead>
        <tr>
          <th>#</th>
          <th>الصنف</th>
          ${hasIssued ? `<th>المطلوب</th><th>المصروف</th>` : `<th>الكمية</th>`}
          ${withUnit ? `<th>الوحدة</th>` : ``}
        </tr>
      </thead>
      <tbody>
        ${list.map((item,i)=>`
          <tr>
            <td>${i+1}</td>
            <td>${pc26Text(item.name || item.productName || item.nameAr || "")}</td>
            ${
              hasIssued
              ? `<td>${pc26Text(item.qty || "")}</td><td>${pc26Text(item.issuedQty ?? item.qty ?? "")}</td>`
              : `<td>${pc26Text(item.qty || "")}</td>`
            }
            ${withUnit ? `<td>${pc26Text(item.unit || "")}</td>` : ``}
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

function pc26Section(title, icon, html){
  return `
    <section class="pdf-section">
      <div class="pdf-section-head">
        <span>${icon}</span>
        <h3>${pc26Text(title)}</h3>
      </div>
      ${html}
    </section>
  `;
}

function pc26WarehouseReport(source=pc26Today(pc26SafeList("warehouseOrders"))){
  if(!source.length) return `<div class="pdf-empty">لا توجد طلبات مستودع اليوم</div>`;
  return sortNewest(source).map(order=>`
    <div class="pdf-card">
      <div class="pdf-card-title">
        <b>طلب #${pc26Text(order.orderId || order.id || "")}</b>
        <span>${pc26Text(order.status || order.issueStatus || "جديد")}</span>
      </div>
      <div class="pdf-meta-grid">
        <div><span>القسم</span><b>${pc26Text(order.section || "")}</b></div>
        <div><span>الشيف</span><b>${pc26Text(order.chefName || "")}</b></div>
        <div><span>الوقت</span><b>${pc26Text(order.createdAtText || order.issuedAtText || "")}</b></div>
        <div><span>الإجمالي</span><b>${pc26IssuedQty(order.items || [])}</b></div>
      </div>
      ${pc26ItemsTable(order.items, true)}
      ${order.note ? `<div class="pdf-note"><b>ملاحظة:</b> ${pc26Text(order.note)}</div>` : ""}
    </div>
  `).join("");
}

function pc26InternalReport(source=pc26Today(pc26SafeList("internalIssues"))){
  if(!source.length) return `<div class="pdf-empty">لا يوجد صرف داخلي اليوم</div>`;
  return sortNewest(source).map(log=>`
    <div class="pdf-card">
      <div class="pdf-card-title">
        <b>${pc26Text(log.destination || "صرف داخلي")}</b>
        <span>${pc26Text(log.createdAtText || "")}</span>
      </div>
      <div class="pdf-meta-grid">
        <div><span>الموظف</span><b>${pc26Text(log.staff || "")}</b></div>
        <div><span>الجهة</span><b>${pc26Text(log.destination || "")}</b></div>
        <div><span>الأصناف</span><b>${(log.items || []).length}</b></div>
        <div><span>الإجمالي</span><b>${pc26Qty(log.items || [])}</b></div>
      </div>
      ${pc26ItemsTable(log.items, true)}
      ${log.note ? `<div class="pdf-note"><b>ملاحظة:</b> ${pc26Text(log.note)}</div>` : ""}
    </div>
  `).join("");
}

function pc26ProductionReport(source=pc26Today(pc26SafeList("productionLogs"))){
  if(!source.length) return `<div class="pdf-empty">لا يوجد إنتاج اليوم</div>`;
  return sortNewest(source).map(log=>`
    <div class="pdf-card">
      <div class="pdf-card-title">
        <b>${pc26Text(log.section || "إنتاج")}</b>
        <span>${pc26Text(log.createdAtText || "")}</span>
      </div>
      <div class="pdf-meta-grid">
        <div><span>الشيف</span><b>${pc26Text(log.chefName || "")}</b></div>
        <div><span>القسم</span><b>${pc26Text(log.section || "")}</b></div>
        <div><span>الأصناف</span><b>${(log.items || []).length}</b></div>
        <div><span>الإجمالي</span><b>${pc26Qty(log.items || [])}</b></div>
      </div>
      ${log.noProduction ? `<div class="pdf-empty">لا يوجد إنتاج لهذا اليوم</div>` : pc26ItemsTable(log.items, false)}
      ${log.note ? `<div class="pdf-note"><b>ملاحظة:</b> ${pc26Text(log.note)}</div>` : ""}
    </div>
  `).join("");
}

function pc26WasteReport(source=pc26Today(pc26SafeList("wasteLogs"))){
  if(!source.length) return `<div class="pdf-empty">لا يوجد هدر اليوم</div>`;
  return `
    <table class="pdf-table">
      <thead>
        <tr><th>#</th><th>القسم</th><th>الشيف</th><th>الصنف</th><th>الكمية</th><th>السبب</th><th>الوقت</th></tr>
      </thead>
      <tbody>
        ${sortNewest(source).map((log,i)=>`
          <tr>
            <td>${i+1}</td>
            <td>${pc26Text(log.section || "")}</td>
            <td>${pc26Text(log.chefName || "")}</td>
            <td>${pc26Text(log.productName || log.name || "")}</td>
            <td>${pc26Text(log.qty || "")}</td>
            <td>${pc26Text(log.reason || "")}</td>
            <td>${pc26Text(log.createdAtText || "")}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

function pc26CleaningReport(source=pc26Today(pc26SafeList("cleaningLogs"))){
  if(!source.length) return `<div class="pdf-empty">لا توجد تقارير نظافة اليوم</div>`;
  return sortNewest(source).map(log=>`
    <div class="pdf-card">
      <div class="pdf-card-title">
        <b>${pc26Text((typeof pc24ShiftName === "function" ? pc24ShiftName(log.shift) : log.shift) || "النظافة")}</b>
        <span>${pc26Text(log.createdAtText || "")}</span>
      </div>
      <div class="pdf-meta-grid">
        <div><span>المسؤول</span><b>${pc26Text(log.workerName || log.responsible || "")}</b></div>
        <div><span>المكتمل</span><b>${(log.entries || []).filter(e=>e.done).length}</b></div>
        <div><span>الإجمالي</span><b>${(log.entries || []).length}</b></div>
        <div><span>الحالة</span><b>${(log.entries || []).every(e=>e.done) ? "مكتمل" : "ناقص"}</b></div>
      </div>
      <table class="pdf-table">
        <thead><tr><th>#</th><th>المهمة</th><th>الحالة</th></tr></thead>
        <tbody>
          ${(log.entries || []).map((e,i)=>`
            <tr>
              <td>${i+1}</td>
              <td>${pc26Text(e.nameAr || e.name || "")}</td>
              <td>${e.done ? "تم" : "ناقص"}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
      ${log.note ? `<div class="pdf-note"><b>ملاحظة:</b> ${pc26Text(log.note)}</div>` : ""}
    </div>
  `).join("");
}

function pc26OperationsReport(source=pc26Today(pc26SafeList("operationLogs"))){
  if(!source.length) return `<div class="pdf-empty">لا توجد تقارير تشغيل اليوم</div>`;
  return `
    <table class="pdf-table">
      <thead>
        <tr><th>#</th><th>الفترة</th><th>المهمة</th><th>المسؤول</th><th>الحالة</th><th>الوقت</th><th>ملاحظة</th></tr>
      </thead>
      <tbody>
        ${sortNewest(source).map((log,i)=>`
          <tr>
            <td>${i+1}</td>
            <td>${pc26Text(log.period || "")}</td>
            <td>${pc26Text(log.taskName || "")}</td>
            <td>${pc26Text(log.operatorName || "")}</td>
            <td>${log.done !== false ? "تم" : "ناقص"}</td>
            <td>${pc26Text(log.createdAtText || log.completedAtText || "")}</td>
            <td>${pc26Text(log.note || "")}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

function pc26FullBody(){
  const stats = pc26ReportStats();
  return `
    ${pc26SummaryCards(stats)}
    ${pc26Section("المستودع", "📦", pc26WarehouseReport())}
    ${pc26Section("الصرف الداخلي", "🔁", pc26InternalReport())}
    ${pc26Section("الإنتاج", "📈", pc26ProductionReport())}
    ${pc26Section("الهدر والتالف", "⚠️", pc26WasteReport())}
    ${pc26Section("النظافة", "🧹", pc26CleaningReport())}
    ${pc26Section("التشغيل", "🏭", pc26OperationsReport())}
  `;
}

function pc26PrintCss(){
  return `
    <style>
      @page{size:A4;margin:12mm}
      *{box-sizing:border-box}
      body{
        font-family:Arial,Tahoma,sans-serif;
        direction:rtl;
        background:#f7f8ef;
        color:#263322;
        padding:0;
        margin:0;
        -webkit-print-color-adjust:exact;
        print-color-adjust:exact;
      }
      .pdf-wrap{
        width:100%;
        padding:0;
      }
      .pdf-cover{
        background:linear-gradient(135deg,#2f5f1f,#113820);
        color:white;
        border-radius:22px;
        padding:22px;
        margin-bottom:14px;
        position:relative;
        overflow:hidden;
      }
      .pdf-cover:before{
        content:"";
        position:absolute;
        width:180px;
        height:180px;
        border-radius:50%;
        background:rgba(244,197,66,.16);
        top:-90px;
        left:-60px;
      }
      .pdf-cover h1{
        margin:0;
        color:white;
        font-size:28px;
        font-weight:900;
      }
      .pdf-cover h2{
        margin:6px 0 0;
        color:#f4c542;
        font-size:18px;
      }
      .pdf-cover .meta{
        display:flex;
        gap:8px;
        flex-wrap:wrap;
        margin-top:14px;
      }
      .pdf-cover .meta span{
        background:rgba(255,255,255,.12);
        border:1px solid rgba(255,255,255,.18);
        padding:7px 12px;
        border-radius:999px;
        font-weight:700;
        color:white;
      }
      .pdf-summary{
        display:grid;
        grid-template-columns:repeat(3,1fr);
        gap:8px;
        margin-bottom:14px;
      }
      .pdf-summary div{
        background:white;
        border:1px solid #e5eadb;
        border-radius:16px;
        padding:12px;
        box-shadow:0 5px 14px rgba(18,51,37,.06);
      }
      .pdf-summary span{
        display:block;
        color:#7b8674;
        font-weight:700;
        font-size:11px;
      }
      .pdf-summary b{
        display:block;
        color:#2f5f1f;
        font-size:22px;
        margin-top:4px;
      }
      .pdf-section{
        background:white;
        border:1px solid #e5eadb;
        border-radius:18px;
        padding:14px;
        margin:12px 0;
        page-break-inside:avoid;
      }
      .pdf-section-head{
        display:flex;
        align-items:center;
        gap:8px;
        border-bottom:2px solid #eef3e8;
        padding-bottom:9px;
        margin-bottom:10px;
      }
      .pdf-section-head span{
        width:34px;
        height:34px;
        border-radius:12px;
        background:#eff9f0;
        display:flex;
        align-items:center;
        justify-content:center;
      }
      .pdf-section-head h3{
        margin:0;
        color:#2f5f1f;
        font-size:18px;
      }
      .pdf-card{
        border:1px solid #e5eadb;
        border-radius:14px;
        padding:12px;
        margin:10px 0;
        page-break-inside:avoid;
      }
      .pdf-card-title{
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:8px;
        margin-bottom:10px;
      }
      .pdf-card-title b{
        color:#2f5f1f;
        font-size:16px;
      }
      .pdf-card-title span{
        background:#eff9f0;
        color:#2f5f1f;
        padding:5px 10px;
        border-radius:999px;
        font-size:11px;
        font-weight:700;
      }
      .pdf-meta-grid{
        display:grid;
        grid-template-columns:repeat(4,1fr);
        gap:8px;
        margin-bottom:10px;
      }
      .pdf-meta-grid div{
        background:#f7f8ef;
        border-radius:12px;
        padding:8px;
      }
      .pdf-meta-grid span{
        display:block;
        color:#7b8674;
        font-size:10px;
        font-weight:700;
      }
      .pdf-meta-grid b{
        display:block;
        color:#263322;
        font-size:12px;
        margin-top:3px;
      }
      .pdf-table{
        width:100%;
        border-collapse:collapse;
        margin-top:8px;
        font-size:11px;
      }
      .pdf-table th{
        background:#2f5f1f;
        color:white;
        border:1px solid #2f5f1f;
        padding:7px;
        text-align:center;
      }
      .pdf-table td{
        border:1px solid #dfe7d7;
        padding:7px;
        text-align:center;
      }
      .pdf-table tbody tr:nth-child(even) td{
        background:#fafbf5;
      }
      .pdf-note{
        background:#fff6d6;
        color:#5f4800;
        border-radius:12px;
        padding:9px;
        margin-top:8px;
        font-size:11px;
      }
      .pdf-empty{
        background:#f7f8ef;
        border:1px dashed #dfe7d7;
        border-radius:14px;
        padding:14px;
        text-align:center;
        color:#7b8674;
        font-weight:700;
      }
      @media print{
        .pdf-section{break-inside:avoid}
        .pdf-card{break-inside:avoid}
      }
    </style>
  `;
}

function openPrintReport(title, bodyHtml){
  const html = `
    <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>${pc26Text(title)}</title>
        ${pc26PrintCss()}
      </head>
      <body>
        <main class="pdf-wrap">
          <section class="pdf-cover">
            <h1>Protein & Carb Operations</h1>
            <h2>${pc26Text(title)}</h2>
            <div class="meta">
              <span>${pc26Text(typeof todayDate === "function" ? todayDate() : "")}</span>
              <span>${pc26Text(typeof nowText === "function" ? nowText() : "")}</span>
              <span>تقرير إداري</span>
            </div>
          </section>
          ${bodyHtml}
        </main>
        <script>
          setTimeout(()=>window.print(), 350);
        <\/script>
      </body>
    </html>
  `;

  const win = window.open("", "_blank");
  if(!win){
    if(typeof showToast === "function") showToast("المتصفح منع فتح نافذة الطباعة");
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

function renderAdminPDF(){
  pageLayout("التقارير PDF", `
    <section class="pc26-pdf-page">
      <div class="pc26-pdf-hero">
        <span>PDF Premium</span>
        <h2>تقارير الإدارة</h2>
        <p>اختر التقرير واحفظه PDF من نافذة الطباعة.</p>
      </div>

      <section class="pc26-pdf-grid">
        <button type="button" onclick="printFullDailyReport()">
          <i class="fa-solid fa-file-lines"></i>
          <b>التقرير اليومي الشامل</b>
          <span>كل الأقسام</span>
        </button>
        <button type="button" onclick="printWarehouseReport()">
          <i class="fa-solid fa-boxes-stacked"></i>
          <b>تقرير المستودع</b>
          <span>طلبات + صرف داخلي</span>
        </button>
        <button type="button" onclick="printAllProduction()">
          <i class="fa-solid fa-chart-line"></i>
          <b>تقرير الإنتاج</b>
          <span>إنتاج الشيفات</span>
        </button>
        <button type="button" onclick="printAllWaste()">
          <i class="fa-solid fa-triangle-exclamation"></i>
          <b>تقرير الهدر</b>
          <span>الهدر والتالف</span>
        </button>
        <button type="button" onclick="printAllCleaning()">
          <i class="fa-solid fa-broom"></i>
          <b>تقرير النظافة</b>
          <span>مهام النظافة</span>
        </button>
        <button type="button" onclick="printAllOperations()">
          <i class="fa-solid fa-industry"></i>
          <b>تقرير التشغيل</b>
          <span>مهام التشغيل</span>
        </button>
      </section>
    </section>
    ${typeof pc18BottomNav === "function" ? pc18BottomNav("admin") : ""}
  `,"renderAdmin()");
}

function printFullDailyReport(){
  openPrintReport("التقرير اليومي الشامل", pc26FullBody());
}

function printWarehouseReport(){
  openPrintReport("تقرير المستودع", `
    ${pc26SummaryCards(pc26ReportStats())}
    ${pc26Section("طلبات المستودع", "📦", pc26WarehouseReport())}
    ${pc26Section("الصرف الداخلي", "🔁", pc26InternalReport())}
  `);
}

function printAllProduction(){
  openPrintReport("تقرير الإنتاج", pc26Section("الإنتاج", "📈", pc26ProductionReport()));
}

function printAllWaste(){
  openPrintReport("تقرير الهدر والتالف", pc26Section("الهدر والتالف", "⚠️", pc26WasteReport()));
}

function printAllCleaning(){
  openPrintReport("تقرير النظافة", pc26Section("النظافة", "🧹", pc26CleaningReport()));
}

function printAllOperations(){
  openPrintReport("تقرير التشغيل", pc26Section("التشغيل", "🏭", pc26OperationsReport()));
}

function printReport(type){
  if(type === "production") return printAllProduction();
  if(type === "waste") return printAllWaste();
  if(type === "operations") return printAllOperations();
  if(type === "cleaning") return printAllCleaning();
  if(type === "internal") return printWarehouseReport();
  return printFullDailyReport();
}

function printWarehouseOrder(id){
  const order = pc26SafeList("warehouseOrders").find(o=>o.id === id);
  if(!order) return;
  if(typeof markPrinted === "function") markPrinted("warehouse_orders", id);
  openPrintReport("طلب مستودع", pc26Section("طلب مستودع", "📦", pc26WarehouseReport([order])));
}

function printInternalIssue(id){
  const log = pc26SafeList("internalIssues").find(i=>i.id === id);
  if(!log) return;
  if(typeof markPrinted === "function") markPrinted("internal_issues", id);
  openPrintReport("صرف داخلي", pc26Section("صرف داخلي", "🔁", pc26InternalReport([log])));
}

let pc27CleaningShift = "morning";
let pc27CleaningDraft = {};
let pc27OperationsPeriod = "opening";
let pc27OperationsDraft = {};

function pc27List(name){
  try{
    if(typeof pc26SafeList === "function") return pc26SafeList(name);
    if(typeof pc24SafeList === "function") return pc24SafeList(name);
    if(typeof pc21SafeList === "function") return pc21SafeList(name);
  }catch(e){}
  try{
    if(name === "cleaningTasks" && Array.isArray(cleaningTasks)) return cleaningTasks;
    if(name === "cleaningLogs" && Array.isArray(cleaningLogs)) return cleaningLogs;
    if(name === "operationTasks" && Array.isArray(operationTasks)) return operationTasks;
    if(name === "operationLogs" && Array.isArray(operationLogs)) return operationLogs;
    if(name === "productionLogs" && Array.isArray(productionLogs)) return productionLogs;
    if(name === "warehouseOrders" && Array.isArray(warehouseOrders)) return warehouseOrders;
    if(name === "wasteLogs" && Array.isArray(wasteLogs)) return wasteLogs;
    if(name === "internalIssues" && Array.isArray(internalIssues)) return internalIssues;
  }catch(e){}
  return [];
}

function pc27DateKey(obj){
  try{
    if(typeof pc26DateKey === "function") return pc26DateKey(obj);
    if(typeof pc24DateKey === "function") return pc24DateKey(obj);
    if(typeof pc21DateKey === "function") return pc21DateKey(obj);
  }catch(e){}
  try{
    const ms = typeof getTimeValue === "function" ? getTimeValue(obj) : (obj.createdAtMs || obj.timeMs || obj.issuedAtMs || 0);
    if(ms){
      const d = new Date(ms);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    }
  }catch(e){}
  return "";
}

function pc27TodayKey(){
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function pc27Today(list){
  const k = pc27TodayKey();
  return (list || []).filter(x => pc27DateKey(x) === k);
}

function pc27Setting(key, fallback){
  try{
    if(typeof systemSettings !== "undefined" && systemSettings && systemSettings[key]) return systemSettings[key];
  }catch(e){}
  return fallback;
}

function pc27Bottom(active){
  return typeof pc18BottomNav === "function" ? pc18BottomNav(active || "home") : "";
}

function pc27PeriodLabel(period){
  const map = {
    opening: pc27Setting("openingTimeLabel","قبل الافتتاح"),
    noon: pc27Setting("noonTimeLabel","منتصف اليوم"),
    closing: pc27Setting("closingTimeLabel","الإغلاق"),
    morning: pc27Setting("cleaningMorningLabel","قبل الافتتاح"),
    afternoon: pc27Setting("cleaningAfternoonLabel","منتصف اليوم"),
    night: pc27Setting("cleaningNightLabel","الإغلاق")
  };
  try{
    if(typeof shiftLabels !== "undefined" && shiftLabels[period]?.ar) return shiftLabels[period].ar;
  }catch(e){}
  return map[period] || period || "اليوم";
}

function pc27TimeValue(x){
  try{
    if(typeof getTimeValue === "function") return getTimeValue(x);
  }catch(e){}
  return x.createdAtMs || x.timeMs || 0;
}

function pc27LatestCleaningLog(shift){
  const logs = pc27Today(pc27List("cleaningLogs")).filter(l=>l.shift === shift).sort((a,b)=>pc27TimeValue(b)-pc27TimeValue(a));
  return logs[0] || null;
}

function pc27OperationDoneMap(){
  const map = {};
  pc27Today(pc27List("operationLogs")).forEach(l=>{
    if(l.taskId) map[String(l.taskId)] = l;
    if(l.taskName) map[String(l.taskName)] = l;
  });
  return map;
}

function pc27TaskName(t){
  return t.nameAr || t.name || t.title || "مهمة";
}

function pc27TaskMeta(t){
  return [t.nameBn, t.note, t.description].filter(Boolean).join(" • ");
}

function pc27CleaningStats(){
  const shifts = ["morning","afternoon","night"];
  let total = 0, done = 0;
  shifts.forEach(shift=>{
    const tasks = pc27CleaningTasks(shift);
    const latest = pc27LatestCleaningLog(shift);
    total += tasks.length;
    if(latest && latest.entries){
      done += latest.entries.filter(e=>e.done).length;
    }
  });
  return {total, done, missing:Math.max(0,total-done), reports:pc27Today(pc27List("cleaningLogs")).length};
}

function pc27OperationStats(){
  const doneMap = pc27OperationDoneMap();
  const tasks = pc27List("operationTasks");
  const done = tasks.filter(t=>doneMap[String(t.id)] || doneMap[String(pc27TaskName(t))]).length;
  return {total:tasks.length, done, missing:Math.max(0,tasks.length-done), reports:pc27Today(pc27List("operationLogs")).length};
}

function pc27PremiumHead(title, subtitle, backFn){
  return `
    <div class="pc27-head">
      <button type="button" onclick="${backFn || "renderHome()"}"><i class="fa-solid fa-arrow-right"></i></button>
      <div>
        <span>Protein & Carb Operations</span>
        <h1>${escapeHtml(title)}</h1>
        <small>${escapeHtml(subtitle || (typeof todayDate === "function" ? todayDate() : ""))}</small>
      </div>
      <button type="button" onclick="renderAdminGate()"><i class="fa-solid fa-gauge-high"></i></button>
    </div>
  `;
}

function pc27DrawCleaningTasksCore(){
  const box = document.getElementById("pc27CleaningTasksBox");
  if(!box) return;
  const tasks = pc27CleaningTasks(pc27CleaningShift);
  const latest = pc27LatestCleaningLog(pc27CleaningShift);
  const latestMap = {};
  if(latest && latest.entries){
    latest.entries.forEach(e=>latestMap[String(e.taskId || e.nameAr || e.name || "")] = !!e.done);
  }

  if(!tasks.length){
    box.innerHTML = `<div class="pc27-empty">لا توجد مهام نظافة مضافة لهذه الفترة</div>`;
    return;
  }

  box.innerHTML = tasks.map(t=>{
    const key = String(t.id || pc27TaskName(t));
    const checked = pc27CleaningDraft[key] !== undefined ? pc27CleaningDraft[key] : !!latestMap[key];
    return `
      <button type="button" class="pc27-task-row ${checked ? "done" : ""}" onclick="pc27CleaningDraft['${key.replace(/'/g,"\\'")}']=!${checked};pc27DrawCleaningTasks()">
        <i class="fa-solid ${checked ? "fa-circle-check" : "fa-circle"}"></i>
        <div>
          <b>${escapeHtml(pc27TaskName(t))}</b>
          ${pc27TaskMeta(t) ? `<small>${escapeHtml(pc27TaskMeta(t))}</small>` : `<small>${escapeHtml(pc27PeriodLabel(pc27CleaningShift))}</small>`}
        </div>
      </button>
    `;
  }).join("");
}

async function pc27SubmitCleaningCore(){
  const tasks = pc27CleaningTasks(pc27CleaningShift);
  if(!tasks.length){
    showToast("لا توجد مهام للحفظ","error");
    return;
  }
  const responsible = document.getElementById("pc27CleaningResponsible")?.value?.trim() || "";
  const note = document.getElementById("pc27CleaningNote")?.value?.trim() || "";
  const entries = tasks.map(t=>{
    const key = String(t.id || pc27TaskName(t));
    return {
      taskId:t.id || "",
      nameAr:pc27TaskName(t),
      nameBn:t.nameBn || "",
      done:!!pc27CleaningDraft[key]
    };
  });

  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;
  await addDoc(collection(db,"cleaning_logs"),{
    branchId:currentBranch,
    shift:pc27CleaningShift,
    workerName:responsible,
    responsible,
    entries,
    note,
    createdAt:serverTimestamp(),
    createdAtMs:Date.now(),
    createdAtText:nowText()
  });

  pc27CleaningDraft = {};
  showToast("تم حفظ تقرير النظافة");
  renderCleaning();
}

function renderCleaning(){
  const st = pc27CleaningStats();
  pageLayout("النظافة", `
    <section class="pc27-page">
      ${pc27PremiumHead("النظافة","مهام الفترات اليومية","renderHome()")}

      <section class="pc27-hero">
        <span>Cleaning Control</span>
        <h2>متابعة النظافة</h2>
        <p>اختر الفترة، علّم المهام، ثم احفظ التقرير.</p>
      </section>

      <section class="pc27-kpis">
        <div><span>المهام</span><b>${st.total}</b><small>إجمالي</small></div>
        <div class="${st.missing ? "warn" : "ok"}"><span>المكتمل</span><b>${st.done}</b><small>${st.missing ? `${st.missing} ناقص` : "مكتمل"}</small></div>
      </section>

      ${pc27ShiftTabs(pc27CleaningShift,"cleaning")}

      <section class="pc27-panel">
        <div class="pc27-panel-head">
          <h3>${escapeHtml(pc27PeriodLabel(pc27CleaningShift))}</h3>
          <span>${pc27CleaningTasks(pc27CleaningShift).length} مهام</span>
        </div>
        <input id="pc27CleaningResponsible" placeholder="اسم المسؤول">
        <div id="pc27CleaningTasksBox"></div>
        <textarea id="pc27CleaningNote" placeholder="ملاحظة"></textarea>
        <button class="btn btn-main pc27-wide" type="button" onclick="pc27SubmitCleaning()">حفظ تقرير النظافة</button>
      </section>
    </section>
    ${pc27Bottom("home")}
  `,"renderHome()");
  pc27DrawCleaningTasks();
}

function pc27DrawOperationTasksCore(){
  const box = document.getElementById("pc27OperationTasksBox");
  if(!box) return;
  const tasks = pc27OperationTasks(pc27OperationsPeriod);
  const doneMap = pc27OperationDoneMap();

  if(!tasks.length){
    box.innerHTML = `<div class="pc27-empty">لا توجد مهام تشغيل مضافة لهذه الفترة</div>`;
    return;
  }

  box.innerHTML = tasks.map(t=>{
    const key = String(t.id || pc27TaskName(t));
    const already = !!(doneMap[String(t.id)] || doneMap[String(pc27TaskName(t))]);
    const checked = pc27OperationsDraft[key] !== undefined ? pc27OperationsDraft[key] : already;
    return `
      <button type="button" class="pc27-task-row ${checked ? "done" : ""}" onclick="pc27OperationsDraft['${key.replace(/'/g,"\\'")}']=!${checked};pc27DrawOperationTasks()">
        <i class="fa-solid ${checked ? "fa-circle-check" : "fa-circle"}"></i>
        <div>
          <b>${escapeHtml(pc27TaskName(t))}</b>
          ${pc27TaskMeta(t) ? `<small>${escapeHtml(pc27TaskMeta(t))}</small>` : `<small>${escapeHtml(pc27PeriodLabel(pc27OperationsPeriod))}</small>`}
        </div>
      </button>
    `;
  }).join("");
}

async function pc27SubmitOperationsCore(){
  const tasks = pc27OperationTasks(pc27OperationsPeriod);
  if(!tasks.length){
    showToast("لا توجد مهام للحفظ","error");
    return;
  }
  const operatorName = document.getElementById("pc27OperationResponsible")?.value?.trim() || "";
  const note = document.getElementById("pc27OperationNote")?.value?.trim() || "";
  const {db,addDoc,collection,serverTimestamp}=window.firebaseDB;

  for(const t of tasks){
    const key = String(t.id || pc27TaskName(t));
    await addDoc(collection(db,"operation_logs"),{
    branchId:currentBranch,
      period:pc27OperationsPeriod,
      taskId:t.id || "",
      taskName:pc27TaskName(t),
      operatorName,
      done:!!pc27OperationsDraft[key],
      note,
      createdAt:serverTimestamp(),
      createdAtMs:Date.now(),
      createdAtText:nowText()
    });
  }

  pc27OperationsDraft = {};
  showToast("تم حفظ تقرير التشغيل");
  renderOperations();
}

function renderOperations(){
  const st = pc27OperationStats();
  pageLayout("التشغيل", `
    <section class="pc27-page">
      ${pc27PremiumHead("التشغيل","مهام الفتح والإغلاق","renderHome()")}

      <section class="pc27-hero">
        <span>Operations Control</span>
        <h2>متابعة التشغيل</h2>
        <p>تابع فتح الفرع، منتصف اليوم، والإغلاق بشكل واضح.</p>
      </section>

      <section class="pc27-kpis">
        <div><span>المهام</span><b>${st.total}</b><small>إجمالي</small></div>
        <div class="${st.missing ? "warn" : "ok"}"><span>المكتمل</span><b>${st.done}</b><small>${st.missing ? `${st.missing} ناقص` : "مكتمل"}</small></div>
      </section>

      ${pc27ShiftTabs(pc27OperationsPeriod,"operations")}

      <section class="pc27-panel">
        <div class="pc27-panel-head">
          <h3>${escapeHtml(pc27PeriodLabel(pc27OperationsPeriod))}</h3>
          <span>${pc27OperationTasks(pc27OperationsPeriod).length} مهام</span>
        </div>
        <input id="pc27OperationResponsible" placeholder="اسم المسؤول">
        <div id="pc27OperationTasksBox"></div>
        <textarea id="pc27OperationNote" placeholder="ملاحظة"></textarea>
        <button class="btn btn-main pc27-wide" type="button" onclick="pc27SubmitOperations()">حفظ تقرير التشغيل</button>
      </section>
    </section>
    ${pc27Bottom("home")}
  `,"renderHome()");
  pc27DrawOperationTasks();
}

function pc27ArchiveMap(){
  const rows = [];
  [
    ["productionLogs","الإنتاج"],
    ["warehouseOrders","المستودع"],
    ["wasteLogs","الهدر"],
    ["cleaningLogs","النظافة"],
    ["operationLogs","التشغيل"],
    ["internalIssues","الصرف الداخلي"]
  ].forEach(([name,label])=>{
    pc27List(name).forEach(x=>{
      const d = pc27DateKey(x);
      if(d) rows.push({date:d,label,item:x});
    });
  });

  const map = {};
  rows.forEach(r=>{
    if(!map[r.date]) map[r.date] = {};
    if(!map[r.date][r.label]) map[r.date][r.label] = 0;
    map[r.date][r.label]++;
  });
  return map;
}

function pc27CleaningTasks(shift){
  const tasks = pc27List("cleaningTasks");
  if(!tasks.length) return [];

  const valTrue = v => v === true || v === "true" || v === 1 || v === "1" || v === "on";

  const filtered = tasks.filter(t=>{
    const s = String(t.shift || t.period || t.timeKey || "").trim();
    if(s && s === shift) return true;
    if(shift === "morning" && (valTrue(t.morning) || s.includes("افتتاح") || s.includes("صباح"))) return true;
    if(shift === "afternoon" && (valTrue(t.afternoon) || s.includes("ظهر") || s.includes("منتصف"))) return true;
    if(shift === "night" && (valTrue(t.night) || s.includes("إغلاق") || s.includes("اغلاق") || s.includes("ليل"))) return true;
    return false;
  });

  return filtered.length ? filtered : tasks;
}

function pc28OperationPeriods(){
  const tasks = pc27List("operationTasks");
  const periods = [];

  tasks.forEach(t=>{
    const p = String(t.period || t.timeKey || t.shift || "").trim();
    if(p && !periods.includes(p)) periods.push(p);
  });

  if(periods.length) return periods;
  return ["قبل الافتتاح","منتصف اليوم","الإغلاق"];
}

function pc27OperationTasks(period){
  const tasks = pc27List("operationTasks");
  if(!tasks.length) return [];

  const active = String(period || "").trim();

  const filtered = tasks.filter(t=>{
    const p = String(t.period || t.timeKey || t.shift || "").trim();
    if(!p && !active) return true;
    if(p === active) return true;
    if(active === "opening" && (p.includes("افتتاح") || p.includes("فتح"))) return true;
    if(active === "noon" && (p.includes("ظهر") || p.includes("منتصف") || p.includes("12"))) return true;
    if(active === "closing" && (p.includes("إغلاق") || p.includes("اغلاق") || p.includes("قفل"))) return true;
    return false;
  });

  return filtered.length ? filtered : tasks;
}

function pc27ShiftTabs(active, type){
  if(type === "operations"){
    const periods = pc28OperationPeriods();
    if(!periods.includes(pc27OperationsPeriod)){
      pc27OperationsPeriod = periods[0] || "قبل الافتتاح";
      active = pc27OperationsPeriod;
    }

    return `
      <section class="pc27-tabs">
        ${periods.map(period=>`
          <button type="button" class="${active===period?"active":""}" onclick="pc27OperationsPeriod='${escapeHtml(period)}';renderOperations()">
            ${escapeHtml(period)}
          </button>
        `).join("")}
      </section>
    `;
  }

  const tabs = [["morning","قبل الافتتاح"],["afternoon","منتصف اليوم"],["night","الإغلاق"]];
  return `
    <section class="pc27-tabs">
      ${tabs.map(t=>`
        <button type="button" class="${active===t[0]?"active":""}" onclick="pc27CleaningShift='${t[0]}';renderCleaning()">
          ${pc27PeriodLabel(t[0]) || t[1]}
        </button>
      `).join("")}
    </section>
  `;
}

function pc28ByDate(name,date){
  return pc27List(name).filter(x=>pc27DateKey(x)===date);
}

function pc28ReportStatsForDate(date){
  const warehouse = pc28ByDate("warehouseOrders",date);
  const internal = pc28ByDate("internalIssues",date);
  const production = pc28ByDate("productionLogs",date);
  const waste = pc28ByDate("wasteLogs",date);
  const cleaning = pc28ByDate("cleaningLogs",date);
  const operations = pc28ByDate("operationLogs",date);

  let productionQty = 0;
  production.forEach(log => productionQty += pc26Qty(log.items || []));

  return {
    warehouseCount: warehouse.length,
    internalCount: internal.length,
    productionCount: production.length,
    productionQty,
    wasteCount: waste.length,
    cleaningCount: cleaning.length,
    operationsCount: operations.length
  };
}

function pc28ReportBodyForDate(date){
  const stats = pc28ReportStatsForDate(date);
  return `
    ${pc26SummaryCards(stats)}
    ${pc26Section("المستودع", "📦", pc26WarehouseReport(pc28ByDate("warehouseOrders",date)))}
    ${pc26Section("الصرف الداخلي", "🔁", pc26InternalReport(pc28ByDate("internalIssues",date)))}
    ${pc26Section("الإنتاج", "📈", pc26ProductionReport(pc28ByDate("productionLogs",date)))}
    ${pc26Section("الهدر والتالف", "⚠️", pc26WasteReport(pc28ByDate("wasteLogs",date)))}
    ${pc26Section("النظافة", "🧹", pc26CleaningReport(pc28ByDate("cleaningLogs",date)))}
    ${pc26Section("التشغيل", "🏭", pc26OperationsReport(pc28ByDate("operationLogs",date)))}
  `;
}

function pc28PrintArchiveDay(date){
  if(typeof openPrintReport === "function"){
    return openPrintReport(`تقرير يوم ${date}`, pc28ReportBodyForDate(date));
  }
  window.print();
}

function renderAdminArchive(){
  const map = pc27ArchiveMap();
  const dates = Object.keys(map).sort().reverse();

  pageLayout("الأرشيف", `
    <section class="pc27-page">
      ${pc27PremiumHead("الأرشيف","تقارير الأيام","renderAdmin()")}

      <section class="pc27-hero">
        <span>Archive Reports</span>
        <h2>أرشيف التقارير</h2>
        <p>افتح أي يوم لعرض التقرير الكامل وطباعته.</p>
      </section>

      <section class="pc27-panel">
        ${dates.length ? dates.map(date=>`
          <div class="pc27-archive-card">
            <div>
              <b>${escapeHtml(date)}</b>
              <small>${Object.entries(map[date]).map(([k,v])=>`${k}: ${v}`).join(" • ")}</small>
            </div>
            <button type="button" onclick="pc27OpenArchiveDay('${date}')">عرض التقرير</button>
          </div>
        `).join("") : `<div class="pc27-empty">لا توجد بيانات أرشيف حتى الآن</div>`}
      </section>
    </section>
    ${pc27Bottom("admin")}
  `,"renderAdmin()");
}

function pc27OpenArchiveDay(date){
  const stats = pc28ReportStatsForDate(date);

  pageLayout("تقرير الأرشيف", `
    <section class="pc28-archive-report">
      ${pc27PremiumHead(`تقرير ${date}`,"تقرير كامل قابل للطباعة","renderAdminArchive()")}

      <section class="pc27-hero">
        <span>Daily Report</span>
        <h2>تقرير يوم ${escapeHtml(date)}</h2>
        <p>ملخص كامل للمستودع، الإنتاج، الهدر، النظافة والتشغيل.</p>
      </section>

      <section class="pc28-print-actions">
        <button type="button" class="btn btn-main" onclick="pc28PrintArchiveDay('${date}')">
          <i class="fa-solid fa-print"></i> طباعة التقرير
        </button>
      </section>

      <section class="pc28-report-preview">
        ${pc26SummaryCards(stats)}
        ${pc26Section("المستودع", "📦", pc26WarehouseReport(pc28ByDate("warehouseOrders",date)))}
        ${pc26Section("الصرف الداخلي", "🔁", pc26InternalReport(pc28ByDate("internalIssues",date)))}
        ${pc26Section("الإنتاج", "📈", pc26ProductionReport(pc28ByDate("productionLogs",date)))}
        ${pc26Section("الهدر والتالف", "⚠️", pc26WasteReport(pc28ByDate("wasteLogs",date)))}
        ${pc26Section("النظافة", "🧹", pc26CleaningReport(pc28ByDate("cleaningLogs",date)))}
        ${pc26Section("التشغيل", "🏭", pc26OperationsReport(pc28ByDate("operationLogs",date)))}
      </section>
    </section>
    ${pc27Bottom("admin")}
  `,"renderAdminArchive()");
}

function pc32TodayKey(){
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function pc32DateKey(x){
  try{
    if(typeof pc27DateKey === "function") return pc27DateKey(x);
    if(typeof pc24DateKey === "function") return pc24DateKey(x);
    if(typeof pc21DateKey === "function") return pc21DateKey(x);
  }catch(e){}
  return "";
}

function pc32Today(list){
  const key = pc32TodayKey();
  return (list || []).filter(x=>pc32DateKey(x)===key);
}

function pc32Counts(){
  let prodQty = 0;
  pc32Today(productionLogs || []).forEach(log=>(log.items||[]).forEach(i=>prodQty += Number(i.qty||0)));
  const newWh = (warehouseOrders||[]).filter(o=>o.status==="جديد" || !o.status).length;
  const pending = (chefs||[]).filter(c=>!pc32Today(productionLogs||[]).some(log=>pcMine(log,c))).length;
  return {prodQty,newWh,pending};
}

function renderSettingsOverview(){
  pcSetScope("all");
  settingsShell("overview","الإعدادات","");
}

function pc33NotificationRows(){
  const rows = [];
  if(!pcSynced()) return rows;
  const c = typeof pc32Counts === "function" ? pc32Counts() : {newWh:0,pending:0};
  const sup = pc91Requests();
  if(sup.length){
    rows.push({icon:"fa-triangle-exclamation", title:"صنف غير متوفر يرجى توفيره بسرعة", meta:sup.slice(0,4).join("، ")+(sup.length>4?` +${sup.length-4}`:""), fn:"renderWarehouseGate()"});
  }

  if(c.newWh){
    rows.push({
      icon:"fa-boxes-stacked",
      title:"طلبات مستودع جديدة",
      meta:`${c.newWh} طلب يحتاج متابعة`,
      fn:"renderWarehouseGate()"
    });
  }

  if(c.pending){
    rows.push({
      icon:"fa-user-clock",
      title:"إنتاج معلق",
      meta:`${c.pending} شيف لم يسجل الإنتاج`,
      fn:"renderAdminGate()"
    });
  }

  try{
    const cs = typeof pc27CleaningStats === "function" ? pc27CleaningStats() : {missing:0};
    if(cs.missing){
      rows.push({
        icon:"fa-broom",
        title:"مهام نظافة ناقصة",
        meta:`${cs.missing} مهمة تحتاج متابعة`,
        fn:"renderCleaning()"
      });
    }
  }catch(e){}

  try{
    const os = typeof pc27OperationStats === "function" ? pc27OperationStats() : {missing:0};
    if(os.missing){
      rows.push({
        icon:"fa-industry",
        title:"مهام تشغيل ناقصة",
        meta:`${os.missing} مهمة تحتاج متابعة`,
        fn:"renderOperations()"
      });
    }
  }catch(e){}

  return rows;
}

function renderNotifications(){
  const rows = pc33NotificationRows();

  app.innerHTML = `
    <main class="app pc33-notifications-page">
      <section class="pc32-settings-head">
        <button type="button" onclick="renderHome()"><i class="fa-solid fa-arrow-right"></i></button>
        <div>
          <span>الإشعارات</span>
          <h1>التنبيهات</h1>
          <small>الأشياء التي تحتاج متابعة</small>
        </div>
        <button type="button" onclick="renderHome()"><i class="fa-solid fa-house"></i></button>
      </section>

      <section class="pc33-notification-list">
        ${
          rows.length
          ? rows.map(r=>`
            <button type="button" class="pc33-notification-card" onclick="${r.fn}">
              <div class="pc32-section-icon"><i class="fa-solid ${r.icon}"></i></div>
              <div>
                <b>${escapeHtml(r.title)}</b>
                <span>${escapeHtml(r.meta)}</span>
              </div>
              <i class="fa-solid fa-chevron-left"></i>
            </button>
          `).join("")
          : `<div class="pc33-empty-notify">
              <i class="fa-solid fa-circle-check"></i>
              <b>لا توجد إشعارات</b>
              <span>كل شيء مستقر حالياً</span>
            </div>`
        }
      </section>
    </main>
    ${typeof pc18BottomNav === "function" ? pc18BottomNav("home") : ""}
  `;
}

function pcViewMode(key){
  try{ return localStorage.getItem("pcView_"+key) === "list" ? "list" : "grid"; }catch(e){ return "grid"; }
}

function pcSetViewMode(key,mode){
  try{ localStorage.setItem("pcView_"+key,mode); }catch(e){}
  document.querySelectorAll('[data-view-scope="'+key+'"]').forEach(el=>el.classList.toggle("is-list",mode==="list"));
  document.querySelectorAll('[data-view-toggle="'+key+'"] button').forEach(btn=>btn.classList.toggle("active",btn.dataset.mode===mode));
}

function pcViewToggle(key){
  const m = pcViewMode(key);
  return `<div class="pc50-seg" data-view-toggle="${key}" role="group" aria-label="طريقة العرض">
    <button type="button" data-mode="grid" class="${m==="grid"?"active":""}" onclick="pcSetViewMode('${key}','grid')" aria-label="شبكة"><i class="fa-solid fa-table-cells-large"></i></button>
    <button type="button" data-mode="list" class="${m==="list"?"active":""}" onclick="pcSetViewMode('${key}','list')" aria-label="قائمة"><i class="fa-solid fa-list"></i></button>
  </div>`;
}

function pc43Counts(){
  try{ return typeof pc32Counts === "function" ? pc32Counts() : {newWh:0,pending:0}; }
  catch(e){ return {newWh:0,pending:0}; }
}

function pc43NotificationsCount(){
  try{ return typeof pc33NotificationRows === "function" ? pc33NotificationRows().length : 0; }
  catch(e){ return 0; }
}

function pc50Logo(){
  return `<img class="pc50-logo-img" src="assets/logo.png" alt="Protein & Carb" onerror="this.onerror=null;this.src='logo.png';">`;
}

function renderSettingsGate(){
  currentBackFn = "renderGateway()";
  if(!isPhoneBack) history.pushState({page:"settings-gate"},"");
  app.innerHTML = `
    <main class="app">
      <section class="pc21-admin-gate">
        <div class="pc21-admin-gate-card">
          <div class="pc21-admin-gate-icon"><i class="fa-solid fa-gear"></i></div>
          <h2>الإعدادات</h2>
          <p>أدخل كلمة مرور الإدارة للمتابعة</p>
          <input id="settingsPasswordInput" type="password" placeholder="كلمة مرور الإدارة" autocomplete="current-password">
          <button id="pc50SettingsLogin" class="btn btn-main" type="button">دخول الإعدادات</button>
          <button class="btn btn-light pc50-gate-back" type="button" onclick="renderGateway()">رجوع</button>
        </div>
      </section>
    </main>
    ${typeof pc18BottomNav === "function" ? pc18BottomNav("settings") : ""}
  `;
  setTimeout(()=>{
    const input = document.getElementById("settingsPasswordInput");
    input?.focus();
    document.getElementById("pc50SettingsLogin")?.addEventListener("click", checkSettingsPassword);
    input?.addEventListener("keydown", e=>{ if(e.key === "Enter") checkSettingsPassword(); });
  }, 0);
}

function checkSettingsPassword(){
  const pass = (document.getElementById("settingsPasswordInput")?.value || "").trim();
  if(!pcEmpIsAdmin() && pass !== String(systemSettings.adminPassword)){
    showToast("كلمة المرور غير صحيحة","error");
    return;
  }
  try{
    renderSettingsOverview();
  }catch(err){
    console.error("Settings open error:", err);
    showToast("تعذر فتح الإعدادات","error");
  }
}

function refreshViews(){
  try{ pcMarkReady(); }catch(e){}
  try{ pcBaseRefreshViews(); }catch(e){ console.error("refreshViews:", e); }
  setTimeout(()=>{
    try{
      if(document.getElementById("pc27CleaningTasksBox")) pc27DrawCleaningTasks();
      if(document.getElementById("pc27OperationTasksBox")) pc27DrawOperationTasks();
      if(typeof pc60LiveRefresh === "function") pc60LiveRefresh();
    }catch(e){}
  },120);
}

function pc43CurrentSlotKey(){
  const d = new Date();
  const h = d.getHours();
  const slot = h < 11 ? "morning" : (h < 18 ? "afternoon" : "night");
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}-${slot}`;
}

function pc43ResetDraftsIfNeeded(){
  try{
    const key = pc43CurrentSlotKey();
    const old = localStorage.getItem("pc43_slot_key");
    if(old !== key){
      localStorage.setItem("pc43_slot_key", key);
      if(typeof pc27CleaningDraft !== "undefined") pc27CleaningDraft = {};
      if(typeof pc27OperationsDraft !== "undefined") pc27OperationsDraft = {};
    }
  }catch(e){}
}

function pc27DrawCleaningTasks(){
  pc43ResetDraftsIfNeeded();
  pc27DrawCleaningTasksCore();
}

function pc27DrawOperationTasks(){
  pc43ResetDraftsIfNeeded();
  pc27DrawOperationTasksCore();
}

async function pc27SubmitCleaning(){
  await pc27SubmitCleaningCore();
  try{
    pc27CleaningDraft = {};
    setTimeout(()=>{ if(document.getElementById("pc27CleaningTasksBox")) pc27DrawCleaningTasks(); },150);
  }catch(e){}
}

async function pc27SubmitOperations(){
  await pc27SubmitOperationsCore();
  try{
    pc27OperationsDraft = {};
    setTimeout(()=>{ if(document.getElementById("pc27OperationTasksBox")) pc27DrawOperationTasks(); },150);
  }catch(e){}
}

let pcSheetResolve = null;

function pcSheetClose(result){
  const host = document.getElementById("pcSheetHost");
  if(host){
    host.classList.remove("show");
    document.body.classList.remove("pc51-lock");
    setTimeout(()=>host.remove(), 220);
  }
  const r = pcSheetResolve; pcSheetResolve = null;
  if(r) r(result);
}

function pcSheet({title="", body="", actions=[], icon="", tone=""}){
  return new Promise(resolve=>{
    document.getElementById("pcSheetHost")?.remove();
    if(pcSheetResolve){ pcSheetResolve(null); }
    pcSheetResolve = resolve;
    const host = document.createElement("div");
    host.id = "pcSheetHost";
    host.className = "pc51-sheet-host";
    host.innerHTML = `
      <div class="pc51-sheet-backdrop" data-close="1"></div>
      <div class="pc51-sheet ${tone}" role="dialog" aria-modal="true">
        <div class="pc51-sheet-grip"></div>
        ${icon ? `<div class="pc51-sheet-icon"><i class="fa-solid ${icon}"></i></div>` : ""}
        ${title ? `<h3>${title}</h3>` : ""}
        <div class="pc51-sheet-body">${body}</div>
        <div class="pc51-sheet-actions">
          ${actions.map((a,i)=>`<button type="button" class="btn ${a.kind||"btn-light"}" data-act="${i}">${a.label}</button>`).join("")}
        </div>
      </div>`;
    document.body.appendChild(host);
    document.body.classList.add("pc51-lock");
    host.addEventListener("click", e=>{
      if(e.target.dataset.close){ pcSheetClose(null); return; }
      const b = e.target.closest("[data-act]");
      if(!b) return;
      const a = actions[Number(b.dataset.act)];
      if(typeof a.check === "function"){ const err = a.check(host); if(err){ showToast(err,"error"); return; } }   /* keep the sheet open on a validation error */
      pcSheetClose(typeof a.value === "function" ? a.value(host) : a.value);
    });
    requestAnimationFrame(()=>host.classList.add("show"));
  });
}

function pcConfirm(message, opt={}){
  return pcSheet({
    title: opt.title || (opt.danger ? "تأكيد الإجراء" : "تأكيد"),
    body: `<p style="white-space:pre-line">${escapeHtml(message)}</p>`,
    icon: opt.danger ? "fa-trash-can" : "fa-circle-question",
    tone: opt.danger ? "danger" : "",
    actions: [
      {label: opt.okText || (opt.danger ? "نعم، تابع" : "تأكيد"), kind: opt.danger ? "btn-danger" : "btn-main", value:true},
      {label: "إلغاء", kind:"btn-light", value:false}
    ]
  }).then(v=>v === true);
}

function pcAlert(message, type="error"){
  try{ showToast(String(message), type); }catch(e){}
}
window.alert = pcAlert;

document.addEventListener("keydown", e=>{ if(e.key === "Escape" && pcSheetResolve) pcSheetClose(null); });

function pc51AdminGroupsHtml(s){
  const mode = pcViewMode("admin");
  const cls = mode==="list" ? "is-list" : "";
  const group = (title, cards, withToggle)=>`
    <section class="pc21-admin-section-title">
      <h3>${title}</h3>
      ${withToggle ? pcViewToggle("admin") : ""}
    </section>
    <section class="pc21-admin-grid ${cls}" data-view-scope="admin">${cards}</section>`;
  return [
    group("المتابعة اليومية",
      pc21AdminSectionCard("production","fa-chart-line","الإنتاج",s)+
      pc21AdminSectionCard("waste","fa-triangle-exclamation","الهدر",s)+
      pc21AdminSectionCard("cleaning","fa-broom","النظافة",s)+
      pc21AdminSectionCard("operations","fa-industry","التشغيل",s), true),
    group("المستودع",
      pc21AdminSectionCard("warehouse","fa-boxes-stacked","المستودع",s)+
      pc21AdminSectionCard("archive","fa-box-archive","الأرشيف",s)),
    group("التقارير",
      pc21AdminSectionCard("reports","fa-file-pdf","التقارير",s))
  ].join("");
}

const PC_TBL_MODES = [
  ["cards","fa-table-cells-large","بطاقات"],
  ["compact","fa-bars","مدمج"],
  ["table","fa-table","جدول"]
];

function pcTblMode(){
  try{ const m = localStorage.getItem("pcView_tbl"); return PC_TBL_MODES.some(x=>x[0]===m) ? m : "cards"; }
  catch(e){ return "cards"; }
}

function pcSetTblMode(m){
  try{ localStorage.setItem("pcView_tbl", m); }catch(e){}
  document.querySelectorAll(".pc51-tablewrap").forEach(w=>{
    w.classList.remove("pc51-v-cards","pc51-v-compact","pc51-v-table");
    w.classList.add("pc51-v-"+m);
  });
  document.querySelectorAll(".pc51-tblseg button").forEach(b=>b.classList.toggle("active", b.dataset.mode===m));
}

function pcEnhanceTables(root){
  root.querySelectorAll("table.premium-table:not([data-pc])").forEach(t=>{
    t.setAttribute("data-pc","1");
    const labels = [...t.querySelectorAll("thead th")].map(th=>th.textContent.trim());
    t.querySelectorAll("tbody tr").forEach(tr=>{
      [...tr.children].forEach((td,i)=>{
        td.setAttribute("data-label", labels[i] || "");
        if(td.querySelector("button")) td.classList.add("pc51-actions");
        else if(i === (labels.length > 1 && /إجراء|حذف/.test(labels[labels.length-1]||"") ? 0 : 0)) td.classList.add("pc51-main");
      });
    });
    const m = pcTblMode();
    const wrap = document.createElement("div");
    wrap.className = "pc51-tablewrap pc51-v-"+m;
    const count = t.querySelectorAll("tbody tr").length;
    const bar = document.createElement("div");
    bar.className = "pc51-tblbar";
    bar.innerHTML = `<span class="pc51-count">${count} عنصر</span>
      <div class="pc50-seg pc51-tblseg">${PC_TBL_MODES.map(x=>`<button type="button" data-mode="${x[0]}" class="${x[0]===m?"active":""}" aria-label="${x[2]}" onclick="pcSetTblMode('${x[0]}')"><i class="fa-solid ${x[1]}"></i></button>`).join("")}</div>`;
    t.parentNode.insertBefore(wrap, t);
    wrap.appendChild(bar);
    const scroller = document.createElement("div");
    scroller.className = "pc51-scroll";
    scroller.appendChild(t);
    wrap.appendChild(scroller);
  });
}

const PC_REPORT_BOXES = ["productionAdminBox","wasteAdminBox","warehouseArchiveBox","internalIssueAdminBox","cleaningAdminBox","operationAdminBox"];
let pcFilterState = {};

function pcDayKeys(back){
  const out = [];
  for(let i=0;i<=back;i++){
    const d = new Date(); d.setDate(d.getDate()-i);
    out.push(d.toLocaleDateString("ar-SA"));
  }
  return out;
}

function pcApplyReportFilter(id){
  const box = document.getElementById(id);
  if(!box) return;
  const st = pcFilterState[id] || {q:"",chip:"all"};
  const q = st.q.trim().toLowerCase();
  const today = pcDayKeys(0), yest = pcDayKeys(1).slice(1), week = pcDayKeys(6);
  let shown = 0, total = 0;
  box.querySelectorAll(":scope > .panel:not(.pc51-filterbar)").forEach((card,idx)=>{
    if(card.querySelector(".pc51-filterbar")) return;
    if(idx === 0 && /طباعة التقرير|حذف جميع/.test(card.textContent) && card.querySelector("h3")?.textContent.includes("تقرير")) return;
    total++;
    const text = card.textContent;
    const lower = text.toLowerCase();
    let ok = !q || lower.includes(q);
    if(ok && st.chip === "today") ok = today.some(k=>text.includes(k));
    if(ok && st.chip === "yesterday") ok = yest.some(k=>text.includes(k));
    if(ok && st.chip === "week") ok = week.some(k=>text.includes(k));
    if(ok && st.chip === "unprinted") ok = !card.querySelector(".printed-chip");
    card.hidden = !ok;
    if(ok) shown++;
  });
  const cnt = box.querySelector(".pc51-filter-count");
  if(cnt) cnt.textContent = `${shown} من ${total}`;
}

function pcSetReportFilter(id, patch){
  pcFilterState[id] = Object.assign({q:"",chip:"all"}, pcFilterState[id]||{}, patch);
  const box = document.getElementById(id);
  if(box){
    box.querySelectorAll(".pc51-chip").forEach(c=>c.classList.toggle("active", c.dataset.chip === pcFilterState[id].chip));
  }
  pcApplyReportFilter(id);
}

function pcEnhanceReports(root){
  PC_REPORT_BOXES.forEach(id=>{
    const box = root.querySelector("#"+id) || (root.id === id ? root : null);
    if(!box || box.querySelector(":scope > .pc51-filterbar") || box.querySelector(".placeholder")) return;
    if(!box.querySelector(":scope > .panel")) return;
    const st = pcFilterState[id] || {q:"",chip:"all"};
    const bar = document.createElement("div");
    bar.className = "pc51-filterbar";
    bar.innerHTML = `
      <div class="pc51-searchbar slim">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input type="search" placeholder="بحث بالاسم أو القسم أو الصنف" value="${escapeHtml(st.q)}" autocomplete="off">
        <span class="pc51-filter-count"></span>
      </div>
      <div class="pc51-chips">
        ${[["all","الكل"],["today","اليوم"],["yesterday","أمس"],["week","٧ أيام"],["unprinted","غير مطبوع"]].map(c=>`<button type="button" class="pc51-chip ${st.chip===c[0]?"active":""}" data-chip="${c[0]}">${c[1]}</button>`).join("")}
        <button type="button" class="pc51-chip reset" data-reset="1"><i class="fa-solid fa-rotate-left"></i> مسح</button>
      </div>`;
    bar.querySelector("input").addEventListener("input", e=>pcSetReportFilter(id,{q:e.target.value}));
    bar.addEventListener("click", e=>{
      const c = e.target.closest("[data-chip]");
      if(c) return pcSetReportFilter(id,{chip:c.dataset.chip});
      if(e.target.closest("[data-reset]")){
        bar.querySelector("input").value = "";
        pcSetReportFilter(id,{q:"",chip:"all"});
      }
    });
    box.insertBefore(bar, box.firstChild);
    pcApplyReportFilter(id);
  });
}

function pcEnhanceGates(root){
  root.querySelectorAll(".pc21-admin-gate-card:not([data-pc-back])").forEach(card=>{
    card.setAttribute("data-pc-back","1");
    if(card.querySelector(".pc50-gate-back")) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn-light pc50-gate-back";
    b.textContent = "رجوع";
    b.addEventListener("click", ()=>renderGateway());
    card.appendChild(b);
  });
}

function pcEnhanceEmpty(root){
  root.querySelectorAll(".placeholder:not([data-pc-empty])").forEach(el=>{
    el.setAttribute("data-pc-empty","1");
    if(el.children.length || el.id === "chefMessage") return;
    const txt = el.textContent.trim();
    if(!txt || el.style.display === "none") return;
    el.innerHTML = `<i class="fa-regular fa-folder-open"></i><span>${escapeHtml(txt)}</span>`;
    el.classList.add("pc51-empty-state");
  });
}

let pcDataReady = false;
function pcMarkReady(){
  if(pcDataReady) return;
  pcDataReady = true;
  document.getElementById("app")?.classList.remove("pc51-loading");
}
document.getElementById("app")?.classList.add("pc51-loading");
setTimeout(pcMarkReady, 3500);

let pcObsQueued = false;
function pcAfterRender(){
  pcObsQueued = false;
  const host = document.getElementById("app");
  if(!host) return;
  try{
    pcObserver.disconnect();
    pcEnhanceTables(host);
    pcEnhanceReports(host);
    pcEnhanceGates(host);
    pcEnhanceEmpty(host);
  }catch(e){ console.error("pcAfterRender", e); }
  finally{ pcObserver.observe(host,{childList:true,subtree:true}); }
}
const pcObserver = new MutationObserver(()=>{
  if(pcObsQueued) return;
  pcObsQueued = true;
  requestAnimationFrame(pcAfterRender);
});
pcObserver.observe(document.getElementById("app"),{childList:true,subtree:true});
pcAfterRender();

(function(){
  let startX = 0, startY = 0, tracking = null, pull = 0;
  const THRESH = 78;

  function indicator(){
    let el = document.getElementById("pc51Ptr");
    if(!el){
      el = document.createElement("div");
      el.id = "pc51Ptr";
      el.innerHTML = `<i class="fa-solid fa-arrow-down"></i>`;
      document.body.appendChild(el);
    }
    return el;
  }

  function onHome(){ return !!document.querySelector(".pc50-home"); }

  document.addEventListener("touchstart", e=>{
    if(pcSheetResolve || e.touches.length !== 1) return;
    const t = e.touches[0];
    startX = t.clientX; startY = t.clientY; pull = 0;
    const edge = startX > window.innerWidth - 22;
    if(edge && !onHome()) tracking = "back";
    else if(window.scrollY <= 0 && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) tracking = "pull";
    else tracking = null;
  }, {passive:true});

  document.addEventListener("touchmove", e=>{
    if(!tracking) return;
    const t = e.touches[0];
    const dx = t.clientX - startX, dy = t.clientY - startY;
    if(tracking === "pull"){
      if(dy <= 0 || Math.abs(dx) > dy){ return; }
      pull = Math.min(dy * .5, 110);
      const el = indicator();
      el.style.transform = `translate(-50%, ${pull - 44}px)`;
      el.style.opacity = Math.min(pull / THRESH, 1);
      el.classList.toggle("ready", pull >= THRESH);
    }
  }, {passive:true});

  document.addEventListener("touchend", e=>{
    if(!tracking) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - startX, dy = t.clientY - startY;
    if(tracking === "back" && dx < -70 && Math.abs(dy) < 60){
      try{ smartBack(); }catch(err){ renderHome(); }
    }
    if(tracking === "pull"){
      const el = document.getElementById("pc51Ptr");
      if(el){
        if(pull >= THRESH){
          el.classList.add("spin");
          el.innerHTML = `<i class="fa-solid fa-rotate"></i>`;
          el.style.transform = "translate(-50%, 18px)";
          try{ refreshViews(); }catch(err){}
          setTimeout(()=>{
            el.remove();
            try{ showToast("تم تحديث البيانات"); }catch(err){}
          }, 700);
        }else{
          el.style.opacity = 0;
          setTimeout(()=>el.remove(), 200);
        }
      }
    }
    tracking = null; pull = 0;
  }, {passive:true});

  document.addEventListener("click", e=>{
    if(e.target.closest(".pc50-card,.pc21-admin-card,.pc32-settings-card,.pc18-bottom-nav button,.pc50-seg button,.pc51-chip")){
      try{ navigator.vibrate && navigator.vibrate(6); }catch(err){}
    }
  }, true);
})();

var PC60_TONES = [
  {bg:"#E9F3DF", fg:"#2C5F10"},
  {bg:"#FFF1CC", fg:"#8A5A00"},
  {bg:"#E3EEF8", fg:"#1F5A8C"},
  {bg:"#FBE6DE", fg:"#A24A2A"},
  {bg:"#EFE6F5", fg:"#6B3F8C"},
  {bg:"#DDF1EE", fg:"#1D6B62"}
];

function pc60Tone(name){
  let h = 0;
  String(name||"").split("").forEach(ch=>{ h = (h*31 + ch.charCodeAt(0)) >>> 0; });
  const t = PC60_TONES[h % PC60_TONES.length];
  return `--tone-bg:${t.bg};--tone-fg:${t.fg}`;
}

function pc60Num(v){
  const n = Number(v||0);
  return Number.isInteger(n) ? String(n) : String(Math.round(n*100)/100);
}

function pc60Time(obj){
  const ms = typeof getTimeValue === "function" ? getTimeValue(obj) : 0;
  if(!ms) return obj?.createdAtText || "";
  try{ return new Date(ms).toLocaleTimeString("ar-SA",{hour:"2-digit",minute:"2-digit"}); }
  catch(e){ return ""; }
}

function pc60StatusChip(){
  const st = pc17ChefStatus();
  return `<span class="pc60-chip ${st.cls}">${st.label}</span>`;
}

function pc60ChefOrders(){
  if(!currentChef) return [];

  return sortNewest((warehouseOrders||[]).filter(o=>
    pcMine(o) && !["مؤرشف","محذوف"].includes(o.status))
    .map(o=>o.status === "تم الصرف" ? {...o, status:"جاهز"} : o));
}

function pc60Tabs(active){
  const draft = (productionDraft||[]).length;
  const cart = (currentCart||[]).length;
  const ready = pc60ChefOrders().filter(o=>o.status==="جاهز").length;
  const tabs = [
    ["home","fa-house","اليوم","renderChefDashboard(currentChef)",0],
    ["production","fa-chart-line","إنتاج","renderProduction()",draft],
    ["waste","fa-trash-can","هدر","renderWaste()",0],
    ["request","fa-cart-shopping","طلب","renderWarehouseRequest()",cart],
    ["orders","fa-clipboard-list","طلباتي","renderMyOrders()",ready]
  ];
  return `
    <nav class="pc60-tabs" aria-label="تنقل الشيف">
      ${tabs.map(t=>`
        <button type="button" class="${active===t[0]?"active":""}" onclick="${t[3]}" data-tab="${t[0]}">
          <i class="fa-solid ${t[1]}"></i><span>${t[2]}</span>
          ${t[4] ? `<em class="pc60-badge${t[0]==="orders"?" hot":""}">${t[4]}</em>` : ""}
        </button>`).join("")}
    </nav>`;
}

function pc60RefreshTabBadges(){
  const nav = document.querySelector(".pc60-tabs");
  if(!nav) return;
  const counts = {
    production:(productionDraft||[]).length,
    request:(currentCart||[]).length,
    orders:pc60ChefOrders().filter(o=>o.status==="جاهز").length
  };
  Object.keys(counts).forEach(k=>{
    const btn = nav.querySelector(`[data-tab="${k}"]`);
    if(!btn) return;
    let em = btn.querySelector(".pc60-badge");
    if(counts[k]){
      if(!em){ em = document.createElement("em"); em.className = "pc60-badge"+(k==="orders"?" hot":""); btn.appendChild(em); }
      em.textContent = counts[k];
    }else if(em){ em.remove(); }
  });
}

function pc60Empty(icon, text){
  return `<div class="pc60-empty"><i class="fa-regular ${icon}"></i><span>${escapeHtml(text)}</span></div>`;
}

function renderChefs(){
  currentChef = null;
  renderStoreSections();
}

function drawChefSectionsView(){
  const box = document.getElementById("chefSectionsView");
  if(!box) return;
  if(!chefSections.length){
    box.innerHTML = pc60Empty("fa-folder-open","لا توجد أقسام بعد. أضفها من الإعدادات.");
    return;
  }
  const mode = pcViewMode("chefsec");
  const visible = chefSections.filter(s=>pcSectionInBranch(s,currentBranch));
  if(!visible.length){ box.innerHTML = pc60Empty("fa-folder-open","لا توجد أقسام في هذا الفرع. أضفها من الإعدادات."); return; }
  box.innerHTML = `
    <div class="pc60-secgrid ${mode==="list"?"is-list":""}" data-view-scope="chefsec">
      ${visible.map(s=>{
        const st = pc17SectionStats(s.name);
        const meta = st.total ? `${st.done} من ${st.total} رفعوا إنتاج اليوم` : "لا يوجد شيفات";
        return `
          <button type="button" class="pc60-sec" style="${pc60Tone(s.name)}" data-name="${escapeHtml(s.name||"")}" onclick="renderChefPick(this.dataset.name)">
            <span class="pc60-sec-icon"><i class="fa-solid ${pc17SectionIcon(s.name)}"></i></span>
            <b>${escapeHtml(s.name||"")}</b>
            <small>${meta}</small>
            <em class="pc60-dot ${st.cls}">${st.label}</em>
          </button>`;
      }).join("")}
    </div>`;
}

function renderChefPick(sectionName){
  const list = chefs.filter(c=>c.section === sectionName && pcBranchOf(c) === currentBranch);
  pageLayout(sectionName, `
    ${pc60Bar({title:sectionName, sub:pcBranchName(currentBranch), back:"renderChefs()"})}
    <section class="pc60-page pc94-list">
      ${list.length ? list.map(c=>`
        <button type="button" class="pc94-row" data-id="${escapeHtml(c.id)}" onclick="pcEnterChef(this.dataset.id)">
          <span class="pc94-av">${escapeHtml((c.name||"?").trim().charAt(0))}</span>
          <span class="pc94-txt"><b>${escapeHtml(c.name||"")}</b></span>
          <i class="fa-solid fa-chevron-left pc94-chev"></i></button>`).join("") : pc60Empty("fa-user","لا يوجد شيفات في هذا القسم. أضفهم من الإعدادات ← الموارد البشرية.")}
    </section>
  `,"renderChefs()");
}

function pcEnterChef(id){
  const chef = chefs.find(c=>c.id === id);
  if(!chef) return;
  pc60SeenStatus = null;
  currentChef = chef;
  productionDraft = [];
  currentCart = [];
  renderChefDashboard(chef);
}

function pc60Logout(){
  pc60SeenStatus = null;
  productionDraft = [];
  currentCart = [];
  currentChef = null;
  renderChefs();
}

function pc60Greeting(){
  const h = new Date().getHours();
  return h < 12 ? "صباح الخير" : (h < 18 ? "مساء الخير" : "مساء النور");
}

function pc60Timeline(){
  const key = pc17TodayKey();
  const rows = [];
  pc17ChefProductionToday().forEach(l=>{
    rows.push({ms:getTimeValue(l), icon:"fa-chart-line", tone:"ok",
      title: l.noProduction ? "سجّلت: لا يوجد إنتاج اليوم" : "رفعت إنتاج",
      text: l.noProduction ? "" : (l.items||[]).map(i=>`${escapeHtml(i.name||i.productName||"")} × ${pc60Num(i.qty)} ${escapeHtml(i.unit||"")}`).join("، "),
      time: pc60Time(l)});
  });
  pc17ChefWasteToday().forEach(l=>{
    rows.push({ms:getTimeValue(l), icon:"fa-trash-can", tone:"warn",
      title:"سجّلت هدر", text:`${escapeHtml(l.productName||"")} × ${pc60Num(l.qty)} ${escapeHtml(l.unit||"")} — ${pcNoteHtml(l.reason||"")}`, time:pc60Time(l)});
  });
  pc60ChefOrders().filter(o=>pc17DateKey(o)===key).forEach(o=>{
    rows.push({ms:getTimeValue(o), icon:"fa-cart-shopping", tone:o.status==="جاهز"?"ok":"info",
      title:`طلب #${escapeHtml(o.orderId||"")}`, text:pc60OrderStatusLabel(o), time:pc60Time(o)});
  });
  return rows.sort((a,b)=>(b.ms||0)-(a.ms||0)).slice(0,8);
}

function pc60DashBody(chef){
  const st = pc17ChefStatus();
  const waste = pc17ChefWasteToday();
  const orders = pc60ChefOrders();
  const ready = orders.filter(o=>o.status==="جاهز");
  const active = orders.filter(o=>o.status!=="تم الاستلام").length;
  const first = String(chef.name||"").trim().split(/\s+/)[0] || "";
  const initial = first.charAt(0) || "؟";
  const timeline = pc60Timeline();

  let cta = "";
  if(ready.length){
    cta = `<button type="button" class="pc60-cta ok" onclick="renderMyOrders()">
             <i class="fa-solid fa-box-open"></i>
             <div><b>${ready.length === 1 ? "طلبك جاهز للاستلام" : `${ready.length} طلبات جاهزة للاستلام`}</b><small>اضغط للمراجعة والاستلام</small></div>
             <i class="fa-solid fa-chevron-left"></i></button>`;
  }else if(st.cls === "pending"){
    cta = `<button type="button" class="pc60-cta" onclick="renderProduction()">
             <i class="fa-solid fa-chart-line"></i>
             <div><b>سجّل إنتاج اليوم</b><small>لم يتم رفع أي إنتاج بعد</small></div>
             <i class="fa-solid fa-chevron-left"></i></button>`;
  }

  return `
    <section class="pc60-hello">
      <div class="pc60-avatar">${escapeHtml(initial)}</div>
      <div class="pc60-hello-text">
        <span>${pc60Greeting()}</span>
        <h2>${escapeHtml(first)}</h2>
      </div>
      <span class="pc60-chip ${st.cls}">${st.label}</span>
    </section>
    <div id="pc80ChefSlot">${pc80Slider(true)}</div>
    ${cta}
    <section class="pc60-kpis">
      <div><span>إنتاج اليوم</span><b>${pc60Num(st.qty)}</b></div>
      <div><span>الهدر</span><b>${waste.length}</b></div>
      <div><span>طلبات جارية</span><b>${active}</b></div>
    </section>
    <div class="pc50-section-title"><h2>نشاط اليوم</h2></div>
    <section class="pc60-timeline">
      ${timeline.length ? timeline.map(r=>`
        <div class="pc60-tl ${r.tone}">
          <span class="pc60-tl-icon"><i class="fa-solid ${r.icon}"></i></span>
          <div><b>${r.title}</b>${r.text ? `<small>${r.text}</small>` : ""}</div>
          <time>${r.time}</time>
        </div>`).join("") : pc60Empty("fa-calendar","لا يوجد نشاط اليوم بعد")}
    </section>
    ${st.cls==="pending" ? `<button type="button" class="pc60-link" onclick="submitNoProductionToday()">لا يوجد إنتاج اليوم؟ سجّلها</button>` : ""}`;
}

function renderChefDashboard(chef){
  currentChef = chef;
  currentCart = currentCart || [];
  productionDraft = productionDraft || [];

  pageLayout(chef.name, `
    ${pc60Bar({
      title:chef.section||"", sub:"لوحة اليوم", back:"renderChefs()",
      trailing:`${pc93Button("renderChat(true)","pc60-back")}<button type="button" class="pc60-back" onclick="pc60Logout()" aria-label="تبديل الشيف"><i class="fa-solid fa-right-from-bracket"></i></button>`
    })}
    <section class="pc60-page has-tabs" style="${pc60Tone(chef.section)}" id="pc60DashBody">${pc60DashBody(chef)}</section>
    ${pc60Tabs("home")}
  `,"renderChefs()");
  pc60CheckReady();
}

var PC70_UNITS = {
  "كجم":{fam:"mass",f:1000,step:0.5,init:1},
  "جرام":{fam:"mass",f:1,step:100,init:100},
  "لتر":{fam:"vol",f:1000,step:0.5,init:1},
  "مل":{fam:"vol",f:1,step:100,init:100},
  "حبة":{fam:"cnt"},"قطعة":{fam:"cnt"},"علبة":{fam:"cnt"},"كيس":{fam:"cnt"},
  "كرتون":{fam:"cnt"},"صندوق":{fam:"cnt"},"ربطة":{fam:"cnt"},"صينية":{fam:"cnt"}
};
var PC70_UNIT_GROUPS = [
  ["الوزن",["كجم","جرام"]],
  ["الحجم",["لتر","مل"]],
  ["العدد والتعبئة",["حبة","قطعة","علبة","كيس","كرتون","صندوق","ربطة","صينية"]]
];
var PC70_UNIT_FLAT = PC70_UNIT_GROUPS.reduce((a,g)=>a.concat(g[1]),[]);
var PC70_ALIASES = {
  "كيلو":"كجم","كيلوجرام":"كجم","كغ":"كجم","كغم":"كجم","kg":"كجم",
  "غرام":"جرام","جم":"جرام","غم":"جرام","g":"جرام","gm":"جرام",
  "ليتر":"لتر","l":"لتر","ملل":"مل","ml":"مل","مليلتر":"مل",
  "حبه":"حبة","قطعه":"قطعة","علبه":"علبة","pcs":"حبة","pc":"حبة"
};

function pc70Unit(u){
  const s = String(u||"").trim();
  if(PC70_UNITS[s]) return s;
  return PC70_ALIASES[s.toLowerCase()] || s;
}
function pc70R(n){ return Math.round(Number(n||0)*1000)/1000; }
function pc70Step(u){ return (PC70_UNITS[u]||{}).step || 1; }
function pc70Init(u){ return (PC70_UNITS[u]||{}).init || 1; }
function pc70Conv(q,from,to){
  const a = PC70_UNITS[from], b = PC70_UNITS[to];
  if(!a || !b || from === to || a.fam !== b.fam || a.fam === "cnt") return q;
  return pc70R(q*a.f/b.f);
}
function pc70Base(qty,unit,base){
  if(!base) return null;
  if(unit === base) return pc70R(qty);
  const a = PC70_UNITS[unit], b = PC70_UNITS[base];
  if(a && b && a.fam === b.fam && a.fam !== "cnt") return pc70R(qty*a.f/b.f);
  return null;
}
function pc70PrefKey(kind,id){ return "pcUnit_"+kind+"_"+id; }
/* Orders, production and waste use the unit set on the item only — no unit choice. */
function pc70FixedUnit(kind){ return true; }
function pc70DefUnit(kind,item){
  if(pc70FixedUnit(kind)) return pc70Unit(item.unit) || String(item.unit||"").trim() || "حبة";
  try{ const s = localStorage.getItem(pc70PrefKey(kind,item.id)); if(s) return s; }catch(e){}
  return pc70Unit(item.unit) || "حبة";
}

var PC70_CATS = [
  ["لحوم ودواجن","fa-drumstick-bite",["لحم","لحمة","دجاج","فراخ","ضأن","غنم","خروف","بقر","عجل","كبدة","سمك","هامور","روبيان","جمبري","ستيك","برجر","نقانق","سجق","شاورما","كفتة","ريش","فيليه","chicken","beef","lamb","meat","fish","shrimp"]],
  ["ألبان وأجبان","fa-cheese",["حليب","جبن","جبنة","كريمة","قشطة","زبادي","لبن","لبنة","زبدة","موزاريلا","شيدر","كريم تشيز","milk","cheese","cream","yogurt","butter"]],
  ["خضار وفواكه","fa-carrot",["بصل","طماطم","بندورة","خيار","جزر","بطاط","ليمون","خس","فلفل","ثوم","باذنجان","كوسا","زهرة","ملفوف","بقدونس","كزبرة","نعناع","تفاح","موز","فراولة","برتقال","عنب","فاصوليا","بازلاء","سبانخ","جرجير","onion","tomato","potato","lemon","carrot","garlic"]],
  ["بهارات","fa-pepper-hot",["بهار","بهارات","بهارت","توابل","تتبيلة","تبيلة","كمون","كركم","كُركُم","بابريكا","قرفة","هيل","هال","قرنفل","ماسالا","كاري","سماق","زعتر","اوريجانو","أوريجانو","زنجبيل","جوزة الطيب","محلب","يانسون","شمر","كزبرة ناشفة","فلفل اسود","فلفل أسود","فلفل ابيض","فلفل أبيض","فلفل احمر مجروش","حبة البركة","ورق الغار","أوراق الغار","ليمون مجفف","لمون مجفف","كاجون","غارام","خلنجان","خولنجان","spice","cumin","paprika","cinnamon","cardamom","turmeric","oregano","masala","curry"]],
  ["مواد جافة","fa-wheat-awn",["أرز","رز","سكر","دقيق","طحين","ملح","عدس","حمص","فول","معكرونة","شعرية","نشا","خميرة","بيكنج","كاكاو","زيت","خل","صلصة","معجون","رب","تونة","ذرة","عسل","مربى","كاتشب","مايونيز","rice","sugar","flour","salt","oil","spice"]],
  ["مشروبات","fa-mug-hot",["ماء","مياه","عصير","قهوة","شاي","مشروب","بيبسي","كولا","صودا","نسكافيه","juice","coffee","tea","water","cola"]],
  ["تغليف ومستهلكات","fa-box-open",["علبة","علب","كيس","أكياس","غطاء","كوب","اكواب","أكواب","شوكة","ملعقة","سكين","منديل","قفاز","رول","فويل","ورق","حاوية","صحن","ملصق","تغليف","سترو","مصاصة","box","bag","cup","lid","foil","glove"]],
  ["نظافة","fa-spray-can-sparkles",["صابون","منظف","معقم","كلور","ديتول","اسفنج","إسفنج","مكنسة","جلي","مطهر","نظافة","soap","clean","detergent"]]
];

function pc70Category(kind,item){
  const own = String(item.category||"").trim();
  if(own) return own;
  if(kind === "prod") return "";
  const n = [item.nameAr,item.name,item.nameEn].filter(Boolean).join(" ").toLowerCase();
  const hid = pcCatHidden();
  for(const c of PC70_CATS){ if(!hid.has(c[0]) && c[2].some(k=>n.includes(k))) return c[0]; }
  return "أخرى";
}

function pc70CatIcon(kind,cat,item){
  const hit = PC70_CATS.find(c=>c[0]===cat);
  if(hit) return hit[1];
  if(kind === "prod") return pc17SectionIcon(item.section||currentChef?.section||"");
  return "fa-bowl-food";
}

var pc60Filter = {prod:"all", req:"all"};
var pc70Show = 40;
var pc75Lim = {wh:80, menu:80};

function pc60Source(kind){
  return kind === "prod" ? pc17MenuForChef() : pc17WarehouseForChef();
}
function pc60Arr(kind){
  return kind === "prod" ? productionDraft : currentCart;
}
function pc60ItemName(kind,i){
  return kind === "prod" ? pc17ItemName(i) : (i.nameAr||i.name||"");
}
function pc60Entry(kind,id){
  return pc60Arr(kind).find(x=>String(x.itemId||x.id||"")===String(id));
}

function pc60Freq(kind){
  const freq = {};
  const bump = it=>{ const k = String(it.itemId||it.name||it.productName||""); if(k) freq[k] = (freq[k]||0)+1; };
  if(kind === "prod"){
    (productionLogs||[]).filter(l=>l.section===currentChef?.section).forEach(l=>(l.items||[]).forEach(bump));
  }else{
    (warehouseOrders||[]).filter(o=>pcMine(o)).forEach(o=>(o.items||[]).forEach(bump));
  }
  return freq;
}

function pc70MakeEntry(kind,src,qty,unit){
  const base = pc70Unit(src.unit) || "";
  const u = pc70FixedUnit(kind) ? pc70DefUnit(kind,src) : (unit || pc70DefUnit(kind,src));
  const e = kind === "prod"
    ? {itemId:src.id, code:src.code||"", name:pc17ItemName(src), nameEn:pc17ItemEn(src), qty, unit:u, section:src.section||currentChef?.section||""}
    : {itemId:src.id, id:src.id, code:src.code||"", name:src.nameAr||src.name||"", nameEn:src.nameEn||"", unit:u, qty};
  e.baseUnit = base;
  e.qtyBase = pc70Base(qty,u,base);
  return e;
}

function pc60SetQty(kind,id,val){
  const arr = pc60Arr(kind);
  let qty = pc70R(val);
  if(!isFinite(qty) || qty < 0) qty = 0;
  const idx = arr.findIndex(x=>String(x.itemId||x.id||"")===String(id));
  if(qty === 0){
    if(idx >= 0) arr.splice(idx,1);
  }else if(idx >= 0){
    arr[idx].qty = qty;
    arr[idx].qtyBase = pc70Base(qty,arr[idx].unit,arr[idx].baseUnit);
  }else{
    const src = pc60Source(kind).find(x=>String(x.id)===String(id));
    if(!src) return;
    arr.push(pc70MakeEntry(kind,src,qty));
  }
  pc60AfterChange(kind,id);
}

function pc60Step(kind,id,dir){
  const e = pc60Entry(kind,id);
  if(e){
    pc60SetQty(kind,id,Math.max(0, pc70R(Number(e.qty||0) + dir*pc70Step(e.unit))));
  }else if(dir > 0){
    const src = pc60Source(kind).find(x=>String(x.id)===String(id));
    if(src && kind === "req" && pc90Unavailable(src)) return pc91Ask(kind,src);
    if(src) pc60SetQty(kind,id,pc70Init(pc70DefUnit(kind,src)));
  }
  try{ navigator.vibrate && navigator.vibrate(5); }catch(err){}
}

function pc70SetUnit(kind,id,unit){
  if(pc70FixedUnit(kind)) return;
  try{ localStorage.setItem(pc70PrefKey(kind,id), unit); }catch(e){}
  const e = pc60Entry(kind,id);
  if(e){
    e.qty = pc70Conv(Number(e.qty||0), e.unit, unit);
    e.unit = unit;
    e.qtyBase = pc70Base(e.qty,unit,e.baseUnit);
  }
  pc60AfterChange(kind,id);
}

function pc60AfterChange(kind,id){
  pc60RefreshRow(kind,id);
  pc60UpdateBar(kind);
  pc60RefreshTabBadges();
  pc70RefreshCart(kind);
}

function pc70UnitPicker(onchange, current){
  const cur = current || "حبة";
  const known = Object.keys(PC70_UNITS);
  const groups = PC70_UNIT_GROUPS.map(g=>`<optgroup label="${g[0]}">${g[1].map(u=>`<option value="${u}" ${u===cur?"selected":""}>${u}</option>`).join("")}</optgroup>`).join("");
  const extra = known.includes(cur) ? "" : `<option value="${escapeHtml(cur)}" selected>${escapeHtml(cur)}</option>`;
  return `<label class="pc70-unit"><span>${escapeHtml(cur)}</span><i class="fa-solid fa-chevron-down"></i>
    <select onchange="${onchange}" aria-label="الوحدة">${extra}${groups}</select></label>`;
}

function pc70TileHtml(kind,i){
  const id = escapeHtml(i.id);
  const e = pc60Entry(kind,i.id);
  const qty = Number(e?.qty || 0);
  const unit = e?.unit || pc70DefUnit(kind,i);
  const cat = pc70Category(kind,i);
  const meta = kind === "prod"
    ? [i.code, pc17ItemEn(i)].filter(Boolean).join(" • ")
    : [i.code, i.nameEn].filter(Boolean).join(" • ");
  return `
    <div class="pc70-tile ${qty?"on":""}" data-row="${id}" style="${pc60Tone(cat||pc17SectionIcon(i.section))}">
      <span class="pc70-ico"><i class="fa-solid ${pc70CatIcon(kind,cat,i)}"></i></span>
      <div class="pc70-info">
        <b class="pc70-name">${escapeHtml(pc60ItemName(kind,i))}${kind==="req"&&pc90Unavailable(i)?`<span class="pc90-tag">${e?.supplyRequested?"طلب توفير":"غير متوفر"}</span>`:""}</b>
        ${meta ? `<small class="pc70-meta">${escapeHtml(meta)}</small>` : ""}
      </div>
      <div class="pc70-ctrl">
        ${qty ? `
          <div class="pc60-step">
            <button type="button" class="minus" onclick="pc60Step('${kind}','${id}',-1)" aria-label="إنقاص">−</button>
            <input type="text" inputmode="decimal" value="${pc60Num(qty)}" onfocus="this.select()" onchange="pc60SetQty('${kind}','${id}',this.value)" aria-label="الكمية">
            <button type="button" class="plus" onclick="pc60Step('${kind}','${id}',1)" aria-label="زيادة">+</button>
          </div>` : `
          <button type="button" class="pc70-add" onclick="pc60Step('${kind}','${id}',1)"><i class="fa-solid fa-plus"></i> إضافة</button>`}
        ${pc70FixedUnit(kind) ? `<span class="pc70-unit pc119-fixed">${escapeHtml(unit)}</span>` : `<button type="button" class="pc70-unit" onclick="pc70PickUnit('${kind}','${id}')"><span>${escapeHtml(unit)}</span><i class="fa-solid fa-chevron-down"></i></button>`}
      </div>
    </div>`;
}

async function pc70PickUnit(kind,id){
  const cur = pc60Entry(kind,id)?.unit || pc70DefUnit(kind,pc60Source(kind).find(x=>String(x.id)===String(id))||{});
  const body = PC70_UNIT_GROUPS.map(g=>`<div class="pc70-ug"><small>${g[0]}</small><div>${g[1].map(u=>`<button type="button" class="pc70-uopt ${u===cur?"on":""}" data-act="${PC70_UNIT_FLAT.indexOf(u)}">${u}</button>`).join("")}</div></div>`).join("");
  const actions = PC70_UNIT_FLAT.map(u=>({label:u, kind:"pc70-hidden", value:u}));
  const v = await pcSheet({title:"اختر الوحدة", body, actions});
  if(v && typeof v === "string") pc70SetUnit(kind,id,v);
}

function pc60RefreshRow(kind,id){
  const row = document.querySelector(`#pc60List [data-row="${CSS.escape(String(id))}"]`);
  const item = pc60Source(kind).find(x=>String(x.id)===String(id));
  if(!row || !item) return;
  const qty = Number(pc60Entry(kind,id)?.qty || 0);
  if(pc60Filter[kind] === "picked" && !qty){ row.remove(); pc60DrawChips(kind); return; }
  const tmp = document.createElement(kind === "req" ? "tbody" : "div");
  tmp.innerHTML = (kind === "req" ? pc122ReqRow(item, pc122Bal || (pc122Bal = pc122BalMap())) : pc70TileHtml(kind,item)).trim();
  row.replaceWith(tmp.firstElementChild);
  pc60DrawChips(kind);
}

function pc60DrawChips(kind){
  const box = document.getElementById("pc60Chips");
  if(!box) return;
  const n = pc60Arr(kind).length;
  const cats = {};
  pc60Source(kind).forEach(i=>{ const c = pc70Category(kind,i); if(c) cats[c] = (cats[c]||0)+1; });
  const names = Object.keys(cats).sort((a,b)=>cats[b]-cats[a]);
  const chips = [["all","الكل"],["picked",`المختارة (${n})`]];
  if(names.length >= 2) names.forEach(c=>chips.push(["cat:"+c, `${c} (${cats[c]})`]));
  if(kind === "req"){ const u = pc60Source(kind).filter(pc90Unavailable).length; if(u) chips.push(["unavail", `غير متوفر (${u})`]); }
  box.innerHTML = chips.map(c=>
    `<button type="button" class="pc60-fchip ${pc60Filter[kind]===c[0]?"active":""}" data-f="${escapeHtml(c[0])}" onclick="pc60SetFilter('${kind}',this.dataset.f)">${escapeHtml(c[1])}</button>`).join("");
}

function pc70More(kind){ pc70Show += 60; pc60DrawList(kind); }
function pc70Search(kind){ pc70Show = 40; pc60DrawList(kind); }
function pc60SetFilter(kind,f){
  pc60Filter[kind] = f; pc70Show = 40;
  pc60DrawList(kind);
}

function pc60DrawList(kind){
  const box = document.getElementById("pc60List");
  if(!box) return;
  const q = (document.getElementById("pc60Search")?.value||"").trim().toLowerCase();
  const f = pc60Filter[kind];
  const picked = new Set(pc60Arr(kind).map(x=>String(x.itemId||x.id||"")));
  const freq = pc60Freq(kind);
  const list = pc60Source(kind).filter(i=>{
    if(f === "picked" && !picked.has(String(i.id))) return false;
    if(f.startsWith("cat:") && pc70Category(kind,i) !== f.slice(4)) return false;
    if(f === "unavail" && !pc90Unavailable(i)) return false;
    if(!q) return true;
    return pcMatchRank(q, pc60ItemName(kind,i), [i.name, i.nameEn, i.code, pc70Category(kind,i)]) >= 0;
  });
  const fk = i=>freq[String(i.id)] || freq[String(pc60ItemName(kind,i))] || 0;
  const rk = i=>q ? pcMatchRank(q, pc60ItemName(kind,i), [i.name, i.nameEn, i.code, pc70Category(kind,i)]) : 0;
  list.sort((a,b)=>(rk(a)-rk(b)) || (fk(b)-fk(a)) || pc60ItemName(kind,a).localeCompare(pc60ItemName(kind,b),"ar"));
  pc60DrawChips(kind);
  pc70DrawQuick(kind);

  if(kind === "req") return pc122ReqDraw(box, list, q, f);
  const mode = pcViewMode("catalog");
  if(!list.length){
    box.innerHTML = pc60Empty("fa-face-meh", f==="picked" ? "لم تختر أي صنف بعد" :
      (q ? "لا توجد نتائج مطابقة" : (kind==="prod" ? "لا توجد أصناف إنتاج لقسمك. اطلب من الإدارة إضافتها." : "لا توجد أصناف مستودع لقسمك. اطلب من الإدارة تحديدها.")));
    pc60UpdateBar(kind);
    return;
  }
  const shown = list.slice(0,pc70Show);
  let html = "";
  if(!q && f === "all"){
    const common = shown.filter(i=>fk(i)>0).slice(0,6);
    const rest = shown.filter(i=>!common.includes(i));
    if(common.length){
      html += `<div class="pc60-group">الأكثر استخداماً</div>${common.map(i=>pc70TileHtml(kind,i)).join("")}`;
      if(rest.length) html += `<div class="pc60-group">كل الأصناف</div>`;
    }
    html += rest.map(i=>pc70TileHtml(kind,i)).join("");
  }else{
    html += shown.map(i=>pc70TileHtml(kind,i)).join("");
  }
  if(list.length > shown.length) html += `<button type="button" class="pc60-more-btn" onclick="pc70More('${kind}')">عرض المزيد (${list.length-shown.length})</button>`;
  box.innerHTML = `<div class="pc70-grid ${mode==="list"?"is-list":""}" data-view-scope="catalog">${html}</div>`;
  pc60UpdateBar(kind);
}

/* Warehouse request as one sheet: every item of the section, one under the other, with the section's
   current balance and the quantity to request side by side. Balances come from the section stock
   (pcStoreBalances) and show only once stock tracking is switched on for the branch. */
function pc122BalMap(){
  const out = {on:false, map:{}};
  try{
    if(typeof pcStoreStart !== "function" || !pcStoreStart()) return out;
    out.on = true;
    pcStoreBalances("raw", currentChef?.section || "").forEach(r=>{ if(r.itemId && !out.map[r.itemId]) out.map[r.itemId] = r; });
  }catch(e){ console.warn("balances", e); out.on = false; }
  return out;
}
function pc122ReqRow(i, bal){
  const id = escapeHtml(i.id);
  const e = pc60Entry("req", i.id);
  const qty = Number(e?.qty || 0);
  const unit = e?.unit || pc70DefUnit("req", i);
  const un = pc90Unavailable(i);
  const b = bal.on ? bal.map[i.id] : null;
  const bq = b ? pcStoreConv(b.qty, b.unit, unit) : null;
  const bTxt = !bal.on ? "—" : (b ? pc60Num(bq && bq.ok ? bq.q : b.qty) : "0");
  const bCls = !bal.on ? "na" : (!b || !b.qty ? "zero" : (b.qty < 0 ? "neg" : ""));
  return `
    <tr class="pc122-r ${qty?"on":""} ${un?"un":""}" data-row="${id}">
      <td class="pc122-name"><b>${escapeHtml(pc60ItemName("req", i))}</b>
        ${(i.code||un)?`<small>${i.code?escapeHtml(i.code):""}${un?`${i.code?" • ":""}<span class="pc90-tag">${e?.supplyRequested?"طلب توفير":"غير متوفر"}</span>`:""}</small>`:""}</td>
      <td class="pc122-unit">${escapeHtml(unit)}</td>
      <td class="pc122-bal ${bCls}">${bTxt}</td>
      <td class="pc122-qty"><input type="text" inputmode="decimal" placeholder="0" value="${qty?pc60Num(qty):""}"
        onfocus="pc122Focus(this,'${id}')" onchange="pc60SetQty('req','${id}',String(this.value).replace(',', '.'))" onkeydown="pc122Key(event,this)" aria-label="الكمية المطلوبة"></td>
    </tr>`;
}
function pc122Focus(inp, id){
  const src = pc60Source("req").find(x=>String(x.id)===String(id));
  if(src && pc90Unavailable(src) && !pc60Entry("req", id)){ inp.blur(); pc91Ask("req", src); return; }
  inp.select();
}
function pc122Key(ev, inp){
  if(ev.key !== "Enter") return;
  ev.preventDefault();
  const all = [...(inp.closest("table") || document).querySelectorAll(".pc122-qty input")];
  const nx = all[all.indexOf(inp) + 1];
  if(nx) nx.focus(); else inp.blur();
}
var pc122Bal = null;
function pc122ReqDraw(box, list, q, f){
  if(!list.length){
    box.innerHTML = pc60Empty("fa-face-meh", f==="picked" ? "لم تطلب أي صنف بعد" : (q ? "لا توجد نتائج مطابقة" : "لا توجد أصناف مستودع لقسمك. اطلب من الإدارة تحديدها."));
    pc60UpdateBar("req");
    return;
  }
  const bal = pc122Bal = pc122BalMap();
  const sorted = list.slice().sort((a,b)=>pc60ItemName("req",a).localeCompare(pc60ItemName("req",b),"ar"));
  let body = "";
  if(!q && f === "all"){
    const groups = {};
    sorted.forEach(i=>{ const c = pc70Category("req", i) || "أخرى"; (groups[c] = groups[c] || []).push(i); });
    const names = Object.keys(groups).sort((a,b)=>a==="أخرى" ? 1 : b==="أخرى" ? -1 : a.localeCompare(b,"ar"));
    body = names.map(c=>(names.length > 1 ? `<tr class="pc122-grp"><td colspan="4">${escapeHtml(c)} <small>${groups[c].length}</small></td></tr>` : "")
      + groups[c].map(i=>pc122ReqRow(i, bal)).join("")).join("");
  }else{
    body = sorted.map(i=>pc122ReqRow(i, bal)).join("");
  }
  box.innerHTML = `
    ${bal.on ? "" : `<p class="pc122-note"><i class="fa-solid fa-circle-info"></i> رصيد القسم يظهر بعد تفعيل متابعة المخزون للفرع من شاشة الأقسام.</p>`}
    <div class="pc122-wrap"><table class="pc122-t">
      <thead><tr><th>الصنف</th><th>الوحدة</th><th>الرصيد بالقسم</th><th>الكمية المطلوبة</th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>`;
  pc60UpdateBar("req");
}

function pc70LastDoc(kind){
  if(!currentChef) return null;
  if(kind === "req"){
    return sortNewest((warehouseOrders||[]).filter(o=>pcMine(o) && (o.items||[]).length))[0] || null;
  }
  const today = pc17TodayKey();
  return sortNewest((productionLogs||[]).filter(l=>l.section===currentChef.section && !l.noProduction && (l.items||[]).length && pc17DateKey(l)!==today))[0] || null;
}

function pc70DrawQuick(kind){
  const box = document.getElementById("pc70Quick");
  if(!box) return;
  const last = pc60Arr(kind).length ? null : pc70LastDoc(kind);
  if(!last){ box.innerHTML = ""; return; }
  const n = (last.items||[]).length;
  box.innerHTML = `
    <button type="button" class="pc70-quick" onclick="pc70Repeat('${kind}')">
      <i class="fa-solid fa-rotate-right"></i>
      <div><b>${kind==="req" ? "إعادة آخر طلب" : "نسخ آخر إنتاج"}</b><small>${n} ${n===1?"صنف":"أصناف"} · ${escapeHtml(last.createdAtText||"")}</small></div>
      <i class="fa-solid fa-chevron-left"></i>
    </button>`;
}

function pc70Repeat(kind){
  const last = pc70LastDoc(kind);
  if(!last) return;
  const src = pc60Source(kind);
  const arr = pc60Arr(kind);
  let added = 0, skipped = 0;
  (last.items||[]).forEach(it=>{
    const s = src.find(x=>String(x.id)===String(it.itemId||"")) ||
              src.find(x=>x.code && String(x.code)===String(it.code||"")) ||
              src.find(x=>pc60ItemName(kind,x)===String(it.name||""));
    const qty = pc70R(it.qty);
    if(!s || !qty){ skipped++; return; }
    if(arr.some(x=>String(x.itemId||x.id||"")===String(s.id))) return;
    arr.push(pc70MakeEntry(kind,s,qty,pc70Unit(it.unit)||undefined));
    added++;
  });
  pc60DrawList(kind);
  pc60RefreshTabBadges();
  showToast(added ? `تمت إضافة ${added} ${added===1?"صنف":"أصناف"}${skipped?` (تعذر ${skipped})`:""}` : "لا توجد أصناف متاحة للإعادة", added ? "success" : "warn");
}

var pc60Busy = false;

function pc60UpdateBar(kind){
  const bar = document.getElementById("pc60Bar");
  if(!bar) return;
  const arr = pc60Arr(kind);
  const n = arr.length;
  const sum = bar.querySelector(".pc60-sum");
  const btn = bar.querySelector("button");
  if(sum){
    const units = {};
    arr.forEach(x=>{ units[x.unit||""] = (units[x.unit||""]||0) + Number(x.qty||0); });
    const unitKeys = Object.keys(units);
    const detail = unitKeys.length === 1 && kind === "prod" ? `الإجمالي ${pc60Num(units[unitKeys[0]])} ${unitKeys[0]}` : "اضغط للمراجعة";
    sum.innerHTML = n ? `<b>${n} ${n===1?"صنف":"أصناف"}</b><small>${detail}</small>` : `<b>لم تختر شيئاً</b><small>اضغط «إضافة» على أي صنف</small>`;
  }
  if(btn){
    btn.disabled = !n || pc60Busy;
    btn.innerHTML = kind === "prod" ? "مراجعة ورفع" : "السلة وإرسال";
  }
}

function pc70CartHtml(kind){
  const arr = pc60Arr(kind);
  if(!arr.length) return pc60Empty("fa-cart-shopping","السلة فارغة");
  const noteId = kind === "prod" ? "productionNote" : "warehouseOrderNote";
  const noteVal = document.getElementById(noteId)?.value || "";
  return `
    <div class="pc70-cartlist">
      ${arr.map(e=>{
        const id = escapeHtml(e.itemId||e.id);
        return `
          <div class="pc70-cartrow">
            <div class="pc70-cart-name"><b>${escapeHtml(e.name||"")}</b><small>${escapeHtml(e.code||"")}</small></div>
            <div class="pc60-step">
              <button type="button" class="minus" onclick="pc60Step('${kind}','${id}',-1)">−</button>
              <input type="text" inputmode="decimal" value="${pc60Num(e.qty)}" onfocus="this.select()" onchange="pc60SetQty('${kind}','${id}',this.value)">
              <button type="button" class="plus" onclick="pc60Step('${kind}','${id}',1)">+</button>
            </div>
            ${pc70FixedUnit(kind) ? `<span class="pc70-unit pc119-fixed">${escapeHtml(e.unit||"")}</span>` : pc70UnitPicker(`pc70SetUnit('${kind}','${id}',this.value)`, e.unit)}
            <button type="button" class="pc70-cart-x" onclick="pc60SetQty('${kind}','${id}',0)" aria-label="حذف"><i class="fa-solid fa-xmark"></i></button>
          </div>`;
      }).join("")}
    </div>
    <textarea class="pc70-cartnote" placeholder="${kind==="prod"?"ملاحظة للإدارة (اختياري)":"ملاحظة للمستودع (اختياري)"}" oninput="document.getElementById('${noteId}').value=this.value">${escapeHtml(noteVal)}</textarea>`;
}

function pc70RefreshCart(kind){
  const box = document.getElementById("pc70CartBody");
  if(box) box.innerHTML = pc70CartHtml(kind);
}

async function pc70OpenCart(kind){
  if(pc60Busy) return;
  if(!pc60Arr(kind).length){ showToast("اختر صنفاً واحداً على الأقل","warn"); return; }
  const isProd = kind === "prod";
  const res = await pcSheet({
    title: isProd ? "مراجعة الإنتاج قبل الرفع" : "سلة الطلب",
    icon: isProd ? "fa-clipboard-check" : "fa-cart-shopping",
    body: `<div id="pc70CartBody">${pc70CartHtml(kind)}</div>`,
    actions:[
      {label: isProd ? "رفع الإنتاج" : "إرسال الطلب", kind:"btn-main", value:"send"},
      {label:"متابعة الاختيار", kind:"btn-light", value:"keep"}
    ]
  });
  if(res !== "send") return;
  if(!pc60Arr(kind).length){ showToast("السلة فارغة","warn"); return; }
  pc60Busy = true; pc60UpdateBar(kind);
  try{
    if(isProd) await submitProductionCore(); else await submitWarehouseOrderCore();
  }catch(err){
    console.error(err);
    showToast(isProd ? "تعذر رفع الإنتاج، حاول مرة أخرى" : "تعذر إرسال الطلب، حاول مرة أخرى","error");
  }finally{
    pc60Busy = false; pc60UpdateBar(kind);
  }
}

function submitProduction(){ return pc70OpenCart("prod"); }
function submitWarehouseOrder(){ return pc70OpenCart("req"); }

function pc60ListPage({kind, title, placeholder, handler, tab, extra=""}){
  pc60Filter[kind] = "all"; pc70Show = 40;
  const section = currentChef?.section || "";
  pageLayout(title, `
    ${pc60Bar({title, sub:`${section} • ${currentChef?.name||""}`, back:kind==="prod" ? "renderProduction()" : "renderChefDashboard(currentChef)", trailing:kind==="prod" ? pc60StatusChip() : ""})}
    <section class="pc60-page has-bar has-tabs">
      <div class="pc60-tools">
        <div class="pc70-searchrow">
          <label class="pc60-search"><i class="fa-solid fa-magnifying-glass"></i>
            <input id="pc60Search" type="search" placeholder="${placeholder}" oninput="pc70Search('${kind}')" autocomplete="off"></label>
          ${kind==="req" ? "" : pcViewToggle("catalog")}
        </div>
        <div class="pc60-chips" id="pc60Chips"></div>
      </div>
      <div id="pc70Quick"></div>
      <div id="pc60List"></div>
      <details class="pc60-note">
        <summary><i class="fa-regular fa-pen-to-square"></i> إضافة ملاحظة</summary>
        <textarea id="${kind==="prod"?"productionNote":"warehouseOrderNote"}" placeholder="${kind==="prod"?"ملاحظة للإدارة":"ملاحظة للمستودع"}"></textarea>
      </details>
      ${extra}
    </section>
    <div class="pc60-actionbar" id="pc60Bar">
      <div class="pc60-sum"></div>
      <button type="button" class="btn btn-main" onclick="${handler}()" disabled>متابعة</button>
    </div>
    ${pc60Tabs(tab)}
  `,"renderChefDashboard(currentChef)");
  pc60DrawList(kind);
}

/* Production home: start a new production report, or review earlier reports of this section by date and time. */
var pc133 = {from:"", to:"", open:"", q:""};
/* Names offered in the report search: the section's finished products plus anything already produced. */
function pc133Names(){
  const seen = new Set(), out = [];
  const add = (name, unit, code)=>{ const k = pcNorm(name); if(!k || seen.has(k)) return; seen.add(k); out.push({name, unit:unit||"", code:code||""}); };
  pc17MenuForChef().forEach(m=>add(pc17ItemName(m), m.unit, m.code));
  pc133Logs().forEach(l=>(l.items||[]).forEach(i=>add(i.name||i.productName, i.unit)));
  return out;
}
function pc133Q(){ return String(pc133.q||"").replace(/\s+—\s+.*$/,"").trim(); }
function pc133Hit(i){ const q = pc133Q(); return !q || pcMatchRank(q, i.name||i.productName||"", [i.code]) >= 0; }
function pc133Day(ms){ const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function pc133Logs(){
  const sec = currentChef?.section || "";
  return (productionLogs||[]).filter(l=>l.section===sec && (!l.branchId || !currentBranch || currentBranch==="all" || pcBranchOf(l)===currentBranch))
    .sort((a,b)=>(b.timeMs||0)-(a.timeMs||0));
}
function renderProduction(){
  if(!currentChef) return renderChefs();
  const today = pc133Day(Date.now());
  if(!pc133.to) pc133.to = today;
  if(!pc133.from){ const d = new Date(); d.setDate(d.getDate()-6); pc133.from = pc133Day(d.getTime()); }
  const st = pc17ChefStatus();
  const draft = (productionDraft||[]).length;
  const items = pc17MenuForChef().length;
  pageLayout("الإنتاج", `
    ${pc60Bar({title:"الإنتاج", sub:`${currentChef.section||""} • ${currentChef.name||""}`, back:"renderChefDashboard(currentChef)", trailing:pc60StatusChip()})}
    <section class="pc60-page has-bar has-tabs">
      <div class="pc133-opts">
        <button type="button" class="pc60-cta ok" onclick="renderProductionNew()">
          <i class="fa-solid fa-plus"></i><div><b>تقرير إنتاج جديد</b>
          <small>${draft ? `مسودة فيها ${draft} صنف — أكمل التسجيل` : `اختيار من ${items} صنف منتج تام لقسمك`}</small></div><i class="fa-solid fa-chevron-left"></i></button>
        ${st.cls==="pending" ? `<button type="button" class="pc60-link" onclick="submitNoProductionToday()">لا يوجد إنتاج اليوم؟ سجّلها</button>` : ""}
      </div>
      <section class="pc60-card pc133-hist">
        <div class="pc60-step-label"><i class="fa-solid fa-clock-rotate-left"></i> تقارير الإنتاج السابقة</div>
        <div class="pc133-range">
          <label>من<input type="date" id="pc133From" value="${pc133.from}" max="${today}" onchange="pc133.from=this.value;pc133Draw()"></label>
          <label>إلى<input type="date" id="pc133To" value="${pc133.to}" max="${today}" onchange="pc133.to=this.value;pc133Draw()"></label>
        </div>
        <div class="pc133-quick">
          <button type="button" onclick="pc133Quick(0)">اليوم</button><button type="button" onclick="pc133Quick(1)">أمس</button>
          <button type="button" onclick="pc133Quick(6)">آخر 7 أيام</button><button type="button" onclick="pc133Quick(29)">آخر 30 يوم</button>
        </div>
        <div class="pc128-wrap pc133-search"><i class="fa-solid fa-magnifying-glass"></i>
          <input type="search" id="pc133Q" data-ac="prodHist" placeholder="ابحث بالصنف — اكتب أي حروف من اسمه" value="${escapeHtml(pc133.q)}" autocomplete="off"
            oninput="pc133.q=this.value;pcAc(this);pc133Draw()" onfocus="pcAc(this)" onblur="pcAcBlur(this)" onchange="pc133.q=this.value;pc133Draw()"></div>
        <div id="pc133List"></div>
      </section>
    </section>
    ${pc60Tabs("production")}`, "renderChefDashboard(currentChef)");
  pc133Draw();
}
function pc133Consume(l){
  const m = {};
  (l.consume||[]).forEach(c=>{ const k = (c.itemId||c.name||"")+"|"+(c.unit||""); (m[k] = m[k] || {name:c.name||"", unit:c.unit||"", qty:0}).qty += Number(c.qty)||0; });
  const v = Object.values(m);
  return v.length ? `<p class="pc133-sub"><b>الخامات المسحوبة:</b> ${v.map(c=>`${escapeHtml(c.name)} ${pc60Num(pc70R(c.qty))} ${escapeHtml(c.unit)}`).join("، ")}</p>` : "";
}
function pc133Quick(n){
  const t = new Date(), f = new Date(); f.setDate(f.getDate()-n);
  pc133.to = pc133Day(n===1 ? f.getTime() : t.getTime()); pc133.from = pc133Day(f.getTime());
  const a = document.getElementById("pc133From"), b = document.getElementById("pc133To");
  if(a) a.value = pc133.from; if(b) b.value = pc133.to;
  pc133Draw();
}
function pc133Draw(){
  const box = document.getElementById("pc133List"); if(!box) return;
  let from = pc133.from, to = pc133.to;
  if(from && to && from > to){ const x = from; from = to; to = x; }
  const q = pc133Q();
  const list = pc133Logs().filter(l=>{ const d = pc133Day(l.timeMs||0); return (!from || d>=from) && (!to || d<=to) && (!q || (l.items||[]).some(pc133Hit)); });
  if(!list.length){ box.innerHTML = pc60Empty("fa-calendar-xmark", q ? "لا يوجد إنتاج لهذا الصنف في الفترة المختارة" : "لا توجد تقارير إنتاج في هذه الفترة"); return; }
  let tot = "";
  if(q){
    const m = {};
    list.forEach(l=>(l.items||[]).filter(pc133Hit).forEach(i=>{ const k = (i.name||i.productName||"")+"|"+(i.unit||""); (m[k] = m[k] || {n:i.name||i.productName||"", u:i.unit||"", q:0, c:0}); m[k].q += Number(i.qty)||0; m[k].c++; }));
    tot = `<div class="pc133-tot"><b>إجمالي الفترة</b>${Object.values(m).map(x=>`<span>${escapeHtml(x.n)} <b>${pc60Num(pc70R(x.q))} ${escapeHtml(x.u)}</b> <small>(${x.c} مرة)</small></span>`).join("")}</div>`;
  }
  const days = {};
  list.forEach(l=>{ const k = pc133Day(l.timeMs||0); (days[k] = days[k] || []).push(l); });
  const dayName = k=>new Date(k+"T12:00:00").toLocaleDateString("ar-SA-u-ca-gregory",{weekday:"long", day:"numeric", month:"long", year:"numeric"});
  const time = ms=>new Date(ms).toLocaleTimeString("ar-SA",{hour:"numeric", minute:"2-digit"});
  box.innerHTML = tot + Object.keys(days).map(k=>`
    <div class="pc133-day"><b>${escapeHtml(dayName(k))}</b><small>${days[k].length} تقرير</small></div>
    ${days[k].map(l=>{
      const none = l.noProduction || !(l.items||[]).length;
      const its = l.items||[];
      return `<details class="pc133-rep${none?" is-none":""}" ${pc133.open===l.id?"open":""} ontoggle="if(this.open)pc133.open='${escapeHtml(l.id)}'">
        <summary><span class="pc133-t"><i class="fa-regular fa-clock"></i> ${escapeHtml(time(l.timeMs||0))}</span>
          <span class="pc133-who">${escapeHtml(l.chefName||"")}</span>
          <span class="pc133-n">${none ? "لا يوجد إنتاج" : (q ? its.filter(pc133Hit).map(i=>`${pc60Num(i.qty)} ${escapeHtml(i.unit||"")}`).join(" + ") : `${its.length} صنف`)}</span><i class="fa-solid fa-chevron-down"></i></summary>
        ${none ? "" : `<table class="pc133-tb"><thead><tr><th>الصنف</th><th>الكمية</th><th>الوحدة</th></tr></thead><tbody>
          ${its.map(i=>`<tr class="${q && pc133Hit(i) ? "is-hit" : ""}"><td>${escapeHtml(i.name||i.productName||"")}</td><td>${pc60Num(i.qty)}</td><td>${escapeHtml(i.unit||"")}</td></tr>`).join("")}</tbody></table>`}
        ${pc133Consume(l)}
        ${l.note ? `<p class="pc133-sub"><b>ملاحظة:</b> ${pcNoteHtml(l.note)}</p>` : ""}
      </details>`;}).join("")}`).join("");
}

function renderProductionNew(){
  if(!currentChef) return renderChefs();
  const st = pc17ChefStatus();
  pc60ListPage({
    kind:"prod", title:"تقرير إنتاج جديد", placeholder:"ابحث عن صنف أو كود",
    handler:"submitProduction", tab:"production",
    extra:`<div id="lastProductionBox"></div>${st.cls==="pending" ? `<button type="button" class="pc60-link" onclick="submitNoProductionToday()">لا يوجد إنتاج اليوم؟ سجّلها</button>` : ""}`
  });
  drawLastProductionForChef();
}

function renderWarehouseRequest(){
  if(!currentChef) return renderChefs();
  pc60ListPage({
    kind:"req", title:"طلب من المستودع", placeholder:"ابحث عن صنف أو كود",
    handler:"submitWarehouseOrder", tab:"request"
  });
}

function drawLastProductionForChef(){
  const box = document.getElementById("lastProductionBox");
  if(!box) return;
  const log = getChefRecentProduction();
  if(!log){ box.innerHTML = ""; return; }
  const remaining = (log.expiresAtMs||0) - Date.now();
  box.innerHTML = `
    <section class="pc60-last">
      <div class="pc60-last-head"><b><i class="fa-solid fa-circle-check"></i> آخر إنتاج مرفوع</b><small>${escapeHtml(log.createdAtText||"")}</small></div>
      <div class="pc60-last-items">${(log.items||[]).map(i=>`<span>${escapeHtml(i.name||"")} <b>${pc60Num(i.qty)} ${escapeHtml(i.unit||"")}</b></span>`).join("")}</div>
      ${log.note ? `<p>${pcNoteHtml(log.note)}</p>` : ""}
      <small>يبقى ظاهراً لـ ${formatRemaining(remaining)}</small>
    </section>`;
}

var PC60_WASTE_REASONS = ["تالف","منتهي الصلاحية","احتراق","سقط / انسكب","خطأ تحضير","زيادة إنتاج","أخرى"];
/* Waste: several items in one entry. Each line keeps its own quantity and reason; the reason chips set
   the reason for every line at once. Saving writes one waste_logs record per line (same batchId), so
   reports and section balances keep reading the same record shape. */
var pc60W = {src:"menu", lines:[], reason:"", custom:""};

function renderWaste(){
  if(!currentChef) return renderChefs();
  pc60W = {src:"menu", lines:[], reason:"", custom:""};
  const today = pc17ChefWasteToday();
  pageLayout("الهدر", `
    ${pc60Bar({title:"الهدر والتالف", sub:`${currentChef.section||""} • ${currentChef.name||""}`, back:"renderChefDashboard(currentChef)",
      trailing:`<span class="pc60-chip ${today.length?"pending":"none"}" id="pc60WasteCount">اليوم ${today.length}</span>`})}
    <section class="pc60-page has-bar has-tabs">
      <section class="pc60-card">
        <div class="pc60-step-label"><i>1</i> اختر الأصناف التالفة <small class="pc122-hint">اضغط على أكثر من صنف</small></div>
        <div id="pc60WSel"></div>
      </section>
      <section class="pc60-card">
        <div class="pc60-step-label"><i>2</i> الكميات <span class="pc122-count" id="pc60WN"></span></div>
        <div id="pc60WLines"></div>
      </section>
      <section class="pc60-card">
        <div class="pc60-step-label"><i>3</i> السبب <small class="pc122-hint">يُطبّق على كل الأصناف، ويمكن تغييره لصنف واحد</small></div>
        <div class="pc60-reasons" id="pc60WReasons"></div>
        <input id="pc60WCustom" class="pc60-custom" type="text" placeholder="اكتب السبب" hidden oninput="pc60W.custom=this.value;pc60WUpdateBar()">
      </section>
      <div class="pc50-section-title"><h2>سُجّل اليوم</h2></div>
      <div id="pc60WToday"></div>
    </section>
    <div class="pc60-actionbar" id="pc60Bar">
      <div class="pc60-sum" id="pc60WSum"></div>
      <button type="button" class="btn btn-danger" onclick="submitWaste()" disabled>تسجيل الهدر</button>
    </div>
    ${pc60Tabs("waste")}
  `,"renderChefDashboard(currentChef)");
  pc60WDrawSel(); pc60WDrawLines(); pc60WDrawReasons(); pc60WDrawToday(); pc60WUpdateBar();
}

function pc60WSource(){
  if(pc60W.src === "menu") return pc17MenuForChef().map(i=>({id:i.id, name:pc17ItemName(i), code:i.code||"", en:pc17ItemEn(i), unit:pc70DefUnit("prod", i)}));
  return [...(warehouseItems||[]).map(i=>({id:i.id, name:i.nameAr||i.name||"", code:i.code||"", en:i.nameEn||"", unit:pc70DefUnit("req", i)})),
          ...pcSemiForSec(currentChef?.section||"").map(i=>({id:i.id, name:pc17ItemName(i), code:i.code||"", en:pc17ItemEn(i), unit:pc70DefUnit("prod", i)}))];
}
function pc60WKey(store, name, code){ return store + "|" + (code || name); }

function pc60WDrawSel(){
  const box = document.getElementById("pc60WSel");
  if(!box) return;
  const keep = document.getElementById("pc60WSearch")?.value || "";
  box.innerHTML = `
    <div class="pc60-seg2">
      <button type="button" class="${pc60W.src==="menu"?"active":""}" onclick="pc60W.src='menu';pc60WDrawSel()">منتج جاهز</button>
      <button type="button" class="${pc60W.src==="raw"?"active":""}" onclick="pc60W.src='raw';pc60WDrawSel()">مادة خام</button>
    </div>
    <label class="pc60-search"><i class="fa-solid fa-magnifying-glass"></i>
      <input id="pc60WSearch" type="search" placeholder="ابحث أو اكتب اسم الصنف" oninput="pc60WDrawList()" autocomplete="off" value="${escapeHtml(keep)}"></label>
    <div id="pc60WList" class="pc60-wlist"></div>`;
  pc60WDrawList();
}

function pc60WDrawList(){
  const box = document.getElementById("pc60WList");
  if(!box) return;
  const q = (document.getElementById("pc60WSearch")?.value||"").trim();
  const ql = q.toLowerCase();
  const store = pc60W.src === "raw" ? "raw" : "prod";
  const on = new Set(pc60W.lines.map(l=>l.key));
  const list = pc60WSource().filter(i=>!ql || [i.name,i.en,i.code].some(v=>String(v||"").toLowerCase().includes(ql)))
    .sort((a,b)=>a.name.localeCompare(b.name,"ar")).slice(0,60);
  let html = list.map(i=>{
    const k = pc60WKey(store, i.name, i.code), sel = on.has(k);
    return `
    <button type="button" class="pc60-pick pc122-pick ${sel?"on":""}" data-name="${escapeHtml(i.name)}" data-code="${escapeHtml(i.code)}" data-unit="${escapeHtml(i.unit||"")}" onclick="pc60WToggle(this.dataset.name,this.dataset.code,this.dataset.unit)">
      <i class="fa-solid ${sel?"fa-square-check":"fa-square"}"></i>
      <span><b>${escapeHtml(i.name)}</b><small>${escapeHtml([i.code,i.en,i.unit].filter(Boolean).join(" • "))}</small></span></button>`;
  }).join("");
  if(q && !list.some(i=>i.name===q)){
    html += `<button type="button" class="pc60-pick manual" data-name="${escapeHtml(q)}" onclick="pc60WToggle(this.dataset.name,'','');document.getElementById('pc60WSearch').value='';pc60WDrawList()"><b>إضافة «${escapeHtml(q)}» كاسم يدوي</b></button>`;
  }
  box.innerHTML = html || pc60Empty("fa-face-meh","اكتب اسم الصنف للبحث");
}

function pc60WToggle(name, code, unit){
  name = String(name||"").trim(); if(!name) return;
  const store = pc60W.src === "raw" ? "raw" : "prod";
  const key = pc60WKey(store, name, code);
  const i = pc60W.lines.findIndex(l=>l.key===key);
  if(i >= 0) pc60W.lines.splice(i, 1);
  else pc60W.lines.push({key, store, name, code:code||"", unit:unit || (store==="raw" ? "كجم" : "حبة"), qty:pc70Init(unit) || 1, reason:"", custom:""});
  try{ navigator.vibrate && navigator.vibrate(5); }catch(e){}
  pc60WDrawList(); pc60WDrawLines(); pc60WUpdateBar();
}

function pc60WDrawLines(){
  const box = document.getElementById("pc60WLines");
  if(!box) return;
  const n = document.getElementById("pc60WN");
  if(n) n.textContent = pc60W.lines.length ? `${pc60W.lines.length} ${pc60W.lines.length===1?"صنف":"أصناف"}` : "";
  if(!pc60W.lines.length){ box.innerHTML = `<p class="pc122-empty">لم تختر أي صنف بعد</p>`; return; }
  const gen = pc60W.reason ? "السبب: "+(pc60W.reason==="أخرى" ? (pc60W.custom||"أخرى") : pc60W.reason) : "اختر السبب";
  box.innerHTML = `<div class="pc122-wrap"><table class="pc122-t pc122-wt">
    <thead><tr><th>الصنف</th><th>الوحدة</th><th>الكمية</th><th aria-label="حذف"></th></tr></thead>
    <tbody>${pc60W.lines.map((l, i)=>`
    <tr class="pc122-r">
      <td class="pc122-name"><b>${escapeHtml(l.name)}</b><small>${l.store==="raw"?"مادة خام":"منتج جاهز"}${l.code?` • ${escapeHtml(l.code)}`:""}</small>
        <select class="pc122-rsel" onchange="pc60WLineReason(${i},this.value)" aria-label="السبب">
          <option value="" ${!l.reason?"selected":""}>${escapeHtml(gen)}</option>
          ${PC60_WASTE_REASONS.map(r=>`<option value="${escapeHtml(r)}" ${l.reason===r?"selected":""}>${escapeHtml(r)}</option>`).join("")}
        </select>
        ${l.reason==="أخرى" ? `<input class="pc60-custom pc122-lcustom" type="text" placeholder="اكتب سبب هذا الصنف" value="${escapeHtml(l.custom||"")}" oninput="pc60W.lines[${i}].custom=this.value;pc60WUpdateBar()">` : ""}</td>
      <td class="pc122-unit">${escapeHtml(l.unit||"")}</td>
      <td class="pc122-qty"><input type="text" inputmode="decimal" placeholder="0" value="${Number(l.qty)?pc60Num(l.qty):""}" onfocus="this.select()" onchange="pc60WSet(${i},String(this.value).replace(',', '.'))" onkeydown="pc122Key(event,this)" aria-label="الكمية"></td>
      <td class="pc122-x"><button type="button" class="pc70-cart-x" onclick="pc60WDel(${i})" aria-label="حذف"><i class="fa-solid fa-xmark"></i></button></td>
    </tr>`).join("")}</tbody></table></div>`;
}

function pc60WDel(i){ pc60W.lines.splice(i, 1); pc60WDrawList(); pc60WDrawLines(); pc60WUpdateBar(); }
function pc60WSet(i, v){
  const l = pc60W.lines[i]; if(!l) return;
  let q = Math.round(Number(String(v).replace(",", "."))*1000)/1000;
  if(!isFinite(q) || q < 0) q = 0;
  l.qty = q; pc60WDrawLines(); pc60WUpdateBar();
}
function pc60WStep(i, d){
  const l = pc60W.lines[i]; if(!l) return;
  pc60WSet(i, Math.max(0, pc70R(Number(l.qty||0) + d*pc70Step(l.unit))));
}
function pc60WLineReason(i, r){
  const l = pc60W.lines[i]; if(!l) return;
  l.reason = r; pc60WDrawLines(); pc60WUpdateBar();
}

function pc60WDrawReasons(){
  const box = document.getElementById("pc60WReasons");
  if(!box) return;
  box.innerHTML = PC60_WASTE_REASONS.map(r=>
    `<button type="button" class="${pc60W.reason===r?"active":""}" onclick="pc60WReason('${r}')">${r}</button>`).join("");
  const custom = document.getElementById("pc60WCustom");
  if(custom) custom.hidden = pc60W.reason !== "أخرى";
}

function pc60WReason(r){
  pc60W.reason = r;
  pc60W.lines.forEach(l=>{ l.reason = ""; l.custom = ""; });   /* the chip applies to every line */
  pc60WDrawReasons(); pc60WDrawLines();
  if(r === "أخرى") setTimeout(()=>document.getElementById("pc60WCustom")?.focus(),30);
  pc60WUpdateBar();
}

function pc60WReasonText(l){
  if(l && l.reason) return l.reason === "أخرى" ? String(l.custom||"").trim() : l.reason;
  return pc60W.reason === "أخرى" ? String(pc60W.custom||"").trim() : pc60W.reason;
}

function pc60WUpdateBar(){
  const sum = document.getElementById("pc60WSum");
  const btn = document.querySelector("#pc60Bar button");
  const L = pc60W.lines;
  const noQty = L.filter(l=>!(Number(l.qty) > 0)).length;
  const noReason = L.filter(l=>!pc60WReasonText(l)).length;
  const ok = L.length && !noQty && !noReason;
  if(sum) sum.innerHTML = !L.length
    ? `<b>اختر الأصناف أولاً</b><small>ثم الكميات والسبب</small>`
    : `<b>${L.length} ${L.length===1?"صنف":"أصناف"}</b><small>${noQty ? `${noQty} بدون كمية` : (noReason ? `${noReason} بدون سبب` : "جاهز للتسجيل")}</small>`;
  if(btn) btn.disabled = !ok || pc60Busy;
}

function pc60WDrawToday(){
  const box = document.getElementById("pc60WToday");
  if(!box) return;
  const list = pc17ChefWasteToday().sort((a,b)=>(getTimeValue(b)||0)-(getTimeValue(a)||0));
  const cnt = document.getElementById("pc60WasteCount");
  if(cnt){ cnt.textContent = `اليوم ${list.length}`; cnt.className = `pc60-chip ${list.length?"pending":"none"}`; }
  box.innerHTML = list.length ? `<div class="pc60-timeline">${list.map(l=>`
      <div class="pc60-tl warn">
        <span class="pc60-tl-icon"><i class="fa-solid fa-trash-can"></i></span>
        <div><b>${escapeHtml(l.productName||"")} × ${pc60Num(l.qty)} ${escapeHtml(l.unit||"")}</b><small>${pcNoteHtml(l.reason||"")}</small></div>
        <time>${pc60Time(l)}</time>
      </div>`).join("")}</div>` : pc60Empty("fa-circle-check","لا يوجد هدر مسجّل اليوم");
}

async function submitWaste(){
  if(!currentChef) return renderChefs();
  if(pc60Busy) return;
  const L = pc60W.lines.filter(l=>String(l.name||"").trim());
  if(!L.length || L.some(l=>!(Number(l.qty) > 0) || !pc60WReasonText(l))){
    showToast("أكمل الكمية والسبب لكل صنف","error");
    return;
  }
  if(L.length > 1){
    const ok = await pcSheet({title:"تأكيد تسجيل الهدر", icon:"fa-trash-can", tone:"warn",
      body:`<div class="pc122-confirm">${L.map(l=>`<div><b>${escapeHtml(l.name)}</b><span>${pc60Num(l.qty)} ${escapeHtml(l.unit||"")} · ${escapeHtml(pc60WReasonText(l))}</span></div>`).join("")}</div>`,
      actions:[{label:`تسجيل ${L.length} أصناف`, kind:"btn-danger", value:true},{label:"رجوع", kind:"btn-light", value:false}]});
    if(!ok) return;
  }
  pc60Busy = true; pc60WUpdateBar();
  try{
    const {db,doc,addDoc,collection,writeBatch,serverTimestamp} = window.firebaseDB;
    const now = Date.now(), batchId = "w" + now.toString(36) + Math.random().toString(36).slice(2,6);
    const recs = L.map(l=>({
      chefName:currentChef.name, chefId:currentChef.id, section:currentChef.section, branchId:currentBranch,
      productName:String(l.name).trim(), store:l.store === "raw" ? "raw" : "prod", itemCode:l.code || "",
      qty:Number(l.qty), unit:l.unit || "", reason:pc60WReasonText(l),
      batchId, batchSize:L.length,
      createdAtText:nowText(), timeMs:now, createdAt:serverTimestamp()
    }));
    if(typeof writeBatch === "function" && recs.length > 1){
      const b = writeBatch(db);
      recs.forEach(r=>b.set(doc(collection(db,"waste_logs")), r));
      await b.commit();
    }else{
      for(const r of recs) await addDoc(collection(db,"waste_logs"), r);
    }
    showToast(L.length > 1 ? `تم تسجيل هدر ${L.length} أصناف` : "تم تسجيل الهدر");
    pc60W = {src:pc60W.src, lines:[], reason:"", custom:""};
    const custom = document.getElementById("pc60WCustom"); if(custom) custom.value = "";
    pc60WDrawSel(); pc60WDrawLines(); pc60WDrawReasons(); pc60WDrawToday();
  }catch(err){
    console.error(err);
    showToast("تعذر تسجيل الهدر، حاول مرة أخرى","error");
  }finally{
    pc60Busy = false; pc60WUpdateBar();
  }
}

var pc60OrderFilter = "all";

function pc60OrderStatusLabel(o){
  if(o.status === "جديد" || !o.status) return "بانتظار المستودع";
  if(o.status === "جاهز" || o.status === "تم الصرف") return "تم التسليم — أكّد الاستلام";
  return o.status;
}

function pc60OrderTone(o){
  if(o.status === "جاهز") return "done";
  if(o.status === "تم الاستلام") return "none";
  return "pending";
}

function pc60SetOrderFilter(f){ pc60OrderFilter = f; pc60DrawOrders(); }

function renderMyOrders(){
  if(!currentChef) return renderChefs();
  pc60OrderFilter = pc60ChefOrders().some(o=>o.status==="جاهز") ? "ready" : "all";
  pageLayout("طلباتي", `
    ${pc60Bar({title:"طلباتي", sub:`${currentChef.section||""} • ${currentChef.name||""}`, back:"renderChefDashboard(currentChef)",
      trailing:`<button type="button" class="pc60-back" onclick="renderWarehouseRequest()" aria-label="طلب جديد"><i class="fa-solid fa-plus"></i></button>`})}
    <section class="pc60-page has-tabs">
      <div class="pc60-tools"><div class="pc60-chips" id="pc60OrderChips"></div></div>
      <div id="pc60Orders"></div>
    </section>
    ${pc60Tabs("orders")}
  `,"renderChefDashboard(currentChef)");
  pc60DrawOrders();
}

var pc60SeenStatus = null;
function pc60CheckReady(){
  if(!currentChef || !document.querySelector(".pc60-tabs")){ pc60SeenStatus = null; return; }
  const now = {};
  pc60ChefOrders().forEach(o=>{ now[o.id] = o.status; });
  if(pc60SeenStatus){
    Object.keys(now).forEach(id=>{
      if(now[id] === "جاهز" && pc60SeenStatus[id] && pc60SeenStatus[id] !== "جاهز"){
        const o = warehouseOrders.find(x=>x.id===id);
        showToast(`📦 طلبك #${o?.orderId||""} جاهز للاستلام`,"warn");
        try{ navigator.vibrate && navigator.vibrate([140,60,140]); }catch(e){}
      }
    });
  }
  pc60SeenStatus = now;
}

function pc60LiveRefresh(){
  try{
    if(typeof pc61LiveHome === "function") pc61LiveHome();
    pc60CheckReady();
    if(document.getElementById("pc60Orders")) pc60DrawOrders();
    const dash = document.getElementById("pc60DashBody");
    if(dash && currentChef) dash.innerHTML = pc60DashBody(currentChef);
    if(document.getElementById("pc60WToday")) pc60WDrawToday();
    pc93Live();
    pc60RefreshTabBadges();
  }catch(e){}
}

function pc61Stats(){
  const c = pc43Counts();
  let cs = {total:0, done:0, missing:0}, os = {total:0, done:0, missing:0};
  try{ cs = pc27CleaningStats(); }catch(e){}
  try{ os = pc27OperationStats(); }catch(e){}
  const chefTotal = (chefs||[]).length;
  const chefDone = Math.max(0, chefTotal - (c.pending||0));
  const total = chefTotal + cs.total + os.total;
  const done = chefDone + cs.done + os.done;
  let waste = 0;
  try{ waste = pc32Today(wasteLogs||[]).length; }catch(e){}
  return {
    prodQty:c.prodQty||0, newWh:c.newWh||0, pending:c.pending||0,
    cs, os, chefTotal, chefDone, total, done,
    pct: total ? Math.round(done*100/total) : null,
    waste, notify: pc43NotificationsCount()
  };
}

function pc61Ring(pct){
  const r = 30, C = 2*Math.PI*r;
  const off = pct === null ? C : C*(1 - pct/100);
  return `
    <svg viewBox="0 0 72 72" width="72" height="72" aria-hidden="true">
      <circle cx="36" cy="36" r="${r}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="7"/>
      <circle cx="36" cy="36" r="${r}" fill="none" stroke="#B7E07E" stroke-width="7" stroke-linecap="round"
        stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 36 36)"/>
    </svg>
    <b>${pct === null ? "—" : pct + "%"}</b>`;
}

function pc61Card(icon,title,sub,fn,badge="",tone=""){
  return `
    <button type="button" class="pc50-card ${tone}" onclick="${fn}">
      <div class="pc50-icon"><i class="fa-solid ${icon}"></i></div>
      <b>${escapeHtml(title)}</b>
      <span>${sub}</span>
      ${badge ? `<em>${badge}</em>` : ""}
    </button>`;
}

var pc61Sig = "";

function renderHome(){
  if(typeof ensureUxStyle === "function") ensureUxStyle();
  currentBackFn = "renderHome()";
  currentChef = null;
  app.innerHTML = `
    <main class="app pc43-home pc50-home pc61-home">${pc61HomeHtml()}</main>
    ${typeof pc18BottomNav === "function" ? pc18BottomNav("home") : ""}`;
  pc61Sig = JSON.stringify(pc61Stats()) + pcViewMode("home");
}

window.addEventListener("online", ()=>{ const el = document.getElementById("pc61Net"); if(el) el.className="pc61-dot on"; });
window.addEventListener("offline", ()=>{ const el = document.getElementById("pc61Net"); if(el) el.className="pc61-dot off"; });

var pc72Deferred = null;
var pc72Installed = false;

function pc72IsStandalone(){
  try{ return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true; }catch(e){ return false; }
}
function pc72IsIOS(){
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function pc72Dismissed(){
  try{ return Date.now() - Number(localStorage.getItem("pc72Dismiss")||0) < 7*24*60*60*1000; }catch(e){ return false; }
}
function pc72CanOffer(){
  if(pc72IsStandalone() || pc72Installed || pc72Dismissed()) return false;
  return !!pc72Deferred || pc72IsIOS();
}
function pc72InstallCard(){
  if(!pc72CanOffer()) return '<div id="pc72Install"></div>';
  return `<div id="pc72Install"><section class="pc72-install">
    <img src="assets/icon-192.png" alt="" width="48" height="48">
    <div><b>ثبّت التطبيق على جوالك</b><small>فتح أسرع وبدون شريط المتصفح</small></div>
    <button type="button" class="btn btn-main" onclick="pc72Install()">تثبيت</button>
    <button type="button" class="pc72-x" onclick="pc72Dismiss()" aria-label="إخفاء"><i class="fa-solid fa-xmark"></i></button>
  </section></div>`;
}
function pc72Redraw(){
  const el = document.getElementById("pc72Install");
  if(el) el.outerHTML = pc72InstallCard();
}
function pc72Dismiss(){
  try{ localStorage.setItem("pc72Dismiss", String(Date.now())); }catch(e){}
  pc72Redraw();
}
async function pc72Install(){
  if(pc72Deferred){
    try{
      pc72Deferred.prompt();
      const r = await pc72Deferred.userChoice;
      if(r && r.outcome === "accepted") pc72Installed = true;
    }catch(e){}
    pc72Deferred = null;
    pc72Redraw();
    return;
  }
  if(pc72IsIOS()){
    pcSheet({
      title:"التثبيت على الآيفون", icon:"fa-mobile-screen",
      body:`<ol class="pc72-steps">
        <li>افتح الموقع في متصفح <b>Safari</b></li>
        <li>اضغط زر المشاركة <i class="fa-solid fa-arrow-up-from-bracket"></i> أسفل الشاشة</li>
        <li>اختر <b>إضافة إلى الشاشة الرئيسية</b></li>
        <li>اضغط <b>إضافة</b></li></ol>`,
      actions:[{label:"فهمت", kind:"btn-main", value:"ok"}]
    });
    return;
  }
  showToast("افتح قائمة المتصفح واختر «تثبيت التطبيق»","warn");
}

window.addEventListener("beforeinstallprompt", e=>{ e.preventDefault(); pc72Deferred = e; pc72Redraw(); });
window.addEventListener("appinstalled", ()=>{ pc72Installed = true; pc72Deferred = null; pc72Redraw(); showToast("تم تثبيت التطبيق"); });

function pc72UpdateBanner(reg){
  if(document.getElementById("pc72Update")) return;
  const d = document.createElement("div");
  d.id = "pc72Update"; d.className = "pc72-update";
  d.innerHTML = '<span><i class="fa-solid fa-arrow-rotate-right"></i> يتوفر تحديث جديد</span><button type="button">تحديث</button>';
  d.querySelector("button").onclick = ()=>{ try{ reg.waiting && reg.waiting.postMessage("skipWaiting"); }catch(e){} setTimeout(()=>location.reload(),250); };
  document.body.appendChild(d);
}
if("serviceWorker" in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener("load", ()=>{
    navigator.serviceWorker.register("sw.js").then(reg=>{
      if(reg.waiting && navigator.serviceWorker.controller) pc72UpdateBanner(reg);
      reg.addEventListener("updatefound", ()=>{
        const w = reg.installing;
        if(w) w.addEventListener("statechange", ()=>{ if(w.state === "installed" && navigator.serviceWorker.controller) pc72UpdateBanner(reg); });
      });
    }).catch(()=>{});
  });
}

function pc73Step(o){
  if(o.status === "تم الاستلام") return 3;
  if(o.status === "جاهز") return 2;
  return 1;
}
function pc73Tracker(o){
  const labels = ["أُرسل","قيد التجهيز","جاهز","تم الاستلام"];
  const cur = pc73Step(o);
  return `<div class="pc73-track">${labels.map((l,i)=>`<span class="${i<cur?"done":(i===cur?"cur":"")}"><i></i><em>${l}</em></span>`).join("")}</div>`;
}
function pc73DayLabel(o){
  const t = Number(o.createdAtMs || (typeof getTimeValue==="function" ? getTimeValue(o) : 0) || 0);
  if(!t) return "أقدم";
  const d = new Date(t), n = new Date();
  const k = x=>x.getFullYear()*10000+x.getMonth()*100+x.getDate();
  const y = new Date(n); y.setDate(n.getDate()-1);
  if(k(d)===k(n)) return "اليوم";
  if(k(d)===k(y)) return "أمس";
  return d.toLocaleDateString("ar",{weekday:"long",day:"numeric",month:"long"});
}
function pc60OrderCard(o){
  const items = o.items || [];
  const partial = (o.issueStatus === "صرف جزئي" || o.issueStatus === "لم يصرف") && o.status !== "جديد";
  const names = items.slice(0,2).map(i=>i.name).filter(Boolean).join("، ");
  const more = items.length > 2 ? ` +${items.length-2}` : "";
  return `
    <article class="pc60-order pc73-card ${o.status==="جاهز"?"ready":""}" onclick="renderOrder('${escapeHtml(o.id)}','chef')">
      <header>
        <div><b>طلب #${escapeHtml(o.orderId||"")}</b><small>${escapeHtml(o.createdAtText||"")}</small></div>
        <span class="pc60-chip ${pc60OrderTone(o)}">${pc60OrderStatusLabel(o)}</span>
      </header>
      ${pc73Tracker(o)}
      <p class="pc73-sum">${items.length} ${items.length===1?"صنف":"أصناف"}: ${escapeHtml(names)}${more}</p>
      ${partial ? `<p class="pc60-order-warn">${escapeHtml(o.issueStatus)}</p>` : ""}
      ${o.status==="جاهز" ? `<button type="button" class="btn btn-main pc60-wide" onclick="event.stopPropagation();renderOrder('${escapeHtml(o.id)}','chef')">تأكيد الاستلام</button>` : ""}
    </article>`;
}
function pc73Details(id){
  const o = warehouseOrders.find(x=>x.id===id); if(!o) return;
  const rows = (o.items||[]).map(i=>{
    const issued = (i.issuedQty===undefined||i.issuedQty===null) ? null : Number(i.issuedQty);
    const diff = issued!==null && issued!==Number(i.qty);
    return `<div class="pc73-row ${diff?"diff":""}"><span>${escapeHtml(i.name||"")}</span><b>${issued===null?`${pc60Num(i.qty)} ${escapeHtml(i.unit||"")}`:`${pc60Num(issued)} من ${pc60Num(i.qty)} ${escapeHtml(i.unit||"")}`}</b></div>`;
  }).join("");
  pcSheet({
    title:`طلب #${o.orderId||""}`, icon:"fa-clipboard-list",
    body:`${pc73Tracker(o)}<div class="pc73-list">${rows}</div>${o.note?`<p class="pc60-order-note">${pcNoteHtml(o.note)}</p>`:""}<small class="pc73-time">${escapeHtml(o.createdAtText||"")}</small>`,
    actions:[{label:"إغلاق", kind:"btn-light", value:"x"}]
  });
}
function pc60DrawOrders(){
  const box = document.getElementById("pc60Orders");
  const chips = document.getElementById("pc60OrderChips");
  if(!box) return;
  const all = pc60ChefOrders();
  const groups = {all, ready:all.filter(o=>o.status==="جاهز"), wait:all.filter(o=>o.status==="جديد"||!o.status), done:all.filter(o=>o.status==="تم الاستلام")};
  if(chips) chips.innerHTML = [["all","الكل"],["ready","جاهز"],["wait","قيد المعالجة"],["done","مستلمة"]].map(c=>
    `<button type="button" class="pc60-fchip ${pc60OrderFilter===c[0]?"active":""}" onclick="pc60SetOrderFilter('${c[0]}')">${c[1]} ${groups[c[0]].length?`(${groups[c[0]].length})`:""}</button>`).join("");
  const list = groups[pc60OrderFilter] || all;
  if(!list.length){ box.innerHTML = pc60Empty("fa-clipboard","لا توجد طلبات في هذا التصنيف"); return; }
  const by = {}, order = [];
  list.forEach(o=>{ const k = pc73DayLabel(o); if(!by[k]){ by[k]=[]; order.push(k); } by[k].push(o); });
  box.innerHTML = order.map(k=>`<div class="pc60-group">${escapeHtml(k)}</div>${by[k].map(pc60OrderCard).join("")}`).join("");
}

var pc74Range = {prod:7, waste:7};
var pc74Lim = {prod:40, waste:40};
var pc19Lim = 30;
var pc74Section = {prod:"all", waste:"all"}, pc74Branch = {prod:"all", waste:"all"}, pc19Branch = "all";

function pc74Filter(kind){
  const src = kind === "prod" ? (productionLogs||[]) : (wasteLogs||[]);
  const days = pc74Range[kind], sec = pc74Section[kind];
  const from = days ? Date.now() - days*86400000 : 0;
  return sortNewest(src.filter(l=>(!days || (getTimeValue(l)||0) >= from) && (sec==="all" || l.section===sec) && (pc74Branch[kind]==="all" || pcBranchOf(l)===pc74Branch[kind]) && !l.noProduction));
}
function pc74Lines(kind,logs){
  const out = [];
  logs.forEach(l=>{
    const br = pcBranchName(pcBranchOf(l));
    if(kind === "prod") (l.items||[]).forEach(i=>out.push({branch:br, name:i.name||"", qty:Number(i.qty||0), unit:i.unit||"", section:l.section||"", chef:l.chefName||"", when:l.createdAtText||"", note:l.note||"", reason:""}));
    else out.push({branch:br, name:l.productName||"", qty:Number(l.qty||0), unit:l.unit||"", section:l.section||"", chef:l.chefName||"", when:l.createdAtText||"", note:"", reason:l.reason||""});
  });
  return out;
}
function pc74Totals(lines){
  const t = {};
  lines.forEach(x=>{ t[x.unit||"—"] = (t[x.unit||"—"]||0) + x.qty; });
  return Object.keys(t).map(u=>`${pc60Num(pc70R(t[u]))} ${u==="—"?"":u}`).join(" + ") || "0";
}
function pc74Top(lines,keyFn,n=5){
  const m = {};
  lines.forEach(x=>{ const k = keyFn(x)||"—"; m[k] = (m[k]||0)+1; });
  const rows = Object.keys(m).map(k=>({k,n:m[k]})).sort((a,b)=>b.n-a.n).slice(0,n);
  const max = rows.length ? rows[0].n : 1;
  return rows.map(r=>`<div class="pc74-bar"><span>${escapeHtml(r.k)}</span><div><i style="width:${Math.round(r.n/max*100)}%"></i></div><b>${r.n}</b></div>`).join("");
}
function pc74SetRange(kind,v){ pc74Range[kind] = v; pc74Lim[kind] = 40; kind==="prod" ? drawProductionAdmin() : drawWasteAdmin(); }
function pc74SetBranch(kind,v){ pc74Branch[kind] = v; kind==="prod" ? drawProductionAdmin() : drawWasteAdmin(); }
function pc74SetSection(kind,v){ pc74Section[kind] = v; kind==="prod" ? drawProductionAdmin() : drawWasteAdmin(); }

function pc74Export(kind){
  const lines = pc74Lines(kind,pc74Filter(kind));
  if(!lines.length){ showToast("لا توجد بيانات للتصدير","warn"); return; }
  const head = kind==="prod" ? ["الفرع","القسم","الشيف","الصنف","الكمية","الوحدة","الوقت","ملاحظة"] : ["الفرع","القسم","الشيف","الصنف","الكمية","الوحدة","السبب","الوقت"];
  const rows = [head, ...lines.map(x=>kind==="prod" ? [x.branch,x.section,x.chef,x.name,x.qty,x.unit,x.when,x.note] : [x.branch,x.section,x.chef,x.name,x.qty,x.unit,x.reason,x.when])];
  downloadTextFile(`${kind==="prod"?"production":"waste"}-${new Date().toISOString().slice(0,10)}.csv`, "﻿"+rows.map(r=>r.map(csvEscape).join(",")).join("\n"));
}

function pc74Page(kind){
  const isProd = kind === "prod";
  const logs = pc74Filter(kind);
  const lines = pc74Lines(kind,logs);
  const src = isProd ? (productionLogs||[]) : (wasteLogs||[]);
  const sections = [...new Set(src.map(l=>l.section).filter(Boolean))];
  const ranges = [[1,"اليوم"],[7,"7 أيام"],[30,"30 يوم"],[0,"الكل"]];
  const chefs = new Set(logs.map(l=>l.chefName)).size;
  const mode = isProd ? "production" : "waste";
  const logTable = "production_logs";
  return `
    <section class="pc74-head">
      ${pcBranchChips(pc74Branch[kind],`pc74SetBranch.bind(null,'${kind}')`)}
      <div class="pc60-chips">${ranges.map(r=>`<button type="button" class="pc60-fchip ${pc74Range[kind]===r[0]?"active":""}" onclick="pc74SetRange('${kind}',${r[0]})">${r[1]}</button>`).join("")}</div>
      ${sections.length>1 ? `<div class="pc60-chips"><button type="button" class="pc60-fchip ${pc74Section[kind]==="all"?"active":""}" onclick="pc74SetSection('${kind}','all')">كل الأقسام</button>${sections.map(s=>`<button type="button" class="pc60-fchip ${pc74Section[kind]===s?"active":""}" data-s="${escapeHtml(s)}" onclick="pc74SetSection('${kind}',this.dataset.s)">${escapeHtml(s)}</button>`).join("")}</div>` : ""}
    </section>
    <section class="pc74-kpis">
      <div><b>${logs.length}</b><span>${isProd?"عملية رفع":"عملية هدر"}</span></div>
      <div><b>${lines.length}</b><span>${isProd?"سطر إنتاج":"صنف"}</span></div>
      <div><b>${chefs}</b><span>شيف</span></div>
    </section>
    <section class="pc74-total"><span>${isProd?"إجمالي الإنتاج":"إجمالي الهدر"}</span><b>${pc74Totals(lines)}</b></section>
    ${lines.length ? `
    <section class="pc74-card"><h4>${isProd?"الأكثر إنتاجاً":"الأكثر هدراً"}</h4>${pc74Top(lines,x=>x.name)}</section>
    <section class="pc74-card"><h4>${isProd?"حسب القسم":"أسباب الهدر"}</h4>${pc74Top(lines,x=>isProd?x.section:x.reason)}</section>` : ""}
    <div class="pc74-actions">
      <button class="btn btn-main" onclick="pc74Export('${kind}')"><i class="fa-solid fa-file-excel"></i> تصدير Excel</button>
      <button class="btn btn-light" onclick="printReport('${isProd?"production":"waste"}')"><i class="fa-solid fa-print"></i> طباعة</button>
      <button class="btn btn-light danger-btn" onclick="deleteAllPrinted('${isProd?"production_logs":"waste_logs"}','${isProd?"renderAdminProduction":"renderAdminWaste"}')"><i class="fa-solid fa-trash"></i> حذف المطبوع</button>
    </div>
    ${logs.length ? logs.slice(0,pc74Lim[kind]).map(log=>`
      <details class="pc74-log">
        <summary>
          <div><b>${escapeHtml(log.section||"")} · ${escapeHtml(log.chefName||"")}</b><small>${escapeHtml(log.createdAtText||"")}</small>${pcBranchTag(log)}</div>
          <em>${isProd ? `${(log.items||[]).length} أصناف` : `${pc60Num(log.qty)} ${escapeHtml(log.unit||"")}`}</em>
          ${log.printed ? `<span class="pc60-chip none">مطبوع</span>` : ""}
        </summary>
        <div class="pc74-body">
          ${isProd ? (log.items||[]).map(i=>`<div class="pc73-row"><span>${escapeHtml(i.name||"")}</span><b>${pc60Num(i.qty)} ${escapeHtml(i.unit||"")}</b></div>`).join("")
                   : `<div class="pc73-row"><span>${escapeHtml(log.productName||"")}</span><b>${pc60Num(log.qty)} ${escapeHtml(log.unit||"")}</b></div><p class="pc60-order-note">السبب: ${pcNoteHtml(log.reason||"")}</p>`}
          ${log.note ? `<p class="pc60-order-note">${pcNoteHtml(log.note)}</p>` : ""}
          ${adminActionMenu(isProd?'production_logs':'waste_logs',log.id,isProd?`printProductionLog('${log.id}')`:`printWasteLog('${log.id}')`,!!log.printed,isProd?'renderAdminProduction':'renderAdminWaste')}
        </div>
      </details>`).join("") + (logs.length>pc74Lim[kind] ? `<button type="button" class="pc60-more-btn" onclick="pc74Lim['${kind}']+=60;${kind==="prod"?"drawProductionAdmin":"drawWasteAdmin"}()">عرض المزيد (${logs.length-pc74Lim[kind]})</button>` : "") : pc60Empty("fa-chart-simple","لا توجد بيانات في هذه الفترة")}`;
}
function drawProductionAdmin(){ const b=document.getElementById("productionAdminBox"); if(b) b.innerHTML = pc74Page("prod"); }
function drawWasteAdmin(){ const b=document.getElementById("wasteAdminBox"); if(b) b.innerHTML = pc74Page("waste"); }

function pc75Kind(kind){
  return kind === "wh"
    ? {col:"warehouse_items", list:()=>warehouseItems, redraw:drawWarehouseItems, label:"أصناف المستودع"}
    : {col:"menu_items", list:()=>menuItems, redraw:drawMenuItems, label:"أصناف المنيو والإنتاج"};
}

function drawWarehouseItems(){
  const box = document.getElementById("warehouseItemsContainer"); if(!box) return;
  const q = (document.getElementById("warehouseSearch")?.value||"").trim().toLowerCase();
  const list = pcWhSearch(q, pcItemFilter("wh", sortNewest(warehouseItems)));
  const bar = document.getElementById("pc117BarWh"); if(bar) bar.innerHTML = pcItemBar("wh");
  if(!list.length){ box.innerHTML = `<div class="placeholder">${q?"لا توجد نتائج":"لا توجد أصناف"}</div>`; return; }
  box.innerHTML = `<div class="pc75-count">${list.length} صنف</div><table class="premium-table"><thead><tr><th>الكود</th><th>العربي</th><th>English</th><th>الوحدة</th><th>التصنيف</th><th>المتوفر</th><th>الأقسام</th><th>إجراء</th></tr></thead><tbody>${list.slice(0,pc75Lim.wh).map(i=>`<tr><td>${escapeHtml(itemCode(i)||"-")}</td><td><b>${escapeHtml(itemDisplayName(i))}</b>${pc90Unavailable(i)?`<span class="pc90-tag">غير متوفر</span>`:""}${i.fg?`<span class="pc134-tag fg" title="${escapeHtml((i.fgSecs||[]).join("، "))}">منتج تام</span>`:""}${i.asRaw?`<span class="pc134-tag raw" title="${escapeHtml((i.rawSecs||[]).join("، ")||"كل الأقسام")}">خام لقسم آخر</span>`:""}</td><td>${escapeHtml(itemDisplayEn(i)||"-")}</td><td>${escapeHtml(i.unit||"")}</td><td>${escapeHtml(i.category||"-")}</td><td>${pc86Stock(i)===null?"-":`<b>${pc60Num(pc86Stock(i))}</b>`}</td>${pcItemSecCell("wh", i)}<button class="mini-light" onclick="pc75Edit('wh','${i.id}')">تعديل</button><button class="mini-danger" onclick="pc75Delete('wh','${i.id}')">حذف</button></td></tr>`).join("")}</tbody></table>${list.length>pc75Lim.wh?`<button type="button" class="pc60-more-btn" onclick="pc75Lim.wh+=100;drawWarehouseItems()">عرض المزيد (${list.length-pc75Lim.wh})</button>`:""}`;
}

function drawMenuItems(){
  const box = document.getElementById("menuItemsContainer"); if(!box) return;
  const q = (document.getElementById("menuSearch")?.value||"").trim().toLowerCase();
  const list = pcItemFilter("menu", sortNewest(menuItems)).filter(i=>!q || [i.nameAr,i.nameEn,i.code,i.section].some(v=>String(v||"").toLowerCase().includes(q)));
  const bar = document.getElementById("pc117BarMenu"); if(bar) bar.innerHTML = pcItemBar("menu");
  if(!list.length){ box.innerHTML = `<div class="placeholder">${q?"لا توجد نتائج":"لا توجد أصناف إنتاج"}</div>`; return; }
  box.innerHTML = `<div class="pc75-count">${list.length} صنف</div><table class="premium-table"><thead><tr><th>الكود</th><th>العربي</th><th>English</th><th>الوحدة</th><th>الأقسام</th><th>إجراء</th></tr></thead><tbody>${list.slice(0,pc75Lim.menu).map(i=>`<tr><td>${escapeHtml(i.code||"-")}</td><td><b>${escapeHtml(i.nameAr||"")}</b></td><td>${escapeHtml(i.nameEn||"-")}</td><td>${escapeHtml(i.unit||"حبة")}</td>${pcItemSecCell("menu", i)}<button class="mini-light" onclick="pc75Edit('menu','${i.id}')">تعديل</button><button class="mini-danger" onclick="pc75Delete('menu','${i.id}')">حذف</button></td></tr>`).join("")}</tbody></table>${list.length>pc75Lim.menu?`<button type="button" class="pc60-more-btn" onclick="pc75Lim.menu+=100;drawMenuItems()">عرض المزيد (${list.length-pc75Lim.menu})</button>`:""}`;
}

async function pc75Delete(kind,id,fromEdit){
  const k = pc75Kind(kind);
  const it = k.list().find(x=>x.id===id);
  const name = it ? (it.nameAr||it.name||"") : "";
  if(!await pcConfirm(`سيتم حذف «${name}» نهائياً.`, {danger:true, title:"حذف صنف", okText:"نعم، احذف"})) return;
  try{ await deleteDocByPath(k.col,id); pcItemSecWrite(kind,id,new Set()).catch(e=>console.error(e)); showToast("تم الحذف"); if(fromEdit) openSettingsTab(kind==="wh"?"warehouse":"menu"); }
  catch(e){ console.error(e); showToast("تعذر الحذف","error"); }
}

function pc90Unavailable(w){
  if(!w) return false;
  const st = pc86Stock(w);
  return w.unavailable === true || (st !== null && st <= 0);
}
function pc75Edit(kind,id){
  if(kind === "wh") pcWhRemember();
  const k = pc75Kind(kind);
  const it = k.list().find(x=>x.id===id); if(!it) return;
  const isWh = kind === "wh";
  const curUnit = pc70Unit(it.unit) || "";
  const unitOpts = Object.keys(PC70_UNITS);
  const stock = pc86Stock(it);
  const back = `openSettingsTab('${isWh?"warehouse":"menu"}')`;
  pageLayout("تعديل الصنف", `
    ${pc60Bar({title:"تعديل الصنف", sub:escapeHtml(it.nameAr||it.name||""), back})}
    <section class="pc60-page has-bar pc90-edit">
      <div class="pc60-card">
        <label>الكود</label><input id="pc75Code" value="${escapeHtml(it.code||"")}">
        <label>الاسم بالعربي</label><input id="pc75Ar" value="${escapeHtml(it.nameAr||it.name||"")}">
        <label>الاسم بالإنجليزي</label><input id="pc75En" dir="ltr" value="${escapeHtml(it.nameEn||(window.PC_ITEMS_I18N||{})[String(it.nameAr||it.name||"").trim()]?.[0]||"")}">
        <label>الاسم بالأوردو</label><input id="pc75Ur" lang="ur" value="${escapeHtml(it.nameUr||(window.PC_ITEMS_I18N||{})[String(it.nameAr||it.name||"").trim()]?.[1]||"")}">
        <label>الاسم بالبنغالي</label><input id="pc75Bn" lang="bn" dir="ltr" value="${escapeHtml(it.nameBn||(window.PC_ITEMS_I18N||{})[String(it.nameAr||it.name||"").trim()]?.[2]||"")}">
      </div>
      ${isWh ? `
      <div class="pc60-card">
        <label>الوحدة</label>
        <select id="pc75Unit">${unitOpts.includes(curUnit)||!curUnit ? "" : `<option selected>${escapeHtml(curUnit)}</option>`}${unitOpts.map(u=>`<option ${u===curUnit?"selected":""}>${u}</option>`).join("")}</select>
        <label>التصنيف</label>
        ${pcCatSelect("pc75Cat", it.category||"", pc70Category("req", it))}
      </div>
      <div class="pc60-card">
        <label>الكمية المتاحة <small>(فارغ = بدون تتبع)</small></label>
        <input id="pc75Stock" type="number" min="0" step="any" inputmode="decimal" value="${stock===null?"":stock}">
        <label class="pc90-switch"><input id="pc75Unavail" type="checkbox" ${it.unavailable===true?"checked":""}>
          <span><b>غير متوفر حالياً</b><small>يظهر لمسؤول المستودع في قائمة الطلبات</small></span></label>
      </div>
      <div class="pc60-card pc131-card">
        <label class="pc131-chk"><input type="checkbox" id="pc134Fg" ${it.fg?"checked":""} onchange="document.getElementById('pc134FgBox').hidden=!this.checked">
          <span><b>منتج تام</b><small>يظهر في تسجيل الإنتاج والهدر وجرد مستودع التام للأقسام المختارة</small></span></label>
        <div id="pc134FgBox" ${it.fg?"":"hidden"}>
          <p class="pc85-hint">الأقسام التي تنتجه</p>${pcItemSecChecks("pc134FgK", Array.isArray(it.fgSecs) ? it.fgSecs : [])}
          ${pc127BomCard(it)}
        </div>
        <label class="pc131-chk"><input type="checkbox" id="pc134Raw" ${it.asRaw?"checked":""} onchange="document.getElementById('pc134RawBox').hidden=!this.checked">
          <span><b>مادة خام لقسم آخر</b><small>يظهر في مستودع الخام ومكونات الأصناف للأقسام المختارة، ويُحوَّل إليها من مستودع التام للقسم المنتج</small></span></label>
        <div id="pc134RawBox" ${it.asRaw?"":"hidden"}><p class="pc85-hint">الأقسام التي تستخدمه كخام (بدون اختيار = كل الأقسام)</p>${pcItemSecChecks("pc134RawK", Array.isArray(it.rawSecs) ? it.rawSecs : [])}</div>
      </div>` : `
      <div class="pc60-card">
        <label>الوحدة <small>(تظهر بها في الإنتاج والهدر)</small></label>
        <select id="pc75Unit">${unitOpts.includes(curUnit)||!curUnit ? "" : `<option selected>${escapeHtml(curUnit)}</option>`}${unitOpts.map(u=>`<option ${u===(curUnit||"حبة")?"selected":""}>${u}</option>`).join("")}</select>
      </div>
      ${pc127BomCard(it)}
      <div class="pc60-card pc131-card">
        <label class="pc131-chk"><input type="checkbox" id="pc131AsRaw" ${it.asRaw?"checked":""} onchange="document.getElementById('pc131Secs').hidden=!this.checked"> <span><b>يُستخدم كمادة خام في أقسام أخرى</b><small>نصف مصنّع: يظهر في مستودع الخام ومكونات الأصناف، ويُحوَّل من مستودع إنتاج القسم المنتج إلى مستودع خام القسم المستخدم</small></span></label>
        <div id="pc131Secs" ${it.asRaw?"":"hidden"}><p class="pc85-hint">الأقسام التي تستخدمه كخام (بدون اختيار = كل الأقسام)</p>${pcItemSecChecks("pc131RawK", Array.isArray(it.rawSecs) ? it.rawSecs : [])}</div>
      </div>`}
      <div class="pc60-card">
        <label>${isWh ? `أقسام تطلبه من المستودع <small>(الطلب ومستودع الخام والجرد والصرف)</small>` : `الأقسام التي يظهر فيها الصنف <small>(الطلب والإنتاج والجرد والصرف)</small>`}</label>
        ${pcItemSecChecks("pc75SecK", pcItemSecs(kind, id))}
      </div>
      <button type="button" class="pc90-del" onclick="pc75Delete('${kind}','${id}',true)"><i class="fa-solid fa-trash"></i> حذف الصنف</button>
    </section>
    <div class="pc60-actionbar">
      <button type="button" class="btn btn-light" onclick="${back}">إلغاء</button>
      <button type="button" class="btn btn-main" onclick="pc75Save('${kind}','${id}')">حفظ التعديل</button>
    </div>`, back);
}

async function pc75Save(kind,id){
  const k = pc75Kind(kind);
  const g = i=>document.getElementById(i);
  const isWh = kind === "wh";
  const v = {code:g("pc75Code").value.trim(), ar:g("pc75Ar").value.trim(), en:g("pc75En").value.trim(), ur:(g("pc75Ur")?.value||"").trim(), bn:(g("pc75Bn")?.value||"").trim()};
  if(!v.ar && !v.en){ showToast("اكتب اسم الصنف","error"); return; }
  if(v.code && k.list().some(x=>x.id!==id && String(x.code||"")===v.code)){ showToast("كود الصنف مستخدم","error"); return; }
  const it = k.list().find(x=>x.id===id) || {};
  let data;
  if(isWh){
    const st = g("pc75Stock").value.trim();
    data = {name:v.ar||v.en, nameAr:v.ar||v.en, nameEn:v.en, nameUr:v.ur, nameBn:v.bn, code:v.code, unit:g("pc75Unit").value||it.unit||"",
            category:pcCatRead("pc75Cat"), stockQty:(st!=="" && isFinite(Number(st))) ? Number(st) : null,
            unavailable:g("pc75Unavail").checked};
    const fg = !!g("pc134Fg")?.checked, raw = !!g("pc134Raw")?.checked;
    const fgSecs = fg ? [...pcItemSecRead("pc134FgK")] : [];
    if(fg && !fgSecs.length){ showToast("اختر القسم الذي ينتج هذا المنتج التام","error"); return; }
    Object.assign(data, {fg, fgSecs, asRaw:raw, rawSecs:raw ? [...pcItemSecRead("pc134RawK")] : []});
    if(fg){ const bom = pc127BomRead(); if(bom.error){ showToast(bom.error,"error"); return; } Object.assign(data, {bom:bom.lines, bomUpdatedAtMs:Date.now()}); }
  }else{
    const bom = pc127BomRead();
    if(bom.error){ showToast(bom.error,"error"); return; }
    data = {nameAr:v.ar||v.en, nameEn:v.en, nameUr:v.ur, nameBn:v.bn, code:v.code, unit:g("pc75Unit").value||"حبة", section:[...pcItemSecRead("pc75SecK")][0] || "", bom:bom.lines, bomUpdatedAtMs:Date.now(),
      asRaw:!!document.getElementById("pc131AsRaw")?.checked, rawSecs:document.getElementById("pc131AsRaw")?.checked ? [...pcItemSecRead("pc131RawK")] : []};
  }
  try{
    const {db,doc,updateDoc} = window.firebaseDB;
    const secs = pcItemSecRead("pc75SecK");
    await updateDoc(doc(db,k.col,id),data);
    await pcItemSecWrite(kind, id, secs);
    showToast(`تم حفظ التعديل — ${secs.size ? `${secs.size} ${secs.size===1?"قسم":"أقسام"}` : "غير مربوط بقسم"}`);
    openSettingsTab(isWh?"warehouse":"menu");
  }catch(e){ console.error(e); showToast("تعذر الحفظ","error"); }
}

async function pc75DeleteAll(kind){
  const k = pc75Kind(kind);
  const list = [...k.list()];
  if(!list.length){ showToast("لا توجد أصناف للحذف","warn"); return; }
  if(!await pcConfirm(`سيتم حذف جميع ${k.label} (${list.length} صنف) نهائياً ولا يمكن التراجع. يُنصح بتصدير نسخة Excel أولاً.`, {danger:true, title:"حذف الكل", okText:"نعم، احذف الكل"})) return;
  const word = await pcSheet({
    title:"تأكيد أخير", icon:"fa-triangle-exclamation", tone:"danger",
    body:`<p>اكتب كلمة <b>حذف</b> للتأكيد</p><input id="pc75Word" class="pc60-custom" placeholder="حذف">`,
    actions:[{label:"حذف نهائي", kind:"btn-danger", value:h=>h.querySelector("#pc75Word").value.trim()},{label:"إلغاء", kind:"btn-light", value:null}]
  });
  if(word !== "حذف"){ if(word !== null) showToast("لم يتم الحذف: الكلمة غير مطابقة","warn"); return; }
  let n = 0;
  try{
    for(let i=0;i<list.length;i+=25){
      await Promise.all(list.slice(i,i+25).map(it=>deleteDocByPath(k.col,it.id)));
      n = Math.min(list.length,i+25);
      const b = document.getElementById("pc92Prog"); if(b) b.textContent = `${n}/${list.length}`;
    }
    showToast(`تم حذف ${n} صنف`);
  }catch(e){ console.error(e); showToast(`توقف الحذف بعد ${n} صنف`,"error"); }
}

function renderSettingsExcel(){
  settingsShell("excel","استيراد وتصدير Excel",`
    <div class="premium-card pc109-card"><h3><i class="fa-solid fa-file-import"></i> استيراد أصناف أودو (product.template)</h3>
      <p class="muted">ارفع ملف تصدير المنتجات من أودو. الأصناف التي لها سعر بيع تذهب للمنيو (مبيعات)، والتي بدون سعر بيع أو أصناف التجهيز تذهب للمستودع (مواد خام). ستراجع النتيجة قبل الحفظ.</p>
      <input id="pcOdooFile" type="file" accept=".xlsx,.xls,.csv">
      <button class="btn btn-main" onclick="pcOdooRead()">قراءة الملف ومراجعته</button>
    </div>
    <div class="excel-grid">
      <div class="premium-card"><h3>أصناف المستودع</h3>
        <p class="muted">الأعمدة: الكود | العربي | English | الوحدة | التصنيف | الكمية (اختياري)</p>
        <input id="warehouseExcelInput" type="file" accept=".xlsx,.xls,.csv">
        <button class="btn btn-main" onclick="importWarehouseExcel()">استيراد</button>
        <button class="btn btn-light" onclick="exportWarehouseCSV()">تصدير نسخة</button>
        <button class="btn btn-light" onclick="openSettingsTab('warehouse')">عرض وتعديل (${warehouseItems.length})</button>
        <button class="btn btn-danger" onclick="pc75DeleteAll('wh')"><i class="fa-solid fa-trash"></i> حذف كل أصناف المستودع</button>
      </div>
      <div class="premium-card"><h3>أصناف المنيو والإنتاج</h3>
        <p class="muted">الأعمدة: الكود | العربي | English | القسم</p>
        <input id="menuExcelInput" type="file" accept=".xlsx,.xls,.csv">
        <button class="btn btn-main" onclick="importMenuExcel()">استيراد</button>
        <button class="btn btn-light" onclick="exportMenuCSV()">تصدير نسخة</button>
        <button class="btn btn-light" onclick="openSettingsTab('menu')">عرض وتعديل (${menuItems.length})</button>
        <button class="btn btn-danger" onclick="pc75DeleteAll('menu')"><i class="fa-solid fa-trash"></i> حذف كل أصناف المنيو</button>
      </div>
    </div>
    <div class="premium-card"><h3>ملاحظة</h3><p class="muted">الكود اختياري. الصف الأول عناوين الأعمدة. الحذف الجماعي لا يمكن التراجع عنه، فصدّر نسخة قبله.</p></div>`);
}

/* Languages: Arabic is the source text; English and Urdu are applied over the rendered page from
   dictionaries (PC_EN below + i18n.js) and item-name translations (item fields nameEn/nameUr, then i18n.js). */
var PC_LANGS = {ar:{name:"العربية", short:"ع", dir:"rtl"}, en:{name:"English", short:"EN", dir:"ltr"}, ur:{name:"اردو", short:"اردو", dir:"rtl"}, bn:{name:"বাংলা", short:"বাং", dir:"ltr"}};
var pcLang = (function(){ try{ const v = localStorage.getItem("pcLang"); return PC_LANGS[v] ? v : "ar"; }catch(e){ return "ar"; } })();
/* Dates, times and numbers formatted for Arabic follow the chosen language instead. */
(function(){
  const dateLoc = ()=>pcLang === "en" ? "en-GB" : pcLang === "ur" ? "ur-PK" : pcLang === "bn" ? "bn-BD-u-nu-latn" : null;
  ["toLocaleDateString","toLocaleTimeString","toLocaleString"].forEach(fn=>{
    const o = Date.prototype[fn];
    Date.prototype[fn] = function(loc, opt){ const m = dateLoc(); if(m && (!loc || /^ar/i.test(String(loc)))) loc = m; return o.call(this, loc, opt); };
  });
  const n = Number.prototype.toLocaleString;
  Number.prototype.toLocaleString = function(loc, opt){ if(pcLang !== "ar" && (!loc || /^ar/i.test(String(loc)))) loc = "en-US"; return n.call(this, loc, opt); };
})();
var pcTrNodes = new Set();
var pcTrAttrs = new Map();
var pcTrRegex = null;
var pcTrBusy = false;
var pcTrQueued = false;

var PC_EN = {
"النظافة":"Cleaning","المستودع":"Warehouse","جديد":"New","جاهز":"Ready","التشغيل":"Operations","ملاحظة":"Note","الإنتاج":"Production","الشيفات":"Chefs",
"القسم":"Section","تم الاستلام":"Received","الصرف الداخلي":"Internal issue","الكمية":"Quantity","الوقت":"Time","الإدارة":"Admin","حذف":"Delete","حبة":"pc","صرف داخلي":"Internal issue",
"اليوم":"Today","الشيف":"Chef","الوحدة":"Unit","السلة فارغة":"Cart is empty","الإعدادات":"Settings","كلمة المرور غير صحيحة":"Wrong password","طلب مستودع":"Warehouse order","كجم":"kg",
"طلب":"Order","الأقسام":"Sections","الهدر":"Waste","تم":"Done","محذوف":"Deleted","لا يوجد إنتاج":"No production","إجراء":"Action","العربي":"Arabic","إنتاج اليوم":"Today's production",
"صنف":"item","الحالة":"Status","الصنف":"Item","جرام":"g","مؤرشف":"Archived","قبل الافتتاح":"Before opening","المهمة":"Task","طلبات الشيفات":"Chef orders","السبب":"Reason","رجوع":"Back",
"كلمة مرور الإدارة":"Admin password","مثال":"Example","الكود":"Code","استيراد":"Import","طلباتي":"My orders","إضافة":"Add","ناقص":"Missing","الهدر والتالف":"Waste & spoilage",
"لا يوجد إنتاج اليوم":"No production today","الأرشيف":"Archive","منتصف اليوم":"Midday","الإغلاق":"Closing","من":"of","الأصناف":"Items","مل":"ml","تقرير الإنتاج":"Production report",
"طباعة التقرير":"Print report","حذف جميع العمليات المطبوعة":"Delete all printed","تقرير التشغيل":"Operations report","متابعة":"Continue","إنتاج معلق":"Pending production","تم الصرف":"Issued",
"لم يتم":"Not done","التالف والهدر":"Spoilage & waste","ظهر":"Noon","دخول":"Sign in","أصناف المستودع":"Warehouse items","تصدير":"Export","لتر":"L","علبة":"box","كلمة مرور المستودع":"Warehouse password",
"كمية":"Qty","تقرير النظافة":"Cleaning report","إنتاج":"Production","طلبات جديدة":"New orders","التقارير":"Reports","الإجمالي":"Total","الإشعارات":"Notifications","الكل":"All","الفروع":"Branches","كل الفروع":"All branches","الفرع":"Branch","الفرع الرئيسي":"Main branch","البوابة":"Gateway","منظومة تشغيل المطاعم":"Restaurant operations","الأقسام والإنتاج والطلبات":"Sections, production, orders","المتابعة والتقارير والأرشيف":"Monitoring, reports, archive","كل إعدادات النظام":"All system settings","جميع البيانات والتقارير":"All data and reports","استقبال الطلبات والإشراف عليها":"Receive and supervise orders","جميع الفروع، ادخل أي فرع":"All branches, enter any","اختر الفرع":"Choose branch","إضافة فرع":"Add branch","فرع جديد":"New branch","تعديل الفرع":"Edit branch","اسم الفرع":"Branch name","المدينة (اختياري)":"City (optional)","حفظ الفرع":"Save branch","نشط":"Active","معطّل":"Disabled","الدردشة":"Chat","دردشة الفريق":"Team chat","اكتب رسالة":"Write a message","لا توجد رسائل بعد":"No messages yet","اسمك في الدردشة":"Your chat name","اليوم":"Today","أمس":"Yesterday","طلب توفير":"Supply request","غير متوفر":"Unavailable","أخرى":"Other",
"أصناف":"items","مصروف":"Issued","المسؤول":"Supervisor","تقرير المستودع":"Warehouse report","صباح":"Morning","ليل":"Night","لا توجد أقسام":"No sections","لا يوجد شيفات":"No chefs","كيس":"bag",
"لا توجد أصناف":"No items","ملاحظة للإدارة":"Note for admin","السلة":"Cart","إرسال الطلب":"Send order","لا توجد نتائج":"No results","لم يصرف":"Not issued","صرف جزئي":"Partially issued",
"المطلوب":"Requested","تقرير التالف والهدر":"Spoilage & waste report","مكتمل":"Complete","أصناف المنيو والإنتاج":"Menu & production items","الرئيسية":"Home","التصنيف":"Category","معلق":"Pending",
"طلبات المستودع":"Warehouse orders","ملخص التشغيل":"Operations summary","عملية":"entry","تقرير":"Report","قيد الصرف":"Being issued","إغلاق":"Close","تقارير":"Reports","بانتظار":"Waiting for",
"هدر اليوم":"Today's waste","مهام ناقصة":"missing tasks","مهام":"tasks","مطبوع":"Printed","طباعة":"Print","رقم الطلب":"Order no.","لا يوجد صرف داخلي":"No internal issues","لا يوجد تالف أو هدر":"No waste",
"المهام":"Tasks","الفترة":"Period","كود الشيف":"Chef code","كرتون":"carton","صندوق":"crate","ربطة":"bunch","كود الصنف مستخدم":"Item code already used","مهام التشغيل":"Operations tasks",
"الإنتاج الحالي":"Current production","موظف المستودع":"Warehouse staff","جهة الصرف":"Issued to","دخول الإدارة":"Admin sign-in","قيد التجهيز":"Preparing","جاهز للاستلام":"Ready for pickup",
"المصروف":"Issued","نظرة عامة":"Overview","حول البرنامج":"About","متصل":"Online","رفع الإنتاج":"Submit production","طلب من المستودع":"Order from warehouse","ملاحظة للمستودع":"Note for warehouse",
"هدر":"Waste","شيف":"Chef","وضع اليوم":"Today","أكثر الأصناف إنتاجاً":"Top produced items","لا توجد طلبات في هذا التصنيف":"No orders in this filter","يومي":"Daily","أيام":"days","أيام سابقة":"Previous days",
"أدخل كلمة مرور الإدارة للمتابعة":"Enter the admin password to continue","مركز المتابعة":"Control center","المكتمل":"Completed","إلغاء":"Cancel","قطعة":"piece","تأكيد الاستلام":"Confirm receipt",
"حلا":"Dessert","حلويات":"Desserts","مخبوز":"Bakery","لحم":"Meat","مشوي":"Grill","منيو":"Menu","بوفيه":"Buffet","حذف بعد الطباعة":"Delete after printing","سيتم حذف":"Will delete",
"تقرير تشغيل":"Operations report","تقرير نظافة":"Cleaning report","لا توجد طلبات شيفات":"No chef orders","الموظف":"Employee","الجهة":"Destination","الملاحظة":"Note","لا توجد تقارير تشغيل":"No operations reports",
"مرحباً بك في نظام":"Welcome to","الإنتاج والطلبات":"Production & orders","متابعة الورديات":"Shift follow-up","دخول الإعدادات":"Settings sign-in","إدارة الأقسام":"Manage sections","اسم القسم":"Section name",
"الأيقونة":"Icon","إدارة الشيفات":"Manage chefs","إضافة صنف":"Add item","الكود اختياري":"Code (optional)","حفظ الصنف":"Save item","بحث عن مهمة":"Search tasks","إضافة مهمة":"Add task","الورديات":"Shifts",
"حفظ المهمة":"Save task","لا توجد مهام تشغيل":"No operations tasks","الكود غير صحيح":"Wrong code","آخر إنتاج مرفوع":"Last production submitted","لا توجد طلبات":"No orders","دخول المستودع":"Warehouse sign-in",
"صرف كامل":"Fully issued","مطلوب":"Requested","متابعة التشغيل":"Operations follow-up","التنبيهات":"Alerts","متأخر":"Late","صرف بواسطة":"Issued by","تشغيل":"Operations","أصناف الإنتاج":"Production items",
"الصلاحيات":"Permissions","قسم":"Section","اختر ملف":"Choose a file","أولاً":"first","الملف فارغ":"File is empty","تم استيراد":"Imported","تعذر استيراد الملف":"Could not import the file","بدون قسم":"No section",
"لا توجد أصناف إنتاج":"No production items","تم رفع الإنتاج":"Production submitted","إنتاج مرفوع":"Production submitted","لم يتم رفع إنتاج اليوم بعد":"Today's production not submitted yet",
"لا توجد أصناف إنتاج مرتبطة بهذا القسم":"No production items linked to this section","العدد":"Count","تسجيل":"Record","بانتظار الصرف":"Waiting to be issued","تم إرسال الطلب للمستودع":"Order sent to the warehouse",
"يحتاج متابعة":"Needs follow-up","مهام اليوم":"Today's tasks","غير محدد":"Unspecified","لا توجد بيانات":"No data","قيد":"In progress","قسم غير محدد":"Unspecified section","صرف الطلب":"Issue order","داخلي":"Internal",
"كل الأقسام":"All sections","مهام النظافة":"Cleaning tasks","إجمالي":"Total","اسم المسؤول":"Supervisor name","فتح":"Open","افتتاح":"Opening","منتصف":"Midday","اغلاق":"Closing","المهام اليومية":"Daily tasks",
"تأكيد":"Confirm","لا توجد نتائج مطابقة":"No matching results","أمس":"Yesterday","صينية":"tray","نظافة":"Cleaning","إنقاص":"Decrease","زيادة":"Increase","ابحث عن صنف أو كود":"Search item or code",
"قيد المعالجة":"In progress","مستلمة":"Received","طلب جديد":"New order","مهمة ناقصة":"missing task","كل المهام مكتملة":"All tasks complete","لا توجد مهام":"No tasks","غير متصل":"Offline","تعديل":"Edit",
"تصدير نسخة":"Export copy","عرض وتعديل":"View & edit","التاريخ":"Date","الصرف":"Issue","الوردية":"Shift","إدارة النظام":"System management","استيراد وتصدير":"Import & export","نظام إدارة التشغيل والإنتاج":"Operations & production management system",
"اسم المنشأة":"Business name","الإصدار":"Version","حالة النظام":"System status","المطور":"Developer","واجهة الشيف":"Chef app","تسجيل هدر جديد":"Log new waste","ابحث عن صنف الإنتاج":"Search production item",
"اختر قسمك للدخول":"Choose your section","لا توجد أقسام بعد. أضفها من الإعدادات.":"No sections yet. Add them in Settings.","رفعوا إنتاج اليوم":"submitted today's production","دخول الشيف":"Chef sign-in",
"اكتب كود الشيف الخاص بك":"Enter your chef code","محاولات كثيرة. انتظر":"Too many attempts. Wait","ثانية":"seconds","اكتب الكود أولاً":"Enter the code first","محاولات كثيرة. حاول بعد 30 ثانية":"Too many attempts. Try again in 30 seconds",
"لوحة اليوم":"Today","صباح الخير":"Good morning","مساء الخير":"Good evening","مساء النور":"Good evening","سجّلت: لا يوجد إنتاج اليوم":"Logged: no production today","رفعت إنتاج":"Submitted production","سجّلت هدر":"Logged waste",
"طلبك جاهز للاستلام":"Your order is ready for pickup","طلبات جاهزة للاستلام":"orders ready for pickup","اضغط للمراجعة والاستلام":"Tap to review and receive","سجّل إنتاج اليوم":"Log today's production",
"لم يتم رفع أي إنتاج بعد":"No production submitted yet","طلبات جارية":"Orders in progress","نشاط اليوم":"Today's activity","لا يوجد نشاط اليوم بعد":"No activity yet today","تبديل الشيف":"Switch chef",
"الوزن":"Weight","الحجم":"Volume","العدد والتعبئة":"Count & packaging","لحوم ودواجن":"Meat & poultry","ألبان وأجبان":"Dairy & cheese","خضار وفواكه":"Fruit & vegetables","مواد جافة":"Dry goods","مشروبات":"Beverages",
"تغليف ومستهلكات":"Packaging & supplies","المختارة":"Selected","لم تختر أي صنف بعد":"No items selected yet","لا توجد أصناف إنتاج لقسمك. اطلب من الإدارة إضافتها.":"No production items for your section. Ask admin to add them.",
"لا توجد أصناف مستودع لقسمك.":"No warehouse items for your section.","الأكثر استخداماً":"Most used","كل الأصناف":"All items","يظهر":"Showing","استخدم البحث أو التصنيفات لتضييق النتائج.":"Use search or categories to narrow results.",
"إعادة آخر طلب":"Repeat last order","نسخ آخر إنتاج":"Copy last production","تمت إضافة":"Added","تعذر":"Could not","لا توجد أصناف متاحة للإعادة":"No items available to repeat","اضغط للمراجعة":"Tap to review",
"لم تختر شيئاً":"Nothing selected","اضغط «إضافة» على أي صنف":"Tap “Add” on any item","مراجعة ورفع":"Review & submit","السلة وإرسال":"Cart & send","ملاحظة للإدارة (اختياري)":"Note for admin (optional)",
"ملاحظة للمستودع (اختياري)":"Note for warehouse (optional)","اختر صنفاً واحداً على الأقل":"Choose at least one item","مراجعة الإنتاج قبل الرفع":"Review production before submitting","سلة الطلب":"Order cart",
"متابعة الاختيار":"Keep selecting","تعذر رفع الإنتاج، حاول مرة أخرى":"Could not submit production, try again","تعذر إرسال الطلب، حاول مرة أخرى":"Could not send the order, try again","إضافة ملاحظة":"Add a note",
"يبقى ظاهراً لـ":"Stays visible for","تالف":"Spoiled","منتهي الصلاحية":"Expired","احتراق":"Burnt","سقط / انسكب":"Dropped / spilled","خطأ تحضير":"Prep error","زيادة إنتاج":"Overproduction",
"ما الذي تلف؟":"What was spoiled?","اكتب السبب":"Write the reason","سُجّل اليوم":"Logged today","تسجيل الهدر":"Log waste","تغيير":"Change","منتج جاهز":"Finished product","مادة خام":"Raw material",
"ابحث أو اكتب اسم الصنف":"Search or type the item name","استخدام":"Use","كاسم يدوي":"as a manual name","اكتب اسم الصنف للبحث":"Type an item name to search","اختر السبب":"Choose a reason",
"اختر الصنف أولاً":"Choose an item first","ثم الكمية والسبب":"then quantity and reason","لا يوجد هدر مسجّل اليوم":"No waste logged today","أكمل الصنف والكمية والسبب":"Complete the item, quantity and reason",
"تم تسجيل الهدر":"Waste logged","تعذر تسجيل الهدر، حاول مرة أخرى":"Could not log waste, try again","بانتظار المستودع":"Waiting for warehouse","هل استلمت الطلب فعلاً؟":"Did you actually receive the order?",
"نعم، استلمت":"Yes, received","تم تأكيد الاستلام":"Receipt confirmed","تعذر تأكيد الاستلام":"Could not confirm receipt","طلبك":"Your order","لا توجد مهام بعد":"No tasks yet","سير العمل ممتاز":"Workflow is excellent",
"سير العمل جيد":"Workflow is good","لا طلبات جديدة":"No new orders","رفعوا الإنتاج":"submitted production","جاهزية اليوم":"Today's readiness","مهمة مكتملة":"tasks complete","ابدأ بإضافة الشيفات والمهام":"Start by adding chefs and tasks",
"يحتاج انتباهك":"Needs your attention","كل شيء على ما يرام":"Everything is fine","لا توجد تنبيهات تحتاج تدخلاً الآن":"No alerts need action now","متابعة وتقارير وأرشيف":"Follow-up, reports & archive",
"ثبّت التطبيق على جوالك":"Install the app on your phone","فتح أسرع وبدون شريط المتصفح":"Opens faster, without the browser bar","تثبيت":"Install","إخفاء":"Hide","التثبيت على الآيفون":"Install on iPhone",
"افتح الموقع في متصفح":"Open the site in","اضغط زر المشاركة":"Tap the Share button","أسفل الشاشة":"at the bottom of the screen","اختر":"Choose","إضافة إلى الشاشة الرئيسية":"Add to Home Screen","اضغط":"Tap",
"فهمت":"Got it","افتح قائمة المتصفح واختر «تثبيت التطبيق»":"Open the browser menu and choose “Install app”","تم تثبيت التطبيق":"App installed","يتوفر تحديث جديد":"A new update is available","تحديث":"Update",
"أُرسل":"Sent","أقدم":"Older","لا توجد بيانات للتصدير":"No data to export","يوم":"day","عملية رفع":"submissions","عملية هدر":"waste entries","سطر إنتاج":"production lines","إجمالي الإنتاج":"Total production",
"إجمالي الهدر":"Total waste","الأكثر إنتاجاً":"Top produced","الأكثر هدراً":"Top wasted","حسب القسم":"By section","أسباب الهدر":"Waste reasons","حذف المطبوع":"Delete printed",
"لا توجد بيانات في هذه الفترة":"No data in this period","حذف صنف":"Delete item","نعم، احذف":"Yes, delete","تم الحذف":"Deleted","تعذر الحذف":"Could not delete","الاسم بالعربي":"Arabic name","الاسم بالإنجليزي":"English name",
"تعديل الصنف":"Edit item","حفظ التعديل":"Save changes","اكتب اسم الصنف":"Enter the item name","تم حفظ التعديل":"Changes saved","تعذر الحفظ":"Could not save","لا توجد أصناف للحذف":"No items to delete",
"حذف الكل":"Delete all","نعم، احذف الكل":"Yes, delete all","تأكيد أخير":"Final confirmation","اكتب كلمة":"Type the word","للتأكيد":"to confirm","حذف نهائي":"Delete permanently",
"لم يتم الحذف: الكلمة غير مطابقة":"Not deleted: the word doesn't match","تم حذف":"Deleted","توقف الحذف بعد":"Deletion stopped after","حذف كل أصناف المستودع":"Delete all warehouse items","حذف كل أصناف المنيو":"Delete all menu items",
"أصناف المستودع":"Warehouse items","طريقة العرض":"View","شبكة":"Grid","قائمة":"List","بطاقات":"Cards","مدمج":"Compact","جدول":"Table","تم تحديث البيانات":"Data refreshed","تأكيد الإجراء":"Confirm action","نعم، تابع":"Yes, continue",
"البيانات الأساسية":"Core data","المخزون والإنتاج":"Stock & production","النظام":"System","ابحث في الإعدادات":"Search settings","المتابعة اليومية":"Daily follow-up","غير مطبوع":"Not printed","مسح":"Clear",
"أقسام الشيفات":"Chef sections","الأسماء والأقسام":"Names & sections","الأصناف والوحدات":"Items & units","المنيو والإنتاج":"Menu & production","الجهات الداخلية":"Internal destinations","كلمات المرور":"Passwords","معلومات النظام":"System info",
"طلبات مستودع جديدة":"New warehouse orders","شيف لم يسجل الإنتاج":"Chef hasn't logged production","مهام نظافة ناقصة":"Missing cleaning tasks","مهام تشغيل ناقصة":"Missing operations tasks","لا توجد إشعارات":"No notifications",
"كل شيء مستقر حالياً":"Everything is stable","ملخص النظام":"System summary","تقارير الإدارة":"Admin reports","تقرير إداري":"Admin report","طلبات + صرف داخلي":"Orders + internal issues","إنتاج الشيفات":"Chef production",
"تقرير الهدر":"Waste report","لا توجد طلبات مستودع اليوم":"No warehouse orders today","لا يوجد صرف داخلي اليوم":"No internal issues today","لا يوجد إنتاج لهذا اليوم":"No production for today","لا يوجد هدر اليوم":"No waste today",
"لا توجد تقارير نظافة اليوم":"No cleaning reports today","لا توجد تقارير تشغيل اليوم":"No operations reports today","مهمة":"Task","متابعة النظافة":"Cleaning follow-up","حفظ تقرير النظافة":"Save cleaning report",
"تم حفظ تقرير النظافة":"Cleaning report saved","حفظ تقرير التشغيل":"Save operations report","تم حفظ تقرير التشغيل":"Operations report saved","أرشيف التشغيل":"Operations archive","أرشيف اليوم":"Today's archive","تفاصيل الأرشيف":"Archive details",
"أرشيف التقارير":"Reports archive","عرض التقرير":"View report","تقارير الأيام":"Daily reports","سجل":"Log","قفل":"Lock","أرشيف":"Archive","تقرير يوم":"Day report","التقرير الشامل":"Full report","تقرير شامل":"Full report",
"مهام الفتح والإغلاق":"Opening & closing tasks","مهام الفترات اليومية":"Daily period tasks","فتح وإغلاق":"Open & close","إنتاج وطلبات":"Production & orders","صرف ومتابعة":"Issue & follow-up","دخول مباشر":"Direct sign-in",
"الإنتاج والهدر":"Production & waste","طلبات وصرف":"Orders & issue","رفع إنتاج":"Submit production","تسجيل هدر":"Log waste","أفضل الشيفات":"Top chefs","آخر الأنشطة":"Recent activity","لا توجد أنشطة":"No activity",
"ملخص المستودع":"Warehouse summary","طلبات وصرف اليوم":"Today's orders & issues","أصناف أخرى":"Other items","فتح الطلب":"Open order","تم صرف الطلب":"Order issued","اختر الموظف":"Choose employee","اختر الجهة":"Choose destination",
"بحث عن صنف":"Search item","سلة الصرف الداخلي":"Internal issue cart","اعتماد الصرف الداخلي":"Approve internal issue","تمت إضافة الصنف":"Item added","اختر الموظف والجهة":"Choose employee and destination","تم اعتماد الصرف الداخلي":"Internal issue approved",
"اعتماد الصرف":"Approve issue","المصروف الفعلي":"Actual issued","اعتماد الصرف الفعلي":"Approve actual issue","طباعة الطلب":"Print order","تم اعتماد الصرف الفعلي":"Actual issue approved","لا يمكن حذف الطلب قبل أن يستلمه الشيف":"Can't delete an order before the chef receives it",
"تمت أرشفة الطلب":"Order archived","سلة الصرف":"Issue cart","حفظ الصرف":"Save issue","تم حفظ الصرف الداخلي":"Internal issue saved","لا توجد مهام لهذه الوردية":"No tasks for this shift","تم التنفيذ":"Done","تم حفظ النظافة":"Cleaning saved",
"اسم مسؤول التشغيل":"Operations supervisor name","اكتب اسم المسؤول":"Enter supervisor name","ملاحظات التشغيل":"Operations notes","رفع للإدارة":"Submit to admin","تم رفع التشغيل للإدارة":"Operations submitted to admin",
"إنتاج جديد":"New production","تالف / هدر":"Spoilage / waste","لا توجد تنبيهات":"No alerts","طباعة تقرير المستودع":"Print warehouse report","طلب شيفات":"Chef order","وقت الاستلام":"Received at","بواسطة":"By","الملاحظات":"Notes",
"تقرير الصرف الداخلي":"Internal issue report","حالة الصرف":"Issue status","انجليزي":"English","الإنجليزي":"English","وحدة":"Unit","الفئة":"Category","صنف للمستودع":"warehouse item","صنف إنتاج":"production item",
"إدارة أصناف المستودع":"Manage warehouse items","إدارة أصناف الإنتاج":"Manage production items","استيراد أصناف المستودع":"Import warehouse items","استيراد أصناف المنيو والإنتاج":"Import menu & production items",
"استيراد وتصدير Excel":"Excel import & export","واجهة الشيف":"Chef app","أقسام الإنتاج":"Production sections","اختر القسم للدخول وتسجيل الإنتاج اليومي بسرعة":"Choose a section to sign in and log daily production","دخول القسم":"Enter section",
"إضافة للسلة":"Add to cart","تمت إضافة الصنف للسلة":"Item added to cart","أهم مؤشرات المطعم في شاشة واحدة.":"Key restaurant metrics on one screen.","الداشبورد":"Dashboard","نظرة واضحة وسريعة لكل الأقسام.":"A clear, quick view of all sections.",
"التقرير اليومي الشامل":"Full daily report","لم يرفع التقرير":"Report not submitted","شيف بدون اسم":"Unnamed chef","بدون وقت":"No time","صنف غير محدد":"Unspecified item","لا يوجد إنتاج معلق":"No pending production","لا توجد مهام ناقصة":"No missing tasks",
"لا توجد بيانات إنتاج اليوم":"No production data today","الحالات المهمة":"Key cases","عرض القائمة":"List view","حفظ كلمات المرور":"Save passwords","تم حفظ كلمات المرور":"Passwords saved","الصلاحيات وكلمات المرور":"Permissions & passwords",
"موظفي المستودع":"Warehouse staff","جهات الصرف":"Issue destinations","إضافة موظف":"Add employee","إضافة جهة":"Add destination","اسم موظف المستودع":"Warehouse employee name","لا يوجد موظفين":"No employees","لا توجد جهات صرف":"No destinations",
"اختر / اكتب المنتج":"Choose / type the product","ابحث عن الصنف":"Search for the item","أضف الكمية":"Add quantity","رفع الإنتاج للإدارة":"Submit production to admin","لا يوجد إنتاج حالي":"No current production","تم رفع الإنتاج للإدارة":"Production submitted to admin",
"سبب الهدر":"Waste reason","رفع التالف للإدارة":"Submit waste to admin","تم رفع التالف والهدر للإدارة":"Waste submitted to admin","إضافة شيف":"Add chef","اسم الشيف":"Chef name","حفظ الشيف":"Save chef","إضافة قسم":"Add section","حفظ القسم":"Save section",
"بحث عن قسم":"Search sections","الكود مستخدم":"Code already used","تم إضافة الصنف":"Item added","عناصر النظافة":"Cleaning items","لا توجد مهام نظافة":"No cleaning tasks","اسم المهمة":"Task name","الفترة / الوقت":"Period / time",
"إعدادات الصرف الداخلي":"Internal issue settings","تحميل":"Loading","لا توجد عمليات مطبوعة للحذف":"No printed entries to delete","اطبع العملية أولاً قبل الحذف":"Print the entry before deleting","تم حذف العملية المطبوعة":"Printed entry deleted",
"تم حذف جميع العمليات المطبوعة":"All printed entries deleted","وقت الإنشاء":"Created at","إجمالي العمليات":"Total entries","طلب جديد للمستودع":"New warehouse order","إنتاج جديد مرفوع للإدارة":"New production submitted to admin",
"تالف / هدر جديد":"New spoilage / waste","صرف داخلي جديد":"New internal issue","تقرير نظافة جديد":"New cleaning report","تقرير تشغيل جديد":"New operations report","تم إرسال":"Sent","تم رفع":"Submitted",
"التقارير غير مفعلة بعد":"Reports not enabled yet","الأرشيف غير مفعل بعد":"Archive not enabled yet","لا توجد بيانات أرشيف حتى الآن":"No archive data yet","تعذر فتح الإدارة":"Could not open admin","تعذر فتح الإعدادات":"Could not open settings",
"المتصفح منع فتح نافذة الطباعة":"The browser blocked the print window","طلب جديد من":"New order from","تم استلام طلب من":"Order received from","طلبية من قسم":"Order from section","الأيام":"Days","٧ أيام":"7 days","30 يوم":"30 days","7 أيام":"7 days",
"الكل (":"All (","عنصر":"item","المخزون والصرف":"Stock & issue","مهام الورديات":"Shift tasks","المتابعة والتقارير":"Follow-up & reports","تنبيه":"Alert","طلبات":"Orders","نشاط":"Activity","للجوال":"For mobile",
"بحث بالاسم أو القسم أو الصنف":"Search by name, section or item","ابحث في":"Search in","مؤرشف":"Archived","مرحباً":"Welcome","الإصدار":"Version","الاسم":"Name","النوع":"Type","المجموع":"Sum","الملخص":"Summary","لا":"No","نعم":"Yes",
"،":",","؟":"?","لا يوجد إنتاج اليوم؟ سجّلها":"No production today? Log it","سجّلها":"Log it","اليوم؟":"today?","طلبات جارية":"Orders in progress","معلومات":"Info","المهام الناقصة":"Missing tasks","ظهراً":"Noon","فرن":"Oven","وجبات":"Meals","شوي":"Grill","سلطة":"Salad","قيد العمل":"In progress"
};

var pcTrAll = PC_EN, pcTrLat = {};
function pcTrLatin(s){
  if(!s || (pcLang !== "ur" && pcLang !== "bn")) return s;
  if(!pcTrRegex || pcTrSig !== pcTrDynSig()) pcTrBuild();
  const k = s.trim();
  return k && pcTrLat[k] ? s.replace(k, pcTrLat[k]) : s;
}
var pcTrSig = "";
function pcTrDynSig(){
  const w = pcRaw.warehouseItems||warehouseItems||[], m = pcRaw.menuItems||menuItems||[], f = pcLang === "ur" ? "nameUr" : pcLang === "bn" ? "nameBn" : "nameEn";
  return pcLang+"|"+w.length+"|"+m.length+"|"+(w[w.length-1]?.[f]||"")+"|"+(m[m.length-1]?.[f]||"")+"|"+(w[0]?.[f]||"")+(m[0]?.[f]||"")+"|"+(pcRaw.chefSections||[]).length;
}
function pcTrBuild(){
  const L = ["ur","bn"].includes(pcLang) ? pcLang : "en", ix = {en:0, ur:1, bn:2}[L], field = {en:"nameEn", ur:"nameUr", bn:"nameBn"}[L];
  const I = window.PC_I18N || {}, ITEMS = window.PC_ITEMS_I18N || {};
  const dyn = {};
  Object.entries(ITEMS).forEach(([ar,v])=>{ if(v && v[ix]) dyn[ar] = v[ix]; });
  [...(pcRaw.warehouseItems||warehouseItems||[]),...(pcRaw.menuItems||menuItems||[])].forEach(i=>{
    const ar = String(i.nameAr||i.name||"").trim(), t = String(i[field]||"").trim();
    if(ar && t && ar !== t) dyn[ar] = t;
  });
  pcTrAll = L === "en" ? Object.assign({}, PC_EN, I.en || {}, dyn) : Object.assign({}, I[L] || {}, dyn);
  /* item names written in Latin letters (e.g. from Odoo): exact whole-text match only */
  pcTrLat = {};
  if(L !== "en") Object.keys(dyn).forEach(k=>{ if(!/[؀-ۿ]/.test(k)) pcTrLat[k] = dyn[k]; });
  pcTrSig = pcTrDynSig();
  const keys = Object.keys(pcTrAll).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
  pcTrRegex = keys.length ? new RegExp("(?<![\\u0600-\\u06FF])(?:"+keys.join("|")+")(?![\\u0600-\\u06FF])","g") : /$^/g;
}
function pcTr(s){
  if(!s || !/[؀-ۿ]/.test(s)) return s;
  const t = s.trim();
  if(!pcTrRegex || pcTrSig !== pcTrDynSig()) pcTrBuild();
  const dig = x=>pcLang === "en" || pcLang === "bn" ? x.replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)) : x;
  if(pcTrAll[t] !== undefined) return s.replace(t, pcTrAll[t]);
  return dig(s.replace(pcTrRegex, m=>pcTrAll[m]));
}

var PC_TR_ATTRS = ["placeholder","title","aria-label","alt"];
function pcApplyLang(root){
  root = root || document.body;
  if(!root) return;
  pcTrBusy = true;
  try{
    const en = pcLang !== "ar";   /* any translated language */

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n=>{
      const p = n.parentNode; if(!p) return NodeFilter.FILTER_REJECT;
      const tag = p.nodeName; if(tag==="SCRIPT"||tag==="STYLE"||tag==="TEXTAREA") return NodeFilter.FILTER_REJECT;
      if(p.closest && p.closest(".pcN")) return NodeFilter.FILTER_REJECT;   /* free-text notes have their own translation */
      return NodeFilter.FILTER_ACCEPT;
    }});
    let n;
    while((n = walker.nextNode())){
      const rec = n.__pcTr;
      if(en){
        if(rec && n.nodeValue === rec.t) continue;
        const o = n.nodeValue;
        const t = /[؀-ۿ]/.test(o) ? pcTr(o) : pcTrLatin(o);
        if(t !== o){ n.__pcTr = {o,t}; n.nodeValue = t; pcTrNodes.add(n); }
      }
    }

    root.querySelectorAll("[placeholder],[title],[aria-label],[alt]").forEach(el=>{
      PC_TR_ATTRS.forEach(a=>{
        const v = el.getAttribute(a); if(v == null) return;
        const rec = (pcTrAttrs.get(el)||{})[a];
        if(en){
          if(rec && v === rec.t) return;
          if(!/[؀-ۿ]/.test(v)) return;
          const t = pcTr(v);
          if(t !== v){ const m = pcTrAttrs.get(el)||{}; m[a] = {o:v,t}; pcTrAttrs.set(el,m); el.setAttribute(a,t); }
        }
      });
    });
  }finally{ pcTrBusy = false; }
}
function pcRestoreLang(){
  pcTrBusy = true;
  try{
    pcTrNodes.forEach(n=>{ if(n.__pcTr && n.nodeValue === n.__pcTr.t) n.nodeValue = n.__pcTr.o; delete n.__pcTr; });
    pcTrNodes.clear();
    pcTrAttrs.forEach((m,el)=>{ Object.keys(m).forEach(a=>{ if(el.getAttribute(a) === m[a].t) el.setAttribute(a,m[a].o); }); });
    pcTrAttrs.clear();
  }finally{ pcTrBusy = false; }
}
function pcSetDir(){
  const L = PC_LANGS[pcLang] || PC_LANGS.ar;
  document.documentElement.lang = pcLang;
  document.documentElement.dir = L.dir;
  if(document.body){ document.body.classList.toggle("pc-en", L.dir === "ltr"); document.body.classList.toggle("pc-ur", pcLang === "ur"); document.body.classList.toggle("pc-bn", pcLang === "bn"); }
}
function pcSetLang(l){
  if(!PC_LANGS[l]) return;
  pcRestoreLang();
  pcLang = l;
  try{ localStorage.setItem("pcLang", pcLang); }catch(e){}
  pcTrRegex = null;
  pcSetDir();
  if(pcLang !== "ar") pcApplyLang();
  document.querySelectorAll(".pc76-lang").forEach(b=>{ b.textContent = PC_LANGS[pcLang].short; });
  if(typeof pcNotesApply === "function") pcNotesApply();
}
/* Choose the language: Arabic, English or Urdu. Kept per device. */
async function pcToggleLang(){
  const order = ["ar","en","ur","bn"];
  const body = `<div class="pc120-langs">${order.map((l,i)=>`<button type="button" class="pc120-l ${l===pcLang?"on":""}" data-act="${i}" lang="${l}" dir="${PC_LANGS[l].dir}">${PC_LANGS[l].name}</button>`).join("")}</div>`;
  const v = await pcSheet({title:"اللغة · Language · زبان · ভাষা", icon:"fa-language", body, actions:order.map(l=>({label:PC_LANGS[l].name, kind:"pc70-hidden", value:l}))});
  if(v && PC_LANGS[v] && v !== pcLang) pcSetLang(v);
}
function pcLangButton(){
  return `<button type="button" class="pc76-lang" onclick="pcToggleLang()" aria-label="Language">${PC_LANGS[pcLang].short}</button>`;
}

function pc60Bar({title="", sub="", back="smartBack()", trailing=""}){
  return `
    <header class="pc60-bar">
      <button class="pc60-back" type="button" onclick="${back}" aria-label="رجوع"><i class="fa-solid fa-arrow-right"></i></button>
      <div class="pc60-bar-title">
        <b>${escapeHtml(title)}</b>
        ${sub ? `<span>${escapeHtml(sub)}</span>` : ""}
      </div>
      <div class="pc60-bar-end">${trailing}${pcLangButton()}</div>
    </header>`;
}

(function(){
  const start = ()=>{
    pcSetDir();
    if(pcLang !== "ar") pcApplyLang();
    new MutationObserver(()=>{
      if(pcTrBusy || pcLang === "ar" || pcTrQueued) return;
      pcTrQueued = true;
      requestAnimationFrame(()=>{ pcTrQueued = false; pcApplyLang(); });
    }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:false});
  };
  if(document.body) start(); else document.addEventListener("DOMContentLoaded",start);
})();

(function pc80Splash(){
  try{ if(sessionStorage.getItem("pcSplash")) return; sessionStorage.setItem("pcSplash","1"); }catch(e){}
  if(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const word = (txt,cls,from)=>[...txt].map((ch,i)=>`<span class="${cls}" style="animation-delay:${(from+i)*55}ms">${ch}</span>`).join("");
  const el = document.createElement("div");
  el.id = "pc80Splash";
  el.innerHTML = `<div class="pc80-sp-in"><img src="assets/logo-mark.png" alt="" width="120" height="120"><div class="pc80-sp-word" dir="ltr">${word("Protein","p",0)}<span class="amp">&amp;</span>${word("Carb","c",8)}</div><small>Healthy food</small></div>`;
  document.body.appendChild(el);
  const done = ()=>{ if(!el.isConnected) return; el.classList.add("out"); setTimeout(()=>el.remove(),260); };
  el.addEventListener("pointerdown", done);
  setTimeout(done, 1300);
})();

var pc80Home = {broadcast:null, slides:[], slideSeconds:5};
var pc80Idx = 0;
var pc80Pause = 0;
var pc80BannerSig = "";

(function pc80Listen(){
  const t = setInterval(()=>{
    const F = window.firebaseDB;
    if(!F || !F.onSnapshot || !F.doc) return;
    clearInterval(t);
    F.onSnapshot(F.doc(F.db,"settings","home"), s=>{
      const d = s.exists() ? s.data() : {};
      pc80Home = {broadcast:d.broadcast||null, slides:Array.isArray(d.slides)?d.slides:[], slideSeconds:Number(d.slideSeconds)||5};
      pc80BannerSig = "";
      pc80Refresh();
    }, ()=>{});
  }, 300);
})();

function pc80Save(patch){
  const F = window.firebaseDB;
  return F.setDoc(F.doc(F.db,"settings","home"), patch, {merge:true});
}

function pc80Refresh(){
  pc80DrawBanner();
  const main = document.querySelector("main.pc61-home");
  if(main){ pc61Sig = ""; pc61LiveHome(); }
  const dash = document.getElementById("pc80ChefSlot");
  if(dash) dash.innerHTML = pc80Slider(true);
}

function pc80ActiveMsg(){
  const b = pc80Home.broadcast;
  if(!b || !b.text) return null;
  if(b.expiresAtMs && b.expiresAtMs < Date.now()) return null;
  if(b.audience === "chefs" && !currentChef) return null;
  try{ if(localStorage.getItem("pcBcDismiss") === String(b.id)) return null; }catch(e){}
  return b;
}
function pc80Left(ms){
  const m = Math.max(1, Math.round(ms/60000));
  if(m < 60) return `تنتهي بعد ${m} دقيقة`;
  const h = Math.round(m/60);
  if(h < 48) return `تنتهي بعد ${h} ساعة`;
  return `تنتهي بعد ${Math.round(h/24)} يوم`;
}
function pc80DrawBanner(){
  const m = pc80ActiveMsg();
  let el = document.getElementById("pc80Banner");
  if(!m){ if(el) el.remove(); pc80BannerSig = ""; return; }
  const left = m.expiresAtMs ? pc80Left(m.expiresAtMs - Date.now()) : "";
  const sig = m.id + "|" + m.text + "|" + left;
  if(el && sig === pc80BannerSig) return;
  pc80BannerSig = sig;
  if(!el){ el = document.createElement("div"); el.id = "pc80Banner"; document.body.appendChild(el); }
  el.innerHTML = `<span class="pc80-bc-ico"><i class="fa-solid fa-bullhorn"></i></span>
    <div><b>${pcNoteHtml(m.text)}</b>${left ? `<small>${left}</small>` : ""}</div>
    <button type="button" aria-label="إغلاق" onclick="pc80Dismiss()"><i class="fa-solid fa-xmark"></i></button>`;
}
function pc80Dismiss(){
  const b = pc80Home.broadcast;
  try{ if(b) localStorage.setItem("pcBcDismiss", String(b.id)); }catch(e){}
  pc80DrawBanner();
}
setInterval(()=>{ if(!document.hidden) pc80DrawBanner(); }, 30000);

function pc80Today(list){ try{ return pc32Today(list||[]); }catch(e){ return []; } }

function pc80DataSlides(){
  const s = pc61Stats();
  const out = [];
  if(s.total){
    out.push({tone:"green", ring:s.pct, label:"جاهزية اليوم", big: s.pct>=90?"سير العمل ممتاز":(s.pct>=60?"سير العمل جيد":"يحتاج متابعة"), sub:`${s.done} من ${s.total} مهمة مكتملة`});
  }
  const orders = pc80Today(warehouseOrders);
  if(orders.length){
    const wait = orders.filter(o=>o.status==="جديد"||!o.status).length;
    const done = orders.filter(o=>o.status==="تم الاستلام").length;
    out.push({tone:"blue", icon:"fa-box", label:"طلبات المستودع", big: s.newWh ? `${s.newWh} جديد` : `${orders.length} اليوم`, sub:`${wait} بانتظار الصرف · ${done} مستلمة`});
  }
  const prod = pc80Today(productionLogs).filter(l=>!l.noProduction);
  if(prod.length){
    const lines = {}; let n = 0;
    prod.forEach(l=>(l.items||[]).forEach(i=>{ n++; const k=i.name||""; if(k) lines[k]=(lines[k]||0)+Number(i.qty||0); }));
    const top = Object.keys(lines).sort((a,b)=>lines[b]-lines[a])[0];
    out.push({tone:"teal", icon:"fa-kitchen-set", label:"إنتاج اليوم", big:`${n} ${n===1?"صنف":"أصناف"}`, sub:`رفع ${s.chefDone} من ${s.chefTotal} شيف${top?` · الأكثر: ${top}`:""}`});
  }
  const waste = pc80Today(wasteLogs);
  if(waste.length){
    const r = {}; waste.forEach(w=>{ const k=w.reason||""; if(k) r[k]=(r[k]||0)+1; });
    const top = Object.keys(r).sort((a,b)=>r[b]-r[a])[0];
    out.push({tone:"red", icon:"fa-trash-can", label:"هدر اليوم", big:`${waste.length} ${waste.length===1?"عملية":"عمليات"}`, sub: top ? `السبب الأكثر: ${top}` : ""});
  }
  const miss = (s.cs.missing||0) + (s.os.missing||0);
  if(miss){
    out.push({tone:"amber", icon:"fa-list-check", label:"المهام", big:`${miss} ناقصة`, sub:`نظافة ${s.cs.missing||0} · تشغيل ${s.os.missing||0}`});
  }
  return out;
}

function pc80ImageSlides(){
  const now = Date.now();
  return (pc80Home.slides||[]).filter(x=>x && x.img && (!x.startMs || x.startMs<=now) && (!x.endMs || x.endMs>=now));
}

function pc80Slider(chefMode){
  const imgs = pc80ImageSlides().map(x=>`<div class="pc80-slide img"><img src="${x.img}" alt="" decoding="async">${x.title?`<b>${escapeHtml(x.title)}</b>`:""}</div>`);
  const data = chefMode ? [] : pc80DataSlides().map(d=>`
    <div class="pc80-slide ${d.tone}">
      ${d.ring!=null ? `<div class="pc80-ring">${pc61Ring(d.ring)}</div>` : `<span class="pc80-sico"><i class="fa-solid ${d.icon}"></i></span>`}
      <div class="pc80-stxt"><small>${d.label}</small><strong>${escapeHtml(d.big)}</strong><em>${escapeHtml(d.sub||"")}</em></div>
    </div>`);
  const all = [...data, ...imgs];
  if(!all.length) return "";
  return `<section class="pc80-slider" data-n="${all.length}">
    <div class="pc80-track">${all.join("")}</div>
    ${all.length>1 ? `<div class="pc80-dots">${all.map((_,i)=>`<i class="${i===0?"on":""}"></i>`).join("")}</div>` : ""}
  </section>`;
}

function pc80Mount(){
  document.querySelectorAll(".pc80-slider:not([data-m])").forEach(sl=>{
    sl.dataset.m = "1";
    const tr = sl.querySelector(".pc80-track");
    const dots = sl.querySelectorAll(".pc80-dots i");
    const dir = getComputedStyle(tr).direction === "rtl" ? -1 : 1;
    const n = Number(sl.dataset.n)||1;
    if(pc80Idx >= n) pc80Idx = 0;
    if(pc80Idx) tr.scrollLeft = dir*pc80Idx*tr.clientWidth;
    let raf = 0;
    tr.addEventListener("scroll", ()=>{
      if(raf) return;
      raf = requestAnimationFrame(()=>{
        raf = 0;
        const i = Math.round(Math.abs(tr.scrollLeft)/Math.max(1,tr.clientWidth));
        pc80Idx = i;
        dots.forEach((d,k)=>d.classList.toggle("on",k===i));
      });
    }, {passive:true});
    ["pointerdown","touchstart"].forEach(ev=>tr.addEventListener(ev, ()=>{ pc80Pause = Date.now()+8000; }, {passive:true}));
  });
}

(function pc80Auto(){
  let last = 0;
  setInterval(()=>{
    if(document.hidden) return;
    const sl = document.querySelector(".pc80-slider[data-m]");
    if(!sl) return;
    const n = Number(sl.dataset.n)||1;
    if(n < 2 || Date.now() < pc80Pause) return;
    const gap = Math.max(3, pc80Home.slideSeconds||5)*1000;
    if(Date.now()-last < gap-200) return;
    last = Date.now();
    const tr = sl.querySelector(".pc80-track");
    const dir = getComputedStyle(tr).direction === "rtl" ? -1 : 1;
    const next = (pc80Idx+1) % n;
    tr.scrollTo({left: dir*next*tr.clientWidth, behavior: next===0 ? "auto" : "smooth"});
  }, 1000);
})();

(function pc80Observe(){
  const start = ()=>{
    let q = false;
    new MutationObserver(()=>{
      if(q) return; q = true;
      requestAnimationFrame(()=>{ q = false; pc80Mount(); pc80DrawBanner(); });
    }).observe(document.body,{childList:true,subtree:true});
  };
  if(document.body) start(); else document.addEventListener("DOMContentLoaded",start);
})();

function pc61HomeHtml(){
  const s = pc61Stats();
  const mode = pcViewMode("home");
  const rows = (typeof pc33NotificationRows === "function" ? pc33NotificationRows() : []).slice(0,4);
  const online = navigator.onLine !== false;
  const clSub = s.cs.total ? (s.cs.missing ? `${s.cs.missing} مهمة ناقصة` : "كل المهام مكتملة") : "لا توجد مهام";
  const opSub = s.os.total ? (s.os.missing ? `${s.os.missing} مهمة ناقصة` : "كل المهام مكتملة") : "لا توجد مهام";
  const chSub = s.chefTotal ? `${s.chefDone} من ${s.chefTotal} رفعوا الإنتاج` : "لا يوجد شيفات";
  return `
    <header class="pc61-hero">
      <div class="pc61-top">
        <div class="pc61-brand">
          <button type="button" class="pc61-back" onclick="renderGateway()" aria-label="البوابة"><i class="fa-solid fa-arrow-right"></i></button>
          <div class="pc61-brandtxt" ${pcActiveBranches().length>1?`onclick="renderBranches()" style="cursor:pointer"`:""}>
          <div><b>${pcActiveBranches().length>1?escapeHtml(pcBranchName(currentBranch)):"Protein &amp; Carb"}</b><span><i class="pc61-dot ${online?"on":"off"}" id="pc61Net"></i>${todayDate()}</span></div></div>
        </div>
        <div class="pc61-actions">
          ${pcLangButton()}
          ${pc93Button()}
          <button type="button" onclick="renderNotifications()" aria-label="الإشعارات">
            <i class="fa-regular fa-bell"></i>${s.notify ? `<em>${s.notify}</em>` : ""}
          </button>
        </div>
      </div>
      <div class="pc61-metrics">
        <div class="${s.newWh?"alert":""}"><b>${pcStat(s.newWh)}</b><span>طلبات جديدة</span></div>
        <div><b>${pcStat(pc60Num(s.prodQty))}</b><span>إنتاج اليوم</span></div>
        <div class="${s.waste?"alert":""}"><b>${pcStat(s.waste)}</b><span>هدر اليوم</span></div>
      </div>
    </header>

    ${pc80Slider(false)}
    ${pc72InstallCard()}

    <div class="pc50-section-title"><h2>يحتاج انتباهك</h2>${rows.length ? `<span class="pc61-count">${rows.length}</span>` : ""}</div>
    ${rows.length ? `
      <section class="pc61-att">
        ${rows.map(r=>`
          <button type="button" onclick="${r.fn}">
            <span class="pc61-att-icon"><i class="fa-solid ${r.icon}"></i></span>
            <div><b>${escapeHtml(r.title)}</b><small>${escapeHtml(r.meta)}</small></div>
            <i class="fa-solid fa-chevron-left"></i>
          </button>`).join("")}
      </section>` : `
      <section class="pc61-clear"><i class="fa-solid fa-circle-check"></i><div><b>كل شيء على ما يرام</b><small>لا توجد تنبيهات تحتاج تدخلاً الآن</small></div></section>`}

    <div class="pc50-section-title"><h2>الأقسام</h2>${pcViewToggle("home")}</div>
    <section class="pc50-grid ${mode==="list"?"is-list":""}" data-view-scope="home">
      ${pc61Card("fa-broom","النظافة",clSub,"renderCleaning()", s.cs.missing ? s.cs.missing : "", s.cs.missing ? "warn" : "")}
      ${pc61Card("fa-gears","التشغيل",opSub,"renderOperations()", s.os.missing ? s.os.missing : "", s.os.missing ? "warn" : "")}
      ${pcStoreHomeCard()}
      ${pcHrBranchCard()}
    </section>`;
}

function pc61LiveHome(){
  const main = document.querySelector("main.pc61-home");
  if(!main) return;
  const sig = JSON.stringify(pc61Stats()) + pcStoreSub() + pcViewMode("home") + pc80Home.slides.length + pc93Unread() + pcSynced();
  if(sig === pc61Sig) return;
  pc61Sig = sig;
  const y = window.scrollY;
  main.innerHTML = pc61HomeHtml();
  window.scrollTo(0,y);
}

function openSettingsTab(tab){
  if(!pcSetCan(tab)){ showToast("ليس لديك صلاحية لهذا الجزء","error"); tab = "overview"; }
  setSettingsTab(tab);
  const map = {branches:renderSettingsBranches, overview:renderSettingsOverview, chefs:renderSettingsChefs, sections:renderSettingsSections, warehouse:renderSettingsWarehouseItems, menu:renderSettingsMenuItems, excel:renderSettingsExcel, cleaning:renderSettingsCleaning, operations:renderSettingsOperations, internal:renderSettingsInternalIssue, home:renderSettingsHome, passwords:renderSettingsPasswords, about:renderSettingsAbout,
    secItems:renderSettingsSecItems, hrEmp:renderSettingsHrEmployees, chefs:()=>{ pcHrRole = "شيف"; renderSettingsHrEmployees(); }, hrAtt:renderSettingsHrAttendance, hrReport:renderSettingsHrReport, hrPayroll:renderSettingsHrPayroll, hrLeave:renderSettingsHrLeaves, hrDocs:renderSettingsHrDocs};
  (map[tab] || renderSettingsOverview)();
}

var PC80_DURATIONS = [["ساعة",3600000],["6 ساعات",21600000],["يوم",86400000],["3 أيام",259200000],["حتى أحذفها",0]];
var pc80Draft = {dur:86400000, aud:"all"};

function renderSettingsHome(){
  const b = pc80Home.broadcast;
  const live = pc80ActiveMsg();
  const imgs = pc80Home.slides || [];
  settingsShell("home","الرسائل والسلايدر",`
    <section class="premium-card pc80-set">
      <h3>رسالة جماعية</h3>
      <p class="muted">تظهر أعلى الشاشة لكل من يفتح التطبيق، وتختفي تلقائياً بعد المدة.</p>
      ${b && b.text ? `<div class="pc80-live"><div><b>${escapeHtml(b.text)}</b><small>${b.expiresAtMs ? (b.expiresAtMs>Date.now()?pc80Left(b.expiresAtMs-Date.now()):"انتهت") : "بدون انتهاء"}</small></div><button class="btn btn-light" onclick="pc80Clear()">إيقاف</button></div>` : ""}
      <textarea id="pc80Text" maxlength="160" placeholder="اكتب الرسالة (حتى 160 حرفاً)"></textarea>
      <label>مدة العرض</label>
      <div class="pc80-chips" id="pc80Dur">${PC80_DURATIONS.map(d=>`<button type="button" class="${pc80Draft.dur===d[1]?"on":""}" onclick="pc80Draft.dur=${d[1]};pc80ChipsRedraw()">${d[0]}</button>`).join("")}</div>
      <label>تظهر لـ</label>
      <div class="pc80-chips" id="pc80Aud">${[["all","الجميع"],["chefs","الشيفات فقط"]].map(a=>`<button type="button" class="${pc80Draft.aud===a[0]?"on":""}" onclick="pc80Draft.aud='${a[0]}';pc80ChipsRedraw()">${a[1]}</button>`).join("")}</div>
      <button class="btn btn-main" onclick="pc80Publish()">نشر الرسالة</button>
    </section>
    <section class="premium-card pc80-set">
      <h3>صور السلايدر (${imgs.length} من 4)</h3>
      <p class="muted">تظهر بعد شرائح البيانات. بلا روابط. تُضغط الصورة تلقائياً.</p>
      <div class="pc80-imgs">
        ${imgs.map((x,i)=>`
          <div class="pc80-img">
            <img src="${x.img}" alt="">
            <input placeholder="عنوان (اختياري)" value="${escapeHtml(x.title||"")}" onchange="pc80EditSlide(${i},'title',this.value)">
            <label>من<input type="date" value="${pc80D(x.startMs)}" onchange="pc80EditSlide(${i},'startMs',this.value)"></label>
            <label>إلى<input type="date" value="${pc80D(x.endMs)}" onchange="pc80EditSlide(${i},'endMs',this.value)"></label>
            <button class="mini-danger" onclick="pc80DelSlide(${i})">حذف</button>
          </div>`).join("")}
        ${imgs.length<4 ? `<label class="pc80-add"><i class="fa-solid fa-plus"></i><span>إضافة صورة</span><input type="file" accept="image/*" hidden onchange="pc80AddSlide(this)"></label>` : ""}
      </div>
      <label>مدة الشريحة</label>
      <div class="pc80-chips">${[3,5,8].map(s=>`<button type="button" class="${(pc80Home.slideSeconds||5)===s?"on":""}" onclick="pc80SetSeconds(${s})">${s} ثوانٍ</button>`).join("")}</div>
    </section>`);
}
function pc80D(ms){ return ms ? new Date(ms).toISOString().slice(0,10) : ""; }
function pc80ChipsRedraw(){
  const d = document.getElementById("pc80Dur"), a = document.getElementById("pc80Aud");
  if(d) d.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on",PC80_DURATIONS[i][1]===pc80Draft.dur));
  if(a) a.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on",(i===0?"all":"chefs")===pc80Draft.aud));
}
async function pc80Publish(){
  const text = (document.getElementById("pc80Text")?.value||"").trim();
  if(!text){ showToast("اكتب نص الرسالة","error"); return; }
  const now = Date.now();
  try{
    await pc80Save({broadcast:{id:now, text, audience:pc80Draft.aud, createdAtMs:now, expiresAtMs: pc80Draft.dur ? now+pc80Draft.dur : 0}});
    showToast("تم نشر الرسالة"); renderSettingsHome();
  }catch(e){ console.error(e); showToast("تعذر النشر","error"); }
}
async function pc80Clear(){
  try{ await pc80Save({broadcast:null}); showToast("تم إيقاف الرسالة"); renderSettingsHome(); }
  catch(e){ console.error(e); showToast("تعذر الإيقاف","error"); }
}
async function pc80SaveSlides(list){
  try{ await pc80Save({slides:list}); }catch(e){ console.error(e); showToast("تعذر الحفظ","error"); }
}
function pc80EditSlide(i,key,val){
  const list = pc80Home.slides.map(x=>({...x}));
  if(!list[i]) return;
  list[i][key] = (key==="startMs"||key==="endMs") ? (val ? new Date(val+(key==="endMs"?"T23:59:59":"T00:00:00")).getTime() : 0) : val;
  pc80SaveSlides(list);
}
async function pc80DelSlide(i){
  if(!await pcConfirm("حذف هذه الصورة من السلايدر؟",{danger:true,title:"حذف صورة",okText:"نعم، احذف"})) return;
  await pc80SaveSlides(pc80Home.slides.filter((_,k)=>k!==i));
  renderSettingsHome();
}
function pc80SetSeconds(s){ pc80Save({slideSeconds:s}).then(()=>renderSettingsHome()); }

function pc80Compress(file){
  return new Promise((res,rej)=>{
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = ()=>{
      const W = 960, H = 480, c = document.createElement("canvas"); c.width = W; c.height = H;
      const k = Math.max(W/img.width, H/img.height), w = img.width*k, h = img.height*k;
      c.getContext("2d").drawImage(img,(W-w)/2,(H-h)/2,w,h);
      URL.revokeObjectURL(url);
      let q = .75, out = c.toDataURL("image/jpeg",q);
      while(out.length > 90000 && q > .3){ q -= .1; out = c.toDataURL("image/jpeg",q); }
      res(out);
    };
    img.onerror = rej; img.src = url;
  });
}
async function pc80AddSlide(input){
  const f = input.files && input.files[0]; if(!f) return;
  if((pc80Home.slides||[]).length >= 4){ showToast("الحد الأقصى 4 صور","warn"); return; }
  try{
    const img = await pc80Compress(f);
    await pc80SaveSlides([...(pc80Home.slides||[]), {id:Date.now(), img, title:"", startMs:0, endMs:0}]);
    showToast("تمت إضافة الصورة"); renderSettingsHome();
  }catch(e){ console.error(e); showToast("تعذر قراءة الصورة","error"); }
}

var PC84_GROUPS = [
  {title:"الفريق والتشغيل", rows:[
    {key:"branches", ico:"fa-building",   color:"#0A84FF", name:"الفروع",          sub:"إضافة الفروع وتعطيلها",          tabs:["branches"]},
    {key:"team",  ico:"fa-layer-group", color:"#4C920E", name:"الأقسام", sub:"الأقسام، أصناف كل قسم، الصرف الداخلي", tabs:["sections","secItems","internal"]},
    {key:"hr",    ico:"fa-id-card",     color:"#E5484D", name:"الموارد البشرية", sub:"الموظفون والشيفات، الحضور، الإجازات، المستندات", tabs:["hrEmp","hrAtt","hrReport","hrPayroll","hrLeave","hrDocs"]},
    {key:"tasks", ico:"fa-clipboard-check", color:"#AF52DE", name:"المهام",       sub:"النظافة والتشغيل",              tabs:["cleaning","operations"]}]},
  {title:"المحتوى", rows:[
    {key:"items", ico:"fa-box",         color:"#FF9500", name:"الأصناف",         sub:"المستودع، المنيو، Excel",        tabs:["warehouse","menu","excel"]},
    {key:"msg",   ico:"fa-bullhorn",    color:"#F2B01E", name:"الرسائل والسلايدر", sub:"رسالة جماعية وصور الرئيسية",     tabs:["home"]}]},
  {title:"النظام", rows:[
    {key:"sys",   ico:"fa-shield-halved", color:"#8E8E93", name:"النظام",        sub:"كلمات المرور، حول البرنامج",     tabs:["passwords","about"]}]}
];
var PC84_TAB_NAMES = {branches:"الفروع", sections:"الأقسام", chefs:"الشيفات", internal:"الصرف الداخلي", cleaning:"النظافة", operations:"التشغيل",
  secItems:"أصناف الأقسام", hrEmp:"الموظفون", hrAtt:"الحضور", hrReport:"تقرير الحضور والجزاءات", hrPayroll:"كشف المرتبات", hrLeave:"الطلبات والإجازات", hrDocs:"المستندات",
  warehouse:"المستودع", menu:"المنيو والإنتاج", excel:"Excel", home:"الرسالة والسلايدر", passwords:"كلمات المرور", about:"حول البرنامج"};

function pc84GroupOf(tab){
  for(const g of PC84_GROUPS) for(const r of g.rows) if(r.tabs.includes(tab)) return r;
  return null;
}

function pc51SettingsGroupsHtml(){
  return PC84_GROUPS.map(g=>({...g, rows:g.rows.map(r=>({...r, tabs:r.tabs.filter(pcSetCan)})).filter(r=>r.tabs.length)})).filter(g=>g.rows.length).map(g=>`
    <section class="pc84-group">
      <h2>${g.title}</h2>
      <div class="pc84-list">
        ${g.rows.map(r=>`
          <button type="button" class="pc84-row" onclick="openSettingsTab('${r.tabs[0]}')">
            <span class="pc84-tile" style="background:${r.color}"><i class="fa-solid ${r.ico}"></i></span>
            <span class="pc84-txt"><b>${r.name}</b><small>${r.sub}</small></span>
            <i class="fa-solid fa-chevron-left pc84-chev"></i>
          </button>`).join("")}
      </div>
    </section>`).join("");
}

function pc84Tabs(active){
  const g = pc84GroupOf(active);
  if(!g || g.tabs.length < 2) return "";
  const tabs = g.tabs.filter(pcSetCan);
  if(tabs.length < 2) return "";
  return `<nav class="pc84-tabs" aria-label="${g.name}">${tabs.map(t=>
    `<button type="button" class="${t===active?"on":""}" onclick="openSettingsTab('${t}')">${PC84_TAB_NAMES[t]}</button>`).join("")}</nav>`;
}

function settingsShell(active,title,bodyHtml){
  const isOverview = active === "overview";
  currentBackFn = isOverview ? "renderGateway()" : "renderSettingsOverview()";
  if(!isPhoneBack) history.pushState({page:"settings-"+active},"");
  const g = pc84GroupOf(active);
  app.innerHTML = `
    <main class="app pc32-settings-page">
      <section class="pc32-settings-head">
        <button type="button" onclick="${isOverview ? "renderGateway()" : "renderSettingsOverview()"}" aria-label="رجوع"><i class="fa-solid fa-arrow-right"></i></button>
        <div>
          <span>${isOverview ? "" : "الإعدادات"}</span>
          <h1>${escapeHtml(isOverview ? "الإعدادات" : (g ? g.name : title))}</h1>
        </div>
        <button type="button" onclick="renderGateway()" aria-label="الرئيسية"><i class="fa-solid fa-house"></i></button>
      </section>
      ${isOverview ? pc51SettingsGroupsHtml() : `${pc84Tabs(active)}<section class="pc32-settings-body">${bodyHtml}</section>`}
    </main>
    ${typeof pc18BottomNav === "function" ? pc18BottomNav("settings") : ""}`;
}

function pc85ReviewHtml(o){
  const r = o && o.receiveReview;
  if(!r) return "";
  const bad = (r.items||[]).filter(x=>x.ok === false);
  return `<div class="pc85-review ${bad.length?"bad":"ok"}">
    <b>${bad.length ? `الشيف أبلغ عن نقص في ${bad.length} ${bad.length===1?"صنف":"أصناف"}` : "الشيف أكّد استلام كل الأصناف"}</b>
    ${bad.length ? `<ul>${bad.map(x=>`<li>${escapeHtml(x.name||"")}</li>`).join("")}</ul>` : ""}
    ${r.note ? `<p>${pcNoteHtml(r.note)}</p>` : ""}
  </div>`;
}

var pc85Marks = {};
function pc85Mark(i,ok){
  pc85Marks[i] = ok;
  document.querySelectorAll(`[data-rv="${i}"] button`).forEach(b=>b.classList.toggle("on", (b.dataset.v==="1") === ok));
  document.querySelector(`[data-rv="${i}"]`)?.classList.toggle("bad", !ok);
}

async function pc60Receive(id){
  const o = warehouseOrders.find(x=>x.id===id);
  if(!o) return;
  const items = o.items || [];
  pc85Marks = {};
  items.forEach((_,i)=>{ pc85Marks[i] = true; });
  const rows = items.map((i,k)=>{
    const issued = (i.issuedQty===undefined||i.issuedQty===null) ? Number(i.qty) : Number(i.issuedQty);
    const short = issued !== Number(i.qty);
    return `<div class="pc85-row" data-rv="${k}">
      <div><b>${escapeHtml(i.name||"")}</b><small>${short?`مصروف ${pc60Num(issued)} من ${pc60Num(i.qty)}`:`${pc60Num(issued)}`} ${escapeHtml(i.unit||"")}</small></div>
      <span class="pc85-seg"><button type="button" data-v="1" class="on" onclick="pc85Mark(${k},true)">مكتمل</button><button type="button" data-v="0" onclick="pc85Mark(${k},false)">ناقص</button></span>
    </div>`;
  }).join("");
  const res = await pcSheet({
    title:"مراجعة الاستلام", icon:"fa-clipboard-check",
    body:`<p class="pc85-hint">تأكد أن كل صنف وصلك كاملاً</p><div class="pc85-list">${rows}</div>
      <textarea id="pc85Note" class="pc70-cartnote" placeholder="ملاحظة (اختياري)"></textarea>`,
    actions:[
      {label:"تأكيد الاستلام", kind:"btn-main", value:h=>({note:h.querySelector("#pc85Note").value.trim()})},
      {label:"إلغاء", kind:"btn-light", value:null}
    ]
  });
  if(!res || typeof res !== "object") return;
  try{
    const review = {items:items.map((i,k)=>({name:i.name||"", ok:pc85Marks[k]!==false})), note:res.note, atMs:Date.now()};
    const {db,doc,updateDoc} = window.firebaseDB;
    await updateDoc(doc(db,"warehouse_orders",id),{status:"تم الاستلام", receiveReview:review});
    showToast(review.items.some(x=>!x.ok) ? "تم الاستلام وأُبلغ المستودع بالنقص" : "تم تأكيد الاستلام");
    renderMyOrders();
  }catch(err){ console.error(err); showToast("تعذر تأكيد الاستلام","error"); }
}

function pc86Stock(item){
  const v = item && item.stockQty;
  return (v === null || v === undefined || v === "" || !isFinite(Number(v))) ? null : Number(v);
}
function pc86Find(orderItem){
  const list = warehouseItems||[];
  const nm = String(orderItem.name||orderItem.productName||"").trim();
  return list.find(w=>String(w.id)===String(orderItem.itemId||orderItem.id||"")) ||
         (orderItem.code ? list.find(w=>String(w.code||"")===String(orderItem.code)) : null) ||
         (nm ? list.find(w=>String(w.nameAr||w.name||"").trim()===nm) : null) || null;
}
function pc86Issued(orderItem, wItem){
  const q = Number(orderItem.issuedQty ?? orderItem.qty ?? 0);
  return pc70Conv(q, pc70Unit(orderItem.unit), pc70Unit(wItem.unit)) ;
}
function pc86StockLine(orderItem){
  const w = pc86Find(orderItem); const st = w ? pc86Stock(w) : null;
  if(st === null) return "";
  const need = pc86Issued(orderItem,w);
  return `<small class="pc86-stock ${need>st?"low":""}">المتوفر: ${pc60Num(st)} ${escapeHtml(w.unit||"")}${need>st?" (أقل من المطلوب)":""}</small>`;
}
async function pc86Deduct(items){
  try{
    const {db,doc,runTransaction} = window.firebaseDB;
    const sums = new Map();
    (items||[]).forEach(oi=>{
      const w=pc86Find(oi); if(!w) return;
      sums.set(w.id,(sums.get(w.id)||0)+pc86Issued(oi,w));
    });
    await runTransaction(db,async tx=>{
      const refs=[...sums.keys()].map(id=>doc(db,"warehouse_items",id));
      const snapshots=await Promise.all(refs.map(ref=>tx.get(ref)));
      snapshots.forEach((snap,i)=>{
        if(!snap.exists()) return;
        const stock=pc86Stock(snap.data()); if(stock===null) return;
        tx.update(refs[i],{stockQty:Math.max(0,pc70R(stock-sums.get(snap.id)))});
      });
    });
  }catch(e){ console.error(e); showToast("تم الصرف لكن تعذر تحديث الكمية المتاحة","warn"); }
}

function pc90ItemOut(orderItem){
  const w = pc86Find(orderItem);
  return !!w && pc90Unavailable(w);
}
function pc90OrderWarn(items){
  const n = (items||[]).filter(pc90ItemOut).length;
  return n ? `<div class="pc90-warn"><i class="fa-solid fa-triangle-exclamation"></i> ${n} ${n===1?"صنف":"أصناف"} غير متوفرة في هذا الطلب</div>` : "";
}
function pc90OutSummary(orders){
  const open = (orders||[]).filter(o=>o.status==="جديد" || !o.status);
  const names = new Set();
  open.forEach(o=>(o.items||[]).forEach(i=>{ if(pc90ItemOut(i)) names.add(i.name||i.productName||""); }));
  if(!names.size) return "";
  return `<div class="pc90-sum"><b><i class="fa-solid fa-triangle-exclamation"></i> أصناف غير متوفرة مطلوبة الآن (${names.size})</b>
    <div>${[...names].slice(0,12).map(n=>`<span class="pc90-tag">${escapeHtml(n)}</span>`).join("")}</div></div>`;
}

/* ===== Warehouse: consolidated pick list =====
 * Each section's order stays a separate order. This view adds up every open order item by item
 * (in the warehouse item's unit) so the warehouse sees, e.g., meat: 10 kg + 5 kg = 15 kg, with the
 * breakdown per section and order. Lines whose unit cannot be converted stay on their own row. */
var pc126Scope = "open", pc126BuyOnly = false;
function pc126Can(){return !pcEmpSessionRaw()||pcEmpIsAdmin()||pcCan("wh.open");}
function pc126SyncNote(){return typeof pcLoaded!=="undefined"&&(!pcLoaded.has("warehouse_orders")||!pcLoaded.has("warehouse_items"))?"بيانات مبدئية: لم يكتمل تحميل الطلبات أو أرصدة المستودع؛ قد تتغير الإجماليات.":"";}
function pc126Open(o){
  const status=String(o.status||"").trim(),issue=String(o.issueStatus||"").trim();
  if(["محذوف","ملغي","ملغى","مرفوض","تم الإلغاء","تم الاستلام","تم الصرف","تم التسليم","جاهز","مكتمل"].includes(status)||["تم الصرف","صرف جزئي","لم يصرف","تم التسليم"].includes(issue)||Number(o.issuedAtMs||0)>0)return false;
  const fresh=!status||status==="جديد",progress=issue.includes("قيد")||["قيد الصرف","قيد التجهيز"].includes(status);
  return pc126Scope==="new"?fresh&&!progress:fresh||progress;
}
function pc126Item(it){
  const all=warehouseItems||[],id=String(it.itemId||it.id||""),code=String(it.code||it.itemCode||"").trim(),name=String(it.name||it.productName||"").trim();
  const matches=id?all.filter(w=>String(w.id)===id):code?all.filter(w=>String(w.code||"").trim()===code):all.filter(w=>String(w.nameAr||w.name||"").trim()===name);
  return {item:matches.length===1?matches[0]:null,ambiguous:matches.length>1,id,code,name};
}
function pc126Rows(){
  if(!pc126Can())return {orders:[],rows:[],skipped:0};
  const source=Array.isArray(pcRaw.warehouseOrders)?pcRaw.warehouseOrders:(warehouseOrders||[]),map=new Map(),seen=new Set(),orders=[];
  let skipped=0;
  source.forEach((o,oi)=>{
    const orderKey=o.id||`row-${oi}`;
    if(seen.has(orderKey)||!pc126Open(o)||(pc19Branch!=="all"&&pcBranchOf(o)!==pc19Branch))return;
    seen.add(orderKey);let kept=false;
    (o.items||[]).forEach((it,ii)=>{
      const qty=Number(it.qty),resolved=pc126Item(it),w=resolved.item;
      if(!Number.isFinite(qty)||qty<=0||(!w&&!resolved.name&&!resolved.id&&!resolved.code)){skipped++;return;}
      const originalUnit=pc70Unit(it.unit||""),catalogUnit=pc70Unit(w?.unit||""),conversion=w&&catalogUnit?pcStoreConv(qty,originalUnit||catalogUnit,catalogUnit):{ok:false,q:qty};
      const unit=conversion.ok?catalogUnit:originalUnit,q=pc70R(conversion.q);
      if(!Number.isFinite(q)||q<=0){skipped++;return;}
      const identity=w?["catalog",String(w.id)]:resolved.ambiguous?["unresolved",orderKey,ii]:resolved.id?["id",resolved.id]:resolved.code?["code",resolved.code]:["name",resolved.name];
      const key=JSON.stringify([...identity,unit]);
      if(!map.has(key))map.set(key,{key,w,name:w?(w.nameAr||w.name||resolved.name):resolved.name,code:w?.code||resolved.code,unit,total:0,by:[],cat:w?pc70Category("req",w):"أخرى",out:w?pc90Unavailable(w):false,compatible:!!conversion.ok,unresolved:resolved.ambiguous});
      const r=map.get(key);r.total=pc70R(r.total+q);kept=true;
      r.by.push({sec:o.section||"قسم غير محدد",branchId:pcBranchOf(o),br:pcBranchName(pcBranchOf(o)),no:pc19OrderNo(o),q,id:o.id||"",orderKey,sourceQty:qty,sourceUnit:originalUnit||catalogUnit});
    });
    if(kept)orders.push(o);
  });
  const rows=[...map.values()];
  rows.forEach(r=>{r.stock=r.w&&r.compatible?pc86Stock(r.w):null;r.short=r.stock===null?null:Math.max(0,pc70R(r.total-r.stock));});
  return {orders,rows:rows.sort((a,b)=>String(a.cat).localeCompare(String(b.cat),"ar")||String(a.name).localeCompare(String(b.name),"ar")||String(a.unit).localeCompare(String(b.unit),"ar")),skipped};
}
function pc126Shown(rows){return pc126BuyOnly?rows.filter(r=>r.stock===null||r.short>0):rows;}
function pc126BySec(r){
  const groups=new Map();
  r.by.forEach(x=>{
    const key=JSON.stringify([x.branchId,x.sec]);
    if(!groups.has(key))groups.set(key,{label:x.sec+(pc19Branch==="all"?" · "+x.br:""),q:0,nos:[],orders:[]});
    const g=groups.get(key);g.q=pc70R(g.q+x.q);
    const existing=g.orders.find(y=>y.key===x.orderKey);
    if(existing)existing.q=pc70R(existing.q+x.q);else{g.orders.push({key:x.orderKey,id:x.id,no:x.no,q:x.q});g.nos.push(x.no);}
  });return [...groups.values()];
}
function pc126Html(){
  if(!pc126Can())return '<div class="pc19-empty">ليس لديك صلاحية عرض طلب المستودع المجمّع</div>';
  const {orders,rows,skipped}=pc126Rows(),sections=new Set(orders.map(o=>JSON.stringify([pcBranchOf(o),o.section||""]))),shown=pc126Shown(rows);
  const head=`<h3>الطلب المجمّع للأقسام</h3>${pc126SyncNote()?`<p role="status">${pc126SyncNote()}</p>`:""}<p class="pc85-hint">تُجمع الأصناف تلقائيًا من الطلبات المفتوحة للتجهيز، ويظهر نصيب كل قسم وأرقام طلباته. الصرف والتسليم والاستلام على كل طلب أصلي.</p>
    <div class="pc126-bar"><div class="pc60-chips"><button type="button" class="pc60-fchip ${pc126Scope==="open"?"active":""}" onclick="pc126Scope='open';drawWarehouseOrders()">الجديدة وقيد التجهيز</button><button type="button" class="pc60-fchip ${pc126Scope==="new"?"active":""}" onclick="pc126Scope='new';drawWarehouseOrders()">الجديدة فقط</button></div>
    <div class="pc126-acts"><label class="pc123-allbr"><input type="checkbox" ${pc126BuyOnly?"checked":""} onchange="pc126BuyOnly=this.checked;drawWarehouseOrders()"> الناقص أو رصيده غير مسجل</label><button type="button" class="btn btn-light" onclick="pc126Print()" ${shown.length?"":"disabled"}><i class="fa-solid fa-print"></i> طباعة الطلب المجمّع</button><button type="button" class="btn btn-light" onclick="pc126Excel()" ${shown.length?"":"disabled"}><i class="fa-solid fa-file-excel"></i> Excel</button></div></div>
    <div class="pc126-kpis"><span><b>${orders.length}</b> طلب أصلي</span><span><b>${sections.size}</b> قسم</span><span><b>${rows.length}</b> بند صنف/وحدة</span><span><b>${rows.filter(r=>pc126BySec(r).length>1).length}</b> صنف مشترك بين الأقسام</span></div>
    ${skipped?`<p role="alert">${skipped} بند بكمية أو بيانات غير صحيحة لم يدخل التجميع؛ راجع الطلبات الأصلية.</p>`:""}`;
  if(!rows.length)return head+'<div class="pc19-empty">لا توجد طلبات مفتوحة لتجميعها</div>';
  if(!shown.length)return head+'<div class="pc19-empty">الرصيد المسجل يغطي الكميات المطلوبة</div>';
  return head+pc126Table(shown,true)+'<p class="pc85-hint">العجز = إجمالي المطلوب − رصيد المستودع. الوحدات التي لا يمكن تحويلها تبقى في صفوف منفصلة برصيد «غير معروف». الطلبات المسلّمة أو الملغاة تخرج من التجميع تلقائيًا.</p>';
}
function pc126Table(rows,links){
  return `<div class="pc122-wrap"><table class="pc122-t pc126-t"><thead><tr><th>الصنف وتوزيعه على الأقسام</th><th>الوحدة</th><th>الرصيد الفعلي</th><th>إجمالي المطلوب</th><th>العجز</th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.short>0?"pc126-low":""}"><td class="pc122-name"><b>${escapeHtml(r.name||"صنف غير معروف")}</b>${r.code?`<small>${escapeHtml(r.code)}</small>`:""}${r.unresolved?'<small>الصنف ملتبس — راجع الطلب الأصلي</small>':""}<div class="pc126-by">${pc126BySec(r).map(g=>`<span><b>${escapeHtml(g.label)}: ${pc60Num(g.q)} ${escapeHtml(r.unit)}</b><br>${g.orders.map(o=>links&&o.id?`<button type="button" class="pc126-order-link" data-id="${escapeHtml(o.id)}" onclick="pc126OpenOriginal(this.dataset.id)">طلب #${escapeHtml(o.no)} (${pc60Num(o.q)})</button>`:`طلب #${escapeHtml(o.no)} (${pc60Num(o.q)})`).join("، ")}</span>`).join("")}</div></td><td>${escapeHtml(r.unit)}</td><td>${r.stock===null?"غير معروف":pc60Num(r.stock)}</td><td class="pc126-tot">${pc60Num(r.total)}</td><td>${r.stock===null?"راجع الرصيد":pc60Num(r.short)}</td></tr>`).join("")}</tbody></table></div>`;
}
function pc126OpenOriginal(id){
  if(!pc126Can())return;
  const o=pcOrdFind(id);if(!o)return showToast("الطلب لم يعد موجودًا","error");
  pc19WarehouseTab="sum";renderOrder(id,"warehouse");
}
function pc126Print(){
  if(!pc126Can())return;
  const {orders,rows}=pc126Rows(),shown=pc126Shown(rows);if(!shown.length)return showToast("لا توجد أصناف ضمن الاختيار","warn");
  const ids=new Set(shown.flatMap(r=>r.by.map(x=>x.orderKey))),selected=orders.filter(o=>ids.has(o.id));
  const header=`${pc126SyncNote()?`<p><b>${pc126SyncNote()}</b></p>`:""}<p>التاريخ: ${escapeHtml(pcHrToday())} — ${pc19Branch==="all"?"كل الفروع":escapeHtml(pcBranchName(pc19Branch))} — ${pc126Scope==="new"?"الجديدة فقط":"الجديدة وقيد التجهيز"}${pc126BuyOnly?" — الناقص أو غير مسجل الرصيد":""}</p>`;
  const original=`<h3>طلبات الأقسام الأصلية</h3><table><thead><tr><th>رقم الطلب</th><th>الفرع</th><th>القسم</th><th>صاحب الطلب</th></tr></thead><tbody>${selected.map(o=>`<tr><td>${escapeHtml(pc19OrderNo(o))}</td><td>${escapeHtml(pcBranchName(pcBranchOf(o)))}</td><td>${escapeHtml(o.section||"قسم غير محدد")}</td><td>${escapeHtml(o.chefName||"")}</td></tr>`).join("")}</tbody></table>`;
  openPrintReport("الطلب المجمّع للمستودع",header+pc126Table(shown,false)+original+'<p>الكميات للتجهيز، وتسجيل الصرف والتسليم يتم لكل طلب أصلي على حدة. هذه القائمة تعكس حالة الطلبات وقت الطباعة.</p>');
}
function pc126Excel(){
  if(!pc126Can())return;
  if(typeof XLSX==="undefined")return showToast("مكتبة Excel غير متاحة الآن","error");
  const rows=pc126Shown(pc126Rows().rows);if(!rows.length)return showToast("لا توجد أصناف ضمن الاختيار","warn");
  const sum=rows.map(r=>({"حالة البيانات":pc126SyncNote()||"مكتملة المزامنة وقت الاستخراج","التصنيف":r.cat,"الصنف":r.name,"الكود":r.code,"الوحدة":r.unit,"الرصيد الفعلي":r.stock??"غير معروف","إجمالي المطلوب":r.total,"العجز":r.short??"غير معروف","توزيع الأقسام":pc126BySec(r).map(g=>`${g.label}: ${pc60Num(g.q)}`).join("؛ ")}));
  const det=rows.flatMap(r=>r.by.map(x=>({"الصنف":r.name,"الوحدة المجمعة":r.unit,"القسم":x.sec,"الفرع":x.br,"رقم الطلب":x.no,"معرف الطلب الأصلي":x.id,"الكمية بوحدة المستودع":x.q,"الكمية الأصلية":x.sourceQty,"الوحدة الأصلية":x.sourceUnit})));
  const buy=sum.filter((_,i)=>rows[i].stock===null||rows[i].short>0),wb=XLSX.utils.book_new();
  for(const [name,data] of [["الطلب المجمع",sum],["حسب القسم والطلب",det],["قائمة الشراء",buy.length?buy:[{"ملاحظة":"الرصيد المسجل يغطي المطلوب"}]]]){const sheet=XLSX.utils.json_to_sheet(data);sheet["!views"]=[{RTL:true}];XLSX.utils.book_append_sheet(wb,sheet,name);}
  XLSX.writeFile(wb,`warehouse-consolidated-${pcHrToday()}.xlsx`);
}

/* ===== Start (must stay last: all state above is initialised first) ===== */
/* ===== V9.4 Gateway and branches ===== */
function pcBranches(){
  const list = (branches||[]).slice();
  if(!list.some(b=>b.id==="main")) list.push({id:"main", name:"الفرع الرئيسي", active:true, virtual:true});
  return list.sort((a,b)=>(b.id==="main")-(a.id==="main") || (a.createdAtMs||0)-(b.createdAtMs||0));
}
function pcActiveBranches(){ return pcBranches().filter(b=>b.active !== false); }
function pcBranchOf(x){ return (x && x.branchId) || "main"; }
function pcBranchName(id){ return pcBranches().find(b=>b.id===id)?.name || "الفرع الرئيسي"; }
/* ===== V9.8 Branch scope: each branch sees only its own data ===== */
var PC_SCOPED = {chefSections:v=>chefSections=v, chefs:v=>chefs=v, warehouseOrders:v=>warehouseOrders=v, cleaningTasks:v=>cleaningTasks=v,
  cleaningLogs:v=>cleaningLogs=v, operationTasks:v=>operationTasks=v, operationLogs:v=>operationLogs=v, productionLogs:v=>productionLogs=v,
  wasteLogs:v=>wasteLogs=v, internalIssues:v=>internalIssues=v};
function pcInScope(list){ return pcScope === "all" ? list : list.filter(x=>pcBranchOf(x) === pcScope); }
function pcSetScope(id){
  pcScope = id;
  Object.keys(PC_SCOPED).forEach(k=>PC_SCOPED[k](pcInScope(pcRaw[k]||[])));
}
function pcSettingsEnter(){
  if(!pcActiveBranches().some(b=>b.id === settingsBranch)) settingsBranch = pcActiveBranches()[0]?.id || "main";
  pcSetScope(settingsBranch);
}
function pcSettingsBar(redraw){
  if(!pcMulti()) return "";
  return `<div class="pc60-chips pc96-sbar">${pcActiveBranches().map(b=>`<button type="button" class="pc60-fchip ${b.id===settingsBranch?"active":""}" data-b="${escapeHtml(b.id)}" onclick="pc96SettingsBranch(this.dataset.b,'${redraw}')">${escapeHtml(b.name||"")}</button>`).join("")}</div>`;
}
function pc96SettingsBranch(id,fn){ settingsBranch = id; pcSetScope(id); window[fn](); }
function pcPurgeChefCodes(list){
  const {db,doc,updateDoc,deleteField} = window.firebaseDB;
  list.filter(c=>c.code !== undefined && c.code !== null).forEach(c=>
    updateDoc(doc(db,"chefs",c.id), {code: deleteField ? deleteField() : null}).catch(()=>{}));
}
function pcMine(rec,chef=currentChef){
  if(!rec || !chef) return false;
  return rec.chefId ? rec.chefId === chef.id : (rec.chefName === chef.name && rec.section === chef.section);
}

/* ===== V9.9 Instant open: local cache of the last synced data ===== */
var PC_CACHE_KEY = "pcCache2", PC_CORE = ["chefs","chef_sections","warehouse_orders","production_logs"], pcLoaded = new Set(), pcHydrated = false, pcCacheTimer = null;
var PC_SETTERS = {...PC_SCOPED, branches:v=>branches=v, warehouseItems:v=>warehouseItems=v, menuItems:v=>menuItems=v};
var PC_CACHE_RECENT = {warehouseOrders:1, productionLogs:1, wasteLogs:1, cleaningLogs:1, operationLogs:1, internalIssues:1};
function pcSynced(){ return pcHydrated || PC_CORE.every(k=>pcLoaded.has(k)); }
function pcCacheSoon(){
  if(pcCacheTimer) return;
  pcCacheTimer = setTimeout(()=>{
    pcCacheTimer = null;
    const out = {};
    Object.keys(PC_SETTERS).forEach(k=>{
      const list = pcRaw[k]; if(!list) return;
      out[k] = PC_CACHE_RECENT[k] ? sortNewest(list.slice()).slice(0,80) : list;
    });
    try{ localStorage.setItem(PC_CACHE_KEY, JSON.stringify(out)); }catch(e){}
  }, 1500);
}
function pcHydrate(){
  try{
    const data = JSON.parse(localStorage.getItem(PC_CACHE_KEY) || "null");
    if(!data) return;
    Object.keys(data).forEach(k=>{ if(PC_SETTERS[k]){ pcRaw[k] = data[k]; PC_SETTERS[k](data[k]); } });
    pcHydrated = true;
  }catch(e){}
}
function pcStat(v){ return pcSynced() ? v : `<i class="pc97-sk"></i>`; }

function pcMulti(){ return pcActiveBranches().length > 1; }
function pcBranchTag(x){ return pcMulti() ? `<span class="pc96-branch"><i class="fa-solid fa-building"></i> ${escapeHtml(pcBranchName(pcBranchOf(x)))}</span>` : ""; }
function pcBranchChips(current,fn){
  if(!pcMulti()) return "";
  const all = [["all","كل الفروع"], ...pcBranches().map(b=>[b.id,b.name])];
  return `<div class="pc60-chips">${all.map(b=>`<button type="button" class="pc60-fchip ${current===b[0]?"active":""}" data-b="${escapeHtml(b[0])}" onclick="${fn}(this.dataset.b)">${escapeHtml(b[1]||"")}</button>`).join("")}</div>`;
}

function renderGateway(){
  pcSetScope("all");
  if(typeof ensureUxStyle === "function") ensureUxStyle();
  currentBackFn = "renderGateway()";
  currentChef = null;
  const doors = [
    ["fa-building","pc94-g","الفروع","جميع الفروع، ادخل أي فرع","renderBranches()"],
    ["fa-gear","pc94-s","الإعدادات","كل إعدادات النظام","renderSettingsGate()"],
    ["fa-shield-halved","pc94-o","الإدارة","جميع البيانات والتقارير","renderAdminGate()"],
    ["fa-boxes-stacked","pc94-w","المستودع","استقبال الطلبات والإشراف عليها","renderWarehouseGate()"],
    ["fa-calculator","pc94-a","المحاسبة","الموردين وحساباتهم والمبيعات","renderAccountingGate()"]];
  app.innerHTML = `
    <main class="app pc94-gate">
      <div class="pc94-brand">${pc50Logo()}<b>PROTEIN &amp; CARB</b><span>منظومة تشغيل المطاعم</span></div>
      <section class="pc94-doors">
        ${doors.map(d=>`
          <button type="button" class="pc94-door" onclick="${d[4]}">
            <span class="pc94-ic ${d[1]}"><i class="fa-solid ${d[0]}"></i></span>
            <span class="pc94-txt"><b>${d[2]}</b><small>${d[3]}</small></span>
            <i class="fa-solid fa-chevron-left pc94-chev"></i>
          </button>`).join("")}
      </section>
      <div class="pc94-foot">${pcLangButton()}${pc93Button("renderChat(false)","pc94-chat")}</div>
    </main>`;
}

function renderBranches(){
  const list = pcActiveBranches();
  pageLayout("الفروع", `
    ${pc60Bar({title:"الفروع", sub:"اختر الفرع", back:"renderGateway()"})}
    <section class="pc60-page pc94-list">
      ${list.map(b=>{
        const n = (pcRaw.chefs||[]).filter(c=>pcBranchOf(c)===b.id).length;
        return `<button type="button" class="pc94-row" data-id="${escapeHtml(b.id)}" onclick="pc94PickBranch(this.dataset.id)">
          <span class="pc94-av">${escapeHtml((b.name||"?").trim().charAt(0))}</span>
          <span class="pc94-txt"><b>${escapeHtml(b.name||"")}</b><small>${b.city?escapeHtml(b.city)+" • ":""}${n} موظف</small></span>
          <i class="fa-solid fa-chevron-left pc94-chev"></i></button>`;
      }).join("")}
    </section>`, "renderGateway()");
}
function pc94PickBranch(id){
  currentBranch = id;
  pcSetScope(id);
  renderHome();
}

function renderSettingsBranches(){
  settingsShell("branches","الفروع", `
    <div class="premium-toolbar"><button class="btn btn-main" onclick="pc94Edit()">إضافة فرع</button></div>
    <section class="pc94-list">
      ${pcBranches().map(b=>{
        const n = (pcRaw.chefs||[]).filter(c=>pcBranchOf(c)===b.id).length;
        return `<button type="button" class="pc94-row ${b.active===false?"off":""}" data-id="${escapeHtml(b.id)}" onclick="pc94Edit(this.dataset.id)">
          <span class="pc94-av">${escapeHtml((b.name||"?").trim().charAt(0))}</span>
          <span class="pc94-txt"><b>${escapeHtml(b.name||"")}</b><small>${b.id==="main"?"الأساسي • ":""}${b.city?escapeHtml(b.city)+" • ":""}${n} موظف${pcGeoBranch(b.id)?` • 📍 ${Number(b.geoRadius)||PC_GEO_DEF_RADIUS} م`:" • بدون موقع"}</small></span>
          <em class="pc94-tag ${b.active===false?"off":""}">${b.active===false?"معطّل":"نشط"}</em></button>`;
      }).join("")}
    </section>`);
}

async function pc94Edit(id){
  const b = id ? pcBranches().find(x=>x.id===id) : null;
  const body = `
    <label class="pc94-lb">اسم الفرع</label><input id="pc94Name" class="pc93-name" maxlength="40" value="${escapeHtml(b?.name||"")}" placeholder="مثال: فرع الشمال">
    <label class="pc94-lb">المدينة (اختياري)</label><input id="pc94City" class="pc93-name" maxlength="40" value="${escapeHtml(b?.city||"")}">
    ${b && b.id==="main" ? "" : `<label class="pc94-sw"><input id="pc94Active" type="checkbox" ${!b||b.active!==false?"checked":""}><span>نشط ويظهر في البوابة</span></label>`}
    <fieldset class="pc114-geo"><legend><i class="fa-solid fa-location-dot"></i> موقع الفرع</legend>
      <p class="pc85-hint">الحضور والصرف والجرد تُسجّل من داخل نطاق الفرع فقط. الطلبات تُسجّل موقعها للمراجعة. اتركه فارغًا لإيقاف التحقق.</p>
      <label class="pc94-lb" for="pc94Geo">رابط خرائط جوجل أو الإحداثيات</label>
      <input id="pc94Geo" class="pc93-name" dir="ltr" placeholder="https://www.google.com/maps/@24.71,46.67,17z أو 24.71, 46.67" value="${b && isFinite(b.geoLat) && b.geoLat !== null ? `${b.geoLat}, ${b.geoLng}` : ""}" oninput="pcGeoPreview()">
      <div class="pc114-row"><button type="button" class="btn btn-light" onclick="pcGeoUseHere()"><i class="fa-solid fa-location-crosshairs"></i> استخدم موقعي الحالي</button>
        <a id="pc94GeoLink" class="btn btn-light" target="_blank" rel="noopener" ${b && pcGeoBranch(b.id) ? `href="${pcGeoMapUrl(b.geoLat,b.geoLng)}"` : "hidden"}><i class="fa-solid fa-map"></i> عرض على الخريطة</a></div>
      <small id="pc94GeoSt" class="pc114-st"></small>
      <label class="pc94-lb" for="pc94Rad">النطاق المسموح (متر)</label>
      <input id="pc94Rad" class="pc93-name" type="number" min="30" max="2000" step="10" value="${escapeHtml(String(b?.geoRadius || PC_GEO_DEF_RADIUS))}">
    </fieldset>`;
  const v = await pcSheet({title:b?"تعديل الفرع":"فرع جديد", body, actions:[
    {label:"حفظ الفرع", kind:"btn-main", value:h=>({name:h.querySelector("#pc94Name").value.trim(), city:h.querySelector("#pc94City").value.trim(), active:h.querySelector("#pc94Active")?h.querySelector("#pc94Active").checked:true,
      geo:h.querySelector("#pc94Geo").value.trim(), rad:Number(h.querySelector("#pc94Rad").value||0)})},
    {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.name){ showToast("اكتب اسم الفرع","error"); return; }
  const gp = v.geo ? pcGeoParse(v.geo) : null;
  if(v.geo && !gp){ showToast("لم أتعرف على الإحداثيات — الصق الرابط الكامل من خرائط جوجل أو اكتب خط العرض، خط الطول","error"); return; }
  if(gp && !(v.rad >= 30 && v.rad <= 2000)){ showToast("النطاق بين 30 و2000 متر","error"); return; }
  const geo = gp ? {geoLat:gp.lat, geoLng:gp.lng, geoRadius:Math.round(v.rad), geoSetBy:pcStoreByName()||"", geoSetAtMs:Date.now()} : {geoLat:null, geoLng:null};
  const {db,doc,setDoc,addDoc,collection} = window.firebaseDB;
  try{
    if(b){ await setDoc(doc(db,"branches",b.id), {name:v.name, city:v.city, active:v.active, createdAtMs:b.createdAtMs||0, ...geo}, {merge:true}); }
    else await addDoc(collection(db,"branches"), {name:v.name, city:v.city, active:true, createdAtMs:Date.now(), ...geo});
    showToast("تم حفظ الفرع");
    setTimeout(()=>{ if(document.querySelector(".pc32-settings-page .pc94-list")) renderSettingsBranches(); }, 400);
  }catch(err){ console.error(err); showToast("تعذر حفظ الفرع","error"); }
}

/* Administrative departments (e.g. المستودع، الحسابات): an employee can belong to one, for HR and reports.
   They are company-wide, not per branch, and have no section stores, chefs or item lists. */
var PC_DEPTS_DEF = ["المستودع","الحسابات"];
function pcDepts(){ const d = systemSettings && Array.isArray(systemSettings.depts) ? systemSettings.depts : PC_DEPTS_DEF; return d.map(x=>String(x||"").trim()).filter(Boolean); }
function pc129Draw(){
  const box = document.getElementById("pc129Depts"); if(!box) return;
  const d = pcDepts();
  const n = name=>pcHrEmps().filter(e=>String(e.section||"").trim()===name && pcHrActive(e)).length;
  box.innerHTML = `<div class="pc129-card">
    <div class="pc129-head"><div><b>الأقسام الإدارية</b><small>لكل الفروع · للموظفين وتقارير الحضور فقط (بدون مستودع خام/إنتاج أو شيفات)</small></div>
      <button class="btn btn-light" onclick="pc129Add()"><i class="fa-solid fa-plus"></i> قسم إداري</button></div>
    <div class="pc129-list">${d.map(x=>`<span><b>${escapeHtml(x)}</b><small>${n(x)} موظف</small><button type="button" data-n="${escapeHtml(x)}" onclick="pc129Del(this.dataset.n)" aria-label="حذف"><i class="fa-solid fa-xmark"></i></button></span>`).join("") || `<em>لا توجد أقسام إدارية</em>`}</div>
  </div>`;
}
async function pc129Save(list){
  const {db,doc,setDoc} = window.firebaseDB;
  try{ await setDoc(doc(db,"settings","system"), {depts:list}, {merge:true}); systemSettings.depts = list; pc129Draw(); return true; }
  catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); return false; }
}
async function pc129Add(){
  const v = await pcSheet({title:"قسم إداري جديد", icon:"fa-sitemap", body:`<label class="pc94-lb">اسم القسم</label><input id="pc129N" class="pc93-name" maxlength="30" placeholder="مثال: المشتريات">`,
    actions:[{label:"إضافة", kind:"btn-main", value:h=>h.querySelector("#pc129N").value.trim()},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  const d = pcDepts();
  if(d.includes(v)){ showToast("القسم موجود","error"); return; }
  if((pcRaw.chefSections||chefSections||[]).some(x=>String(x.name||"").trim()===v)){ showToast("يوجد قسم مطبخ بنفس الاسم","error"); return; }
  if(await pc129Save([...d, v])) showToast(`تمت إضافة قسم ${v}`);
}
async function pc129Del(name){
  const n = pcHrEmps().filter(e=>String(e.section||"").trim()===name && pcHrActive(e)).length;
  if(!(await pcConfirm(`حذف القسم الإداري «${name}»؟${n ? ` عليه ${n} موظف — يبقى اسم القسم في ملفاتهم حتى تغيّره.` : ""}`,{title:"حذف قسم إداري", okText:"حذف", danger:true}))) return;
  if(await pc129Save(pcDepts().filter(x=>x!==name))) showToast("تم الحذف");
}

function pcSectionInBranch(s,branchId){ return pcBranchOf(s) === branchId; }
function pc95SectionBranches(s){
  const n = (chefs||[]).filter(c=>c.section===s.name && pcBranchOf(c)===pcBranchOf(s)).length;
  return `${n} شيف`;
}
async function pc95SectionEdit(id){
  const sec = id ? chefSections.find(x=>x.id===id) : null;
  const body = `
    <label class="pc94-lb">اسم القسم</label><input id="pc95Name" class="pc93-name" maxlength="30" value="${escapeHtml(sec?.name||"")}" placeholder="مثال: الحلا">
    <label class="pc94-lb">الأيقونة (إيموجي)</label><input id="pc95Icon" class="pc93-name" maxlength="4" value="${escapeHtml(sec?.icon||"")}" placeholder="🍰">`;
  const read = h=>({name:h.querySelector("#pc95Name").value.trim(), icon:h.querySelector("#pc95Icon").value.trim()});
  const actions = [{label:"حفظ القسم", kind:"btn-main", value:h=>({save:read(h)})}];
  if(sec) actions.push({label:"إضافة تصنيفات أصناف للقسم", kind:"btn-light", value:{cats:true}});
  if(sec) actions.push({label:"حذف القسم", kind:"btn-danger", value:{del:true}});
  actions.push({label:"إلغاء", kind:"btn-light", value:null});
  const v = await pcSheet({title:sec?"تعديل القسم":`قسم جديد — ${pcBranchName(settingsBranch)}`, body, actions});
  if(!v) return;
  if(v.cats) return pcSecAddCats(sec.name);
  const {db,doc,setDoc,addDoc,collection,serverTimestamp,deleteDoc} = window.firebaseDB;
  try{
    if(v.del){
      if(!(await pcConfirm(`حذف قسم ${sec.name}؟`,{title:"حذف القسم",danger:true,okText:"حذف"}))) return;
      await deleteDoc(doc(db,"chef_sections",sec.id)); showToast("تم حذف القسم"); return;
    }
    const d = v.save;
    if(!d.name){ showToast("اكتب اسم القسم","error"); return; }
    const data = {name:d.name, icon:d.icon||"🍽️"};
    if(sec) await setDoc(doc(db,"chef_sections",sec.id), data, {merge:true});
    else await addDoc(collection(db,"chef_sections"), {...data, branchId:settingsBranch, createdAt:serverTimestamp()});
    showToast("تم حفظ القسم");
  }catch(err){ console.error(err); showToast("تعذر حفظ القسم","error"); }
}

/* ===== V9.3 Team chat: one room for everyone ===== */
var PC93_KEEP_DAYS = 7, PC93_SHOW = 100, pc93Purged = false, pc93Who = null;
function pc93Store(k,v){
  try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; }
}
function pc93Device(){
  let id = pc93Store("pc93Id");
  if(!id){ id = "d"+Date.now().toString(36)+Math.random().toString(36).slice(2,8); pc93Store("pc93Id",id); }
  return id;
}
function pc93Sorted(){
  return (chatMessages||[]).filter(m=>m.text).sort((a,b)=>(a.createdAtMs||0)-(b.createdAtMs||0));
}
function pc93Unread(){
  const seen = Number(pc93Store("pc93Seen")||0), me = pc93Device();
  return (chatMessages||[]).filter(m=>(m.createdAtMs||0) > seen && m.senderId !== me).length;
}
function pc93Button(fn="renderChat(false)",cls=""){
  const n = pc93Unread();
  return `<button type="button" class="${cls}" onclick="${fn}" aria-label="الدردشة"><i class="fa-solid fa-comments"></i><em class="pc93-badge ${n?"":"hide"}">${n>99?"99+":n}</em></button>`;
}
function pc93Live(){
  if(document.getElementById("pc93Msgs")){ pc93Draw(); return; }
  const n = pc93Unread();
  document.querySelectorAll(".pc93-badge").forEach(b=>{ b.textContent = n>99?"99+":n; b.classList.toggle("hide",!n); });
}
function pc93Day(ms){
  const d = new Date(ms);
  if(d.toDateString() === new Date().toDateString()) return "اليوم";
  if(d.toDateString() === new Date(Date.now()-864e5).toDateString()) return "أمس";
  return d.toLocaleDateString("ar",{weekday:"long",day:"numeric",month:"long"});
}
function pc93Time(ms){ return new Date(ms).toLocaleTimeString("ar",{hour:"numeric",minute:"2-digit"}); }

function pc93Draw(){
  const box = document.getElementById("pc93Msgs");
  if(!box) return;
  const list = pc93Sorted().slice(-PC93_SHOW), me = pc93Device();
  const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 120 || !box.dataset.ready;
  let day = "", prev = null, html = "";
  list.forEach(m=>{
    const ms = m.createdAtMs || 0, d = pc93Day(ms), mine = m.senderId === me;
    if(d !== day){ html += `<div class="pc93-day"><span>${d}</span></div>`; day = d; prev = null; }
    const head = !mine && prev !== m.senderId;
    html += `<div class="pc93-msg ${mine?"me":""}">
      ${head ? `<small>${escapeHtml(m.name||"")}${m.section?` <i>${escapeHtml(m.section)}</i>`:""}</small>` : ""}
      <p>${pcNoteHtml(m.text)}<time>${pc93Time(ms)}</time></p></div>`;
    prev = m.senderId;
  });
  box.innerHTML = html || `<div class="pc93-empty"><i class="fa-solid fa-comments"></i><span>لا توجد رسائل بعد</span></div>`;
  box.dataset.ready = "1";
  if(stick) box.scrollTop = box.scrollHeight;
  const last = list.length ? list[list.length-1].createdAtMs||0 : 0;
  if(last > Number(pc93Store("pc93Seen")||0)) pc93Store("pc93Seen", String(last));
}

async function pc93Identity(chef){
  if(chef) return {name:chef.name||"", section:chef.section||""};
  let name = pc93Store("pc93Name");
  if(name) return {name, section:"الإدارة"};
  name = await pcSheet({title:"اسمك في الدردشة", body:`<input id="pc93Name" class="pc93-name" maxlength="30" placeholder="الاسم">`,
    actions:[{label:"حفظ", kind:"btn-main", value:h=>h.querySelector("#pc93Name").value.trim()},{label:"إلغاء", kind:"btn-light", value:""}]});
  if(!name) return null;
  pc93Store("pc93Name", name);
  return {name, section:"الإدارة"};
}

async function renderChat(fromChef){
  const who = await pc93Identity(fromChef ? currentChef : null);
  if(!who) return;
  pc93Who = who;
  const back = fromChef ? "renderChefDashboard(currentChef)" : "renderHome()";
  pageLayout("الدردشة", `
    ${pc60Bar({title:"دردشة الفريق", sub:who.name, back})}
    <section class="pc93">
      <div class="pc93-msgs" id="pc93Msgs"></div>
      <form class="pc93-send" onsubmit="pc93Send(event)">
        <textarea id="pc93Text" rows="1" maxlength="1000" placeholder="اكتب رسالة" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();this.form.requestSubmit();}"></textarea>
        <button type="submit" aria-label="إرسال"><i class="fa-solid fa-paper-plane"></i></button>
      </form>
    </section>`, back);
  pc93Draw();
  pc93Purge();
}

async function pc93Send(ev){
  ev.preventDefault();
  const input = document.getElementById("pc93Text");
  const text = input.value.trim();
  if(!text || !pc93Who) return;
  input.value = "";
  const {db,addDoc,collection} = window.firebaseDB;
  const msg = {text, name:pc93Who.name, section:pc93Who.section, senderId:pc93Device(), createdAtMs:Date.now()};
  chatMessages = chatMessages.concat([{...msg, id:"tmp"+msg.createdAtMs}]);
  pc93Draw();
  try{ await addDoc(collection(db,"chat_messages"), msg); }
  catch(err){ console.error(err); showToast("تعذر إرسال الرسالة","error"); }
}

function pc93Purge(){
  if(pc93Purged) return;
  pc93Purged = true;
  const {db,doc,deleteDoc} = window.firebaseDB, cut = Date.now() - PC93_KEEP_DAYS*864e5;
  (chatMessages||[]).filter(m=>m.id && (m.createdAtMs||0) < cut).slice(0,30)
    .forEach(m=>deleteDoc(doc(db,"chat_messages",m.id)).catch(()=>{}));
}

/* ===== V9.3 Unavailable items: supply requests from chefs ===== */
async function pc91Ask(kind,src){
  const name = pc60ItemName(kind,src);
  const ok = await pcSheet({title:"غير متوفر حالياً", icon:"fa-triangle-exclamation", tone:"warn",
    body:`<p>${escapeHtml(name)} غير متوفر في المستودع. هل تريد إضافته وإرسال طلب توفير للإدارة؟</p>`,
    actions:[{label:"طلب وإرسال للإدارة", kind:"btn-main", value:true},{label:"إلغاء", kind:"btn-light", value:false}]});
  if(!ok) return;
  pc60SetQty(kind,src.id,pc70Init(pc70DefUnit(kind,src)));
  const e = pc60Entry(kind,src.id);
  if(e){ e.supplyRequested = true; pc60RefreshRow(kind,src.id); }
}
function pc91Requests(){
  const names = new Set();
  (warehouseOrders||[]).filter(o=>o.status==="جديد" || !o.status).forEach(o=>(o.items||[]).forEach(i=>{
    if(i.supplyRequested && pc90ItemOut(i)) names.add(i.name||"");
  }));
  return [...names];
}

/* ===== V9.2 Excel import: preview, text cleaning, parallel save ===== */
var pc92Imp = null;

function pc92Clean(v){
  return String(v ?? "").normalize("NFKC").replace(/[​-‏‪-‮⁦-⁩﻿ـ]/g,"").replace(/\s+/g," ").trim();
}
function pc92Key(v){ return pc92Clean(v).toLowerCase(); }
function pc92HasAr(v){ return /[؀-ۿ]/.test(v); }

async function pc92ReadFile(file){
  if(!window.XLSX) throw new Error("مكتبة Excel غير محملة");
  const wb = /\.csv$/i.test(file.name)
    ? XLSX.read(await file.text(), {type:"string"})
    : XLSX.read(new Uint8Array(await file.arrayBuffer()), {type:"array", cellText:true});
  for(const name of wb.SheetNames){
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], {header:1, defval:"", raw:false, blankrows:false});
    if(rows.some(r=>r.some(c=>pc92Clean(c)))) return rows.map(r=>r.map(pc92Clean));
  }
  return [];
}

var PC92_FIELDS = {
  wh:[["code","الكود"],["ar","الاسم العربي"],["en","الاسم الإنجليزي"],["unit","الوحدة"],["category","التصنيف"],["qty","الكمية المتاحة"]],
  menu:[["code","الكود"],["ar","الاسم العربي"],["en","الاسم الإنجليزي"],["section","القسم"]]
};
var PC92_KEYS = {
  code:["code","كود","رمز","رقم الصنف","sku","باركود","barcode"],
  en:["english","انجليز","إنجليز","name en","name_en","en name"],
  ar:["arabic","عرب","اسم الصنف","اسم المنتج","الصنف","المنتج","الاسم","name","وصف"],
  unit:["unit","وحدة"],
  section:["section","قسم"],
  category:["category","تصنيف","فئة","نوع"],
  qty:["quantity","qty","كمية","رصيد","مخزون","stock"]
};

function pc92Detect(kind,rows){
  const fields = PC92_FIELDS[kind].map(f=>f[0]);
  const lower = rows.slice(0,10).map(r=>r.map(c=>String(c).toLowerCase()));
  let hIdx = -1, best = 0, map = {};
  lower.forEach((r,ri)=>{
    const m = {}, used = new Set();
    ["code","en","ar","unit","section","category","qty"].forEach(f=>{
      if(!fields.includes(f)) return;
      const ci = r.findIndex((h,i)=>!used.has(i) && h && PC92_KEYS[f].some(k=>h.includes(k)));
      if(ci >= 0){ m[f] = ci; used.add(ci); }
    });
    const n = Object.keys(m).length;
    if(n > best && (m.ar !== undefined || m.en !== undefined)){ best = n; hIdx = ri; map = m; }
  });
  if(hIdx < 0){
    const order = kind === "wh" ? ["code","ar","en","unit","category","qty"] : ["code","ar","en","section"];
    map = {}; order.forEach((f,i)=>{ if(i < (rows[0]||[]).length) map[f] = i; });
    return {header:-1, map};
  }
  return {header:hIdx, map};
}

function pc92Build(){
  const I = pc92Imp, cell = (r,f)=> I.map[f] === undefined || I.map[f] === "" ? "" : pc92Clean(r[I.map[f]]);
  const existing = I.kind === "wh" ? (warehouseItems||[]) : (menuItems||[]);
  const codes = new Set(existing.map(x=>pc92Key(x.code)).filter(Boolean));
  const names = new Set(existing.map(x=>pc92Key(x.nameAr||x.name)).filter(Boolean));
  const seenC = new Set(), seenN = new Set();
  const secNames = new Set((chefSections||[]).map(s=>pc92Key(s.name)));
  I.items = []; I.stats = {new:0, dup:0, empty:0, badSection:0};
  I.rows.slice(I.header+1).forEach((r,i)=>{
    let ar = cell(r,"ar"), en = cell(r,"en");
    if(ar && !en){
      const m = ar.match(/^(.*[؀-ۿ].*?)\s*[\/|]\s*([A-Za-z][A-Za-z0-9 &'().,-]*)$/);
      if(m){ ar = m[1].trim(); en = m[2].trim(); }
      else if(!pc92HasAr(ar)){ en = ar; ar = ""; }
    }
    const code = cell(r,"code");
    const it = {row:I.header+2+i, code, ar, en};
    if(!ar && !en){ it.status = "empty"; I.stats.empty++; I.items.push(it); return; }
    const nk = pc92Key(ar || en);
    if((code && (codes.has(pc92Key(code)) || seenC.has(pc92Key(code)))) || names.has(nk) || seenN.has(nk)){
      it.status = "dup"; I.stats.dup++; I.items.push(it); return;
    }
    if(code) seenC.add(pc92Key(code)); seenN.add(nk);
    if(I.kind === "wh"){
      it.unit = pc70Unit(cell(r,"unit")) || "حبة";
      it.category = cell(r,"category");
      const q = cell(r,"qty").replace(/,/g,""); it.qty = (q !== "" && isFinite(Number(q))) ? Number(q) : null;
    }else{
      it.section = cell(r,"section");
      if(it.section && !secNames.has(pc92Key(it.section))){ it.warn = "قسم غير معرّف"; I.stats.badSection++; }
    }
    it.status = "new"; I.stats.new++; I.items.push(it);
  });
}

async function pc92Open(kind,file){
  if(!file){ showToast("اختر ملف Excel أولاً","error"); return; }
  try{
    const rows = await pc92ReadFile(file);
    if(rows.length < 1){ showToast("الملف فارغ","error"); return; }
    const det = pc92Detect(kind,rows);
    pc92Imp = {kind, rows, header:det.header, map:det.map, name:file.name};
    pc92Build(); pc92Draw();
  }catch(err){ console.error(err); showToast("تعذر قراءة الملف","error"); }
}
function importWarehouseExcel(){ return pc92Open("wh", document.getElementById("warehouseExcelInput")?.files?.[0]); }
function importMenuExcel(){ return pc92Open("menu", document.getElementById("menuExcelInput")?.files?.[0]); }

function pc92Draw(){
  const I = pc92Imp; if(!I) return;
  const cols = I.rows.reduce((m,r)=>Math.max(m,r.length),0);
  const head = I.header >= 0 ? I.rows[I.header] : [];
  const colOpt = i=>`عمود ${i+1}${head[i] ? ": "+head[i].slice(0,18) : ""}`;
  const st = I.stats, back = `openSettingsTab('excel')`;
  const preview = I.items.slice(0,8);
  pageLayout("معاينة الاستيراد", `
    ${pc60Bar({title:"معاينة الاستيراد", sub:escapeHtml(I.name), back})}
    <section class="pc60-page has-bar pc92">
      <div class="pc92-stats">
        <div class="new"><b>${st.new}</b><span>جديد</span></div>
        <div><b>${st.dup}</b><span>مكرر (يُتجاوز)</span></div>
        <div><b>${st.empty}</b><span>فارغ</span></div>
      </div>
      ${st.badSection ? `<div class="pc90-warn">${st.badSection} صف قسمه غير معرّف في النظام</div>` : ""}
      <div class="pc60-card pc92-map">
        <b>ربط الأعمدة</b><small>راجع أن كل حقل يقرأ العمود الصحيح</small>
        ${PC92_FIELDS[I.kind].map(([f,l])=>`
          <label><span>${l}</span>
            <select onchange="pc92SetMap('${f}',this.value)"><option value="">بدون</option>${Array.from({length:cols},(_,i)=>`<option value="${i}" ${I.map[f]===i?"selected":""}>${escapeHtml(colOpt(i))}</option>`).join("")}</select></label>`).join("")}
      </div>
      <div class="pc50-section-title"><h2>أول ${preview.length} صفوف</h2></div>
      <div class="pc92-table">${preview.map(it=>`
        <div class="pc92-row ${it.status}">
          <span class="pc92-st">${it.status==="new"?"جديد":it.status==="dup"?"مكرر":"فارغ"}</span>
          <div><b>${escapeHtml(it.ar||it.en||"—")}</b><small>${escapeHtml([it.code,it.en&&it.ar?it.en:"",it.unit,it.category,it.section,it.qty!=null?it.qty:""].filter(v=>v!==""&&v!=null).join(" • "))}</small></div>
        </div>`).join("")}</div>
    </section>
    <div class="pc60-actionbar">
      <button type="button" class="btn btn-light" onclick="${back}">إلغاء</button>
      <button type="button" class="btn btn-main" id="pc92Save" ${st.new?"":"disabled"} onclick="pc92Save()">حفظ ${st.new} صنف</button>
    </div>`, back);
}
function pc92SetMap(f,v){
  pc92Imp.map[f] = v === "" ? undefined : Number(v);
  pc92Build();
  const y = window.scrollY; pc92Draw(); window.scrollTo(0,y);
}

async function pc92Save(){
  const I = pc92Imp; if(!I || pc60Busy) return;
  const list = I.items.filter(x=>x.status === "new");
  if(!list.length) return;
  pc60Busy = true;
  const btn = document.getElementById("pc92Save");
  let done = 0, failed = 0;
  try{
    const {db,addDoc,collection,serverTimestamp} = window.firebaseDB;
    const col = I.kind === "wh" ? "warehouse_items" : "menu_items";
    for(let i=0;i<list.length;i+=25){
      await Promise.all(list.slice(i,i+25).map(async it=>{
        const base = I.kind === "wh"
          ? {code:it.code, name:it.ar||it.en, nameAr:it.ar||it.en, nameEn:it.en, unit:it.unit, category:it.category||""}
          : {code:it.code, nameAr:it.ar||it.en, nameEn:it.en, section:it.section||""};
        if(I.kind === "wh" && it.qty != null) base.stockQty = it.qty;
        try{ await addDoc(collection(db,col),{...base, createdAt:serverTimestamp()}); done++; }catch(e){ failed++; console.error(e); }
      }));
      if(btn) btn.textContent = `جاري الحفظ ${Math.min(list.length,i+25)}/${list.length}`;
    }
    showToast(failed ? `تم حفظ ${done} وتعذر ${failed}` : `تم استيراد ${done} صنف`, failed ? "warn" : "success");
    pc92Imp = null;
    openSettingsTab(I.kind === "wh" ? "warehouse" : "menu");
  }catch(err){ console.error(err); showToast("توقف الحفظ","error"); }
  finally{ pc60Busy = false; }
}


/* ===== V10 Section stores: every section of a branch has a raw store and a production store =====
   Balances are never stored; they are recomputed from source documents so every figure is traceable:
   raw  (+) warehouse orders confirmed received (issued qty)      (−) raw waste, manual issues      (±) stock counts
   prod (+) production logs                                       (−) product waste, manual issues  (±) stock counts
   Each document belongs to the section written on it (orders, production and waste already carry `section`).
   Only documents dated on/after the branch's stockStartMs are counted (go-live date, set once per branch). */
var branchStockMoves = [];
var pcStoreView = "bal", pcStoreQ = "", pcStoreCur = "raw", pcStoreSec = "";
var PC_NO_SEC = "بدون قسم";
var PC_STORES = {
  raw:  {name:"مستودع الخام",   short:"خام",   icon:"fa-boxes-stacked", issueReasons:["صرف للإنتاج","استهلاك تشغيلي","تحويل لقسم آخر","تحويل لفرع آخر","أخرى"]},
  prod: {name:"مستودع الإنتاج", short:"إنتاج", icon:"fa-box-open",      issueReasons:["بيع / توزيع","وجبات موظفين","ضيافة","تحويل لقسم آخر","تحويل لفرع آخر","أخرى"]}
};

function pcStoreRawList(key, fallback){
  const raw = pcRaw && pcRaw[key];
  return Array.isArray(raw) ? raw : (Array.isArray(fallback) ? fallback : []);
}
function pcStoreMine(list){ return list.filter(x=>pcBranchOf(x) === currentBranch); }
function pcStoreBranch(){ return pcBranches().find(b=>b.id===currentBranch) || {id:currentBranch, virtual:true}; }
function pcStoreStart(){ return Number(pcStoreBranch().stockStartMs||0) || 0; }
function pcStoreMs(x){
  return Number(x && (x.timeMs || x.createdAtMs) || 0) || (typeof getTimeValue === "function" ? (getTimeValue(x)||0) : 0);
}
function pcStoreSecOf(x){ return String(x && x.section || "").trim() || PC_NO_SEC; }

/* Sections of the current branch, in setup order, de-duplicated by name. Any section that appears on
   counted documents but is no longer set up is still listed, so no balance is hidden. */
function pcStoreSections(){
  const names = [];
  const add = n=>{ n = String(n||"").trim(); if(n && !names.includes(n)) names.push(n); };
  pcStoreMine(pcStoreRawList("chefSections", chefSections)).forEach(s=>add(s.name));
  if(pcStoreStart()) ["raw","prod"].forEach(st=>pcStoreMoves(st).forEach(m=>add(m.section)));
  return names;
}

function pcStoreConv(q, from, to){
  if(!from || !to || from === to) return {ok:true, q:Number(q||0)};
  const a = PC70_UNITS[from], b = PC70_UNITS[to];
  if(a && b && a.fam === b.fam && a.fam !== "cnt") return {ok:true, q:pc70R(Number(q||0)*a.f/b.f)};
  return {ok:false, q:Number(q||0)};
}
/* Finished products: menu items, plus warehouse items flagged «منتج تام» (fg) for the sections in fgSecs. */
function pcFgWh(){ return (pcRaw.warehouseItems||warehouseItems||[]).filter(w=>w.fg); }
function pcProdAll(){ return [...(menuItems||[]), ...pcFgWh()]; }
function pcSecProducts(sec){
  sec = String(sec||"").trim();
  const ids = pcSecIds(sec, "prod");
  return pcProdAll().filter(i=>(ids && ids.has(String(i.id))) ||
    (i.fg ? (Array.isArray(i.fgSecs) && i.fgSecs.includes(sec)) : (!ids && String(i.section||"").trim()===sec)));
}
/* Warehouse items flagged «مادة خام لقسم آخر» for a section (no section chosen = every section). */
function pcRawForSec(sec){
  return (pcRaw.warehouseItems||warehouseItems||[]).filter(w=>w.asRaw && (!(Array.isArray(w.rawSecs) && w.rawSecs.length) || w.rawSecs.includes(sec)));
}
function pcStoreMenuFind(src){
  const list = pcProdAll();
  const nm = String(src.name || src.productName || "").trim();
  return list.find(m=>String(m.id)===String(src.itemId||src.id||"")) ||
         ((src.code||src.itemCode) ? list.find(m=>String(m.code||"")===String(src.code||src.itemCode)) : null) ||
         (nm ? list.find(m=>String(pc17ItemName(m)).trim()===nm) : null) || null;
}
function pcStoreCatalog(store){
  if(store !== "raw"){
    const p = pcSecProducts(pcStoreSec);
    return p.length || (typeof pcEmpLocked === "function" && pcEmpLocked()) ? p : pcProdAll();
  }
  const all = warehouseItems||[];
  const f = typeof pcSecFilter === "function" ? pcSecFilter(pcStoreSec, store, all) : null;
  const base = f || all;
  const extra = [...pcSemiForSec(pcStoreSec), ...(f ? pcRawForSec(pcStoreSec).filter(w=>!f.includes(w)) : [])];
  return extra.length ? [...base, ...extra] : base;
}
function pcStoreCatUnit(store, cat){
  return pc70Unit(cat && cat.unit) || (store === "prod" ? "حبة" : "");
}
/* Maps any source line to one item key in the store's catalog unit. Lines whose unit cannot be
   converted (e.g. كرتون vs حبة) are kept on their own key instead of being silently mixed. */
/* Semi-finished: a production item flagged «يُستخدم كمادة خام» also lives in raw stores (own key raw:m:<id>). */
function pcSemiList(){ return (menuItems||[]).filter(m=>m.asRaw); }
function pcIsSemi(cat){ return !!(cat && cat.asRaw && (menuItems||[]).includes(cat)); }
function pcSemiFind(src){
  const list = pcSemiList(), nm = String(src.name || src.productName || "").trim();
  return list.find(m=>String(m.id)===String(src.itemId||src.id||"")) ||
         ((src.code||src.itemCode) ? list.find(m=>String(m.code||"")===String(src.code||src.itemCode)) : null) ||
         (nm ? list.find(m=>String(pc17ItemName(m)).trim()===nm) : null) || null;
}
function pcSemiForSec(sec){ return pcSemiList().filter(m=>!(Array.isArray(m.rawSecs) && m.rawSecs.length) || m.rawSecs.includes(sec)); }
function pcStoreItem(store, src){
  const qty0 = Number(src.qty || 0);
  const unit0 = pc70Unit(src.unit || "");
  const cat = store === "raw" ? (src.srcKind === "menu" ? (pcSemiFind(src) || pc86Find(src)) : (pc86Find(src) || pcSemiFind(src))) : pcStoreMenuFind(src);
  if(cat){
    const semi = store === "raw" && pcIsSemi(cat);
    const cu = pcStoreCatUnit(semi ? "prod" : store, cat);
    const c = pcStoreConv(qty0, unit0 || cu, cu);
    const id = semi ? "m:" + cat.id : cat.id;
    const base = {itemId:cat.id, name:pc17ItemName(cat) || src.name || "", code:cat.code || "", ...(semi ? {srcKind:"menu"} : {})};
    return c.ok ? {...base, key:`${store}:${id}`, unit:cu || unit0, qty:c.q}
                : {...base, key:`${store}:${id}|${unit0}`, unit:unit0, qty:qty0};
  }
  const nm = String(src.name || src.productName || "").trim();
  return {itemId:"", key:`${store}:n:${nm}|${unit0}`, name:nm, code:src.code || src.itemCode || "", unit:unit0, qty:qty0};
}
function pcStoreWasteStore(w){
  if(w.store === "raw" || w.store === "prod") return w.store;
  return pc86Find({name:w.productName, code:w.itemCode}) ? "raw" : "prod";
}

/* All movements of one store type for the current branch (optionally one section), oldest first. */
function pcStoreMoves(store, sec){
  const start = pcStoreStart();
  const out = [];
  const keep = (ms, x)=>start && ms >= start && (!sec || pcStoreSecOf(x) === sec);
  if(store === "raw"){
    pcStoreMine(pcStoreRawList("warehouseOrders", warehouseOrders)).forEach(o=>{
      if(o.status !== "تم الاستلام") return;
      const ms = Number(o.receiveReview?.atMs || o.issuedAtMs || 0) || pcStoreMs(o);
      if(!keep(ms, o)) return;
      const lines = (o.items||[]).map(i=>pcStoreItem("raw", {...i, qty:(i.issuedQty ?? i.qty)})).filter(l=>l.qty);
      const short = (o.receiveReview?.items||[]).some(x=>x.ok === false);
      if(lines.length) out.push({ms, sign:1, type:"receipt", icon:"fa-truck", tone:"ok", section:pcStoreSecOf(o),
        title:`استلام طلب #${o.orderId||""}`, by:o.chefName||"", note:short ? "أُبلغ عن نقص عند الاستلام — راجع بجرد" : "", lines});
    });
  } else {
    pcStoreMine(pcStoreRawList("productionLogs", productionLogs)).forEach(l=>{
      if(l.noProduction) return;
      const ms = pcStoreMs(l);
      if(!keep(ms, l)) return;
      const lines = (l.items||[]).map(i=>pcStoreItem("prod", i)).filter(x=>x.qty);
      if(lines.length) out.push({ms, sign:1, type:"production", icon:"fa-kitchen-set", tone:"ok", section:pcStoreSecOf(l),
        title:"إنتاج", by:l.chefName||"", note:l.note||"", lines});
    });
  }
  if(store === "raw"){
    /* production draws its raw materials (recipe components) from the same section's raw store */
    pcStoreMine(pcStoreRawList("productionLogs", productionLogs)).forEach(l=>{
      if(l.noProduction) return;
      const ms = pcStoreMs(l);
      if(!keep(ms, l)) return;
      const c = Array.isArray(l.consume) ? {lines:l.consume, missing:l.consumeMissing||[]} : pc127ConsumeOf(l.items||[], true);
      const lines = (c.lines||[]).map(x=>pcStoreItem("raw", x)).filter(x=>x.qty);
      const miss = c.missing || [];
      if(lines.length || miss.length) out.push({ms, sign:-1, type:"consume", icon:"fa-blender", tone:"info", section:pcStoreSecOf(l),
        title:"استهلاك خامات للإنتاج", by:l.chefName||"", note:miss.length ? `بدون مكونات مسجلة (لم يُخصم خام): ${miss.join("، ")}` : "", lines, missing:miss});
    });
  }
  /* transfers between sections / branches: out when sent, in only after the receiver accepts */
  pcStoreRawList("stockTransfers", stockTransfers).forEach(t=>{
    const toStore = t.toStore || t.store;
    if(t.store !== store && toStore !== store) return;
    const fromHere = t.fromBranch === currentBranch && (!sec || (t.fromSec||PC_NO_SEC) === sec);
    const toHere = t.toBranch === currentBranch && (!sec || (t.toSec||PC_NO_SEC) === sec);
    const lines = (t.lines||[]).map(x=>({...x, qty:Number(x.qty||0)}));
    const got = t.status === "مستلم" || t.status === "مستلم بفروق";
    const diffs = pc127Diffs(t);
    const dNote = diffs.length ? `فروق استلام: ${diffs.map(d=>`${d.name} أُرسل ${pc60Num(d.sent)} واستُلم ${pc60Num(d.got)}`).join("، ")}${t.diffReason?` — ${t.diffReason}`:""}` : "";
    if(fromHere && t.store === store && (t.status === "مرسل" || got) && start && Number(t.sentAtMs||0) >= start)
      out.push({ms:Number(t.sentAtMs||0), sign:-1, type:"transferOut", icon:"fa-truck-arrow-right", tone:"warn", section:t.fromSec||PC_NO_SEC,
        title:`تحويل صادر #${t.no||""} إلى ${pcBranchName(t.toBranch)} · ${t.toSec||""}${t.status==="مرسل"?" (بانتظار الاستلام)":""}`, by:t.sentBy||"", note:[t.note, dNote].filter(Boolean).join(" · "), lines});
    if(toHere && toStore === store && got && start && Number(t.recvAtMs||0) >= start){
      const rl0 = Array.isArray(t.recvLines) ? t.recvLines.map(x=>({...x, qty:Number(x.qty||0)})).filter(x=>x.qty) : lines;
      const rl = toStore !== t.store ? rl0.map(x=>pcStoreItem(toStore, {...x, srcKind:t.store === "prod" ? "menu" : x.srcKind})) : rl0;
      if(rl.length) out.push({ms:Number(t.recvAtMs||0), sign:1, type:"transferIn", icon:"fa-truck-ramp-box", tone:diffs.length?"warn":"ok", section:t.toSec||PC_NO_SEC,
        title:`تحويل وارد #${t.no||""} من ${pcBranchName(t.fromBranch)} · ${t.fromSec||""}`, by:t.recvBy||"", note:[t.note, dNote].filter(Boolean).join(" · "), lines:rl});
    }
  });
  pcStoreMine(pcStoreRawList("wasteLogs", wasteLogs)).forEach(w=>{
    if(pcStoreWasteStore(w) !== store) return;
    const ms = pcStoreMs(w);
    if(!keep(ms, w)) return;
    const line = pcStoreItem(store, {name:w.productName, code:w.itemCode, qty:w.qty, unit:w.unit});
    if(line.qty) out.push({ms, sign:-1, type:"waste", icon:"fa-trash-can", tone:"warn", section:pcStoreSecOf(w),
      title:"هدر", by:w.chefName||"", note:w.reason||"", lines:[line]});
  });
  pcStoreMine(pcStoreRawList("branchStockMoves", branchStockMoves)).forEach(m=>{
    if(m.store !== store || m.cancelled) return;
    const ms = pcStoreMs(m);
    if(!keep(ms, m)) return;
    const lines = (m.lines||[]).map(x=>({...x, qty:Number(x.qty||0)}));
    if(m.type === "purchase") out.push({ms, sign:1, type:"purchase", icon:"fa-file-invoice", tone:"ok", section:pcStoreSecOf(m),
      title:`فاتورة مشتريات #${m.invoiceRef||""}`, by:m.by||"", note:m.note||"", lines});
    else if(m.type === "count") out.push({ms, sign:1, type:"count", icon:"fa-clipboard-list", tone:"info", section:pcStoreSecOf(m),
      title:"جرد فعلي", by:m.by||"", note:m.note||"", lines, geo:m.geo});
    else out.push({ms, sign:-1, type:"issue", icon:"fa-right-from-bracket", tone:"info", section:pcStoreSecOf(m),
      title:m.reason || "صرف", by:m.by||"", note:m.note||"", lines, geo:m.geo});
  });
  return out.sort((a,b)=>a.ms-b.ms);
}

function pcStoreBalances(store, sec){
  const map = {};
  pcStoreMoves(store, sec).forEach(m=>m.lines.forEach(l=>{
    const r = map[l.key] || (map[l.key] = {key:l.key, itemId:l.itemId||"", name:l.name, code:l.code||"", unit:l.unit, qty:0, inQ:0, outQ:0, lastMs:0});
    const q = m.sign * Number(l.qty||0);
    r.qty = pc70R(r.qty + q);
    if(q >= 0) r.inQ = pc70R(r.inQ + q); else r.outQ = pc70R(r.outQ - q);
    r.lastMs = Math.max(r.lastMs, m.ms);
  }));
  return Object.values(map).sort((a,b)=>String(a.name).localeCompare(String(b.name),"ar"));
}
function pcStoreStat(store, sec){
  const bal = pcStoreBalances(store, sec);
  return {items:bal.filter(r=>r.qty !== 0).length, neg:bal.filter(r=>r.qty < 0).length};
}

/* ----- Branch home card ----- */
function pcStoreSub(){
  const n = pcStoreSections().length;
  if(!pcStoreStart()) return `${n} قسم · الشيفات والطلبات`;
  const neg = pcStoreNeg();
  return `${n} قسم · خام وإنتاج${neg ? ` · ${neg} رصيد سالب` : ""}`;
}
function pcStoreNeg(){
  return pcStoreStart() ? pcStoreStat("raw").neg + pcStoreStat("prod").neg : 0;
}
function pcStoreHomeCard(){
  const neg = pcStoreNeg();
  return pc61Card("fa-layer-group","الأقسام",pcStoreSub(),"renderStoreSections()", neg||"", neg ? "warn" : "");
}

/* ----- Sections list ----- */
function renderStoreSections(){
  pageLayout("الأقسام", `
    ${pc60Bar({title:"الأقسام", sub:pcBranchName(currentBranch), back:"renderHome()"})}
    <section class="pc60-page has-bar pc100-page"><div id="pcStoreSecBox"></div></section>`, "renderHome()");
  pcDrawStoreSections();
}
function pcDrawStoreSections(){
  const box = document.getElementById("pcStoreSecBox");
  if(!box) return;
  const on = !!pcStoreStart();
  const secs = pcStoreSections();
  box.innerHTML = `
    ${on ? `<small class="pc100-since">الاحتساب من ${escapeHtml(new Date(pcStoreStart()).toLocaleDateString("ar-SA"))} · لكل قسم مستودع خام ومستودع إنتاج</small>` : pcStoreIntroHtml(true)}
    ${secs.length ? `<div class="pc100-secs">${secs.map(sec=>{
      const r = on ? pcStoreStat("raw", sec) : {items:0,neg:0}, p = on ? pcStoreStat("prod", sec) : {items:0,neg:0};
      const js = escapeHtml(JSON.stringify(sec));
      const nCh = pcStoreSecChefs(sec).length;
      return `<div class="pc100-sec ${r.neg||p.neg?"neg":""}">
        <button type="button" class="pc100-sec-head" onclick='renderBranchStore(${js},"raw")'>
          <b>${escapeHtml(sec)}</b><small>${nCh ? `${nCh} شيف` : "لا يوجد شيف"}${pc127Incoming(sec).length ? ` · <em class="pc127-in">${pc127Incoming(sec).length} تحويل وارد</em>` : ""}</small><i class="fa-solid fa-chevron-left"></i></button>
        ${on ? `<div class="pc100-sec-btns">
          <button type="button" onclick='renderBranchStore(${js},"raw")'>
            <i class="fa-solid ${PC_STORES.raw.icon}"></i><span>خام</span><em>${r.items} صنف${r.neg?` · ${r.neg} سالب`:""}</em></button>
          <button type="button" onclick='renderBranchStore(${js},"prod")'>
            <i class="fa-solid ${PC_STORES.prod.icon}"></i><span>إنتاج</span><em>${p.items} صنف${p.neg?` · ${p.neg} سالب`:""}</em></button>
        </div>` : ""}</div>`;
    }).join("")}</div>` : pc60Empty("fa-layer-group","لا توجد أقسام في هذا الفرع — أضفها من الإعدادات")}`;
}
function pcStoreIntroHtml(compact){
  if(compact) return `
    <div class="pc100-intro is-compact">
      <div><b>مستودعات الأقسام غير مفعّلة</b><p>الشيفات والطلبات تعمل الآن. فعّل المستودعات ليصبح لكل قسم مستودع خام ومستودع إنتاج.</p></div>
      <button type="button" class="btn btn-main" onclick="pcStoreActivate()">تفعيل</button>
    </div>`;
  return `
    <div class="pc100-intro">
      <span class="pc100-intro-ic"><i class="fa-solid fa-warehouse"></i></span>
      <b>مستودعات الأقسام غير مفعّلة لهذا الفرع</b>
      <p>عند التفعيل يصبح لكل قسم مستودع خام ومستودع إنتاج، ويبدأ احتساب الحركات من تاريخ التفعيل فقط، ولا تدخل البيانات القديمة في الأرصدة.
      بعد التفعيل سجّل جردًا افتتاحيًا لكل صنف موجود فعليًا في كل قسم.</p>
      <button type="button" class="btn btn-main" onclick="pcStoreActivate()">تفعيل مستودعات الفرع من الآن</button>
    </div>`;
}

/* ----- One section's store ----- */
function renderBranchStore(sec, store){
  pcStoreSec = String(sec||"").trim() || PC_NO_SEC;
  pcStoreCur = store === "prod" ? "prod" : "raw";
  pcStoreView = "bal"; pcStoreQ = "";
  pageLayout(pcStoreSec, `
    ${pc60Bar({title:pcStoreSec, sub:`${pcBranchName(currentBranch)} · مستودعات القسم`, back:"renderStoreSections()"})}
    <section class="pc60-page has-bar pc100-page"><div id="pcStoreBox"></div></section>`, "renderStoreSections()");
  pcDrawStore();
}

function pcDrawStore(){
  const box = document.getElementById("pcStoreBox");
  if(!box) return;
  const me = pcEmpLocked();
  const top = me ? pcEmpTopHtml(me) : pcStoreChefsHtml() + (pcStoreCan("order") ? `
    <button type="button" class="btn btn-main pc100-new" onclick="pcStoreNewOrder()"><i class="fa-solid fa-cart-plus"></i> طلب جديد من المستودع</button>` : "");
  if(!pcStoreStart()){ box.innerHTML = top + pcStoreIntroHtml(true); return; }
  const store = pcStoreCur;
  const y = window.scrollY;
  const head = top + `
    <div class="pc100-seg" role="tablist">
      ${["raw","prod"].map(st=>`<button type="button" role="tab" class="${store===st?"active":""}" onclick="pcStoreCur='${st}';pcStoreQ='';pcDrawStore()">
        <i class="fa-solid ${PC_STORES[st].icon}"></i> ${PC_STORES[st].name}</button>`).join("")}
    </div>
    <div class="pc100-head">
      <div class="pc60-chips">
        <button type="button" class="pc60-fchip ${pcStoreView==="bal"?"active":""}" onclick="pcStoreView='bal';pcDrawStore()">الأرصدة</button>
        <button type="button" class="pc60-fchip ${pcStoreView==="mov"?"active":""}" onclick="pcStoreView='mov';pcDrawStore()">الحركات</button>
      </div>
      <div class="pc100-acts">
        ${pcStoreCan("issue") ? `<button type="button" class="btn btn-light" onclick="pcStoreIssue()"><i class="fa-solid fa-right-from-bracket"></i> صرف</button>` : ""}
        ${pcStoreCan("issue") ? `<button type="button" class="btn btn-light" onclick="pc127Transfer()"><i class="fa-solid fa-truck-arrow-right"></i> تحويل</button>` : ""}
        ${pcStoreCan("count") ? `<button type="button" class="btn btn-main" onclick="renderStoreCount()"><i class="fa-solid fa-clipboard-list"></i> جرد</button>` : ""}
      </div>
    </div>
    <small class="pc100-since">الاحتساب من ${escapeHtml(new Date(pcStoreStart()).toLocaleDateString("ar-SA"))}</small>
    ${pc127PendingHtml(pcStoreSec)}${store === "raw" ? pc127MissingHtml(pcStoreSec) : ""}`;
  box.innerHTML = head + (pcStoreView === "bal" ? pcStoreBalHtml() : pcStoreMovHtml());
  window.scrollTo(0,y);
}

function pcStoreFilterRows(all){
  const q = pcStoreQ.trim();
  return all.filter(r=>(r.qty !== 0 || r.inQ || r.outQ) && (!q || pcMatchRank(q, r.name, [r.code]) >= 0));
}
function pcStoreBalHtml(){
  const all = pcStoreBalances(pcStoreCur, pcStoreSec);
  const neg = all.filter(r=>r.qty < 0).length;
  return `
    <label class="pc60-search pc100-search"><i class="fa-solid fa-magnifying-glass"></i>
      <input id="pcStoreSearch" type="search" placeholder="ابحث عن صنف أو كود" value="${escapeHtml(pcStoreQ)}"
        oninput="pcStoreQ=this.value;pcStoreDrawBalRows()" autocomplete="off"></label>
    ${neg ? `<div class="pc100-warn"><i class="fa-solid fa-triangle-exclamation"></i> ${neg} صنف برصيد سالب: صرف أكثر من الوارد المسجّل. راجع المستندات أو سجّل جردًا.</div>` : ""}
    <div id="pcStoreBalRows">${pcStoreBalRows(pcStoreFilterRows(all))}</div>`;
}
function pcStoreBalRows(rows){
  if(!rows.length) return pc60Empty("fa-folder-open","لا توجد أرصدة بعد — ابدأ بجرد افتتاحي");
  return `<div class="pc100-list">${rows.map(r=>`
    <div class="pc100-row ${r.qty<0?"neg":""}">
      <div><b>${escapeHtml(r.name)}</b><small>${escapeHtml(r.code||"")} · وارد ${pc60Num(r.inQ)} · منصرف ${pc60Num(r.outQ)}</small></div>
      <strong>${pc60Num(r.qty)} <em>${escapeHtml(r.unit||"")}</em></strong>
    </div>`).join("")}</div>`;
}
function pcStoreDrawBalRows(){
  const el = document.getElementById("pcStoreBalRows");
  if(el) el.innerHTML = pcStoreBalRows(pcStoreFilterRows(pcStoreBalances(pcStoreCur, pcStoreSec)));
}

function pcStoreMovHtml(){
  const moves = pcStoreMoves(pcStoreCur, pcStoreSec).slice().reverse().slice(0,150);
  if(!moves.length) return pc60Empty("fa-clock-rotate-left","لا توجد حركات منذ التفعيل");
  return `<div class="pc60-timeline pc100-mov">${moves.map(m=>`
    <div class="pc60-tl ${m.tone}">
      <span class="pc60-tl-icon"><i class="fa-solid ${m.icon}"></i></span>
      <div><b>${escapeHtml(m.title)}${m.by?` · ${escapeHtml(m.by)}`:""}</b>${pcGeoTag(m.geo)}
        <small>${m.lines.map(l=>{
          const v = m.type === "count" ? `${l.qty>=0?"+":""}${pc60Num(l.qty)}` : `${m.sign<0?"−":"+"}${pc60Num(l.qty)}`;
          return `${escapeHtml(l.name)} ${v} ${escapeHtml(l.unit||"")}${m.type==="count"?` (دفتري ${pc60Num(l.book)} ← فعلي ${pc60Num(l.actual)})`:""}`;
        }).join("، ")}</small>
        ${m.note?`<small class="pc100-note">${pcNoteHtml(m.note)}</small>`:""}</div>
      <time>${escapeHtml(new Date(m.ms).toLocaleString("ar-SA",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))}</time>
    </div>`).join("")}</div>`;
}

async function pcStoreActivate(){
  const b = pcStoreBranch();
  if(!(await pcConfirm(`تفعيل مستودعات الأقسام لفرع ${pcBranchName(currentBranch)} من الآن؟ لا يمكن تغيير تاريخ البداية من هذه الشاشة بعد التفعيل.`,{title:"تفعيل المستودعات", okText:"تفعيل"}))) return;
  try{
    const {db,doc,setDoc} = window.firebaseDB;
    const data = {stockStartMs:Date.now()};
    if(b.virtual) Object.assign(data, {name:pcBranchName(currentBranch), active:true, createdAtMs:0});
    await setDoc(doc(db,"branches",currentBranch), data, {merge:true});
    if(b.virtual) branches = [...(branches||[]), {id:currentBranch, ...data}];
    else branches = (branches||[]).map(x=>x.id===currentBranch ? {...x, ...data} : x);
    showToast("تم تفعيل المستودعات — سجّل الجرد الافتتاحي لكل قسم");
    pcDrawStoreSections(); pcDrawStore();
  }catch(err){ console.error(err); showToast("تعذر التفعيل، تحقق من الاتصال","error"); }
}

function pcStoreItemPicker(store){
  return `<div class="pc128-wrap">${pcAcInput(store, "pc93-name", "اكتب حرفين أو أكثر من اسم الصنف أو الكود", "").replace('class="pc93-name"', 'id="pc100Item" class="pc93-name"')}</div>`;
}
function pcStoreItemPickerOld(store){
  const opts = pcStoreCatalog(store).map(c=>{
    const nm = pc17ItemName(c);
    return `<option value="${escapeHtml(nm + (c.code ? " — " + c.code : ""))}"></option>`;
  }).join("");
  return `<input id="pc100Item" class="pc93-name" list="pc100Cat" placeholder="اكتب اسم الصنف أو الكود واختر من القائمة" autocomplete="off">
    <datalist id="pc100Cat">${opts}</datalist>`;
}
function pcStorePicked(store, text){
  const t = String(text||"").trim();
  if(!t) return null;
  const hit = pcAcFind(store, t); if(hit) return hit;
  return pcStoreCatalog(store).find(c=>{
    const nm = pc17ItemName(c);
    return t === nm + (c.code ? " — " + c.code : "") || t === nm || (c.code && t === String(c.code));
  }) || null;
}
function pcStoreLineFor(store, cat, qty){
  const semi = store === "raw" && pcIsSemi(cat);
  return pcStoreItem(store, {itemId:cat.id, code:cat.code, name:pc17ItemName(cat), qty, unit:pcStoreCatUnit(semi ? "prod" : store, cat), ...(semi ? {srcKind:"menu"} : {})});
}
function pcStoreBookOf(store, key){
  return (pcStoreBalances(store, pcStoreSec).find(r=>r.key===key) || {qty:0}).qty;
}
/* Who is acting: the signed-in account when there is one, otherwise a typed name (remembered on the device). */
function pcAccountName(){ const e = typeof pcEmpCurrent === "function" ? pcEmpCurrent() : null; return e ? String(e.name||"").trim() : ""; }
function pcByField(id, label, compact){
  const me = pcAccountName();
  if(me) return `<input type="hidden" id="${id}" value="${escapeHtml(me)}"><p class="pc111-by"><i class="fa-solid fa-user-check"></i> ${escapeHtml(label.replace(/^اسم /,""))}: <b>${escapeHtml(me)}</b></p>`;
  return `${compact ? "" : `<label class="pc94-lb" for="${id}">${label}</label>`}<input id="${id}" class="pc93-name" maxlength="40" ${compact?`placeholder="${label}"`:""} value="${escapeHtml(pcStoreByName())}">`;
}
function pcStoreByName(){
  const me = pcAccountName(); if(me) return me;
  try{ return localStorage.getItem("pcStoreBy") || ""; }catch(e){ return ""; }
}
function pcStoreSaveBy(v){
  try{ localStorage.setItem("pcStoreBy", v); }catch(e){}
}

async function pcStoreIssue(){
  if(!pcStoreCan("issue")){ showToast("ليس لديك صلاحية الصرف","error"); return; }
  const store = pcStoreCur, S = PC_STORES[store];
  const v = await pcSheet({title:`صرف من ${S.name}`, icon:"fa-right-from-bracket", body:`
    <p class="pc85-hint">القسم: <b>${escapeHtml(pcStoreSec)}</b></p>
    <label class="pc94-lb">الصنف</label>${pcStoreItemPicker(store)}
    <label class="pc94-lb">الكمية (بوحدة الصنف)</label><input id="pc100Qty" class="pc93-name" type="text" inputmode="decimal" placeholder="0">
    <label class="pc94-lb">السبب</label>
    <select id="pc100Reason" class="pc93-name">${S.issueReasons.map(r=>`<option>${r}</option>`).join("")}</select>
    ${pcByField("pc100By","اسم المسؤول عن الصرف")}
    <label class="pc94-lb">ملاحظة (اختياري)</label><input id="pc100Note" class="pc93-name" maxlength="120">`,
    actions:[
      {label:"تسجيل الصرف", kind:"btn-main", value:h=>({item:h.querySelector("#pc100Item").value, qty:h.querySelector("#pc100Qty").value,
        reason:h.querySelector("#pc100Reason").value, by:h.querySelector("#pc100By").value.trim(), note:h.querySelector("#pc100Note").value.trim()})},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  const cat = pcStorePicked(store, v.item);
  const qty = Number(String(v.qty).replace(",", "."));
  if(!cat){ showToast("اختر الصنف من القائمة","error"); return; }
  if(!isFinite(qty) || qty <= 0){ showToast("اكتب كمية صحيحة أكبر من صفر","error"); return; }
  if(!v.by){ showToast("اكتب اسم المسؤول عن الصرف","error"); return; }
  const line = pcStoreLineFor(store, cat, qty);
  const book = pcStoreBookOf(store, line.key);
  if(qty > book && !(await pcConfirm(`الرصيد الدفتري ${pc60Num(book)} ${line.unit} أقل من الكمية المصروفة. سيصبح الرصيد سالبًا. هل تتابع؟`,{title:"رصيد غير كافٍ", okText:"تسجيل رغم ذلك"}))) return;
  await pcStoreSave({store, type:"issue", reason:v.reason, by:v.by, note:v.note, lines:[line]}, "تم تسجيل الصرف");
}

async function pcStoreCount(){
  const store = pcStoreCur, S = PC_STORES[store];
  const v = await pcSheet({title:`جرد ${S.name}`, icon:"fa-clipboard-list", body:`
    <p class="pc85-hint">القسم: <b>${escapeHtml(pcStoreSec)}</b>. اكتب الكمية الموجودة فعليًا على الرف، ويسجّل النظام الفرق بين الدفتري والفعلي كتسوية جرد.</p>
    <label class="pc94-lb">الصنف</label>${pcStoreItemPicker(store)}
    <label class="pc94-lb">الكمية الفعلية (بوحدة الصنف)</label><input id="pc100Qty" class="pc93-name" type="text" inputmode="decimal" placeholder="0">
    ${pcByField("pc100By","اسم القائم بالجرد")}
    <label class="pc94-lb">ملاحظة (اختياري)</label><input id="pc100Note" class="pc93-name" maxlength="120" placeholder="مثال: جرد افتتاحي">`,
    actions:[
      {label:"متابعة", kind:"btn-main", value:h=>({item:h.querySelector("#pc100Item").value, qty:h.querySelector("#pc100Qty").value,
        by:h.querySelector("#pc100By").value.trim(), note:h.querySelector("#pc100Note").value.trim()})},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  const cat = pcStorePicked(store, v.item);
  const actual = Number(String(v.qty).replace(",", "."));
  if(!cat){ showToast("اختر الصنف من القائمة","error"); return; }
  if(String(v.qty).trim() === "" || !isFinite(actual) || actual < 0){ showToast("اكتب الكمية الفعلية (صفر أو أكثر)","error"); return; }
  if(!v.by){ showToast("اكتب اسم القائم بالجرد","error"); return; }
  const base = pcStoreLineFor(store, cat, actual);
  const book = pcStoreBookOf(store, base.key);
  const diff = pc70R(actual - book);
  if(!(await pcConfirm(`${pcStoreSec} · ${base.name}: الدفتري ${pc60Num(book)} · الفعلي ${pc60Num(actual)} · الفرق ${diff>=0?"+":""}${pc60Num(diff)} ${base.unit}`,{title:"تأكيد الجرد", okText:"اعتماد الجرد"}))) return;
  await pcStoreSave({store, type:"count", by:v.by, note:v.note, lines:[{...base, qty:diff, book, actual}]},
    diff ? "تم اعتماد الجرد وتسجيل الفرق" : "تم اعتماد الجرد — لا يوجد فرق");
}

async function pcStoreSave(rec, okMsg){
  if(pc60Busy) return;
  const g = await pcGeoCheck(currentBranch, rec.type === "count" ? "الجرد" : "الصرف");
  if(!g) return;
  pc60Busy = true;
  try{
    pcStoreSaveBy(rec.by);
    const {db,addDoc,collection,serverTimestamp} = window.firebaseDB;
    const lines = rec.lines.map(l=>({key:l.key, itemId:l.itemId||"", code:l.code||"", name:l.name||"", unit:l.unit||"", qty:pc70R(l.qty),
      ...(rec.type==="count" ? {book:pc70R(l.book), actual:pc70R(l.actual)} : {})}));
    const now = Date.now();
    await addDoc(collection(db,"branch_stock_moves"), {branchId:currentBranch, section:pcStoreSec === PC_NO_SEC ? "" : pcStoreSec,
      store:rec.store, type:rec.type, reason:rec.reason||"", by:rec.by, note:rec.note||"", lines, ...(g.geo ? {geo:g.geo} : {}),
      createdAtMs:now, timeMs:now, createdAtText:nowText(), createdAt:serverTimestamp()});
    showToast(okMsg);
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
  finally{ pc60Busy = false; pcDrawStore(); }
}

/* ===== Warehouse category picker: a real list (works on every phone), standard categories + any used ones ===== */
function pcCatHidden(){ return new Set(Array.isArray(systemSettings?.catHidden) ? systemSettings.catHidden : []); }
function pcCatNames(){
  const hid = pcCatHidden();
  const set = new Set(PC70_CATS.map(c=>c[0]).filter(c=>!hid.has(c)));
  (pcRaw.warehouseItems||warehouseItems||[]).forEach(w=>{ const c = String(w.category||"").trim(); if(c) set.add(c); });
  return [...set];
}
/* ===== Category manager: rename or delete a warehouse category =====
 * Categories are text on each item. Rename = rewrite it on every item that has it. Delete = move its
 * items to another category (or none). A built-in category name is also hidden from lists and from
 * the automatic name-based guess, so it does not come back. */
function pc132Counts(){
  const c = {};
  (pcRaw.warehouseItems||warehouseItems||[]).forEach(w=>{ const k = String(w.category||"").trim(); if(k) c[k] = (c[k]||0)+1; });
  return c;
}
function pc132Html(){
  const cnt = pc132Counts(), names = pcCatNames().sort((a,b)=>(cnt[b]||0)-(cnt[a]||0) || a.localeCompare(b,"ar"));
  const none = (pcRaw.warehouseItems||warehouseItems||[]).filter(w=>!String(w.category||"").trim()).length;
  return `<div class="pc132-list">${names.map(n=>`<div class="pc132-row">
      <span><b>${escapeHtml(n)}</b><small>${cnt[n]||0} صنف</small></span>
      <button type="button" class="mini-btn" data-n="${escapeHtml(n)}" onclick="pc132Rename(this.dataset.n)"><i class="fa-solid fa-pen"></i> تعديل الاسم</button>
      <button type="button" class="mini-danger" data-n="${escapeHtml(n)}" onclick="pc132Delete(this.dataset.n)"><i class="fa-solid fa-trash"></i> حذف</button>
    </div>`).join("")}</div>
    ${none ? `<p class="pc85-hint">${none} صنف بدون تصنيف (يُخمَّن تصنيفهم من الاسم).</p>` : ""}`;
}
function pc132Open(){
  pcSheet({title:"إدارة التصنيفات", icon:"fa-tags", body:`<div id="pc132Box">${pc132Html()}</div>`, actions:[{label:"إغلاق", kind:"btn-light", value:null}]});
}
function pc132Refresh(){ const b = document.getElementById("pc132Box"); if(b) b.innerHTML = pc132Html(); if(document.getElementById("warehouseItemsContainer")) drawWarehouseItems(); }
async function pc132Write(from, to){
  const items = (pcRaw.warehouseItems||warehouseItems||[]).filter(w=>String(w.category||"").trim() === from);
  const {db,doc,writeBatch,setDoc} = window.firebaseDB;
  for(let i = 0; i < items.length; i += 400){
    const b = writeBatch(db);
    items.slice(i, i+400).forEach(w=>b.update(doc(db,"warehouse_items",w.id), {category:to}));
    await b.commit();
  }
  items.forEach(w=>{ w.category = to; });
  if(PC70_CATS.some(c=>c[0]===from)){
    const hid = [...new Set([...pcCatHidden(), from])].filter(x=>x !== to);
    await setDoc(doc(db,"settings","system"), {catHidden:hid}, {merge:true});
    systemSettings.catHidden = hid;
  }else if(to && pcCatHidden().has(to)){
    const hid = [...pcCatHidden()].filter(x=>x !== to);
    await setDoc(doc(db,"settings","system"), {catHidden:hid}, {merge:true});
    systemSettings.catHidden = hid;
  }
  return items.length;
}
/* small sheet on top of the manager: resolves with the typed / chosen value */
function pc132Ask(title, body, okLabel, read, danger){
  return new Promise(res=>{
    const host = document.createElement("div");
    host.className = "pc132-ask";
    host.innerHTML = `<div class="pc132-card"><h3>${title}</h3>${body}<div class="pc132-acts"><button type="button" class="btn ${danger?"btn-danger":"btn-main"}" data-a="ok">${okLabel}</button><button type="button" class="btn btn-light" data-a="no">إلغاء</button></div></div>`;
    document.body.appendChild(host);
    host.addEventListener("click", e=>{ const a = e.target.closest("[data-a]")?.dataset.a; if(!a && e.target !== host) return; const v = a === "ok" ? read(host) : null; if(a === "ok" && v === undefined) return; host.remove(); res(a === "ok" ? v : null); });
    setTimeout(()=>host.querySelector("input,select")?.focus(), 50);
  });
}
async function pc132Rename(name){
  const v = await pc132Ask(`تعديل اسم التصنيف «${escapeHtml(name)}»`, `<label class="pc94-lb">الاسم الجديد</label><input id="pc132N" class="pc93-name" maxlength="40" value="${escapeHtml(name)}">`, "حفظ",
    h=>{ const t = h.querySelector("#pc132N").value.trim(); if(!t){ showToast("اكتب الاسم","error"); return undefined; } return t; });
  if(!v || v === name) return;
  const exists = pcCatNames().includes(v);
  if(exists && !(await pc132Ask("دمج تصنيفين", `<p class="pc85-hint">يوجد تصنيف باسم «${escapeHtml(v)}». دمج «${escapeHtml(name)}» فيه؟</p>`, "دمج", ()=>true))) return;
  try{ const n = await pc132Write(name, v); showToast(`تم تغيير الاسم — ${n} صنف`); pc132Refresh(); }
  catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}
async function pc132Delete(name){
  const n = pc132Counts()[name] || 0;
  const others = pcCatNames().filter(x=>x !== name);
  const v = await pc132Ask(`حذف التصنيف «${escapeHtml(name)}»`, `
    ${n ? `<p class="pc85-hint">عليه ${n} صنف. اختر أين تنتقل هذه الأصناف (الأصناف نفسها لا تُحذف):</p>
      <select id="pc132To" class="pc93-name"><option value="">بدون تصنيف</option>${others.map(x=>`<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join("")}</select>`
        : `<p class="pc85-hint">لا توجد أصناف على هذا التصنيف.</p>`}`, "حذف التصنيف",
    h=>({to:h.querySelector("#pc132To")?.value || ""}), true);
  if(!v) return;
  try{
    const c = await pc132Write(name, v.to);
    if(!PC70_CATS.some(x=>x[0]===name) && !c){ /* custom with no items: nothing stored, disappears by itself */ }
    showToast(c ? `تم حذف التصنيف ونقل ${c} صنف إلى ${v.to || "بدون تصنيف"}` : "تم حذف التصنيف");
    pc132Refresh();
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}

function pcCatSelect(id, cur, guess){
  cur = String(cur||"").trim();
  const names = pcCatNames(); if(cur && !names.includes(cur)) names.push(cur);
  return `<select id="${id}" onchange="document.getElementById('${id}New').hidden = this.value !== '__new'; if(this.value==='__new') document.getElementById('${id}New').focus()">
    <option value="" ${cur?"":"selected"}>تلقائي حسب الاسم${guess && !cur ? ` (${escapeHtml(guess)})` : ""}</option>
    ${names.map(n=>`<option value="${escapeHtml(n)}" ${n===cur?"selected":""}>${escapeHtml(n)}</option>`).join("")}
    <option value="__new">+ تصنيف جديد…</option>
  </select><input id="${id}New" hidden placeholder="اكتب اسم التصنيف الجديد" maxlength="40">`;
}
function pcCatRead(id){
  const v = document.getElementById(id)?.value || "";
  return v === "__new" ? String(document.getElementById(id + "New")?.value || "").trim() : v.trim();
}

/* ===== Item autocomplete: type a few letters (anywhere in the name, code or English name) =====
 * Arabic letters are normalised (أ إ آ → ا، ة → ه، ى → ي، tashkeel removed) and every typed word must
 * appear, so "رز بس" finds "أرز بسمتي". The picked label is "name — code", which the pickers resolve. */
function pcNorm(t){
  return String(t||"").toLowerCase().replace(/[ً-ْـ]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/\s+/g," ").trim();
}
/* Partial-letter search: every typed word must appear somewhere in the item's names or code (Arabic letter
   forms normalised). Returns -1 for no match, else a rank: 0 starts with the text, 1 contains it, 2 words only. */
function pcMatchRank(q, name, extra){
  const t = pcNorm(q); if(!t) return 2;
  const nm = pcNorm(name), hay = pcNorm([name].concat(extra||[]).filter(Boolean).join(" "));
  if(!t.split(" ").every(w=>hay.includes(w))) return -1;
  return nm.startsWith(t) ? 0 : (nm.includes(t) ? 1 : 2);
}
var PC_AC = {
  prodHist: ()=>pc133Names(),
  raw: ()=>pcStoreCatalog("raw"), prod: ()=>pcStoreCatalog("prod"),
  store: ()=>pcStoreCatalog(pcStoreCur),
  wh: ()=>(pcRaw.warehouseItems||warehouseItems||[]),
  rawAll: ()=>[...(pcRaw.warehouseItems||warehouseItems||[]), ...pcSemiList()]
};
function pcAcLabel(c){ const nm = pc17ItemName(c) || c.nameAr || c.name || ""; return nm + (c.code ? " — " + c.code : ""); }
function pcAcFind(src, text){
  const t = String(text||"").trim(); if(!t) return null;
  const list = (PC_AC[src] || PC_AC.store)();
  return list.find(c=>pcAcLabel(c) === t) || list.find(c=>(pc17ItemName(c)||c.nameAr||c.name) === t) || list.find(c=>c.code && String(c.code) === t) || null;
}
function pcAc(inp){
  const src = inp.dataset.ac || "store";
  if(!inp.dataset.acid){ inp.dataset.acid = "a" + Math.random().toString(36).slice(2,8); }
  let box = document.querySelector(`.pc128-dd[data-for="${inp.dataset.acid}"]`);
  if(!box){ box = document.createElement("div"); box.className = "pc128-dd"; box.dataset.for = inp.dataset.acid; inp.insertAdjacentElement("afterend", box); }
  const q = pcNorm(inp.value);
  const words = q.split(" ").filter(Boolean);
  const list = (PC_AC[src] || PC_AC.store)();
  const hits = [];
  for(const c of list){
    const hay = pcNorm([pc17ItemName(c), c.nameAr, c.name, c.nameEn, c.code].filter(Boolean).join(" "));
    if(words.every(w=>hay.includes(w))){
      const nm = pcNorm(pc17ItemName(c)||c.nameAr||c.name);
      hits.push({c, score:(q && nm.startsWith(q)) ? 0 : (q && nm.includes(q) ? 1 : 2)});
      if(hits.length > 400) break;
    }
  }
  hits.sort((a,b)=>a.score-b.score || String(pc17ItemName(a.c)).localeCompare(String(pc17ItemName(b.c)),"ar"));
  const top = hits.slice(0, 30);
  if(!top.length){ box.innerHTML = q ? `<div class="pc128-none">لا يوجد صنف مطابق</div>` : ""; box.hidden = !q; return; }
  box.innerHTML = top.map(h=>`<button type="button" data-l="${escapeHtml(pcAcLabel(h.c))}" onmousedown="event.preventDefault()" onclick="pcAcPick(this)">
    <b>${escapeHtml(pc17ItemName(h.c)||h.c.nameAr||h.c.name||"")}</b><small>${pcIsSemi(h.c) ? `<em class="pc131-semi">نصف مصنّع</em> ` : ""}${escapeHtml([h.c.code, pc70Unit(h.c.unit)||h.c.unit].filter(Boolean).join(" · "))}</small></button>`).join("")
    + (hits.length > top.length ? `<div class="pc128-none">${hits.length - top.length} نتيجة أخرى — اكتب حروفًا أكثر</div>` : "");
  box.hidden = false;
}
function pcAcPick(btn){
  const box = btn.closest(".pc128-dd");
  const inp = document.querySelector(`[data-acid="${box.dataset.for}"]`);
  if(inp){ inp.value = btn.dataset.l; inp.dispatchEvent(new Event("change", {bubbles:true})); }
  box.hidden = true; box.innerHTML = "";
  const next = inp && inp.closest(".pc127-row")?.querySelector(".pc127-q") || (inp && document.getElementById("pc100Qty"));
  if(next) next.focus();
}
function pcAcBlur(inp){ setTimeout(()=>{ const box = document.querySelector(`.pc128-dd[data-for="${inp.dataset.acid}"]`); if(box){ box.hidden = true; } }, 180); }
function pcAcInput(src, cls, ph, val, onchange){
  return `<input class="${cls}" data-ac="${src}" placeholder="${ph}" value="${escapeHtml(val||"")}" autocomplete="off" oninput="pcAc(this)" onfocus="pcAc(this)" onblur="pcAcBlur(this)" ${onchange?`onchange="${onchange}"`:""}>`;
}

/* =========================== Recipes (BOM) & transfers ===========================
 * Recipe: a production item lists its raw components per ONE unit of the product (in each raw item's
 * unit). Producing N units draws N × component from the same section's raw store. The draw is
 * snapshotted on the production record (consume) so later recipe edits do not rewrite history;
 * records made before this used the current recipe.
 * Transfers: section → section (same or another branch), raw→raw or production→production.
 * Leaves the sender's store when sent; enters the receiver's store only when the receiver accepts.
 * Rejected / cancelled transfers return to the sender automatically. */
function pc127ConsumeOf(items, live){
  const lines = [], missing = [];
  (items||[]).forEach(it=>{
    const m = pcStoreMenuFind(it);
    const bom = m && Array.isArray(m.bom) ? m.bom.filter(c=>Number(c.qty) > 0) : [];
    if(!bom.length){ missing.push(String(it.name||it.productName||"")); return; }
    const mu = pc70Unit(m.unit) || "حبة";
    const c = pcStoreConv(Number(it.qty||0), pc70Unit(it.unit) || mu, mu);
    const n = c.ok ? c.q : Number(it.qty||0);
    bom.forEach(b=>lines.push({itemId:b.itemId||"", code:b.code||"", name:b.name||"", unit:b.unit||"", qty:pc70R(Number(b.qty)*n), forItem:String(it.name||""), ...(b.srcKind ? {srcKind:b.srcKind} : {})}));
  });
  return live ? {lines, missing} : lines;
}

var pc127BomSelf = "";
function pc127BomCard(it){
  pc127BomSelf = it.id || "";
  const bom = Array.isArray(it.bom) ? it.bom : [];
  const opts = (pcRaw.warehouseItems||warehouseItems||[]).map(w=>`<option value="${escapeHtml((w.nameAr||w.name||"") + (w.code ? " — " + w.code : ""))}"></option>`).join("");
  return `<div class="pc60-card pc127-bom">
    <label>مكونات الصنف (الخامات) <small>— لكل 1 ${escapeHtml(pc70Unit(it.unit)||"حبة")} من المنتج، تُخصم من مستودع خام القسم عند تسجيل الإنتاج</small></label>
    <div id="pc127Rows">${bom.map(b=>pc127BomRow(b)).join("")}</div>
    <button type="button" class="btn btn-light" onclick="pc127BomAdd()"><i class="fa-solid fa-plus"></i> إضافة مكوّن</button>
    ${bom.length ? "" : `<p class="pc85-hint">بدون مكونات لن يُخصم أي خام عند إنتاج هذا الصنف، ويظهر تنبيه في مستودع خام القسم.</p>`}
  </div>`;
}
function pc127WFind(text){
  const t = String(text||"").trim(); if(!t) return null;
  return pcAcFind("rawAll", t) || (pcRaw.warehouseItems||warehouseItems||[]).find(w=>{ const nm = w.nameAr||w.name||""; return t === nm + (w.code ? " — " + w.code : "") || t === nm || (w.code && t === String(w.code)); }) || null;
}
function pc127BomRow(b){
  const w = b && b.itemId ? (b.srcKind === "menu" ? pcSemiList().find(x=>x.id===b.itemId) : (pcRaw.warehouseItems||warehouseItems||[]).find(x=>x.id===b.itemId)) : null;
  const label = w ? (w.nameAr||w.name||"") + (w.code ? " — " + w.code : "") : (b && b.name || "");
  return `<div class="pc127-row">
    <div class="pc128-wrap">${pcAcInput("rawAll", "pc127-it", "اكتب حروفًا من اسم الخامة", label, "pc127BomUnit(this)")}</div>
    <input class="pc127-q" type="text" inputmode="decimal" placeholder="الكمية" value="${b && b.qty ? pc60Num(b.qty) : ""}">
    <span class="pc127-u">${escapeHtml(w ? (pc70Unit(w.unit)||"") : (b && b.unit || ""))}</span>
    <button type="button" class="pc70-cart-x" onclick="this.parentNode.remove()" aria-label="حذف"><i class="fa-solid fa-xmark"></i></button>
  </div>`;
}
function pc127BomAdd(){ const box = document.getElementById("pc127Rows"); if(box){ box.insertAdjacentHTML("beforeend", pc127BomRow(null)); box.lastElementChild.querySelector("input").focus(); } }
function pc127BomUnit(inp){ const w = pc127WFind(inp.value); const u = inp.closest(".pc127-row").querySelector(".pc127-u"); if(u) u.textContent = w ? (pc70Unit(w.unit)||"") : ""; }
function pc127BomRead(){
  const rows = [...document.querySelectorAll("#pc127Rows .pc127-row")];
  const lines = [];
  for(const r of rows){
    const t = r.querySelector(".pc127-it").value.trim(), qv = r.querySelector(".pc127-q").value.trim();
    if(!t && !qv) continue;
    const w = pc127WFind(t);
    if(!w) return {error:`اختر الخامة «${t || "—"}» من القائمة`};
    const q = Number(qv.replace(",", "."));
    if(!isFinite(q) || q <= 0) return {error:`اكتب كمية صحيحة لـ ${w.nameAr||w.name}`};
    if(lines.some(x=>x.itemId===w.id)) return {error:`الخامة ${w.nameAr||w.name} مكررة`};
    if(w.id === pc127BomSelf) return {error:"لا يمكن أن يكون الصنف مكونًا لنفسه"};
    lines.push({itemId:w.id, code:w.code||"", name:w.nameAr||w.name||"", unit:pc70Unit(w.unit)||(pcIsSemi(w)?"حبة":""), qty:pc70R(q), ...(pcIsSemi(w) ? {srcKind:"menu"} : {})});
  }
  return {lines};
}
function pc127MissingHtml(sec){
  const start = pcStoreStart(); if(!start) return "";
  const names = new Set();
  pcStoreMoves("raw", sec).forEach(m=>{ if(m.type === "consume") (m.missing||[]).forEach(n=>names.add(n)); });
  if(!names.size) return "";
  return `<div class="pc100-warn"><i class="fa-solid fa-triangle-exclamation"></i> ${names.size} صنف إنتاج بدون مكونات مسجلة، فلم يُخصم خامه من هذا القسم: ${[...names].slice(0,8).map(escapeHtml).join("، ")}${names.size>8?"…":""}. أضف المكونات من إعدادات أصناف الإنتاج.</div>`;
}

/* ----- Transfers ----- */
function pc127All(){ return pcStoreRawList("stockTransfers", stockTransfers); }
function pc127Incoming(sec){ return pc127All().filter(t=>t.status==="مرسل" && t.toBranch===currentBranch && (t.toSec||PC_NO_SEC)===sec); }
function pc127Outgoing(sec){ return pc127All().filter(t=>t.status==="مرسل" && t.fromBranch===currentBranch && (t.fromSec||PC_NO_SEC)===sec); }
function pc127Lines(t){ return (t.lines||[]).map(l=>`${escapeHtml(l.name)} <b>${pc60Num(l.qty)} ${escapeHtml(l.unit||"")}</b>`).join("، "); }
function pc127DiffList(sec){
  const lim = Date.now() - 30*86400000;
  return pc127All().filter(t=>t.status==="مستلم بفروق" && Number(t.recvAtMs||0) >= lim &&
    ((t.fromBranch===currentBranch && (t.fromSec||PC_NO_SEC)===sec) || (t.toBranch===currentBranch && (t.toSec||PC_NO_SEC)===sec)));
}
function pc127PendingHtml(sec){
  const inc = pc127Incoming(sec), outg = pc127Outgoing(sec), dif = pc127DiffList(sec);
  if(!inc.length && !outg.length && !dif.length) return "";
  const card = (t, dir)=>`<div class="pc127-t ${dir}">
      <div><b>${dir==="in" ? `وارد من ${escapeHtml(pcBranchName(t.fromBranch))} · ${escapeHtml(t.fromSec||"")}` : `صادر إلى ${escapeHtml(pcBranchName(t.toBranch))} · ${escapeHtml(t.toSec||"")}`}</b>
        <small>#${escapeHtml(String(t.no||""))} · ${PC_STORES[t.store]?.short||""}${(t.toStore && t.toStore!==t.store) ? ` ← ${PC_STORES[t.toStore]?.short||""}` : ""} · ${escapeHtml(t.sentBy||"")} · ${escapeHtml(new Date(Number(t.sentAtMs||0)).toLocaleString("ar-SA",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))}</small>
        <small>${pc127Lines(t)}</small>${t.note?`<small>${pcNoteHtml(t.note)}</small>`:""}</div>
      <div class="pc127-acts">${dir==="in"
        ? `<button class="btn btn-main" data-id="${escapeHtml(t.id)}" onclick="pc127Receive(this.dataset.id,true)">استلام</button><button class="btn btn-light pc125-no" data-id="${escapeHtml(t.id)}" onclick="pc127Receive(this.dataset.id,false)">رفض</button>`
        : `<em class="pc103-tag warn">بانتظار الاستلام</em><button class="mini-danger" data-id="${escapeHtml(t.id)}" onclick="pc127Cancel(this.dataset.id)">إلغاء</button>`}</div>
    </div>`;
  return `<div class="pc127-box">
    ${inc.length ? `<h4><i class="fa-solid fa-truck-ramp-box"></i> تحويلات واردة بانتظار استلامك (${inc.length})</h4>${inc.map(t=>card(t,"in")).join("")}` : ""}
    ${outg.length ? `<h4><i class="fa-solid fa-truck-arrow-right"></i> تحويلات صادرة لم تُستلم بعد (${outg.length})</h4>${outg.map(t=>card(t,"out")).join("")}` : ""}
    ${dif.length ? `<h4 class="pc127-dh"><i class="fa-solid fa-scale-unbalanced"></i> تحويلات استُلمت بفروق — آخر 30 يومًا (${dif.length})</h4>${dif.map(t=>`<div class="pc127-t dif"><div>
        <b>#${escapeHtml(String(t.no||""))} · ${escapeHtml(pcBranchName(t.fromBranch))} · ${escapeHtml(t.fromSec||"")} ← ${escapeHtml(pcBranchName(t.toBranch))} · ${escapeHtml(t.toSec||"")}</b>
        <small>${pc127Diffs(t).map(d=>`${escapeHtml(d.name)}: أُرسل ${pc60Num(d.sent)} · استُلم ${pc60Num(d.got)} · فرق ${pc60Num(pc70R(d.got-d.sent))} ${escapeHtml(d.unit||"")}`).join("<br>")}</small>
        <small>المستلم: ${escapeHtml(t.recvBy||"")}${t.diffReason?` — ${pcNoteHtml(t.diffReason)}`:""}</small></div></div>`).join("")}` : ""}
  </div>`;
}
function pc127SecOpts(branchId, exclude){
  const names = typeof pcChefSecNames === "function" ? pcChefSecNames(branchId) : [];
  return names.filter(n=>!(branchId===currentBranch && n===exclude)).map(n=>`<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("") || `<option value="">لا توجد أقسام</option>`;
}
function pc127LineRow(store){
  return `<div class="pc127-row pc128-tr"><div class="pc128-wrap">${pcAcInput("store", "pc127-it", "اكتب حروفًا من اسم الصنف", "", "pc127TUnit(this)")}</div>
    <input class="pc127-q" type="text" inputmode="decimal" placeholder="0"><span class="pc127-u pc128-unit">—</span><span class="pc128-bal">—</span>
    <button type="button" class="pc70-cart-x" onclick="this.parentNode.remove()" aria-label="حذف"><i class="fa-solid fa-xmark"></i></button></div>`;
}
function pc127TUnit(inp){
  const row = inp.closest(".pc127-row");
  const cat = pcStorePicked(pcStoreCur, inp.value);
  const u = row.querySelector(".pc128-unit"), b = row.querySelector(".pc128-bal");
  if(cat){
    const key = pcStoreLineFor(pcStoreCur, cat, 1).key, bal = pcStoreBookOf(pcStoreCur, key);
    u.textContent = pcStoreCatUnit(pcStoreCur, cat) || "—";
    b.textContent = pc60Num(bal); b.classList.toggle("neg", bal < 0);
  }else{ u.textContent = "—"; b.textContent = "—"; b.classList.remove("neg"); }
}
async function pc127Transfer(){
  if(!pcStoreCan("issue")){ showToast("ليس لديك صلاحية التحويل","error"); return; }
  const store = pcStoreCur, S = PC_STORES[store];
  const brs = pcActiveBranches();
  const opts = pcStoreCatalog(store).map(c=>`<option value="${escapeHtml(pc17ItemName(c) + (c.code ? " — " + c.code : ""))}"></option>`).join("");
  const v = await pcSheet({title:`تحويل من ${S.name}`, icon:"fa-truck-arrow-right", body:`
    <p class="pc85-hint">من: <b>${escapeHtml(pcBranchName(currentBranch))} · ${escapeHtml(pcStoreSec)}</b> (${S.short}). يخرج من رصيدك عند الإرسال، ويدخل رصيد المستلم بعد قبوله. لو رُفض يرجع لرصيدك.</p>
    <div class="pc102-shift">
      <div><label class="pc94-lb">إلى الفرع</label><select id="pc127Br" class="pc93-name" onchange="document.getElementById('pc127Sec').innerHTML=pc127SecOpts(this.value,'${escapeHtml(pcStoreSec).replace(/'/g,"\\'")}')">${brs.map(b=>`<option value="${escapeHtml(b.id)}" ${b.id===currentBranch?"selected":""}>${escapeHtml(b.name||"")}</option>`).join("")}</select></div>
      <div><label class="pc94-lb">إلى القسم</label><select id="pc127Sec" class="pc93-name">${pc127SecOpts(currentBranch, pcStoreSec)}</select></div>
    </div>
    ${store === "prod" ? `<label class="pc94-lb">يدخل عند المستلم في</label><select id="pc127To" class="pc93-name"><option value="prod">مستودع الإنتاج (منتج تام)</option><option value="raw" ${pcSemiList().length?"":"disabled"}>مستودع الخام (نصف مصنّع يُستخدم في الإنتاج)</option></select>` : ""}
    <label class="pc94-lb">الأصناف (بوحدة الصنف)</label>
    <div class="pc127-row pc128-tr pc127-hd"><span>الصنف</span><span>الكمية</span><span>الوحدة</span><span>الرصيد</span><span></span></div>
    <div id="pc127TRows">${pc127LineRow(store)}</div>
    <button type="button" class="btn btn-light" onclick="document.getElementById('pc127TRows').insertAdjacentHTML('beforeend', pc127LineRow())"><i class="fa-solid fa-plus"></i> صنف آخر</button>
    ${pcByField("pc127By","اسم المرسل")}
    <label class="pc94-lb">ملاحظة (اختياري)</label><input id="pc127Note" class="pc93-name" maxlength="140">`,
    actions:[{label:"إرسال التحويل", kind:"btn-main", value:h=>({to:h.querySelector("#pc127To")?.value || store, br:h.querySelector("#pc127Br").value, sec:h.querySelector("#pc127Sec").value, by:h.querySelector("#pc127By").value.trim(), note:h.querySelector("#pc127Note").value.trim(),
      rows:[...h.querySelectorAll("#pc127TRows .pc127-row")].map(r=>({t:r.querySelector(".pc127-it").value, q:r.querySelector(".pc127-q").value}))})},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.sec){ showToast("اختر القسم المستلم","error"); return; }
  if(v.br === currentBranch && v.sec === pcStoreSec && v.to === store){ showToast("لا يمكن التحويل لنفس القسم","error"); return; }
  if(!v.by){ showToast("اكتب اسم المرسل","error"); return; }
  const lines = [], short = [];
  for(const r of v.rows){
    if(!r.t.trim() && !String(r.q).trim()) continue;
    const cat = pcStorePicked(store, r.t);
    const q = Number(String(r.q).replace(",", "."));
    if(!cat){ showToast(`اختر الصنف «${r.t||"—"}» من القائمة`,"error"); return; }
    if(!isFinite(q) || q <= 0){ showToast(`اكتب كمية صحيحة لـ ${pc17ItemName(cat)}`,"error"); return; }
    const l = pcStoreLineFor(store, cat, q);
    if(lines.some(x=>x.key===l.key)){ showToast(`${l.name} مكرر`,"error"); return; }
    if(store === "prod" && v.to === "raw" && !cat.asRaw){ showToast(`${l.name} غير مُعرّف كمادة خام — فعّل «يُستخدم كمادة خام» من إعدادات الصنف`,"error"); return; }
    const book = pcStoreBookOf(store, l.key);
    if(q > book) short.push(`${l.name} (الرصيد ${pc60Num(book)})`);
    lines.push(l);
  }
  if(!lines.length){ showToast("أضف صنفًا واحدًا على الأقل","error"); return; }
  if(short.length && !(await pcConfirm(`الكمية أكبر من الرصيد الدفتري: ${short.join("، ")}. سيصبح الرصيد سالبًا. هل تتابع؟`,{title:"رصيد غير كافٍ", okText:"إرسال رغم ذلك"}))) return;
  const g = await pcGeoCheck(currentBranch, "التحويل");
  if(!g) return;
  try{
    pcStoreSaveBy(v.by);
    const {db,addDoc,collection,serverTimestamp} = window.firebaseDB;
    const now = Date.now();
    await addDoc(collection(db,"stock_transfers"), {no:String(now).slice(-6), store, toStore:v.to || store, fromBranch:currentBranch, fromSec:pcStoreSec === PC_NO_SEC ? "" : pcStoreSec,
      toBranch:v.br, toSec:v.sec, lines:lines.map(l=>({key:l.key, itemId:l.itemId||"", code:l.code||"", name:l.name||"", unit:l.unit||"", qty:pc70R(l.qty), ...(l.srcKind ? {srcKind:l.srcKind} : {})})),
      status:"مرسل", sentBy:v.by, sentAtMs:now, note:v.note, ...(g.geo ? {sentGeo:g.geo} : {}), createdAtMs:now, createdAt:serverTimestamp()});
    showToast(`تم إرسال التحويل إلى ${pcBranchName(v.br)} · ${v.sec} — بانتظار الاستلام`);
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}
function pc127Diffs(t){
  if(!Array.isArray(t.recvLines)) return [];
  return (t.lines||[]).map(l=>{ const r = t.recvLines.find(x=>x.key===l.key); const got = r ? Number(r.qty||0) : 0; return {name:l.name, unit:l.unit, sent:Number(l.qty||0), got}; })
    .filter(d=>pc70R(d.got - d.sent) !== 0);
}
function pc127RecvRow(inp){
  const tr = inp.closest("tr"), sent = Number(tr.dataset.sent), v = Number(String(inp.value).replace(",", "."));
  const changed = String(inp.value).trim() === "" || !isFinite(v) || pc70R(v) !== pc70R(sent);
  tr.classList.toggle("chg", changed);
  tr.querySelector(".pc127-ok").classList.toggle("on", !changed);
  const any = [...tr.closest("table").querySelectorAll("tr.chg")].length;
  const w = document.getElementById("pc127DiffWrap"); if(w) w.hidden = !any;
}
function pc127RecvAccept(btn){ const tr = btn.closest("tr"); const inp = tr.querySelector("input"); inp.value = pc60Num(Number(tr.dataset.sent)); pc127RecvRow(inp); }
function pc127RecvZero(btn){ const tr = btn.closest("tr"); const inp = tr.querySelector("input"); inp.value = "0"; pc127RecvRow(inp); inp.focus(); inp.select(); }
async function pc127Receive(id, ok){
  const t = pc127All().find(x=>x.id===id);
  if(!t || t.status !== "مرسل"){ showToast("تم التعامل مع هذا التحويل","warn"); return; }
  if(t.toBranch !== currentBranch){ showToast("هذا التحويل ليس لهذا الفرع","error"); return; }
  const rows = (t.lines||[]).map((l, i)=>{
    const ts = t.toStore || t.store;
    const bal = pcStoreBookOf(ts, ts !== t.store ? pcStoreItem(ts, {...l, srcKind:t.store === "prod" ? "menu" : l.srcKind}).key : l.key);
    return `<tr data-i="${i}" data-sent="${Number(l.qty||0)}">
      <td class="pc122-name"><b>${escapeHtml(l.name)}</b><small>${escapeHtml(l.unit||"")}</small></td>
      <td class="pc122-bal">${pc60Num(bal)}</td>
      <td class="pc126-tot">${pc60Num(l.qty)}</td>
      <td class="pc122-qty"><input type="text" inputmode="decimal" value="${pc60Num(l.qty)}" onfocus="this.select()" oninput="pc127RecvRow(this)" aria-label="الكمية المستلمة"></td>
      <td class="pc127-rx"><button type="button" class="pc127-ok on" onclick="pc127RecvAccept(this)" title="موافقة على الكمية"><i class="fa-solid fa-check"></i></button><button type="button" class="pc127-no" onclick="pc127RecvZero(this)" title="رفض الكمية وتعديلها"><i class="fa-solid fa-pen"></i></button></td>
    </tr>`; }).join("");
  const v = await pcSheet({title:ok ? "استلام التحويل" : "رفض التحويل بالكامل", icon:ok ? "fa-truck-ramp-box" : "fa-xmark", tone:ok ? "" : "warn", body:`
    <p class="pc85-hint">من ${escapeHtml(pcBranchName(t.fromBranch))} · ${escapeHtml(t.fromSec||"")} — #${escapeHtml(String(t.no||""))}${t.note?` · ${pcNoteHtml(t.note)}`:""}</p>
    ${ok ? `<div class="pc122-wrap"><table class="pc122-t pc127-rt">
      <thead><tr><th>الصنف</th><th>رصيدي</th><th>المطلوب</th><th>المستلم</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="pc85-hint">✓ موافقة على الكمية كما أُرسلت. ✎ رفض الكمية لهذا الصنف واكتب الكمية التي استلمتها فعلًا (صفر إذا لم يصل).</p>
      <div id="pc127DiffWrap" hidden><label class="pc94-lb">سبب الفرق</label><input id="pc127DiffWhy" class="pc93-name" maxlength="140" placeholder="مثال: وصل 8 كجم فقط / عبوة تالفة"></div>`
    : `<div class="pc122-confirm">${(t.lines||[]).map(l=>`<div><b>${escapeHtml(l.name)}</b><span>${pc60Num(l.qty)} ${escapeHtml(l.unit||"")}</span></div>`).join("")}</div>
      <label class="pc94-lb">سبب الرفض</label><input id="pc127RNote" class="pc93-name" maxlength="140">`}
    ${pcByField("pc127RBy", ok ? "اسم المستلم" : "اسم الرافض")}`,
    actions:[{label:ok ? "تأكيد الاستلام" : "رفض التحويل", kind:ok ? "btn-main" : "btn-danger", value:h=>({by:h.querySelector("#pc127RBy").value.trim(),
        note:(h.querySelector("#pc127RNote")?.value||"").trim(), why:(h.querySelector("#pc127DiffWhy")?.value||"").trim(),
        qty:[...h.querySelectorAll(".pc127-rt tbody tr")].map(tr=>String(tr.querySelector("input").value).trim())}),
      check:h=>{
        if(!(h.querySelector("#pc127RBy")?.value||"").trim()) return "اكتب الاسم";
        if(!ok) return (h.querySelector("#pc127RNote")?.value||"").trim() ? "" : "اكتب سبب الرفض";
        const trs = [...h.querySelectorAll(".pc127-rt tbody tr")];
        for(const tr of trs){ const r = String(tr.querySelector("input").value).trim(), q = Number(r.replace(",", ".")); if(r === "" || !isFinite(q) || q < 0) return `اكتب الكمية المستلمة لـ ${tr.querySelector("b").textContent} (صفر أو أكثر)`; }
        if(trs.some(tr=>tr.classList.contains("chg")) && !(h.querySelector("#pc127DiffWhy")?.value||"").trim()) return "اكتب سبب الفرق في الكميات";
        return "";
      }},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.by){ showToast("اكتب الاسم","error"); return; }
  if(!ok && !v.note){ showToast("اكتب سبب الرفض","error"); return; }
  let recvLines = null, diffs = 0;
  if(ok){
    recvLines = [];
    for(let i = 0; i < (t.lines||[]).length; i++){
      const l = t.lines[i], raw = v.qty[i] ?? "";
      const q = Number(String(raw).replace(",", "."));
      if(raw === "" || !isFinite(q) || q < 0){ showToast(`اكتب الكمية المستلمة لـ ${l.name} (صفر أو أكثر)`,"error"); return; }
      if(pc70R(q) !== pc70R(Number(l.qty||0))) diffs++;
      recvLines.push({key:l.key, itemId:l.itemId||"", code:l.code||"", name:l.name||"", unit:l.unit||"", sentQty:pc70R(Number(l.qty||0)), qty:pc70R(q)});
    }
    if(diffs && !v.why){ showToast("اكتب سبب الفرق في الكميات","error"); return; }
    if(recvLines.every(x=>!x.qty)){ showToast("كل الكميات صفر — استخدم «رفض» للتحويل بالكامل","error"); return; }
  }
  const g = ok ? await pcGeoCheck(currentBranch, "الاستلام") : {geo:null};
  if(!g) return;
  try{
    pcStoreSaveBy(v.by);
    const {db,doc,updateDoc} = window.firebaseDB;
    await updateDoc(doc(db,"stock_transfers",id), ok
      ? {status:diffs ? "مستلم بفروق" : "مستلم", recvLines, diffCount:diffs, diffReason:v.why, recvBy:v.by, recvAtMs:Date.now(), ...(g.geo ? {recvGeo:g.geo} : {})}
      : {status:"مرفوض", recvBy:v.by, recvAtMs:Date.now(), rejectReason:v.note});
    showToast(!ok ? "تم رفض التحويل وعادت الكميات للمرسل" : diffs ? `تم الاستلام مع ${diffs} فرق — سُجّل للمراجعة` : "تم الاستلام وأضيفت الكميات لرصيد القسم");
  }catch(err){ console.error(err); showToast("تعذر الحفظ","error"); }
}
async function pc127Cancel(id){
  const t = pc127All().find(x=>x.id===id);
  if(!t || t.status !== "مرسل") return;
  if(!(await pcConfirm("إلغاء هذا التحويل؟ تعود الكميات لرصيد قسمك.",{title:"إلغاء التحويل", okText:"إلغاء التحويل"}))) return;
  try{
    const {db,doc,updateDoc} = window.firebaseDB;
    await updateDoc(doc(db,"stock_transfers",id), {status:"ملغي", cancelledBy:pcStoreByName(), cancelledAtMs:Date.now()});
    showToast("تم إلغاء التحويل");
  }catch(err){ console.error(err); showToast("تعذر الحفظ","error"); }
}

/* ----- Chef contact, Odoo employee number and shift times ----- */
var PC_CHEF_EXTRA = [
  {k:"email",          label:"البريد الإلكتروني", type:"email", ph:"name@example.com", dir:"ltr"},
  {k:"phone",          label:"رقم الجوال",       type:"tel",   ph:"05xxxxxxxx",        dir:"ltr"},
  {k:"odooEmployeeId", label:"الرقم الوظيفي على أودو", type:"text", ph:"مثال: 1024",   dir:"ltr"},
  {k:"shiftStart",     label:"موعد الحضور",       type:"time"},
  {k:"shiftEnd",       label:"موعد الانصراف",     type:"time"}];
function pcChefExtraFields(prefix, c, sheet){
  const lb = sheet ? `class="pc94-lb"` : "";
  const cls = sheet ? `class="pc93-name"` : "";
  const f = x=>`<label ${lb}>${x.label} <small>(اختياري)</small></label><input id="${prefix}_${x.k}" ${cls} type="${x.type}" ${x.dir?`dir="${x.dir}"`:""} ${x.ph?`placeholder="${escapeHtml(x.ph)}"`:""} value="${escapeHtml(c[x.k]||"")}" autocomplete="off">`;
  const [email, phone, emp, st, en] = PC_CHEF_EXTRA;
  return `${f(email)}${f(phone)}${f(emp)}<div class="pc102-shift"><div>${f(st)}</div><div>${f(en)}</div></div>`;
}
function pcChefExtraRead(prefix){
  const data = {};
  PC_CHEF_EXTRA.forEach(x=>{ data[x.k] = String(document.getElementById(`${prefix}_${x.k}`)?.value || "").trim(); });
  data.phone = data.phone.replace(/[\s-]/g, "");
  if(data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return {error:"البريد الإلكتروني غير صحيح", data};
  if(data.phone && !/^\+?\d{7,15}$/.test(data.phone)) return {error:"رقم الجوال غير صحيح — أرقام فقط (7 إلى 15 رقمًا)", data};
  if((data.shiftStart && !data.shiftEnd) || (!data.shiftStart && data.shiftEnd)) return {error:"اكتب موعد الحضور والانصراف معًا", data};
  return {data};
}
function pcChefExtraClear(prefix){
  PC_CHEF_EXTRA.forEach(x=>{ const el = document.getElementById(`${prefix}_${x.k}`); if(el) el.value = ""; });
}
function pcChefShiftText(c){
  if(!c.shiftStart || !c.shiftEnd) return "—";
  const fmt = t=>{ const [h,m] = String(t).split(":").map(Number); const ap = h < 12 ? "ص" : "م"; return `${((h+11)%12)+1}:${String(m).padStart(2,"0")} ${ap}`; };
  const overnight = c.shiftEnd <= c.shiftStart;
  return `${fmt(c.shiftStart)} – ${fmt(c.shiftEnd)}${overnight ? " <small>(لليوم التالي)</small>" : ""}`;
}

/* ----- Edit a chef from settings (name, branch, section) ----- */
function pcChefSecNames(branchId){
  return [...new Set((pcRaw.chefSections||chefSections||[]).filter(s=>pcBranchOf(s)===branchId).map(s=>String(s.name||"").trim()).filter(Boolean))];
}
function pcEditChefSecs(){
  const b = document.getElementById("pc102Branch"), sel = document.getElementById("pc102Sec");
  if(!b || !sel) return;
  const keep = sel.value, names = pcChefSecNames(b.value);
  sel.innerHTML = names.length ? names.map(n=>`<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("") : `<option value="">لا توجد أقسام في هذا الفرع</option>`;
  if(names.includes(keep)) sel.value = keep;
}
async function pcEditChef(id){
  const c = (pcRaw.chefs||chefs||[]).find(x=>x.id===id);
  if(!c) return;
  const curB = pcBranchOf(c);
  const v = await pcSheet({title:"تعديل بيانات الشيف", icon:"fa-user-pen", body:`
    <label class="pc94-lb">اسم الشيف</label><input id="pc102Name" class="pc93-name" maxlength="40" value="${escapeHtml(c.name||"")}">
    <label class="pc94-lb">الفرع</label>
    <select id="pc102Branch" class="pc93-name" onchange="pcEditChefSecs()">${pcActiveBranches().map(b=>`<option value="${escapeHtml(b.id)}" ${b.id===curB?"selected":""}>${escapeHtml(b.name||"")}</option>`).join("")}</select>
    <label class="pc94-lb">القسم</label>
    <select id="pc102Sec" class="pc93-name">${pcChefSecNames(curB).map(n=>`<option value="${escapeHtml(n)}" ${n===String(c.section||"").trim()?"selected":""}>${escapeHtml(n)}</option>`).join("")}</select>
    ${pcChefExtraFields("pc102", c, true)}
    <p class="pc85-hint">السجلات السابقة (الإنتاج والطلبات والهدر) تبقى على القسم والفرع اللذين سُجّلت عليهما.</p>`,
    actions:[
      {label:"حفظ التعديل", kind:"btn-main", value:h=>({name:h.querySelector("#pc102Name").value.trim(), branchId:h.querySelector("#pc102Branch").value, section:h.querySelector("#pc102Sec").value, extra:pcChefExtraRead("pc102")})},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.name){ showToast("اكتب اسم الشيف","error"); return; }
  if(!v.section){ showToast("اختر القسم — لا توجد أقسام في هذا الفرع","error"); return; }
  if(v.extra.error){ showToast(v.extra.error,"error"); return; }
  if((pcRaw.chefs||chefs).some(x=>x.id!==id && x.name===v.name && x.section===v.section && pcBranchOf(x)===v.branchId)){
    showToast("يوجد شيف بنفس الاسم في هذا القسم","error"); return;
  }
  const sameExtra = Object.keys(v.extra.data).every(k=>String(v.extra.data[k]||"")===String(c[k]||""));
  if(v.name===c.name && v.section===c.section && v.branchId===curB && sameExtra){ showToast("لا يوجد تغيير"); return; }
  try{
    const {db,doc,updateDoc} = window.firebaseDB;
    await updateDoc(doc(db,"chefs",id), {name:v.name, section:v.section, branchId:v.branchId, ...v.extra.data, updatedAtMs:Date.now()});
    showToast("تم حفظ بيانات الشيف");
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}

/* ----- New warehouse order from inside a section ----- */
var pcStoreOrderRet = null;
function pcStoreSecChefs(sec){
  const name = sec || pcStoreSec;
  return pcStoreMine(pcStoreRawList("chefs", chefs)).filter(c=>!c.inactive && String(c.section||"").trim() === name);
}
function pcStoreChefsHtml(){
  const list = pcStoreSecChefs();
  return `<div class="pc100-chefs"><small>شيفات القسم — اضغط على اسمك للدخول</small>
    ${list.length ? `<div class="pc100-chef-row">${list.map(c=>`<button type="button" data-id="${escapeHtml(c.id)}" onclick="pcEnterChef(this.dataset.id)">
      <span class="pc94-av">${escapeHtml((c.name||"?").trim().charAt(0))}</span>${escapeHtml(c.name||"")}</button>`).join("")}</div>`
      : `<p class="pc100-none">لا يوجد شيف في هذا القسم — أضفه من الإعدادات ← الموارد البشرية</p>`}</div>`;
}
async function pcStoreNewOrder(){
  if(!pcStoreCan("order")){ showToast("ليس لديك صلاحية طلب جديد","error"); return; }
  const me = pcEmpLocked();
  const list = me ? pcStoreSecChefs().filter(c=>c.id===me.chefId || c.employeeId===me.id) : pcStoreSecChefs();
  if(!list.length){ showToast("لا يوجد شيف في هذا القسم — أضفه من الإعدادات ← الموارد البشرية","error"); return; }
  let chef = list[0];
  if(list.length > 1){
    chef = await pcSheet({title:"من صاحب الطلب؟", icon:"fa-user", body:`<p class="pc85-hint">القسم: <b>${escapeHtml(pcStoreSec)}</b></p>`,
      actions:[...list.map(c=>({label:c.name||"شيف", kind:"btn-light", value:c})), {label:"إلغاء", kind:"btn-light", value:null}]});
    if(!chef) return;
  }
  currentChef = chef;
  pcStoreOrderRet = {chefId:chef.id, sec:pcStoreSec, store:pcStoreCur, branch:currentBranch, at:Date.now()};
  renderWarehouseRequest();
}
function pcStoreBackFromOrder(){
  const r = pcStoreOrderRet;
  pcStoreOrderRet = null;
  if(!r || !currentChef || r.chefId !== currentChef.id || r.branch !== currentBranch || Date.now() - r.at > 30*60e3) return false;
  renderBranchStore(r.sec, r.store);
  return true;
}

/* ===== V11 Human resources (settings): employees, attendance, leaves, documents =====
   hr_employees is the master record for every branch employee. An employee whose role is "شيف" is
   mirrored to the chefs collection (name, branch, section, employeeId) so chef screens keep working.
   Attendance is recorded by the employee from the branch's "الحضور" card; managers can correct it
   from settings, and every correction keeps who changed it and why. */
var hrEmployees = [], hrAttendance = [], hrLeaves = [], hrDocs = [], stockTransfers = [];
var PC_HR_ROLES = ["شيف","مساعد شيف","نظافة","كاشير","توصيل","مستودع","محاسب","مدير مالي","مدخل بيانات","مبيعات","إداري","أخرى"];
var PC_HR_STATUS = ["نشط","موقوف","منتهي الخدمة"];
var PC_HR_LEAVE_TYPES = ["سنوية","مرضية","اضطرارية","بدون راتب","أخرى"];
var PC_HR_DOC_TYPES = ["الشهادة الصحية","عقد العمل","رخصة القيادة","شهادة تدريب","أخرى"];
var PC_HR_DAYS = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
var pcHrRole = "الكل";
var pcHrQ = "", pcHrDay = "", pcHrAttMode = "day", pcHrLeaveFilter = "بانتظار الموارد البشرية";

function pcHrList(key, fallback){ const r = pcRaw && pcRaw[key]; return Array.isArray(r) ? r : (fallback || []); }
function pcHrEmps(){ const list=pcHrList("hrEmployees", hrEmployees); return typeof pcHrMetadataApply === "function" ? pcHrMetadataApply(list) : list; }
function pcHrEmp(id){ return pcHrEmps().find(e=>e.id===id) || null; }
function pcHrBranchEmps(branchId){ return pcHrEmps().filter(e=>pcBranchOf(e)===branchId).sort((a,b)=>String(a.name).localeCompare(String(b.name),"ar")); }
/* Active = status «نشط» and the end-of-service date (if any) not passed yet. */
function pcHrActive(e){ return (e.status||"نشط") === "نشط" && !(e.endDate && e.endDate < pcHrToday()); }
/* Employee belongs in a report covering [from, to]: hired by the end and not ended before the start. */
function pcHrInPeriod(e, from, to){
  if(e.status === "منتهي الخدمة" && !e.endDate) return false;   /* ended before end dates existed: no date to report up to */
  return !(e.endDate && from && e.endDate < from) && !(e.hireDate && to && e.hireDate > to);
}

/* ----- date & time helpers (device local time) ----- */
function pcHrDayKey(ms){ const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function pcHrToday(){ return pcHrDayKey(Date.now()); }
function pcHrDayStart(key){ const [y,m,d] = key.split("-").map(Number); return new Date(y, m-1, d).getTime(); }
function pcHrAddDays(key, n){ const t = new Date(pcHrDayStart(key)); t.setDate(t.getDate()+n); return pcHrDayKey(t.getTime()); }
function pcHrMin(t){ if(!t) return null; const [h,m] = String(t).split(":").map(Number); return h*60 + (m||0); }
function pcHrClock(ms){ if(!ms) return "—"; return new Date(ms).toLocaleTimeString("ar-SA",{hour:"numeric",minute:"2-digit"}); }
function pcHrDur(min){ min = Math.max(0, Math.round(min)); const h = Math.floor(min/60), m = min%60; return h ? `${h}س ${m}د` : `${m}د`; }
function pcHrDateText(key){ return key ? new Date(pcHrDayStart(key)).toLocaleDateString("ar-SA",{weekday:"short", day:"numeric", month:"short"}) : "—"; }
function pcHrDaysBetween(a, b){ return Math.round((pcHrDayStart(b) - pcHrDayStart(a)) / 86400000) + 1; }

/* Scheduled window for a day, in ms. Overnight shifts end the next day. */
function pcHrShift(e, dayKey){
  const s = pcHrMin(e.shiftStart), en = pcHrMin(e.shiftEnd);
  if(s == null || en == null) return null;
  const base = pcHrDayStart(dayKey);
  return {start: base + s*60000, end: base + (en <= s ? en + 1440 : en)*60000};
}
function pcHrWorkday(e, dayKey){
  const days = Array.isArray(e.workDays) && e.workDays.length ? e.workDays : [0,1,2,3,4,6];
  return days.includes(new Date(pcHrDayStart(dayKey)).getDay());
}
function pcHrLeaveOn(empId, dayKey){
  return pcHrList("hrLeaves", hrLeaves).find(l=>pcRqKind(l)==="leave" && l.employeeId===empId && l.status==="معتمدة" && l.from <= dayKey && l.to >= dayKey) || null;
}
function pcHrRecords(empId, dayKey){
  return pcHrList("hrAttendance", hrAttendance).filter(a=>a.employeeId===empId && a.day===dayKey && !a.voided).sort((a,b)=>a.inMs-b.inMs);
}
function pcHrOpenRecord(empId){
  const lim = Date.now() - 20*3600e3;
  return pcHrList("hrAttendance", hrAttendance).filter(a=>a.employeeId===empId && !a.outMs && !a.voided && a.inMs >= lim).sort((a,b)=>b.inMs-a.inMs)[0] || null;
}

/* Day result for one employee: status, late, early leave, worked minutes. */
function pcHrDayResult(e, dayKey){
  const recs = pcHrRecords(e.id, dayKey);
  const sh = pcHrShift(e, dayKey);
  const leave = pcHrLeaveOn(e.id, dayKey);
  const now = Date.now();
  const ex = pcRqApprovedOn(e.id, dayKey);
  const r = {recs, sh, leave, inMs:recs[0]?.inMs || 0, outMs:0, late:0, early:0, over:0, short:0, plan:0, worked:0, excused:0, lateOk:ex.lateOk, status:"", tone:""};
  const last = recs[recs.length-1];
  r.outMs = last && last.outMs ? last.outMs : 0;
  recs.forEach(a=>{ r.worked += ((a.outMs || (a.day===pcHrToday() ? now : a.inMs)) - a.inMs)/60000; });
  if(recs.length){
    if(sh) r.late = Math.max(0, (r.inMs - sh.start)/60000);
    if(sh && r.outMs) r.early = Math.max(0, (sh.end - r.outMs)/60000);
    /* Overtime / shortfall compare total worked time with the normal hours of the day, so coming in
       early and leaving early evens out. A rest day has 0 normal hours, so all of it is overtime.
       Not computed while a punch-out is missing. */
    if(sh && !(last && !last.outMs)){
      r.plan = pcHrWorkday(e, dayKey) ? (sh.end - sh.start)/60000 : 0;
      const diff = Math.round(r.worked) - Math.round(r.plan);
      r.over = Math.max(0, diff); r.short = Math.max(0, -diff);
      /* approved permission / late justification for that day cover a shortfall (never add overtime) */
      r.excused = Math.min(r.short, ex.min); r.short -= r.excused;
    }
    const open = last && !last.outMs;
    r.status = open ? (dayKey===pcHrToday() ? "حاضر الآن" : "لم يسجل انصراف") : "حاضر";
    r.tone = open && dayKey!==pcHrToday() ? "warn" : (r.late >= 1 && !r.lateOk ? "warn" : "ok");
    if(r.late >= 1 && !open) r.status = r.lateOk ? "متأخر (مبرر)" : "متأخر";
    else if(r.late >= 1) r.status = r.lateOk ? "حاضر — تأخير مبرر" : "حاضر — متأخر";
    return r;
  }
  if(leave){ r.status = `إجازة ${leave.type}`; r.tone = "info"; return r; }
  if(e.endDate && dayKey > e.endDate){ r.status = "بعد انتهاء الخدمة"; r.tone = "muted"; return r; }
  if(!e.endDate && !pcHrActive(e)){ r.status = e.status; r.tone = "muted"; return r; }
  if(e.hireDate && dayKey < e.hireDate){ r.status = "قبل المباشرة"; r.tone = "muted"; return r; }
  if(!pcHrWorkday(e, dayKey)){ r.status = "راحة"; r.tone = "muted"; return r; }
  if(dayKey > pcHrToday() || (sh && now < sh.start)){ r.status = "لم يبدأ الدوام"; r.tone = "muted"; return r; }
  r.status = "غائب"; r.tone = "bad"; return r;
}

/* ----- PIN for attendance (stored as a salted SHA-256 hash, never as the PIN) ----- */
async function pcHrHash(pin, salt){
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
}

/* =========================== Settings tabs =========================== */
function pcHrShell(tab, body){
  pcSettingsEnter();
  settingsShell(tab, "الموارد البشرية", `${pcSettingsBar(PC_HR_TAB_FN[tab])}${body}`);
}
var PC_HR_TAB_FN = {hrEmp:"renderSettingsHrEmployees", hrAtt:"renderSettingsHrAttendance", hrReport:"renderSettingsHrReport", hrPayroll:"renderSettingsHrPayroll", hrLeave:"renderSettingsHrLeaves", hrDocs:"renderSettingsHrDocs"};

/* ----- Employees ----- */
function renderSettingsHrEmployees(){
  pcHrShell("hrEmp", `
    ${pcHrAlertsHtml()}
    <div class="premium-toolbar">
      <input id="pcHrSearch" placeholder="بحث بالاسم أو الوظيفة أو الرقم الوظيفي" value="${escapeHtml(pcHrQ)}" oninput="pcHrQ=this.value;pcHrDrawEmployees()">
      <button class="btn btn-main" onclick="pcHrEditEmployee()">إضافة موظف</button>
    </div>
    <div class="pc60-chips pc103-roles">${["الكل", ...PC_HR_ROLES].map(r=>`<button type="button" class="pc60-fchip ${pcHrRole===r?"active":""}" onclick="pcHrRole='${r}';pcHrDrawEmployees();this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===this))">${r}</button>`).join("")}</div>
    ${pcHrUnlinkedChefsHtml()}
    <div id="pcHrEmpBox"></div>`);
  pcHrDrawEmployees();
}
function pcHrDrawEmployees(){
  const box = document.getElementById("pcHrEmpBox");
  if(!box) return;
  const q = pcHrQ.trim().toLowerCase();
  const list = pcHrBranchEmps(settingsBranch).filter(e=>(pcHrRole==="الكل" || e.role===pcHrRole) && (!q || [e.name,e.role,e.section,e.odooEmployeeId].some(x=>String(x||"").toLowerCase().includes(q))));
  if(!list.length){ box.innerHTML = `<div class="placeholder">لا يوجد ${pcHrRole==="الكل"?"موظفون":pcHrRole} في هذا الفرع</div>`; return; }
  box.innerHTML = `<div class="pc103-emps">${list.map(e=>{
    const docs = pcHrDocState(e.id);
    return `<button type="button" class="pc103-emp ${pcHrActive(e)?"":"off"}" data-id="${escapeHtml(e.id)}" onclick="pcHrEditEmployee(this.dataset.id)">
      <span class="pc94-av">${escapeHtml((e.name||"?").trim().charAt(0))}</span>
      <span class="pc103-emp-txt"><b>${escapeHtml(e.name||"")}</b>
        <small>${escapeHtml(e.role||"")}${e.section?` · ${escapeHtml(e.section)}`:""}${e.odooEmployeeId?` · #${escapeHtml(e.odooEmployeeId)}`:""}</small>
        <small>${e.shiftStart&&e.shiftEnd ? pcChefShiftText(e) : "بدون دوام محدد"}</small></span>
      <span class="pc103-tags">${e.isAdmin ? `<em class="pc103-tag info">مدير النظام</em>` : pcPermsOf(e).length ? `<em class="pc103-tag info">${escapeHtml(pcPermTplName(e))}</em>` : ""}
        ${pcHrActive(e) ? (e.endDate ? `<em class="pc103-tag warn">ينتهي ${escapeHtml(e.endDate)}</em>` : "") : `<em class="pc103-tag muted">${escapeHtml(e.endDate ? "انتهت خدمته " + e.endDate : (e.status||""))}</em>`}
        ${docs.expired ? `<em class="pc103-tag bad">${docs.expired} منتهي</em>` : ""}
        ${docs.soon ? `<em class="pc103-tag warn">${docs.soon} قارب الانتهاء</em>` : ""}
      </span></button>`;
  }).join("")}</div>`;
}
function pcHrUnlinkedChefsHtml(){
  const linked = new Set(pcHrEmps().map(e=>e.chefId).filter(Boolean));
  const n = pcHrList("chefs", chefs).filter(c=>!c.employeeId && !linked.has(c.id) && pcBranchOf(c)===settingsBranch).length;
  if(!n) return "";
  return `<div class="pc103-note"><span>يوجد ${n} شيف مسجلون قبل الموارد البشرية وليس لهم ملف موظف.</span>
    <button type="button" class="btn btn-light" onclick="pcHrImportChefs()">إنشاء ملفات لهم</button></div>`;
}
async function pcHrImportChefs(){
  const linked = new Set(pcHrEmps().map(e=>e.chefId).filter(Boolean));
  const list = pcHrList("chefs", chefs).filter(c=>!c.employeeId && !linked.has(c.id) && pcBranchOf(c)===settingsBranch);
  if(!list.length) return;
  if(!(await pcConfirm(`إنشاء ملف موظف لـ ${list.length} شيف بنفس الاسم والفرع والقسم؟ يمكنك تعديل بقية البيانات بعدها.`,{title:"ملفات الشيفات", okText:"إنشاء"}))) return;
  const {db,addDoc,collection,doc,updateDoc} = window.firebaseDB;
  let ok = 0;
  for(const c of list){
    try{
      const ref = await addDoc(collection(db,"hr_employees"), {name:c.name||"", role:"شيف", branchId:pcBranchOf(c), section:c.section||"",
        status:"نشط", chefId:c.id, email:c.email||"", phone:c.phone||"", odooEmployeeId:c.odooEmployeeId||"",
        shiftStart:c.shiftStart||"", shiftEnd:c.shiftEnd||"", workDays:[0,1,2,3,4,6], annualLeaveDays:21, createdAtMs:Date.now()});
      await updateDoc(doc(db,"chefs",c.id), {employeeId:ref.id});
      ok++;
    }catch(err){ console.error(err); }
  }
  showToast(ok === list.length ? `تم إنشاء ${ok} ملف` : `تم إنشاء ${ok} من ${list.length} — أعد المحاولة للباقي`, ok === list.length ? "success" : "error");
}

async function pcHrEditEmployee(id, preset){
  if(!pcSetCan("hrEmp")){ showToast("ليس لديك صلاحية تعديل ملفات الموظفين","error"); return; }
  const e = id ? pcHrEmp(id) : {role:(preset&&preset.role)||"شيف", branchId:(preset&&preset.branchId)||settingsBranch, status:"نشط", workDays:[0,1,2,3,4,6], annualLeaveDays:21};
  if(!e) return;
  const curB = pcBranchOf(e);
  const days = Array.isArray(e.workDays) && e.workDays.length ? e.workDays : [0,1,2,3,4,6];
  setTimeout(pcHrRoleChanged, 0);
  const v = await pcSheet({title:id ? "ملف الموظف" : "موظف جديد", icon:"fa-id-card", body:`
    <label class="pc94-lb">الاسم</label><input id="hrName" class="pc93-name" maxlength="60" value="${escapeHtml(e.name||"")}">
    <div class="pc102-shift">
      <div><label class="pc94-lb">الدور في النظام</label><select id="hrRole" class="pc93-name" onchange="pcHrRoleChanged()">${PC_HR_ROLES.map(r=>`<option ${r===e.role?"selected":""}>${r}</option>`).join("")}</select></div>
      <div><label class="pc94-lb">الحالة</label><select id="hrStatus" class="pc93-name">${PC_HR_STATUS.map(s=>`<option ${s===(e.status||"نشط")?"selected":""}>${s}</option>`).join("")}</select></div>
    </div>
    <label class="pc94-lb">الفرع</label>
    <select id="hrBranch" class="pc93-name" onchange="pcHrRoleChanged()">${pcActiveBranches().map(b=>`<option value="${escapeHtml(b.id)}" ${b.id===curB?"selected":""}>${escapeHtml(b.name||"")}</option>`).join("")}</select>
    <div id="hrSecWrap"><label class="pc94-lb">القسم</label><select id="hrSection" class="pc93-name" data-cur="${escapeHtml(e.section||"")}"></select></div>
    <label class="pc94-lb">المدير المباشر <small>— يوافق أولًا على الإجازة والاستئذان وتبرير التأخير ثم تذهب للموارد البشرية</small></label>
    <select id="hrManager" class="pc93-name"><option value="">بدون — الطلبات تذهب للموارد البشرية مباشرة</option>
      ${pcHrEmps().filter(x=>x.id!==id && pcHrActive(x)).sort((a,b)=>String(a.name).localeCompare(String(b.name),"ar")).map(x=>`<option value="${escapeHtml(x.id)}" ${x.id===e.managerId?"selected":""}>${escapeHtml(x.name)}${x.role?` — ${escapeHtml(x.role)}`:""} · ${escapeHtml(pcBranchName(pcBranchOf(x)))}</option>`).join("")}</select>
    ${pcChefExtraFields("hr", e, true)}
    <label class="pc94-lb" for="hrSalary">المرتب الشهري (ر.س)</label>
    <input id="hrSalary" class="pc93-name" type="number" inputmode="decimal" min="0" max="1000000000" step="0.01" dir="ltr" value="${escapeHtml(String(e.monthlySalary ?? ""))}" placeholder="اختياري — اتركه فارغًا إن لم يُحدد" ${e.payrollBasicSalary!==null&&e.payrollBasicSalary!==undefined?"readonly":""}>
    ${pcHrPayrollSalaryFields(e)}
    ${pcHrPayrollProfileFields(e)}
    <label class="pc94-lb">أيام العمل</label>
    <div class="pc103-days">${PC_HR_DAYS.map((d,i)=>`<label><input type="checkbox" class="hrDay" value="${i}" ${days.includes(i)?"checked":""}><span>${d}</span></label>`).join("")}</div>
    <div class="pc102-shift">
      <div><label class="pc94-lb">تاريخ المباشرة</label><input id="hrHire" class="pc93-name" type="date" value="${escapeHtml(e.hireDate||"")}"></div>
      <div><label class="pc94-lb">تاريخ انتهاء الخدمة <small>(آخر يوم عمل)</small></label><input id="hrEnd" class="pc93-name" type="date" value="${escapeHtml(e.endDate||"")}" onchange="if(this.value && this.value <= pcHrToday()){ const st = document.getElementById('hrStatus'); if(st) st.value = 'منتهي الخدمة'; }"></div>
      <div><label class="pc94-lb">رصيد الإجازة السنوية (يوم)</label><input id="hrAnnual" class="pc93-name" type="number" min="0" max="60" value="${escapeHtml(String(e.annualLeaveDays ?? 21))}"></div>
    </div>
    <label class="pc94-lb">الرقم السري لحساب الموظف <small>${e.pwHash||e.pinHash ? "— محفوظ، اتركه فارغًا لعدم التغيير" : "(4 إلى 8 أرقام — يدخل به برقمه الوظيفي)"}</small></label>
    <input id="hrPin" class="pc93-name" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" placeholder="••••">
    ${id ? `<p class="pc113-sum"><i class="fa-solid fa-key"></i> <b>الصلاحيات:</b> ${escapeHtml(pcPermSummary(e))}</p>` : ""}
    ${id ? `<p class="pc85-hint">${pcHrEmpSummary(e)}</p>` : ""}`,
    actions:[
      {label:"حفظ", kind:"btn-main", check:h=>pcHrPayrollSalaryRead(h).error||pcHrSalaryParse(h.querySelector("#hrSalary").value).error, value:h=>({
        name:h.querySelector("#hrName").value.trim(), role:h.querySelector("#hrRole").value, status:h.querySelector("#hrStatus").value,
        branchId:h.querySelector("#hrBranch").value, section:h.querySelector("#hrSection").value,
        hireDate:h.querySelector("#hrHire").value, endDate:h.querySelector("#hrEnd").value, annualLeaveDays:Number(h.querySelector("#hrAnnual").value||0),
        workDays:[...h.querySelectorAll(".hrDay:checked")].map(x=>Number(x.value)), pin:h.querySelector("#hrPin").value.trim(),
        managerId:h.querySelector("#hrManager").value,
        monthlySalary:pcHrSalaryParse(h.querySelector("#hrSalary").value).value,
        payrollProfile:pcHrPayrollProfileRead(h), salaryParts:pcHrPayrollSalaryRead(h).data,
        extra:pcChefExtraRead("hr")})},
      ...(id && pcPermEditor() ? [{label:"الصلاحيات", kind:"btn-light", value:"perms"}] : []),
      ...(id ? [{label:"المستندات والإجازات", kind:"btn-light", value:"docs"}] : []),
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(v === "perms") return pcPermEdit(id);
  if(v === "docs"){ pcHrQ = e.name || ""; renderSettingsHrDocs(); return; }
  if(!v) return;
  if(!v.name){ showToast("اكتب اسم الموظف","error"); return; }
  if(v.extra.error){ showToast(v.extra.error,"error"); return; }
  const isChef = v.role === "شيف";
  if(isChef && !v.section){ showToast("اختر قسم الشيف","error"); return; }
  if(isChef && pcDepts().includes(v.section) && !pcChefSecNames(v.branchId).includes(v.section)){ showToast("الشيف يحتاج قسم مطبخ وليس قسمًا إداريًا","error"); return; }
  if(v.pin && !/^\d{4,8}$/.test(v.pin)){ showToast("الرقم السري من 4 إلى 8 أرقام","error"); return; }
  if(v.pin && id && (e.isAdmin || pcPermsOf(e).length) && !pcPermEditor()){ showToast("تغيير الرقم السري لموظف له صلاحيات من مدير النظام فقط","error"); return; }
  if(v.pin && !v.extra.data.odooEmployeeId){ showToast("سجّل الرقم الوظيفي أولًا — الموظف يدخل به مع الرقم السري","error"); return; }
  if(!v.workDays.length){ showToast("اختر يوم عمل واحدًا على الأقل","error"); return; }
  if(v.status === "منتهي الخدمة" && !v.endDate){ showToast("اكتب تاريخ انتهاء الخدمة (آخر يوم عمل)","error"); return; }
  if(v.endDate && v.hireDate && v.endDate < v.hireDate){ showToast("تاريخ انتهاء الخدمة قبل تاريخ المباشرة","error"); return; }
  if(v.endDate && v.endDate <= pcHrToday()) v.status = "منتهي الخدمة";
  if(v.status === "نشط" && v.endDate && v.endDate < pcHrToday()) v.status = "منتهي الخدمة";
  if(v.managerId && id){
    let m = pcHrEmp(v.managerId), hops = 0;
    while(m && hops++ < 20){ if(m.id === id){ showToast("لا يمكن: هذا الاختيار يجعل الموظف مديرًا لمديره","error"); return; } m = m.managerId ? pcHrEmp(m.managerId) : null; }
  }
  if(e.isAdmin && !v.extra.data.odooEmployeeId){ showToast("مدير النظام يحتاج رقمًا وظيفيًا (اسم المستخدم)","error"); return; }
  if(e.isAdmin && v.status !== "نشط" && !pcHrEmps().some(x=>x.id!==id && x.isAdmin && pcHrActive(x))){ showToast("لا يمكن إيقاف آخر مدير نظام","error"); return; }
  if(v.extra.data.odooEmployeeId && pcHrEmps().some(x=>x.id!==id && String(x.odooEmployeeId||"")===v.extra.data.odooEmployeeId)){
    showToast("الرقم الوظيفي مستخدم لموظف آخر","error"); return;
  }
  const data = {name:v.name, role:v.role, status:v.status, branchId:v.branchId, section:isChef ? v.section : (v.section||""),
    monthlySalary:v.monthlySalary, ...v.payrollProfile, ...v.salaryParts,
    hireDate:v.hireDate, endDate:v.endDate||"", annualLeaveDays:v.annualLeaveDays, workDays:v.workDays, managerId:v.managerId||"", ...v.extra.data, updatedAtMs:Date.now()};
  try{
    const {db,addDoc,collection,doc,updateDoc} = window.firebaseDB;
    let empId = id;
    if(id) await updateDoc(doc(db,"hr_employees",id), data);
    else empId = (await addDoc(collection(db,"hr_employees"), {...data, createdAtMs:Date.now()})).id;
    if(v.pin){ const salt = pcEmpSalt(); await updateDoc(doc(db,"hr_employees",empId), {pwSalt:salt, pwHash:await pcEmpHash(v.pin, salt), pwAlgo:"pbkdf2-sha256-150k", pwSetAtMs:Date.now(), pinHash:"", pinSalt:""}); }
    await pcHrSyncChef(empId, {...e, ...data}, isChef);
    showToast(id ? "تم حفظ ملف الموظف" : "تمت إضافة الموظف");
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}
function pcHrRoleChanged(){
  const role = document.getElementById("hrRole")?.value, b = document.getElementById("hrBranch")?.value;
  const sel = document.getElementById("hrSection"), wrap = document.getElementById("hrSecWrap");
  if(!sel) return;
  const names = pcChefSecNames(b);
  const keep = sel.value || sel.dataset.cur || "";
  const depts = role === "شيف" ? [] : pcDepts().filter(d=>!names.includes(d));
  sel.innerHTML = `${role==="شيف" ? "" : `<option value="">بدون قسم</option>`}<optgroup label="أقسام المطبخ — ${escapeHtml(pcBranchName(b))}">${names.map(n=>`<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("")}</optgroup>${depts.length ? `<optgroup label="أقسام إدارية">${depts.map(n=>`<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("")}</optgroup>` : ""}`;
  if([...sel.options].some(o=>o.value===keep)) sel.value = keep;
  if(wrap) wrap.querySelector("label").textContent = role === "شيف" ? "القسم (مطلوب للشيف)" : "القسم (اختياري)";
}
/* Keep the chef login record in step with the employee file. */
async function pcHrSyncChef(empId, e, isChef){
  const {db,addDoc,collection,doc,updateDoc,serverTimestamp} = window.firebaseDB;
  const active = isChef && pcHrActive(e);
  if(e.chefId){
    await updateDoc(doc(db,"chefs",e.chefId), {name:e.name, branchId:e.branchId, section:e.section||"", employeeId:empId, inactive:!active});
  } else if(active){
    const ref = await addDoc(collection(db,"chefs"), {name:e.name, branchId:e.branchId, section:e.section, employeeId:empId, createdAt:serverTimestamp()});
    await updateDoc(doc(db,"hr_employees",empId), {chefId:ref.id});
  }
}
function pcHrEmpSummary(e){
  const y = String(new Date().getFullYear());
  const used = pcHrLeaveUsed(e.id, y);
  const bal = Number(e.annualLeaveDays ?? 21) - used;
  const d = pcHrDocState(e.id);
  return `الإجازة السنوية ${y}: مستخدم ${used} · المتبقي ${bal} يوم${d.expired||d.soon ? ` · مستندات تحتاج متابعة: ${d.expired + d.soon}` : ""}`;
}

/* ----- Attendance (settings report + corrections) ----- */
/* Attendance report scope: all employees, one employee, a hand-picked group, or one section / job.
   "كل الفروع" widens the base list beyond the branch chosen in the settings bar. */
var pcHrF = {scope:"all", sec:"", emp:"", group:[], allBr:false, gq:"", from:"", to:""};
function pcHrBaseEmps(){ return (pcHrF.allBr ? pcHrEmps().slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),"ar")) : pcHrBranchEmps(settingsBranch)); }
function pcHrSecOptions(){
  const base = pcHrBaseEmps(), secs = {}, roles = {};
  base.forEach(e=>{ const s = String(e.section||"").trim(); if(s) secs[s] = (secs[s]||0)+1; const r = String(e.role||"").trim(); if(r) roles[r] = (roles[r]||0)+1; });
  return {secs, roles};
}
function pcHrPeriod(){
  if(pcHrAttMode === "day") return [pcHrDay, pcHrDay];
  if(pcHrAttMode === "month"){ const first = pcHrDay.slice(0,7) + "-01"; const d = new Date(pcHrDayStart(first)); return [first, pcHrDayKey(new Date(d.getFullYear(), d.getMonth()+1, 0).getTime())]; }
  return [pcHrF.from, pcHrF.to];
}
function pcHrScopeEmps(){
  const [pf, pt] = pcHrPeriod();
  return pcHrScopeEmpsAll().filter(e=>pcHrInPeriod(e, pf, pt));
}
function pcHrScopeEmpsAll(){
  const base = pcHrBaseEmps(), f = pcHrF;
  if(f.scope === "emp") return base.filter(e=>e.id === f.emp);
  if(f.scope === "group") return base.filter(e=>f.group.includes(e.id));
  if(f.scope === "sec" && f.sec){
    const v = f.sec.slice(2);
    return f.sec.startsWith("s:") ? base.filter(e=>String(e.section||"").trim() === v) : base.filter(e=>String(e.role||"").trim() === v);
  }
  return base;
}
function pcHrScopeLabel(){
  const f = pcHrF, br = f.allBr ? "كل الفروع" : pcBranchName(settingsBranch);
  if(f.scope === "emp") return (pcHrEmp(f.emp)?.name || "موظف") + " — " + br;
  if(f.scope === "group") return `مجموعة (${f.group.length}) — ${br}`;
  if(f.scope === "sec" && f.sec) return (f.sec.startsWith("s:") ? "قسم " : "وظيفة ") + f.sec.slice(2) + " — " + br;
  return "كل الموظفين — " + br;
}
function pcHrScopeHtml(){
  const f = pcHrF, base = pcHrBaseEmps(), o = pcHrSecOptions();
  const seg = [["all","الكل"],["sec","قسم / وظيفة"],["emp","موظف"],["group","مجموعة"]];
  let pick = "";
  if(f.scope === "sec"){
    pick = `<select onchange="pcHrF.sec=this.value;pcHrDrawAttendance()"><option value="">اختر القسم أو الوظيفة</option>
      ${Object.keys(o.secs).length ? `<optgroup label="الأقسام">${Object.keys(o.secs).sort((a,b)=>a.localeCompare(b,"ar")).map(x=>`<option value="s:${escapeHtml(x)}" ${f.sec==="s:"+x?"selected":""}>${escapeHtml(x)} (${o.secs[x]})</option>`).join("")}</optgroup>` : ""}
      ${Object.keys(o.roles).length ? `<optgroup label="الوظائف">${Object.keys(o.roles).sort((a,b)=>a.localeCompare(b,"ar")).map(x=>`<option value="r:${escapeHtml(x)}" ${f.sec==="r:"+x?"selected":""}>${escapeHtml(x)} (${o.roles[x]})</option>`).join("")}</optgroup>` : ""}
    </select>`;
  }else if(f.scope === "emp"){
    pick = `<select onchange="pcHrF.emp=this.value;pcHrDrawAttendance()"><option value="">اختر الموظف</option>
      ${base.map(e=>`<option value="${escapeHtml(e.id)}" ${f.emp===e.id?"selected":""}>${escapeHtml(e.name)}${e.odooEmployeeId?` #${escapeHtml(e.odooEmployeeId)}`:""}${f.allBr?` — ${escapeHtml(pcBranchName(pcBranchOf(e)))}`:""}</option>`).join("")}</select>`;
  }else if(f.scope === "group"){
    pick = `<details class="pc123-group" ${f.group.length?"":"open"}><summary>${f.group.length ? `تم اختيار ${f.group.length} موظف` : "اختر الموظفين"} <i class="fa-solid fa-chevron-down"></i></summary>
      <input type="search" placeholder="بحث بالاسم" value="${escapeHtml(f.gq)}" oninput="pcHrF.gq=this.value;pcHrGroupFilter(this)">
      <div class="pc123-gact"><button type="button" class="mini-btn" onclick="pcHrGroupAll(true)">تحديد الظاهر</button><button type="button" class="mini-btn" onclick="pcHrGroupAll(false)">إلغاء الكل</button></div>
      <div class="pc123-glist">${base.map(e=>`<label data-n="${escapeHtml(String(e.name||"").toLowerCase()+" "+(e.role||"")+" "+(e.section||""))}"><input type="checkbox" value="${escapeHtml(e.id)}" ${f.group.includes(e.id)?"checked":""} onchange="pcHrGroupSet(this)"> <span>${escapeHtml(e.name)}</span><small>${escapeHtml([e.role,e.section].filter(Boolean).join(" · "))}</small></label>`).join("")}</div>
    </details>`;
  }
  return `<div class="pc123-scope">
    <div class="pc60-chips">${seg.map(x=>`<button type="button" class="pc60-fchip ${f.scope===x[0]?"active":""}" onclick="pcHrF.scope='${x[0]}';renderSettingsHrAttendance()">${x[1]}</button>`).join("")}
</div>
    <label class="pc123-allbr"><input type="checkbox" ${f.allBr?"checked":""} onchange="pcHrF.allBr=this.checked;renderSettingsHrAttendance()"> كل الفروع (بدل الفرع المختار فوق)</label>
    ${pick ? `<div class="pc123-pick">${pick}</div>` : ""}
  </div>`;
}
function pcHrGroupFilter(inp){
  const q = String(inp.value||"").trim().toLowerCase();
  inp.closest("details").querySelectorAll(".pc123-glist label").forEach(l=>{ l.hidden = !!q && !l.dataset.n.includes(q); });
}
function pcHrGroupSet(cb){
  const g = new Set(pcHrF.group);
  cb.checked ? g.add(cb.value) : g.delete(cb.value);
  pcHrF.group = [...g];
  const sm = cb.closest("details")?.querySelector("summary");
  if(sm) sm.firstChild.textContent = pcHrF.group.length ? `تم اختيار ${pcHrF.group.length} موظف ` : "اختر الموظفين ";
  clearTimeout(pcHrGroupSet.t); pcHrGroupSet.t = setTimeout(()=>{ const box = document.getElementById("pcHrAttBox"); if(box) box.innerHTML = pcHrBodyHtml(); }, 250);
}
function pcHrGroupAll(on){
  const d = document.querySelector(".pc123-group");
  if(!d) return;
  d.querySelectorAll(".pc123-glist label").forEach(l=>{ if(!l.hidden || !on){ const cb = l.querySelector("input"); cb.checked = on; } });
  pcHrF.group = [...d.querySelectorAll(".pc123-glist input:checked")].map(x=>x.value);
  pcHrDrawAttendance();
}

function renderSettingsHrAttendance(){
  if(!pcHrDay) pcHrDay = pcHrToday();
  if(!pcHrF.from){ pcHrF.from = pcHrToday().slice(0,7) + "-01"; pcHrF.to = pcHrToday(); }
  const m = pcHrAttMode;
  const dateIn = m === "range"
    ? `<span class="pc123-range"><input type="date" value="${pcHrF.from}" onchange="pcHrF.from=this.value;pcHrDrawAttendance()"><b>إلى</b><input type="date" value="${pcHrF.to}" onchange="pcHrF.to=this.value;pcHrDrawAttendance()"></span>`
    : `<input id="pcHrDayInput" type="${m==="day"?"date":"month"}" value="${m==="day" ? pcHrDay : pcHrDay.slice(0,7)}"
        onchange="pcHrDay = this.value.length===7 ? this.value+'-01' : this.value; pcHrDrawAttendance()">`;
  pcHrShell("hrAtt", `
    <div class="pc103-attbar">
      <div class="pc60-chips">
        <button type="button" class="pc60-fchip ${m==="day"?"active":""}" onclick="pcHrAttMode='day';renderSettingsHrAttendance()">يومي</button>
        <button type="button" class="pc60-fchip ${m==="month"?"active":""}" onclick="pcHrAttMode='month';renderSettingsHrAttendance()">ملخص الشهر</button>
        <button type="button" class="pc60-fchip ${m==="range"?"active":""}" onclick="pcHrAttMode='range';renderSettingsHrAttendance()">تفصيلي لفترة</button>
      </div>
      ${dateIn}
      <button type="button" class="btn btn-light" onclick="openSettingsTab('hrReport')"><i class="fa-solid fa-file-lines"></i> تقرير الحضور والجزاءات</button>
      ${m==="day" ? `<button type="button" class="btn btn-light" onclick="pcHrExportDay()"><i class="fa-solid fa-file-excel"></i> Excel</button><button type="button" class="btn btn-light" onclick="pcHrManualAtt()">تسجيل يدوي</button>` : `<button type="button" class="btn btn-light" onclick="${m==="month"?"pcHrExportMonth()":"pcHrExportRange()"}"><i class="fa-solid fa-file-excel"></i> Excel</button>`}
    </div>
    <div id="pcHrScopeBox"></div>
    <div id="pcHrAttBox"></div>`);
  pcHrDrawAttendance();
}
function pcHrDrawAttendance(){
  const sb = document.getElementById("pcHrScopeBox");
  if(sb){
    const keepOpen = sb.querySelector(".pc123-group")?.open;
    sb.innerHTML = pcHrScopeHtml();
    if(keepOpen != null){ const d = sb.querySelector(".pc123-group"); if(d) d.open = keepOpen; const q = sb.querySelector(".pc123-group input[type=search]"); if(q && q.value) pcHrGroupFilter(q); }
  }
  const box = document.getElementById("pcHrAttBox");
  if(box) box.innerHTML = pcHrBodyHtml();
}
function pcHrBodyHtml(){
  const f = pcHrF;
  if((f.scope === "emp" && !f.emp) || (f.scope === "group" && !f.group.length) || (f.scope === "sec" && !f.sec))
    return `<div class="placeholder">${f.scope==="emp" ? "اختر الموظف" : f.scope==="group" ? "اختر موظفًا واحدًا على الأقل" : "اختر القسم أو الوظيفة"}</div>`;
  const head = `<p class="pc123-label"><i class="fa-solid fa-users"></i> ${escapeHtml(pcHrScopeLabel())} · ${pcHrScopeEmps().length} موظف</p>`;
  return head + (pcHrAttMode === "day" ? pcHrDayHtml() : pcHrAttMode === "month" ? pcHrMonthHtml() : pcHrRangeHtml());
}
function pcHrDayHtml(){
  const day = pcHrDay;
  const rows = pcHrScopeEmps().map(e=>({e, r:pcHrDayResult(e, day)})).filter(x=>x.r.status!=="قبل المباشرة" && x.r.status!=="بعد انتهاء الخدمة");
  const c = k=>rows.filter(x=>x.r.tone===k).length;
  return `
    <div class="pc103-kpis"><span class="ok">${c("ok")} حاضر</span><span class="warn">${c("warn")} متأخر / ناقص</span><span class="bad">${c("bad")} غائب</span><span class="info">${c("info")} إجازة</span></div>
    ${rows.length ? `<div class="premium-table-wrap"><table class="premium-table pc103-table"><thead><tr><th>الموظف</th><th>الدوام</th><th>الحضور</th><th>الانصراف</th><th>العمل الفعلي</th><th>إضافي</th><th>نقص</th><th>التأخير</th><th>خروج مبكر</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>
      ${rows.map(({e,r})=>`<tr>
        <td><b>${escapeHtml(e.name)}</b><br><small>${escapeHtml([e.role, e.section, pcHrF.allBr ? pcBranchName(pcBranchOf(e)) : ""].filter(Boolean).join(" · "))}</small></td>
        <td>${r.sh ? pcChefShiftText(e) : "—"}</td>
        <td>${pcHrClock(r.inMs)}${pcGeoTag(r.recs[0]?.inGeo)}</td><td>${pcHrClock(r.outMs)}${pcGeoTag(r.recs[r.recs.length-1]?.outGeo)}</td>
        <td>${r.recs.length ? `<b>${pcHrDur(r.worked)}</b>${r.plan ? `<br><small>من ${pcHrDur(r.plan)}</small>` : ""}` : "—"}</td>
        <td>${r.over>=1 ? `<b class="pc124-ot">${pcHrDur(r.over)}</b>` : "—"}</td>
        <td>${r.short>=1 ? `<b class="pc124-sh">${pcHrDur(r.short)}</b>` : "—"}${r.excused>=1 ? `<br><small class="pc125-ex">مستأذن ${pcHrDur(r.excused)}</small>` : ""}</td>
        <td>${r.late>=1 ? pcHrDur(r.late) : "—"}</td><td>${r.early>=1 ? pcHrDur(r.early) : "—"}</td>
        <td><em class="pc103-tag ${r.tone}">${escapeHtml(r.status)}</em>${r.recs.some(a=>a.editedBy)?` <em class="pc103-tag warn" title="سُجّل أو عُدّل يدويًا من الموارد البشرية">يدوي</em>`:""}</td>
        <td>${r.recs.length ? `<button class="mini-btn" data-id="${escapeHtml(r.recs[r.recs.length-1].id)}" onclick="pcHrFixAtt(this.dataset.id)">تصحيح</button>` : ""}</td>
      </tr>`).join("")}</tbody></table></div>` : `<div class="placeholder">لا يوجد موظفون ضمن الاختيار</div>`}`;
}
function pcHrSumRange(e, from, to){
  const pen = pcPenSum(e.id, from, to);
  const s = {e, penDays:pen.days, penAmount:pen.amount, penWarns:pen.warns, present:0, late:0, lateMin:0, earlyMin:0, overMin:0, overDays:0, shortMin:0, shortDays:0, absent:0, leave:0, missingOut:0, workedMin:0, days:[]};
  for(let d = from; d <= to; d = pcHrAddDays(d,1)){
    const r = pcHrDayResult(e, d);
    s.days.push({d, r});
    if(r.recs.length){ s.present++; s.workedMin += r.worked; if(r.late>=1){ s.late++; s.lateMin += r.late; } s.earlyMin += r.early; if(r.over>=1){ s.overDays++; s.overMin += r.over; } if(r.short>=1){ s.shortDays++; s.shortMin += r.short; } if(r.status==="لم يسجل انصراف") s.missingOut++; }
    else if(r.leave) s.leave++;
    else if(r.status==="غائب") s.absent++;
  }
  return s;
}
function pcHrMonthRows(){
  const first = pcHrDay.slice(0,7) + "-01";
  const last = pcHrAddDays(pcHrDayKey(new Date(new Date(pcHrDayStart(first)).getFullYear(), new Date(pcHrDayStart(first)).getMonth()+1, 1).getTime()), -1);
  const end = last < pcHrToday() ? last : pcHrToday();
  return pcHrScopeEmps().map(e=>pcHrSumRange(e, first, end));
}
function pcHrSumTable(rows){
  return `<div class="premium-table-wrap"><table class="premium-table pc103-table"><thead><tr><th>الموظف</th><th>أيام الحضور</th><th>مرات التأخير</th><th>دقائق التأخير</th><th>دقائق الخروج المبكر</th><th>ساعات العمل</th><th>ساعات إضافية</th><th>ساعات نقص</th><th>غياب</th><th>إجازة</th><th>بدون انصراف</th><th>جزاءات معتمدة</th></tr></thead><tbody>
    ${rows.map(s=>`<tr><td><b>${escapeHtml(s.e.name)}</b><br><small>${escapeHtml([s.e.odooEmployeeId?"#"+s.e.odooEmployeeId:"", s.e.role, s.e.section, pcHrF.allBr ? pcBranchName(pcBranchOf(s.e)) : ""].filter(Boolean).join(" · "))}</small></td>
      <td>${s.present}</td><td>${s.late}</td><td>${Math.round(s.lateMin)}</td><td>${Math.round(s.earlyMin)}</td>
      <td><b>${(s.workedMin/60).toFixed(2)}</b></td>
      <td>${s.overMin>=1 ? `<b class="pc124-ot">${(s.overMin/60).toFixed(2)}</b><br><small>${s.overDays} يوم</small>` : "0"}</td>
      <td>${s.shortMin>=1 ? `<b class="pc124-sh">${(s.shortMin/60).toFixed(2)}</b><br><small>${s.shortDays} يوم</small>` : "0"}</td>
      <td>${s.absent ? `<em class="pc103-tag bad">${s.absent}</em>` : 0}</td><td>${s.leave}</td><td>${s.missingOut ? `<em class="pc103-tag warn">${s.missingOut}</em>` : 0}</td>
      <td>${s.penDays||s.penAmount||s.penWarns ? `<em class="pc103-tag bad">${[s.penDays?`${pc60Num(s.penDays)} يوم`:"", s.penAmount?`${pc60Num(s.penAmount)} ر.س`:"", s.penWarns?`${s.penWarns} إنذار`:""].filter(Boolean).join(" + ")}</em>` : "—"}</td></tr>`).join("")}
    ${rows.length > 1 ? (()=>{ const t = k=>rows.reduce((a,s)=>a+s[k],0); return `<tr class="pc123-total"><td><b>الإجمالي (${rows.length})</b></td><td>${t("present")}</td><td>${t("late")}</td><td>${Math.round(t("lateMin"))}</td><td>${Math.round(t("earlyMin"))}</td><td>${(t("workedMin")/60).toFixed(2)}</td><td>${(t("overMin")/60).toFixed(2)}</td><td>${(t("shortMin")/60).toFixed(2)}</td><td>${t("absent")}</td><td>${t("leave")}</td><td>${t("missingOut")}</td><td>${pc60Num(t("penDays"))} يوم · ${pc60Num(t("penAmount"))} ر.س</td></tr>`; })() : ""}
    </tbody></table></div>`;
}
function pcHrMonthHtml(){
  const rows = pcHrMonthRows();
  if(!rows.length) return `<div class="placeholder">لا يوجد موظفون ضمن الاختيار</div>`;
  return `<p class="pc85-hint">من أول الشهر حتى اليوم. الغياب = يوم عمل بلا حضور ولا إجازة معتمدة. الإضافي والنقص = ساعات العمل الفعلية مقارنة بساعات الدوام الطبيعية لليوم (الحضور المبكر يعوّض الانصراف المبكر). يوم الراحة كله إضافي.</p>${pcHrSumTable(rows)}`;
}
function pcHrRangeOk(){
  const f = pcHrF;
  if(!f.from || !f.to) return "اختر تاريخ البداية والنهاية";
  if(f.from > f.to) return "تاريخ البداية بعد تاريخ النهاية";
  if(pcHrDaysBetween(f.from, f.to) > 93) return "أقصى مدة للتقرير التفصيلي 93 يومًا";
  return "";
}
function pcHrRangeRows(){
  const to = pcHrF.to > pcHrToday() ? pcHrToday() : pcHrF.to;
  return pcHrScopeEmps().map(e=>pcHrSumRange(e, pcHrF.from, to));
}
function pcHrRangeHtml(){
  const err = pcHrRangeOk();
  if(err) return `<div class="placeholder">${err}</div>`;
  const rows = pcHrRangeRows();
  if(!rows.length) return `<div class="placeholder">لا يوجد موظفون ضمن الاختيار</div>`;
  const det = rows.map(s=>{
    const days = s.days.filter(x=>x.r.status!=="قبل المباشرة" && x.r.status!=="بعد انتهاء الخدمة");
    return `<details class="pc123-emp" ${rows.length===1?"open":""}><summary><b>${escapeHtml(s.e.name)}</b>
      <span>حضور ${s.present} · تأخير ${Math.round(s.lateMin)}د · إضافي ${(s.overMin/60).toFixed(2)} س · نقص ${(s.shortMin/60).toFixed(2)} س · غياب ${s.absent} · ${(s.workedMin/60).toFixed(1)} ساعة</span></summary>
      <div class="premium-table-wrap"><table class="premium-table pc103-table"><thead><tr><th>اليوم</th><th>الدوام</th><th>الحضور</th><th>الانصراف</th><th>العمل الفعلي</th><th>إضافي</th><th>نقص</th><th>التأخير</th><th>خروج مبكر</th><th>الحالة</th></tr></thead><tbody>
      ${days.map(({d,r})=>`<tr><td>${pcHrDateText(d)}</td><td>${r.sh ? pcChefShiftText(s.e) : "—"}</td><td>${pcHrClock(r.inMs)}</td><td>${pcHrClock(r.outMs)}</td>
        <td>${r.recs.length ? pcHrDur(r.worked) : "—"}</td><td>${r.over>=1 ? `<b class="pc124-ot">${pcHrDur(r.over)}</b>` : "—"}</td><td>${r.short>=1 ? `<b class="pc124-sh">${pcHrDur(r.short)}</b>` : "—"}${r.excused>=1 ? `<br><small class="pc125-ex">مستأذن ${pcHrDur(r.excused)}</small>` : ""}</td>
        <td>${r.late>=1 ? pcHrDur(r.late) : "—"}</td><td>${r.early>=1 ? pcHrDur(r.early) : "—"}</td>
        <td><em class="pc103-tag ${r.tone}">${escapeHtml(r.status)}</em></td></tr>`).join("")}
      </tbody></table></div></details>`;
  }).join("");
  return `<p class="pc85-hint">ملخص الفترة ثم تفاصيل كل موظف يومًا بيوم. الغياب = يوم عمل بلا حضور ولا إجازة معتمدة. الإضافي والنقص = ساعات العمل الفعلية مقارنة بساعات الدوام الطبيعية لليوم (الحضور المبكر يعوّض الانصراف المبكر). يوم الراحة كله إضافي.</p>${pcHrSumTable(rows)}<div class="pc123-dets">${det}</div>`;
}
function pcHrXlsxName(tag){
  return `attendance-${pcHrScopeLabel().replace(/[\\/:*?"<>|]+/g," ").replace(/\s+/g,"-")}-${tag}.xlsx`;
}
function pcHrSumRow(s){
  return {"الموظف":s.e.name, "الرقم الوظيفي أودو":s.e.odooEmployeeId||"", "الوظيفة":s.e.role||"", "القسم":s.e.section||"", "الفرع":pcBranchName(pcBranchOf(s.e)),
    "أيام الحضور":s.present, "مرات التأخير":s.late, "دقائق التأخير":Math.round(s.lateMin), "دقائق الخروج المبكر":Math.round(s.earlyMin),
    "ساعات العمل":Number((s.workedMin/60).toFixed(2)), "ساعات إضافية":Number((s.overMin/60).toFixed(2)), "أيام بها إضافي":s.overDays,
    "ساعات نقص":Number((s.shortMin/60).toFixed(2)), "أيام بها نقص":s.shortDays,
    "أيام الغياب":s.absent, "أيام الإجازة":s.leave, "أيام بدون انصراف":s.missingOut,
    "جزاء بالأيام (معتمد)":s.penDays||0, "جزاء بالمبلغ ر.س (معتمد)":s.penAmount||0, "إنذارات":s.penWarns||0};
}
function pcHrExportMonth(){
  if(typeof XLSX === "undefined"){ showToast("مكتبة Excel غير متاحة الآن","error"); return; }
  const rows = pcHrMonthRows();
  if(!rows.length){ showToast("لا يوجد موظفون ضمن الاختيار","warn"); return; }
  const ws = XLSX.utils.json_to_sheet(rows.map(pcHrSumRow)), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "الحضور");
  XLSX.writeFile(wb, pcHrXlsxName(pcHrDay.slice(0,7)));
}
/* Excel: plain 24h HH:MM with Latin digits so the sheet sorts and calculates. */
function pcHrClockX(ms){ if(!ms) return ""; const d = new Date(ms); return String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0"); }
function pcHrExportDay(){
  if(typeof XLSX === "undefined"){ showToast("مكتبة Excel غير متاحة الآن","error"); return; }
  const rows = pcHrScopeEmps().map(e=>({e, r:pcHrDayResult(e, pcHrDay)})).filter(x=>x.r.status!=="قبل المباشرة" && x.r.status!=="بعد انتهاء الخدمة");
  if(!rows.length){ showToast("لا يوجد موظفون ضمن الاختيار","warn"); return; }
  const data = rows.map(({e,r})=>({"التاريخ":pcHrDay, "الموظف":e.name, "الرقم الوظيفي أودو":e.odooEmployeeId||"", "الوظيفة":e.role||"", "القسم":e.section||"", "الفرع":pcBranchName(pcBranchOf(e)),
    "الدوام":r.sh ? pcChefShiftText(e) : "", "الحضور":pcHrClockX(r.inMs), "الانصراف":pcHrClockX(r.outMs),
    "ساعات العمل":r.recs.length ? Number((r.worked/60).toFixed(2)) : 0, "الساعات الطبيعية":Number(((r.plan||0)/60).toFixed(2)),
    "ساعات إضافية":Number(((r.over||0)/60).toFixed(2)), "ساعات نقص":Number(((r.short||0)/60).toFixed(2)), "استئذان معتمد (دقائق)":Math.round(r.excused||0),
    "دقائق التأخير":Math.round(r.late||0), "دقائق الخروج المبكر":Math.round(r.early||0), "الحالة":r.status}));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), "الحضور");
  XLSX.writeFile(wb, pcHrXlsxName(pcHrDay));
}
function pcHrExportRange(){
  if(typeof XLSX === "undefined"){ showToast("مكتبة Excel غير متاحة الآن","error"); return; }
  const err = pcHrRangeOk(); if(err){ showToast(err,"error"); return; }
  const rows = pcHrRangeRows();
  if(!rows.length){ showToast("لا يوجد موظفون ضمن الاختيار","warn"); return; }
  const det = [];
  rows.forEach(s=>s.days.filter(x=>x.r.status!=="قبل المباشرة" && x.r.status!=="بعد انتهاء الخدمة").forEach(({d,r})=>det.push({
    "الموظف":s.e.name, "الرقم الوظيفي أودو":s.e.odooEmployeeId||"", "القسم":s.e.section||"", "الفرع":pcBranchName(pcBranchOf(s.e)), "التاريخ":d,
    "الحضور":pcHrClockX(r.inMs), "الانصراف":pcHrClockX(r.outMs),
    "الدوام":r.sh ? pcChefShiftText(s.e) : "", "ساعات العمل":r.recs.length ? Number((r.worked/60).toFixed(2)) : 0, "الساعات الطبيعية":Number(((r.plan||0)/60).toFixed(2)),
    "ساعات إضافية":Number(((r.over||0)/60).toFixed(2)), "ساعات نقص":Number(((r.short||0)/60).toFixed(2)), "استئذان معتمد (دقائق)":Math.round(r.excused||0),
    "دقائق التأخير":Math.round(r.late||0), "دقائق الخروج المبكر":Math.round(r.early||0), "الحالة":r.status})));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map(pcHrSumRow)), "الملخص");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(det), "التفاصيل");
  XLSX.writeFile(wb, pcHrXlsxName(`${pcHrF.from}_${pcHrF.to}`));
}
async function pcHrManualAtt(){
  const emps = pcHrBranchEmps(settingsBranch).filter(pcHrActive);
  if(!emps.length){ showToast("لا يوجد موظفون نشطون في هذا الفرع","error"); return; }
  const v = await pcSheet({title:"تسجيل حضور يدوي", icon:"fa-user-clock", body:`
    <label class="pc94-lb">الموظف</label><select id="hrmEmp" class="pc93-name">${emps.map(e=>`<option value="${escapeHtml(e.id)}">${escapeHtml(e.name)}</option>`).join("")}</select>
    <label class="pc94-lb">اليوم</label><input id="hrmDay" class="pc93-name" type="date" value="${pcHrDay}" max="${pcHrToday()}">
    <div class="pc102-shift"><div><label class="pc94-lb">الحضور</label><input id="hrmIn" class="pc93-name" type="time"></div>
      <div><label class="pc94-lb">الانصراف (اختياري)</label><input id="hrmOut" class="pc93-name" type="time"></div></div>
    <label class="pc94-lb">السبب (مطلوب)</label><input id="hrmWhy" class="pc93-name" maxlength="120" placeholder="مثال: نسي التسجيل">
    ${pcByField("hrmBy","اسم المسؤول")}`,
    actions:[{label:"حفظ", kind:"btn-main", value:h=>({emp:h.querySelector("#hrmEmp").value, day:h.querySelector("#hrmDay").value, tin:h.querySelector("#hrmIn").value,
      tout:h.querySelector("#hrmOut").value, why:h.querySelector("#hrmWhy").value.trim(), by:h.querySelector("#hrmBy").value.trim()})},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.day || !v.tin){ showToast("اكتب اليوم وموعد الحضور","error"); return; }
  if(!v.why || !v.by){ showToast("السبب واسم المسؤول مطلوبان للتسجيل اليدوي","error"); return; }
  const e = pcHrEmp(v.emp);
  const inMs = pcHrDayStart(v.day) + pcHrMin(v.tin)*60000;
  let outMs = v.tout ? pcHrDayStart(v.day) + pcHrMin(v.tout)*60000 : 0;
  if(outMs && outMs <= inMs) outMs += 86400000;
  if(inMs > Date.now() || outMs > Date.now()){ showToast("لا يمكن تسجيل وقت في المستقبل","error"); return; }
  pcStoreSaveBy(v.by);
  const {db,addDoc,collection} = window.firebaseDB;
  try{
    await addDoc(collection(db,"hr_attendance"), {employeeId:e.id, name:e.name, branchId:pcBranchOf(e), day:v.day, inMs, outMs:outMs||0,
      source:"manual", editedBy:v.by, editReason:v.why, editedAtMs:Date.now(), createdAtMs:Date.now()});
    showToast("تم التسجيل اليدوي");
  }catch(err){ console.error(err); showToast("تعذر الحفظ","error"); }
}
async function pcHrFixAtt(recId){
  const a = pcHrList("hrAttendance", hrAttendance).find(x=>x.id===recId);
  if(!a) return;
  const t = ms=>{ if(!ms) return ""; const d = new Date(ms); return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`; };
  const v = await pcSheet({title:`تصحيح حضور ${a.name||""}`, icon:"fa-user-clock", body:`
    <p class="pc85-hint">${pcHrDateText(a.day)}${a.editedBy ? ` · آخر تعديل: ${escapeHtml(a.editedBy)} — ${pcNoteHtml(a.editReason||"")}` : ""}</p>
    <div class="pc102-shift"><div><label class="pc94-lb">الحضور</label><input id="hrfIn" class="pc93-name" type="time" value="${t(a.inMs)}"></div>
      <div><label class="pc94-lb">الانصراف</label><input id="hrfOut" class="pc93-name" type="time" value="${t(a.outMs)}"></div></div>
    <label class="pc94-lb">سبب التصحيح (مطلوب)</label><input id="hrfWhy" class="pc93-name" maxlength="120">
    ${pcByField("hrfBy","اسم المسؤول")}`,
    actions:[{label:"حفظ التصحيح", kind:"btn-main", value:h=>({tin:h.querySelector("#hrfIn").value, tout:h.querySelector("#hrfOut").value, why:h.querySelector("#hrfWhy").value.trim(), by:h.querySelector("#hrfBy").value.trim()})},
      {label:"إلغاء السجل", kind:"btn-light", value:h=>({void:true, why:h.querySelector("#hrfWhy").value.trim(), by:h.querySelector("#hrfBy").value.trim()})},
      {label:"رجوع", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.why || !v.by){ showToast("السبب واسم المسؤول مطلوبان","error"); return; }
  const {db,doc,updateDoc} = window.firebaseDB;
  const audit = {editedBy:v.by, editReason:v.why, editedAtMs:Date.now(), before:{inMs:a.inMs, outMs:a.outMs||0}};
  pcStoreSaveBy(v.by);
  try{
    if(v.void){ await updateDoc(doc(db,"hr_attendance",recId), {...audit, voided:true}); showToast("تم إلغاء السجل"); return; }
    if(!v.tin){ showToast("موعد الحضور مطلوب","error"); return; }
    const inMs = pcHrDayStart(a.day) + pcHrMin(v.tin)*60000;
    let outMs = v.tout ? pcHrDayStart(a.day) + pcHrMin(v.tout)*60000 : 0;
    if(outMs && outMs <= inMs) outMs += 86400000;
    if(inMs > Date.now() || outMs > Date.now()){ showToast("لا يمكن تسجيل وقت في المستقبل","error"); return; }
    await updateDoc(doc(db,"hr_attendance",recId), {...audit, inMs, outMs});
    showToast("تم حفظ التصحيح");
  }catch(err){ console.error(err); showToast("تعذر الحفظ","error"); }
}

/* ----- Leaves ----- */
function pcHrLeaveUsed(empId, year){
  return pcHrList("hrLeaves", hrLeaves).filter(l=>pcRqKind(l)==="leave" && l.employeeId===empId && l.status==="معتمدة" && l.type==="سنوية" && String(l.from).startsWith(year))
    .reduce((s,l)=>s + Number(l.days||0), 0);
}
function renderSettingsHrLeaves(){
  if(pcHrLeaveFilter === "معلقة") pcHrLeaveFilter = PC_RQ.hr;
  pcHrShell("hrLeave", `
    <div class="pc103-attbar">
      <div class="pc60-chips">${[PC_RQ.hr, PC_RQ.mgr, PC_RQ.emp, PC_RQ.ok, PC_RQ.no, "الكل"].map(f=>{ const n = f===PC_RQ.hr||f===PC_RQ.mgr||f===PC_RQ.emp ? pcRqHrList(f).length : 0; return `<button type="button" class="pc60-fchip ${pcHrLeaveFilter===f?"active":""}" onclick="pcHrLeaveFilter='${f}';renderSettingsHrLeaves()">${f}${n?` (${n})`:""}</button>`; }).join("")}</div>
      <button class="btn btn-main" onclick="pcHrAddLeave()">طلب جديد لموظف</button>
    </div>
    <p class="pc85-hint">الإجازة والاستئذان وتبرير التأخير: يوافق المدير المباشر أولًا ثم تعتمدها الموارد البشرية. الموظف بدون مدير مباشر يذهب طلبه للموارد البشرية مباشرة.</p>
    <div id="pcHrLeaveBox"></div>
    <h3 class="pc103-h">أرصدة الإجازة السنوية ${new Date().getFullYear()}</h3>
    <div id="pcHrBalBox"></div>`);
  pcHrDrawLeaves();
}
function pcRqHrList(f){
  const emps = new Set(pcHrBranchEmps(settingsBranch).map(e=>e.id));
  return pcHrList("hrLeaves", hrLeaves).filter(l=>emps.has(l.employeeId) && (f==="الكل" || pcRqStatus(l)===f))
    .sort((a,b)=>(b.createdAtMs||0)-(a.createdAtMs||0) || String(b.from||b.day).localeCompare(String(a.from||a.day)));
}
function pcHrDrawLeaves(){
  const box = document.getElementById("pcHrLeaveBox"), bal = document.getElementById("pcHrBalBox");
  if(!box) return;
  pcPenFinalizeDue();
  const list = pcRqHrList(pcHrLeaveFilter);
  box.innerHTML = list.length ? `<div class="pc125-list">${list.map(l=>pcRqCard(l, pcRqStatus(l)===PC_RQ.hr
      ? `<button class="mini-btn" data-id="${escapeHtml(l.id)}" onclick="pcHrDecideLeave(this.dataset.id,'معتمدة')">اعتماد</button><button class="mini-danger" data-id="${escapeHtml(l.id)}" onclick="pcHrDecideLeave(this.dataset.id,'مرفوضة')">رفض</button>` : "", true)).join("")}</div>`
    : `<div class="placeholder">لا توجد طلبات ${pcHrLeaveFilter==="الكل"?"":pcHrLeaveFilter}</div>`;
  if(bal){
    const y = String(new Date().getFullYear());
    const rows = pcHrBranchEmps(settingsBranch).filter(pcHrActive);
    bal.innerHTML = rows.length ? `<div class="premium-table-wrap"><table class="premium-table pc103-table"><thead><tr><th>الموظف</th><th>الاستحقاق</th><th>المستخدم</th><th>المتبقي</th></tr></thead><tbody>
      ${rows.map(e=>{ const used = pcHrLeaveUsed(e.id, y), ent = Number(e.annualLeaveDays ?? 21); return `<tr><td>${escapeHtml(e.name)}</td><td>${ent}</td><td>${used}</td><td><b class="${ent-used<0?"pc103-neg":""}">${ent-used}</b></td></tr>`; }).join("")}
      </tbody></table></div>` : "";
  }
}
async function pcHrAddLeave(){
  const emps = pcHrBranchEmps(settingsBranch).filter(pcHrActive);
  if(!emps.length){ showToast("لا يوجد موظفون نشطون في هذا الفرع","error"); return; }
  const id = await pcSheet({title:"طلب لموظف", icon:"fa-user", body:`<label class="pc94-lb">الموظف</label><select id="hrlEmp" class="pc93-name">${emps.map(e=>`<option value="${escapeHtml(e.id)}">${escapeHtml(e.name)}</option>`).join("")}</select>`,
    actions:[{label:"متابعة", kind:"btn-main", value:h=>h.querySelector("#hrlEmp").value},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(id) pcRqNew(id, {byHr:true});
}
async function pcHrDecideLeave(id, status){
  const l = pcHrList("hrLeaves", hrLeaves).find(x=>x.id===id);
  if(!l) return;
  if(pcRqStatus(l) !== PC_RQ.hr){ showToast(l.status === PC_RQ.emp ? "الجزاء بانتظار رد الموظف — لا يُعتمد قبل الرد أو انتهاء المهلة" : "الطلب ليس في مرحلة الموارد البشرية","error"); return; }
  const ok = status === "معتمدة";
  const me = pcEmpCurrent();
  const v = await pcSheet({title:ok?"اعتماد الطلب":"رفض الطلب", icon:"fa-signature", body:`
    ${pcRqCard(l, "", true)}
    ${me ? "" : pcByField("hrdBy","اسم المعتمد")}
    <label class="pc94-lb">ملاحظة ${ok?"(اختياري)":"— سبب الرفض"}</label><input id="hrdNote" class="pc93-name" maxlength="160">`,
    actions:[{label:ok?"اعتماد":"رفض", kind:ok?"btn-main":"btn-danger", value:h=>({by: me ? me.name : (h.querySelector("#hrdBy")?.value||"").trim(), note:h.querySelector("#hrdNote").value.trim()})},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.by){ showToast("اكتب اسم المعتمد","error"); return; }
  if(!ok && !v.note){ showToast("اكتب سبب الرفض","error"); return; }
  if(!me) pcStoreSaveBy(v.by);
  const {db,doc,updateDoc} = window.firebaseDB;
  try{ await updateDoc(doc(db,"hr_leaves",id), {status, decidedBy:v.by, decidedAtMs:Date.now(), hrNote:v.note}); showToast(ok?"تم اعتماد الطلب":"تم رفض الطلب"); }
  catch(err){ console.error(err); showToast("تعذر الحفظ","error"); }
}

/* =========================== Requests: leave / permission / late justification ===========================
 * Flow: employee (or HR on their behalf) submits → direct manager approves → HR approves.
 * No direct manager → straight to HR. Stored in hr_leaves with kind: leave | perm | late.
 * Old records with status "معلقة" are read as waiting for HR. */
var PC_RQ = {mgr:"بانتظار المدير", emp:"بانتظار رد الموظف", hr:"بانتظار الموارد البشرية", ok:"معتمدة", no:"مرفوضة"};
var PC_RQ_KINDS = {leave:["إجازة","fa-plane-departure"], perm:["استئذان","fa-door-open"], late:["تبرير تأخير","fa-clock"], pen:["جزاء","fa-gavel"]};
var pcRqView = null;
function pcRqKind(l){ return l && l.kind && PC_RQ_KINDS[l.kind] ? l.kind : "leave"; }
function pcRqStatus(l){
  if(!l) return "";
  if(l.status === PC_RQ.emp && pcPenExpired(l)) return PC_RQ.ok;   /* no reply within one working day: the penalty stands */
  return l.status === "معلقة" ? PC_RQ.hr : (l.status || PC_RQ.hr);
}
function pcPenExpired(l){ return pcRqKind(l) === "pen" && Number(l.replyDueMs||0) > 0 && Date.now() > Number(l.replyDueMs); }
/* Reply deadline: the same clock time on the employee's next working day (one working day). */
function pcPenDue(e, ms){
  let d = pcHrDayKey(ms);
  for(let i = 0; i < 14; i++){ d = pcHrAddDays(d, 1); if(pcHrWorkday(e, d) && !pcHrLeaveOn(e.id, d)) break; }
  const t = new Date(ms), base = new Date(pcHrDayStart(d));
  base.setHours(t.getHours(), t.getMinutes(), 0, 0);
  return base.getTime();
}
function pcDueText(ms){ return new Date(ms).toLocaleString("ar-SA",{weekday:"short", day:"numeric", month:"short", hour:"numeric", minute:"2-digit"}); }
function pcHrManagerOf(e){ const m = e && e.managerId ? pcHrEmp(e.managerId) : null; return m && m.id !== e.id && pcHrActive(m) ? m : null; }
function pcHrReports(mgrId){ return pcHrEmps().filter(x=>x.managerId===mgrId && x.id!==mgrId); }
function pcRqApprovedOn(empId, day){
  const out = {min:0, lateOk:false};
  pcHrList("hrLeaves", hrLeaves).forEach(l=>{
    if(l.employeeId!==empId || l.status!=="معتمدة" || l.day!==day) return;
    const k = pcRqKind(l);
    if(k === "perm") out.min += Number(l.minutes||0);
    if(k === "late"){ out.min += Number(l.minutes||0); out.lateOk = true; }
  });
  return out;
}
function pcRqMinOf(t){ const m = pcHrMin(t); return m == null ? null : m; }
function pcRqWhen(l){
  const k = pcRqKind(l);
  if(k === "leave") return `${escapeHtml(l.type||"")} · ${l.days||pcHrDaysBetween(l.from,l.to)} يوم · ${pcHrDateText(l.from)} ← ${pcHrDateText(l.to)}`;
  if(k === "perm") return `${pcHrDateText(l.day)} · من ${escapeHtml(l.fromTime||"")} إلى ${escapeHtml(l.toTime||"")} · ${pcHrDur(l.minutes||0)}`;
  if(k === "pen") return `${pcHrDateText(l.day)} · ${pcPenText(l)}${l.violation?` · ${escapeHtml(l.violation)}`:""}`;
  return `${pcHrDateText(l.day)} · تأخير ${pcHrDur(l.minutes||0)}`;
}
function pcPenText(l){ return l.penType === "amount" ? `خصم ${pc60Num(l.value)} ريال` : (l.penType === "warn" ? "إنذار كتابي" : `خصم ${pc60Num(l.value)} يوم`); }
function pcRqTone(st){ return st===PC_RQ.ok ? "ok" : st===PC_RQ.no ? "bad" : "warn"; }
function pcRqCard(l, actions, showName){
  const k = pcRqKind(l), st = pcRqStatus(l);
  const mgr = l.managerName || (l.managerId ? pcHrEmp(l.managerId)?.name : "");
  const steps = [];
  if(k === "pen"){
    steps.push(`صادر من المدير: ${escapeHtml(l.managerName||l.createdBy||"")}`);
    if(l.empReply) steps.push(`رد الموظف: ${pcNoteHtml(l.empReply)}`);
    else if(l.status === PC_RQ.emp && !pcPenExpired(l)) steps.push(`مهلة رد الموظف حتى ${escapeHtml(pcDueText(l.replyDueMs))}`);
    else if(l.autoFinal || pcPenExpired(l)) steps.push("لم يرد الموظف خلال يوم عمل — الجزاء نافذ");
  }
  else if(l.managerId) steps.push(l.mgrBy ? `المدير: ${l.mgrDecision==="رفض"?"رفض":"موافقة"} — ${escapeHtml(l.mgrBy)}${l.mgrNote?` (${pcNoteHtml(l.mgrNote)})`:""}` : `المدير: ${escapeHtml(mgr||"")} — لم يرد بعد`);
  if(k === "pen" && (l.autoFinal || (l.status === PC_RQ.emp && pcPenExpired(l)))){ /* final without HR */ }
  else if(st===PC_RQ.ok || (st===PC_RQ.no && l.decidedBy)) steps.push(`الموارد البشرية: ${st===PC_RQ.ok?"اعتماد":"رفض"} — ${escapeHtml(l.decidedBy||"")}${l.hrNote?` (${pcNoteHtml(l.hrNote)})`:""}`);
  else if(st===PC_RQ.hr) steps.push("الموارد البشرية: لم ترد بعد");
  return `<div class="pc125-card">
    <span class="pc125-ic"><i class="fa-solid ${PC_RQ_KINDS[k][1]}"></i></span>
    <div class="pc125-body">
      <div class="pc125-top"><b>${showName ? `${escapeHtml(l.name||"")} · ` : ""}${PC_RQ_KINDS[k][0]}</b><em class="pc103-tag ${pcRqTone(st)}">${escapeHtml(st)}</em></div>
      <small>${pcRqWhen(l)}</small>
      ${l.note ? `<p>${pcNoteHtml(l.note)}</p>` : ""}
      <ul class="pc125-steps">${steps.map(x=>`<li>${x}</li>`).join("")}</ul>
      ${actions ? `<div class="pc103-acts">${actions}</div>` : ""}
    </div></div>`;
}

/* New request (employee for themself, or HR for an employee). */
async function pcRqNew(empId, opt){
  opt = opt || {};
  const e = pcHrEmp(empId);
  if(!e){ showToast("الموظف غير موجود","error"); return; }
  const mgr = pcHrManagerOf(e);
  const today = pcHrToday();
  const k0 = opt.kind || "leave";
  const lateToday = pcHrDayResult(e, today).late;
  if(k0 !== "leave") setTimeout(()=>pcRqKindUi(document), 0);
  const v = await pcSheet({title:opt.byHr ? `طلب لـ ${e.name}` : "طلب جديد", icon:"fa-paper-plane", body:`
    <div class="pc60-seg2 pc125-kinds">${Object.keys(PC_RQ_KINDS).map(k=>`<label><input type="radio" name="rqK" value="${k}" ${k===k0?"checked":""} onchange="pcRqKindUi(this.closest('.pcSheet,.pc-sheet,#pcSheetHost')||document)"><span>${PC_RQ_KINDS[k][0]}</span></label>`).join("")}</div>
    <div data-k="leave">
      <label class="pc94-lb">نوع الإجازة</label><select id="rqType" class="pc93-name">${PC_HR_LEAVE_TYPES.map(t=>`<option>${t}</option>`).join("")}</select>
      <div class="pc102-shift"><div><label class="pc94-lb">من</label><input id="rqFrom" class="pc93-name" type="date" value="${today}"></div>
        <div><label class="pc94-lb">إلى</label><input id="rqTo" class="pc93-name" type="date" value="${today}"></div></div>
      <p class="pc85-hint">رصيد السنوية المتبقي: ${Number(e.annualLeaveDays ?? 21) - pcHrLeaveUsed(e.id, today.slice(0,4))} يوم</p>
    </div>
    <div data-k="perm" hidden>
      <label class="pc94-lb">اليوم</label><input id="rqPDay" class="pc93-name" type="date" value="${today}">
      <div class="pc102-shift"><div><label class="pc94-lb">من الساعة</label><input id="rqPFrom" class="pc93-name" type="time"></div>
        <div><label class="pc94-lb">إلى الساعة</label><input id="rqPTo" class="pc93-name" type="time"></div></div>
    </div>
    <div data-k="late" hidden>
      <label class="pc94-lb">يوم التأخير</label><input id="rqLDay" class="pc93-name" type="date" value="${today}">
      <p class="pc85-hint">مدة التأخير تُحسب من بصمة الحضور لذلك اليوم${lateToday>=1?` (اليوم: ${pcHrDur(lateToday)})`:""}.</p>
    </div>
    <label class="pc94-lb">السبب / ملاحظة</label><input id="rqNote" class="pc93-name" maxlength="160">
    <p class="pc125-route"><i class="fa-solid fa-route"></i> ${mgr ? `يذهب أولًا للمدير المباشر <b>${escapeHtml(mgr.name)}</b> ثم الموارد البشرية` : "لا يوجد مدير مباشر — يذهب للموارد البشرية مباشرة"}</p>`,
    actions:[{label:"إرسال الطلب", kind:"btn-main", value:h=>({kind:(h.querySelector("input[name=rqK]:checked")||{}).value||"leave",
        type:h.querySelector("#rqType").value, from:h.querySelector("#rqFrom").value, to:h.querySelector("#rqTo").value,
        pDay:h.querySelector("#rqPDay").value, pFrom:h.querySelector("#rqPFrom").value, pTo:h.querySelector("#rqPTo").value,
        lDay:h.querySelector("#rqLDay").value, note:h.querySelector("#rqNote").value.trim()})},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  const me = pcEmpCurrent();
  const base = {kind:v.kind, employeeId:e.id, name:e.name, branchId:pcBranchOf(e), note:v.note,
    managerId:mgr ? mgr.id : "", managerName:mgr ? mgr.name : "", status:mgr ? PC_RQ.mgr : PC_RQ.hr,
    createdAtMs:Date.now(), createdBy:me ? me.name : (opt.byHr ? "الموارد البشرية" : e.name)};
  const all = pcHrList("hrLeaves", hrLeaves).filter(l=>l.employeeId===e.id && pcRqStatus(l)!==PC_RQ.no);
  let data;
  if(v.kind === "leave"){
    if(!v.from || !v.to || v.to < v.from){ showToast("تأكد من تاريخ البداية والنهاية","error"); return; }
    if(all.some(l=>pcRqKind(l)==="leave" && l.from <= v.to && l.to >= v.from)){ showToast("يوجد طلب إجازة متداخل لنفس الموظف","error"); return; }
    const days = pcHrDaysBetween(v.from, v.to);
    if(v.type === "سنوية"){
      const left = Number(e.annualLeaveDays ?? 21) - pcHrLeaveUsed(e.id, v.from.slice(0,4));
      if(days > left && !(await pcConfirm(`الرصيد المتبقي ${left} يوم والطلب ${days} يوم. إرساله رغم ذلك؟`,{title:"رصيد غير كافٍ", okText:"إرسال"}))) return;
    }
    data = {...base, type:v.type, from:v.from, to:v.to, days};
  }else if(v.kind === "perm"){
    const a = pcRqMinOf(v.pFrom), b = pcRqMinOf(v.pTo);
    if(!v.pDay || a == null || b == null || b <= a){ showToast("اختر اليوم ووقت البداية والنهاية (النهاية بعد البداية)","error"); return; }
    if(!v.note){ showToast("اكتب سبب الاستئذان","error"); return; }
    data = {...base, day:v.pDay, fromTime:v.pFrom, toTime:v.pTo, minutes:b - a};
  }else{
    if(!v.lDay){ showToast("اختر يوم التأخير","error"); return; }
    if(v.lDay > today){ showToast("لا يمكن تبرير تأخير ليوم لم يأتِ بعد","error"); return; }
    const late = Math.round(pcHrDayResult(e, v.lDay).late || 0);
    if(late < 1){ showToast("لا يوجد تأخير مسجل في بصمة هذا اليوم","error"); return; }
    if(!v.note){ showToast("اكتب سبب التأخير","error"); return; }
    if(all.some(l=>pcRqKind(l)==="late" && l.day===v.lDay)){ showToast("يوجد طلب تبرير لنفس اليوم","error"); return; }
    data = {...base, day:v.lDay, minutes:late};
  }
  const {db,addDoc,collection} = window.firebaseDB;
  try{
    await addDoc(collection(db,"hr_leaves"), data);
    showToast(mgr ? `تم إرسال الطلب إلى ${mgr.name}` : "تم إرسال الطلب إلى الموارد البشرية");
    if(opt.byHr) pcHrLeaveFilter = data.status;
  }catch(err){ console.error(err); showToast("تعذر الإرسال، تحقق من الاتصال","error"); }
}
/* Penalty (جزاء): issued by the employee's direct manager (or a system admin), then approved by HR.
   By days (deduction of N days' pay), by amount (SAR) or a written warning. */
var PC_PEN_VIOL = ["تأخير متكرر","غياب بدون عذر","مغادرة العمل بدون إذن","مخالفة تعليمات سلامة الغذاء","مخالفة النظافة الشخصية","سوء معاملة / سلوك","إهمال أدى لتلف","أخرى"];
async function pcPenNew(empId){
  const me = pcEmpCurrent(), e = pcHrEmp(empId);
  if(!me || !e) return;
  if(e.managerId !== me.id && !me.isAdmin){ showToast("توقيع الجزاء للمدير المباشر فقط","error"); return; }
  const prev = pcHrList("hrLeaves", hrLeaves).filter(l=>pcRqKind(l)==="pen" && l.employeeId===e.id && pcRqStatus(l)!==PC_RQ.no).length;
  const v = await pcSheet({title:`جزاء — ${e.name}`, icon:"fa-gavel", tone:"warn", body:`
    <div class="pc60-seg2 pc125-kinds">${[["days","بالأيام"],["amount","بالمبلغ"],["warn","إنذار كتابي"]].map((t,i)=>`<label><input type="radio" name="penT" value="${t[0]}" ${i===0?"checked":""} onchange="const w=document.getElementById('penValW'); w.hidden=this.value==='warn'; document.getElementById('penValL').textContent=this.value==='amount'?'المبلغ (ريال)':'عدد الأيام'"><span>${t[1]}</span></label>`).join("")}</div>
    <div id="penValW"><label class="pc94-lb" id="penValL">عدد الأيام</label><input id="penVal" class="pc93-name" type="text" inputmode="decimal" placeholder="مثال: 1 أو 0.5"></div>
    <label class="pc94-lb">تاريخ المخالفة</label><input id="penDay" class="pc93-name" type="date" value="${pcHrToday()}">
    <label class="pc94-lb">المخالفة</label><select id="penViol" class="pc93-name">${PC_PEN_VIOL.map(x=>`<option>${x}</option>`).join("")}</select>
    <label class="pc94-lb">التفاصيل</label><input id="penNote" class="pc93-name" maxlength="200" placeholder="ماذا حدث بالتحديد">
    ${prev ? `<p class="pc85-hint">للموظف ${prev} جزاء سابق مسجل.</p>` : ""}
    <p class="pc125-route"><i class="fa-solid fa-route"></i> يظهر للموظف للرد خلال يوم عمل واحد (حتى ${escapeHtml(pcDueText(pcPenDue(e, Date.now())))}). إن ردّ يذهب الجزاء مع الرد للموارد البشرية لتقرر، وإن لم يرد خلال المهلة يصبح الجزاء نافذًا ولا يُقبل الرد بعدها.</p>`,
    actions:[{label:"توقيع الجزاء", kind:"btn-danger", value:h=>({t:(h.querySelector("input[name=penT]:checked")||{}).value||"days", val:h.querySelector("#penVal").value, day:h.querySelector("#penDay").value, viol:h.querySelector("#penViol").value, note:h.querySelector("#penNote").value.trim()}),
      check:h=>{ const t = (h.querySelector("input[name=penT]:checked")||{}).value; const q = Number(String(h.querySelector("#penVal").value).replace(",", "."));
        if(t !== "warn" && !(q > 0)) return t === "amount" ? "اكتب المبلغ" : "اكتب عدد الأيام";
        if(t === "days" && q > 5) return "الخصم بالأيام أكبر من 5 أيام — راجع لائحة الجزاءات";
        if(!h.querySelector("#penDay").value) return "اختر تاريخ المخالفة";
        if(h.querySelector("#penDay").value > pcHrToday()) return "تاريخ المخالفة في المستقبل";
        if(!h.querySelector("#penNote").value.trim()) return "اكتب تفاصيل المخالفة";
        return ""; }},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  const val = v.t === "warn" ? 0 : pc70R(Number(String(v.val).replace(",", ".")));
  const {db,addDoc,collection} = window.firebaseDB;
  try{
    await addDoc(collection(db,"hr_leaves"), {kind:"pen", employeeId:e.id, name:e.name, branchId:pcBranchOf(e), managerId:me.id, managerName:me.name,
      penType:v.t, value:val, day:v.day, violation:v.viol, note:v.note, status:PC_RQ.emp, replyDueMs:pcPenDue(e, Date.now()), createdAtMs:Date.now(), createdBy:me.name});
    showToast("تم توقيع الجزاء — بانتظار رد الموظف خلال يوم عمل");
  }catch(err){ console.error(err); showToast("تعذر الحفظ","error"); }
}
/* Penalties whose reply window ended without a reply are written as final (once, by whoever opens HR). */
var pcPenFinBusy = false;
async function pcPenFinalizeDue(){
  if(pcPenFinBusy) return;
  const due = pcHrList("hrLeaves", hrLeaves).filter(l=>l.status === PC_RQ.emp && pcPenExpired(l));
  if(!due.length) return;
  pcPenFinBusy = true;
  try{
    const {db,doc,updateDoc} = window.firebaseDB;
    for(const l of due) await updateDoc(doc(db,"hr_leaves",l.id), {status:PC_RQ.ok, autoFinal:true, decidedBy:"تلقائي — انتهت مهلة رد الموظف", decidedAtMs:Number(l.replyDueMs)});
  }catch(err){ console.warn("penalty finalize", err); }
  pcPenFinBusy = false;
}
/* Employee replies to a penalty within the window; it then goes to HR with the reply. */
async function pcPenReply(id){
  const l = pcHrList("hrLeaves", hrLeaves).find(x=>x.id===id), me = pcEmpCurrent();
  if(!l || !me || l.employeeId !== me.id) return;
  if(l.status !== PC_RQ.emp || pcPenExpired(l)){ showToast("انتهت مهلة الرد — الجزاء نافذ ولا يُقبل الرد","error"); pcRqDraw(); return; }
  const v = await pcSheet({title:"الرد على الجزاء", icon:"fa-reply", body:`
    ${pcRqCard(l, "", false)}
    <label class="pc94-lb">ردك وأقوالك</label><textarea id="penReply" class="pc93-name" rows="4" maxlength="600" placeholder="اكتب ما حدث من وجهة نظرك"></textarea>
    <p class="pc85-hint">آخر موعد للرد: ${escapeHtml(pcDueText(l.replyDueMs))}. يُرسل ردك مع الجزاء للموارد البشرية لتقرر.</p>`,
    actions:[{label:"إرسال الرد", kind:"btn-main", value:h=>h.querySelector("#penReply").value.trim(), check:h=>h.querySelector("#penReply").value.trim() ? "" : "اكتب ردك"},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  const cur = pcHrList("hrLeaves", hrLeaves).find(x=>x.id===id);
  if(!cur || cur.status !== PC_RQ.emp || pcPenExpired(cur)){ showToast("انتهت مهلة الرد — الجزاء نافذ ولا يُقبل الرد","error"); return; }
  const {db,doc,updateDoc} = window.firebaseDB;
  try{ await updateDoc(doc(db,"hr_leaves",id), {status:PC_RQ.hr, empReply:v, empReplyAtMs:Date.now()}); showToast("تم إرسال ردك للموارد البشرية"); }
  catch(err){ console.error(err); showToast("تعذر الإرسال","error"); }
}

/* Approved penalties in a period (for payroll). */
function pcPenSum(empId, from, to){
  const o = {days:0, amount:0, warns:0, n:0};
  pcHrList("hrLeaves", hrLeaves).forEach(l=>{
    if(pcRqKind(l)!=="pen" || l.employeeId!==empId || pcRqStatus(l)!==PC_RQ.ok || !(l.day >= from && l.day <= to)) return;
    o.n++; if(l.penType==="amount") o.amount += Number(l.value||0); else if(l.penType==="warn") o.warns++; else o.days += Number(l.value||0);
  });
  o.days = pc70R(o.days); o.amount = pc70R(o.amount);
  return o;
}

function pcRqKindUi(root){
  const k = (root.querySelector("input[name=rqK]:checked")||{}).value || "leave";
  root.querySelectorAll("[data-k]").forEach(d=>{ d.hidden = d.dataset.k !== k; });
}

/* Manager approves or rejects a team member's request; approval sends it to HR. */
async function pcRqMgrDecide(id, ok){
  const l = pcHrList("hrLeaves", hrLeaves).find(x=>x.id===id);
  const me = pcEmpCurrent();
  if(!l || !me) return;
  if(pcRqStatus(l) !== PC_RQ.mgr){ showToast("تم التعامل مع هذا الطلب","warn"); return; }
  if(l.managerId !== me.id && !me.isAdmin){ showToast("هذا الطلب ليس لفريقك","error"); return; }
  const v = await pcSheet({title:ok?"موافقة المدير":"رفض الطلب", icon:ok?"fa-check":"fa-xmark", tone:ok?"":"warn", body:`
    ${pcRqCard(l, "", true)}
    <label class="pc94-lb">ملاحظة ${ok?"(اختياري)":"— سبب الرفض"}</label><input id="rqMNote" class="pc93-name" maxlength="160">
    ${ok ? `<p class="pc85-hint">بعد موافقتك يذهب الطلب للموارد البشرية للاعتماد النهائي.</p>` : ""}`,
    actions:[{label:ok?"موافقة وإرسال للموارد البشرية":"رفض", kind:ok?"btn-main":"btn-danger", value:h=>({note:h.querySelector("#rqMNote").value.trim()})},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!ok && !v.note){ showToast("اكتب سبب الرفض","error"); return; }
  const {db,doc,updateDoc} = window.firebaseDB;
  try{
    await updateDoc(doc(db,"hr_leaves",id), {status:ok ? PC_RQ.hr : PC_RQ.no, mgrDecision:ok ? "موافقة" : "رفض", mgrBy:me.name, mgrById:me.id, mgrAtMs:Date.now(), mgrNote:v.note});
    showToast(ok ? "تمت الموافقة وأُرسل للموارد البشرية" : "تم رفض الطلب");
  }catch(err){ console.error(err); showToast("تعذر الحفظ","error"); }
}

/* Employee screens: my requests / my team's requests. */
function pcRqMineList(e){ return pcHrList("hrLeaves", hrLeaves).filter(l=>l.employeeId===e.id).sort((a,b)=>(b.createdAtMs||0)-(a.createdAtMs||0)); }
function pcRqTeamList(e){ return pcHrList("hrLeaves", hrLeaves).filter(l=>l.managerId===e.id).sort((a,b)=>(b.createdAtMs||0)-(a.createdAtMs||0)); }
function pcRqBarHtml(e){
  const minePend = pcRqMineList(e).filter(l=>{ const s = pcRqStatus(l); return s===PC_RQ.mgr || s===PC_RQ.hr || s===PC_RQ.emp; }).length;
  const penWait = pcRqMineList(e).filter(l=>pcRqKind(l)==="pen" && l.status===PC_RQ.emp && !pcPenExpired(l));
  const team = pcHrReports(e.id).length, teamPend = pcRqTeamList(e).filter(l=>pcRqStatus(l)===PC_RQ.mgr).length;
  return `${penWait.length ? `<button type="button" class="pc130-alert" onclick="pcRqOpen('mine')"><i class="fa-solid fa-gavel"></i><span><b>عليك ${penWait.length===1?"جزاء":penWait.length+" جزاءات"} بانتظار ردك</b><small>آخر موعد ${escapeHtml(pcDueText(penWait[0].replyDueMs))} — بعده يصبح نافذًا</small></span></button>` : ""}<div class="pc125-bar">
    <button type="button" onclick="pcRqOpen('mine')"><i class="fa-solid fa-paper-plane"></i><span>إجازة / استئذان</span>${minePend?`<em class="pc60-badge">${minePend}</em>`:""}</button>
    ${team || teamPend ? `<button type="button" onclick="pcRqOpen('team')"><i class="fa-solid fa-people-group"></i><span>فريقي: الطلبات والجزاءات</span>${teamPend?`<em class="pc60-badge hot">${teamPend}</em>`:""}</button>` : ""}
  </div>`;
}
function pcRqOpen(view){
  const e = pcEmpCurrent(); if(!e) return;
  pcRqView = view;
  pageLayout(view==="team" ? "طلبات فريقي" : "الإجازات والاستئذان", `
    ${pc60Bar({title:view==="team" ? "طلبات فريقي" : "الإجازات والاستئذان", sub:e.name, back:"pcEmpHome()"})}
    <section class="pc60-page has-bar"><div id="pcRqBox"></div></section>`, "pcEmpHome()");
  pcRqDraw();
}
function pcRqDraw(){
  const box = document.getElementById("pcRqBox"), e = pcEmpCurrent();
  if(!box || !e) return;
  if(pcRqView === "team"){
    const list = pcRqTeamList(e), pend = list.filter(l=>pcRqStatus(l)===PC_RQ.mgr), done = list.filter(l=>pcRqStatus(l)!==PC_RQ.mgr).slice(0, 40);
    const reps = pcHrReports(e.id);
    box.innerHTML = `
      ${reps.length ? `<div class="pc130-team">${reps.filter(pcHrActive).map(x=>`<div><span><b>${escapeHtml(x.name)}</b><small>${escapeHtml([x.role, x.section].filter(Boolean).join(" · "))}</small></span>
        <button type="button" class="btn btn-light pc130-pen" data-id="${escapeHtml(x.id)}" onclick="pcPenNew(this.dataset.id)"><i class="fa-solid fa-gavel"></i> توقيع جزاء</button></div>`).join("")}</div>` : `<p class="pc85-hint">لا يوجد موظفون مرتبطون بك</p>`}
      <div class="pc50-section-title"><h2>بانتظار موافقتك (${pend.length})</h2></div>
      ${pend.length ? `<div class="pc125-list">${pend.map(l=>pcRqCard(l, `<button class="btn btn-main" data-id="${escapeHtml(l.id)}" onclick="pcRqMgrDecide(this.dataset.id,true)">موافقة</button><button class="btn btn-light pc125-no" data-id="${escapeHtml(l.id)}" onclick="pcRqMgrDecide(this.dataset.id,false)">رفض</button>`, true)).join("")}</div>` : pc60Empty("fa-circle-check","لا توجد طلبات بانتظارك")}
      ${done.length ? `<div class="pc50-section-title"><h2>السابقة</h2></div><div class="pc125-list">${done.map(l=>pcRqCard(l, "", true)).join("")}</div>` : ""}`;
    return;
  }
  const list = pcRqMineList(e);
  box.innerHTML = `
    <button type="button" class="btn btn-main pc125-new" data-id="${escapeHtml(e.id)}" onclick="pcRqNew(this.dataset.id)"><i class="fa-solid fa-plus"></i> طلب إجازة / استئذان / تبرير تأخير</button>
    ${list.length ? `<div class="pc125-list">${list.map(l=>pcRqCard(l, (pcRqKind(l)==="pen" && l.status===PC_RQ.emp && !pcPenExpired(l)) ? `<button class="btn btn-main" data-id="${escapeHtml(l.id)}" onclick="pcPenReply(this.dataset.id)"><i class="fa-solid fa-reply"></i> الرد على الجزاء</button>` : "", false)).join("")}</div>` : pc60Empty("fa-inbox","لم ترسل أي طلب بعد")}`;
}

/* ----- Documents & expiry alerts ----- */
function pcHrDocStatus(d){
  if(!d.expiry) return {k:"none", t:"بدون تاريخ انتهاء", tone:"muted"};
  const left = pcHrDaysBetween(pcHrToday(), d.expiry) - 1;
  if(left < 0) return {k:"expired", t:`منتهي منذ ${-left} يوم`, tone:"bad", left};
  if(left <= 30) return {k:"soon", t:`ينتهي خلال ${left} يوم`, tone:"warn", left};
  return {k:"ok", t:`ساري — ${left} يوم`, tone:"ok", left};
}
function pcHrDocState(empId){
  const s = {expired:0, soon:0};
  pcHrList("hrDocs", hrDocs).filter(d=>d.employeeId===empId).forEach(d=>{ const k = pcHrDocStatus(d).k; if(k==="expired") s.expired++; if(k==="soon") s.soon++; });
  return s;
}
function pcHrAlertsHtml(){
  const emps = new Map(pcHrBranchEmps(settingsBranch).filter(pcHrActive).map(e=>[e.id,e]));
  const docs = pcHrList("hrDocs", hrDocs).filter(d=>emps.has(d.employeeId)).map(d=>({d, s:pcHrDocStatus(d)})).filter(x=>x.s.k==="expired"||x.s.k==="soon");
  const pend = pcHrList("hrLeaves", hrLeaves).filter(l=>emps.has(l.employeeId) && pcRqStatus(l)===PC_RQ.hr).length;
  if(!docs.length && !pend) return "";
  return `<div class="pc103-alerts">
    ${docs.length ? `<button type="button" onclick="pcHrQ='';renderSettingsHrDocs()"><i class="fa-solid fa-file-circle-exclamation"></i> ${docs.filter(x=>x.s.k==="expired").length} مستند منتهي · ${docs.filter(x=>x.s.k==="soon").length} ينتهي خلال 30 يوم</button>` : ""}
    ${pend ? `<button type="button" onclick="pcHrLeaveFilter=PC_RQ.hr;renderSettingsHrLeaves()"><i class="fa-solid fa-plane-departure"></i> ${pend} طلب بانتظار اعتماد الموارد البشرية</button>` : ""}
  </div>`;
}
function renderSettingsHrDocs(){
  pcHrShell("hrDocs", `
    <div class="premium-toolbar">
      <input id="pcHrDocSearch" placeholder="بحث باسم الموظف أو نوع المستند" value="${escapeHtml(pcHrQ)}" oninput="pcHrQ=this.value;pcHrDrawDocs()">
      <button class="btn btn-main" onclick="pcHrAddDoc()">إضافة مستند</button>
    </div>
    <p class="pc85-hint">يُسجّل نوع المستند وتاريخ انتهائه فقط. لا تُدخل أرقام الهوية أو الإقامة أو الجواز هنا.</p>
    <div id="pcHrDocBox"></div>`);
  pcHrDrawDocs();
}
function pcHrDrawDocs(){
  const box = document.getElementById("pcHrDocBox");
  if(!box) return;
  const emps = new Map(pcHrBranchEmps(settingsBranch).map(e=>[e.id,e]));
  const q = pcHrQ.trim().toLowerCase();
  const rank = {expired:0, soon:1, ok:2, none:3};
  const list = pcHrList("hrDocs", hrDocs).filter(d=>emps.has(d.employeeId))
    .map(d=>({d, e:emps.get(d.employeeId), s:pcHrDocStatus(d)}))
    .filter(x=>!q || String(x.e.name).toLowerCase().includes(q) || String(x.d.type).toLowerCase().includes(q))
    .sort((a,b)=>rank[a.s.k]-rank[b.s.k] || String(a.d.expiry||"9").localeCompare(String(b.d.expiry||"9")));
  box.innerHTML = list.length ? `<div class="pc103-emps">${list.map(x=>`
    <div class="pc103-leave">
      <div><b>${escapeHtml(x.e.name)}</b> · <span>${escapeHtml(x.d.type)}</span>
        <small>${x.d.expiry ? `ينتهي ${pcHrDateText(x.d.expiry)}` : ""}${x.d.note?` · ${pcNoteHtml(x.d.note)}`:""}</small></div>
      <span class="pc103-acts"><em class="pc103-tag ${x.s.tone}">${x.s.t}</em>
        ${x.d.hasFile ? `<button class="mini-btn" data-id="${escapeHtml(x.d.id)}" onclick="pcHrViewDocFile(this.dataset.id)"><i class="fa-solid fa-paperclip"></i> عرض</button>` : `<em class="pc103-tag muted">بدون صورة</em>`}
        <button class="mini-btn" data-id="${escapeHtml(x.d.id)}" onclick="pcHrAddDoc(this.dataset.id)">تعديل</button>
        <button class="mini-danger" data-id="${escapeHtml(x.d.id)}" onclick="pcHrDeleteDoc(this.dataset.id)">حذف</button></span>
    </div>`).join("")}</div>` : `<div class="placeholder">لا توجد مستندات مسجلة</div>`;
}
async function pcHrAddDoc(docId){
  const cur = docId ? pcHrList("hrDocs", hrDocs).find(d=>d.id===docId) : null;
  const emps = pcHrBranchEmps(settingsBranch);
  if(!emps.length){ showToast("لا يوجد موظفون في هذا الفرع","error"); return; }
  const v = await pcSheet({title:cur ? "تعديل مستند" : "إضافة مستند", icon:"fa-file-shield", body:`
    <label class="pc94-lb">الموظف</label><select id="hrdEmp" class="pc93-name">${emps.map(e=>`<option value="${escapeHtml(e.id)}" ${cur&&cur.employeeId===e.id?"selected":""}>${escapeHtml(e.name)}</option>`).join("")}</select>
    <label class="pc94-lb">نوع المستند</label><select id="hrdType" class="pc93-name">${PC_HR_DOC_TYPES.map(t=>`<option ${cur&&cur.type===t?"selected":""}>${t}</option>`).join("")}</select>
    <label class="pc94-lb">تاريخ الانتهاء</label><input id="hrdExp" class="pc93-name" type="date" value="${escapeHtml(cur?.expiry||"")}">
    <label class="pc94-lb">ملاحظة</label><input id="hrdNote" class="pc93-name" maxlength="120" value="${escapeHtml(cur?.note||"")}">
    <label class="pc94-lb">صورة المستند <small>(صورة أو PDF)</small></label>
    ${cur?.hasFile ? `<div class="pc104-cur"><span><i class="fa-solid fa-paperclip"></i> ${escapeHtml(cur.fileName||"مرفق")}</span>
      <button type="button" class="mini-btn" data-id="${escapeHtml(cur.id)}" onclick="pcHrViewDocFile(this.dataset.id)">عرض</button>
      <label class="pc104-rm"><input type="checkbox" id="hrdRemove"> حذف المرفق</label></div>` : ""}
    <label class="pc104-drop"><input id="hrdFile" type="file" accept="image/*,application/pdf" onchange="pcHrFilePicked(this)">
      <i class="fa-solid fa-camera"></i><span id="hrdFileName">${cur?.hasFile ? "اختر ملفًا لاستبدال المرفق الحالي" : "صوّر المستند أو اختر ملفًا"}</span></label>`,
    actions:[{label:"حفظ", kind:"btn-main", value:h=>({emp:h.querySelector("#hrdEmp").value, type:h.querySelector("#hrdType").value, expiry:h.querySelector("#hrdExp").value, note:h.querySelector("#hrdNote").value.trim(),
      file:h.querySelector("#hrdFile").files[0] || null, remove:!!h.querySelector("#hrdRemove")?.checked})},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.expiry && !(await pcConfirm("حفظ المستند بدون تاريخ انتهاء؟ لن يظهر في التنبيهات.",{title:"بدون تاريخ", okText:"حفظ"}))) return;
  const {db,addDoc,collection,doc,updateDoc,setDoc,deleteDoc} = window.firebaseDB;
  const data = {employeeId:v.emp, branchId:pcBranchOf(pcHrEmp(v.emp)), type:v.type, expiry:v.expiry, note:v.note, updatedAtMs:Date.now()};
  let file = null;
  if(v.file){
    try{ file = await pcHrPrepareFile(v.file); }
    catch(err){ showToast(err.message || "تعذر قراءة الملف","error"); return; }
  }
  try{
    let id = cur?.id;
    if(cur) await updateDoc(doc(db,"hr_docs",id), data); else id = (await addDoc(collection(db,"hr_docs"), {...data, createdAtMs:Date.now()})).id;
    if(file){
      await setDoc(doc(db,"hr_doc_files",id), {...file, docId:id, employeeId:v.emp, uploadedAtMs:Date.now()});
      await updateDoc(doc(db,"hr_docs",id), {hasFile:true, fileName:file.name, fileMime:file.mime, fileAtMs:Date.now()});
    } else if(v.remove && cur?.hasFile){
      await deleteDoc(doc(db,"hr_doc_files",id));
      await updateDoc(doc(db,"hr_docs",id), {hasFile:false, fileName:"", fileMime:"", fileAtMs:0});
    }
    showToast(file ? "تم حفظ المستند والمرفق" : "تم حفظ المستند");
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}

/* ----- Document scans: stored one per document in hr_doc_files, loaded only when opened ----- */
var PC_HR_FILE_MAX = 700000;
function pcHrFilePicked(input){
  const f = input.files && input.files[0], el = document.getElementById("hrdFileName");
  if(el) el.textContent = f ? `${f.name} · ${Math.ceil(f.size/1024)} ك.ب` : "صوّر المستند أو اختر ملفًا";
}
function pcHrReadDataUrl(blob){
  return new Promise((res,rej)=>{ const r = new FileReader(); r.onload = ()=>res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
}
/* Images are scaled to at most 1800px and re-encoded as JPEG until they fit; PDFs are kept as-is if small enough. */
async function pcHrPrepareFile(f){
  const name = String(f.name||"مستند").slice(0,80);
  if(f.type === "application/pdf"){
    if(f.size > PC_HR_FILE_MAX * 0.74) throw new Error(`ملف PDF أكبر من ${Math.floor(PC_HR_FILE_MAX*0.74/1024)} ك.ب — صوّره كصورة بدلًا منه`);
    return {name, mime:"application/pdf", dataUrl:await pcHrReadDataUrl(f), size:f.size};
  }
  if(!String(f.type).startsWith("image/")) throw new Error("نوع الملف غير مدعوم — اختر صورة أو PDF");
  const url = URL.createObjectURL(f);
  try{
    const img = await new Promise((res,rej)=>{ const i = new Image(); i.onload = ()=>res(i); i.onerror = ()=>rej(new Error("تعذر قراءة الصورة")); i.src = url; });
    let max = 1800, out = "";
    for(let pass = 0; pass < 4 && (!out || out.length > PC_HR_FILE_MAX); pass++, max = Math.round(max*0.75)){
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0,0,c.width,c.height); g.drawImage(img,0,0,c.width,c.height);
      let q = .85; out = c.toDataURL("image/jpeg", q);
      while(out.length > PC_HR_FILE_MAX && q > .45){ q -= .1; out = c.toDataURL("image/jpeg", q); }
    }
    if(out.length > PC_HR_FILE_MAX) throw new Error("الصورة كبيرة جدًا — صوّرها بدقة أقل");
    return {name:name.replace(/\.[^.]+$/,"") + ".jpg", mime:"image/jpeg", dataUrl:out, size:Math.round(out.length*0.75)};
  } finally { URL.revokeObjectURL(url); }
}
async function pcHrViewDocFile(id){
  const d = pcHrList("hrDocs", hrDocs).find(x=>x.id===id);
  try{
    const {db,doc,getDoc} = window.firebaseDB;
    const snap = await getDoc(doc(db,"hr_doc_files",id));
    if(!snap.exists()){ showToast("المرفق غير موجود","error"); return; }
    const f = snap.data();
    const blob = await (await fetch(f.dataUrl)).blob();
    const href = URL.createObjectURL(blob);
    const e = d ? pcHrEmp(d.employeeId) : null;
    await pcSheet({title:`${d?.type||"مستند"}${e?` · ${e.name}`:""}`, icon:"fa-file-image", body:
      f.mime === "application/pdf"
        ? `<p class="pc85-hint">ملف PDF — ${escapeHtml(f.name||"")}</p><a class="btn btn-main pc104-open" href="${href}" target="_blank" rel="noopener">فتح الملف</a>`
        : `<img class="pc104-img" src="${href}" alt="${escapeHtml(d?.type||"مستند")}"><a class="btn btn-light pc104-open" href="${href}" target="_blank" rel="noopener">فتح بالحجم الكامل</a>`,
      actions:[{label:"إغلاق", kind:"btn-light", value:null}]});
    setTimeout(()=>URL.revokeObjectURL(href), 60000);
  }catch(err){ console.error(err); showToast("تعذر فتح المرفق، تحقق من الاتصال","error"); }
}
async function pcHrDeleteDoc(id){
  const d = pcHrList("hrDocs", hrDocs).find(x=>x.id===id);
  if(!d) return;
  if(!(await pcConfirm(`حذف ${d.type}${d.hasFile ? " ومرفقه" : ""} نهائيًا؟`,{danger:true}))) return;
  const {db,doc,deleteDoc} = window.firebaseDB;
  try{
    if(d.hasFile) await deleteDoc(doc(db,"hr_doc_files",id));
    await deleteDoc(doc(db,"hr_docs",id));
    showToast("تم حذف المستند");
  }catch(err){ console.error(err); showToast("تعذر الحذف","error"); }
}

/* =========================== Branch attendance kiosk =========================== */
function renderBranchAttendance(){
  pageLayout("الحضور", `
    ${pc60Bar({title:"الحضور والانصراف", sub:pcBranchName(currentBranch), back:"renderHome()"})}
    <section class="pc60-page has-bar pc100-page"><div id="pcHrKioskBox"></div></section>`, "renderHome()");
  pcHrDrawKiosk();
}
function pcHrDrawKiosk(){
  const box = document.getElementById("pcHrKioskBox");
  if(!box) return;
  const list = pcHrBranchEmps(currentBranch).filter(pcHrActive);
  box.innerHTML = `<p class="pc85-hint">اضغط على اسمك لتسجيل الحضور أو الانصراف. الوقت يُسجّل من هذا الجهاز.</p>
    ${list.length ? `<div class="pc103-kiosk">${list.map(e=>{
      const open = pcHrOpenRecord(e.id);
      return `<button type="button" class="${open?"in":""}" data-id="${escapeHtml(e.id)}" onclick="pcHrPunch(this.dataset.id)">
        <span class="pc94-av">${escapeHtml((e.name||"?").trim().charAt(0))}</span>
        <span><b>${escapeHtml(e.name)}</b><small>${open ? `حاضر منذ ${pcHrClock(open.inMs)}` : escapeHtml(e.role||"")}</small></span>
        <em>${open ? "انصراف" : "حضور"}</em></button>`;
    }).join("")}</div>` : pc60Empty("fa-users","لا يوجد موظفون في هذا الفرع — أضفهم من الإعدادات ← الموارد البشرية")}`;
}
function pcHrBranchCard(){
  const list = pcHrBranchEmps(currentBranch).filter(pcHrActive);
  const inNow = list.filter(e=>pcHrOpenRecord(e.id)).length;
  return pc61Card("fa-user-clock","الحضور", list.length ? `${inNow} من ${list.length} حاضر الآن` : "لا يوجد موظفون", "renderBranchAttendance()", "", "");
}
async function pcHrPunch(empId){
  const e = pcHrEmp(empId);
  if(!e || pc60Busy) return;
  const open = pcHrOpenRecord(empId);
  const self = pcEmpCurrent();
  if((e.pwHash || e.pinHash) && !(self && (self.id === e.id || self.isAdmin))){
    const pin = await pcSheet({title:`الرقم السري · ${e.name}`, icon:"fa-lock", body:`<input id="hrPunchPin" class="pc93-name" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="••••">`,
      actions:[{label:"متابعة", kind:"btn-main", value:h=>h.querySelector("#hrPunchPin").value.trim()},{label:"إلغاء", kind:"btn-light", value:null}]});
    if(pin === null || pin === undefined) return;
    if(!(await pcEmpVerify(e, pin))){ showToast("الرقم السري غير صحيح","error"); return; }
  }
  const now = Date.now();
  if(!(await pcConfirm(`${open ? "تسجيل انصراف" : "تسجيل حضور"} ${e.name} الساعة ${pcHrClock(now)}؟`,{title:open?"انصراف":"حضور", okText:"تأكيد"}))) return;
  const g = await pcGeoCheck(pcBranchOf(e), open ? "تسجيل الانصراف" : "تسجيل الحضور", "strict");   /* the employee's own branch */
  if(!g) return;
  pc60Busy = true;
  const {db,addDoc,collection,doc,updateDoc,serverTimestamp} = window.firebaseDB;
  try{
    if(open) await updateDoc(doc(db,"hr_attendance",open.id), {outMs:Date.now(), outAt:serverTimestamp(), ...(g.geo ? {outGeo:g.geo} : {})});
    else await addDoc(collection(db,"hr_attendance"), {employeeId:e.id, name:e.name, branchId:currentBranch, day:pcHrToday(), inMs:Date.now(), outMs:0,
      source:"self", inAt:serverTimestamp(), createdAtMs:Date.now(), ...(g.geo ? {inGeo:g.geo} : {})});
    showToast(open ? `تم تسجيل انصراف ${e.name}` : `تم تسجيل حضور ${e.name}`);
  }catch(err){ console.error(err); showToast("تعذر التسجيل، تحقق من الاتصال","error"); }
  finally{ pc60Busy = false; pcHrDrawKiosk(); }
}

/* ----- Bulk stock count: one list, many items, one approved count document ----- */
var pcCnt = {all:false, q:"", vals:{}, back:null};
function pcCntKey(){ return `pcCnt:${currentBranch}:${pcStoreSec}:${pcStoreCur}`; }
function pcCntSave(){ try{ localStorage.setItem(pcCntKey(), JSON.stringify(pcCnt.vals)); }catch(e){} }
function pcCntLoad(){ try{ return JSON.parse(localStorage.getItem(pcCntKey()) || "{}") || {}; }catch(e){ return {}; } }
function renderStoreCount(){
  if(!pcStoreCan("count")){ showToast("ليس لديك صلاحية الجرد","error"); return; }
  if(!pcStoreStart()){ showToast("فعّل المستودعات أولًا","error"); return; }
  const S = PC_STORES[pcStoreCur];
  pcCnt = {all:false, q:"", vals:pcCntLoad(), back:pcEmpLocked() ? "pcEmpHome()" : `renderBranchStore(${JSON.stringify(pcStoreSec)},"${pcStoreCur}")`};
  pageLayout(`جرد ${S.name}`, `
    ${pc60Bar({title:`جرد ${S.name}`, sub:`${pcStoreSec} · ${pcBranchName(currentBranch)}`, back:pcCnt.back.replace(/"/g,"&quot;")})}
    <section class="pc60-page has-bar pc107-page">
      <p class="pc85-hint">اكتب الكمية الموجودة فعليًا أمام كل صنف جردته. الأصناف الفارغة لا تدخل في الجرد. المسودة محفوظة على هذا الجهاز حتى الاعتماد.</p>
      ${pcSecIds(pcStoreSec, pcStoreCur) || (pcStoreCur==="prod" && pcSecProducts(pcStoreSec).length) ? "" : `<div class="pc103-note"><span>لم تُحدد أصناف ${escapeHtml(pcStoreSec)} بعد، لذلك تظهر فقط الأصناف التي لها حركة. حدّدها من الإعدادات ← الأقسام ← أصناف الأقسام.</span></div>`}
      <div class="pc107-tools">
        <label class="pc60-search"><i class="fa-solid fa-magnifying-glass"></i><input id="pcCntQ" type="search" placeholder="ابحث عن صنف أو كود" oninput="pcCnt.q=this.value;pcCntDraw()" autocomplete="off"></label>
      </div>
      <div id="pcCntBox"></div>
      <div class="pc107-foot">
        <div id="pcCntSum" class="pc107-sum"></div>
        <div class="pc107-foot-row">
          ${pcByField("pcCntBy","اسم القائم بالجرد", true)}
          <button type="button" class="btn btn-main" onclick="pcCntSubmit()"><i class="fa-solid fa-clipboard-check"></i> اعتماد الجرد</button>
        </div>
      </div>
    </section>`, pcCnt.back);
  pcCntDraw();
}
function pcCntAll(v, btn){ pcCnt.all = v; btn.parentNode.querySelectorAll("button").forEach(b=>b.classList.toggle("active", b===btn)); pcCntDraw(); }
/* Rows: items with a balance or movement in this section, plus (optionally) the whole catalog. */
function pcCntRows(){
  const store = pcStoreCur;
  const bal = pcStoreBalances(store, pcStoreSec);
  const byKey = new Map(bal.map(r=>[r.key, r]));
  const rows = new Map();
  bal.forEach(r=>rows.set(r.key, {key:r.key, cat:null, name:r.name, code:r.code, unit:r.unit, book:r.qty, itemId:r.itemId}));
  /* Finished-products store without section links: offer the menu items tagged with this section. */
  const cat = store === "prod" ? pcSecProducts(pcStoreSec) : (pcSecIds(pcStoreSec, store) ? pcStoreCatalog(store) : null);
  if(cat){
    cat.forEach(c=>{
      const l = pcStoreLineFor(store, c, 0);
      if(rows.has(l.key)) { rows.get(l.key).cat = c; return; }
      rows.set(l.key, {key:l.key, cat:c, name:l.name, code:l.code, unit:l.unit, book:(byKey.get(l.key)||{qty:0}).qty, itemId:l.itemId});
    });
  }
  return [...rows.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ar"));
}
function pcCntDraw(){
  const box = document.getElementById("pcCntBox");
  if(!box) return;
  const q = pcCnt.q.trim();
  const rk = r=>pcMatchRank(q, r.name, [r.code, r.cat && r.cat.nameEn, r.cat && r.cat.name]);
  const rows = pcCntRows().filter(r=>!q || rk(r) >= 0);
  if(q) rows.sort((a,b)=>rk(a)-rk(b));
  box.innerHTML = rows.length ? `<div class="pc107-list">
    <div class="pc107-row head"><span>الصنف</span><span>الدفتري</span><span>الفعلي</span><span>الفرق</span></div>
    ${rows.map(r=>{
      const v = pcCnt.vals[r.key];
      const has = v !== undefined && v !== "";
      const diff = has ? pc70R(Number(v) - r.book) : null;
      return `<div class="pc107-row ${has?"on":""} ${has&&diff!==0?"diff":""}">
        <span><b>${escapeHtml(r.name)}</b><small>${escapeHtml(r.code||"")} · ${escapeHtml(r.unit||"")}</small></span>
        <span>${pc60Num(r.book)}</span>
        <span><input type="number" min="0" step="any" inputmode="decimal" data-key="${escapeHtml(r.key)}" value="${has?escapeHtml(String(v)):""}" placeholder="—"
          oninput="pcCntSet(this)" aria-label="الكمية الفعلية من ${escapeHtml(r.name)}"></span>
        <span class="pc107-d" data-d="${escapeHtml(r.key)}">${diff===null ? "" : `${diff>0?"+":""}${pc60Num(diff)}`}</span>
      </div>`;
    }).join("")}</div>` : pc60Empty("fa-folder-open", q ? "لا توجد أصناف مطابقة" : "لا توجد أصناف لهذا القسم بعد — حدّدها من الإعدادات ← الأقسام ← أصناف الأقسام");
  pcCntSum();
}
function pcCntSet(inp){
  const k = inp.dataset.key, v = inp.value.trim();
  if(v === "") delete pcCnt.vals[k]; else pcCnt.vals[k] = v;
  pcCntSave();
  const row = inp.closest(".pc107-row"), r = pcCntRows().find(x=>x.key===k);
  const diff = v === "" || !r ? null : pc70R(Number(v) - r.book);
  row.classList.toggle("on", v !== ""); row.classList.toggle("diff", diff !== null && diff !== 0);
  const d = row.querySelector(".pc107-d"); if(d) d.textContent = diff===null ? "" : `${diff>0?"+":""}${pc60Num(diff)}`;
  pcCntSum();
}
function pcCntSum(){
  const el = document.getElementById("pcCntSum");
  if(!el) return;
  const rows = pcCntRows().filter(r=>pcCnt.vals[r.key] !== undefined);
  const diffs = rows.filter(r=>pc70R(Number(pcCnt.vals[r.key]) - r.book) !== 0);
  el.innerHTML = rows.length ? `<b>${rows.length}</b> صنف مجرود · <b class="${diffs.length?"pc107-warn":""}">${diffs.length}</b> بفروقات`
    + `<button type="button" class="pc107-clear" onclick="pcCntClear()">مسح المسودة</button>` : "لم تُدخل أي كمية بعد";
}
async function pcCntClear(){
  if(!(await pcConfirm("مسح كل الكميات المكتوبة في هذه المسودة؟",{danger:true}))) return;
  pcCnt.vals = {}; pcCntSave(); pcCntDraw();
}
async function pcCntSubmit(){
  const by = document.getElementById("pcCntBy")?.value.trim() || "";
  const rows = pcCntRows().filter(r=>pcCnt.vals[r.key] !== undefined);
  if(!rows.length){ showToast("اكتب الكمية الفعلية لصنف واحد على الأقل","error"); return; }
  const bad = rows.find(r=>{ const n = Number(pcCnt.vals[r.key]); return !isFinite(n) || n < 0; });
  if(bad){ showToast(`كمية غير صحيحة: ${bad.name}`,"error"); return; }
  if(!by){ showToast("اكتب اسم القائم بالجرد","error"); return; }
  const lines = rows.map(r=>{ const actual = pc70R(Number(pcCnt.vals[r.key])); return {key:r.key, itemId:r.itemId||"", code:r.code||"", name:r.name, unit:r.unit||"", qty:pc70R(actual - r.book), book:r.book, actual}; });
  const diffs = lines.filter(l=>l.qty !== 0);
  const listTxt = diffs.slice(0,8).map(l=>`${l.name}: ${l.qty>0?"+":""}${pc60Num(l.qty)} ${l.unit}`).join("\n");
  if(!(await pcConfirm(`اعتماد جرد ${lines.length} صنف في ${pcStoreSec}؟\n${diffs.length ? `فروقات (${diffs.length}):\n${listTxt}${diffs.length>8?"\n…":""}` : "لا توجد فروقات."}`,{title:"اعتماد الجرد", okText:"اعتماد"}))) return;
  const note = rows.length && !pcStoreBalances(pcStoreCur, pcStoreSec).length ? "جرد افتتاحي" : "جرد مجمع";
  await pcStoreSave({store:pcStoreCur, type:"count", by, note, lines}, diffs.length ? `تم اعتماد الجرد — ${diffs.length} فرق مسجل` : "تم اعتماد الجرد — لا توجد فروقات");
  pcCnt.vals = {}; pcCntSave();
  Function(pcCnt.back)();
}

/* =========================== Items per section =========================== *
 * section_items/{section name}: {section, raw:[warehouse item ids], prod:[menu item ids]}. Shared by every branch,
 * since branches use the same section names. A section with no list for a type keeps the old behaviour (all items),
 * so nothing breaks before the lists are filled in. */
var sectionItems = [];
function pcSecDocId(sec){ return String(sec||"").trim().replace(/\//g,"∕") || "_"; }
function pcSecRec(sec){ const id = pcSecDocId(sec); return (pcRaw.sectionItems || sectionItems || []).find(x=>x.id===id) || null; }
function pcSecIds(sec, store){
  const r = pcSecRec(sec); const ids = r && Array.isArray(r[store]) ? r[store] : null;
  return ids && ids.length ? new Set(ids.map(String)) : null;
}
function pcSecFilter(sec, store, list){
  const ids = pcSecIds(sec, store);
  if(ids) return list.filter(i=>ids.has(String(i.id)));
  return (typeof pcEmpLocked === "function" && pcEmpLocked()) ? [] : null;   /* a signed-in employee never sees the whole catalog */
}
function pcAllSectionNames(){
  return [...new Set((pcRaw.chefSections || chefSections || []).map(s=>String(s.name||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ar"));
}

/* Section items: pick by buttons (section chips → group chips → tap items). An item may belong to any
   number of sections; the «الأقسام» button on an item assigns it to several sections at once.
   Groups are the item categories when the catalog has them, otherwise the first letter of the name. */
var pcSi = {sec:"", store:"raw", grp:"", sel:null, dirty:false};
function pcSiAll(){ return pcSi.store === "raw" ? (pcRaw.warehouseItems || warehouseItems || []) : (pcRaw.menuItems || menuItems || []); }
function pcSiLetter(i){
  const c = String(pc17ItemName(i) || i.name || "").trim().charAt(0);
  return ({"أ":"ا","إ":"ا","آ":"ا","ٱ":"ا","ى":"ي","ة":"ه","ؤ":"و","ئ":"ي"})[c] || (/[a-z]/i.test(c) ? c.toUpperCase() : /\d/.test(c) ? "#" : c || "#");
}
function pcSiUseCats(){ if(pcSi.store === "raw") return true; const all = pcSiAll(); return all.length && all.filter(i=>String(i.category||"").trim()).length / all.length >= 0.5; }
function pcSiGroupOf(i){ return pcSiUseCats() ? (String(i.category||"").trim() || (pcSi.store === "raw" ? pc70Category("req", i) : "بدون تصنيف")) : pcSiLetter(i); }
function pcSiGroups(){
  const m = new Map();
  pcSiAll().forEach(i=>{ const g = pcSiGroupOf(i); const x = m.get(g) || {n:0, on:0}; x.n++; if(pcSi.sel.has(String(i.id))) x.on++; m.set(g, x); });
  return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],"ar"));
}
/* Other sections that already hold this item (saved lists). */
function pcSiOtherSecs(id){
  return (pcRaw.sectionItems || sectionItems || []).filter(r=>r.section !== pcSi.sec && Array.isArray(r[pcSi.store]) && r[pcSi.store].map(String).includes(String(id))).map(r=>r.section);
}
function renderSettingsSecItems(){
  pcSettingsEnter();
  const names = pcAllSectionNames();
  if(!pcSi.sec || !names.includes(pcSi.sec)) pcSi.sec = names[0] || "";
  pcSiReset();
  settingsShell("secItems", "الأقسام", `
    <p class="pc85-hint">اختر القسم، ثم افتح مجموعة واضغط على الأصناف لإضافتها أو إزالتها. الصنف ممكن يكون في أكثر من قسم — زر «الأقسام» على أي صنف يضيفه لعدة أقسام مرة واحدة. القائمة مشتركة بين كل الفروع.</p>
    <h3 class="pc103-h">القسم</h3>
    <div class="pc60-chips pc116-secs" id="pcSiSecs"></div>
    <div class="pc60-chips pc116-store">
      <button type="button" class="pc60-fchip ${pcSi.store==="raw"?"active":""}" onclick="pcSiStore('raw')">مواد خام (المستودع)</button>
      <button type="button" class="pc60-fchip ${pcSi.store==="prod"?"active":""}" onclick="pcSiStore('prod')">أصناف الإنتاج (المنيو)</button>
    </div>
    <h3 class="pc103-h">${pcSiUseCats() ? "التصنيفات" : "الحرف الأول من اسم الصنف"}</h3>
    <div class="pc116-grps" id="pcSiGrps"></div>
    <div id="pcSiBox"></div>
    <div class="pc107-foot pc108-foot"><div id="pcSiSum" class="pc107-sum"></div>
      <div class="pc107-foot-row"><button type="button" class="btn btn-light" onclick="pcSecAddCats(pcSi.sec)"><i class="fa-solid fa-folder-tree"></i> إضافة تصنيفات</button><button type="button" class="btn btn-light" onclick="pcSiUsed()">إضافة ما طلبه القسم سابقًا</button>
      <button type="button" class="btn btn-main" onclick="pcSiSave()"><i class="fa-solid fa-floppy-disk"></i> حفظ أصناف القسم</button></div></div>`);
  pcSiDraw();
}
function pcSiReset(){
  const ids = pcSecIds(pcSi.sec, pcSi.store);
  pcSi.sel = new Set(ids ? [...ids] : []); pcSi.dirty = false;
  if(!pcSi.grp) pcSi.grp = pcSi.sel.size ? "__sel" : "";
}
async function pcSiPick(sec){
  if(sec === pcSi.sec) return;
  if(pcSi.dirty && !(await pcConfirm(`لديك تغييرات غير محفوظة على قسم ${pcSi.sec}. تجاهلها؟`,{title:"تغييرات غير محفوظة", okText:"تجاهل"}))) return;
  pcSi.sec = sec; pcSi.grp = ""; pcSiReset(); pcSiDraw();
}
async function pcSiStore(st){
  if(st === pcSi.store) return;
  if(pcSi.dirty && !(await pcConfirm("لديك تغييرات غير محفوظة. تجاهلها؟",{title:"تغييرات غير محفوظة", okText:"تجاهل"}))) return;
  pcSi.store = st; pcSi.grp = ""; renderSettingsSecItems();
}
function pcSiGrp(g){ pcSi.grp = pcSi.grp === g ? "" : g; pcSiDraw(); document.getElementById("pcSiBox")?.scrollIntoView({block:"start", behavior:"smooth"}); }
function pcSiList(){
  const all = pcSiAll();
  const list = pcSi.grp === "__sel" ? all.filter(i=>pcSi.sel.has(String(i.id))) : pcSi.grp ? all.filter(i=>pcSiGroupOf(i) === pcSi.grp) : [];
  return list.sort((a,b)=>String(pc17ItemName(a)).localeCompare(String(pc17ItemName(b)),"ar"));
}
function pcSiDraw(){
  const secs = document.getElementById("pcSiSecs");
  if(secs) secs.innerHTML = pcAllSectionNames().map(n=>{
    const c = n === pcSi.sec ? pcSi.sel.size : (pcSecIds(n, pcSi.store)?.size || 0);
    return `<button type="button" class="pc60-fchip ${n===pcSi.sec?"active":""}" data-s="${escapeHtml(n)}" onclick="pcSiPick(this.dataset.s)">${escapeHtml(n)}${c?` <em>${c}</em>`:""}</button>`;
  }).join("");
  const grps = document.getElementById("pcSiGrps");
  if(grps) grps.innerHTML = `<button type="button" class="pc116-g sel ${pcSi.grp==="__sel"?"active":""}" onclick="pcSiGrp('__sel')"><b>المحددة</b><small>${pcSi.sel.size}</small></button>` +
    pcSiGroups().map(([g,x])=>`<button type="button" class="pc116-g ${pcSi.grp===g?"active":""} ${x.on?"has":""}" data-g="${escapeHtml(g)}" onclick="pcSiGrp(this.dataset.g)"><b>${escapeHtml(g)}</b><small>${x.on?`${x.on}/`:""}${x.n}</small></button>`).join("");
  const box = document.getElementById("pcSiBox");
  if(box){
    const list = pcSiList();
    if(!pcSi.grp) box.innerHTML = `<p class="pc85-hint pc116-pick">اختر مجموعة من الأزرار بالأعلى لعرض أصنافها.</p>`;
    else if(!list.length) box.innerHTML = pc60Empty("fa-box-open", pcSi.grp === "__sel" ? "لم تحدد أصنافًا لهذا القسم بعد" : "لا توجد أصناف");
    else {
      const allOn = list.every(i=>pcSi.sel.has(String(i.id)));
      box.innerHTML = `<div class="pc116-head"><b>${pcSi.grp === "__sel" ? "الأصناف المحددة" : escapeHtml(pcSi.grp)} · ${list.length}</b>
          ${pcSi.grp === "__sel" ? "" : `<button type="button" class="btn btn-light" onclick="pcSiToggleShown(${allOn?"false":"true"})">${allOn ? "إلغاء تحديد المجموعة" : "تحديد المجموعة كلها"}</button>`}</div>
        <div class="pc108-list">${list.map(i=>{
          const id = String(i.id), on = pcSi.sel.has(id), other = pcSiOtherSecs(id);
          return `<div class="pc116-row ${on?"on":""}">
            <button type="button" class="pc116-tick" data-id="${escapeHtml(id)}" onclick="pcSiTick(this.dataset.id)" aria-pressed="${on}">
              <i class="fa-solid ${on?"fa-circle-check":"fa-circle-plus"}"></i>
              <span><b>${escapeHtml(pc17ItemName(i)||i.name||"")}</b><small>${escapeHtml(i.code||"")}${i.unit?` · ${escapeHtml(i.unit)}`:""}${other.length?` · <span class="pc116-oth">أيضًا في: ${other.map(escapeHtml).join("، ")}</span>`:""}</small></span></button>
            <button type="button" class="pc116-multi" data-id="${escapeHtml(id)}" onclick="pcSiMulti(this.dataset.id)" title="إضافة لعدة أقسام"><i class="fa-solid fa-layer-group"></i> الأقسام${other.length+(on?1:0)?` (${other.length+(on?1:0)})`:""}</button>
          </div>`;
        }).join("")}</div>`;
    }
  }
  pcSiSum();
}
function pcSiTick(id){
  if(pcSi.sel.has(id)) pcSi.sel.delete(id); else pcSi.sel.add(id);
  pcSi.dirty = true;
  const y = window.scrollY; pcSiDraw(); window.scrollTo(0, y);
}
function pcSiToggleShown(on){
  pcSiList().forEach(i=>on ? pcSi.sel.add(String(i.id)) : pcSi.sel.delete(String(i.id)));
  pcSi.dirty = true; const y = window.scrollY; pcSiDraw(); window.scrollTo(0, y);
}
/* Assign one item to several sections. Other sections are saved immediately; the open section joins its unsaved list. */
async function pcSiMulti(id){
  const item = pcSiAll().find(i=>String(i.id)===String(id)); if(!item) return;
  const names = pcAllSectionNames();
  const has = n=>n === pcSi.sec ? pcSi.sel.has(String(id)) : !!pcSecIds(n, pcSi.store)?.has(String(id));
  const v = await pcSheet({title:pc17ItemName(item)||item.name||"", icon:"fa-layer-group", body:`
    <p class="pc85-hint">اختر الأقسام التي يظهر فيها هذا الصنف (${pcSi.store==="raw"?"مواد خام":"أصناف إنتاج"}).</p>
    <div class="pc116-secpick">${names.map(n=>`<label><input type="checkbox" class="siM" value="${escapeHtml(n)}" ${has(n)?"checked":""}><span>${escapeHtml(n)}</span></label>`).join("")}</div>`,
    actions:[{label:"حفظ", kind:"btn-main", value:h=>[...h.querySelectorAll(".siM:checked")].map(x=>x.value)},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  const want = new Set(v), sid = String(id);
  const changes = names.filter(n=>n !== pcSi.sec && has(n) !== want.has(n));
  if(want.has(pcSi.sec) !== pcSi.sel.has(sid)){ want.has(pcSi.sec) ? pcSi.sel.add(sid) : pcSi.sel.delete(sid); pcSi.dirty = true; }
  if(changes.length){
    try{
      const {db,doc,setDoc,writeBatch} = window.firebaseDB;
      const recs = changes.map(n=>{
        const ids = new Set(pcSecIds(n, pcSi.store) || []);
        want.has(n) ? ids.add(sid) : ids.delete(sid);
        return [n, {section:n, [pcSi.store]:[...ids], updatedAtMs:Date.now()}];
      });
      if(writeBatch){ const b = writeBatch(db); recs.forEach(([n,d])=>b.set(doc(db,"section_items",pcSecDocId(n)), d, {merge:true})); await b.commit(); }
      else for(const [n,d] of recs) await setDoc(doc(db,"section_items",pcSecDocId(n)), d, {merge:true});
      showToast(`تم تحديث ${changes.length} ${changes.length===1?"قسم":"أقسام"}${pcSi.dirty ? ` — احفظ قسم ${pcSi.sec} لتثبيت تغييره` : ""}`);
    }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
  } else if(pcSi.dirty) showToast(`احفظ قسم ${pcSi.sec} لتثبيت التغيير`);
  const redraw = ()=>{ if(!document.getElementById("pcSiBox") || document.getElementById("pcSheetHost")) return; const y = window.scrollY; pcSiDraw(); window.scrollTo(0, y); };
  redraw(); setTimeout(redraw, 500); setTimeout(redraw, 1500);   /* other sections' lists arrive through the listener */
}
function pcSiUsed(){
  let n = 0;
  if(pcSi.store === "raw"){
    (pcRaw.warehouseOrders || warehouseOrders || []).filter(o=>String(o.section||"").trim()===pcSi.sec).forEach(o=>(o.items||[]).forEach(it=>{
      const c = pc86Find(it); if(c && !pcSi.sel.has(String(c.id))){ pcSi.sel.add(String(c.id)); n++; } }));
  } else {
    (pcRaw.productionLogs || productionLogs || []).filter(l=>String(l.section||"").trim()===pcSi.sec).forEach(l=>(l.items||[]).forEach(it=>{
      const c = pcStoreMenuFind(it); if(c && !pcSi.sel.has(String(c.id))){ pcSi.sel.add(String(c.id)); n++; } }));
  }
  pcSi.dirty = pcSi.dirty || n > 0; if(n) pcSi.grp = "__sel"; pcSiDraw();
  showToast(n ? `أضيف ${n} صنف من سجل القسم — راجعها ثم احفظ` : "لا توجد أصناف جديدة في سجل هذا القسم");
}
function pcSiSum(){
  const el = document.getElementById("pcSiSum");
  if(el) el.innerHTML = `<b>${pcSi.sel.size}</b> صنف محدد لقسم <b>${escapeHtml(pcSi.sec)}</b>${pcSi.dirty ? ` · <span class="pc107-warn">غير محفوظ</span>` : ""}`;
}
async function pcSiSave(){
  if(!pcSi.sec) return;
  if(!pcSi.sel.size && !(await pcConfirm("لم تحدد أي صنف. الحفظ سيجعل القسم يرى كل الأصناف كما كان. متابعة؟",{title:"بدون أصناف", okText:"حفظ"}))) return;
  try{
    const {db,doc,setDoc} = window.firebaseDB;
    await setDoc(doc(db,"section_items",pcSecDocId(pcSi.sec)), {section:pcSi.sec, [pcSi.store]:[...pcSi.sel], updatedAtMs:Date.now()}, {merge:true});
    pcSi.dirty = false; pcSiSum();
    showToast(`تم حفظ ${pcSi.sel.size} صنف لقسم ${pcSi.sec}`);
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}

/* =========================== Odoo product import =========================== *
 * Reads an Odoo product.template export, classifies each product, previews, then writes in batches.
 * Matching to existing items: internal reference (code) first, then exact name. Nothing is deleted.
 * Odoo on-hand quantities are not imported (they are not reliable stock counts for this app). */
var PC_ODOO_UNITS = {"g":"جرام","جرام":"جرام","gm":"جرام","كجم":"كجم","kg":"كجم","l":"لتر","لتر":"لتر","مل":"مل","ml":"مل","حبة":"حبة","pieces":"حبة","units":"حبة",
  "can":"علبة","box":"صندوق","boxes":"صندوق","كرتونة":"كرتون","ربطة":"ربطة","a tie":"ربطة","bag":"كيس"};
var pcOdoo = {rows:[], plan:[], rule:"gt0", prep:true, moveExisting:false};
function pcOdooUnit(u){ const k = String(u||"").trim(); return PC_ODOO_UNITS[k] || PC_ODOO_UNITS[k.toLowerCase()] || (PC70_UNITS[pc70Unit(k)] ? pc70Unit(k) : "حبة"); }
function pcOdooNorm(s){ return String(s||"").replace(/\s+/g," ").trim(); }
async function pcOdooRead(){
  const f = document.getElementById("pcOdooFile")?.files?.[0];
  if(!f){ showToast("اختر ملف أودو أولًا","error"); return; }
  try{
    const rows = await parseExcelRows(f);
    const head = (rows[0]||[]).map(x=>String(x||"").trim());
    const col = names=>head.findIndex(h=>names.includes(h));
    const ix = {name:col(["الاسم","Name"]), code:col(["مرجع داخلي","Internal Reference"]), cat:col(["فئة المنتج","Product Category"]),
      price:col(["سعر البيع","Sales Price"]), unit:col(["الوحدة","Unit of Measure","Unit"])};
    if(ix.name < 0 || ix.price < 0){ showToast("الملف لا يحتوي عمود «الاسم» و«سعر البيع» — تأكد أنه تصدير منتجات أودو","error"); return; }
    pcOdoo.rows = rows.slice(1).filter(r=>r && pcOdooNorm(r[ix.name])).map(r=>({
      name:pcOdooNorm(r[ix.name]), code:ix.code>=0 ? pcOdooNorm(r[ix.code]) : "", category:ix.cat>=0 ? pcOdooNorm(r[ix.cat]) : "",
      price:Number(r[ix.price]||0)||0, unitOdoo:ix.unit>=0 ? pcOdooNorm(r[ix.unit]) : ""}));
    pcOdooPlan(); pcOdooReview();
  }catch(err){ console.error(err); showToast("تعذر قراءة الملف","error"); }
}
function pcOdooClass(r){
  if(pcOdoo.prep && r.name.includes("تجهيز")) return "raw";
  return r.price > (pcOdoo.rule === "gt1" ? 1 : 0) ? "sale" : "raw";
}
function pcOdooPlan(){
  const W = pcRaw.warehouseItems || warehouseItems || [], M = pcRaw.menuItems || menuItems || [];
  const idx = list=>({code:new Map(list.filter(i=>i.code).map(i=>[String(i.code).trim(), i])), name:new Map(list.map(i=>[pcOdooNorm(i.nameAr||i.name), i]))});
  const wi = idx(W), mi = idx(M), seen = new Set();
  pcOdoo.plan = pcOdoo.rows.map(r=>{
    const kind = pcOdooClass(r);
    const key = `${kind}|${r.code}|${r.name}`;
    if(seen.has(key)) return {...r, kind, act:"dup"};
    seen.add(key);
    const I = kind === "raw" ? wi : mi, O = kind === "raw" ? mi : wi;
    const hit = (r.code && I.code.get(r.code)) || I.name.get(r.name) || null;
    const other = (r.code && O.code.get(r.code)) || O.name.get(r.name) || null;
    return {...r, kind, unit:pcOdooUnit(r.unitOdoo), act:hit ? "update" : "add", hit, other};
  });
}
function pcOdooCounts(){
  const c = {saleAdd:0, saleUpd:0, rawAdd:0, rawUpd:0, dup:0, cross:0};
  pcOdoo.plan.forEach(p=>{
    if(p.act==="dup") return c.dup++;
    if(p.kind==="sale"){ p.act==="add" ? c.saleAdd++ : c.saleUpd++; if(p.other && p.act==="add") c.cross++; }
    else p.act==="add" ? c.rawAdd++ : c.rawUpd++;
  });
  return c;
}
function pcOdooReview(){
  const c = pcOdooCounts();
  settingsShell("excel","استيراد أصناف أودو",`
    <div class="premium-card pc109-card">
      <h3>مراجعة قبل الحفظ — ${pcOdoo.rows.length} صنف في الملف</h3>
      <div class="pc109-opts">
        <label><input type="radio" name="pcOdRule" ${pcOdoo.rule==="gt0"?"checked":""} onchange="pcOdoo.rule='gt0';pcOdooPlan();pcOdooReview()"> مبيعات = أي سعر بيع أكبر من صفر</label>
        <label><input type="radio" name="pcOdRule" ${pcOdoo.rule==="gt1"?"checked":""} onchange="pcOdoo.rule='gt1';pcOdooPlan();pcOdooReview()"> مبيعات = سعر أكبر من 1 (سعر 1 هو الافتراضي في أودو)</label>
        <label><input type="checkbox" ${pcOdoo.prep?"checked":""} onchange="pcOdoo.prep=this.checked;pcOdooPlan();pcOdooReview()"> أصناف «تجهيز» تذهب للمواد الخام دائمًا</label>
        <label><input type="checkbox" ${pcOdoo.moveExisting?"checked":""} onchange="pcOdoo.moveExisting=this.checked;pcOdooReview()"> انقل أصناف المستودع الحالية التي صنّفها الملف مبيعات (تُحذف من المستودع)</label>
      </div>
      <div class="pc109-kpis">
        <div><b>${c.saleAdd}</b><span>مبيعات — جديد</span></div><div><b>${c.saleUpd}</b><span>مبيعات — تحديث</span></div>
        <div><b>${c.rawAdd}</b><span>مواد خام — جديد</span></div><div><b>${c.rawUpd}</b><span>مواد خام — تحديث</span></div>
        <div><b>${c.dup}</b><span>مكرر في الملف — يُتجاهل</span></div>
      </div>
      ${c.cross ? `<p class="pc109-warn"><i class="fa-solid fa-triangle-exclamation"></i> ${c.cross} صنف موجود حاليًا في المستودع وصنّفه الملف مبيعات.
        ${pcOdoo.moveExisting ? "سيُنقل للمنيو ويُحذف من المستودع، ولن يظهر في طلبات المستودع بعد ذلك." : "سيُضاف للمنيو ويبقى في المستودع كما هو."}</p>` : ""}
      <p class="muted">التحديث يكتب الكود والفئة والوحدة (وسعر البيع للمنيو) على الصنف الموجود، ولا يغيّر اسمه ولا كمياته. لا يُحذف أي صنف إلا بالخيار أعلاه. كميات أودو لا تُستورد.</p>
      <div class="pc109-acts"><button class="btn btn-light" onclick="openSettingsTab('excel')">إلغاء</button>
        <button class="btn btn-main" onclick="pcOdooApply()"><i class="fa-solid fa-floppy-disk"></i> حفظ ${c.saleAdd+c.saleUpd+c.rawAdd+c.rawUpd} صنف</button></div>
      <div id="pcOdooProg" class="pc109-prog" hidden><div><i></i></div><span></span></div>
    </div>
    <div class="pc60-chips pc109-tabs">${["sale","raw"].map(k=>`<button type="button" class="pc60-fchip ${(pcOdoo.view||"sale")===k?"active":""}" onclick="pcOdoo.view='${k}';pcOdooReview()">${k==="sale"?"مبيعات":"مواد خام"}</button>`).join("")}</div>
    <div class="premium-table-wrap"><table class="premium-table"><thead><tr><th>الإجراء</th><th>الاسم</th><th>الكود</th><th>الفئة</th><th>سعر البيع</th><th>الوحدة</th></tr></thead><tbody>
      ${pcOdoo.plan.filter(p=>p.kind===(pcOdoo.view||"sale")).slice(0,400).map(p=>`<tr><td>${p.act==="dup"?"مكرر":(p.act==="add"?"جديد":"تحديث")}</td><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.code)}</td><td>${escapeHtml(p.category)}</td><td>${pc60Num(p.price)}</td><td>${escapeHtml(p.unit||"")}</td></tr>`).join("")}
    </tbody></table></div>`);
}
async function pcOdooApply(){
  const work = pcOdoo.plan.filter(p=>p.act!=="dup");
  const c = pcOdooCounts();
  if(!(await pcConfirm(`حفظ ${work.length} صنف؟\nمبيعات: ${c.saleAdd} جديد، ${c.saleUpd} تحديث\nمواد خام: ${c.rawAdd} جديد، ${c.rawUpd} تحديث${pcOdoo.moveExisting && c.cross ? `\nحذف ${c.cross} صنف من المستودع بعد نقلها للمنيو` : ""}`,{title:"استيراد أصناف أودو", okText:"حفظ"}))) return;
  const {db, doc, collection, writeBatch, serverTimestamp} = window.firebaseDB;
  if(typeof writeBatch !== "function"){ showToast("نسخة الموقع لا تدعم الحفظ المجمع — حدّث الصفحة","error"); return; }
  const ops = [];
  work.forEach(p=>{
    const base = {code:p.code, category:p.category, unit:p.unit, odooSync:Date.now()};
    if(p.kind === "raw"){
      if(p.hit) ops.push(["update", doc(db,"warehouse_items",p.hit.id), base]);
      else ops.push(["set", doc(collection(db,"warehouse_items")), {...base, name:p.name, nameAr:p.name, nameEn:"", createdAt:serverTimestamp()}]);
    } else {
      const m = {...base, price:p.price};
      if(p.hit) ops.push(["update", doc(db,"menu_items",p.hit.id), m]);
      else ops.push(["set", doc(collection(db,"menu_items")), {...m, nameAr:p.name, nameEn:"", section:"", createdAt:serverTimestamp()}]);
      if(pcOdoo.moveExisting && p.other && p.act==="add") ops.push(["delete", doc(db,"warehouse_items",p.other.id)]);
    }
  });
  const prog = document.getElementById("pcOdooProg"); if(prog) prog.hidden = false;
  let done = 0;
  try{
    for(let i = 0; i < ops.length; i += 400){
      const b = writeBatch(db);
      ops.slice(i, i+400).forEach(([t, ref, data])=>{ if(t==="set") b.set(ref, data); else if(t==="update") b.update(ref, data); else b.delete(ref); });
      await b.commit();
      done = Math.min(ops.length, i+400);
      if(prog){ prog.querySelector("i").style.width = `${Math.round(done/ops.length*100)}%`; prog.querySelector("span").textContent = `${done} من ${ops.length}`; }
    }
    showToast(`تم استيراد ${work.length} صنف`);
    openSettingsTab("excel");
  }catch(err){ console.error(err); showToast(`توقف الحفظ بعد ${done} عملية — أعد الاستيراد لإكمال الباقي (لن تتكرر الأصناف)`,"error"); }
}

/* =========================== One order screen =========================== *
 * The same screen serves the chef and the warehouse. Each sees the order's three steps and acts on its own step:
 *   1 تم الطلب (chef)  →  2 تم التسليم (warehouse: delivered qty per item)  →  3 تأكيد الاستلام (chef: complete / short per item)
 * Stored statuses stay as before ("جديد" → "تم الصرف" → "تم الاستلام") so stores and reports keep working. */
var pcOrd = {id:null, as:"chef", marks:{}, qty:{}, shown:""};
function pcOrdFind(id){ return (pcRaw.warehouseOrders || warehouseOrders || []).find(o=>o.id===id) || null; }
function pcOrdStep(o){
  if(o.status === "تم الاستلام") return 3;
  if(["تم الصرف","جاهز"].includes(o.status) || o.issuedAtMs) return 2;
  return 1;
}
function pcOrdWhen(ms, txt){ return ms ? new Date(ms).toLocaleString("ar-SA",{day:"numeric", month:"short", hour:"numeric", minute:"2-digit"}) : (txt||""); }
function pcOrdIsMine(o){
  const me = pcEmpLocked();
  if(me) return o.chefId ? (o.chefId === (pcEmpChef(me)||{}).id) : o.chefName === me.name;
  return currentChef ? pcMine(o) : false;
}
function renderOrder(id, as){
  const o = pcOrdFind(id);
  if(!o){ showToast("الطلب غير موجود","error"); return; }
  if(pcEmpLocked()) as = "chef";
  pcOrd = {id, as:as==="warehouse" ? "warehouse" : "chef", marks:{}, qty:{}, shown:""};
  const back = pcOrd.as === "warehouse" ? "renderWarehouse()" : "renderMyOrders()";
  pageLayout(`طلب #${o.orderId||""}`, `
    ${pc60Bar({title:`طلب #${o.orderId||""}`, sub:`${o.section||""} · ${pcBranchName(pcBranchOf(o))}`, back})}
    <section class="pc60-page has-bar pc106-page"><div id="pcOrderBox"></div></section>`, back);
  pcOrdDraw(true);
}
function pcOrdDraw(force){
  const box = document.getElementById("pcOrderBox");
  const o = pcOrdFind(pcOrd.id);
  if(!box || !o) return;
  const sig = `${o.status}|${o.issuedAtMs||0}|${o.receiveReview?.atMs||0}`;
  if(!force && sig === pcOrd.shown) return;   /* keep what the user is typing unless the order moved on */
  pcOrd.shown = sig;
  const step = pcOrdStep(o), items = o.items || [];
  const wh = pcOrd.as === "warehouse", mine = pcOrdIsMine(o);
  const canDeliver = wh && step === 1, canReceive = !wh && mine && step === 2;
  const rv = o.receiveReview || {};
  const steps = [
    {n:1, t:"تم الطلب",        who:o.chefName||"", when:pcOrdWhen(o.createdAtMs, o.createdAtText)},
    {n:2, t:"تم التسليم",       who:o.deliveredBy||"المستودع", when:step>=2 ? pcOrdWhen(o.issuedAtMs, o.issuedAtText) : ""},
    {n:3, t:"تأكيد الاستلام",   who:rv.by||o.chefName||"", when:step>=3 ? pcOrdWhen(rv.atMs) : ""}];
  box.innerHTML = `
    <ol class="pc106-steps">${steps.map(x=>`<li class="${x.n<=step?"done":""} ${x.n===step+1?"next":""}">
      <span class="pc106-dot">${x.n<=step?'<i class="fa-solid fa-check"></i>':x.n}</span>
      <div><b>${x.t}</b><small>${x.n<=step ? `${escapeHtml(x.who)} · ${escapeHtml(x.when)}` : (x.n===step+1 ? (x.n===2 ? "بانتظار المستودع" : "بانتظار تأكيد الشيف") : "")}</small>${x.n===1 ? pcGeoTag(o.geo) : ""}</div></li>`).join("")}</ol>

    ${canDeliver ? `<div class="pc106-banner wh"><i class="fa-solid fa-truck-ramp-box"></i> اكتب الكمية المسلّمة لكل صنف ثم اضغط «تم التسليم»</div>` : ""}
    ${canReceive ? `<div class="pc106-banner rc"><i class="fa-solid fa-box-open"></i> راجع الأصناف وعلّم أي صنف ناقص ثم اضغط «تأكيد الاستلام»</div>` : ""}

    <div class="pc106-items">
      <div class="pc106-row head"><span>الصنف</span><span>المطلوب</span><span>المسلّم</span><span>${step>=2||canReceive?"الاستلام":""}</span></div>
      ${items.map((i,k)=>{
        const req = Number(i.qty||0);
        const del = (i.issuedQty===undefined||i.issuedQty===null) ? null : Number(i.issuedQty);
        const rvi = (rv.items||[])[k];
        const short = del!==null && del!==req;
        return `<div class="pc106-row ${short?"diff":""} ${rvi&&rvi.ok===false?"bad":""}">
          <span><b>${escapeHtml(i.name||"")}</b>${i.code?`<small>${escapeHtml(i.code)}</small>`:""}${pc90ItemOut(i)?`<em class="pc90-tag">غير متوفر</em>`:""}</span>
          <span>${pc60Num(req)} <small>${escapeHtml(i.unit||"")}</small></span>
          <span>${canDeliver ? `<input type="number" min="0" step="any" inputmode="decimal" value="${escapeHtml(String(pcOrd.qty[k] ?? req))}" oninput="pcOrd.qty[${k}]=this.value" aria-label="الكمية المسلّمة من ${escapeHtml(i.name||"")}">`
            : (del===null ? "—" : `${pc60Num(del)}`)}</span>
          <span>${canReceive ? `<span class="pc85-seg" data-rk="${k}"><button type="button" class="${pcOrd.marks[k]===false?"":"on"}" onclick="pcOrdMark(${k},true)">مكتمل</button><button type="button" class="${pcOrd.marks[k]===false?"on":""}" onclick="pcOrdMark(${k},false)">ناقص</button></span>`
            : (rvi ? (rvi.ok===false ? `<em class="pc103-tag bad">ناقص</em>` : `<em class="pc103-tag ok">مكتمل</em>`) : "")}</span>
        </div>`;
      }).join("")}
    </div>

    ${o.note ? `<p class="pc106-note"><b>ملاحظة الطلب:</b> ${pcNoteHtml(o.note)}</p>` : ""}
    ${o.issueNote ? `<p class="pc106-note"><b>ملاحظة المستودع:</b> ${pcNoteHtml(o.issueNote)}</p>` : ""}
    ${rv.note ? `<p class="pc106-note"><b>ملاحظة الاستلام:</b> ${pcNoteHtml(rv.note)}</p>` : ""}

    ${canDeliver ? `
      <label class="pc94-lb" for="pcOrdNote">ملاحظة للشيف (اختياري)</label><textarea id="pcOrdNote" class="pc70-cartnote" maxlength="200"></textarea>
      ${pcByField("pcOrdBy","اسم المسلِّم")}
      <button type="button" class="btn btn-main pc106-act" onclick="pcOrdDeliver()"><i class="fa-solid fa-truck-ramp-box"></i> تم التسليم</button>` : ""}
    ${canReceive ? `
      <label class="pc94-lb" for="pcOrdNote">ملاحظة (اختياري)</label><textarea id="pcOrdNote" class="pc70-cartnote" maxlength="200"></textarea>
      <button type="button" class="btn btn-main pc106-act" onclick="pcOrdReceive()"><i class="fa-solid fa-clipboard-check"></i> تأكيد الاستلام</button>` : ""}
    ${!canDeliver && !canReceive && step < 3 ? `<p class="pc85-hint pc106-wait">${step===1 ? "الطلب عند المستودع الآن، وسيظهر هنا فور تسليمه." : (wh ? "تم التسليم، بانتظار تأكيد الشيف." : "تم التسليم، بانتظار تأكيد صاحب الطلب.")}</p>` : ""}`;
}
function pcOrdMark(k, ok){
  pcOrd.marks[k] = ok;
  const seg = document.querySelector(`[data-rk="${k}"]`);
  if(seg) seg.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on", i===0 ? ok : !ok));
  seg?.closest(".pc106-row")?.classList.toggle("bad", !ok);
}
async function pcOrdDeliver(){
  const o = pcOrdFind(pcOrd.id);
  if(!o || pc60Busy) return;
  if(pcOrdStep(o) !== 1){ showToast("تم تسليم هذا الطلب بالفعل","error"); return pcOrdDraw(true); }
  const by = document.getElementById("pcOrdBy")?.value.trim() || "";
  if(!by){ showToast("اكتب اسم المسلِّم","error"); return; }
  const items = (o.items||[]).map((i,k)=>{
    const raw = pcOrd.qty[k] ?? i.qty;
    const q = Number(String(raw).replace(",", "."));
    return {...i, issuedQty: isFinite(q) && q >= 0 ? q : Number(i.qty||0)};
  });
  const full = items.every(i=>Number(i.issuedQty)===Number(i.qty)), none = items.every(i=>Number(i.issuedQty)===0);
  const issueStatus = none ? "لم يصرف" : (full ? "تم الصرف" : "صرف جزئي");
  if(none && !(await pcConfirm("كل الكميات المسلّمة صفر. تسجيل الطلب كـ«لم يُسلَّم»؟",{title:"لا توجد كميات", okText:"تسجيل"}))) return;
  pc60Busy = true;
  try{
    pcStoreSaveBy(by);
    const {db,doc,updateDoc} = window.firebaseDB;
    await updateDoc(doc(db,"warehouse_orders",o.id), {items, issueNote:document.getElementById("pcOrdNote")?.value.trim()||"", issueStatus,
      status:"تم الصرف", deliveredBy:by, issuedAtMs:Date.now(), issuedAtText:nowText()});
    if(typeof pc86Deduct === "function") await pc86Deduct(items);
    showToast(full ? "تم التسليم — بانتظار تأكيد الشيف" : `تم التسليم (${issueStatus}) — بانتظار تأكيد الشيف`);
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
  finally{ pc60Busy = false; pcOrdDraw(true); }
}
async function pcOrdReceive(){
  const o = pcOrdFind(pcOrd.id);
  if(!o || pc60Busy) return;
  if(pcOrdStep(o) !== 2){ showToast("حالة الطلب تغيّرت","error"); return pcOrdDraw(true); }
  const items = o.items || [];
  const review = {items:items.map((i,k)=>({name:i.name||"", ok:pcOrd.marks[k]!==false})), note:document.getElementById("pcOrdNote")?.value.trim()||"",
    atMs:Date.now(), by:(pcEmpCurrent && pcEmpCurrent()?.name) || currentChef?.name || o.chefName || ""};
  pc60Busy = true;
  try{
    const {db,doc,updateDoc} = window.firebaseDB;
    await updateDoc(doc(db,"warehouse_orders",o.id), {status:"تم الاستلام", receiveReview:review});
    showToast(review.items.some(x=>!x.ok) ? "تم الاستلام وأُبلغ المستودع بالنقص" : "تم تأكيد الاستلام");
  }catch(err){ console.error(err); showToast("تعذر تأكيد الاستلام","error"); }
  finally{ pc60Busy = false; pcOrdDraw(true); }
}

/* =========================== Employee accounts =========================== *
 * Each employee signs in with their Odoo employee number and a numeric password (PBKDF2, salted).
 * A signed-in device is locked to that employee's own section: every other screen sends them back.
 * This restricts what the screens show; it is not a substitute for Firebase Authentication + rules. */
var PC_EMP_KEY = "pcEmpSession", PC_EMP_FAILS = "pcEmpFails", PC_EMP_TTL = 16*3600e3;
function pcEmpSalt(){ const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(b=>b.toString(16).padStart(2,"0")).join(""); }
async function pcEmpHash(pin, salt){
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(pin)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2", salt:new TextEncoder().encode(salt), iterations:150000, hash:"SHA-256"}, key, 256);
  return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
async function pcEmpVerify(e, pin){
  if(e.pwHash) return (await pcEmpHash(pin, e.pwSalt||"")) === e.pwHash;
  if(e.pinHash) return (await pcHrHash(pin, e.pinSalt||"")) === e.pinHash;
  return false;
}
function pcEmpStore(k, v){ try{ v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
function pcEmpLoad(k){ try{ return JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ return null; } }
function pcEmpSessionRaw(){
  const s = pcEmpLoad(PC_EMP_KEY);
  if(!s || !s.empId || Date.now() - Number(s.at||0) > PC_EMP_TTL){ if(s) pcEmpStore(PC_EMP_KEY, null); return null; }
  return s;
}
/* The signed-in employee, or null. Returns null while employee data is still loading. */
function pcEmpCurrent(){
  const s = pcEmpSessionRaw();
  if(!s || !Array.isArray(pcRaw.hrEmployees)) return null;
  const e = pcHrEmp(s.empId);
  if(!e || !pcHrActive(e) || !(e.pwHash || e.pinHash) || (s.pwSetAtMs||0) < (e.pwSetAtMs||0)){ pcEmpStore(PC_EMP_KEY, null); return null; }
  return e;
}

/* Start screen: the sign-in screen once at least one active system admin with a password exists;
   until then the main screen, so nobody is locked out while accounts are being set up. */
var pcStartTimer = null;
function pcStart(){
  if(pcEmpSessionRaw()) return pcEmpHome();
  app.innerHTML = `<main class="app pc94-gate"><div class="pc94-brand" id="pcStartWait">${pc50Logo()}<b>جاري التحميل…</b></div></main>`;
  pcStartTimer = setTimeout(()=>{ if(document.getElementById("pcStartWait")) pcEmpOrig.renderGateway(); }, 6000);
  if(Array.isArray(pcRaw.hrEmployees)) pcStartDecide();
}
function pcStartDecide(){
  if(!Array.isArray(pcRaw.hrEmployees)) return;
  clearTimeout(pcStartTimer);
  const ready = pcRaw.hrEmployees.some(e=>e.isAdmin && e.pwHash && pcHrActive(e));
  ready ? pcEmpOrig.renderEmpLogin() : pcEmpOrig.renderGateway();
}
function pcEmpIsAdmin(){ const e = pcEmpCurrent(); return !!(e && e.isAdmin); }
/* Signed-in employee whose screens are locked to their section (admins are never locked). */
var pcEmpOwnView = false;
function pcEmpLocked(){ const e = pcEmpCurrent(); return e && !e.isAdmin && (pcEmpOwnView || !pcPermsOf(e).length) ? e : null; }
function pcEmpAdminBar(){
  const e = pcEmpCurrent();
  if(!e || !e.isAdmin || document.getElementById("pc110Bar")) return;
  const bar = document.createElement("div");
  bar.id = "pc110Bar"; bar.className = "pc110-bar";
  bar.innerHTML = `<span><i class="fa-solid fa-user-shield"></i> مدير النظام · ${escapeHtml(e.name)}</span><button type="button" onclick="pcEmpLogout()">خروج</button>`;
  document.body.appendChild(bar);
}
function renderEmpLogin(){
  if(pcEmpSessionRaw()) return pcEmpHome();
  const f = pcEmpLoad(PC_EMP_FAILS) || {};
  const locked = f.until && f.until > Date.now();
  pageLayout("دخول الموظفين", `
    <section class="pc60-page pc100-page pc105-start">
      <div class="pc105-brand">${pc50Logo()}<b>PROTEIN &amp; CARB</b><small>تسجيل دخول الموظفين</small></div>
      <form class="pc105-login" onsubmit="event.preventDefault();pcEmpLogin()">
        <label class="pc94-lb" for="empNo">اسم المستخدم (الرقم الوظيفي)</label>
        <input id="empNo" class="pc93-name" inputmode="numeric" autocomplete="username" dir="ltr" required>
        <label class="pc94-lb" for="empPw">الرقم السري</label>
        <input id="empPw" class="pc93-name" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password" dir="ltr" required>
        ${locked ? `<p class="pc105-err">محاولات كثيرة خاطئة. حاول بعد ${Math.ceil((f.until-Date.now())/60000)} دقيقة.</p>` : `<p class="pc105-err" id="empErr" hidden></p>`}
        <button type="submit" class="btn btn-main" ${locked?"disabled":""}>دخول</button>
        <small class="pc85-hint">الرقم السري يحدده المسؤول من الإعدادات ← الموارد البشرية.</small>
      </form>
      <button type="button" class="pc105-admin" onclick="pcEmpOrig.renderGateway()"><i class="fa-solid fa-user-shield"></i> دخول الإدارة والمستودع</button>
    </section>`, "renderEmpLogin()");
  setTimeout(()=>document.getElementById("empNo")?.focus(), 50);
}
async function pcEmpLogin(){
  const f = pcEmpLoad(PC_EMP_FAILS) || {n:0};
  if(f.until && f.until > Date.now()) return renderEmpLogin();
  const no = String(document.getElementById("empNo")?.value||"").trim();
  const pw = String(document.getElementById("empPw")?.value||"").trim();
  const err = msg=>{ const el = document.getElementById("empErr"); if(el){ el.textContent = msg; el.hidden = false; } };
  if(!no || !pw){ err("اكتب الرقم الوظيفي والرقم السري"); return; }
  if(!Array.isArray(pcRaw.hrEmployees)){ err("جاري تحميل البيانات، حاول بعد لحظة"); return; }
  const e = pcHrEmps().find(x=>String(x.odooEmployeeId||"").trim() === no);
  const ok = !!(e && pcHrActive(e) && await pcEmpVerify(e, pw));
  if(!ok){
    const n = (f.n||0) + 1;
    pcEmpStore(PC_EMP_FAILS, n >= 5 ? {n:0, until:Date.now()+5*60000} : {n});
    if(n >= 5) return renderEmpLogin();
    err(e && !pcHrActive(e) ? "هذا الحساب غير نشط — راجع المسؤول" : "الرقم الوظيفي أو الرقم السري غير صحيح");
    return;
  }
  pcEmpStore(PC_EMP_FAILS, null);
  pcEmpStore(PC_EMP_KEY, {empId:e.id, at:Date.now(), pwSetAtMs:e.pwSetAtMs||0});
  if(e.isAdmin){ pcEmpAdminBar(); showToast(`مرحبًا ${e.name} — صلاحية مدير النظام`); return pcEmpHome(); }
  pcEmpHome();
}
async function pcEmpLogout(){
  if(!(await pcConfirm("تسجيل الخروج من حسابك على هذا الجهاز؟",{title:"تسجيل الخروج", okText:"خروج"}))) return;
  pcEmpStore(PC_EMP_KEY, null);
  document.getElementById("pc110Bar")?.remove();
  currentChef = null; productionDraft = []; currentCart = []; pcEmpOwnView = false;
  pcEmpOrig.renderEmpLogin();
}
/* While employee data is still loading after a reload, wait on a small screen and resume. */
function pcEmpResume(){ if(Array.isArray(pcRaw.hrEmployees)) pcEmpHome(); }

function pcEmpHome(){
  if(!pcEmpSessionRaw()) return pcEmpOrig.renderEmpLogin();
  if(!Array.isArray(pcRaw.hrEmployees)){
    app.innerHTML = `<main class="app pc94-gate"><div class="pc94-brand" id="pcEmpWait">${pc50Logo()}<b>جاري التحميل…</b></div></main>`;
    return;
  }
  const e = pcEmpCurrent();
  if(!e){ document.getElementById("pc110Bar")?.remove(); showToast("انتهت الجلسة — سجّل الدخول مرة أخرى","error"); return pcEmpOrig.renderEmpLogin(); }
  if(e.isAdmin){ pcEmpAdminBar(); return pcEmpGateway(e); }   /* admin: personal page with attendance + every door */
  if(pcPermsOf(e).length && !pcEmpOwnView){
    const doors = pcEmpDoors(e);
    if(doors.length === 1) return new Function(doors[0][4])();
    return pcEmpGateway(e);
  }
  const multi = pcPermsOf(e).length > 0;
  currentBranch = pcBranchOf(e); pcSetScope(currentBranch);
  pcStoreSec = String(e.section||"").trim() || PC_NO_SEC;
  pcStoreView = "bal"; pcStoreQ = "";
  pageLayout(e.name, `
    ${pc60Bar({title:e.section || e.role || "حسابي", sub:`${e.name} · ${pcBranchName(currentBranch)}`, back:multi ? "pcEmpOwnView=false;pcEmpHome()" : "pcEmpHome()",
      trailing:`<button type="button" class="pc60-back" onclick="pcEmpLogout()" aria-label="تسجيل الخروج"><i class="fa-solid fa-right-from-bracket"></i></button>`})}
    <section class="pc60-page has-bar pc100-page"><div id="pcStoreBox"></div></section>`, "pcEmpHome()");
  const isDept = e.section && pcDepts().includes(String(e.section).trim()) && !pcChefSecNames(currentBranch).includes(String(e.section).trim());
  if(e.section && !isDept) pcDrawStore();
  else document.getElementById("pcStoreBox").innerHTML = pcEmpTopHtml(e) + (isDept ? "" : `<p class="pc85-hint">لا يوجد قسم مرتبط بحسابك. راجع المسؤول لربطك بقسم.</p>`);
}
function pcEmpChef(e){ return pcHrList("chefs", chefs).find(c=>!c.inactive && (c.id===e.chefId || c.employeeId===e.id)) || null; }
function pcEmpTopHtml(e){
  const open = pcHrOpenRecord(e.id);
  const chef = e.role === "شيف" ? pcEmpChef(e) : null;
  const punch = `<button type="button" class="pc105-punch ${open?"in":""}" data-id="${escapeHtml(e.id)}" onclick="pcHrPunch(this.dataset.id).then(()=>pcEmpHome())">
      <i class="fa-solid fa-user-clock"></i><span><b>${open ? "انصراف" : "حضور"}</b><small>${open ? `منذ ${pcHrClock(open.inMs)}` : (e.shiftStart ? pcChefShiftText(e).replace(/<[^>]+>/g,"") : "")}</small></span></button>`;
  if(!chef) return `<div class="pc105-me is-solo">${punch}</div>${pcRqBarHtml(e)}`;
  return `<div class="pc105-me">${pcEmpChefChips(chef, punch)}</div>${pcRqBarHtml(e)}`;
}

/* Chef tools shown as chips beside attendance on the employee's home. */
function pcEmpChefChips(chef, lead){
  if(!currentChef || currentChef.id !== chef.id){ currentChef = chef; productionDraft = productionDraft || []; currentCart = currentCart || []; }
  const draft = (productionDraft||[]).length, cart = (currentCart||[]).length;
  const ready = pc60ChefOrders().filter(o=>o.status==="جاهز").length;
  const chips = [
    ["today","fa-house","اليوم",0], ["production","fa-chart-line","إنتاج",draft], ["waste","fa-trash-can","هدر",0],
    ["request","fa-cart-shopping","طلب",cart], ["orders","fa-clipboard-list","طلباتي",ready]];
  return `<div class="pc105-chips" role="group" aria-label="أدوات الشيف">${lead||""}${chips.map(c=>`
    <button type="button" onclick="pcEmpGo('${c[0]}')"><i class="fa-solid ${c[1]}"></i><span>${c[2]}</span>${c[3]?`<em class="pc60-badge${c[0]==="orders"?" hot":""}">${c[3]}</em>`:""}</button>`).join("")}</div>`;
}
function pcEmpGo(tab){
  const e = pcEmpCurrent();
  const chef = e && pcEmpChef(e);
  if(!chef){ showToast("لا يوجد حساب شيف مرتبط بك","error"); return; }
  currentChef = chef; pc60SeenStatus = null;
  if(tab === "request"){ pcStoreOrderRet = {chefId:chef.id, sec:pcStoreSec, store:pcStoreCur, branch:currentBranch, at:Date.now()}; return renderWarehouseRequest(); }
  ({today:()=>renderChefDashboard(chef), production:renderProduction, waste:renderWaste, orders:renderMyOrders}[tab] || (()=>renderChefDashboard(chef)))();
}

/* Lock navigation to the employee's own section while signed in. */
var pcEmpOrig = {};
["renderGateway","renderHome","renderBranches","renderStoreSections","renderChefs","renderSettingsGate","renderAdminGate",
 "renderWarehouseGate","renderBranchAttendance","pc94PickBranch","renderBranchStore","renderEmpLogin"].forEach(n=>{
  const f = window[n];
  if(typeof f !== "function") return;
  pcEmpOrig[n] = f;
  window[n] = function(...a){
    if(!pcEmpSessionRaw()) return f.apply(this, a);
    if(Array.isArray(pcRaw.hrEmployees) && pcEmpIsAdmin()) return (n === "renderEmpLogin" || n === "renderGateway") ? pcEmpHome() : f.apply(this, a);
    const e = pcEmpUser();
    if(!e || pcEmpOwnView || n === "renderEmpLogin") return pcEmpHome();
    if(n === "renderGateway") return pcEmpHome();
    const own = pcBranchOf(e), all = pcCan("br.all");
    const okBranch = id=>pcCan("br.open") && (all || id === own);
    switch(n){
      case "renderBranches": return pcCan("br.open") ? pcEmpBranches() : pcEmpHome();
      case "pc94PickBranch": return okBranch(a[0]) ? f.apply(this, a) : pcEmpHome();
      case "renderBranchAttendance": return pcCan("br.att") && (all || currentBranch === own) ? f.apply(this, a) : pcEmpHome();
      case "renderHome": case "renderStoreSections": case "renderBranchStore": case "renderChefs":
        return okBranch(currentBranch) ? f.apply(this, a) : pcEmpHome();
      case "renderSettingsGate": return pcCanAny("set.") ? renderSettingsOverview() : pcEmpHome();
      case "renderAdminGate": return pcCan("adm.open") ? pc21OpenAdmin() : pcEmpHome();
      case "renderWarehouseGate": return pcCan("wh.open") ? pc22OpenWarehousePremium() : pcEmpHome();
    }
    return pcEmpHome();
  };
});

/* =========================== Item ↔ section links (from the item settings) =========================== *
 * The links live in section_items/{section}.raw (warehouse items) or .prod (menu items). An item may be in
 * any number of sections. Linking is done from the item lists (quick-link mode, per-item «الأقسام»),
 * from the item edit page and when adding a new item. */
var pc117 = {wh:{f:"all", link:""}, menu:{f:"all", link:""}};
function pcItemStore(kind){ return kind === "wh" ? "raw" : "prod"; }
function pcItemSecs(kind, id){ return (pcItemSecMap(pcItemStore(kind)).get(String(id)) || []).slice(); }
async function pcItemSecWrite(kind, id, want){
  const st = pcItemStore(kind), sid = String(id);
  const changes = pcAllSectionNames().filter(n=>!!pcSecIds(n, st)?.has(sid) !== want.has(n));
  if(!changes.length) return 0;
  const {db,doc,setDoc,writeBatch} = window.firebaseDB;
  const recs = changes.map(n=>{
    const ids = new Set(pcSecIds(n, st) || []);
    want.has(n) ? ids.add(sid) : ids.delete(sid);
    return [n, {section:n, [st]:[...ids], updatedAtMs:Date.now(), updatedBy:pcStoreByName()||""}];
  });
  if(writeBatch){ const b = writeBatch(db); recs.forEach(([n,d])=>b.set(doc(db,"section_items",pcSecDocId(n)), d, {merge:true})); await b.commit(); }
  else for(const [n,d] of recs) await setDoc(doc(db,"section_items",pcSecDocId(n)), d, {merge:true});
  return changes.length;
}
function pcItemSecChecks(cls, on){
  const names = pcAllSectionNames();
  return names.length ? `<div class="pc116-secpick">${names.map(n=>`<label><input type="checkbox" class="${cls}" value="${escapeHtml(n)}" ${on.includes(n)?"checked":""}><span>${escapeHtml(n)}</span></label>`).join("")}</div>`
    : `<p class="pc85-hint">لا توجد أقسام بعد — أضفها من الإعدادات ← الأقسام.</p>`;
}
function pcItemSecRead(cls){ return new Set([...document.querySelectorAll("."+cls+":checked")].map(x=>x.value)); }
async function pcItemSecSheet(kind, id){
  const k = pc75Kind(kind), it = k.list().find(x=>x.id===id); if(!it) return;
  const v = await pcSheet({title:it.nameAr||it.name||"", icon:"fa-layer-group", body:`<p class="pc85-hint">الأقسام التي يظهر فيها هذا الصنف في الطلب والإنتاج والجرد والصرف.</p>${pcItemSecChecks("pcIsK", pcItemSecs(kind, id))}`,
    actions:[{label:"حفظ", kind:"btn-main", value:h=>new Set([...h.querySelectorAll(".pcIsK:checked")].map(x=>x.value))},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  try{ const n = await pcItemSecWrite(kind, id, v); showToast(n ? `تم ربط الصنف — ${v.size} ${v.size===1?"قسم":"أقسام"}` : "لا توجد تغييرات"); }
  catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}
async function pcItemQuick(kind, id){
  const sec = pc117[kind].link; if(!sec) return;
  const want = new Set(pcItemSecs(kind, id));
  want.has(sec) ? want.delete(sec) : want.add(sec);
  const btn = document.querySelector(`[data-ql="${CSS.escape(String(id))}"]`); if(btn) btn.disabled = true;
  try{ await pcItemSecWrite(kind, id, want); }
  catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); if(btn) btn.disabled = false; }
}
function pcItemFilter(kind, list){
  const f = pc117[kind].f;
  if(f === "all") return list;
  if(f === "__none") return list.filter(i=>!pcItemSecs(kind, i.id).length);
  return list.filter(i=>pcSecIds(f, pcItemStore(kind))?.has(String(i.id)));
}
function pcItemBar(kind){
  const names = pcAllSectionNames(), st = pcItemStore(kind), s = pc117[kind];
  const redraw = kind === "wh" ? "drawWarehouseItems" : "drawMenuItems";
  const cnt = n=>pcSecIds(n, st)?.size || 0;
  return `<div class="pc117-bar">
    <div class="pc117-row"><span>عرض</span><div class="pc60-chips">
      <button type="button" class="pc60-fchip ${s.f==="all"?"active":""}" onclick="pc117['${kind}'].f='all';${redraw}()">كل الأصناف</button>
      <button type="button" class="pc60-fchip ${s.f==="__none"?"active":""}" onclick="pc117['${kind}'].f='__none';${redraw}()">غير مربوطة بقسم</button>
      ${names.map(n=>`<button type="button" class="pc60-fchip ${s.f===n?"active":""}" data-s="${escapeHtml(n)}" onclick="pc117['${kind}'].f=this.dataset.s;${redraw}()">${escapeHtml(n)} <em>${cnt(n)}</em></button>`).join("")}</div></div>
    <div class="pc117-row"><span>ربط سريع</span><div class="pc60-chips">
      <button type="button" class="pc60-fchip ${!s.link?"active":""}" onclick="pc117['${kind}'].link='';${redraw}()">إيقاف</button>
      ${names.map(n=>`<button type="button" class="pc60-fchip pc117-lk ${s.link===n?"active":""}" data-s="${escapeHtml(n)}" onclick="pc117['${kind}'].link=this.dataset.s;${redraw}()"><i class="fa-solid fa-link"></i> ${escapeHtml(n)}</button>`).join("")}</div></div>
    ${s.f !== "all" && s.f !== "__none" ? `<button type="button" class="btn btn-light pc118-addcat" data-s="${escapeHtml(s.f)}" onclick="pcSecAddCats(this.dataset.s)"><i class="fa-solid fa-folder-tree"></i> إضافة تصنيفات كاملة لقسم ${escapeHtml(s.f)}</button>` : ""}
    ${s.link ? `<p class="pc117-hint"><i class="fa-solid fa-circle-info"></i> اضغط زر <b>${escapeHtml(s.link)}</b> بجوار أي صنف لإضافته للقسم أو إزالته منه — يُحفظ فورًا.</p>` : ""}
  </div>`;
}
function pcItemSecCell(kind, i){
  const secs = pcItemSecs(kind, i.id), link = pc117[kind].link, on = link && secs.includes(link);
  return `<td class="pc117-secs">${secs.length ? secs.map(n=>`<em>${escapeHtml(n)}</em>`).join("") : `<small>—</small>`}</td>
    <td class="pc75-acts">${link ? `<button class="pc117-q ${on?"on":""}" data-ql="${escapeHtml(String(i.id))}" onclick="pcItemQuick('${kind}',this.dataset.ql)"><i class="fa-solid ${on?"fa-circle-check":"fa-circle-plus"}"></i> ${escapeHtml(link)}</button>` : ""}
      <button class="mini-light" data-id="${escapeHtml(String(i.id))}" onclick="pcItemSecSheet('${kind}',this.dataset.id)">الأقسام</button>`;
}

/* Link whole item categories to a section: every item currently in the chosen categories is added
   to the section's list (one-time; later items are linked from the item settings). Nothing is removed. */
function pcCatsOf(store){
  const all = store === "raw" ? (pcRaw.warehouseItems || warehouseItems || []) : (pcRaw.menuItems || menuItems || []);
  const m = new Map();
  let guessed = 0;
  all.forEach(i=>{
    let c = String(i.category||"").trim();
    if(!c && store === "raw"){ c = pc70Category("req", i); guessed++; }   /* no stored category: guess from the name */
    if(!c) return; (m.get(c) || m.set(c, []).get(c)).push(String(i.id));
  });
  return {total:all.length, guessed, none:store === "raw" ? 0 : all.filter(i=>!String(i.category||"").trim()).length, cats:[...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],"ar"))};
}
async function pcSecAddCats(sec){
  if(!sec) return;
  const blocks = [["raw","مواد خام (المستودع)"],["prod","أصناف الإنتاج (المنيو)"]].map(([st,label])=>{
    const c = pcCatsOf(st), have = pcSecIds(sec, st) || new Set();
    const body = c.cats.length ? `<div class="pc116-secpick pc118-cats">${c.cats.map(([n,ids])=>{
        const inn = ids.filter(id=>have.has(id)).length, full = inn === ids.length;
        return `<label class="${full?"full":""}"><input type="checkbox" class="pcCatK" data-st="${st}" value="${escapeHtml(n)}" ${full?"disabled checked":""}>
          <span><b>${escapeHtml(n)}</b><small>${ids.length} صنف${inn ? ` · ${full ? "كله مضاف" : `${inn} مضاف`}` : ""}</small></span></label>`;
      }).join("")}</div>${c.guessed ? `<p class="pc85-hint">${c.guessed} صنف بدون تصنيف محفوظ — صُنّف تلقائيًا من اسمه. راجع الأصناف بعد الإضافة.</p>` : ""}${c.none ? `<p class="pc85-hint">${c.none} صنف بدون تصنيف لا يظهر هنا — اربطه من إعدادات الأصناف.</p>` : ""}`
      : `<p class="pc106-note">${c.total ? `أصناف ${label} (${c.total}) ليس لها تصنيفات بعد. عبّئ التصنيفات أولًا من الإعدادات ← الأصناف ← Excel ← «استيراد أصناف أودو» (يأخذ «فئة المنتج» من أودو).` : "لا توجد أصناف."}</p>`;
    return `<h3 class="pc103-h">${label}</h3>${body}`;
  }).join("");
  const v = await pcSheet({title:`إضافة تصنيفات لقسم ${sec}`, icon:"fa-folder-tree", body:`<p class="pc85-hint">اختر تصنيفًا أو أكثر — كل الأصناف الموجودة فيها الآن تُضاف للقسم مرة واحدة. لا يُحذف شيء من القسم.</p>${blocks}`,
    actions:[{label:"إضافة للقسم", kind:"btn-main", value:h=>[...h.querySelectorAll(".pcCatK:checked:not(:disabled)")].map(x=>({st:x.dataset.st, cat:x.value}))},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.length){ showToast("لم تختر تصنيفًا","error"); return; }
  const data = {section:sec, updatedAtMs:Date.now(), updatedBy:pcStoreByName()||""};
  let added = 0;
  ["raw","prod"].forEach(st=>{
    const pick = v.filter(x=>x.st===st).map(x=>x.cat); if(!pick.length) return;
    const ids = new Set(pcSecIds(sec, st) || []), n0 = ids.size;
    pcCatsOf(st).cats.filter(([n])=>pick.includes(n)).forEach(([,list])=>list.forEach(id=>ids.add(id)));
    added += ids.size - n0; data[st] = [...ids];
  });
  if(!(await pcConfirm(`إضافة ${added} صنف إلى قسم ${sec} من ${v.length} ${v.length===1?"تصنيف":"تصنيفات"}؟`,{title:"تأكيد الإضافة", okText:"إضافة"}))) return;
  try{
    const {db,doc,setDoc} = window.firebaseDB;
    await setDoc(doc(db,"section_items",pcSecDocId(sec)), data, {merge:true});
    showToast(`تمت إضافة ${added} صنف لقسم ${sec}`);
    setTimeout(()=>{ if(document.getElementById("pcSiBox") && pcSi.sec === sec && !pcSi.dirty && !document.getElementById("pcSheetHost")) renderSettingsSecItems(); }, 500);
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}

/* =========================== Auto distribution of warehouse items to sections =========================== *
 * Button «التوزيع التلقائي للأقسام» on the warehouse items page.
 * Step 1: each section gets a keyword profile (suggested from its NAME, editable, saved in section_items/{section}.kw).
 * Step 2: analysis is read-only (nothing is written). Items are matched by NAME only (the exported categories are not
 *         reliable), by the section's past orders and by what the section already holds.
 * Step 3: review screen (edit / add / remove / exclude), then approve. Approving only ADDS ids to section_items/{section}.raw;
 *         existing links are never removed. The last run can be undone (section_items/{section}.lastAuto).
 * Items are never copied: an item is one warehouse_items document linked from any number of sections. */

/* PCAD-ENGINE-START */
var PCAD_AL = /^(وال|بال|لل|ال)(?=.{2,})/;
var PCAD_STOP = new Set(["كجم","كيلو","جرام","جم","لتر","مل","حبه","حبات","قطعه","قطع","علبه","علب","كيس","اكياس","كرتون","صندوق","ربطه","طازج","طازجه","مجمد","مجمده","اصلي","جديد","كبير","كبيره","صغير","صغيره","وسط","نوع","درجه","شخص","يوم","مع","من","عرض","kg","gm","ml","pcs","new","fresh","frozen","the","and"]);
var PCAD_MIXED = new Set(["علب","علبه","كيس","اكياس","كرتون","صندوق","بوكس","باكيت","ورق","صحن","صحون","حاويه"]);
var PCAD_PACK_GROUPS = [
  ["الملصقات", ["ستيكر","استيكر","ملصق","ملصقات","sticker"]],
  ["الأكياس", ["كيس","اكياس","حقيبه","حقايب","شنطه","bag"]],
  ["الأكواب والأغطية", ["كوب","اكواب","كاس","كاسات","غطاء","اغطيه","سترو","شفاطه","مصاصه","cup","lid","straw"]],
  ["العلب والصناديق", ["علب","علبه","بوكس","باكيت","باكيج","صندوق","صناديق","كرتون","ماعون","صحن","صحون","حاويه","عبوه","عبوات","برطمان","زجاجه","box","container","plate"]],
  ["مستهلكات مشتركة", ["مناديل","منديل","قفاز","قفازات","فويل","ملعقه","ملاعق","سكين","سكاكين","napkin","glove","foil"]]
];
var PCAD_LIB = [
  {id:"pizza", names:["بيتزا","بيتزه","pizza"], kw:["بيتزا","عجينة بيتزا","صوص بيتزا","موزاريلا","بيبروني","مناقيش","زيتون","فطر","مشروم","ريحان","اوريجانو","فلفل رومي","شيدر","جبنة","زعتر","دقيق","عجين","عجينة","mozzarella","pepperoni","pizza","dough","olives","mushroom","basil"]},
  {id:"meat", names:["ملحمه","لحوم","لحم","جزاره","دواجن","meat"], kw:["لحم","لحمة","لحوم","دجاج","فراخ","ضأن","غنم","خروف","بقر","عجل","كبدة","سمك","سالمون","هامور","روبيان","جمبري","ستيك","برجر","نقانق","سجق","شاورما","كفتة","كباب","ريش","فيليه","مفروم","بريسكت","ستربس","بروست","تكا","شيش","لانشون","بيف","chicken","beef","lamb","meat","fish","shrimp","steak","burger","salmon"]},
  {id:"bakery", names:["مخبوزات","مخبز","فرن","معجنات","خبز","bakery"], kw:["دقيق","طحين","خميرة","ساوردو","نشا","سمن","سمسم","حبة البركة","بيكنج","بيكنج بودر","صودا الخبز","حليب بودرة","بيض","زبدة","عجين","عجينة","فطيرة","معجنات","مناقيش","كرواسون","خبز","رغيف","صمون","توست","كعك","مافن","زعتر","جبنة","لبنة","تمر","سكر","ملح","flour","yeast","dough","butter","sesame","bread"]},
  {id:"sandwich", names:["ساندوتش","ساندويتش","سندويتش","سندوتش","ساندوتشات","سندويشات","sandwich"], kw:["خبز","صامولي","صمون","تورتيلا","توست","برجر","بيف","دجاج","تونة","جبنة","جبن","شرائح","خس","طماطم","خيار","مخلل","مايونيز","كاتشب","صوص","خردل","بطاطس","بطاطا","زيتون","كساديا","فاهيتا","شاورما","كرسبي","بروست","bread","tortilla","sandwich","mayo","ketchup","lettuce"]},
  {id:"dessert", names:["حلا","حلو","حلى","حلويات","كيك","ديزرت","كنافه","dessert","cake"], kw:["كريمة","كريم","كريم تشيز","تشيز","شوكولاتة","شوكولا","كاكاو","سكر","سكر ناعم","سكر بودرة","بسكويت","لوتس","اوريو","فراولة","توت","مانجو","موز","حليب","حليب مكثف","قشطة","جيلاتين","فانيلا","فانيليا","نشا","كنافة","قطر","عسل","مكسرات","لوز","فستق","بندق","جوز","بيكان","ايس كريم","نوتيلا","كراميل","كيك","كيكة","كوكيز","مافن","تارت","بودينج","بافلو","كرانشي","حشوة","حشوات","زبدة","بيض","دقيق","مسحوق","whipping","chocolate","cocoa","cream","vanilla","cake","cookies"]},
  {id:"prep", names:["تحضير","تجهيز","prep"], kw:["تجهيز","بصل","طماطم","خيار","جزر","بطاطس","بطاطا","ثوم","فلفل","ليمون","خس","بقدونس","كزبرة","نعناع","سبانخ","جرجير","باذنجان","كوسا","ملفوف","ذرة","فاصوليا","بازلاء","صوص","صلصة","مايونيز","معجون","بهارات","بهار","توابل","تتبيلة","كمون","كركم","بابريكا","قرفة","هيل","ماسالا","كاري","سماق","زعتر","زنجبيل","خل","زيت","ملح","onion","tomato","garlic","lemon","sauce","spice"]},
  {id:"drinks", names:["مشروبات","قهوه","كافيه","عصير","كافي","بار","drinks","coffee"], kw:["مشروب","مشروبات","عصير","قهوة","شاي","بن","ماء","مياه","بيبسي","كولا","صودا","سموذي","حليب","سيروب","ثلج","نسكافيه","كابتشينو","نكهة","juice","coffee","tea","water","cola","smoothie"]},
  {id:"pack", names:["بيكب","pickup","pick up","تغليف","بكج","باكج","package","packaging","عبوات","مستلزمات"], kw:["كوب","اكواب","كاس","كاسات","غطاء","اغطية","علب","علبة","بوكس","باكيت","باكيج","صندوق","صناديق","كرتون","ماعون","صحن","صحون","ملعقة","ملاعق","شوكة","سكين","منديل","مناديل","قفاز","قفازات","فويل","سترو","مصاصة","ورق زبدة","ورق تغليف","ورق فويل","ورق مافن","ورق خبز","ورق حراري","حقيبة","حقايب","شنطة","اكياس","كيس","ستيكر","استيكر","ملصق","ملصقات","حاوية","اونز","اونس","عبوة","عبوات","برطمان","cup","lid","box","bag","sticker","foil","glove","napkin","straw","container","plate"]},
  {id:"clean", names:["نظافه","تنظيف","clean"], kw:["صابون","منظف","معقم","كلور","ديتول","اسفنج","اسفنجة","مكنسة","جلي","مطهر","فيري","قفاز","قفازات","soap","detergent","disinfectant","bleach"]}
];

function pcAdNorm(t){
  return String(t==null?"":t).toLowerCase()
    .replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-0x660))
    .replace(/[ً-ٟـٰ]/g,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي")
    .replace(/ؤ/g,"و").replace(/ئ/g,"ي")
    .replace(/[^a-z0-9ء-ي]+/g," ").replace(/\s+/g," ").trim();
}
function pcAdStrip(t){ return t.replace(PCAD_AL,""); }
function pcAdPrep(text){
  const n = pcAdNorm(text), parts = n ? n.split(" ") : [];
  const toks = []; parts.forEach(t=>{ toks.push(t); const s = pcAdStrip(t); if(s !== t) toks.push(s); });
  return {n:" "+n+" ", s:" "+parts.map(pcAdStrip).join(" ")+" ", toks};
}
function pcAdCompile(list){
  const pos = [], neg = [], seen = new Set();
  (list||[]).forEach(raw=>{
    let s = String(raw==null?"":raw).trim(); if(!s) return;
    let isNeg = false; if(/^[-−–]/.test(s)){ isNeg = true; s = s.slice(1); }
    const n = pcAdNorm(s); if(!n) return;
    const w = n.split(" ").map(pcAdStrip).join(" "), key = (isNeg?"-":"+")+w;
    if(seen.has(key)) return; seen.add(key);
    (isNeg ? neg : pos).push({raw:s.replace(/^[-−–]/,""), w, multi:w.indexOf(" ")>=0, latin:/^[a-z0-9 ]+$/.test(w)});
  });
  return {pos, neg};
}
function pcAdHit(p, k){
  if(k.multi) return p.n.includes(" "+k.w+" ") || p.s.includes(" "+k.w+" ");
  const w = k.w;
  for(let i=0;i<p.toks.length;i++){ const t = p.toks[i]; if(t===w || t===w+"s" || (!k.latin && w.length>=4 && t.startsWith(w))) return true; }
  return false;
}
function pcAdLibFor(secName){
  const n = pcAdNorm(secName), padded = " "+n+" ", toks = pcAdPrep(secName).toks;
  return PCAD_LIB.filter(L=>L.names.some(w=>{
    const nw = pcAdNorm(w); if(!nw) return false;
    if(nw.indexOf(" ")>=0) return padded.includes(" "+nw+" ");
    return toks.some(t=>t===nw || (nw.length>=4 && t.startsWith(nw)));
  }));
}
function pcAdSuggestKw(secName){
  const out = []; pcAdLibFor(secName).forEach(L=>L.kw.forEach(k=>{ if(!out.includes(k)) out.push(k); })); return out;
}
function pcAdRoleOf(secName){ return pcAdLibFor(secName).some(L=>L.id==="pack") ? "pack" : ""; }
function pcAdPackGroup(text){
  const toks = pcAdPrep(text).toks;
  for(const [label, words] of PCAD_PACK_GROUPS){ if(words.some(w=>toks.includes(pcAdStrip(pcAdNorm(w))) || toks.includes(pcAdNorm(w)))) return label; }
  return "";
}
function pcAdLearn(items, linked){
  const out = new Set(); if(!linked || linked.size < 5) return out;
  const inDf = new Map(), allDf = new Map(); let n = 0;
  items.forEach(it=>{
    const inn = linked.has(String(it.id)); if(inn) n++;
    const seen = new Set(pcAdNorm((it.nameAr||it.name||"")+" "+(it.nameEn||"")).split(" ").map(pcAdStrip).filter(t=>t.length>=3 && !/^\d+$/.test(t) && !PCAD_STOP.has(t)));
    seen.forEach(t=>{ allDf.set(t,(allDf.get(t)||0)+1); if(inn) inDf.set(t,(inDf.get(t)||0)+1); });
  });
  inDf.forEach((c,t)=>{ if(c>=3 && c/n>=0.1 && c/allDf.get(t)>=0.6) out.add(t); });
  return out;
}
/* items: [{id,nameAr|name,nameEn}], secs: [{name,kw:[...],role,linked:Set}], used: Map(sectionName -> Set(ids)),
   linkedAny: Set(ids linked to any section). Pure: nothing is modified. */
function pcAdRun(items, secs, used, linkedAny){
  const TH = 3, HIGH = 5;
  const comp = secs.map(s=>pcAdCompile(s.kw));
  const learned = secs.map(s=>pcAdLearn(items, s.linked));
  const props = [], review = []; let already = 0;
  items.forEach(it=>{
    const id = String(it.id), pa = pcAdPrep(it.nameAr||it.name||""), p = pcAdPrep((it.nameAr||it.name||"")+" "+(it.nameEn||""));
    const matches = [];
    secs.forEach((s,si)=>{
      const c = comp[si];
      if(c.neg.some(k=>pcAdHit(p,k))) return;
      let sa = 0, se = 0; const why = [];
      c.pos.forEach(k=>{ if(!pcAdHit(k.latin ? p : pa, k)) return; const w = k.multi ? 4 : 3; if(k.latin){ if(se<9){ se += w; why.push(k.raw); } } else if(sa<9){ sa += w; why.push(k.raw); } });
      let score = Math.min(Math.max(sa,se) + (sa>0 && se>0 ? 2 : 0), 9);   /* Arabic and English names of one item agree: +2, each language counted once */
      let lscore = 0; const lw = [];
      learned[si].forEach(t=>{ if(lscore<4 && p.toks.includes(t)){ lscore += 2; lw.push(t); } });
      if(lw.length){ score += lscore; why.push("يشبه أصناف القسم: "+lw.join("، ")); }
      const u = used && used.get(s.name);
      if(u && u.has(id)){ score += 5; why.push("طُلب سابقاً من هذا القسم"); }
      if(score >= TH) matches.push({sec:s.name, score, why, have:s.linked.has(id), role:s.role||""});
    });
    if(!matches.length){ if(!(linkedAny && linkedAny.has(id))) review.push(id); return; }
    const fresh = matches.filter(m=>!m.have).sort((a,b)=>b.score-a.score);
    if(!fresh.length){ already++; return; }
    let conf = fresh[0].score >= HIGH ? "high" : "med", mixed = false;
    if(p.toks.some(t=>PCAD_MIXED.has(t))){ mixed = true; conf = "med"; }   /* «علبة/كيس/بوكس…» may be packaging or food sold in a pack: never one-click */
    props.push({id, secs:fresh.map(m=>({sec:m.sec, score:m.score, why:m.why})), have:matches.filter(m=>m.have).map(m=>m.sec), conf, shared:matches.length>=3, mixed});
  });
  return {props, review, already, total:items.length};
}
function pcAdEligible(r, mode){
  if(!r || r.done || r.excluded || !r.secs || !r.secs.size) return false;
  return mode === "all" || r.conf === "high" || !!r.manual;
}
/* rows: [{id,secs:Set,conf,manual,excluded,done}], have(sec) -> Set|null. Returns Map(sec -> Set(ids to add)). */
function pcAdBuildPlan(rows, mode, have){
  const plan = new Map();
  rows.forEach(r=>{
    if(!pcAdEligible(r, mode)) return;
    r.secs.forEach(s=>{ const h = have(s); if(h && h.has(r.id)) return; if(!plan.has(s)) plan.set(s,new Set()); plan.get(s).add(r.id); });
  });
  return plan;
}
/* PCAD-ENGINE-END */

var pcAd = null;
function pcAdSplit(t){ const out = []; String(t||"").split(/[,،\n;؛]+/).forEach(x=>{ x = x.trim(); if(x && !out.includes(x)) out.push(x); }); return out; }
async function pcAdWrite(docs){
  const {db,doc,setDoc,writeBatch} = window.firebaseDB;
  if(writeBatch){ const b = writeBatch(db); docs.forEach(([s,d])=>b.set(doc(db,"section_items",pcSecDocId(s)), d, {merge:true})); await b.commit(); }
  else for(const [s,d] of docs) await setDoc(doc(db,"section_items",pcSecDocId(s)), d, {merge:true});
}
function pcAdReady(){
  if(typeof pcLoaded !== "undefined" && (!pcLoaded.has("warehouse_items") || !pcLoaded.has("section_items"))){ showToast("لم يكتمل تحميل الأصناف أو الأقسام، انتظر لحظات ثم أعد المحاولة","error"); return false; }
  return true;
}
function pcAdOpen(){
  if(typeof pcSetCan === "function" && !pcSetCan("warehouse")){ showToast("ليس لديك صلاحية لهذا الجزء","error"); return; }
  const names = pcAllSectionNames();
  if(!names.length){ showToast("لا توجد أقسام — أضفها من الإعدادات ← الأقسام","error"); return; }
  pcWhRemember();
  pcAd = {stage:"profiles", prof:[], items:new Map(), rows:new Map(), tab:"", q:"", lim:60, sel:new Set()};
  pcAd.prof = names.map(sec=>{
    const rec = pcSecRec(sec), saved = rec && Array.isArray(rec.kw) && rec.kw.length, kw = saved ? rec.kw : pcAdSuggestKw(sec);
    return {sec, text:kw.join("، "), src:saved ? "saved" : (kw.length ? "suggested" : "empty"), on:true, role:pcAdRoleOf(sec)};
  });
  settingsShell("warehouse","أصناف المستودع",`<div id="pcAdBox" class="pcad"></div>`);
  pcAdDraw();
}
function pcAdBack(){ pcAd = null; openSettingsTab("warehouse"); }
function pcAdDraw(keep){
  const box = document.getElementById("pcAdBox"); if(!box || !pcAd) return;
  const y = window.scrollY;
  box.innerHTML = pcAd.stage === "profiles" ? pcAdProfilesHtml() : pcAdReviewHtml();
  if(pcAd.stage === "review") pcAdDrawList();
  if(keep) window.scrollTo(0,y); else window.scrollTo(0,0);
}
function pcAdUndoRecs(){ return (pcRaw.sectionItems||sectionItems||[]).filter(r=>r.lastAuto && Array.isArray(r.lastAuto.added) && r.lastAuto.added.length); }
function pcAdProfilesHtml(){
  const srcLbl = {saved:"محفوظ", suggested:"مقترح من اسم القسم — راجعه", empty:"اكتب الكلمات المميزة لهذا القسم"};
  return `<header class="pcad-head"><h2><i class="fa-solid fa-wand-magic-sparkles"></i> التوزيع التلقائي للأقسام</h2>
    <p>الخطوة ١ من ٢: راجع الكلمات التي يُعرَّف بها كل قسم. تُطابَق مع <b>أسماء الأصناف</b> فقط، والتحليل لا يغيّر أي بيانات قبل اعتمادك.</p></header>
    <div class="pcad-cards">${pcAd.prof.map((p,i)=>{
      const n = (pcSecIds(p.sec,"raw")||new Set()).size;
      return `<section class="pcad-card ${p.on?"":"off"}">
        <div class="pcad-card-top"><label class="pcad-inc"><input type="checkbox" data-i="${i}" ${p.on?"checked":""} onchange="pcAd.prof[+this.dataset.i].on=this.checked;this.closest('.pcad-card').classList.toggle('off',!this.checked)"><b>${escapeHtml(p.sec)}</b></label>
          <span class="pcad-src ${p.src}">${srcLbl[p.src]}</span></div>
        <small class="pcad-meta">${n ? `${n} صنف مربوط حالياً (لن يتغير)` : "لا أصناف مربوطة — القسم يرى كل الأصناف حالياً"}${p.role==="pack" ? " · قسم تغليف" : ""}</small>
        <textarea class="pcad-kw" rows="3" data-i="${i}" placeholder="كلمات مفصولة بفاصلة. ضع - قبل الكلمة لاستبعادها" oninput="pcAd.prof[+this.dataset.i].text=this.value">${escapeHtml(p.text)}</textarea>
        <button type="button" class="mini-light" data-i="${i}" onclick="pcAdReset(+this.dataset.i)">استعادة المقترح</button>
      </section>`; }).join("")}</div>
    <div class="pcad-foot"><button class="btn btn-main" onclick="pcAdAnalyze()"><i class="fa-solid fa-magnifying-glass-chart"></i> تحليل الأصناف</button>
      <button class="btn btn-light" onclick="pcAdSaveProfiles()">حفظ التعريفات</button>
      ${pcAdUndoRecs().length ? `<button class="btn btn-light" onclick="pcAdUndo()">تراجع عن آخر توزيع</button>` : ""}
      <button class="btn btn-light" onclick="pcAdBack()">رجوع للأصناف</button></div>`;
}
function pcAdReset(i){ const p = pcAd.prof[i]; if(!p) return; p.text = pcAdSuggestKw(p.sec).join("، "); p.src = p.text ? "suggested" : "empty"; pcAdDraw(true); }
async function pcAdSaveProfiles(){
  try{
    const at = Date.now();
    await pcAdWrite(pcAd.prof.map(p=>[p.sec, {section:p.sec, kw:pcAdSplit(p.text), kwUpdatedAtMs:at}]));
    pcAd.prof.forEach(p=>{ if(pcAdSplit(p.text).length) p.src = "saved"; });
    showToast("تم حفظ تعريفات الأقسام"); pcAdDraw(true);
  }catch(e){ console.error(e); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}
function pcAdUsedMap(names){
  const m = new Map(); if(typeof pc86Find !== "function") return m;
  const want = new Set(names);
  (pcRaw.warehouseOrders||warehouseOrders||[]).forEach(o=>{
    const s = String(o.section||"").trim(); if(!want.has(s)) return;
    (o.items||[]).forEach(it=>{ const c = pc86Find(it); if(c){ if(!m.has(s)) m.set(s,new Set()); m.get(s).add(String(c.id)); } });
  });
  return m;
}
function pcAdAnalyze(){
  if(!pcAdReady()) return;
  const items = pcRaw.warehouseItems||warehouseItems||[];
  if(!items.length){ showToast("لا توجد أصناف","error"); return; }
  const active = pcAd.prof.filter(p=>p.on && pcAdSplit(p.text).length);
  if(!active.length){ showToast("اكتب كلمات لقسم واحد على الأقل","error"); return; }
  const secs = active.map(p=>({name:p.sec, kw:pcAdSplit(p.text), role:p.role, linked:pcSecIds(p.sec,"raw")||new Set()}));
  const linkedAny = new Set(); (pcRaw.sectionItems||sectionItems||[]).forEach(r=>{ if(Array.isArray(r.raw)) r.raw.forEach(id=>linkedAny.add(String(id))); });
  const res = pcAdRun(items, secs, pcAdUsedMap(secs.map(s=>s.name)), linkedAny);
  pcAd.items = new Map(items.map(i=>[String(i.id), i]));
  pcAd.rows = new Map();
  res.props.forEach(p=>{
    const why = new Map(p.secs.map(x=>[x.sec, x.why]));
    pcAd.rows.set(p.id, {id:p.id, secs:new Set(p.secs.map(x=>x.sec)), primary:p.secs[0].sec, why, have:p.have, conf:p.conf, mixed:p.mixed, manual:false, excluded:false, done:false});
  });
  res.review.forEach(id=>pcAd.rows.set(id, {id, secs:new Set(), primary:"", why:new Map(), have:[], conf:"none", manual:false, excluded:false, done:false}));
  pcAd.stats = {total:res.total, already:res.already, high:res.props.filter(p=>p.conf==="high").length, med:res.props.filter(p=>p.conf==="med").length, review:res.review.length};
  pcAd.stage = "review"; pcAd.tab = ""; pcAd.q = ""; pcAd.lim = 60; pcAd.sel = new Set();
  pcAdDraw();
}
function pcAdTabs(){
  const cnt = new Map(); let shared = 0, review = 0, excl = 0;
  pcAd.rows.forEach(r=>{
    if(r.done) return;
    if(r.excluded){ excl++; return; }
    if(!r.secs.size){ review++; return; }
    r.secs.forEach(s=>cnt.set(s,(cnt.get(s)||0)+1));
    if(r.secs.size >= 3) shared++;
  });
  const order = pcAd.prof.map(p=>p.sec); [...cnt.keys()].forEach(s=>{ if(!order.includes(s)) order.push(s); });
  const tabs = order.filter(s=>cnt.has(s)).map(s=>({id:"s:"+s, label:s, n:cnt.get(s)}));
  tabs.push({id:"__shared", label:"مشترك", n:shared}, {id:"__review", label:"تحتاج مراجعة", n:review}, {id:"__excl", label:"مستثنى", n:excl});
  return tabs;
}
function pcAdRowsOf(tab){
  const q = (pcAd.q||"").trim().toLowerCase(), out = [];
  pcAd.rows.forEach(r=>{
    if(r.done) return;
    let ok;
    if(tab === "__excl") ok = r.excluded;
    else if(r.excluded) ok = false;
    else if(tab === "__review") ok = !r.secs.size;
    else if(tab === "__shared") ok = r.secs.size >= 3;
    else ok = r.secs.has(tab.slice(2));
    if(!ok) return;
    if(q){ const it = pcAd.items.get(r.id)||{}; if(pcMatchRank(q, itemDisplayName(it), [itemDisplayEn(it), itemCode(it)]) < 0) return; }
    out.push(r);
  });
  return out;
}
function pcAdPlanStats(mode){
  const plan = pcAdBuildPlan([...pcAd.rows.values()], mode, s=>pcSecIds(s,"raw")), ids = new Set(); let links = 0;
  plan.forEach(set=>{ links += set.size; set.forEach(i=>ids.add(i)); });
  return {items:ids.size, links};
}
function pcAdReviewHtml(){
  const st = pcAd.stats, tabs = pcAdTabs();
  if(!tabs.some(t=>t.id===pcAd.tab && t.n>0)) pcAd.tab = (tabs.find(t=>t.n>0)||tabs[0]).id;
  const hi = pcAdPlanStats("high"), all = pcAdPlanStats("all");
  return `<header class="pcad-head"><h2><i class="fa-solid fa-list-check"></i> مراجعة التوزيع</h2>
    <p>الخطوة ٢ من ٢: لا شيء مُطبَّق بعد. عدّل ما تريد ثم اعتمد. الاعتماد يضيف الربط فقط ولا يحذف أي ربط حالي.</p>
    <div class="pcad-stats"><span class="high">ثقة عالية <b>${st.high}</b></span><span class="med">متوسطة <b>${st.med}</b></span><span class="none">تحتاج مراجعة <b>${st.review}</b></span><span>مربوطة مسبقاً <b>${st.already}</b></span></div></header>
    <div class="pc60-chips pcad-tabs">${tabs.map(t=>`<button type="button" class="pc60-fchip ${pcAd.tab===t.id?"active":""}" data-t="${escapeHtml(t.id)}" onclick="pcAdTab(this.dataset.t)">${escapeHtml(t.label)} <em>${t.n}</em></button>`).join("")}</div>
    <div class="pcad-tools"><input class="pcad-q" placeholder="بحث داخل التبويب" value="${escapeHtml(pcAd.q)}" oninput="pcAd.q=this.value;pcAd.lim=60;pcAdDrawList()">
      <label class="pcad-all"><input type="checkbox" id="pcAdAll" onchange="pcAdSelAll(this.checked)"> تحديد الكل</label></div>
    <div id="pcAdBulk" class="pcad-bulk"></div>
    <div id="pcAdList"></div>
    <div class="pcad-foot sticky"><button class="btn btn-main" ${hi.items?"":"disabled"} onclick="pcAdApply('high')">اعتماد الثقة العالية فقط (${hi.items})</button>
      <button class="btn btn-light" ${all.items?"":"disabled"} onclick="pcAdApply('all')">اعتماد الكل (${all.items})</button>
      <button class="btn btn-light" onclick="pcAd.stage='profiles';pcAdDraw()">رجوع للتعريفات</button></div>`;
}
function pcAdDrawList(){
  const box = document.getElementById("pcAdList"); if(!box || !pcAd) return;
  const rows = pcAdRowsOf(pcAd.tab), tab = pcAd.tab;
  const bulk = document.getElementById("pcAdBulk");
  if(bulk) bulk.innerHTML = pcAd.sel.size ? `<b>${pcAd.sel.size} محدد</b><button class="mini-light" onclick="pcAdBulkAdd()">إضافة لقسم</button>${tab.startsWith("s:")?`<button class="mini-light" onclick="pcAdBulkRemove()">إزالة من هذا القسم</button>`:""}<button class="mini-light" onclick="pcAdBulkExcl()">${tab==="__excl"?"إرجاع":"استثناء"}</button><button class="mini-light" onclick="pcAd.sel.clear();pcAdDrawList()">إلغاء التحديد</button>` : "";
  if(!rows.length){ box.innerHTML = `<div class="placeholder">لا توجد أصناف في هذا التبويب</div>`; return; }
  box.innerHTML = `<div class="pc75-count">${rows.length} صنف</div>${rows.slice(0,pcAd.lim).map(r=>pcAdRowHtml(r, tab)).join("")}${rows.length>pcAd.lim?`<button type="button" class="pc60-more-btn" onclick="pcAd.lim+=60;pcAdDrawList()">عرض المزيد (${rows.length-pcAd.lim})</button>`:""}`;
}
function pcAdRowHtml(r, tab){
  const it = pcAd.items.get(r.id)||{}, sec = tab.startsWith("s:") ? tab.slice(2) : r.primary;
  const whyList = r.why.get(sec)||[];
  const conf = r.manual ? ["man","معدّل يدوياً"] : r.conf==="high" ? ["high","ثقة عالية"] : r.conf==="med" ? ["med","ثقة متوسطة"] : ["none","غير واضح"];
  const why = r.manual ? "" : whyList.length ? "السبب: "+whyList.join("، ")+(r.mixed?" · في الاسم كلمة قد تعني تغليفاً أو غذاءً (علبة، كيس، بوكس...)، تأكد منه":"") : (r.secs.size ? "" : "لا توجد كلمة واضحة تدل على قسم");
  const pk = [...r.secs].some(s=>(pcAd.prof.find(p=>p.sec===s)||{}).role==="pack") ? pcAdPackGroup((it.nameAr||it.name||"")+" "+(it.nameEn||"")) : "";
  const id = escapeHtml(r.id);
  return `<div class="pcad-row ${conf[0]}"><label class="pcad-chk"><input type="checkbox" data-id="${id}" ${pcAd.sel.has(r.id)?"checked":""} onchange="pcAdSel(this)"></label>
    <div class="pcad-main"><b>${escapeHtml(itemDisplayName(it))}</b>${pk?`<span class="pcad-pk">${escapeHtml(pk)}</span>`:""}<small>${escapeHtml([itemCode(it), itemDisplayEn(it)].filter(Boolean).join(" · "))}</small>
      <div class="pcad-secs">${[...r.secs].map(s=>`<button type="button" class="pcad-chip" data-id="${id}" data-s="${escapeHtml(s)}" title="إزالة" onclick="pcAdDrop(this)">${escapeHtml(s)} ×</button>`).join("")}<button type="button" class="pcad-add" data-id="${id}" onclick="pcAdAddSheet(this.dataset.id)">+ قسم</button></div>
      ${why?`<small class="pcad-why">${escapeHtml(why)}</small>`:""}${r.have&&r.have.length?`<small class="pcad-have">مربوط أيضاً: ${escapeHtml(r.have.join("، "))}</small>`:""}</div>
    <div class="pcad-side"><span class="pcad-conf ${conf[0]}">${conf[1]}</span><button type="button" class="mini-light" data-id="${id}" onclick="pcAdExcl(this.dataset.id)">${r.excluded?"إرجاع":"استثناء"}</button></div></div>`;
}
function pcAdTab(t){ pcAd.tab = t; pcAd.lim = 60; pcAd.sel = new Set(); pcAdDraw(true); }
function pcAdSel(el){ el.checked ? pcAd.sel.add(el.dataset.id) : pcAd.sel.delete(el.dataset.id); pcAdDrawList(); }
function pcAdSelAll(on){ pcAdRowsOf(pcAd.tab).forEach(r=>{ on ? pcAd.sel.add(r.id) : pcAd.sel.delete(r.id); }); pcAdDrawList(); }
function pcAdRefresh(){ pcAd.sel = new Set([...pcAd.sel].filter(id=>pcAdRowsOf(pcAd.tab).some(r=>r.id===id))); pcAdDraw(true); }
function pcAdDrop(el){ const r = pcAd.rows.get(el.dataset.id); if(!r) return; r.secs.delete(el.dataset.s); r.manual = true; pcAdRefresh(); }
function pcAdExcl(id){ const r = pcAd.rows.get(id); if(!r) return; r.excluded = !r.excluded; pcAd.sel.delete(id); pcAdRefresh(); }
async function pcAdAddSheet(id){
  const r = pcAd.rows.get(id); if(!r) return;
  const it = pcAd.items.get(id)||{};
  const v = await pcSheet({title:escapeHtml(itemDisplayName(it)), icon:"fa-layer-group", body:`<p class="pc85-hint">اختر كل الأقسام التي يخدمها هذا الصنف.</p>${pcItemSecChecks("pcAdRk",[...r.secs])}`,
    actions:[{label:"حفظ", kind:"btn-main", value:h=>new Set([...h.querySelectorAll(".pcAdRk:checked")].map(x=>x.value))},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return; r.secs = v; r.manual = true; r.excluded = false; pcAdRefresh();
}
async function pcAdBulkAdd(){
  if(!pcAd.sel.size) return;
  const v = await pcSheet({title:`إضافة ${pcAd.sel.size} صنف لقسم`, icon:"fa-layer-group", body:`<p class="pc85-hint">تُضاف الأقسام المختارة إلى كل الأصناف المحددة، دون حذف أقسامها الحالية.</p>${pcItemSecChecks("pcAdBk",[])}`,
    actions:[{label:"إضافة", kind:"btn-main", value:h=>[...h.querySelectorAll(".pcAdBk:checked")].map(x=>x.value)},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v || !v.length) return;
  pcAd.sel.forEach(id=>{ const r = pcAd.rows.get(id); if(r){ v.forEach(s=>r.secs.add(s)); r.manual = true; r.excluded = false; } });
  pcAd.sel = new Set(); pcAdRefresh();
}
function pcAdBulkRemove(){ const s = pcAd.tab.slice(2); pcAd.sel.forEach(id=>{ const r = pcAd.rows.get(id); if(r){ r.secs.delete(s); r.manual = true; } }); pcAd.sel = new Set(); pcAdRefresh(); }
function pcAdBulkExcl(){ const back = pcAd.tab === "__excl"; pcAd.sel.forEach(id=>{ const r = pcAd.rows.get(id); if(r) r.excluded = !back; }); pcAd.sel = new Set(); pcAdRefresh(); }
async function pcAdApply(mode){
  if(!pcAd || !pcAdReady()) return;
  const rows = [...pcAd.rows.values()], have = s=>pcSecIds(s,"raw");
  const plan = pcAdBuildPlan(rows, mode, have);
  if(!plan.size){ showToast("لا توجد أصناف جاهزة للاعتماد بهذا الخيار","error"); return; }
  const lines = [], empty = []; plan.forEach((ids,s)=>{ lines.push(`• ${s}: ${ids.size} صنف جديد`); if(!have(s)) empty.push(s); });
  let msg = `سيُضاف الربط التالي (إضافة فقط، ولا يُحذف أي ربط حالي):\n${lines.join("\n")}`;
  if(empty.length){
    const left = rows.filter(r=>!r.done && !r.excluded && !r.secs.size).length;
    msg += `\n\nتنبيه: قائمة ${empty.join("، ")} فارغة حالياً، أي أن القسم يرى كل الأصناف. بعد الاعتماد سيرى الأصناف المربوطة فقط${left ? `، والأصناف التي في «تحتاج مراجعة» (${left}) لن تظهر له حتى تُربط` : ""}.`;
  }
  if(!await pcConfirm(msg, {title:"اعتماد التوزيع", okText:"اعتماد"})) return;
  try{
    const at = Date.now(), by = pcStoreByName()||"", docs = [];
    plan.forEach((ids,s)=>{ const cur = have(s), merged = new Set(cur||[]); ids.forEach(i=>merged.add(i)); docs.push([s, {section:s, raw:[...merged], updatedAtMs:at, updatedBy:by, lastAuto:{at, added:[...ids], wasEmpty:!cur}}]); });
    await pcAdWrite(docs);
    rows.forEach(r=>{ if(pcAdEligible(r, mode)) r.done = true; });
    showToast(`تم ربط ${[...plan.values()].reduce((n,s)=>n+s.size,0)} ربطاً في ${plan.size} ${plan.size===1?"قسم":"أقسام"}`);
    pcAd.sel = new Set(); pcAdDraw(true);
  }catch(e){ console.error(e); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}
async function pcAdUndo(){
  const recs = pcAdUndoRecs();
  if(!recs.length){ showToast("لا يوجد توزيع سابق للتراجع عنه","error"); return; }
  const msg = `سيُزال ما أضافه آخر توزيع تلقائي فقط:\n${recs.map(r=>`• ${r.section||r.id}: ${r.lastAuto.added.length} صنف`).join("\n")}\n\nلا يُمس أي ربط أضفته يدوياً. وإذا صارت قائمة قسم فارغة فسيعود القسم لرؤية كل الأصناف.`;
  if(!await pcConfirm(msg, {title:"تراجع عن آخر توزيع", okText:"تراجع", danger:true})) return;
  try{
    const at = Date.now();
    await pcAdWrite(recs.map(r=>{ const rm = new Set(r.lastAuto.added.map(String)); return [r.section||r.id, {section:r.section||r.id, raw:(r.raw||[]).filter(id=>!rm.has(String(id))), updatedAtMs:at, lastAuto:null}]; }));
    showToast("تم التراجع عن آخر توزيع"); pcAdDraw(true);
  }catch(e){ console.error(e); showToast("تعذر التراجع، تحقق من الاتصال","error"); }
}

/* Items page: keep search text + scroll position when an item is opened and you come back, faster search. */
var pcWhKeep = null, pcWhTimer = null, pcSecMapCache = {};
function pcWhRemember(){
  try{ if(!document.getElementById("warehouseItemsContainer")) return; const el = document.getElementById("warehouseSearch"); pcWhKeep = {y:window.scrollY, q:el ? el.value : "", lim:pc75Lim.wh, at:Date.now()}; }catch(e){}
}
function pcWhRestore(){
  const k = pcWhKeep; if(!k) return; pcWhKeep = null;
  if(Date.now() - k.at > 30*60*1000) return;
  const el = document.getElementById("warehouseSearch"); if(el && k.q) el.value = k.q;
  if(k.lim > pc75Lim.wh) pc75Lim.wh = k.lim;
  drawWarehouseItems();
  const go = ()=>window.scrollTo(0,k.y); requestAnimationFrame(go); setTimeout(go,250); setTimeout(go,800);
}
function pcWhSearchSoon(){ clearTimeout(pcWhTimer); pcWhTimer = setTimeout(()=>{ pc75Lim.wh = 80; drawWarehouseItems(); }, 180); }
function pcItemSecMap(st){
  const a = pcRaw.sectionItems || sectionItems, b = pcRaw.chefSections || chefSections, c = pcSecMapCache[st];
  if(c && c.a === a && c.b === b) return c.m;
  const m = new Map();
  pcAllSectionNames().forEach(n=>{ const ids = pcSecIds(n, st); if(ids) ids.forEach(id=>{ (m.get(id) || m.set(id,[]).get(id)).push(n); }); });
  pcSecMapCache[st] = {a, b, m}; return m;
}
function pcWhSearch(q, list){
  if(!q) return list;
  const t = pcNorm(q), m = pcItemSecMap("raw"), scored = [];
  list.forEach(i=>{
    let r = pcMatchRank(q, itemDisplayName(i), [itemDisplayEn(i), itemCode(i), i.category, i.fg ? "منتج تام" : "", i.asRaw ? "خام لقسم آخر" : "", (m.get(String(i.id))||[]).join(" ")]);
    if(r < 0) return; if(t && pcNorm(itemCode(i)) === t) r = -1; scored.push([r, i]);
  });
  return scored.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
}

/* =========================== Branch location (geofence) =========================== *
 * Each branch may hold a point (geoLat/geoLng) and a radius in metres (geoRadius). When set:
 *  - attendance needs the device inside the radius of the EMPLOYEE'S OWN branch, for everyone (admins included);
 *  - stock issue and count need it inside the radius of the branch being worked on; a system admin is not restricted;
 *  - when the location cannot be read the action is refused.
 *  - warehouse orders only record where they were made.
 * Every check stores {lat,lng,acc,dist,inside} with the record for review. The phone's position is read by
 * the browser; no Google API key is used. GPS indoors is typically off by 10–50 m. */
var PC_GEO_DEF_RADIUS = 150;
function pcGeoBranch(id){ const b = pcBranches().find(x=>x.id===id); return b && isFinite(b.geoLat) && isFinite(b.geoLng) && b.geoLat !== null ? b : null; }
function pcGeoParse(t){
  t = String(t||"").trim();
  const pats = [/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/, /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|destination|center)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i, /^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/];
  for(const re of pats){
    const m = t.match(re);
    if(m){ const lat = Number(m[1]), lng = Number(m[2]); if(Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat || lng)) return {lat, lng}; }
  }
  return null;
}
function pcGeoDist(a, b){
  const R = 6371000, r = x=>x*Math.PI/180;
  const dLat = r(b.lat-a.lat), dLng = r(b.lng-a.lng);
  const h = Math.sin(dLat/2)**2 + Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dLng/2)**2;
  return Math.round(2*R*Math.asin(Math.sqrt(h)));
}
function pcGeoHere(timeout, maxAge){
  return new Promise((res, rej)=>{
    if(!navigator.geolocation) return rej({code:0});
    setTimeout(()=>rej({code:3}), 60000);                /* never hang, even if a permission prompt is left open */
    navigator.geolocation.getCurrentPosition(p=>res({lat:p.coords.latitude, lng:p.coords.longitude, acc:Math.round(p.coords.accuracy||0)}),
      e=>rej(e), {enableHighAccuracy:true, timeout:timeout||15000, maximumAge:maxAge ?? 0});
  });
}
function pcGeoErr(e){
  return e && e.code === 1 ? "اسمح للتطبيق بالوصول إلى موقعك من إعدادات المتصفح أو الجوال ثم حاول مرة أخرى"
    : e && e.code === 3 ? "تعذر تحديد موقعك في الوقت المحدد — تأكد من تشغيل الموقع (GPS) وحاول مرة أخرى"
    : "تعذر تحديد موقعك — تأكد من تشغيل الموقع (GPS)";
}
function pcGeoMapUrl(lat, lng){ return `https://www.google.com/maps?q=${lat},${lng}`; }
/* Check before an action. Returns the geo record to store, or null when the action must stop.
   mode "enforce": refuse outside the radius or without a location; "record": never refuse. */
async function pcGeoCheck(branchId, what, mode){
  const b = pcGeoBranch(branchId);
  if(!b) return {};
  const enforce = mode === "strict" || (mode !== "record" && !pcEmpIsAdmin());   /* attendance is strict for everyone */
  let pos;
  showToast("جاري تحديد موقعك…");
  try{ pos = await pcGeoHere(enforce ? 15000 : 8000, enforce ? 0 : 60000); }
  catch(e){
    if(!enforce) return {geo:{none:true, err:e && e.code || 0}};
    await pcSheet({title:"الموقع مطلوب", icon:"fa-location-crosshairs", body:`<p class="pc85-hint">${pcGeoErr(e)}.</p><p class="pc85-hint">${escapeHtml(what)} في ${escapeHtml(b.name||"")} يحتاج تحديد موقعك داخل الفرع.</p>`,
      actions:[{label:"حسنًا", kind:"btn-main", value:null}]});
    return null;
  }
  const radius = Number(b.geoRadius) || PC_GEO_DEF_RADIUS;
  const dist = pcGeoDist(pos, {lat:b.geoLat, lng:b.geoLng});
  const inside = dist <= radius;                           /* hard limit: no allowance for the phone's reported error */
  const geo = {lat:Math.round(pos.lat*1e6)/1e6, lng:Math.round(pos.lng*1e6)/1e6, acc:pos.acc, dist, inside, radius};
  if(!inside && enforce){
    await pcSheet({title:"خارج نطاق الفرع", icon:"fa-location-dot", body:`<p class="pc85-hint">موقعك يبعد <b>${dist.toLocaleString("en-US")} م</b> عن ${escapeHtml(b.name||"")} (المسموح ${radius} م، دقة الجوال ±${pos.acc} م).</p>
      <p class="pc85-hint">${escapeHtml(what)} متاح من داخل الفرع فقط.${pos.acc > radius ? ` دقة تحديد موقعك الآن ضعيفة (±${pos.acc} م).` : ""} إن كنت داخل الفرع، شغّل الموقع بدقة عالية، اقترب من الباب أو نافذة، انتظر نصف دقيقة وحاول مرة أخرى.</p>`,
      actions:[{label:"حسنًا", kind:"btn-main", value:null}]});
    return null;
  }
  return {geo};
}
function pcGeoTag(g){
  if(!g) return "";
  if(g.none) return `<em class="pc103-tag warn" title="لم يُحدد الموقع">📍 بدون موقع</em>`;
  return `<a class="pc103-tag ${g.inside?"ok":"bad"} pc114-tag" href="${pcGeoMapUrl(g.lat,g.lng)}" target="_blank" rel="noopener" title="دقة ±${g.acc} م">📍 ${g.inside?"":"خارج "}${Number(g.dist).toLocaleString("en-US")} م</a>`;
}
async function pcGeoUseHere(){
  const st = document.getElementById("pc94GeoSt");
  if(st) st.textContent = "جاري تحديد موقعك…";
  try{
    const p = await pcGeoHere(20000);
    document.getElementById("pc94Geo").value = `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`;
    if(st) st.textContent = `تم — دقة ±${p.acc} م${p.acc > 50 ? " (ضعيفة؛ يفضل الخروج لمكان مفتوح والمحاولة مرة أخرى)" : ""}`;
    pcGeoPreview();
  }catch(e){ if(st) st.textContent = pcGeoErr(e); }
}
function pcGeoPreview(){
  const v = document.getElementById("pc94Geo")?.value || "", st = document.getElementById("pc94GeoSt"), a = document.getElementById("pc94GeoLink");
  const p = pcGeoParse(v);
  if(a){ a.hidden = !p; if(p) a.href = pcGeoMapUrl(p.lat, p.lng); }
  if(st && v && !p && !/جاري/.test(st.textContent)) st.textContent = /goo\.gl|maps\.app/.test(v) ? "الرابط المختصر لا يحتوي على الإحداثيات — افتحه في المتصفح وانسخ الرابط الكامل، أو اضغط مطولًا على الموقع في خرائط جوجل وانسخ الإحداثيات" : "لم أتعرف على الإحداثيات";
  else if(st && p && !/تم/.test(st.textContent)) st.textContent = `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`;
}

/* =========================== Free-text notes in the reader's language =========================== *
 * Notes, reasons and chat messages are written by people in their own language. They are marked with
 * pcNoteHtml() and shown in the reader's language: a dictionary phrase is translated directly; other text
 * is translated by Google Cloud Translation when a key is set in settings (cached on the device), otherwise
 * a «Translate» button opens Google Translate. The original is always kept and shown under the translation. */
var PC_NOTE_BTN = {ar:"ترجم", en:"Translate", ur:"ترجمہ", bn:"অনুবাদ"};
var PC_NOTE_ORIG = {ar:"الأصل", en:"Original", ur:"اصل", bn:"মূল"};
var pcNoteCache = (function(){ try{ return JSON.parse(localStorage.getItem("pcNoteTr") || "{}") || {}; }catch(e){ return {}; } })();
var pcNoteQueue = new Map(), pcNoteTimer = null, pcNoteBusy = false, pcNoteOff = false;
function pcNoteHtml(t){
  t = String(t ?? "");
  if(!t.trim()) return escapeHtml(t);
  return `<span class="pcN" data-n="${escapeHtml(t)}">${escapeHtml(t)}</span>`;
}
function pcNoteLang(t){
  if(/[ঀ-৿]/.test(t)) return "bn";
  if(/[ٹڈڑںےۓھکگپچژ]/.test(t)) return "ur";
  if(/[؀-ۿ]/.test(t)) return "ar";
  if(/[a-z]/i.test(t)) return "en";
  return "";
}
function pcNoteKey(l, t){ return l + "|" + t; }
function pcNoteSave(){
  try{
    const k = Object.keys(pcNoteCache);
    if(k.length > 800) k.slice(0, k.length - 800).forEach(x=>delete pcNoteCache[x]);
    localStorage.setItem("pcNoteTr", JSON.stringify(pcNoteCache));
  }catch(e){}
}
function pcNoteRender(el){
  const o = el.dataset.n || "", L = pcLang, src = pcNoteLang(o);
  const state = L + "|" + (pcNoteCache[pcNoteKey(L, o)] ? "t" : "") + "|" + (pcNoteOff ? "x" : "");
  if(el.dataset.s === state) return;
  el.dataset.s = state;
  if(!src || src === L){ el.innerHTML = escapeHtml(o); return; }
  if(L !== "ar"){
    if(!pcTrRegex || pcTrSig !== pcTrDynSig()) pcTrBuild();
    const d = pcTrAll[o.trim()];
    if(d){ el.innerHTML = escapeHtml(d); return; }
  }
  const tr = pcNoteCache[pcNoteKey(L, o)];
  if(tr){ el.innerHTML = `<span class="pcN-t">${escapeHtml(tr)}</span><small class="pcN-o"><i class="fa-solid fa-language"></i> ${PC_NOTE_ORIG[L]}: ${escapeHtml(o)}</small>`; return; }
  const key = String(systemSettings.translateKey || "").trim();
  if(key && !pcNoteOff){
    el.innerHTML = `${escapeHtml(o)} <i class="fa-solid fa-language pcN-wait"></i>`;
    const q = pcNoteQueue.get(L) || new Set(); q.add(o); pcNoteQueue.set(L, q);
    clearTimeout(pcNoteTimer); pcNoteTimer = setTimeout(pcNoteFetch, 250);
    return;
  }
  const url = `https://translate.google.com/?sl=auto&tl=${L}&op=translate&text=${encodeURIComponent(o)}`;
  el.innerHTML = `${escapeHtml(o)} <a class="pcN-btn" href="${url}" target="_blank" rel="noopener" onclick="event.stopPropagation()"><i class="fa-solid fa-language"></i> ${PC_NOTE_BTN[L]}</a>`;
}
async function pcNoteFetch(){
  if(pcNoteBusy) return;
  const key = String(systemSettings.translateKey || "").trim();
  if(!key || pcNoteOff){ pcNoteQueue.clear(); pcNotesApply(); return; }
  pcNoteBusy = true;
  try{
    for(const [L, set] of [...pcNoteQueue.entries()]){
      pcNoteQueue.delete(L);
      const all = [...set].filter(t=>!pcNoteCache[pcNoteKey(L, t)]);
      for(let i = 0; i < all.length; i += 100){
        const q = all.slice(i, i + 100);
        const out = await pcNoteApi(q, L, pcNoteProv(), key, systemSettings.translateRegion);
        if(!out.ok){ console.warn("translate", out.status, out.msg); pcNoteOff = true; break; }
        out.texts.forEach((t, k)=>{ if(t) pcNoteCache[pcNoteKey(L, q[k])] = t; });
      }
    }
    pcNoteSave();
  }catch(err){ console.warn("translate", err); pcNoteOff = true; }
  pcNoteBusy = false;
  pcNotesApply();
}
function pcNotesApply(){ document.querySelectorAll(".pcN").forEach(pcNoteRender); }
(function(){
  let t = null;
  const go = ()=>{ t = null; pcNotesApply(); };
  const start = ()=>new MutationObserver(m=>{
    if(m.every(x=>x.target.closest && x.target.closest(".pcN"))) return;   /* our own updates */
    if(!t) t = setTimeout(go, 120);
  }).observe(document.body, {childList:true, subtree:true});
  if(document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();

/* Translation provider: Azure Translator (key + region) or Google Cloud Translation (key only).
 * Old settings that only have a Google key (AIza...) keep working as Google. */
function pcNoteProv(){
  const p = systemSettings.translateProvider;
  if(p === "azure" || p === "google") return p;
  return /^AIza/.test(String(systemSettings.translateKey || "")) ? "google" : "azure";
}
function pcNoteProvUi(){
  const w = document.getElementById("pcTrRegWrap"), p = document.getElementById("pcTrProv");
  if(w && p) w.hidden = p.value !== "azure";
}
async function pcNoteApi(texts, L, prov, key, region){
  try{
    if(prov === "google"){
      const r = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(key)}`, {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({q:texts, target:L, format:"text"})});
      const j = await r.json().catch(()=>({}));
      if(!r.ok) return {ok:false, status:r.status, msg:j.error?.message || ""};
      return {ok:true, texts:(j.data?.translations || []).map(t=>t && t.translatedText)};
    }
    const h = {"Content-Type":"application/json", "Ocp-Apim-Subscription-Key":key};
    const reg = String(region || "").trim().toLowerCase().replace(/\s+/g, "");
    if(reg && reg !== "global") h["Ocp-Apim-Subscription-Region"] = reg;
    const r = await fetch(`https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=${encodeURIComponent(L)}`, {
      method:"POST", headers:h, body:JSON.stringify(texts.map(t=>({Text:t})))});
    const j = await r.json().catch(()=>({}));
    if(!r.ok) return {ok:false, status:r.status, msg:j.error?.message || ""};
    return {ok:true, texts:(Array.isArray(j) ? j : []).map(x=>x && x.translations && x.translations[0] && x.translations[0].text)};
  }catch(err){ return {ok:false, status:0, msg:String(err && err.message || err)}; }
}
async function pcNoteKeySave(){
  const v = (document.getElementById("pcTrKey")?.value || "").trim();
  const prov = document.getElementById("pcTrProv")?.value || "azure";
  const reg = (document.getElementById("pcTrReg")?.value || "").trim().toLowerCase().replace(/\s+/g, "");
  const {db,doc,setDoc} = window.firebaseDB;
  try{
    await setDoc(doc(db,"settings","system"), {translateKey:v, translateProvider:prov, translateRegion:reg}, {merge:true});
    Object.assign(systemSettings, {translateKey:v, translateProvider:prov, translateRegion:reg}); pcNoteOff = false;
    showToast(v ? "تم حفظ مفتاح الترجمة" : "تم إيقاف الترجمة التلقائية");
    pcNotesApply();
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}
async function pcNoteKeyTest(){
  const v = (document.getElementById("pcTrKey")?.value || "").trim();
  const prov = document.getElementById("pcTrProv")?.value || "azure";
  const reg = document.getElementById("pcTrReg")?.value || "";
  if(!v){ showToast("اكتب المفتاح أولًا","error"); return; }
  if(prov === "azure" && !reg.trim()){ showToast("اكتب المنطقة (Location) كما تظهر في Azure","error"); return; }
  const out = await pcNoteApi(["الطلب ناقص كيلو بصل"], "bn", prov, v, reg);
  if(out.ok) showToast(`المفتاح يعمل: ${out.texts[0] || ""}`);
  else if(out.status === 0) showToast("تعذر الاتصال بخدمة الترجمة","error");
  else showToast(`المفتاح لا يعمل (${out.status}) ${out.msg}`, "error");
}

/* =========================== Permissions =========================== *
 * Each employee file holds a list of permission keys (perms) and the template it started from (permTpl).
 * A system admin has everything. Permissions are granted and changed only by a system admin (or, while
 * the fixed passwords are still in use, by whoever opened the settings with the admin password).
 * Accounting opens by permission only. Settings, admin and warehouse still accept their fixed passwords
 * for people without an account, until every user has one. */
var PC_PERMS = [
  {k:"br", name:"الفروع", ico:"fa-building", parts:[
    ["br.open","دخول الفروع والأقسام وعرض الأرصدة والحركات"],
    ["br.all","كل الفروع (بدونها: فرعه فقط)"],
    ["br.issue","الصرف من مستودعات الأقسام"],
    ["br.count","الجرد"],
    ["br.order","طلب جديد من المستودع"],
    ["br.att","حضور وانصراف موظفي الفرع"]]},
  {k:"wh", name:"المستودع", ico:"fa-boxes-stacked", parts:[
    ["wh.open","دخول المستودع: استلام الطلبات وتجهيزها وتسليمها"]]},
  {k:"adm", name:"الإدارة", ico:"fa-shield-halved", parts:[
    ["adm.open","لوحة الإدارة والتقارير"]]},
  {k:"set", name:"الإعدادات", ico:"fa-gear", parts:[
    ["set.branches","الفروع"],["set.sections","الأقسام"],["set.secItems","أصناف الأقسام"],["set.internal","الصرف الداخلي"],
    ["set.cleaning","مهام النظافة"],["set.operations","مهام التشغيل"],["set.warehouse","أصناف المستودع"],["set.menu","المنيو والإنتاج"],
    ["set.excel","استيراد وتصدير Excel"],["set.home","الرسالة الجماعية والسلايدر"],["set.about","حول البرنامج"]]},
  {k:"hr", name:"الموارد البشرية", ico:"fa-id-card", parts:[
    ["set.hrEmp","الموظفون: عرض الملفات وتعديلها"],["set.hrAtt","الحضور"],["set.hrLeave","الطلبات والإجازات (اعتماد الموارد البشرية)"],["set.hrDocs","المستندات"]]},
  {k:"acc", name:"المحاسبة", ico:"fa-calculator", parts:[
    ["acc.sum","الملخص"],
    ["acc.sup","الموردين: عرض الأرصدة وكشوف الحساب"],
    ["acc.supEdit","إضافة الموردين وتعديل بياناتهم"],
    ["acc.bill","تسجيل فواتير المشتريات"],
    ["acc.pay","تسجيل السداد للموردين"],
    ["acc.vouchers","سندات الصرف: عرض وطباعة"],
    ["acc.expense","تسجيل المصروفات العامة"],
    ["acc.accounts","شجرة الحسابات: عرض الأرصدة"],
    ["acc.accountsEdit","إضافة حسابات وتعديلها"],
    ["acc.credit","تسجيل المرتجعات والإشعارات الدائنة"],
    ["acc.sales","المبيعات: عرض"],
    ["acc.salesAdd","تسجيل المبيعات اليومية"],
    ["acc.void","إلغاء القيود"],
    ["acc.export","تصدير Excel"]]}
];
var PC_PERM_ALL = PC_PERMS.flatMap(g=>g.parts.map(p=>p[0]));
var PC_PERM_ACC = PC_PERMS.find(g=>g.k==="acc").parts.map(p=>p[0]);
var PC_PERM_TPL = [
  ["custom","مخصص",[]],
  ["accHead","رئيس حسابات", PC_PERM_ACC],
  ["accSup","محاسب موردين",["acc.sum","acc.sup","acc.supEdit","acc.bill","acc.pay","acc.credit","acc.export"]],
  ["accSales","محاسب مبيعات",["acc.sum","acc.sales","acc.salesAdd","acc.export"]],
  ["wh","أمين مستودع",["wh.open","br.open","br.all","br.issue","br.count","set.warehouse","set.secItems"]],
  ["brSup","مشرف فرع",["br.open","br.issue","br.count","br.order","br.att"]],
  ["hr","موارد بشرية",["set.hrEmp","set.hrAtt","set.hrLeave","set.hrDocs","br.att"]],
  ["ops","مدير تشغيل",["adm.open","wh.open","br.open","br.all","br.issue","br.count","br.order","br.att","set.sections","set.secItems","set.internal","set.cleaning","set.operations","set.warehouse","set.menu"]]
];
function pcPermsOf(e){
  if(!e) return [];
  if(Array.isArray(e.perms)) return e.perms.filter(k=>PC_PERM_ALL.includes(k));
  if(pcIsWhStaff(e)) return PC_PERM_TPL.find(t=>t[0]==="wh")[2].slice();   /* warehouse staff: storekeeper by default */
  return e.isAccountant ? PC_PERM_ACC.slice() : [];   /* files saved before the permission list */
}
/* Warehouse staff by job or department, used as the default when no permissions were saved for them. */
function pcIsWhStaff(e){
  const t = v=>String(v||"").trim();
  return t(e.role)==="مستودع" || t(e.section)==="المستودع" || t(e.department)==="المستودع";
}
function pcPermTplOf(e){ return e.permTpl || (!Array.isArray(e.perms) && pcIsWhStaff(e) ? "wh" : "custom"); }
function pcPermTplName(e){
  const t = PC_PERM_TPL.find(x=>x[0]===pcPermTplOf(e));
  return t && t[0] !== "custom" ? t[1] : "صلاحيات مخصصة";
}
function pcPermSummary(e){
  if(e.isAdmin) return "مدير النظام — كل الصلاحيات";
  const p = pcPermsOf(e);
  if(!p.length) return e.section ? `قسمه فقط (${e.section})` : "لا توجد";
  const groups = PC_PERMS.filter(g=>g.parts.some(x=>p.includes(x[0]))).map(g=>g.name);
  return `${pcPermTplName(e)} — ${groups.join("، ")} (${p.length})`;
}
/* Does the signed-in account have this permission? Without an account (fixed-password use) this is false. */
function pcCan(k){
  const e = pcEmpCurrent();
  if(!e) return false;
  return !!e.isAdmin || pcPermsOf(e).includes(k);
}
function pcCanAny(prefix){
  const e = pcEmpCurrent();
  if(!e) return false;
  return !!e.isAdmin || pcPermsOf(e).some(k=>k.startsWith(prefix));
}
/* A signed-in employee who is not an admin. */
function pcEmpUser(){ const e = pcEmpCurrent(); return e && !e.isAdmin ? e : null; }
/* Who may change permissions: a signed-in system admin, or (temporarily) someone working without an account
   through the fixed settings password. */
function pcPermEditor(){ return pcEmpIsAdmin() || !pcEmpSessionRaw(); }

async function pcPermEdit(id){
  if(!pcPermEditor()){ showToast("تعديل الصلاحيات لمدير النظام فقط","error"); return; }
  const e = pcHrEmp(id); if(!e) return;
  const cur = pcPermsOf(e);
  const v = await pcSheet({title:`صلاحيات ${e.name}`, icon:"fa-key", body:`
    ${e.odooEmployeeId && (e.pwHash||e.pinHash) ? "" : `<p class="pc106-note"><b>تنبيه:</b> الموظف ليس له حساب دخول بعد. حدّد له رقمًا وظيفيًا ورقمًا سريًا من ملفه حتى تعمل صلاحياته.</p>`}
    <label class="pc110-adm"><input type="checkbox" id="pmAdmin" ${e.isAdmin?"checked":""} onchange="pcPermAdminToggle()">
      <span><b>مدير النظام</b><small>كل الصلاحيات، ومنح الصلاحيات وسحبها، وكلمات المرور.</small></span></label>
    <div id="pmBody" ${e.isAdmin?"hidden":""}>
      <label class="pc94-lb">القالب</label>
      <select id="pmTpl" class="pc93-name" onchange="pcPermApplyTpl()">${PC_PERM_TPL.map(t=>`<option value="${t[0]}" ${t[0]===pcPermTplOf(e)?"selected":""}>${t[1]}</option>`).join("")}</select>
      <p class="pc85-hint">اختر قالبًا ثم عدّل عليه. أي تعديل يدوي يحوّل القالب إلى «مخصص».${e.section ? ` قسمه (${escapeHtml(e.section)}) مفتوح له دائمًا.` : ""}</p>
      ${PC_PERMS.map(g=>`<fieldset class="pc113-g">
        <legend><i class="fa-solid ${g.ico}"></i> ${g.name}
          <button type="button" onclick="pcPermGroup(this,true)">الكل</button><button type="button" onclick="pcPermGroup(this,false)">لا شيء</button></legend>
        ${g.parts.map(p=>`<label><input type="checkbox" class="pmK" value="${p[0]}" ${cur.includes(p[0])?"checked":""} onchange="pcPermManual()"><span>${p[1]}</span></label>`).join("")}
      </fieldset>`).join("")}
    </div>`,
    actions:[{label:"حفظ الصلاحيات", kind:"btn-main", value:h=>({admin:h.querySelector("#pmAdmin").checked, tpl:h.querySelector("#pmTpl").value,
      perms:[...h.querySelectorAll(".pmK:checked")].map(x=>x.value)})},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(v.admin && !(e.odooEmployeeId && (e.pwHash||e.pinHash))){ showToast("مدير النظام يحتاج رقمًا وظيفيًا ورقمًا سريًا — حدّدهما من ملفه أولًا","error"); return; }
  if(e.isAdmin && !v.admin && !pcHrEmps().some(x=>x.id!==id && x.isAdmin && pcHrActive(x))){ showToast("لا يمكن سحب الصلاحية من آخر مدير نظام","error"); return; }
  if(!!e.isAdmin !== v.admin && !(await pcConfirm(v.admin ? `منح ${e.name} صلاحية مدير النظام (تحكم كامل في كل شيء)؟` : `سحب صلاحية مدير النظام من ${e.name}؟`,{title:"صلاحية مدير النظام", okText:"تأكيد"}))) return;
  const before = new Set(cur), after = new Set(v.perms);
  const add = v.perms.filter(k=>!before.has(k)).length, rem = cur.filter(k=>!after.has(k)).length;
  try{
    const {db,doc,updateDoc} = window.firebaseDB;
    await updateDoc(doc(db,"hr_employees",id), {isAdmin:v.admin, perms:v.admin ? [] : v.perms, permTpl:v.admin ? "" : v.tpl, isAccountant:false,
      permsAtMs:Date.now(), permsBy:pcStoreByName() || "كلمة مرور الإعدادات"});
    showToast(v.admin ? `${e.name}: مدير النظام` : `تم حفظ صلاحيات ${e.name} (+${add} / −${rem})`);
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}
function pcPermAdminToggle(){ const b = document.getElementById("pmBody"); if(b) b.hidden = document.getElementById("pmAdmin").checked; }
function pcPermApplyTpl(){
  const t = PC_PERM_TPL.find(x=>x[0]===document.getElementById("pmTpl").value);
  if(!t || t[0] === "custom") return;
  document.querySelectorAll(".pmK").forEach(c=>{ c.checked = t[2].includes(c.value); });
}
function pcPermManual(){
  const sel = document.getElementById("pmTpl"); if(!sel) return;
  const t = PC_PERM_TPL.find(x=>x[0]===sel.value);
  if(!t || t[0] === "custom") return;
  const on = [...document.querySelectorAll(".pmK:checked")].map(x=>x.value).sort().join();
  if(on !== t[2].slice().sort().join()) sel.value = "custom";
}
function pcPermGroup(btn, on){
  btn.closest("fieldset").querySelectorAll(".pmK").forEach(c=>{ c.checked = on; });
  pcPermManual();
}

/* Home for a signed-in employee with permissions beyond their own section. */
function pcEmpDoors(e){
  const d = [];
  if(e.section) d.push(["fa-user","pc94-g", e.section, "قسمي: الحضور والأرصدة والطلبات", "pcEmpOwn()"]);
  if(pcCan("br.open")) d.push(["fa-building","pc94-g","الفروع", pcCan("br.all") ? "جميع الفروع" : pcBranchName(pcBranchOf(e)), "pcEmpBranches()"]);
  if(pcCan("wh.open")) d.push(["fa-boxes-stacked","pc94-w","المستودع","استقبال الطلبات وتسليمها","pc22OpenWarehousePremium()"]);
  if(pcCan("adm.open")) d.push(["fa-shield-halved","pc94-o","الإدارة","لوحة الإدارة والتقارير","pc21OpenAdmin()"]);
  const all = !!e.isAdmin;
  if(pcCanAny("set.")) d.push(["fa-gear","pc94-s","الإعدادات", all ? "كل إعدادات النظام والموارد البشرية والصلاحيات" : "حسب صلاحياتك","renderSettingsOverview()"]);
  if(pcCanAny("acc.")) d.push(["fa-calculator","pc94-a","المحاسبة", all ? "الموردين وحساباتهم والمبيعات" : "حسب صلاحياتك","renderAccounting()"]);
  return d;
}
function pcEmpGateway(e){
  pcEmpOwnView = false;
  pcSetScope("all"); currentBackFn = "pcEmpHome()"; currentChef = null;
  currentBranch = pcBranchOf(e);
  const doors = pcEmpDoors(e);
  app.innerHTML = `
    <main class="app pc94-gate">
      <div class="pc94-brand">${pc50Logo()}<b>${escapeHtml(e.name)}</b><span>${e.isAdmin ? "مدير النظام" : escapeHtml(e.role||"")} · ${escapeHtml(pcBranchName(pcBranchOf(e)))}</span></div>
      <section class="pc115-me">${pcEmpTopHtml(e)}</section>
      <section class="pc94-doors">
        ${doors.map(d=>`
          <button type="button" class="pc94-door" onclick="${d[4]}">
            <span class="pc94-ic ${d[1]}"><i class="fa-solid ${d[0]}"></i></span>
            <span class="pc94-txt"><b>${escapeHtml(d[2])}</b><small>${escapeHtml(d[3])}</small></span>
            <i class="fa-solid fa-chevron-left pc94-chev"></i>
          </button>`).join("")}
      </section>
      <div class="pc94-foot"><button type="button" class="btn btn-light" onclick="pcEmpLogout()"><i class="fa-solid fa-right-from-bracket"></i> تسجيل الخروج</button></div>
    </main>`;
}
function pcEmpOwn(){ pcEmpOwnView = true; pcEmpHome(); }
function pcEmpBranches(){
  const e = pcEmpUser(); if(!e) return renderBranches();
  if(pcCan("br.all")) return pcEmpOrig.renderBranches();
  currentBranch = pcBranchOf(e); pcSetScope(currentBranch);
  return pcEmpOrig.renderHome();
}
/* Store actions in a section: always allowed in the employee's own section; elsewhere by permission. */
function pcStoreCan(a){ return !pcEmpSessionRaw() || pcEmpIsAdmin() || !!pcEmpLocked() || pcCan("br."+a); }
function pcSetCan(tab){
  if(tab === "hrPayroll") return pcSetCan("hrEmp") && pcSetCan("hrAtt");
  if(tab === "chefs") tab = "hrEmp";
  if(tab === "hrReport") tab = "hrAtt";
  if(tab === "overview") return true;
  if(!pcEmpSessionRaw() || pcEmpIsAdmin()) return true;
  if(tab === "passwords") return false;
  return pcCan("set."+tab);
}

/* =========================== Accounting: suppliers, their accounts, sales =========================== *
 * Records are kept in the site (acc_suppliers, acc_supplier_tx, acc_sales). Nothing is ever deleted:
 * a wrong entry is cancelled with a reason and stays visible, struck through, for the audit trail.
 * Supplier balance (payable) = opening + bills − payments − credit notes. Aging allocates payments
 * and credit notes to the oldest open amounts first (FIFO) and ages what is left by due date.
 * Access: system admin, employees with the accounting permission, or the admin password. */
var accSuppliers = [], accSupplierTx = [], accSales = [], accExpenses = [];
var pcAcc = {tab:"", q:"", sup:null, month:"", branch:""};
var PC_ACC_CHANNELS = ["نقاط البيع","تطبيقات التوصيل","الاشتراكات","الطلبات أونلاين","أخرى"];
var PC_ACC_METHODS = ["نقدي","تحويل بنكي","شيك","أخرى"];
var PC_VAT = 0.15;

function accList(k, fb){ const r = pcRaw && pcRaw[k]; return Array.isArray(r) ? r : (fb || []); }
function accR(n){ return Math.round((Number(n)||0)*100)/100; }
function accTxt(n){ return accR(n).toLocaleString("en-US",{minimumFractionDigits:2, maximumFractionDigits:2}); }
function accFmt(n){ return `<span class="pc112-n">${accTxt(n)}</span>`; }
function accNum(v){ const s = String(v ?? "").replace(/,/g,"").trim(); if(s === "") return NaN; const n = Number(s); return isFinite(n) ? n : NaN; }
function accCan(k){ return pcCan("acc."+k) || (k === "vouchers" && (pcCan("acc.pay") || pcCan("acc.expense"))); }
function accCanOpen(){ return pcCanAny("acc."); }
var PC_ACC_TABS = [["sum","الملخص","fa-chart-pie"],["sup","الموردين","fa-truck-field"],["sales","المبيعات","fa-cash-register"],["vouchers","سندات الصرف","fa-money-bill-transfer"],["accounts","شجرة الحسابات","fa-sitemap"]];
function accBranchOptions(sel, withGeneral){
  return `${withGeneral ? `<option value="" ${!sel?"selected":""}>عام / الإدارة</option>` : ""}${pcActiveBranches().map(b=>`<option value="${escapeHtml(b.id)}" ${b.id===sel?"selected":""}>${escapeHtml(b.name||"")}</option>`).join("")}`;
}
function accBranchLabel(id){ return id ? pcBranchName(id) : "عام / الإدارة"; }
function accVatValid(v){ return /^3\d{13}3$/.test(String(v||"")); }

function renderAccountingGate(){
  if(accCanOpen()) return renderAccounting();
  const signed = !!pcEmpCurrent();
  pageLayout("المحاسبة", `
    ${pc60Bar({title:"المحاسبة", sub:"بالصلاحية فقط", back:"renderGateway()"})}
    <section class="pc60-page has-bar"><div class="pc100-intro">
      <span class="pc100-intro-ic"><i class="fa-solid fa-lock"></i></span>
      <b>${signed ? "ليس لديك صلاحية المحاسبة" : "المحاسبة تفتح بحساب له صلاحية"}</b>
      <p>${signed ? "اطلب من مدير النظام منحك الصلاحية من ملفك في الموارد البشرية." : "سجّل الدخول برقمك الوظيفي ورقمك السري."}</p>
      ${signed ? "" : `<button type="button" class="btn btn-main" onclick="pcEmpOrig.renderEmpLogin()">تسجيل الدخول</button>`}
    </div></section>`, "renderGateway()");
}

function renderAccounting(tab){
  if(!accCanOpen()) return renderAccountingGate();
  const tabs = PC_ACC_TABS.filter(t=>accCan(t[0]));
  if(tab){ pcAcc.tab = tab; pcAcc.sup = null; }
  if(!tabs.some(t=>t[0]===pcAcc.tab)){ pcAcc.tab = tabs[0] ? tabs[0][0] : ""; pcAcc.sup = null; }
  if(!pcAcc.month) pcAcc.month = pcHrToday().slice(0,7);
  const me = pcEmpUser();
  const solo = me && pcEmpDoors(me).length === 1;
  const back = "renderGateway()";
  pageLayout("المحاسبة", `
    ${pc60Bar({title:"المحاسبة", sub:me ? `${me.name} · ${pcPermTplName(me)}` : "الموردين وحساباتهم والمبيعات", back,
      trailing: solo ? `<button type="button" class="pc60-back" onclick="pcEmpLogout()" aria-label="تسجيل الخروج"><i class="fa-solid fa-right-from-bracket"></i></button>` : ""})}
    <section class="pc60-page has-bar pc112-page">
      <div class="pc112-tabs" role="tablist" style="grid-template-columns:repeat(${Math.max(tabs.length,1)},1fr)" ${tabs.length<2?"hidden":""}>${tabs.map(t=>
        `<button type="button" role="tab" class="${pcAcc.tab===t[0]?"active":""}" onclick="renderAccounting('${t[0]}')"><i class="fa-solid ${t[2]}"></i> ${t[1]}</button>`).join("")}</div>
      <div id="pcAccBox"></div>
    </section>`, back);
  pcAccDraw(true);
}
function pcAccDraw(force){
  const box = document.getElementById("pcAccBox");
  if(!box) return;
  const a = document.activeElement;
  if(!force && a && box.contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;   /* never wipe what the user is typing */
  const y = window.scrollY;
  if(!accCanOpen()){ box.innerHTML = ""; return renderAccountingGate(); }
  box.innerHTML = pcAcc.tab === "accounts" ? accChartHtml() : pcAcc.tab === "vouchers" ? accVoucherHtml() : pcAcc.tab === "sup" ? (pcAcc.sup ? accSupPageHtml(pcAcc.sup) : accSupListHtml())
                : pcAcc.tab === "sales" ? accSalesHtml() : pcAcc.tab === "sum" ? accSumHtml() : "";
  if(!force) window.scrollTo(0, y);
}

/* ----- supplier state: balance, FIFO aging ----- */
function accSupTx(id){
  return accList("accSupplierTx", accSupplierTx).filter(t=>t.supplierId===id)
    .sort((a,b)=>String(a.date).localeCompare(String(b.date)) || (a.createdAtMs||0)-(b.createdAtMs||0));
}
function accSupState(s){
  const tx = accSupTx(s.id).filter(t=>!t.voided);
  const open = [];
  if(accR(s.opening)) open.push({due:s.openingDate || "", left:accR(s.opening)});
  let paid = 0;
  tx.forEach(t=>{ if(t.type === "bill") open.push({due:t.due || t.date, left:accR(t.amount)}); else paid = accR(paid + accR(t.amount)); });
  for(const o of open){ if(paid <= 0) break; const k = Math.min(o.left, paid); o.left = accR(o.left - k); paid = accR(paid - k); }
  const today = pcHrToday();
  const ag = {cur:0, d30:0, d60:0, d90:0, over:0};
  open.forEach(o=>{
    if(o.left <= 0) return;
    const late = o.due ? pcHrDaysBetween(o.due, today) - 1 : 0;
    const k = late <= 0 ? "cur" : late <= 30 ? "d30" : late <= 60 ? "d60" : late <= 90 ? "d90" : "over";
    ag[k] = accR(ag[k] + o.left);
  });
  const balance = accR(open.reduce((x,o)=>x + o.left, 0) - paid);
  return {balance, aging:ag, overdue:accR(ag.d30 + ag.d60 + ag.d90 + ag.over), advance:paid};
}

/* ----- summary ----- */
function accSumHtml(){
  const sups = accList("accSuppliers", accSuppliers).filter(s=>!s.inactive);
  const st = sups.map(s=>({s, ...accSupState(s)}));
  const pay = accR(st.reduce((a,x)=>a + Math.max(0, x.balance), 0));
  const over = accR(st.reduce((a,x)=>a + x.overdue, 0));
  const m = pcAcc.month;
  const sales = accList("accSales", accSales).filter(x=>!x.voided && String(x.date).startsWith(m));
  const expenses = accList("accExpenses", accExpenses).filter(x=>!x.voided && String(x.date).startsWith(m));
  const tot = accR(sales.reduce((a,x)=>a + accR(x.total), 0)), net = accR(sales.reduce((a,x)=>a + accR(x.net), 0));
  const byB = {}; sales.forEach(x=>{ const k = accBranchLabel(x.branchId); byB[k] = accR((byB[k]||0) + accR(x.total)); });
  const top = st.filter(x=>x.balance > 0).sort((a,b)=>b.balance - a.balance).slice(0,6);
  if(!sups.length && !accList("accSales", accSales).length && !expenses.length) return `
    <div class="pc100-intro">
      <span class="pc100-intro-ic"><i class="fa-solid fa-calculator"></i></span>
      <b>قسم المحاسبة جاهز ولا توجد بيانات بعد</b>
      <p>ابدأ بإضافة الموردين وأرصدتهم الافتتاحية، ثم سجّل فواتير المشتريات والسداد، ومبيعات كل يوم لكل فرع.</p>
      <div class="pc112-acts">${accCan("supEdit") && accCan("sup") ? `<button type="button" class="btn btn-main" onclick="renderAccounting('sup');accSupEdit()">إضافة مورد</button>` : ""}
        ${accCan("salesAdd") && accCan("sales") ? `<button type="button" class="btn btn-light" onclick="renderAccounting('sales');accSaleEdit()">تسجيل مبيعات يوم</button>` : ""}</div>
    </div>`;
  return `
    <div class="pc112-kpis">
      <div><span>مستحق للموردين</span><b>${accFmt(pay)}</b><small>${st.filter(x=>x.balance>0).length} مورد برصيد</small></div>
      <div class="${over>0?"bad":""}"><span>متأخر عن الاستحقاق</span><b>${accFmt(over)}</b><small>${st.filter(x=>x.overdue>0).length} مورد</small></div>
      <div><span>مبيعات ${escapeHtml(m)} (شامل الضريبة)</span><b>${accFmt(tot)}</b><small>قبل الضريبة ${accTxt(net)}</small></div>
      <div><span>المصروفات العامة ${escapeHtml(m)}</span><b>${accFmt(expenses.reduce((n,x)=>n+Number(x.amount||0),0))}</b><small>${expenses.length} سند صرف</small></div>
    </div>
    <label class="pc112-month">الشهر <input type="month" value="${escapeHtml(m)}" onchange="pcAcc.month=this.value||pcAcc.month;pcAccDraw(true)"></label>
    <div class="pc112-two">
      <div class="pc112-card"><h3>أعلى أرصدة الموردين</h3>${top.length ? top.map(x=>`<button type="button" class="pc112-line" data-id="${escapeHtml(x.s.id)}" ${accCan("sup") ? `onclick="pcAcc.tab='sup';pcAcc.sup=this.dataset.id;renderAccounting()"` : "disabled"}>
        <span>${escapeHtml(x.s.name)}</span><b>${accFmt(x.balance)}</b></button>`).join("") : `<p class="pc85-hint">لا توجد أرصدة مستحقة</p>`}</div>
      <div class="pc112-card"><h3>المبيعات حسب الفرع — ${escapeHtml(m)}</h3>${Object.keys(byB).length ? Object.entries(byB).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="pc112-line"><span>${escapeHtml(k)}</span><b>${accFmt(v)}</b></div>`).join("") : `<p class="pc85-hint">لا توجد مبيعات مسجلة لهذا الشهر</p>`}</div>
    </div>`;
}

/* ----- suppliers list ----- */
function accSupListHtml(){
  return `<div class="pc112-bar">
      <label class="pc60-search"><i class="fa-solid fa-magnifying-glass"></i><input id="accQ" type="search" placeholder="ابحث بالاسم أو الرقم الضريبي أو الكود" value="${escapeHtml(pcAcc.q)}" oninput="pcAcc.q=this.value;accSupRows()" autocomplete="off"></label>
      ${accCan("supEdit") ? `<button type="button" class="btn btn-main" onclick="accSupEdit()"><i class="fa-solid fa-plus"></i> مورد جديد</button>` : ""}
      ${accCan("export") ? `<button type="button" class="btn btn-light" onclick="accExportSuppliers()"><i class="fa-solid fa-file-excel"></i> Excel</button>` : ""}
    </div><div id="accSupRows">${accSupRowsHtml()}</div>`;
}
function accSupRows(){ const el = document.getElementById("accSupRows"); if(el) el.innerHTML = accSupRowsHtml(); }
function accSupRowsHtml(){
  const q = pcAcc.q.trim().toLowerCase();
  const list = accList("accSuppliers", accSuppliers).filter(s=>!q || [s.name, s.vat, s.code, s.phone].some(v=>String(v||"").toLowerCase().includes(q)))
    .map(s=>({s, ...accSupState(s)})).sort((a,b)=>(!!a.s.inactive - !!b.s.inactive) || (b.balance - a.balance) || String(a.s.name).localeCompare(String(b.s.name),"ar"));
  if(!list.length) return pc60Empty("fa-truck-field", q ? "لا يوجد مورد مطابق" : "لا يوجد موردون بعد — أضف أول مورد");
  return `<div class="pc112-list">${list.map(x=>`<button type="button" class="pc112-row ${x.s.inactive?"off":""}" data-id="${escapeHtml(x.s.id)}" onclick="pcAcc.sup=this.dataset.id;pcAccDraw(true);window.scrollTo(0,0)">
      <span><b>${escapeHtml(x.s.name)}</b><small>${x.s.code?`${escapeHtml(x.s.code)} · `:""}${x.s.vat?`ض.ق.م ${escapeHtml(x.s.vat)}`:"بدون رقم ضريبي"}${x.s.terms?` · ${Number(x.s.terms)} يوم`:""}${x.s.inactive?" · موقوف":""}</small></span>
      <span class="pc112-amt"><b>${accFmt(x.balance)}</b>${x.overdue>0?`<em class="pc103-tag bad">متأخر ${accTxt(x.overdue)}</em>`:""}${x.balance<0?`<em class="pc103-tag info">دفعة مقدمة</em>`:""}</span>
    </button>`).join("")}</div>`;
}

/* ----- supplier page: statement + aging ----- */
function accSupPageHtml(id){
  const s = accList("accSuppliers", accSuppliers).find(x=>x.id===id);
  if(!s) return `<button type="button" class="pc112-backlink" onclick="pcAcc.sup=null;pcAccDraw(true)"><i class="fa-solid fa-arrow-right"></i> كل الموردين</button><p class="pc85-hint">جاري التحميل…</p>`;   /* a just-added supplier may not have arrived from the listener yet */
  const st = accSupState(s);
  const rows = accStatement(s);
  const T = {bill:"فاتورة مشتريات", payment:"سداد", credit:"مرتجع / إشعار دائن"};
  return `
    <button type="button" class="pc112-backlink" onclick="pcAcc.sup=null;pcAccDraw(true)"><i class="fa-solid fa-arrow-right"></i> كل الموردين</button>
    <div class="pc112-head">
      <div><h2>${escapeHtml(s.name)}</h2><small>${s.code?`${escapeHtml(s.code)} · `:""}${s.vat?`ض.ق.م ${escapeHtml(s.vat)}`:"بدون رقم ضريبي"}${s.phone?` · <span dir="ltr">${escapeHtml(s.phone)}</span>`:""}${s.terms?` · مدة السداد ${Number(s.terms)} يوم`:""}</small></div>
      <div class="pc112-bal ${st.balance<0?"adv":""}"><span>${st.balance<0?"دفعة مقدمة":"الرصيد المستحق"}</span><b>${accFmt(Math.abs(st.balance))}</b></div>
    </div>
    <div class="pc112-acts">
      ${accCan("bill") ? `<button type="button" class="btn btn-main" onclick="accTxEdit('bill','${escapeHtml(s.id)}')"><i class="fa-solid fa-file-invoice"></i> فاتورة</button>` : ""}
      ${accCan("pay") ? `<button type="button" class="btn btn-main" onclick="accTxEdit('payment','${escapeHtml(s.id)}')"><i class="fa-solid fa-money-bill-transfer"></i> سداد</button>` : ""}
      ${accCan("credit") ? `<button type="button" class="btn btn-light" onclick="accTxEdit('credit','${escapeHtml(s.id)}')"><i class="fa-solid fa-rotate-left"></i> مرتجع</button>` : ""}
      ${accCan("supEdit") ? `<button type="button" class="btn btn-light" onclick="accSupEdit('${escapeHtml(s.id)}')"><i class="fa-solid fa-pen"></i> بيانات المورد</button>` : ""}
      ${accCan("export") ? `<button type="button" class="btn btn-light" onclick="accExportStatement('${escapeHtml(s.id)}')"><i class="fa-solid fa-file-excel"></i> كشف الحساب</button>` : ""}
    </div>
    <div class="pc112-aging">${[["cur","جاري"],["d30","1–30 يوم"],["d60","31–60"],["d90","61–90"],["over","أكثر من 90"]].map(([k,l])=>`<div class="${k!=="cur"&&st.aging[k]>0?"late":""}"><span>${l}</span><b>${accFmt(st.aging[k])}</b></div>`).join("")}</div>
    <h3 class="pc103-h">كشف الحساب</h3>
    ${rows.length ? `<div class="premium-table-wrap"><table class="premium-table pc112-table"><thead><tr><th>التاريخ</th><th>البيان</th><th>المرجع</th><th>مدين</th><th>دائن</th><th>الرصيد</th><th></th></tr></thead><tbody>
      ${rows.map(r=>`<tr class="${r.voided?"void":""}">
        <td>${escapeHtml(r.date||"")}</td>
        <td>${escapeHtml(r.label)}${r.branch?`<br><small>${escapeHtml(r.branch)}</small>`:""}${r.voided?`<br><small class="pc112-vr">ملغي: ${pcNoteHtml(r.voidReason||"")} — ${escapeHtml(r.voidBy||"")}</small>`:""}${r.by?`<br><small>${escapeHtml(r.by)}</small>`:""}</td>
        <td>${escapeHtml(r.ref||"")}${r.itemized ? `<br><button type="button" class="mini-btn" data-id="${escapeHtml(r.id)}" onclick="accPurchaseView(this.dataset.id)">عرض الفاتورة</button>` : ""}${r.voucherNo ? `<br><button type="button" class="mini-btn" data-id="${escapeHtml(r.id)}" onclick="accVoucherPrint('supplier',this.dataset.id)">${escapeHtml(r.voucherNo)}</button>` : ""}</td>
        <td>${r.debit ? accFmt(r.debit) : ""}</td><td>${r.credit ? accFmt(r.credit) : ""}</td>
        <td>${r.voided ? "" : accFmt(r.bal)}</td>
        <td>${r.id && !r.voided && accCan("void") ? `<button class="mini-danger" data-id="${escapeHtml(r.id)}" onclick="accVoid('acc_supplier_tx',this.dataset.id)">إلغاء</button>` : ""}</td>
      </tr>`).join("")}</tbody></table></div>` : `<p class="pc85-hint">لا توجد حركات بعد</p>`}
    ${s.notes ? `<p class="pc106-note"><b>ملاحظات:</b> ${pcNoteHtml(s.notes)}</p>` : ""}`;
}
/* Statement from the company's side: bills credit the supplier, payments and credit notes debit it. */
function accStatement(s){
  const T = {bill:"فاتورة مشتريات", payment:"سداد", credit:"مرتجع / إشعار دائن"};
  let bal = accR(s.opening || 0);
  const out = [];
  if(accR(s.opening)) out.push({date:s.openingDate||"", label:"رصيد افتتاحي", debit:accR(s.opening)<0 ? -accR(s.opening) : 0, credit:accR(s.opening)>0 ? accR(s.opening) : 0, bal});
  accSupTx(s.id).forEach(t=>{
    const amt = accR(t.amount);
    const isCr = t.type === "bill";
    if(!t.voided) bal = accR(bal + (isCr ? amt : -amt));
    out.push({id:t.id, date:t.date, label:`${T[t.type]||t.type}${t.type==="payment"&&t.method?` — ${t.method}`:""}${t.type!=="payment"&&t.vat?` (ضريبة ${accTxt(t.vat)})`:""}`,
      ref:t.ref||"", debit:isCr ? 0 : amt, credit:isCr ? amt : 0, bal, voided:!!t.voided, voidReason:t.voidReason, voidBy:t.voidBy,
      branch:t.inventoryTarget?.label || accBranchLabel(t.branchId), by:t.by||"", itemized:!!t.inventoryVersion, voucherNo:t.voucherNo||""});
  });
  return out;
}

/* ----- add / edit supplier ----- */
async function accSupEdit(id){
  if(!accCan("supEdit")){ showToast("ليس لديك صلاحية تعديل الموردين","error"); return; }
  const s = id ? accList("accSuppliers", accSuppliers).find(x=>x.id===id) : {};
  if(id && !s) return;
  const hasTx = id && accSupTx(id).some(t=>!t.voided);
  const v = await pcSheet({title:id ? "بيانات المورد" : "مورد جديد", icon:"fa-truck-field", body:`
    <label class="pc94-lb">اسم المورد</label><input id="asName" class="pc93-name" maxlength="80" value="${escapeHtml(s.name||"")}">
    <div class="pc102-shift">
      <div><label class="pc94-lb">الكود (اختياري)</label><input id="asCode" class="pc93-name" maxlength="20" dir="ltr" value="${escapeHtml(s.code||"")}"></div>
      <div><label class="pc94-lb">مدة السداد (يوم)</label><input id="asTerms" class="pc93-name" type="number" min="0" max="365" value="${escapeHtml(String(s.terms ?? 30))}"></div>
    </div>
    <label class="pc94-lb">الرقم الضريبي (15 رقمًا، اختياري)</label><input id="asVat" class="pc93-name" inputmode="numeric" maxlength="15" dir="ltr" value="${escapeHtml(s.vat||"")}">
    <label class="pc94-lb">الجوال (اختياري)</label><input id="asPhone" class="pc93-name" type="tel" dir="ltr" maxlength="15" value="${escapeHtml(s.phone||"")}">
    <div class="pc102-shift">
      <div><label class="pc94-lb">الرصيد الافتتاحي (مستحق له)</label><input id="asOpen" class="pc93-name" inputmode="decimal" dir="ltr" value="${escapeHtml(s.opening ? String(s.opening) : "")}" placeholder="0.00"></div>
      <div><label class="pc94-lb">تاريخ الرصيد الافتتاحي</label><input id="asOpenDate" class="pc93-name" type="date" value="${escapeHtml(s.openingDate||"")}"></div>
    </div>
    ${hasTx ? `<p class="pc85-hint">تعديل الرصيد الافتتاحي لمورد له حركات يغيّر كل الأرصدة اللاحقة في كشف الحساب.</p>` : ""}
    <label class="pc94-lb">ملاحظات</label><input id="asNotes" class="pc93-name" maxlength="200" value="${escapeHtml(s.notes||"")}">
    ${id ? `<label class="pc110-adm"><input type="checkbox" id="asOff" ${s.inactive?"checked":""}><span><b>مورد موقوف</b><small>يبقى كشف حسابه ورصيده ظاهرين.</small></span></label>` : ""}`,
    actions:[{label:"حفظ", kind:"btn-main", value:h=>({name:h.querySelector("#asName").value.trim(), code:h.querySelector("#asCode").value.trim(), terms:h.querySelector("#asTerms").value,
      vat:h.querySelector("#asVat").value.trim(), phone:h.querySelector("#asPhone").value.replace(/[\s-]/g,""), opening:h.querySelector("#asOpen").value,
      openingDate:h.querySelector("#asOpenDate").value, notes:h.querySelector("#asNotes").value.trim(), inactive:!!h.querySelector("#asOff")?.checked})},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.name){ showToast("اكتب اسم المورد","error"); return; }
  const all = accList("accSuppliers", accSuppliers);
  if(all.some(x=>x.id!==id && String(x.name).trim()===v.name)){ showToast("يوجد مورد بنفس الاسم","error"); return; }
  if(v.vat && !accVatValid(v.vat)){ showToast("الرقم الضريبي 15 رقمًا يبدأ وينتهي بالرقم 3","error"); return; }
  if(v.vat && all.some(x=>x.id!==id && x.vat===v.vat)){ showToast("الرقم الضريبي مسجل لمورد آخر","error"); return; }
  if(v.code && all.some(x=>x.id!==id && String(x.code||"")===v.code)){ showToast("الكود مستخدم لمورد آخر","error"); return; }
  if(v.phone && !/^\+?\d{7,15}$/.test(v.phone)){ showToast("رقم الجوال غير صحيح","error"); return; }
  const terms = Number(v.terms || 0);
  if(!isFinite(terms) || terms < 0){ showToast("مدة السداد غير صحيحة","error"); return; }
  const opening = v.opening.trim() === "" ? 0 : accNum(v.opening);
  if(!isFinite(opening)){ showToast("الرصيد الافتتاحي غير صحيح","error"); return; }
  if(opening && !v.openingDate){ showToast("حدّد تاريخ الرصيد الافتتاحي","error"); return; }
  const data = {name:v.name, code:v.code, terms, vat:v.vat, phone:v.phone, opening:accR(opening), openingDate:v.openingDate, notes:v.notes, inactive:v.inactive, updatedAtMs:Date.now(), updatedBy:pcStoreByName()};
  try{
    const {db,addDoc,collection,doc,updateDoc} = window.firebaseDB;
    if(id) await updateDoc(doc(db,"acc_suppliers",id), data);
    else { const ref = await addDoc(collection(db,"acc_suppliers"), {...data, createdAtMs:Date.now(), createdBy:pcStoreByName()}); pcAcc.sup = ref.id; }
    showToast(id ? "تم حفظ بيانات المورد" : "تمت إضافة المورد");
    pcAccDraw(true);
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}

/* ----- bill / payment / credit note ----- */
function accTxCalc(){
  const base = accNum(document.getElementById("atBase")?.value);
  const vatOn = document.getElementById("atVatOn")?.checked;
  const vatEl = document.getElementById("atVat");
  if(vatEl && document.activeElement !== vatEl) vatEl.value = isFinite(base) && vatOn ? accR(base * PC_VAT).toFixed(2) : (vatOn ? "" : "0.00");
  const vat = accNum(vatEl?.value);
  const tot = document.getElementById("atTotal");
  if(tot) tot.textContent = isFinite(base) ? accTxt(base + (isFinite(vat) ? vat : 0)) : "—";
}
async function accTxEdit(type, supId){
  if(type === "bill") return accPurchaseEdit(supId);
  if(type === "payment") return accVoucherEdit("supplier", supId);
  if(!accCan({bill:"bill", payment:"pay", credit:"credit"}[type])){ showToast("ليس لديك صلاحية لهذا القيد","error"); return; }
  const s = accList("accSuppliers", accSuppliers).find(x=>x.id===supId);
  if(!s) return;
  const T = {bill:"فاتورة مشتريات", payment:"سداد للمورد", credit:"مرتجع / إشعار دائن"}[type];
  const today = pcHrToday();
  const priced = type !== "payment";
  setTimeout(accTxCalc, 0);
  const v = await pcSheet({title:`${T} — ${s.name}`, icon:type==="payment"?"fa-money-bill-transfer":"fa-file-invoice", body:`
    <div class="pc102-shift">
      <div><label class="pc94-lb">التاريخ</label><input id="atDate" class="pc93-name" type="date" max="${today}" value="${today}"></div>
      ${type==="bill" ? `<div><label class="pc94-lb">تاريخ الاستحقاق</label><input id="atDue" class="pc93-name" type="date" value="${pcHrAddDays(today, Number(s.terms||0))}"></div>` : `<div></div>`}
    </div>
    <label class="pc94-lb">${type==="bill" ? "رقم فاتورة المورد" : type==="credit" ? "رقم الإشعار / المرتجع" : "المرجع (رقم التحويل أو الشيك)"}</label>
    <input id="atRef" class="pc93-name" maxlength="40" dir="ltr">
    ${priced ? `
      <label class="pc94-lb">المبلغ قبل الضريبة</label><input id="atBase" class="pc93-name" inputmode="decimal" dir="ltr" placeholder="0.00" oninput="accTxCalc()">
      <label class="pc110-adm pc112-vat"><input type="checkbox" id="atVatOn" ${s.vat?"checked":""} onchange="accTxCalc()"><span><b>خاضعة لضريبة القيمة المضافة 15%</b><small>${s.vat ? "المورد مسجل ضريبيًا" : "المورد بدون رقم ضريبي — لا تحتسب الضريبة إلا إن كانت ظاهرة في الفاتورة"}</small></span></label>
      <label class="pc94-lb">مبلغ الضريبة</label><input id="atVat" class="pc93-name" inputmode="decimal" dir="ltr" oninput="accTxCalc()">
      <p class="pc112-total">الإجمالي: <b id="atTotal">—</b></p>`
    : `<label class="pc94-lb">المبلغ</label><input id="atAmt" class="pc93-name" inputmode="decimal" dir="ltr" placeholder="0.00">
       <label class="pc94-lb">طريقة السداد</label><select id="atMethod" class="pc93-name">${PC_ACC_METHODS.map(m=>`<option>${m}</option>`).join("")}</select>`}
    <label class="pc94-lb">الفرع / مركز التكلفة</label><select id="atBranch" class="pc93-name">${accBranchOptions("", true)}</select>
    <label class="pc94-lb">ملاحظة</label><input id="atNote" class="pc93-name" maxlength="200">
    ${pcByField("atBy","اسم المسجِّل")}`,
    actions:[{label:"حفظ", kind:"btn-main", value:h=>({date:h.querySelector("#atDate").value, due:h.querySelector("#atDue")?.value||"", ref:h.querySelector("#atRef").value.trim(),
      base:h.querySelector("#atBase")?.value, vat:h.querySelector("#atVat")?.value, amt:h.querySelector("#atAmt")?.value, method:h.querySelector("#atMethod")?.value||"",
      branchId:h.querySelector("#atBranch").value, note:h.querySelector("#atNote").value.trim(), by:h.querySelector("#atBy").value.trim()})},
      {label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.date || v.date > today){ showToast("تاريخ غير صحيح","error"); return; }
  if(!v.by){ showToast("اكتب اسم المسجِّل","error"); return; }
  let base = 0, vat = 0, amount;
  if(priced){
    base = accNum(v.base); vat = String(v.vat||"").trim() === "" ? 0 : accNum(v.vat);
    if(!isFinite(base) || base <= 0){ showToast("اكتب المبلغ قبل الضريبة","error"); return; }
    if(!isFinite(vat) || vat < 0){ showToast("مبلغ الضريبة غير صحيح","error"); return; }
    if(vat > accR(base * PC_VAT) + 0.05 && !(await pcConfirm(`الضريبة ${accTxt(vat)} أكبر من 15% من المبلغ (${accTxt(base*PC_VAT)}). متابعة؟`,{title:"تحقق من الضريبة", okText:"متابعة"}))) return;
    amount = accR(base + vat);
  } else {
    amount = accNum(v.amt);
    if(!isFinite(amount) || amount <= 0){ showToast("اكتب مبلغ السداد","error"); return; }
  }
  if(type === "bill"){
    if(!v.ref){ showToast("اكتب رقم فاتورة المورد","error"); return; }
    if(accSupTx(s.id).some(t=>t.type==="bill" && !t.voided && String(t.ref).trim()===v.ref)){ showToast("رقم الفاتورة مسجل من قبل لهذا المورد","error"); return; }
    if(v.due && v.due < v.date){ showToast("تاريخ الاستحقاق قبل تاريخ الفاتورة","error"); return; }
  }
  if(type !== "bill"){
    const bal = accSupState(s).balance;
    if(amount > bal + 0.009 && !(await pcConfirm(`المبلغ ${accTxt(amount)} أكبر من الرصيد المستحق ${accTxt(bal)}. سيُسجّل الفرق دفعة مقدمة للمورد. متابعة؟`,{title:"أكبر من الرصيد", okText:"تسجيل"}))) return;
  }
  const data = {supplierId:s.id, supplierName:s.name, type, date:v.date, due:type==="bill" ? (v.due || v.date) : "", ref:v.ref, base:accR(base), vat:accR(vat), amount:accR(amount),
    method:v.method, branchId:v.branchId, note:v.note, by:v.by, createdAtMs:Date.now()};
  try{
    pcStoreSaveBy(v.by);
    const {db,addDoc,collection} = window.firebaseDB;
    await addDoc(collection(db,"acc_supplier_tx"), data);
    showToast(`تم تسجيل ${T} — ${accTxt(amount)}`);
    pcAccDraw(true);
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}

/* ----- cancel an entry (kept, struck through) ----- */
async function accVoid(col, id){
  if(!accCan("void")){ showToast("ليس لديك صلاحية إلغاء القيود","error"); return; }
  const v = await pcSheet({title:"إلغاء القيد", icon:"fa-ban", body:`<p class="pc85-hint">القيد لا يُحذف؛ يبقى ظاهرًا كملغي مع السبب واسم من ألغاه.</p>
      <label class="pc94-lb">سبب الإلغاء (مطلوب)</label><input id="avWhy" class="pc93-name" maxlength="160">
      ${pcByField("avBy","اسم المسؤول")}`,
    actions:[{label:"إلغاء القيد", kind:"btn-main", value:h=>({why:h.querySelector("#avWhy").value.trim(), by:h.querySelector("#avBy").value.trim()})},{label:"رجوع", kind:"btn-light", value:null}]});
  if(!v) return;
  if(!v.why || !v.by){ showToast("السبب واسم المسؤول مطلوبان","error"); return; }
  try{
    await accPurchaseVoid(col, id, v);
    showToast("تم إلغاء القيد");
    pcAccDraw(true);
  }catch(err){ console.error(err); showToast(err.message || "تعذر الإلغاء","error"); }
}

/* ----- sales ----- */
function accSalesRows(){
  const m = pcAcc.month;
  return accList("accSales", accSales).filter(x=>String(x.date).startsWith(m) && (!pcAcc.branch || x.branchId===pcAcc.branch))
    .sort((a,b)=>String(b.date).localeCompare(String(a.date)) || accBranchLabel(a.branchId).localeCompare(accBranchLabel(b.branchId),"ar"));
}
function accSalesHtml(){
  const rows = accSalesRows(), live = rows.filter(x=>!x.voided);
  const sum = k=>accR(live.reduce((a,x)=>a + accR(x[k]), 0));
  const mx = {};
  live.forEach(x=>{ const b = accBranchLabel(x.branchId); mx[b] = mx[b] || {}; mx[b][x.channel] = accR((mx[b][x.channel]||0) + accR(x.total)); });
  const chans = PC_ACC_CHANNELS.filter(c=>live.some(x=>x.channel===c));
  return `
    <div class="pc112-bar">
      <label class="pc112-month">الشهر <input type="month" value="${escapeHtml(pcAcc.month)}" onchange="pcAcc.month=this.value||pcAcc.month;pcAccDraw(true)"></label>
      <select class="pc93-name pc112-sel" onchange="pcAcc.branch=this.value;pcAccDraw(true)"><option value="">كل الفروع</option>${pcActiveBranches().map(b=>`<option value="${escapeHtml(b.id)}" ${b.id===pcAcc.branch?"selected":""}>${escapeHtml(b.name||"")}</option>`).join("")}</select>
      ${accCan("salesAdd") ? `<button type="button" class="btn btn-main" onclick="accSaleEdit()"><i class="fa-solid fa-plus"></i> تسجيل مبيعات يوم</button>` : ""}
      ${accCan("export") ? `<button type="button" class="btn btn-light" onclick="accExportSales()"><i class="fa-solid fa-file-excel"></i> Excel</button>` : ""}
    </div>
    <div class="pc112-kpis">
      <div><span>الإجمالي شامل الضريبة</span><b>${accFmt(sum("total"))}</b><small>${live.length} تسجيل</small></div>
      <div><span>قبل الضريبة</span><b>${accFmt(sum("net"))}</b><small>الضريبة ${accTxt(sum("vat"))}</small></div>
      <div><span>نقدي / شبكة / أخرى</span><b class="pc112-split">${accTxt(sum("cash"))} · ${accTxt(sum("card"))} · ${accTxt(sum("other"))}</b></div>
    </div>
    ${chans.length ? `<div class="premium-table-wrap"><table class="premium-table pc112-table"><thead><tr><th>الفرع</th>${chans.map(c=>`<th>${escapeHtml(c)}</th>`).join("")}<th>الإجمالي</th></tr></thead><tbody>
      ${Object.entries(mx).map(([b,o])=>`<tr><td><b>${escapeHtml(b)}</b></td>${chans.map(c=>`<td>${o[c]?accFmt(o[c]):""}</td>`).join("")}<td><b>${accFmt(Object.values(o).reduce((a,v)=>a+v,0))}</b></td></tr>`).join("")}
      </tbody></table></div>` : ""}
    <h3 class="pc103-h">التسجيلات اليومية</h3>
    ${rows.length ? `<div class="premium-table-wrap"><table class="premium-table pc112-table"><thead><tr><th>التاريخ</th><th>الفرع</th><th>القناة</th><th>قبل الضريبة</th><th>الضريبة</th><th>الإجمالي</th><th>نقدي</th><th>شبكة</th><th>أخرى</th><th>المسجِّل</th><th></th></tr></thead><tbody>
      ${rows.map(x=>`<tr class="${x.voided?"void":""}"><td>${escapeHtml(x.date)}</td><td>${escapeHtml(accBranchLabel(x.branchId))}</td><td>${escapeHtml(x.channel)}${x.note?`<br><small>${pcNoteHtml(x.note)}</small>`:""}${x.voided?`<br><small class="pc112-vr">ملغي: ${pcNoteHtml(x.voidReason||"")} — ${escapeHtml(x.voidBy||"")}</small>`:""}</td>
        <td>${accFmt(x.net)}</td><td>${accFmt(x.vat)}</td><td><b>${accFmt(x.total)}</b></td><td>${accFmt(x.cash)}</td><td>${accFmt(x.card)}</td><td>${accFmt(x.other)}</td><td>${escapeHtml(x.by||"")}</td>
        <td>${x.voided || !accCan("void") ? "" : `<button class="mini-danger" data-id="${escapeHtml(x.id)}" onclick="accVoid('acc_sales',this.dataset.id)">إلغاء</button>`}</td></tr>`).join("")}
      </tbody></table></div>` : pc60Empty("fa-cash-register", "لا توجد مبيعات مسجلة لهذا الشهر")}`;
}
function accSaleCalc(){
  const tot = accNum(document.getElementById("slTotal")?.value);
  const vatOn = document.getElementById("slVatOn")?.checked;
  const vatEl = document.getElementById("slVat");
  if(vatEl && document.activeElement !== vatEl) vatEl.value = isFinite(tot) ? (vatOn ? accR(tot * PC_VAT / (1 + PC_VAT)) : 0).toFixed(2) : "";
  const vat = accNum(vatEl?.value);
  const pays = ["slCash","slCard","slOther"].map(i=>accNum(document.getElementById(i)?.value)).map(n=>isFinite(n)?n:0);
  const left = isFinite(tot) ? accR(tot - pays.reduce((a,b)=>a+b,0)) : null;
  const net = document.getElementById("slNet"), rem = document.getElementById("slLeft");
  if(net) net.textContent = isFinite(tot) ? accTxt(tot - (isFinite(vat)?vat:0)) : "—";
  if(rem){ rem.textContent = left === null ? "—" : accTxt(left); rem.classList.toggle("bad", left !== null && Math.abs(left) >= 0.01); }
}
async function accSaleEdit(){
  if(!accCan("salesAdd")){ showToast("ليس لديك صلاحية تسجيل المبيعات","error"); return; }
  const today = pcHrToday();
  setTimeout(accSaleCalc, 0);
  const v = await pcSheet({title:"تسجيل مبيعات يوم", icon:"fa-cash-register", body:`
    <div class="pc102-shift">
      <div><label class="pc94-lb">التاريخ</label><input id="slDate" class="pc93-name" type="date" max="${today}" value="${today}"></div>
      <div><label class="pc94-lb">الفرع</label><select id="slBranch" class="pc93-name">${accBranchOptions(pcAcc.branch || pcActiveBranches()[0]?.id, false)}</select></div>
    </div>
    <label class="pc94-lb">القناة</label><select id="slChan" class="pc93-name">${PC_ACC_CHANNELS.map(c=>`<option>${c}</option>`).join("")}</select>
    <label class="pc94-lb">إجمالي المبيعات شامل الضريبة</label><input id="slTotal" class="pc93-name" inputmode="decimal" dir="ltr" placeholder="0.00" oninput="accSaleCalc()">
    <label class="pc110-adm pc112-vat"><input type="checkbox" id="slVatOn" checked onchange="accSaleCalc()"><span><b>شامل ضريبة القيمة المضافة 15%</b><small>الضريبة = الإجمالي × 15 ÷ 115</small></span></label>
    <div class="pc102-shift"><div><label class="pc94-lb">الضريبة</label><input id="slVat" class="pc93-name" inputmode="decimal" dir="ltr" oninput="accSaleCalc()"></div>
      <div><label class="pc94-lb">قبل الضريبة</label><p class="pc112-total"><b id="slNet">—</b></p></div></div>
    <label class="pc94-lb">التحصيل حسب طريقة الدفع</label>
    <div class="pc112-pay">
      <div><small>نقدي</small><input id="slCash" class="pc93-name" inputmode="decimal" dir="ltr" placeholder="0.00" oninput="accSaleCalc()"></div>
      <div><small>شبكة / مدى</small><input id="slCard" class="pc93-name" inputmode="decimal" dir="ltr" placeholder="0.00" oninput="accSaleCalc()"></div>
      <div><small>أخرى (تحويل، تطبيقات، آجل)</small><input id="slOther" class="pc93-name" inputmode="decimal" dir="ltr" placeholder="0.00" oninput="accSaleCalc()"></div>
    </div>
    <p class="pc112-total">غير موزّع على طرق الدفع: <b id="slLeft">—</b></p>
    <label class="pc94-lb">ملاحظة</label><input id="slNote" class="pc93-name" maxlength="200">
    ${pcByField("slBy","اسم المسجِّل")}`,
    actions:[{label:"حفظ", kind:"btn-main", value:h=>({date:h.querySelector("#slDate").value, branchId:h.querySelector("#slBranch").value, channel:h.querySelector("#slChan").value,
      total:h.querySelector("#slTotal").value, vat:h.querySelector("#slVat").value, cash:h.querySelector("#slCash").value, card:h.querySelector("#slCard").value, other:h.querySelector("#slOther").value,
      note:h.querySelector("#slNote").value.trim(), by:h.querySelector("#slBy").value.trim()})},{label:"إلغاء", kind:"btn-light", value:null}]});
  if(!v) return;
  const total = accNum(v.total), vat = String(v.vat).trim()==="" ? 0 : accNum(v.vat);
  const pay = ["cash","card","other"].map(k=>String(v[k]).trim()==="" ? 0 : accNum(v[k]));
  if(!v.date || v.date > today){ showToast("تاريخ غير صحيح","error"); return; }
  if(!v.branchId){ showToast("اختر الفرع","error"); return; }
  if(!isFinite(total) || total <= 0){ showToast("اكتب إجمالي المبيعات","error"); return; }
  if(!isFinite(vat) || vat < 0 || vat >= total){ showToast("مبلغ الضريبة غير صحيح","error"); return; }
  if(pay.some(n=>!isFinite(n) || n < 0)){ showToast("مبالغ التحصيل غير صحيحة","error"); return; }
  if(Math.abs(accR(total - pay.reduce((a,b)=>a+b,0))) >= 0.01){ showToast("مجموع طرق الدفع لا يساوي الإجمالي","error"); return; }
  if(!v.by){ showToast("اكتب اسم المسجِّل","error"); return; }
  const dup = accList("accSales", accSales).some(x=>!x.voided && x.date===v.date && x.branchId===v.branchId && x.channel===v.channel);
  if(dup && !(await pcConfirm(`يوجد تسجيل لنفس اليوم والفرع والقناة (${v.channel}). تسجيل إضافي؟`,{title:"تسجيل مكرر؟", okText:"تسجيل"}))) return;
  try{
    pcStoreSaveBy(v.by);
    const {db,addDoc,collection} = window.firebaseDB;
    await addDoc(collection(db,"acc_sales"), {date:v.date, branchId:v.branchId, channel:v.channel, total:accR(total), vat:accR(vat), net:accR(total - vat),
      cash:accR(pay[0]), card:accR(pay[1]), other:accR(pay[2]), note:v.note, by:v.by, createdAtMs:Date.now()});
    pcAcc.month = v.date.slice(0,7);
    showToast(`تم تسجيل مبيعات ${accTxt(total)}`);
    pcAccDraw(true);
  }catch(err){ console.error(err); showToast("تعذر الحفظ، تحقق من الاتصال","error"); }
}

/* ----- Excel exports ----- */
function accXlsx(sheets, file){
  if(!accCan("export")){ showToast("ليس لديك صلاحية التصدير","error"); return; }
  if(typeof XLSX === "undefined"){ showToast("مكتبة Excel غير متاحة الآن","error"); return; }
  const wb = XLSX.utils.book_new();
  sheets.forEach(([name, rows])=>{ const ws = XLSX.utils.json_to_sheet(rows); ws["!views"] = [{RTL:true}]; XLSX.utils.book_append_sheet(wb, ws, name.slice(0,31)); });
  XLSX.writeFile(wb, file);
}
function accExportSuppliers(){
  const rows = accList("accSuppliers", accSuppliers).map(s=>{ const st = accSupState(s); return {"المورد":s.name, "الكود":s.code||"", "الرقم الضريبي":s.vat||"", "مدة السداد":Number(s.terms||0),
    "الرصيد":st.balance, "جاري":st.aging.cur, "1-30":st.aging.d30, "31-60":st.aging.d60, "61-90":st.aging.d90, "أكثر من 90":st.aging.over, "الحالة":s.inactive?"موقوف":"نشط"}; });
  accXlsx([["أرصدة الموردين", rows]], `suppliers-${pcHrToday()}.xlsx`);
}
function accExportStatement(id){
  const s = accList("accSuppliers", accSuppliers).find(x=>x.id===id); if(!s) return;
  const rows = accStatement(s).map(r=>({"التاريخ":r.date, "البيان":r.label, "المرجع":r.ref||"", "الفرع":r.branch||"", "مدين":r.debit||0, "دائن":r.credit||0, "الرصيد":r.voided ? "" : r.bal,
    "الحالة":r.voided ? `ملغي: ${r.voidReason||""}` : "", "المسجِّل":r.by||""}));
  accXlsx([["كشف حساب", rows]], `statement-${s.name}-${pcHrToday()}.xlsx`);
}
function accExportSales(){
  const rows = accSalesRows().filter(x=>!x.voided).map(x=>({"التاريخ":x.date, "الفرع":accBranchLabel(x.branchId), "القناة":x.channel, "قبل الضريبة":x.net, "الضريبة":x.vat, "الإجمالي":x.total,
    "نقدي":x.cash, "شبكة":x.card, "أخرى":x.other, "المسجِّل":x.by||"", "ملاحظة":x.note||""}));
  accXlsx([["المبيعات", rows]], `sales-${pcAcc.month}.xlsx`);
}

pcHydrate();
initCloud();
pcStart();
