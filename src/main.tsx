import Finance, {FinanceDashboard} from './Finance';
import OnboardingTour from './OnboardingTour';
import Support from './Support';
import {SquarePen,Power,Headset} from 'lucide-react';
import {referralPreviewEnabled} from './ReferralQuote';
import ReferralUser,{initialReferral,normalizeReferral,validateReferral} from './ReferralUser';
import ReferralAdmin from './ReferralAdmin';
import RefundReviews from './RefundReviews';
import React,{useEffect,useState} from 'react';
import{createRoot}from'react-dom/client';
import{LayoutDashboard,Users,Calculator,Ruler,ClipboardList,FileText,Crown,LogOut,Zap,Palette,Menu,X,Plus,ArrowRight,Upload,ShieldCheck,FolderOpen,Mail,LockKeyhole,Building2,ChevronDown,Search,CalendarDays,Wallet,ChevronRight,ChevronLeft,RefreshCw,SlidersHorizontal,Clock,Wrench,CheckCircle2,Phone,MapPin,Plug,Layers,BarChart3,AlertTriangle,Eye,EyeOff,MoreVertical,Pencil,Trash2}from'lucide-react';
import IntegratedCheckout from './IntegratedCheckout';import{ supabase }from './supabase';import{downloadTechnicalPdf, type ReportSection}from './reportPdf';import './style.css';import './adminMobile.css';import './revenueConfirmation.css';
type Client={id:string;name:string;email:string|null;phone:string|null;location?:string|null;edit_count:number};
type WorkStatus='awaiting'|'approved'|'in_progress'|'awaiting_payment'|'finished'|'cancelled';
type WorkflowRow={client_id:string;status:WorkStatus;budget_id:string|null;completed_at:string|null;amount:number;planned_start_date?:string|null;planned_start_time?:string|null};
type BudgetChoice={id:string;title:string;amount:number;materials:number;labor:number};
type RevenueChoice={materials:number;labor:number;previousAmount?:number;paid?:number};
type ServiceReceipt={id:string;client_id:string;service_key:string;amount:number;received_on:string;category:string;method:string};
const receiptTotal=(rows:ServiceReceipt[])=>Math.round(rows.reduce((n,r)=>n+Number(r.amount),0)*100)/100;
async function fetchReceipts(owner:string,client?:string,key?:string):Promise<ServiceReceipt[]>{let q=supabase.from('eletripro_service_receipts').select('*').eq('owner_id',owner);if(client)q=q.eq('client_id',client);if(key)q=q.eq('service_key',key);const r=await q;if(r.error)throw r.error;return r.data||[];}
function ReceiptPanel({owner,client,keyId,total,onSaved,editable=true,finalAmount=0}:{owner:string;client:string;keyId:string;total:number;onSaved:()=>void|Promise<void>;editable?:boolean;finalAmount?:number}){
 const [rows,setRows]=useState<ServiceReceipt[]>([]),[ready,setReady]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[open,setOpen]=useState(false),[edit,setEdit]=useState(''),[amount,setAmount]=useState(''),[date,setDate]=useState(''),[category,setCategory]=useState('Mão de obra'),[method,setMethod]=useState('PIX');
 const [historyOpen,setHistoryOpen]=useState(false);
 const reload=async()=>{try{setRows(await fetchReceipts(owner,client,keyId));setReady(true);setError('')}catch(e:any){setReady(false);setError(e.message||'Erro ao consultar recebimentos')}};
 useEffect(()=>{setReady(false);setOpen(false);setHistoryOpen(false);void reload()},[owner,client,keyId]);
 const start=(r?:ServiceReceipt)=>{setEdit(r?.id||'');setAmount(r?String(r.amount):'');setDate(r?.received_on||new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10));setCategory(r?.category||'Mão de obra');setMethod(r?.method||'PIX');setOpen(true)};
 const paid=receiptTotal(rows),limit=Math.round((total-paid-finalAmount+Number(rows.find(r=>r.id===edit)?.amount||0))*100)/100;
 const save=async()=>{if(busy||!ready||!editable||!date||!(Number(amount)>0)||Number(amount)>limit)return;setBusy(true);try{const payload={owner_id:owner,client_id:client,service_key:keyId,amount:Math.round(Number(amount)*100)/100,received_on:date,category,method};const r=edit?await supabase.from('eletripro_service_receipts').update(payload).eq('id',edit).eq('owner_id',owner):await supabase.from('eletripro_service_receipts').insert(payload);if(r.error)throw r.error;setOpen(false);await reload();await onSaved()}catch(e:any){setError(e.message||'Erro ao salvar')}finally{setBusy(false)}};
 const remove=async(id:string)=>{if(busy||!editable||!window.confirm('Excluir este recebimento?'))return;setBusy(true);try{const r=await supabase.from('eletripro_service_receipts').delete().eq('id',id).eq('owner_id',owner);if(r.error)throw r.error;await reload();await onSaved()}catch(e:any){setError(e.message||'Erro ao excluir')}finally{setBusy(false)}};
 return <div className="ep-receipt-panel"><h3>Recebimentos</h3>{error&&<p role="alert">{error}</p>}<div className="ep-receipt-totals"><span>Orçamento <strong>{brl(total)}</strong></span><span className="ep-receipt-paid">Recebido <strong>{ready?brl(paid+finalAmount):'—'}</strong></span><span>Saldo <strong>{ready?brl(Math.max(0,total-paid-finalAmount)):'—'}</strong></span></div>{ready&&<progress className="ep-receipt-progress" aria-label="Progresso dos recebimentos" max={total>0?total:1} value={Math.min(Math.max(0,total),paid+finalAmount)}/>}<div className="ep-receipt-actions">{editable&&<button type="button" className="primary" disabled={!ready||busy||total<=paid+finalAmount} onClick={()=>start()}>+ Pagamento</button>}<button type="button" className="ep-receipt-history-toggle" aria-expanded={historyOpen} onClick={()=>setHistoryOpen(!historyOpen)}>Histórico ({rows.length}) <ChevronDown size={14}/></button></div>{open&&<div className="ep-receipt-form"><label>Valor recebido (R$)<input type="number" min="0.01" max={limit} step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>Referente a<select value={category} onChange={e=>setCategory(e.target.value)}>{['Materiais','Mão de obra','Materiais e mão de obra'].map(x=><option key={x}>{x}</option>)}</select></label><label>Data do recebimento<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Forma de pagamento<select value={method} onChange={e=>setMethod(e.target.value)}>{['PIX','Dinheiro','Cartão','Outros'].map(x=><option key={x}>{x}</option>)}</select></label><div className="ep-summary-actions"><button type="button" className="outline" onClick={()=>setOpen(false)}>Cancelar</button><button type="button" className="primary" disabled={busy||!date||!(Number(amount)>0)||Number(amount)>limit} onClick={()=>void save()}>Registrar</button></div></div>}{historyOpen&&<div className="ep-receipt-history">{rows.length===0&&<small>Nenhum recebimento registrado.</small>}{rows.slice().sort((a,b)=>b.received_on.localeCompare(a.received_on)).map(r=><div className="ep-receipt-row" key={r.id}><div><small>{r.received_on.split('-').reverse().join('/')}</small><strong>{r.category}</strong><small>{r.method}</small></div><strong>{brl(Number(r.amount))}</strong>{editable&&<details className="ep-receipt-menu"><summary aria-label="Opções do recebimento"><MoreVertical size={18}/></summary><div className="ep-receipt-menu-items"><button type="button" disabled={busy} onClick={e=>{e.currentTarget.closest("details")?.removeAttribute("open");start(r)}}><Pencil size={15}/> Editar</button><button type="button" disabled={busy} onClick={e=>{e.currentTarget.closest("details")?.removeAttribute("open");void remove(r.id)}}><Trash2 size={15}/> Excluir</button></div></details>}</div>)}</div>}</div>;
}
const revenueSum=(rows:{quantity:number;unit_price:number}[])=>Math.round(rows.reduce((n,x)=>n+Number(x.quantity||0)*Number(x.unit_price||0),0)*100)/100;
function RevenueDialog({values,onCancel,onConfirm,busy=false}:{values:RevenueChoice;onCancel:()=>void;onConfirm:(amount:number)=>void;busy?:boolean}){
 const cents=(n:number)=>Math.round(n*100);
 const previous=values.previousAmount;
 const matches=previous!==undefined?[[false,false],[true,false],[false,true],[true,true]].filter(([m,l])=>cents(Math.max(0,(m?values.materials:0)+(l?values.labor:0)-(values.paid||0)))===cents(previous)):[];
 const [materials,setMaterials]=useState(matches.length===1&&matches[0][0]),[labor,setLabor]=useState(matches.length===1&&matches[0][1]);
 const [changed,setChanged]=useState(false);
 const total=previous!==undefined&&!changed?previous:Math.max(0,Math.round(((materials?values.materials:0)+(labor?values.labor:0)-(values.paid||0))*100)/100);
 return <div className="ep-revenue-overlay" role="presentation"><section className="ep-workflow-dialog ep-revenue-dialog" role="dialog" aria-modal="true" aria-label="Finalizar serviço"><h2>Finalizar serviço</h2><p>Selecione os valores efetivamente recebidos.</p>{previous!==undefined&&<small>Receita registrada anteriormente: {brl(previous)}. {matches.length!==1?'Selecione novamente os itens para alterar o valor.':'Altere a seleção se necessário.'}</small>}{([{label:'Materiais',value:values.materials,checked:materials,set:setMaterials},{label:'Mão de obra',value:values.labor,checked:labor,set:setLabor}]).map(item=><label key={item.label} className={'ep-revenue-option'+(item.checked?' is-selected':'')}><input type="checkbox" checked={item.checked} disabled={busy} onChange={e=>{item.set(e.target.checked);setChanged(true)}}/><span>{item.label}</span><strong>{brl(item.value)}</strong></label>)}{previous!==undefined&&matches.length!==1&&!changed&&<button type="button" className="outline" disabled={busy} onClick={()=>setChanged(true)}>Refazer seleção</button>}<div className="ep-revenue-original"><span>Valor original do orçamento</span><strong>{brl(values.materials+values.labor)}</strong></div><div className="ep-revenue-total"><span>VALOR ADICIONAL A CONTABILIZAR</span><strong>{brl(total)}</strong></div><small>Já recebido: {brl(values.paid||0)}</small><small>Os valores não selecionados não geram pendências financeiras.</small><div className="ep-summary-actions"><button type="button" className="outline" disabled={busy} onClick={onCancel}>Fechar</button><button type="button" className="primary" disabled={busy} onClick={()=>onConfirm(total)}>{busy?'Salvando...':'Confirmar'}</button></div></section></div>;
}
const statusNames:Record<WorkStatus,string>={awaiting:'Aguardando aprovação',approved:'Aprovado',in_progress:'Em execução',awaiting_payment:'Aguardando pagamento',finished:'Finalizado',cancelled:'Cancelado'};
const slimStatusMeta:Record<string,{icon:typeof Clock,tone:string}>={
 'Aguardando pagamento':{icon:Clock,tone:'amber'},'Aguardando aprovação':{icon:Clock,tone:'amber'},'Aprovado':{icon:CheckCircle2,tone:'blue'},'Em execução':{icon:Wrench,tone:'blue'},'Finalizado':{icon:CheckCircle2,tone:'green'},'Cancelado':{icon:X,tone:'red'},'Não iniciada':{icon:Clock,tone:'neutral'},'Agendada':{icon:CalendarDays,tone:'purple'},'Em andamento':{icon:Wrench,tone:'blue'},'Aguardando materiais':{icon:Clock,tone:'amber'},'Concluída':{icon:CheckCircle2,tone:'green'},'Cancelada':{icon:X,tone:'red'}};
function SlimStatus({label}:{label:string}){const meta=slimStatusMeta[label]||{icon:Clock,tone:'neutral'};const Icon=meta.icon;return <span className="ep-status-slim" data-tone={meta.tone}><Icon size={13} aria-hidden="true"/>{label}</span>}
const brl=(n:number)=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const monthLabel=(date:string)=>new Date(date+'T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
const sections=[['Painel',LayoutDashboard],['Agenda',CalendarDays],['Clientes',Users],['Financeiro',Wallet],['Tipo de instalação',Building2],['Dimensionamento',Calculator],['Ambientes',Ruler],['Quadro de distribuição',ClipboardList],['Materiais',ClipboardList],['Orçamento',FileText],['Meu Perfil',Users],['Assinatura',Crown]] as const;
const statesBR=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const formatClientPhone=(v:string)=>{const d=v.replace(/\D/g,'').slice(0,11);return d.length<=2?d:`(${d.slice(0,2)}) ${d.slice(2,3)}${d.length>3?' '+d.slice(3,7):''}${d.length>7?'-'+d.slice(7):''}`};
const normalizeMobile=(v:string)=>{const d=v.replace(/\D/g,'');return d.length===13&&d.startsWith('55')?d.slice(2):d;};
const formatMobile=(v:string)=>{if(v.trim().startsWith('+')&&v.replace(/\D/g,'').length<13)return v;const d=normalizeMobile(v);return d.length>7?`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`:d.length>2?`(${d.slice(0,2)}) ${d.slice(2)}`:d;};
const colors=['#a3a3a3','#eab308','#3b82f6','#22c55e','#a855f7'];


// Dados extraídos das tabelas 36 e 37 da ABNT NBR 5410:2004 fornecida pelo usuário.
// Aplicação restrita aos métodos B1/B2/C, 2 ou 3 condutores carregados, até 300 mm².
const ampacity5410:Record<string,Record<string,Record<string,Record<string,Record<string,number>>>>>= {"PVC 70 °C":{"copper":{"B1":{"2":{"0.5":9.0,"0.75":11.0,"1":14.0,"1.5":17.5,"2.5":24.0,"4":32.0,"6":41.0,"10":57.0,"16":76.0,"25":101.0,"35":125.0,"50":151.0,"70":192.0,"95":232.0,"120":269.0,"150":309.0,"185":353.0,"240":415.0,"300":477.0},"3":{"0.5":8.0,"0.75":10.0,"1":12.0,"1.5":15.5,"2.5":21.0,"4":28.0,"6":36.0,"10":50.0,"16":68.0,"25":89.0,"35":110.0,"50":134.0,"70":171.0,"95":207.0,"120":239.0,"150":275.0,"185":314.0,"240":370.0,"300":426.0}},"B2":{"2":{"0.5":9.0,"0.75":11.0,"1":13.0,"1.5":16.5,"2.5":23.0,"4":30.0,"6":38.0,"10":52.0,"16":69.0,"25":90.0,"35":111.0,"50":133.0,"70":168.0,"95":201.0,"120":232.0,"150":265.0,"185":300.0,"240":351.0,"300":401.0},"3":{"0.5":8.0,"0.75":10.0,"1":12.0,"1.5":15.0,"2.5":20.0,"4":27.0,"6":34.0,"10":46.0,"16":62.0,"25":80.0,"35":99.0,"50":118.0,"70":149.0,"95":179.0,"120":206.0,"150":236.0,"185":268.0,"240":313.0,"300":358.0}},"C":{"2":{"0.5":10.0,"0.75":13.0,"1":15.0,"1.5":19.5,"2.5":27.0,"4":36.0,"6":46.0,"10":63.0,"16":85.0,"25":112.0,"35":138.0,"50":168.0,"70":213.0,"95":258.0,"120":299.0,"150":344.0,"185":392.0,"240":461.0,"300":530.0},"3":{"0.5":9.0,"0.75":11.0,"1":14.0,"1.5":17.5,"2.5":24.0,"4":32.0,"6":41.0,"10":57.0,"16":76.0,"25":96.0,"35":119.0,"50":144.0,"70":184.0,"95":223.0,"120":259.0,"150":299.0,"185":341.0,"240":403.0,"300":464.0}}},"aluminum":{"B1":{"2":{"16":60.0,"25":79.0,"35":97.0,"50":118.0,"70":150.0,"95":181.0,"120":210.0,"150":241.0,"185":275.0,"240":324.0,"300":372.0},"3":{"16":53.0,"25":70.0,"35":86.0,"50":104.0,"70":133.0,"95":161.0,"120":186.0,"150":214.0,"185":245.0,"240":288.0,"300":331.0}},"B2":{"2":{"16":54.0,"25":71.0,"35":86.0,"50":104.0,"70":131.0,"95":157.0,"120":181.0,"150":206.0,"185":234.0,"240":274.0,"300":313.0},"3":{"16":48.0,"25":62.0,"35":77.0,"50":92.0,"70":116.0,"95":139.0,"120":160.0,"150":183.0,"185":208.0,"240":243.0,"300":278.0}},"C":{"2":{"16":66.0,"25":83.0,"35":103.0,"50":125.0,"70":160.0,"95":195.0,"120":226.0,"150":261.0,"185":298.0,"240":352.0,"300":406.0},"3":{"16":59.0,"25":73.0,"35":90.0,"50":110.0,"70":140.0,"95":170.0,"120":197.0,"150":227.0,"185":259.0,"240":305.0,"300":351.0}}}},"EPR / XLPE 90 °C":{"copper":{"B1":{"2":{"0.5":12.0,"0.75":15.0,"1":18.0,"1.5":23.0,"2.5":31.0,"4":42.0,"6":54.0,"10":75.0,"16":100.0,"25":133.0,"35":164.0,"50":198.0,"70":253.0,"95":306.0,"120":354.0,"150":407.0,"185":464.0,"240":546.0,"300":628.0},"3":{"0.5":10.0,"0.75":13.0,"1":16.0,"1.5":20.0,"2.5":28.0,"4":37.0,"6":48.0,"10":66.0,"16":88.0,"25":117.0,"35":144.0,"50":175.0,"70":222.0,"95":269.0,"120":312.0,"150":358.0,"185":408.0,"240":481.0,"300":553.0}},"B2":{"2":{"0.5":11.0,"0.75":15.0,"1":17.0,"1.5":22.0,"2.5":30.0,"4":40.0,"6":51.0,"10":69.0,"16":91.0,"25":119.0,"35":146.0,"50":175.0,"70":221.0,"95":265.0,"120":305.0,"150":349.0,"185":395.0,"240":462.0,"300":529.0},"3":{"0.5":10.0,"0.75":13.0,"1":15.0,"1.5":19.5,"2.5":26.0,"4":35.0,"6":44.0,"10":60.0,"16":80.0,"25":105.0,"35":128.0,"50":154.0,"70":194.0,"95":233.0,"120":268.0,"150":307.0,"185":348.0,"240":407.0,"300":465.0}},"C":{"2":{"0.5":12.0,"0.75":16.0,"1":19.0,"1.5":24.0,"2.5":33.0,"4":45.0,"6":58.0,"10":80.0,"16":107.0,"25":138.0,"35":171.0,"50":209.0,"70":269.0,"95":328.0,"120":382.0,"150":441.0,"185":506.0,"240":599.0,"300":693.0},"3":{"0.5":11.0,"0.75":14.0,"1":17.0,"1.5":22.0,"2.5":30.0,"4":40.0,"6":52.0,"10":71.0,"16":96.0,"25":119.0,"35":147.0,"50":179.0,"70":229.0,"95":278.0,"120":322.0,"150":371.0,"185":424.0,"240":500.0,"300":576.0}}},"aluminum":{"B1":{"2":{"16":79.0,"25":105.0,"35":130.0,"50":157.0,"70":200.0,"95":242.0,"120":281.0,"150":323.0,"185":368.0,"240":433.0,"300":499.0},"3":{"16":71.0,"25":93.0,"35":116.0,"50":140.0,"70":179.0,"95":217.0,"120":251.0,"150":289.0,"185":330.0,"240":389.0,"300":447.0}},"B2":{"2":{"16":72.0,"25":94.0,"35":115.0,"50":138.0,"70":175.0,"95":210.0,"120":242.0,"150":277.0,"185":314.0,"240":368.0,"300":421.0},"3":{"16":64.0,"25":84.0,"35":103.0,"50":124.0,"70":156.0,"95":188.0,"120":216.0,"150":248.0,"185":281.0,"240":329.0,"300":377.0}},"C":{"2":{"16":84.0,"25":101.0,"35":126.0,"50":154.0,"70":198.0,"95":241.0,"120":280.0,"150":324.0,"185":371.0,"240":439.0,"300":508.0},"3":{"16":76.0,"25":90.0,"35":112.0,"50":136.0,"70":174.0,"95":211.0,"120":245.0,"150":283.0,"185":323.0,"240":382.0,"300":440.0}}}}};
// Tabela 40: temperatura ambiente no ar (referência 30 °C).
const temperature5410:Record<string,Record<string,number>>={
 'PVC 70 °C':{'10':1.22,'15':1.17,'20':1.12,'25':1.06,'30':1,'35':0.94,'40':0.87,'45':0.79,'50':0.71,'55':0.61,'60':0.50},
 'EPR / XLPE 90 °C':{'10':1.15,'15':1.12,'20':1.08,'25':1.04,'30':1,'35':0.96,'40':0.91,'45':0.87,'50':0.82,'55':0.76,'60':0.71,'65':0.65,'70':0.58,'75':0.50,'80':0.41}
};
// Tabela 42, linhas 1 e 2. Não cobre outras disposições de cabos.
const grouping5410:Record<string,Record<string,number>>={
 'bundle':{'1':1,'2':0.8,'3':0.7,'4':0.65,'5':0.6,'6':0.57,'7':0.54,'8':0.52,'9':0.5},
 'singleLayer':{'1':1,'2':0.85,'3':0.79,'4':0.75,'5':0.73,'6':0.72,'7':0.72,'8':0.71,'9':0.7}
};

type InstallationSettings={application:string;supply:string;voltage:string;voltageFN?:string;voltageFF?:string;method:string;temperature:string;groupMode:string;powerFactor:string;conductorMaterial:string;conductorInsulation:string;groupCount:string;wiring:string};
const defaultInstallation:InstallationSettings={application:'residential',supply:'single',voltage:'220',voltageFN:'',voltageFF:'',method:'B1',temperature:'30',groupMode:'bundle',powerFactor:'1',conductorMaterial:'copper',conductorInsulation:'PVC 70 °C',groupCount:'1',wiring:'phase-neutral'};
const installationStorageKey='ep_installation_v0716';
function readInstallation():InstallationSettings{try{const saved=JSON.parse(localStorage.getItem(installationStorageKey)||'null');return saved?{...defaultInstallation,...saved}:defaultInstallation}catch{return defaultInstallation}}
function InstallationSetup({settings,onChange,onSave,saving}:{settings:InstallationSettings;onChange:(s:InstallationSettings)=>void;onSave:()=>void;saving:boolean}){
 const update=(key:keyof InstallationSettings,value:string)=>onChange({...settings,[key]:value,...(key==='method'?{groupMode:'bundle'}:{})});
 const choices=(key:keyof InstallationSettings,items:{value:string;label:string}[],label:string)=><div role="group" aria-label={label} style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:6}}>{items.map(item=><button key={item.value} type="button" aria-pressed={settings[key]===item.value} className={settings[key]===item.value?'primary':'outline'} onClick={()=>update(key,item.value)}>{item.label}</button>)}</div>;
 return <section className="panel sizing-form ep-project-install"><h2>Instalação</h2>
 <div className="two"><div><span>Aplicação</span>{choices('application',[{value:'residential',label:'Residencial'},{value:'commercial',label:'Comercial'},{value:'industrial',label:'Industrial (baixa tensão)'}],'Tipo de instalação')}</div></div>
 <div className="two"><div><span>Tensão padrão dos circuitos (V)</span>{choices('voltage',Array.from(new Set([...['127', '220', '380', '440'],...(settings.voltage&&!['127', '220', '380', '440'].includes(settings.voltage)?[settings.voltage]:[])])).map(x=>({value:x,label:x+' V'})),'Tensão padrão dos circuitos (V)')}</div></div>
 <div className="two"><div><span>Tensão fase-neutro — VFN (V)</span>{choices('voltageFN',Array.from(new Set([...['127', '220', '254'],...(settings.voltageFN&&!['127', '220', '254'].includes(settings.voltageFN)?[settings.voltageFN]:[])])).map(x=>({value:x,label:x+' V'})),'Tensão fase-neutro — VFN (V)')}</div><div><span>Tensão fase-fase — VFF (V)</span>{choices('voltageFF',Array.from(new Set([...['220', '380', '440'],...(settings.voltageFF&&!['220', '380', '440'].includes(settings.voltageFF)?[settings.voltageFF]:[])])).map(x=>({value:x,label:x+' V'})),'Tensão fase-fase — VFF (V)')}</div></div>
 <details className="ep-details"><summary>Configurações técnicas avançadas</summary>
 {!['B1','B2','C'].includes(settings.method)&&<p className="hint" role="alert">Método anteriormente cadastrado ({settings.method}) não possui tabela de dimensionamento implementada. Selecione um método suportado após verificar a instalação física.</p>}
 <div><span>Método de referência</span>{choices('method',['B1','B2','C'].map(x=>({value:x,label:x})),'Método de referência')}</div>
 <div className="two"><div><span>Temperatura ambiente (°C)</span>{choices('temperature',['10','15','20','25','30','35','40','45','50','55','60','65','70','75','80'].map(x=>({value:x,label:x+' °C'})),'Temperatura ambiente')}</div><div><span>Disposição do agrupamento</span>{choices('groupMode',[{value:'bundle',label:'Feixe ou conduto fechado (tabela 42, linha 1)'},...(settings.method==='C'?[{value:'singleLayer',label:'Camada única sobre parede/piso (linha 2)'}]:[])],'Disposição do agrupamento')}</div></div>
 <h3>Parâmetros gerais dos circuitos</h3>
 <div className="two"><label>Fator de potência padrão<input type="number" min="0.01" max="1" step="0.01" value={settings.powerFactor} onChange={e=>update('powerFactor',e.target.value)}/></label><div><span>Material dos condutores</span>{choices('conductorMaterial',[{value:'copper',label:'Cobre'},{value:'aluminum',label:'Alumínio'}],'Material dos condutores')}</div></div>
 <div className="two"><div><span>Isolação</span>{choices('conductorInsulation',['PVC 70 °C','EPR / XLPE 90 °C','Outra — verificar tabela'].map(x=>({value:x,label:x})),'Isolação')}</div></div>
 {settings.supply==='two'&&<div><span>Composição dos condutores</span>{choices('wiring',[{value:'phase-neutral',label:'Fase + neutro'},{value:'phase-phase',label:'Duas fases (sem neutro)'}],'Composição dos condutores')}</div>}
 
 </details>
 <div className="ep-form-footer"><button type="button" className="primary" disabled={saving} onClick={onSave}>{saving?"Salvando...":"Salvar"}</button></div></section>
}
type BudgetItem={id:string;description:string;unit:string;quantity:number;unitPrice:number;itemType?:'material'|'labor';sourceRole?:string};
// Seção preliminar de PE pelo critério simplificado para mesmo material da fase.
// O projeto deve confirmar condições de instalação e eventual cálculo adiabático.
const standardPeSections=[1.5,2.5,4,6,10,16,25,35,50,70,95,120,150,185,240,300];
const peSection=(phase:number)=>{const required=phase<=16?phase:phase<=35?16:phase/2;return standardPeSections.find(v=>v>=required)||required;};
type CatalogDescription={unit?:string;unit_price?:number;category:string;name:string;section_mm2:number|null;nominal_a:number|null;poles:number|null;curve:string|null;material:string|null;insulation:string|null;active:boolean};
const catalogKey=(v:unknown)=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'');
const catalogCableDescription=(catalog:CatalogDescription[],section:number,material:string,insulation:string,color?:string)=>{
 const aliases:Record<string,string[]>={'azul-claro':['azul','azul claro'],verde:['verde'],amarelo:['amarelo'],preto:['preto'],branco:['branco'],vermelho:['vermelho']};
 const words=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 if(!color)return null; // sem cor conhecida, não selecionar um cabo arbitrário
 const matches=catalog.filter(x=>x.category==='cabo'&&x.active&&x.section_mm2!==null&&Math.abs(Number(x.section_mm2)-section)<0.001&&[catalogKey(material),catalogKey(material==='copper'?'cobre':material==='aluminum'?'alumínio':material)].includes(catalogKey(x.material))&&catalogKey(x.insulation)===catalogKey(insulation)&& (aliases[color]||[color]).some(v=>(' '+words(x.name)+' ').includes(' '+words(v)+' ')));
 return matches.length===1?matches[0].name:null;
};
const catalogBreakerDescription=(catalog:CatalogDescription[],breaker:number,poles:number,curve:string)=>{
 const matches=catalog.filter(x=>x.category==='disjuntor'&&x.active&&x.nominal_a!==null&&Math.abs(Number(x.nominal_a)-breaker)<0.001);
 const exact=matches.find(x=>(x.poles===null||Number(x.poles)===poles)&&(!x.curve||catalogKey(x.curve)===catalogKey(curve)));
 return exact?.name||null;
};
const loadActiveElectricalCatalog=async():Promise<CatalogDescription[]>=>{
 if(!supabase)return [];
 const {data,error}=await supabase.from('eletripro_personal_catalog').select('category,name,section_mm2,nominal_a,poles,curve,material,insulation,active,unit,unit_price').eq('active',true);
 // Catálogo não instalado ou inacessível: manter as descrições originais.
 if(error)return [];
 return (data||[]) as CatalogDescription[];
};
const budgetCableItems=(params:{length:number;size:number;material:string;insulation:string;circuit:string;wiring:string;breaker:number;curve:string;poles:number;catalog?:CatalogDescription[];connection?:string}):BudgetItem[]=>{
 const {length,size,material,insulation,circuit,wiring,breaker,curve,poles}=params;
 const catalog=params.catalog||[];
 const base=`Cabo flexível de ${material==='copper'?'cobre':'alumínio'} ${insulation}`;
 const fmtSize=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:2,minimumFractionDigits:1});
 const specs:{functionName:string;color:string;section:number}[]=[];
 const phaseColors:Record<string,string>={A:'preto',B:'branco',C:'vermelho'};
 const count=wiring==='three'?3:wiring==='phase-phase'?2:1;
 const connection=params.connection||('ABC'.slice(0,count));
 for(const phase of connection)if(phaseColors[phase])specs.push({functionName:'Fase '+phase,color:phaseColors[phase],section:size});
 if(wiring==='phase-neutral')specs.push({functionName:'Neutro',color:'azul-claro',section:size});
 if(circuit==='lighting')specs.push({functionName:'Retorno',color:'amarelo',section:size});
 else specs.push({functionName:'Proteção (PE)',color:'verde',section:peSection(size)});
 const stamp=Date.now().toString(36);
 const items:BudgetItem[]=specs.map((spec,i)=>({id:`cabo-${stamp}-${i}`,sourceRole:spec.functionName.startsWith('Fase')?(i===0?'phase':`phase-${i}`):spec.functionName==='Neutro'?'neutral':spec.functionName==='Retorno'?'return':'pe',description:catalogCableDescription(catalog,spec.section,material,insulation,spec.color)||`${base} ${fmtSize(spec.section)} mm² — ${spec.color} (cadastrar)`,unit:'m',quantity:Math.round(length*100)/100,unitPrice:0}));
 items.push({id:`dj-${stamp}`,description:catalogBreakerDescription(catalog,breaker,poles,curve)||`Disjuntor ${breaker} A · curva ${curve||'a confirmar'} (${poles} ${poles===1?'polo':'polos'}) (cadastrar)`,unit:'un',quantity:1,unitPrice:0});
 return items.map(item=>{const matches=catalog.filter(c=>c.name===item.description&&c.unit===item.unit);return {...item,unitPrice:matches.length===1?Number(matches[0].unit_price)||0:0}});
};
const moneyBR=(n:number)=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
// Busca tolerante a acentos e pontuação (especialmente telefone).
const normalizeClientSearch=(value:unknown)=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
const matchesClientSearch=(client:{name?:string|null;phone?:string|null;location?:string|null;email?:string|null},query:string)=>{const normalized=normalizeClientSearch(query.trim());if(!normalized)return true;const fields=[client.name,client.phone,client.location,client.email];if(fields.some(value=>normalizeClientSearch(value).includes(normalized)))return true;const digits=query.replace(/\D/g,'');return digits.length>=3&&fields.some(value=>String(value??'').replace(/\D/g,'').includes(digits));};

// v0.7.20 — Ambientes persistidos por projeto; area geometrica, sem dimensionamento automatico de cargas.
type SavedEnvironment={id:string;title:string;data:Record<string,unknown>};
const environmentTypes=['Sala','Quarto','Cozinha','Banheiro','Lavanderia','Corredor','Garagem','Área externa','Escritório','Outro'];
type RoomLoadKind='lighting'|'tug'|'tue';
const EXISTING_LIGHT_POINT_VA=100;
function existingLightingVA(value:unknown):number|null{
 if(value==null||String(value).trim()==='')return null;
 const n=Number(value);return Number.isSafeInteger(n)&&n>=0?n*EXISTING_LIGHT_POINT_VA:null;
}
function estimateRoom(room:SavedEnvironment){
 const d=room.data||{},w=Number(d.width),l=Number(d.length),kind=String(d.kind||'Outro');
 if(d.surveyMode==='existing'){
 const count=Number(d.outletCount);const outlets=Number.isInteger(count)&&count>=0?count:0;
 const tug=['Cozinha','Lavanderia'].includes(kind)?Math.min(outlets,3)*600+Math.max(0,outlets-3)*100:kind==='Banheiro'?outlets*600:outlets*100;
 const lighting=existingLightingVA(d.lightCount);
 return {area:0,perimeter:0,lighting,tug,outlets};
 }
 if(!(w>0&&l>0))return null;
 const area=w*l,perimeter=2*(w+l);
 // Valores de previsão em VA, sujeitos à revisão das condições particulares da NBR 5410.
 const lighting=area<=6?100:100+60*Math.floor((area-6)/4+1e-9);
 let outlets:number|null=null;
 if(['Sala','Quarto','Escritório'].includes(kind))outlets=Math.ceil((perimeter-1e-9)/5);
 else if(['Cozinha','Lavanderia'].includes(kind))outlets=Math.ceil((perimeter-1e-9)/3.5);
 else if(kind==='Banheiro')outlets=1;
 // Não inventar critérios automáticos para garagens, corredores e outras áreas.
 const tug=outlets===null?null:['Cozinha','Lavanderia'].includes(kind)?Math.min(outlets,3)*600+Math.max(0,outlets-3)*100:kind==='Banheiro'?600:outlets*100;
 return {area,perimeter,lighting,tug,outlets};
}
type SpecialCircuit={name:string;power:string};
const roomSpecials=(d:Record<string,unknown>):SpecialCircuit[]=>Array.isArray(d.specialCircuits)?(d.specialCircuits as unknown[]).filter(x=>x&&typeof x==='object').map(x=>({name:String((x as Record<string,unknown>).name||''),power:String((x as Record<string,unknown>).power??'')})):(String(d.specialName||'').trim()?[{name:String(d.specialName),power:String(d.specialPower??'')}]:[]);
type CircuitLoadLink={environmentId:string;kind:RoomLoadKind;specialIndex?:number;part?:number;allocatedVA?:number};
const loadKey=(link:CircuitLoadLink)=>`${link.environmentId}:${link.kind}${link.kind==='tue'?':'+(link.specialIndex??0):''}${link.kind==='tug'&&link.part!==undefined?':part'+link.part:''}`;
const roomLoadPower=(room:SavedEnvironment,link:CircuitLoadLink)=>link.kind==='tug'&&link.allocatedVA!==undefined?Number(link.allocatedVA):link.kind==='tue'?Number(roomSpecials(room.data||{})[link.specialIndex??0]?.power):estimateRoom(room)?.[link.kind];
function linkedLoads(links:CircuitLoadLink[],rooms:SavedEnvironment[]){
 const missing:string[]=[];let va=0;
 for(const link of links){const room=rooms.find(r=>r.id===link.environmentId);if(!room){missing.push(link.environmentId);continue}
 const value=roomLoadPower(room,link);if(value===null||value===undefined){missing.push(room.title);continue}va+=value;}
 return {va,missing};
}
function Environments({clientId,userId}:{clientId:string;userId:string}){
 const [surveyMode,setSurveyMode]=useState<'unset'|'design'|'existing'>(()=>{const v=localStorage.getItem('ep_room_mode_'+clientId);return v==='design'||v==='existing'?v:'unset'});
 const [outletCount,setOutletCount]=useState('');
 const [lightCount,setLightCount]=useState('');

 const [hasSpecial,setHasSpecial]=useState(false);
 const [specialCircuits,setSpecialCircuits]=useState<SpecialCircuit[]>([]);
 const existingMode=surveyMode==='existing';
 const chooseMode=(v:'design'|'existing')=>{setSurveyMode(v);localStorage.setItem('ep_room_mode_'+clientId,v);};
 const [rows,setRows]=useState<SavedEnvironment[]>([]);
 const [selectedId,setSelectedId]=useState<string|null>(null);
 const [editorOpen,setEditorOpen]=useState(false);
 const [viewMode,setViewMode]=useState(false);
 const [title,setTitle]=useState('');
 const [kind,setKind]=useState('Sala');
 const [width,setWidth]=useState('');
 const [length,setLength]=useState('');
 const [notes,setNotes]=useState('');
 const [projectId,setProjectId]=useState<string|null>(null);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState('');
 const request=React.useRef(0);
 useEffect(()=>{if(!selectedId)return;const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)reset()};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[selectedId,busy]);
 const parseDimension=(value:string)=>Number(value.trim().replace(',','.'));
 const w=width.trim()?parseDimension(width):NaN;
 const l=length.trim()?parseDimension(length):NaN;
 const dimensionsValid=Number.isFinite(w)&&w>0&&Number.isFinite(l)&&l>0;
 const area=dimensionsValid?w*l:null;
 const reset=()=>{setViewMode(false);setEditorOpen(false);setSelectedId(null);setTitle('');setKind('Sala');setWidth('');setLength('');setNotes('');setOutletCount('');setLightCount('');setHasSpecial(false);setSpecialCircuits([]);setStatus('Novo ambiente.');};
 const selectRow=(row:SavedEnvironment)=>{
  const d=row.data||{};
  setEditorOpen(true);setViewMode(true);setSelectedId(row.id);setTitle(row.title);
  if(d.surveyMode==='existing'||d.surveyMode==='design')chooseMode(d.surveyMode);
  setLightCount(d.lightCount==null?'':String(d.lightCount));
  setKind(typeof d.kind==='string'?d.kind:'Outro');
  setWidth(d.width===undefined?'':String(d.width));setLength(d.length===undefined?'':String(d.length));
  setNotes(typeof d.notes==='string'?d.notes:'');setOutletCount(d.outletCount===undefined?'':String(d.outletCount));const specials=roomSpecials(d);setHasSpecial(specials.length>0);setSpecialCircuits(specials);setStatus('Ambiente carregado.');
 };
 useEffect(()=>{
  const id=++request.current;
  setLoading(true);setRows([]);setProjectId(null);setSelectedId(null);setTitle('');setKind('Sala');setWidth('');setLength('');setNotes('');setStatus('');
  void (async()=>{
   if(!supabase)return;
   const {data:project,error:pe}=await supabase.from('eletripro_projects').select('id').eq('client_id',clientId).maybeSingle();
   if(id!==request.current)return;
   if(pe){setStatus('Erro ao localizar projeto: '+pe.message);setLoading(false);return;}
   if(!project){setStatus('Salve primeiro o Tipo de instalação para criar o projeto.');setLoading(false);return;}
   setProjectId(project.id);
   const {data,error}=await supabase.from('eletripro_environments').select('id,title,data').eq('project_id',project.id).order('created_at',{ascending:true});
   if(id!==request.current)return;
   if(error)setStatus('Erro ao carregar ambientes: '+error.message);
   else setRows((data||[]) as SavedEnvironment[]);
   setLoading(false);
  })();
  return()=>{request.current++};
 },[clientId,userId]);
 async function save(){
  if(!supabase||!projectId||busy||loading)return;
  if(!title.trim()){setStatus('Informe o nome do ambiente.');return;}
  if(!existingMode&&!dimensionsValid){setStatus('Informe comprimento e largura maiores que zero.');return;}
  if(existingMode&&(!Number.isInteger(Number(outletCount))||Number(outletCount)<0||outletCount.trim()==='')){setStatus('Informe a quantidade de tomadas de uso geral.');return;}
  if(existingMode&&existingLightingVA(lightCount)===null){setStatus('Informe uma quantidade inteira de pontos de luz, maior ou igual a zero.');return;}
  if(hasSpecial&&(!specialCircuits.length||specialCircuits.some(c=>!c.name.trim()||!(Number(c.power)>0)))){setStatus('Preencha o nome e a potência positiva de todos os circuitos específicos.');return;}
  setBusy(true);setStatus('');
  const data={kind,width:existingMode?null:w,length:existingMode?null:l,notes:notes.trim(),area:existingMode?null:Math.round(w*l*100)/100,surveyMode,outletCount:existingMode?Number(outletCount):null,lightCount:existingMode?Number(lightCount):null,lightVA:existingMode?existingLightingVA(lightCount):null,specialCircuits:hasSpecial?specialCircuits.map(c=>({name:c.name.trim(),power:Number(c.power)})):[],specialName:hasSpecial?specialCircuits[0]?.name.trim()||'':'',specialPower:hasSpecial?Number(specialCircuits[0]?.power)||null:null};
  const result=selectedId
   ?await supabase.from('eletripro_environments').update({title:title.trim(),data,updated_at:new Date().toISOString()}).eq('id',selectedId).eq('project_id',projectId).select('id,title,data').single()
   :await supabase.from('eletripro_environments').insert({project_id:projectId,title:title.trim(),data}).select('id,title,data').single();
  if(result.error)setStatus('Erro ao salvar ambiente: '+result.error.message);
  else if(result.data){const saved=result.data as SavedEnvironment;setRows(old=>selectedId?old.map(x=>x.id===saved.id?saved:x):[...old,saved]);setSelectedId(saved.id);setEditorOpen(false);setViewMode(false);setStatus('✓ Ambiente salvo com sucesso.');}
  setBusy(false);
 }
 async function remove(){
  if(!supabase||!selectedId||!projectId||busy||!window.confirm('Excluir este ambiente salvo?'))return;
  setBusy(true);const id=selectedId;
  const {error}=await supabase.from('eletripro_environments').delete().eq('id',id).eq('project_id',projectId);
  if(error)setStatus('Erro ao excluir ambiente: '+error.message);
  else{setRows(old=>old.filter(x=>x.id!==id));reset();setStatus('Ambiente excluído do Supabase.');}
  setBusy(false);
 }
 const totalArea=rows.reduce((sum,row)=>{const d=row.data||{};const a=Number(d.area);return sum+(Number.isFinite(a)&&a>0?a:0)},0);
 return <div style={{display:'grid',gap:16}}>
  <section className="panel"><div className="panel-heading"><div><h2>Ambientes do projeto</h2></div><button type="button" className="outline" onClick={()=>{reset();setViewMode(false);setEditorOpen(true)}} disabled={busy||loading||surveyMode==='unset'}><Plus size={16}/> Novo ambiente</button></div>
   <div className="ep-survey-choice"><strong>Tipo de levantamento</strong><div className="two"><button type="button" className={surveyMode==='design'?'primary':'outline'} onClick={()=>chooseMode('design')}>Projeto elétrico</button><button type="button" className={surveyMode==='existing'?'primary':'outline'} onClick={()=>chooseMode('existing')}>Casa construída</button></div><p className="hint">{surveyMode==='unset'?'Selecione uma opção para habilitar o formulário.':existingMode?'Informe a quantidade real de TUG, pontos de luz e circuitos de uso específico.':'Informe as dimensões para previsão de iluminação e TUG.'}</p></div>
   {loading?<p className="hint">Carregando ambientes...</p>:rows.length===0?<p className="hint">Nenhum ambiente cadastrado.</p>:<div className="ep-record-list">{rows.map((row,index)=><button key={row.id} type="button" className="ep-record" onClick={()=>selectRow(row)} disabled={busy}><span className="ep-record-number">{String(index+1).padStart(2,'0')}</span><span className="ep-record-name">{row.title}</span><span aria-hidden="true">›</span></button>)}</div>}
   {rows.length>0&&<p className="hint">{rows.length} ambiente(s) · Soma das áreas cadastradas: {totalArea.toLocaleString('pt-BR',{maximumFractionDigits:2})} m² (não desconta sobreposições).</p>}
   {status&&<p role="status" className="hint" style={{marginTop:12}}>{status}</p>}
  </section>
  {editorOpen&&<div className="ep-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)reset()}}><section className="panel sizing-form ep-editor-card ep-room-editor" role="dialog" aria-modal={true} aria-label={selectedId?'Editar ambiente':'Novo ambiente'}><div className="ep-editor-heading"><h2>{selectedId?(viewMode?title:'Editar ambiente'):'Novo ambiente'}</h2>{<button type="button" className="ep-close" aria-label="Fechar" onClick={reset} disabled={busy}><X size={20}/></button>}</div>
   {viewMode&&selectedId?<div className="ep-summary">
    {(()=>{const perimeter=dimensionsValid?2*(w+l):null;const points=perimeter===null?null:kind==='Banheiro'?1:kind==='Corredor'?1:Math.max(1,Math.ceil((perimeter-1e-9)/(kind==='Cozinha'||kind==='Lavanderia'?3.5:5)));const kitchen=['Cozinha','Lavanderia'].includes(kind);const tugVA=points===null?null:kitchen?Math.min(3,points)*600+Math.max(0,points-3)*100:kind==='Banheiro'?600:points*100;const lightingVA=area===null?null:area<=6?100:100+60*Math.floor((area-6)/4+1e-9);return <>
      <div className="ep-summary-grid">{existingMode?<><div><span>Quantidade de TUG</span><strong>{outletCount||'—'}</strong></div><div><span>Quantidade de pontos de luz</span><strong>{lightCount||'—'}</strong></div><div><span>Potência de iluminação</span><strong>{existingLightingVA(lightCount)===null?'A definir':`${existingLightingVA(lightCount)} VA`}</strong></div></>:<><div><span>Área</span><strong>{area===null?'—':`${area.toLocaleString('pt-BR',{maximumFractionDigits:2})} m²`}</strong></div><div><span>Perímetro</span><strong>{perimeter===null?'—':`${perimeter.toLocaleString('pt-BR',{maximumFractionDigits:2})} m`}</strong></div><div><span>Quantidade mínima de TUG</span><strong>{points??'—'}</strong></div><div><span>Potência mínima de TUG</span><strong>{tugVA===null?'—':`${tugVA} VA`}</strong></div><div><span>Quantidade mínima de pontos de luz</span><strong>1</strong></div><div><span>Potência mínima de iluminação</span><strong>{lightingVA===null?'—':`${lightingVA} VA`}</strong></div></>}</div>
      <p className="hint"></p>
     </>})()}

 <div className="ep-summary-actions"><button type="button" className="primary" onClick={()=>setViewMode(false)}>Editar</button><button type="button" className="outline" disabled={busy} onClick={()=>void remove()}>Excluir</button><button type="button" className="outline" onClick={reset}>Fechar</button></div>
   </div>:<div className="ep-edit-body ep-room-body">
   <label>Nome do ambiente<input maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Sala de estar"/></label>
   <label>Tipo de ambiente<select value={kind} onChange={e=>setKind(e.target.value)}>{environmentTypes.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
   {!existingMode&&<div className="two"><label>Largura (m)<input type="number" min="0.01" step="any" value={width} onChange={e=>setWidth(e.target.value)} placeholder="Ex.: 3,5"/></label><label>Comprimento (m)<input type="number" min="0.01" step="any" value={length} onChange={e=>setLength(e.target.value)} placeholder="Ex.: 4"/></label></div>}
   {existingMode&&<><div className="ep-room-quantities"><label>Tomadas (TUG)<input type="number" min="0" step="1" inputMode="numeric" value={outletCount} onChange={e=>setOutletCount(e.target.value)}/></label><label>Pontos de luz<input type="number" min="0" step="1" inputMode="numeric" value={lightCount} onChange={e=>setLightCount(e.target.value)}/></label></div><div className="sizing-metric ep-room-light"><span>Iluminação estimada<small>100 VA por ponto</small></span><strong>{existingLightingVA(lightCount)===null?'—':`${existingLightingVA(lightCount)} VA`}</strong></div><details className="ep-room-note"><summary>Critério de cálculo</summary><p>Estimativa de projeto; confirme a carga real e os requisitos aplicáveis da NBR 5410.</p></details></>}
   <div className="ep-special-entry"><strong>Circuito específico (TUE)</strong><div className="ep-special-buttons"><button type="button" className={hasSpecial?'primary':'outline'} aria-pressed={hasSpecial} onClick={()=>{setHasSpecial(true);setSpecialCircuits(old=>old.length?old:[{name:'',power:''}])}}>Sim</button><button type="button" className={!hasSpecial?'primary':'outline'} aria-pressed={!hasSpecial} onClick={()=>setHasSpecial(false)}>Não</button></div>
   {hasSpecial&&<><strong>Quantidade de circuitos</strong><div className="ep-special-count"><button type="button" className="outline" aria-label="Diminuir quantidade de circuitos específicos" disabled={specialCircuits.length<=1} onClick={()=>setSpecialCircuits(old=>old.slice(0,-1))}>−</button><output aria-live="polite">{specialCircuits.length}</output><button type="button" className="outline" aria-label="Aumentar quantidade de circuitos específicos" disabled={specialCircuits.length>=30} onClick={()=>setSpecialCircuits(old=>[...old,{name:'',power:''}])}>+</button></div>
   {specialCircuits.map((item,index)=><div className="ep-special-item" key={index}><strong>Circuito específico {index+1}</strong><div className="two"><label>Equipamento / nome<input value={item.name} onChange={e=>setSpecialCircuits(old=>old.map((x,i)=>i===index?{...x,name:e.target.value}:x))} placeholder="Ex.: Chuveiro"/></label><label>Potência aparente (VA)<input type="number" min="0" step="any" value={item.power} onChange={e=>setSpecialCircuits(old=>old.map((x,i)=>i===index?{...x,power:e.target.value}:x))} placeholder="Ex.: 5500"/></label></div></div>)}</>}
   </div>
   {!existingMode&&<div className="sizing-metric"><span>Área calculada</span><strong>{area===null?'—':area.toLocaleString('pt-BR',{maximumFractionDigits:2})+' m²'}</strong></div>}
   <label>Observações (opcional)<textarea rows={2} maxLength={2000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Informações do ambiente"/></label>
   </div>}{! (viewMode&&selectedId)&&<div className="ep-room-actions"><button type="button" className="primary" disabled={loading||busy||!projectId||!title.trim()||(!existingMode&&!dimensionsValid)||(existingMode&&(outletCount.trim()===''||existingLightingVA(lightCount)===null))} onClick={()=>void save()}>{busy?'Aguarde...':selectedId?'Atualizar ambiente':'Salvar ambiente'}</button>{selectedId&&<button type="button" className="outline" disabled={busy} onClick={()=>void remove()}>Excluir ambiente</button>}<button type="button" className="outline" onClick={reset} disabled={busy}>Cancelar</button></div>}</section></div>}
 </div>;
}
// Estimativa geométrica de percurso, NÃO uma medição do trajeto desde o QD.
// Hipótese transparente: 5 m de alimentação presumida + maior dimensão de cada ambiente atendido.
function estimateCircuitRoute(links:CircuitLoadLink[],rooms:SavedEnvironment[]){
 const unique=[...new Set(links.map(x=>x.environmentId))];
 if(!unique.length)return null;
 let sum=5;
 for(const id of unique){const room=rooms.find(x=>x.id===id);if(!room)return null;const w=Number(room.data?.width),l=Number(room.data?.length);if(!(w>0&&l>0))return null;sum+=Math.max(w,l)}
 return Math.ceil(sum*10)/10;
}
// Preferência de orçamento para circuitos terminais de 4 mm², condicionada a Ib ≤ In ≤ Iz.
function terminalBreakerRating(ratings:number[],section:number,ib:number,iz:number,minimum=0){
 const compatible=(n:number)=>n>=minimum&&n>=ib-1e-9&&n<=iz+1e-9;
 return section===4&&ratings.includes(32)&&compatible(32)?32:ratings.find(compatible);
}
function previewRoomSizing(kind:string,va:number,length:number,settings:InstallationSettings,title:string){
 const voltage=Number(settings.voltage),pf=Number(settings.powerFactor),group=grouping5410[settings.groupMode]?.[settings.groupCount],temp=temperature5410[settings.conductorInsulation]?.[settings.temperature];
 const supported=Boolean(ampacity5410[settings.conductorInsulation]?.[settings.conductorMaterial]?.[settings.method]?.['2'])&&group!==undefined&&temp!==undefined&&(settings.groupMode==='bundle'||(settings.method==='C'&&settings.groupMode==='singleLayer'));
 if(!supported||!(va>0&&voltage>0&&pf>0&&pf<=1))return null;
 const current=va/voltage;const minSize=settings.conductorMaterial==='aluminum'?16:kind==='lighting'?1.5:2.5;
 const rho=settings.conductorMaterial==='copper'?0.0175:0.0282,alpha=settings.conductorMaterial==='copper'?0.00393:0.00403,conductorTemp=settings.conductorInsulation==='PVC 70 °C'?70:90;
 const rhoOperating=rho*(1+alpha*(conductorTemp-20));const breakerRatings=[6,10,16,20,25,32,40,50,63,80,100,125];
 const kitchen=/cozinha|lavanderia|área de serviço/i.test(title);
 for(const [sizeStr,iz0] of Object.entries(ampacity5410[settings.conductorInsulation][settings.conductorMaterial][settings.method]['2']).sort(([a],[b])=>Number(a)-Number(b))){
  const size=Number(sizeStr);if(size<minSize)continue;
  const iz=Number(iz0)*group*temp;const drop=2*rhoOperating*length*current*pf/size/voltage*100;
  const minBreaker=kind==='lighting'?10:kind==='tug'&&kitchen?20:(kind==='tug'||kind==='tue')?16:6;
  const breaker=terminalBreakerRating(breakerRatings,size,current,iz,minBreaker);
  if(iz>=current&&breaker!==undefined)return {current,selectedSection:size,corrected:iz,drop:drop*voltage/100,pct:drop,breaker,curve:kind==='lighting'||kind==='tug'?'C':/chuveiro|torneira el[eé]trica|aquecedor resistivo|resist[eê]ncia/i.test(title)?'B':null};
 }
 return null;
}
type SavedCircuit={id:string;title:string;data:Record<string,unknown>};
// Fonte única de dimensionamento dos circuitos terminais do projeto.
// Nunca utiliza data.results como origem de seção ou disjuntor: resultados antigos
// são somente histórico. O mesmo cálculo alimenta Dimensionamento e Quadro.
function liveCircuitSizing(row:SavedCircuit,settings:InstallationSettings,rooms?:SavedEnvironment[]){
 const d=row.data||{};
 const kind=String(d.circuit||(/ilumina/i.test(row.title)?'lighting':'tug'));
 // Resolve a carga a partir dos ambientes atuais, quando disponíveis.
 // Nunca reutiliza o valor persistido como se fosse um cálculo atualizado.
 const linked=d.loadMode==='rooms'&&Array.isArray(d.loadLinks)&&rooms?linkedLoads(d.loadLinks as CircuitLoadLink[],rooms):null;
 if(linked&&linked.missing.length>0)return null;
 const va=linked?linked.va:Number(d.powerVA)>0?Number(d.powerVA):Number(d.power)>0?Number(d.power)/(Number(d.pf)||Number(settings.powerFactor)):NaN;
 // Dimensionar na tensão e com os condutores do circuito, não com a ligação geral.
 const wiring=String(d.wiring||settings.wiring||'phase-neutral');
 const voltage=wiring==='phase-neutral'
  ? (settings.supply==='single'?Number(settings.voltage):Number(settings.voltageFN))
  : Number(settings.voltageFF);
 if(!Number.isFinite(voltage)||voltage<=0)return null;
 const localSettings={...settings,voltage:String(voltage),conductorMaterial:String(d.material||settings.conductorMaterial),conductorInsulation:String(d.insulation||settings.conductorInsulation),groupCount:String(d.groupCount||settings.groupCount)};
 // A rotina preliminar usa dois condutores carregados. Circuitos trifásicos
 // exigem tabela de três condutores e não podem receber uma seleção incorreta.
 if(wiring==='three')return null;
 return previewRoomSizing(kind,va,0,localSettings,row.title);
}

function CircuitSizing({settings,clientId,userId}:{settings:InstallationSettings;clientId:string;userId:string}){
 const [editorOpen,setEditorOpen]=useState(false);
 const [viewMode,setViewMode]=useState(false);
 const [environmentId,setEnvironmentId]=useState(''),[loadLinks,setLoadLinks]=useState<CircuitLoadLink[]>([]),[loadMode,setLoadMode]=useState<'manual'|'rooms'>('manual'),[environmentOptions,setEnvironmentOptions]=useState<SavedEnvironment[]>([]),[materialSending,setMaterialSending]=useState(false);
 const [circuit,setCircuit]=useState('tug'),[power,setPower]=useState(''),[pf,setPf]=useState('1'),[length,setLength]=useState(''),[material,setMaterial]=useState('copper');
 const [wiring,setWiring]=useState('phase-neutral');
 const [insulation,setInsulation]=useState('PVC 70 °C'),[groupCount,setGroupCount]=useState('1');
  const [savedCircuits,setSavedCircuits]=useState<SavedCircuit[]>([]);
  const [selectedCircuitId,setSelectedCircuitId]=useState<string|null>(null);
  const [circuitTitle,setCircuitTitle]=useState('');
  const [lengthEstimated,setLengthEstimated]=useState(false);
  const [technicalValidated,setTechnicalValidated]=useState(false);
  const [circuitStatus,setCircuitStatus]=useState('');
  const [circuitBusy,setCircuitBusy]=useState(false);
  const [circuitLoading,setCircuitLoading]=useState(true);
  const circuitRequest=React.useRef(0);
  useEffect(()=>{if(!selectedCircuitId)return;const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!circuitBusy)clearCircuit()};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[selectedCircuitId,circuitBusy]);
  const clearCircuit=()=>{setViewMode(false);setEditorOpen(false);setSelectedCircuitId(null);setCircuitTitle('');setCircuit('tug');setPower('');setPf(settings.powerFactor);setLength('');setLengthEstimated(false);setTechnicalValidated(false);setMaterial('copper');setWiring('phase-neutral');setInsulation('PVC 70 °C');setGroupCount(settings.groupCount);setEnvironmentId('');setLoadLinks([]);setLoadMode('manual');setCircuitStatus('Novo circuito: preencha os dados e clique em Salvar circuito.');};
  // A lista e a janela de detalhes usam o dimensionamento calculado com os
  // mesmos parâmetros atuais da aba Tipo de instalação, não resultados antigos
  // persistidos em data.results. A edição utiliza esses mesmos parâmetros.
  const displayedSizing=(row:SavedCircuit)=>{
    const live=liveCircuitSizing(row,settings,environmentOptions);
    return live?{section:live.selectedSection,breaker:live.breaker}:null;
  };
  const selectSavedCircuit=(row:SavedCircuit)=>{
    const d=row.data||{};
    const val=(key:string,fallback:string)=>typeof d[key]==='string'?String(d[key]):fallback;
    setEditorOpen(true);setViewMode(true);setEnvironmentId(val('environmentId',''));setLoadLinks(Array.isArray(d.loadLinks)?(d.loadLinks as CircuitLoadLink[]):[]);setLoadMode(d.loadMode==='rooms'?'rooms':'manual');setSelectedCircuitId(row.id);setCircuitTitle(row.title);setCircuit(val('circuit',Array.isArray(d.loadLinks)&&d.loadLinks.some((x:CircuitLoadLink)=>x.kind==='lighting')?'lighting':'tug'));setPower(val('power',''));setPf(settings.powerFactor);setLength(val('length',''));setLengthEstimated(d.lengthEstimated===true);setTechnicalValidated(d.requiresTechnicalReview!==true);setMaterial(settings.conductorMaterial);setWiring(settings.wiring);setInsulation(settings.conductorInsulation);setGroupCount(settings.groupCount);setCircuitStatus('Circuito carregado.');
  };
  useEffect(()=>{
    const request=++circuitRequest.current;
    setCircuitLoading(true);setSavedCircuits([]);setSelectedCircuitId(null);setCircuitStatus('');
    void (async()=>{
      if(!supabase)return;
      const {data:project,error:pe}=await supabase.from('eletripro_projects').select('id').eq('client_id',clientId).maybeSingle();
      if(request!==circuitRequest.current)return;
      if(pe){setCircuitStatus('Erro ao localizar projeto: '+pe.message);setCircuitLoading(false);return}
      if(!project){setCircuitStatus('Salve primeiro o Tipo de instalação para criar o projeto.');setCircuitLoading(false);return}
      const rooms=await supabase.from('eletripro_environments').select('id,title,data').eq('project_id',project.id).order('created_at',{ascending:true});
      if(request!==circuitRequest.current)return;
      if(rooms.error)setCircuitStatus('Erro ao carregar ambientes: '+rooms.error.message);
      else setEnvironmentOptions((rooms.data||[]) as SavedEnvironment[]);
      const {data,error}=await supabase.from('eletripro_circuits').select('id,title,data').eq('project_id',project.id).order('created_at',{ascending:true});
      if(request!==circuitRequest.current)return;
      if(error)setCircuitStatus('Erro ao carregar circuitos: '+error.message);
      else setSavedCircuits((data||[]) as SavedCircuit[]);
      setCircuitLoading(false);
    })();
    return()=>{circuitRequest.current++};
  },[clientId,userId]);
  async function generateRoomCircuitDrafts(){
    if(!supabase||circuitBusy||circuitLoading)return;
    const existing=new Set(savedCircuits.flatMap(row=>row.data?.loadMode==='rooms'&&Array.isArray(row.data.loadLinks)?(row.data.loadLinks as CircuitLoadLink[]).map(loadKey):[]));
    const drafts:{title:string;data:Record<string,unknown>}[]=[];
    const missing:string[]=[];
    // Iluminação geral: consolidar todos os ambientes em um único circuito.
    // Não gerar outro circuito se já existir um circuito de iluminação no projeto.
    const lightingAlreadyExists=savedCircuits.some(row=>row.data?.circuit==='lighting'||row.title.toLocaleLowerCase('pt-BR').startsWith('iluminação'));
    if(!lightingAlreadyExists){
      const lightingLinks:CircuitLoadLink[]=[];
      let lightingVA=0;
      for(const room of environmentOptions){
        const value=estimateRoom(room)?.lighting;
        if(typeof value==='number'&&Number.isFinite(value)&&value>0){
          lightingLinks.push({environmentId:room.id,kind:'lighting'});
          lightingVA+=value;
        }
      }
      if(lightingLinks.length){
        const estimatedLength=null;const preliminary=previewRoomSizing('lighting',lightingVA,0,settings,'Iluminação Geral');
        drafts.push({title:'Iluminação Geral',data:{circuit:'lighting',environmentId:lightingLinks[0].environmentId,loadMode:'rooms',loadLinks:lightingLinks,power:'',manualPower:'',powerVA:lightingVA,pf:settings.powerFactor,length:estimatedLength?String(estimatedLength):'',lengthEstimated:estimatedLength!==null,material:settings.conductorMaterial,wiring:settings.wiring,insulation:settings.conductorInsulation,groupCount:settings.groupCount,panelPhase:null,panelConnection:null,results:preliminary||{current:null,selectedSection:null,corrected:null,drop:null,pct:null,breaker:null,curve:null},installationSnapshot:settings,requiresTechnicalReview:true}});
      }
    }
    // TUG: cozinha e lavanderia em grupos independentes; demais ambientes em TUG Geral.
    // Cada grupo é dividido em circuitos de até 2.200 VA, preservando a origem das cargas.
    const tugGroups=new Map<string,{name:string;links:CircuitLoadLink[];va:number}>();
    for(const room of environmentOptions){
      const estimate=estimateRoom(room);const va=estimate?.tug;
      if(!(typeof va==='number'&&Number.isFinite(va)&&va>0))continue;
      const normalized=(String(room.data?.kind||'')+' '+room.title).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
      const category=/cozinha/.test(normalized)?'Cozinha':/lavanderia|area de servico/.test(normalized)?'Lavanderia':'Geral';
      const key=category==='Geral'?'geral':category+':'+room.id;
      if(!tugGroups.has(key))tugGroups.set(key,{name:category==='Geral'?'TUG Geral':`TUG — ${room.title}`,links:[],va:0});
      const group=tugGroups.get(key)!;
      // A divisão é feita por potências previstas de tomadas, sem fracionar uma tomada.
      const count=Number(estimate?.outlets)||0;
      const points=Array.from({length:count},(_,i)=>category==='Geral'&&String(room.data?.kind||'')==='Banheiro'?600:(category!=='Geral'&&i<3?600:100));
      // Dados de levantamento existente podem divergir do modelo de pontos; manter o total informado.
      const totalPoints=points.reduce((a,b)=>a+b,0);
      if(Math.abs(totalPoints-va)>0.01){points.length=0;let remaining=va;while(remaining>0){const piece=Math.min(remaining,2200);points.push(piece);remaining-=piece;}}
      // Armazenar a distribuição de pontos por ambiente para não duplicar cargas.
      (group as typeof group & {points?:{room:SavedEnvironment;power:number;part:number}[]}).points??=[];
      points.forEach((power,i)=>(group as typeof group & {points:{room:SavedEnvironment;power:number;part:number}[]}).points.push({room,power,part:i}));
    }
    for(const group of tugGroups.values()){
      const points=(group as typeof group & {points?:{room:SavedEnvironment;power:number;part:number}[]}).points||[];
      let batches:{links:CircuitLoadLink[];va:number}[]=[];
      for(const point of points){
        let batch=batches[batches.length-1];
        if(!batch||batch.va+point.power>2200+1e-9){batch={links:[],va:0};batches.push(batch)}
        batch.va+=point.power;
        batch.links.push({environmentId:point.room.id,kind:'tug',part:point.part,allocatedVA:point.power});
      }
      for(const [i,batch] of batches.entries()){
        if(!batch.links.length||batch.links.every(link=>existing.has(loadKey(link))||existing.has(`${link.environmentId}:tug`)))continue;
        if(batch.links.some(link=>existing.has(loadKey(link))||existing.has(`${link.environmentId}:tug`))){missing.push(group.name+' (cargas já vinculadas; revise antes de gerar novamente)');continue}
        const title=group.name+(batches.length>1?` — Circuito ${i+1}`:'');
        const preliminary=previewRoomSizing('tug',batch.va,0,settings,title);
        drafts.push({title,data:{circuit:'tug',environmentId:batch.links[0].environmentId,loadMode:'rooms',loadLinks:batch.links,power:'',manualPower:'',powerVA:batch.va,pf:settings.powerFactor,length:'',lengthEstimated:false,material:settings.conductorMaterial,wiring:settings.wiring,insulation:settings.conductorInsulation,groupCount:settings.groupCount,panelPhase:null,panelConnection:null,results:preliminary||{current:null,selectedSection:null,corrected:null,drop:null,pct:null,breaker:null,curve:null},installationSnapshot:settings,requiresTechnicalReview:true}});
      }
    }
    for(const room of environmentOptions){
      for(const [index,special] of roomSpecials(room.data||{}).entries()){
        const link:CircuitLoadLink={environmentId:room.id,kind:'tue',specialIndex:index};
        if(existing.has(loadKey(link)))continue;
        const va=Number(special.power);
        if(!(Number.isFinite(va)&&va>0)){missing.push(room.title+' ('+(special.name||'TUE')+' sem potência válida)');continue}
        const title=`${special.name||'TUE'} — ${room.title}`;
        const preliminary=previewRoomSizing('tue',va,0,settings,title);
        drafts.push({title,data:{circuit:'tue',environmentId:room.id,loadMode:'rooms',loadLinks:[link],power:'',manualPower:'',powerVA:va,pf:settings.powerFactor,length:'',lengthEstimated:false,material:settings.conductorMaterial,wiring:settings.wiring,insulation:settings.conductorInsulation,groupCount:settings.groupCount,panelPhase:null,panelConnection:null,results:preliminary||{current:null,selectedSection:null,corrected:null,drop:null,pct:null,breaker:null,curve:null},installationSnapshot:settings,requiresTechnicalReview:true}});
      }
    }
    if(!drafts.length){setCircuitStatus(missing.length?'Revise as cargas: '+missing.join(', '):'Nenhuma carga nova disponível.');return}
    if(!window.confirm(`Criar ${drafts.length} circuitos? TUG por cozinha, lavanderia e demais ambientes, limitados a 2.200 VA por circuito. Comprimento não será utilizado no dimensionamento preliminar.`))return;
    setCircuitBusy(true);
    try{
      const {data:project,error:pe}=await supabase.from('eletripro_projects').select('id').eq('client_id',clientId).maybeSingle();
      if(pe||!project)throw new Error(pe?.message||'Projeto não encontrado.');
      const {data,error}=await supabase.from('eletripro_circuits').insert(drafts.map(d=>({...d,project_id:project.id}))).select('id,title,data');
      if(error)throw error;
      setSavedCircuits(old=>[...old,...(data||[]) as SavedCircuit[]]);
      setCircuitStatus(`${(data||[]).length} circuitos criados com cálculo automático quando possível.${missing.length?' Pendências: '+missing.join(', '):''}`);
    }catch(error){setCircuitStatus('Erro ao gerar circuitos: '+(error instanceof Error?error.message:String(error)))}
    finally{setCircuitBusy(false)}
  }
  async function saveCircuit(){
    if(!supabase||circuitBusy||circuitLoading)return;
    const title=circuitTitle.trim();
    if(!title){setCircuitStatus('Informe o nome do circuito.');return}
    if(!(loadMode==='rooms'?loadLinks.length>0&&roomCalculation.missing.length===0&&roomCalculation.va>0&&Number(settings.powerFactor)>0:Number.isFinite(Number(power))&&Number(power)>0)||(length.trim()!==''&&(!Number.isFinite(Number(length))||Number(length)<0))){setCircuitStatus('Informe uma potência positiva. O comprimento é opcional para este pré-dimensionamento.');return}
    if(loadMode==='rooms'){
      const conflicts=savedCircuits.filter(x=>x.id!==selectedCircuitId&&x.data?.loadMode==='rooms'&&Array.isArray(x.data.loadLinks)).flatMap(x=>(x.data.loadLinks as CircuitLoadLink[]).filter(y=>loadLinks.some(z=>loadKey(z)===loadKey(y))).map(y=>x.title));
      if(conflicts.length){setCircuitStatus('Carga já vinculada a outro circuito: '+[...new Set(conflicts)].join(', '));return}
      if(loadLinks.some(x=>x.kind!==circuit)||!['lighting','tug','tue'].includes(circuit)){setCircuitStatus('O tipo de carga deve corresponder ao tipo do circuito.');return}
    }
    setCircuitBusy(true);setCircuitStatus('');
    const {data:project,error:pe}=await supabase.from('eletripro_projects').select('id').eq('client_id',clientId).maybeSingle();
    if(pe||!project){setCircuitStatus(pe?'Erro: '+pe.message:'Salve primeiro o Tipo de instalação.');setCircuitBusy(false);return}
    const data={circuit,environmentId:environmentId||null,loadMode,loadLinks,power:powerForSizing,manualPower:power,powerVA:loadMode==='rooms'?roomCalculation.va:null,pf:settings.powerFactor,length,material:settings.conductorMaterial,wiring:settings.wiring,insulation:settings.conductorInsulation,groupCount:settings.groupCount,lengthEstimated, panelPhase:selectedCircuitId?(savedCircuits.find(x=>x.id===selectedCircuitId)?.data.panelPhase||'A'):'A',panelConnection:selectedCircuitId?(savedCircuits.find(x=>x.id===selectedCircuitId)?.data.panelConnection||null):null,results:{current,selectedSection,corrected,drop,pct,breaker:breakerCandidate,curve:tripCurve},installationSnapshot:settings,requiresTechnicalReview:!Boolean(coordinated)};
    const result=selectedCircuitId
      ?await supabase.from('eletripro_circuits').update({title,data,updated_at:new Date().toISOString()}).eq('id',selectedCircuitId).eq('project_id',project.id).select('id,title,data').single()
      :await supabase.from('eletripro_circuits').insert({project_id:project.id,title,data}).select('id,title,data').single();
    if(result.error)setCircuitStatus('Erro ao salvar circuito: '+result.error.message);
    else if(result.data){const saved=result.data as SavedCircuit;setSavedCircuits(old=>selectedCircuitId?old.map(x=>x.id===saved.id?saved:x):[...old,saved]);setSelectedCircuitId(saved.id);setEditorOpen(false);setViewMode(false);try{await syncCircuitMaterials(project.id,saved,undefined,settings,environmentOptions);await syncUnifiedBudget(project.id);setCircuitStatus('Circuito e materiais atualizados automaticamente.')}catch(e){setCircuitStatus('Circuito salvo, mas a atualização dos materiais falhou: '+(e instanceof Error?e.message:String(e)))}}
    setCircuitBusy(false);
  }
  async function deleteCircuit(){
    if(!supabase||!selectedCircuitId||circuitBusy||!window.confirm('Excluir este circuito salvo?'))return;
    setCircuitBusy(true);
    const id=selectedCircuitId;
    const {error}=await supabase.from('eletripro_circuits').delete().eq('id',id);
    if(error)setCircuitStatus('Erro ao excluir: '+error.message);
    else{setSavedCircuits(old=>old.filter(x=>x.id!==id));clearCircuit();try{const projectId=await ensureEletriProject(clientId,userId);await syncCircuitMaterials(projectId,null,id);await syncUnifiedBudget(projectId);setCircuitStatus('Circuito excluído e materiais vinculados removidos.')}catch(e){setCircuitStatus('Circuito excluído; confira materiais: '+(e instanceof Error?e.message:String(e)))}}
    setCircuitBusy(false);
  }

 async function sendSizingMaterials(items:BudgetItem[]){
   if(!supabase||materialSending||!selectedCircuitId)return;
   if(!window.confirm('Atualizar a lista de materiais deste circuito? Preços já cadastrados serão preservados.'))return;
   setMaterialSending(true);setCircuitStatus('Consolidando materiais...');
   try{
     const projectId=await ensureEletriProject(clientId,userId);
     const found=await supabase.from('eletripro_materials').select('id,source_key,description,quantity,unit,unit_price').eq('project_id',projectId).not('source_key','is',null);
     if(found.error)throw found.error;
     const existing=(found.data||[]) as GeneratedMaterial[];
     const circuitRows=existing.filter(x=>x.source_key?.startsWith(selectedCircuitId+':'));
     const desired=items.map((item,i)=>({...item,source_key:`${selectedCircuitId}:${item.id.startsWith('dj-')?'breaker':item.sourceRole||i}`}));
     for(const item of desired){
       const old=existing.find(x=>x.source_key===item.source_key);
       const payload={description:item.description,quantity:item.quantity,unit:item.unit};
       const result=old?await supabase.from('eletripro_materials').update(payload).eq('id',old.id).eq('project_id',projectId):await supabase.from('eletripro_materials').insert({project_id:projectId,...payload,unit_price:item.unitPrice,source_key:item.source_key});
       if(result.error)throw result.error;
     }
     const stale=circuitRows.filter(x=>!desired.some(d=>d.source_key===x.source_key));
     if(stale.length){const result=await supabase.from('eletripro_materials').delete().in('id',stale.map(x=>x.id)).eq('project_id',projectId);if(result.error)throw result.error;}
     setCircuitStatus(`${desired.length} materiais consolidados. Quantidades atualizadas sem alterar preços existentes.`);
   }catch(e){setCircuitStatus('Erro ao consolidar: '+(e instanceof Error?e.message:String(e)))}
   finally{setMaterialSending(false)}
 }
 const roomCalculation=linkedLoads(loadLinks,environmentOptions);
 const roomPowerW=roomCalculation.va*Number(settings.powerFactor);
 const powerForSizing=loadMode==='rooms'?(loadLinks.length>0&&roomCalculation.missing.length===0?String(roomPowerW):''):power;
 const {method,temperature,groupMode}=settings;
 const effectiveMaterial=settings.conductorMaterial;
 const effectiveInsulation=settings.conductorInsulation;
 const effectiveGroupCount=settings.groupCount;
 const effectivePf=settings.powerFactor;
 const effectiveWiring=settings.wiring==='three'?'phase-neutral':settings.wiring;
 const phases=effectiveWiring==='three'?'three':'single';
 const loaded=effectiveWiring==='three'?'3':'2';
 const voltage=settings.voltage;
 const num=(x:string)=>x.trim()===''?NaN:Number(x.replace(',','.'));
 const p=num(powerForSizing),v=num(voltage),f=num(effectivePf),l=num(length);
 const ft=temperature5410[effectiveInsulation]?.[temperature];
 const fg=grouping5410[groupMode]?.[effectiveGroupCount];
 const valid=Number.isFinite(p)&&p>0&&Number.isFinite(v)&&v>0&&Number.isFinite(f)&&f>0&&f<=1;
 const current=valid?p/(v*f*(phases==='three'?Math.sqrt(3):1)):null;
 const rho=effectiveMaterial==='copper'?0.0175:0.0282;
 const alpha=effectiveMaterial==='copper'?0.00393:0.00403;
 const conductorTemp=effectiveInsulation==='PVC 70 °C'?70:90;
 const rhoOperating=rho*(1+alpha*(conductorTemp-20));
 const minSection=effectiveMaterial==='aluminum'?16:(circuit==='lighting'?1.5:2.5);
 const supported=Boolean(ampacity5410[effectiveInsulation]?.[effectiveMaterial]?.[method]?.[loaded])&&ft!==undefined&&fg!==undefined&&
   (groupMode==='bundle'||(method==='C'&&groupMode==='singleLayer'))&&
   circuit!=='motor'&&circuit!=='feeder'&&circuit!=='other'&&phases!=='three';
 // Limite de 4% adotado automaticamente como critério provisório de estudo.
 // A aplicabilidade normativa e a queda acumulada precisam ser verificadas no projeto.
 const dropLimitNum=4;
 const lengthValid=true;
 const evaluate=(size:number,iz0:number)=>{
   const iz=iz0*ft!*fg!;
   // Modelo puramente resistivo na temperatura nominal do condutor, sem reatância.
   const delta=current===null||!(l>0)?NaN:2*rhoOperating*l*current*f/size;
   const percent=delta/v*100;
   return {size,iz0,iz,delta,percent,ampacityOk:current!==null&&iz>=current,dropOk:true};
 };
 const candidates=supported&&current!==null&&lengthValid
   ?Object.entries(ampacity5410[effectiveInsulation]?.[effectiveMaterial]?.[method]?.[loaded]||{})
      .map(([size,iz0])=>evaluate(Number(size),iz0))
      .sort((a,b)=>a.size-b.size)
      .filter(x=>x.size>=minSection)
   :[];
 const currentOnly=candidates.find(x=>x.ampacityOk)||null;
 const electricalCandidate=candidates.find(x=>x.ampacityOk&&x.dropOk)||null;
 // Lista de correntes nominais para o estudo; não garante disponibilidade comercial.
 const breakerRatings=[6,10,16,20,25,32,40,50,63,80,100,125];
 const kitchenLaundry=environmentOptions.some(r=>loadLinks.some(l=>l.environmentId===r.id)&&/cozinha|lavanderia|área de serviço/i.test(r.title+' '+String(r.data.kind||'')))||/cozinha|lavanderia|área de serviço/i.test(circuitTitle);
 const minBreaker=(_size:number)=>circuit==='lighting'?10:circuit==='tug'&&kitchenLaundry?20:(circuit==='tug'||circuit==='tue')?16:6;
 // Integração: testar cada seção comercial em ordem crescente, exigindo capacidade,
 // queda de tensão e um In que satisfaça Ib ≤ In ≤ Iz.
 const sharedSizing=valid?previewRoomSizing(circuit,Number(p)/Number(f),0,settings,circuitTitle):null;
 const coordinated=candidates.map(x=>({
   ...x,
   breaker:x.ampacityOk&&x.dropOk&&current!==null
     ?(terminalBreakerRating(breakerRatings,x.size,current,x.iz,minBreaker(x.size))??null)
     :null
 })).find(x=>x.breaker!==null)??null;
 const decisionSteps=candidates.filter(x=>coordinated?x.size<=coordinated.size:(electricalCandidate?x.size<=electricalCandidate.size: false)).map(x=>{
   const inRating=x.ampacityOk&&x.dropOk&&current!==null
     ?(terminalBreakerRating(breakerRatings,x.size,current,x.iz,minBreaker(x.size))??null):null;
   const reason=!x.ampacityOk?'Capacidade de corrente insuficiente':inRating===null?'Sem disjuntor compatível na lista':'Atende à capacidade de corrente e coordenação preliminar';
   return {...x,inRating,reason};
 });
 const candidate=sharedSizing?candidates.map(x=>({...x,breaker:sharedSizing.breaker})).find(x=>x.size===sharedSizing.selectedSection)??null:null;
 const selectedSection=candidate?.size??null;
 const base=candidate?.iz0??null;
 const corrected=candidate?.iz??null;
 const drop=candidate?.delta??null;
 const pct=candidate?.percent??null;
 // Avaliação preliminar para disjuntor conforme ABNT NBR NM 60898-1 / IEC 60898-1.
 // I2 = 1,45 In somente para a hipótese adotada; a curva é apenas pré-indicada.
 const breakerCandidate=candidate?.breaker??null;
 const breakerI2=breakerCandidate===null?null:1.45*breakerCandidate;
 const breakerBasicOk=breakerCandidate!==null&&current!==null&&corrected!==null&&current<=breakerCandidate&&breakerCandidate<=corrected;
 const breakerConventionalOk=breakerI2!==null&&corrected!==null&&breakerI2<=1.45*corrected;
 // A curva é apenas uma hipótese preliminar por categoria; cargas reais podem ter picos de partida.
 // O módulo não calcula curto-circuito nem verifica capacidade de interrupção.
 const tripCurve=(circuit==='lighting'||circuit==='tug')?'C':(circuit==='tue'&&/chuveiro|torneira el[eé]trica|aquecedor resistivo|resist[eê]ncia/i.test(circuitTitle))?'B':null;
 const raisedForBreaker=electricalCandidate!==null&&candidate!==null&&candidate.size>electricalCandidate.size;
 const noBreakerSolution=electricalCandidate!==null&&candidate===null;
 const noCompliantCandidate=supported&&current!==null&&!electricalCandidate;
 const fmt=(n:number,d=2)=>n.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
 const reset=()=>{setPower('');setPf(settings.powerFactor);setLength('');setGroupCount(settings.groupCount)};
 return <><section className="panel" style={{marginBottom:16}}><div className="panel-heading"><div><h2>Circuitos do projeto</h2></div><div className="ep-circuit-heading-actions"><button type="button" className="outline" disabled={circuitBusy||circuitLoading||!environmentOptions.length} onClick={()=>void generateRoomCircuitDrafts()}>Gerar circuitos dos ambientes</button><button type="button" className="outline" disabled={circuitBusy} onClick={()=>{clearCircuit();setViewMode(false);setEditorOpen(true)}}><Plus size={16}/> Novo circuito</button></div></div>
  {circuitLoading?<p className="hint">Carregando circuitos...</p>:savedCircuits.length===0?<p className="hint">Nenhum circuito salvo neste projeto.</p>:<div className="ep-circuit-list">{savedCircuits.map((x,i)=>{const sizing=displayedSizing(x);return <button type="button" key={x.id} className="ep-circuit-list-item" onClick={()=>selectSavedCircuit(x)}><span className="ep-circuit-index">{String(i+1).padStart(2,'0')}</span><span className="ep-project-circuit-info"><strong>{x.title}</strong>{sizing?<span className="ep-project-metrics"><span><small>Cabo</small><b>{String(sizing.section).replace('.',',')} mm²</b></span><span><small>Disjuntor</small><b>{sizing.breaker} A</b></span></span>:<small>Dimensionamento indisponível</small>}</span><span className="ep-circuit-arrow">›</span></button>})}</div>}
  </section>{editorOpen&&<div className="ep-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!circuitBusy)clearCircuit()}}><div className="ep-circuit-editor ep-circuit-compact" role="dialog" aria-modal={true} aria-label={selectedCircuitId?'Editar circuito':'Novo circuito'}><div className="ep-editor-heading"><h2>{selectedCircuitId?(viewMode?circuitTitle:'Editar circuito'):'Novo circuito'}</h2>{<button type="button" className="ep-close" aria-label="Fechar" disabled={circuitBusy} onClick={clearCircuit}><X size={20}/></button>}</div>{viewMode&&selectedCircuitId?<div className="ep-circuit-body"><section className="panel ep-circuit-details"><div className="ep-summary">
 <div className="ep-summary-grid"><div><span>Seção do condutor</span><strong>{(()=>{const row=savedCircuits.find(x=>x.id===selectedCircuitId);const n=row?displayedSizing(row)?.section:null;return n?`${fmt(n)} mm²`:'—'})()}</strong></div><div><span>Disjuntor</span><strong>{(()=>{const row=savedCircuits.find(x=>x.id===selectedCircuitId);const n=row?displayedSizing(row)?.breaker:null;return n?`${n} A`:'—'})()}</strong></div></div>
 <p className="hint">{circuit==='tug'&&/ilumina/i.test(circuitTitle)?'Atenção: este circuito está cadastrado como TUG, apesar do nome indicar iluminação. Clique em Editar e corrija o tipo para aplicar seção mínima de 1,5 mm². ':''}</p>
 <div className="ep-summary-actions"><button type="button" className="primary" onClick={()=>setViewMode(false)}>Editar</button><button type="button" className="outline" disabled={circuitBusy} onClick={()=>void deleteCircuit()}>Excluir</button><button type="button" className="outline" onClick={clearCircuit}>Fechar</button></div>
 </div></section></div>:<><div className="ep-circuit-body"><section className="panel ep-circuit-details"><label>Ambiente associado (opcional)<select value={environmentId} onChange={e=>setEnvironmentId(e.target.value)}><option value="">Sem ambiente associado</option>{environmentOptions.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
  <label>Nome do circuito<input value={circuitTitle} onChange={e=>setCircuitTitle(e.target.value)} placeholder="Ex.: C1 - Iluminação da sala"/></label>

  {circuitStatus&&<p className="hint" role="status">{circuitStatus}</p>}
  </section><div className="sizing-layout"><section className="panel sizing-form">
 <div className="ep-circuit-types"><strong>Tipo de circuito</strong><div role="group" aria-label="Tipo de circuito">{[['lighting','Iluminação'],['tug','TUG'],['tue','TUE'],['motor','Motor / máquina'],['feeder','Alimentador'],['other','Outro']].map(([next,label])=><button key={next} type="button" aria-pressed={circuit===next} className={circuit===next?'primary':'outline'} onClick={()=>{setCircuit(next);setLoadLinks(old=>old.filter(link=>link.kind===next));if(loadMode==='rooms'&&!['lighting','tug','tue'].includes(next))setLoadMode('manual')}}>{label}</button>)}</div></div>
 <div className="ep-load-links"><label>Origem da carga<select value={loadMode} onChange={e=>{setLoadMode(e.target.value as 'manual'|'rooms');setLoadLinks(old=>old.filter(link=>link.kind===circuit))}}><option value="manual">Informar potência manualmente</option><option value="rooms" disabled={!['lighting','tug','tue'].includes(circuit)}>Somar cargas dos ambientes</option></select></label>
 {loadMode==='rooms'&&<><p className="hint">{circuit==='lighting'?'Selecione somente cargas de iluminação.':'Selecione somente as cargas do tipo escolhido.'} Cada carga pode pertencer a apenas um circuito.</p>
 {environmentOptions.map(room=>{const estimate=estimateRoom(room);const specials=circuit==='tue'?roomSpecials(room.data||{}):[null];return <div className="ep-room-pick" key={room.id}><strong>{room.title}</strong>{specials.map((special,index)=>{const kind=circuit as RoomLoadKind;const link:CircuitLoadLink={environmentId:room.id,kind,...(kind==='tue'?{specialIndex:index}:{})};const va=kind==='tue'?Number(special?.power):estimate?.[kind];const valid=Number.isFinite(va)&&va>0;const selected=loadLinks.some(x=>loadKey(x)===loadKey(link));const alreadyLinked=savedCircuits.some(x=>x.id!==selectedCircuitId&&x.data?.loadMode==='rooms'&&Array.isArray(x.data.loadLinks)&&(x.data.loadLinks as CircuitLoadLink[]).some(y=>loadKey(y)===loadKey(link)||kind==='tug'&&y.environmentId===room.id&&y.kind==='tug'));return <label key={loadKey(link)}><input type="checkbox" disabled={!valid||alreadyLinked} checked={selected} onChange={e=>setLoadLinks(old=>e.target.checked?[...old,link]:old.filter(x=>loadKey(x)!==loadKey(link)))}/>{kind==='lighting'?'Iluminação':kind==='tue'?special?.name||'Uso específico':'Tomadas'} — {!valid?'Revisão manual':`${va} VA`}{alreadyLinked?' · Já vinculada a outro circuito':''}</label>})}</div>})}
 {loadLinks.some(link=>link.kind==='tug'&&link.part!==undefined)&&<p className="hint" role="note">Distribuição automática de tomadas: {loadLinks.filter(link=>link.kind==='tug').length} ponto(s), com potência individual vinculada. Para redistribuir os pontos, revise os ambientes e gere novamente os circuitos após excluir os anteriores.</p>}<div className="sizing-metric"><span>Carga total associada</span><strong>{loadLinks.length?`${roomCalculation.va.toLocaleString('pt-BR')} VA`:'—'}</strong></div>
 {roomCalculation.missing.length>0&&<p role="alert" className="sizing-warning">Existem ambientes removidos ou cargas sem estimativa. Revise as associações antes de salvar.</p>}
 <p className="hint">Para o dimensionamento preliminar, P = S × fator de potência geral. As cargas mínimas em VA não são tratadas diretamente como W.</p></>}
 </div>
 <h3>Dados elétricos</h3><p className="hint" role="note">Agrupamento: {settings.groupCount} circuito(s) · Temperatura: {settings.temperature} °C · Método: {settings.method}. Para alterar estes fatores, utilize a aba Tipo de instalação.</p><div className="two">{loadMode==='manual'&&<label>Potência ativa (W)<input type="number" min="0" step="any" value={power} onChange={e=>setPower(e.target.value)} placeholder="Ex.: 5400"/></label>}<label>Comprimento de ida (m)<input type="number" min="0" step="any" value={length} onChange={e=>{setLength(e.target.value);setLengthEstimated(false);setTechnicalValidated(false)}} placeholder="Ex.: 15"/></label></div>
 {lengthEstimated&&<p className="hint" role="note">Percurso estimado: 5 m de alimentação presumida + maior dimensão de cada ambiente atendido. Não representa distância real do quadro. Ajuste o comprimento após verificar o trajeto.</p>}{loadMode==='rooms'&&<button type="button" className="outline" onClick={()=>{const n=estimateCircuitRoute(loadLinks,environmentOptions);if(n!==null){setLength(String(n));setLengthEstimated(true);setTechnicalValidated(false)}}}>Recalcular comprimento estimado</button>}<details className="ep-details"><summary>Parâmetros gerais utilizados</summary><p className="hint">Tensão: {voltage} V · Método: {method} · Temperatura: {temperature} °C · Material: {effectiveMaterial==='copper'?'cobre':'alumínio'}. Altere os padrões em Tipo de instalação.</p></details></section>
 <section className="panel sizing-results"><h2>Seção do condutor</h2><p className="hint">Dimensionamento automático por corrente e capacidade corrigida, conforme Tipo de instalação. O comprimento não participa desta seleção; verifique a queda de tensão no projeto executivo.</p><div className="sizing-metric"><span>Corrente de projeto (Ib)</span><strong>{current===null?'—':`${fmt(current)} A`}</strong></div><div className="sizing-metric"><span>Seção do condutor/Bitola</span><strong>{selectedSection===null?'—':`${String(selectedSection).replace('.',',')} mm²`}</strong></div>
 {noCompliantCandidate&&<div className="sizing-warning"><strong>Nenhuma seção aprovada no modelo experimental</strong><p>Não foi encontrada seção que atenda simultaneamente à corrente e ao limite provisório de 4% dentro da base provisória. Não use esse resultado para especificação.</p></div>}
 {current!==null&&!supported&&<div className="sizing-warning"><strong>Condição não contemplada</strong><p>Esta condição não está coberta pelas tabelas e hipóteses implementadas. Não é possível pré-selecionar a seção automaticamente.</p></div>}
 {noBreakerSolution&&<div className="sizing-warning"><strong>Sem combinação preliminar de cabo e disjuntor</strong><p>Há seção que atende à corrente e à queda estimada, mas nenhuma das seções disponíveis permite um disjuntor da lista com Ib ≤ In ≤ Iz. Não selecione um disjuntor acima da capacidade corrigida do condutor.</p></div>}
 {selectedCircuitId&&candidate!==null&&breakerCandidate!==null&&Number.isFinite(l)&&l>0&&<div className="sizing-formula"><strong>Enviar materiais ao cadastro do projeto</strong><p className="hint">Cabos separados por função e cor, com metragem inicial igual ao comprimento de ida para cada condutor. Ajuste cada quantidade e preço em Materiais. Em iluminação, o retorno é estimado com o mesmo comprimento; confirme o percurso real. A seção do PE é preliminar. Não inclui perdas nem reserva técnica.</p><button type="button" className="primary" disabled={materialSending} onClick={()=>void (async()=>{const catalog=await loadActiveElectricalCatalog();await sendSizingMaterials(budgetCableItems({length:l,size:candidate.size,material:effectiveMaterial,insulation:effectiveInsulation,circuit,wiring:effectiveWiring,breaker:breakerCandidate,curve:tripCurve||'a confirmar',connection:(()=>{const row=savedCircuits.find(x=>x.id===selectedCircuitId);const choices=panelChoices(settings,effectiveWiring==='phase-neutral'?1:effectiveWiring==='phase-phase'?2:3);const stored=String(row?.data.panelConnection||row?.data.panelPhase||'A') as PanelConnection;return choices.includes(stored)?stored:choices[0]})(),poles:effectiveWiring==='phase-neutral'?1:effectiveWiring==='phase-phase'?2:3,catalog}));})()}>{materialSending?'Salvando...':'Consolidar materiais deste circuito'}</button></div>}
 {candidate!==null&&current!==null&&<details className="sizing-formula"><summary>Ver memória de seleção automática</summary>
 <p>1. Corrente de projeto: Ib = {fmt(current)} A. Seção mínima considerada: {String(minSection).replace('.',',')} mm².</p>
 <p>2. Capacidade corrigida: Iz = Iz₀ × Ft × Fg, com Ft = {fmt(ft!)} e Fg = {fmt(fg!)}.</p>
 <p>3. Para cada seção comercial, verificar Iz ≥ Ib, queda resistiva estimada ≤ 4% e existência de In na lista com Ib ≤ In ≤ Iz.</p>
 <div style={{overflowX:'auto'}}><table style={{width:'100%',fontSize:'0.85em',borderCollapse:'collapse'}}><thead><tr><th style={{textAlign:'left',padding:'6px'}}>Seção</th><th style={{textAlign:'left',padding:'6px'}}>Iz</th><th style={{textAlign:'left',padding:'6px'}}>Queda</th><th style={{textAlign:'left',padding:'6px'}}>Decisão</th></tr></thead><tbody>
 {decisionSteps.map(x=><tr key={x.size} style={{borderTop:'1px solid #444'}}><td style={{padding:'6px',whiteSpace:'nowrap'}} data-label='Seção'>{String(x.size).replace('.',',')} mm²</td><td style={{padding:'6px'}} data-label='Iz'>{fmt(x.iz)} A</td><td style={{padding:'6px'}} data-label='Queda'>{fmt(x.percent)}%</td><td style={{padding:'6px'}} data-label='Decisão'>{x.reason}{x.inRating!==null?` (In ${x.inRating} A)`:''}</td></tr>)}
 </tbody></table></div>
 <p><strong>Resultado:</strong> {String(candidate.size).replace('.',',')} mm² e disjuntor {breakerCandidate} A. {raisedForBreaker?'A seção aumentou para viabilizar a coordenação com disjuntor.':electricalCandidate&&currentOnly&&electricalCandidate.size>currentOnly.size?'A seção aumentou por queda de tensão.':'A primeira seção aprovada também permite a coordenação.'}</p>
 <small>Memória demonstrativa do modelo preliminar. Não substitui verificações normativas e características reais dos dispositivos.</small></details>}
 <div className="ep-breaker-section"><h2>Disjuntor</h2>
 <div className="sizing-metric"><span>Corrente nominal (In)</span><strong>{breakerCandidate===null?'—':`${breakerCandidate.toLocaleString('pt-BR',{maximumFractionDigits:0})} A`}</strong></div>
 <div className="sizing-metric"><span>Curva de disparo</span><strong>{breakerCandidate!==null&&tripCurve?`Curva ${tripCurve}`:'—'}</strong></div>
 </div>
 
  </section></div></div>
 <div className="ep-modal-actions ep-circuit-footer"><button type="button" className="outline" onClick={clearCircuit} disabled={circuitBusy}>Cancelar</button><button type="button" className="primary" disabled={circuitBusy||circuitLoading||!circuitTitle.trim()||!Number.isFinite(p)||p<=0||!Number.isFinite(l)||l<=0} onClick={()=>void saveCircuit()}>{circuitBusy?'Salvando...':selectedCircuitId?'Atualizar circuito':'Salvar circuito'}</button>{selectedCircuitId&&<button type="button" className="outline" disabled={circuitBusy} onClick={()=>void deleteCircuit()}>Excluir circuito</button>}</div></>}</div></div>}</>
}

type PanelConnection='A'|'B'|'C'|'AB'|'BC'|'CA'|'ABC';
// Fatores de demanda só podem reduzir cargas quando existe critério explícito no projeto.
type DemandCategory='lighting'|'tug'|'tue'|'other';
const demandCategory=(row:SavedCircuit):DemandCategory=>{
 const kind=String(row.data.circuit||'').toLowerCase();
 return kind==='lighting'?'lighting':kind==='tug'?'tug':kind==='tue'?'tue':'other';
};
const defaultDemandFactors:Record<DemandCategory,number>={lighting:1,tug:1,tue:1,other:1};
const demandLabels:Record<DemandCategory,string>={lighting:'Iluminação',tug:'TUG',tue:'TUE',other:'Outras cargas'};
const demandCategories:DemandCategory[]=['lighting','tug','tue','other'];
const normalizeDemandFactors=(input:unknown):Record<DemandCategory,number>=>{
 const raw=(input&&typeof input==='object'?input:{}) as Record<string,unknown>;
 return Object.fromEntries(demandCategories.map(k=>{const v=Number(raw[k]);return [k,Number.isFinite(v)&&v>0&&v<=1?v:1]})) as Record<DemandCategory,number>;
};

// Subclassificação informativa dos equipamentos. Não atribui fatores de simultaneidade sem metodologia aprovada.
type DemandGroup='lighting'|'tug_wet'|'tug_other'|'shower'|'electric_tap'|'cooking'|'air_conditioning'|'other_tue'|'other';
const demandGroupLabels:Record<DemandGroup,string>={lighting:'Iluminação',tug_wet:'TUG — cozinha/serviço',tug_other:'TUG — demais ambientes',shower:'Chuveiros elétricos',electric_tap:'Torneiras elétricas',cooking:'Cocção elétrica',air_conditioning:'Ar-condicionado',other_tue:'Outras TUE',other:'Outras cargas'};
const demandGroupOrder:DemandGroup[]=['lighting','tug_wet','tug_other','shower','electric_tap','cooking','air_conditioning','other_tue','other'];
const defaultGroupFactors=Object.fromEntries(demandGroupOrder.map(k=>[k,1])) as Record<DemandGroup,number>;
const normalizeGroupFactors=(raw:unknown)=>{const data=(raw&&typeof raw==='object'?raw:{}) as Record<string,unknown>;return Object.fromEntries(demandGroupOrder.map(k=>{const v=Number(data[k]);return [k,Number.isFinite(v)&&v>0&&v<=1?v:1]})) as Record<DemandGroup,number>};
const groupDemandFactor=(row:SavedCircuit,factors:Record<DemandGroup,number>)=>factors[demandGroup(row)];
// Perfil demonstrativo de fonte externa: CEDRAP NTC-D-04, revisão 02 (12/06/2025),
// tabelas 12 (iluminação + TUG por potência ativa instalada) e 13 (aquecimento por número de aparelhos).
// NÃO é tabela da CELESC nem aprovação automática para projetos em sua área de concessão.
const externalResidentialReference='CEDRAP NTC-D-04, revisão 02, 12/06/2025, tabelas 12–16 e item 9.5.6; uso como metodologia externa sujeito à validação de aplicabilidade pelo responsável técnico.';
const residentialLightingTugFactor=(installedKW:number)=>{
 const bands=[0.86,0.75,0.66,0.59,0.52,0.45,0.40,0.35,0.31,0.27];
 if(!(installedKW>0))return 1;
 return installedKW>10?0.24:bands[Math.min(9,Math.max(0,Math.ceil(installedKW)-1))];
};
const residentialHeatingFactor=(count:number)=>{
 const values=[1,1,0.84,0.76,0.70,0.65,0.60,0.57,0.54,0.52,0.49,0.48,0.46,0.45,0.44,0.43,0.42,0.41,0.40,0.40,0.39,0.39,0.39,0.38,0.38];
 if(count<=0)return 1;
 return values[Math.min(count,25)-1]??0.38;
};
// A CEDRAP separa fogões/cooktops (tabela 16) de fornos/secadoras/micro-ondas/lava-louças (tabela 15).
// Ar-condicionado residencial: FD = 1,00, item 9.5.6 (a tabela 18 é comercial).
const automaticApplianceClass=(row:SavedCircuit)=>{
 const name=String(row.title||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(demandGroup(row)==='air_conditioning')return 'residential_ac';
 if(demandGroup(row)==='cooking')return /fogao|cooktop|inducao/.test(name)?'stove':/forno|micro.?ondas/.test(name)?'oven':'unclassified';
 if(demandGroup(row)==='other_tue'&&/secadora|lava.?loucas|maquina de lavar loucas/.test(name))return 'oven';
 return 'unclassified';
};
type ApplianceKind='unclassified'|'heating'|'stove'|'oven'|'residential_ac'|'other';
type ApplianceEntry={kind:ApplianceKind;quantity:number};
const applianceKinds:ApplianceKind[]=['unclassified','heating','stove','oven','residential_ac','other'];
const applianceKindLabels:Record<ApplianceKind,string>={unclassified:'Não classificado (100%)',heating:'Chuveiro / torneira elétrica',stove:'Fogão / cooktop',oven:'Forno / micro-ondas / secadora / lava-louças',residential_ac:'Ar-condicionado residencial (100%)',other:'Outro equipamento (100%)'};
const normalizeApplianceEntries=(input:unknown):Record<string,ApplianceEntry>=>{
 const raw=input&&typeof input==='object'?input as Record<string,unknown>:{};
 const entries:Record<string,ApplianceEntry>={};
 for(const [id,value] of Object.entries(raw)){
  if(!value||typeof value!=='object')continue;
  const v=value as Record<string,unknown>,quantity=Number(v.quantity),kind=String(v.kind);
  if(applianceKinds.includes(kind as ApplianceKind)&&Number.isInteger(quantity)&&quantity>=1&&quantity<=100)
   entries[id]={kind:kind as ApplianceKind,quantity};
 }
 return entries;
};
const automaticOvenFactor=(count:number)=>count<=1?1:count<=4?0.70:count<=6?0.60:0.50;
const automaticStoveFactor=(count:number)=>{
 if(count<=1)return 1;
 const f=[1,0.60,0.48,0.40,0.37,0.35,0.33,0.32,0.31];
 return count<=9?f[count-1]:count<=11?0.30:count<=15?0.28:0.26;
};
const automaticResidentialFactors=(circuits:SavedCircuit[],entries:Record<string,ApplianceEntry>={})=>{
 // Um circuito corresponde a um aparelho somente mediante confirmação do responsável técnico.
 const lightingTug=circuits.filter(c=>['lighting','tug_wet','tug_other'].includes(demandGroup(c)));
 const installedKW=lightingTug.reduce((sum,c)=>sum+Number(c.data.power||0),0)/1000;
 const kindFor=(c:SavedCircuit):ApplianceKind=>entries[c.id]?.kind||'unclassified';
 const countFor=(kind:ApplianceKind)=>circuits.reduce((n,c)=>n+(kindFor(c)===kind?(Number.isInteger(entries[c.id]?.quantity)&&entries[c.id].quantity>=1&&entries[c.id].quantity<=100?entries[c.id].quantity:0):0),0);
 const heatingCount=countFor('heating');
 const stoveCount=countFor('stove');
 const ovenCount=countFor('oven');
 const airCount=countFor('residential_ac');
 const lt=residentialLightingTugFactor(installedKW),heat=residentialHeatingFactor(heatingCount);
 const stove=automaticStoveFactor(stoveCount),oven=automaticOvenFactor(ovenCount);
 const factors={...defaultGroupFactors,lighting:lt,tug_wet:lt,tug_other:lt,shower:heat,electric_tap:heat};
 const factorForCircuit=(c:SavedCircuit)=>{
  const kind=kindFor(c);
  if(kind==='heating')return heat;
  if(kind==='stove')return stove;
  if(kind==='oven')return oven;
  if(kind==='residential_ac')return 1;
  if(demandCategory(c)==='tue')return 1;
  return groupDemandFactor(c,factors);
 };
 return {factors,installedKW,heatingCount,stoveCount,ovenCount,airCount,stove,oven,factorForCircuit,kindFor};
};

const demandGroup=(row:SavedCircuit):DemandGroup=>{
 const kind=demandCategory(row),name=String(row.title||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(kind==='lighting')return 'lighting';
 if(kind==='tug')return /cozinha|lavanderia|area de servico|servico|copa/.test(name)?'tug_wet':'tug_other';
 if(kind==='tue'){
  if(/chuveiro|ducha/.test(name))return 'shower';
  if(/torneira/.test(name))return 'electric_tap';
  if(/fogao|cooktop|forno|inducao/.test(name))return 'cooking';
  if(/ar condicionado|ar-condicionado|split|climatiz/.test(name))return 'air_conditioning';
  return 'other_tue';
 }
 return 'other';
};
// Auditoria de demanda: classificação e potência aparente por circuito, sem inventar coeficientes normativos.
const demandCircuitVA=(row:SavedCircuit,defaultPf:number)=>{
 const va=Number(row.data.powerVA);
 if(Number.isFinite(va)&&va>0)return va;
 const w=Number(row.data.power),pf=Number(row.data.pf||defaultPf);
 return Number.isFinite(w)&&w>0&&Number.isFinite(pf)&&pf>0&&pf<=1?w/pf:0;
};
const demandCircuitSource=(row:SavedCircuit)=>Number(row.data.powerVA)>0?'Carga em VA registrada no circuito':'Potência W convertida usando fator de potência cadastrado';
const demandCircuitIssues=(row:SavedCircuit,defaultPf:number,rooms?:SavedEnvironment[])=>{
 const issues:string[]=[];
 if(!['lighting','tug','tue'].includes(String(row.data.circuit||'').toLowerCase()))issues.push('Tipo de circuito não classificado');
 if(!(row.data.loadMode==='rooms'&&rooms?linkedLoads((row.data.loadLinks||[]) as CircuitLoadLink[],rooms).va>0:demandCircuitVA(row,defaultPf)>0))issues.push('Potência aparente não disponível');
 if(row.data.loadMode==='rooms'&&rooms&&linkedLoads((row.data.loadLinks||[]) as CircuitLoadLink[],rooms).missing.length)issues.push('Ambiente ou potência vinculada indisponível');
 if(row.data.loadMode==='rooms'&&!Array.isArray(row.data.loadLinks))issues.push('Vínculo com ambientes incompleto');
 return issues;
};
const circuitDemandFactor=(row:SavedCircuit,factors:Record<DemandCategory,number>)=>factors[demandCategory(row)];
const circuitDemandCurrent=(row:SavedCircuit,factors:Record<DemandCategory,number>)=>panelCurrent(row)*circuitDemandFactor(row,factors);
const panelCurrent=(row:SavedCircuit)=>{const results=(row.data.results||{}) as Record<string,unknown>;const n=Number(results.current);return Number.isFinite(n)&&n>0?n:0};
// v0.7.49: corrente de cada ligação calculada a partir da potência aparente e tensão efetiva.
// Não substitui silenciosamente os resultados persistidos dos circuitos terminais.
const feederCircuitElectrical=(row:SavedCircuit,settings:InstallationSettings,rooms?:SavedEnvironment[])=>{
 const linked=row.data.loadMode==='rooms'&&Array.isArray(row.data.loadLinks)&&rooms?linkedLoads(row.data.loadLinks as CircuitLoadLink[],rooms):null;
 const linkedMissing=Boolean(linked?.missing.length)||Boolean(row.data.loadMode==='rooms'&&(!rooms||!Array.isArray(row.data.loadLinks)));
 const poles=panelPoles(row,settings);
 const va=linkedMissing?NaN:linked?linked.va:demandCircuitVA(row,Number(settings.powerFactor));
 const vfn=settings.supply==='single'?Number(settings.voltage):(Number(settings.voltageFN)||Number(settings.voltage));
 const vff=Number(settings.voltageFF);
 const voltage=poles===1?vfn:vff;
 const divisor=poles===3?Math.sqrt(3)*voltage:voltage;
 const current=va>0&&divisor>0?va/divisor:NaN;
 const saved=panelCurrent(row);
 const relativeDifference=Number.isFinite(current)&&current>0?Math.abs(saved-current)/current:Infinity;
 return {poles,va,voltage,current,saved,relativeDifference};
};
const panelPoles=(row:SavedCircuit,settings:InstallationSettings)=>{
 const wiring=String(row.data.wiring||settings.wiring);
 return wiring==='three'?3:wiring==='phase-phase'?2:1;
};
// Soma fasorial das correntes dos condutores: cargas FN, FF e trifásicas equilibradas.
// Atribui-se a cada circuito seu próprio fator de potência quando cadastrado.
// Em falta de FP individual, utiliza-se o FP geral. Correntes harmônicas não são modeladas.
type ComplexCurrent={re:number;im:number};
const phaseVectors=(rows:SavedCircuit[],settings:InstallationSettings,factor:(c:SavedCircuit)=>number,rooms?:SavedEnvironment[])=>{
 const phases=settings.supply==='three'?['A','B','C']:settings.supply==='two'?['A','B']:['A'];
 const angles:Record<string,number>={A:0,B:-2*Math.PI/3,C:2*Math.PI/3};
 // Em sistema bifásico de duas fases da rede trifásica, A/B têm 120° entre si.
 const vectors:Record<string,ComplexCurrent>=Object.fromEntries(phases.map(p=>[p,{re:0,im:0}]));
 const add=(p:string,amp:number,angle:number)=>{if(!vectors[p])return;vectors[p].re+=amp*Math.cos(angle);vectors[p].im+=amp*Math.sin(angle)};
 for(const row of rows){
  const choices=panelChoices(settings,panelPoles(row,settings));
  const stored=String(row.data.panelConnection||row.data.panelPhase||'');
  const connection=choices.includes(stored as PanelConnection)?stored:choices[0];
  const current=feederCircuitElectrical(row,settings,rooms).current*factor(row);
  const pfRaw=Number(row.data.pf||settings.powerFactor);
  const pf=Number.isFinite(pfRaw)&&pfRaw>0&&pfRaw<=1?pfRaw:1;
  const lag=Math.acos(pf);
  if(connection.length===1){add(connection,current,angles[connection]-lag);continue}
  if(connection.length===3){for(const phase of connection)add(phase,current,angles[phase]-lag);continue}
  const [first,second]=connection.split('');
  // Tensão entre fases Vfirst-Vsecond; corrente entra pela primeira e retorna pela segunda.
  const va={re:Math.cos(angles[first]),im:Math.sin(angles[first])};
  const vb={re:Math.cos(angles[second]),im:Math.sin(angles[second])};
  const angle=Math.atan2(va.im-vb.im,va.re-vb.re)-lag;
  add(first,current,angle);add(second,current,angle+Math.PI);
 }
 return vectors;
};
const phaseCurrents=(rows:SavedCircuit[],settings:InstallationSettings,factor:(c:SavedCircuit)=>number,rooms?:SavedEnvironment[])=>{
 const vectors=phaseVectors(rows,settings,factor,rooms);
 return Object.fromEntries(Object.entries(vectors).map(([p,v])=>[p,Math.hypot(v.re,v.im)])) as Record<string,number>;
};
// Limite superior conservador: soma dos módulos das correntes em cada condutor.
// Evita reduzir a seção do alimentador apenas por cancelamentos fasoriais presumidos.
const phaseCurrentUpperBounds=(rows:SavedCircuit[],settings:InstallationSettings,factor:(c:SavedCircuit)=>number,rooms?:SavedEnvironment[])=>{
 const phases=settings.supply==='three'?['A','B','C']:settings.supply==='two'?['A','B']:['A'];
 const totals:Record<string,number>=Object.fromEntries(phases.map(p=>[p,0]));
 for(const row of rows){
  const choices=panelChoices(settings,panelPoles(row,settings));
  const stored=String(row.data.panelConnection||row.data.panelPhase||'');
  const connection=choices.includes(stored as PanelConnection)?stored:choices[0];
  const current=feederCircuitElectrical(row,settings,rooms).current*factor(row);
  for(const p of connection){if(p in totals)totals[p]+=current;}
 }
 return totals;
};
const neutralCurrent=(rows:SavedCircuit[],settings:InstallationSettings,factor:(c:SavedCircuit)=>number,rooms?:SavedEnvironment[])=>{
 const vectors=phaseVectors(rows,settings,factor,rooms);
 const sum=Object.values(vectors).reduce((v,c)=>({re:v.re+c.re,im:v.im+c.im}),{re:0,im:0});
 return Math.hypot(sum.re,sum.im);
};
const panelChoices=(settings:InstallationSettings,poles:number):PanelConnection[]=>{
 if(settings.supply==='single')return ['A'];
 if(settings.supply==='two')return poles===2?['AB']:['A','B'];
 return poles===3?['ABC']:poles===2?['AB','BC','CA']:['A','B','C'];
};
function DistributionPanel({clientId,userId,settings}:{clientId:string;userId:string;settings:InstallationSettings}){
 const [rows,setRows]=useState<SavedCircuit[]>([]),[rooms,setRooms]=useState<SavedEnvironment[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [projectId,setProjectId]=useState('');
 const [distributionVisible,setDistributionVisible]=useState(true);
 useEffect(()=>{setDistributionVisible(true)},[clientId]);
 const [groupFactors,setGroupFactors]=useState<Record<DemandGroup,number>>(defaultGroupFactors);
 const [demandMode,setDemandMode]=useState<'conservative'|'documented'|'external_table'>('conservative');
 useEffect(()=>{let live=true;void(async()=>{try{const id=await ensureEletriProject(clientId,userId);if(!supabase)return;const [r,pr,er]=await Promise.all([supabase.from('eletripro_circuits').select('id,title,data').eq('project_id',id).order('created_at',{ascending:true}),supabase.from('eletripro_projects').select('installation').eq('id',id).single(),supabase.from('eletripro_environments').select('id,title,data').eq('project_id',id)]);if(r.error)throw r.error;if(pr.error)throw pr.error;if(er.error)throw er.error;if(live){const freshRooms=(er.data||[]) as SavedEnvironment[];
 setRooms(freshRooms);
 setRows(((r.data||[]) as SavedCircuit[]).map(c=>{
  const d=c.data;
  if(d.loadMode!=='rooms'||!Array.isArray(d.loadLinks))return c;
  const linked=linkedLoads(d.loadLinks as CircuitLoadLink[],freshRooms);
  return {...c,data:{...d,powerVA:linked.missing.length?NaN:linked.va,power:linked.missing.length?NaN:linked.va*(Number(d.pf)||Number(settings.powerFactor))}};
 }));setProjectId(id);setGroupFactors(normalizeGroupFactors(pr.data?.installation?.demandGroupFactors));setDemandMode(pr.data?.installation?.demandMode==='external_table'?'external_table':pr.data?.installation?.demandMode==='documented'?'documented':'conservative')}}catch(e){if(live)setMessage('Erro ao carregar quadro: '+String(e))}finally{if(live)setLoading(false)}})();return()=>{live=false}},[clientId,userId]);
 const phases=settings.supply==='three'?['A','B','C']:settings.supply==='two'?['A','B']:['A'];
 const optionsFor=(row:SavedCircuit)=>panelChoices(settings,panelPoles(row,settings));
 const circuitAmps=(row:SavedCircuit)=>feederCircuitElectrical(row,settings,rooms).current;
 const connectionFor=(row:SavedCircuit):PanelConnection=>{
  const options=optionsFor(row);const saved=String(row.data.panelConnection||row.data.panelPhase||'A') as PanelConnection;
  return options.includes(saved)?saved:options[0];
 };
 async function persistChanges(changes:{id:string;connection:PanelConnection}[]){
  if(!supabase||!projectId||busy||changes.length===0)return;
  setBusy(true);setMessage('');
  let next=[...rows];let updated=0;
  for(const change of changes){
   const row=next.find(x=>x.id===change.id);if(!row)continue;
   const data={...row.data,panelConnection:change.connection,panelPhase:change.connection};
   const result=await supabase.from('eletripro_circuits').update({data,updated_at:new Date().toISOString()}).eq('id',row.id).eq('project_id',projectId);
   if(result.error){setMessage(`Foram salvos ${updated} de ${changes.length} circuitos. Erro em ${row.title}: ${result.error.message}`);break}
   next=next.map(x=>x.id===row.id?{...x,data}:x);updated++;
  }
  setRows(next);setDistributionVisible(true);if(updated===changes.length)setMessage(updated===1?'Circuito atualizado.':`${updated} circuitos atualizados.`);setBusy(false);
 }
 const sums=Object.fromEntries(phases.map(p=>[p,rows.reduce((n,row)=>n+(connectionFor(row).includes(p)?circuitAmps(row):0),0)])) as Record<string,number>;
 const factorFor=(row:SavedCircuit)=>demandMode==='documented'?groupDemandFactor(row,groupFactors):1;
 const demandSums=phaseCurrents(rows,settings,factorFor,rooms);
 const incompleteForDistribution=rows.filter(row=>{
  const e=feederCircuitElectrical(row,settings,rooms);
  return !Number.isFinite(e.va)||e.va<=0||!Number.isFinite(circuitAmps(row))||circuitAmps(row)<=0||panelPoles(row,settings)>(settings.supply==='three'?3:settings.supply==='two'?2:1);
 });
 const calculateBalance=()=>{
  const loads=Object.fromEntries(phases.map(p=>[p,0])) as Record<string,number>;
  const assigned=new Map<string,PanelConnection>();
  const ordered=[...rows].sort((a,b)=>circuitAmps(b)*factorFor(b)-circuitAmps(a)*factorFor(a));
  for(const row of ordered){
   const amps=circuitAmps(row)*factorFor(row);
   const choices=optionsFor(row);
   const choice=[...choices].sort((a,b)=>{
    const maxA=Math.max(...phases.map(p=>loads[p]+(a.includes(p)?amps:0)));
    const maxB=Math.max(...phases.map(p=>loads[p]+(b.includes(p)?amps:0)));
    return maxA-maxB||a.localeCompare(b);
   })[0];
   assigned.set(row.id,choice);
   for(const p of phases)if(choice.includes(p))loads[p]+=amps;
  }
  return rows.filter(row=>assigned.get(row.id)!==connectionFor(row)).map(row=>({id:row.id,connection:assigned.get(row.id)!}));
 };
 const balance=()=>{
  if(busy||loading||!rows.length||incompleteForDistribution.length)return;
  void persistChanges(calculateBalance());
 };
 // Reequilibra automaticamente ao abrir o quadro ou mudar a modalidade/cargas.
 // Persistência só ocorre quando a atribuição calculada é diferente da salva.
 useEffect(()=>{
  if(loading||busy||!projectId||!rows.length||incompleteForDistribution.length)return;
  const changes=calculateBalance();
  if(changes.length)void persistChanges(changes);
 },[loading,projectId,settings.supply,rows.length]);
 const numberBR=(n:number)=>Number.isFinite(n)?n.toLocaleString('pt-BR',{maximumFractionDigits:1}):'—';
 const maximumDemandCurrent=Math.max(0,...phases.map(phase=>Number(demandSums[phase])||0));
 // Circuitos criados automaticamente ainda não possuem corrente, seção ou proteção calculadas.
 // Não permitir que esses registros sejam interpretados como carga nula ao pré-selecionar o DG.
 const incompleteCircuits=incompleteForDistribution;
 const generalBreakerCandidate=incompleteCircuits.length===0&&maximumDemandCurrent>0
  ?[10,16,20,25,32,40,50,63,80,100,125,160,200,225,250,315,400,500,630].find(rating=>rating>=maximumDemandCurrent)
  :undefined;
 return <section className="panel ep-distribution-modern"><div className="panel-heading"><h2>Quadro de distribuição</h2>{<button type="button" className="outline" disabled={busy||loading||!rows.length||incompleteForDistribution.length>0} onClick={balance}>Reequilibrar fases</button>}</div>
 {incompleteForDistribution.length>0&&<p role="alert" className="sizing-warning">Distribuição automática pendente: confira a potência, a tensão ou a compatibilidade de fases dos circuitos: {incompleteForDistribution.map(c=>c.title).join(', ')}.</p>}
 
 {loading?<p>Carregando...</p>:rows.length===0?<p>Nenhum circuito cadastrado.</p>:!distributionVisible?<p className="hint">Os circuitos cadastrados serão apresentados automaticamente.</p>:<div className="ep-distribution-list">{[...rows].sort((a,b)=>(Number(liveCircuitSizing(b,settings,rooms)?.breaker)||0)-(Number(liveCircuitSizing(a,settings,rooms)?.breaker)||0)||(Number(b.data.powerVA||b.data.power)||0)-(Number(a.data.powerVA||a.data.power)||0)).map((row,i)=>{const live=liveCircuitSizing(row,settings,rooms);const result={breaker:live?.breaker,selectedSection:live?.selectedSection};const poles=panelPoles(row,settings);const choices=optionsFor(row);return <div className="ep-distribution-item ep-panel-circuit" key={row.id}><span className="ep-record-number">{String(i+1).padStart(2,'0')}</span><div className="ep-panel-circuit-info"><strong>{row.title}</strong><small>Fase(s): {connectionFor(row)} · Disjuntor: {result.breaker?`${result.breaker} A`:'—'} · {poles} {poles===1?'polo':'polos'} · Bitola: {result.selectedSection?`${result.selectedSection} mm²`:'—'} · Ib: {circuitAmps(row)?`${numberBR(circuitAmps(row))} A`:'—'}</small></div><label>Fase(s)<select value={connectionFor(row)} disabled={busy||choices.length===1} onChange={e=>void persistChanges([{id:row.id,connection:e.target.value as PanelConnection}])}>{choices.map(p=><option key={p} value={p}>{p}</option>)}</select></label></div>})}</div>}
 {distributionVisible&&<><h3 className="ep-panel-subtitle">Resumo por fase</h3><div className="ep-summary-grid">{phases.map(p=><div key={p}><span>Corrente instalada — fase {p}</span><strong>{numberBR(sums[p])} A</strong><small>Corrente demandada: {numberBR(demandSums[p])} A</small></div>)}</div>
 <div className="ep-general-breaker"><strong>Disjuntor geral — pré-seleção por demanda</strong><p>{incompleteCircuits.length>0?'Pré-seleção bloqueada: existem circuitos sem dimensionamento validado':generalBreakerCandidate?`${generalBreakerCandidate} A`:'Demanda acima da faixa de pré-seleção'} · Corrente de demanda máxima por fase: {numberBR(maximumDemandCurrent)} A</p>{incompleteCircuits.length>0&&<p role="status" className="hint">Dimensione os circuitos pendentes antes de avaliar o disjuntor geral: {incompleteCircuits.map(c=>c.title).join(', ')}. A corrente mostrada acima é parcial e não representa a demanda total.</p>}<small>Pré-seleção: requer validação técnica.</small></div>
 </>}{message&&<p role="status">{message}</p>}</section>;
}


type FeederForm={demandFactor:string;length:string;voltage:string;powerFactor:string;maxDrop:string;groupCount:string;neutralSection:string;breaker:string;notes:string};
const feederDefault:FeederForm={demandFactor:'1',length:'15',voltage:'',powerFactor:'',maxDrop:'4',groupCount:'1',neutralSection:'',breaker:'',notes:''};
const feederBreakers=[10,16,20,25,32,40,50,63,80,100,125,160,200,225,250,315,400,500,630];
const feederFormat=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:2});
// CELESC N-321.0001, edição dezembro/2025, seção 5.3.2 e Tabela 01.
// Classificação preliminar por carga instalada para rede 220/380 V.
// Não inferir o padrão construtivo, demanda, disponibilidade de rede ou atendimento aprovado.
const celescEntryReference='CELESC N-321.0001 — dezembro/2025, item 5.3.2 e Tabela 01 (confirmar notas e condições locais)';
type CelescEntry={category:string;breakerIEC:number|null;entryPVC:number|null;entryXLPE:number|null;range:string;supply:string;notes:string};
function celescEntryClassification(installedKW:number,voltageFN:number,voltageFF:number):CelescEntry|null{
 if(!(installedKW>0&&installedKW<=75)||Math.abs(voltageFN-220)>5||Math.abs(voltageFF-380)>8)return null;
 const data:[number,string,string,number|null,string][]=[
  [11,'A1','single',50,'C ≤ 11 kW'],[13,'A2','single',63,'11 < C ≤ 13 kW'],
  [20,'B1','two',50,'13 < C ≤ 20 kW'],[25,'B2','two',63,'20 < C ≤ 25 kW'],
  [30,'C1','three',50,'25 < C ≤ 30 kW'],[42,'C2','three',63,'30 < C ≤ 42 kW'],
  [50,'C3','three',80,'42 < C ≤ 50 kW'],[65,'C4','three',100,'50 < C ≤ 65 kW'],
  [75,'C5','three',125,'65 < C ≤ 75 kW']];
 const row=data.find(([max])=>installedKW<=max+1e-9);
 if(!row)return null;
 const [,category,supply,breakerIEC,range]=row;
 // A Tabela 01 possui diferentes colunas para cada trecho e tipo de cabo.
 // Não apresentar bitola de ramal como PVC70 nem confundi-la com medição–QD.
 return {category,supply,breakerIEC,entryPVC:null,entryXLPE:null,range,notes:'Indicação por carga instalada. Conferir equipamentos bifásicos/trifásicos, demanda quando exigida, ramais e condições de rede.'};
}
type AutomaticSupplyResult={entry:CelescEntry|null;installedKW:number;supply:string|null;tripolar:boolean;requiresTechnicalReview:boolean;reason:string};
// CELESC: carga instalada é potência ATIVA (kW), não potência aparente (kVA).
// Iluminação/TUG dos ambientes são estimativas em VA; converter com FP explícito.
// TUE dos ambientes tem potência cadastrada em W, sem aplicar FP duas vezes.
// Nunca usar a carga antiga do circuito quando ele está vinculado a ambientes.
function circuitInstalledWatts(row:SavedCircuit,settings:InstallationSettings,rooms?:SavedEnvironment[]):number{
 const d=row.data||{};
 const pf=Number(d.pf??settings.powerFactor);
 if(!(pf>0&&pf<=1))return NaN;
 if(d.loadMode==='rooms'){
  if(!rooms||!Array.isArray(d.loadLinks))return NaN;
  let watts=0;
  for(const link of d.loadLinks as CircuitLoadLink[]){
   const room=rooms.find(r=>r.id===link.environmentId);
   if(!room)return NaN;
   const value=roomLoadPower(room,link);
   if(value==null||!Number.isFinite(Number(value))||Number(value)<0)return NaN;
   watts+=Number(value)*(link.kind==='tue'?1:pf);
  }
  return watts>0?watts:NaN;
 }
 const watts=Number(d.power),va=Number(d.powerVA);
 if(Number.isFinite(watts)&&watts>0)return watts;
 return Number.isFinite(va)&&va>0?va*pf:NaN;
}
function celescAutomaticSupply(circuits:SavedCircuit[],settings:InstallationSettings,rooms?:SavedEnvironment[]):AutomaticSupplyResult{
 const powers=circuits.map(c=>circuitInstalledWatts(c,settings,rooms));
 const kw=circuits.length&&powers.every(w=>Number.isFinite(w)&&w>0)?powers.reduce((a,b)=>a+b,0)/1000:NaN;
 const entry=celescEntryClassification(kw,Number(settings.voltageFN)||220,Number(settings.voltageFF)||380);
 const tripolar=circuits.some(c=>Number(c.data.panelPoles||c.data.poles||c.data.results?.poles)===3);
 // Um circuito tripolar exige três fases; a categoria por carga instalada não é alterada artificialmente.
 // A incompatibilidade deve permanecer explícita e bloquear a aprovação do alimentador.
 const requiresTechnicalReview=Boolean(tripolar&&entry&&entry.supply!=='three');
 return {entry,installedKW:kw,supply:entry?entry.supply:null,tripolar,requiresTechnicalReview,
  reason:requiresTechnicalReview?'Circuito tripolar requer fornecimento trifásico, mas a faixa de carga instalada indica '+entry?.category+'. Confirmar enquadramento e aprovação com a CELESC.':''};
}

// Uma revisão de dados impede tratar o cálculo do alimentador como atual após alterações.
function feederSourceRevision(circuits:SavedCircuit[],rooms:SavedEnvironment[],settings:InstallationSettings):string{
 const orderedCircuits=[...circuits].sort((a,b)=>a.id.localeCompare(b.id)).map(c=>[c.id,c.title,c.data]);
 const orderedRooms=[...rooms].sort((a,b)=>a.id.localeCompare(b.id)).map(r=>[r.id,r.title,r.data]);
 const {supply,voltage,voltageFN,voltageFF,powerFactor,method,temperature,groupMode,groupCount,conductorMaterial,conductorInsulation}=settings;
 return JSON.stringify({orderedCircuits,orderedRooms,supply,voltage,voltageFN,voltageFF,powerFactor,method,temperature,groupMode,groupCount,conductorMaterial,conductorInsulation});
}
function FeederPanel({clientId,userId,settings}:{clientId:string;userId:string;settings:InstallationSettings}){
 const [circuits,setCircuits]=useState<SavedCircuit[]>([]);
 const [feederRooms,setFeederRooms]=useState<SavedEnvironment[]>([]);
 const [length,setLength]=useState('15');
 const [projectId,setProjectId]=useState('');
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[message,setMessage]=useState('');
 const [details,setDetails]=useState(false);
 const [totalTerminalDrop,setTotalTerminalDrop]=useState('');
 const [shortCircuitChecked,setShortCircuitChecked]=useState(false);
 const [protectionChecked,setProtectionChecked]=useState(false);
 const [neutralChecked,setNeutralChecked]=useState(false);
 const [upstreamChecked,setUpstreamChecked]=useState(false);
 const [technicalReference,setTechnicalReference]=useState('');
 const [demandJustification,setDemandJustification]=useState('');
 const [groupFactors,setGroupFactors]=useState<Record<DemandGroup,number>>(defaultGroupFactors);
 const [demandMode,setDemandMode]=useState<'conservative'|'documented'|'external_table'>('conservative');
 const [applyDocumentedDemand,setApplyDocumentedDemand]=useState(false);
 const [applianceEntries,setApplianceEntries]=useState<Record<string,ApplianceEntry>>({});
 useEffect(()=>{let live=true;void(async()=>{try{
  const id=await ensureEletriProject(clientId,userId);
  const [pr,cr,er]=await Promise.all([supabase.from('eletripro_projects').select('installation').eq('id',id).single(),supabase.from('eletripro_circuits').select('id,title,data').eq('project_id',id),supabase.from('eletripro_environments').select('id,title,data').eq('project_id',id)]);
  if(pr.error)throw pr.error;if(cr.error)throw cr.error;if(er.error)throw er.error;
  if(live){setProjectId(id);setCircuits((cr.data||[]) as SavedCircuit[]);setFeederRooms((er.data||[]) as SavedEnvironment[]);const previous=pr.data?.installation?.feeder;if(previous?.length)setLength(String(previous.length));setGroupFactors(normalizeGroupFactors(pr.data?.installation?.demandGroupFactors));setDemandMode(pr.data?.installation?.demandMode==='external_table'?'external_table':pr.data?.installation?.demandMode==='documented'?'documented':'conservative');setDemandJustification(String(pr.data?.installation?.demandJustification||''));setApplyDocumentedDemand(pr.data?.installation?.applyDocumentedDemand===true);setApplianceEntries(normalizeApplianceEntries(pr.data?.installation?.demandAppliances));const validation=previous?.technicalValidation;setTotalTerminalDrop(validation?.terminalDropPercent!=null?String(validation.terminalDropPercent):'');setTechnicalReference(String(validation?.reference||''));/* Confirmações não são reaproveitadas automaticamente: cada nova sessão exige revisão. */}
 }catch(e){if(live)setMessage('Falha ao carregar alimentador: '+String(e))}finally{if(live)setLoading(false)}})();return()=>{live=false}},[clientId,userId]);
 const len=Number(length),voltage=Number(settings.voltage),pf=Number(settings.powerFactor);
 const voltageFN=Number(settings.voltageFN),voltageFF=Number(settings.voltageFF);
 const voltageConfirmed=settings.supply==='single'||(voltageFN>0&&voltageFF>0&&voltageFF>voltageFN);
 const sumPower=circuits.reduce((a,c)=>a+circuitInstalledWatts(c,settings,feederRooms),0);
 const sumVA=circuits.reduce((a,c)=>a+feederCircuitElectrical(c,settings,feederRooms).va,0);
 // A tabela CELESC usa carga instalada C em kW. Não usar a demanda reduzida do QD.
 // Potência do circuito é tratada pelo cadastro como W; verificar dados de placa/fator de potência.
 const automaticEntry=celescAutomaticSupply(circuits,settings,feederRooms);
 const installedKW=automaticEntry.installedKW;
 const celescEntry=automaticEntry.entry;

 const autoResidential=automaticResidentialFactors(circuits,applianceEntries);
 const selectedFactors=demandMode==='external_table'?autoResidential.factors:groupFactors;
 const effectiveFactor=(c:SavedCircuit)=>demandMode==='conservative'?1:demandMode==='external_table'?autoResidential.factorForCircuit(c):groupDemandFactor(c,selectedFactors);
 const demandedVA=circuits.reduce((a,c)=>a+feederCircuitElectrical(c,settings,feederRooms).va*effectiveFactor(c),0);
 const demandAudit=circuits.map(c=>({c,category:demandCategory(c),group:demandGroup(c),va:feederCircuitElectrical(c,settings,feederRooms).va,issues:demandCircuitIssues(c,pf,feederRooms)}));
 const groupTotals=demandGroupOrder.map(group=>({group,items:demandAudit.filter(x=>x.group===group)})).filter(x=>x.items.length>0);
 const demandTotals=Object.fromEntries(demandCategories.map(k=>[k,demandAudit.filter(x=>x.category===k).reduce((a,x)=>a+x.va,0)])) as Record<DemandCategory,number>;
 const auditIssues=demandAudit.flatMap(x=>x.issues.map(issue=>`${x.c.title}: ${issue}`));
 const demand=sumVA>0?demandedVA/sumVA:1; // Demanda proposta, não necessariamente aplicada.
 const demandApplied=demandMode!=='conservative'&&applyDocumentedDemand;
 const appliedDemandedVA=demandApplied?demandedVA:sumVA;
 const appliedDemandFactor=sumVA>0?appliedDemandedVA/sumVA:1;
 // NBR 5410, Tabela 46: FN = 2; duas fases + N = 3; três fases + N = 3 ou 4.
 // Para trifásico com neutro e conteúdo harmônico não informado, reserva conservadora
 // para 4 carregados por fator 0,86 sobre a tabela de 3 carregados (6.2.5.6.1).
 const loaded=settings.supply==='single'?'2':'3';
 const harmonicNeutralFactor=settings.supply==='three'?0.86:1;
 const loadedDescription=settings.supply==='three'?'4 (hipótese conservadora; tabela 3 × 0,86)':loaded;
 const phaseDemand=phaseCurrents(circuits,settings,effectiveFactor,feederRooms);
 const phaseUpperBounds=phaseCurrentUpperBounds(circuits,settings,effectiveFactor,feederRooms);
 // A demanda só passa ao pré-dimensionamento após confirmação expressa da referência técnica.
 // A aplicabilidade normativa permanece sob responsabilidade do projetista.
 const phaseSizingBounds=phaseCurrentUpperBounds(circuits,settings,demandApplied?effectiveFactor:()=>1,feederRooms);
 const ib=Math.max(0,...Object.values(phaseSizingBounds));
 const neutralFundamental=neutralCurrent(circuits,settings,demandApplied?effectiveFactor:()=>1,feederRooms);
 // Critério preliminar conservador para a seção do neutro; não é a corrente fasorial prevista.
 const neutralIb=Math.max(neutralFundamental,...Object.values(phaseSizingBounds));
 const feederTopology=settings.supply==='three'?'L1 + L2 + L3 + N + PE':settings.supply==='two'?'L1 + L2 + N + PE':'L1 + N + PE';
 const method=settings.method,material=settings.conductorMaterial,insulation=settings.conductorInsulation;
 const table=ampacity5410[insulation]?.[material]?.[method]?.[loaded];
 const ft=temperature5410[insulation]?.[settings.temperature],fg=grouping5410[settings.groupMode]?.[settings.groupCount];
 const errors:string[]=[];
 if(!celescEntry)errors.push('Enquadramento CELESC não determinado: confirme carga instalada e tensões antes de validar o alimentador.');
 if(automaticEntry.requiresTechnicalReview)errors.push(automaticEntry.reason);
 if(celescEntry&&settings.supply!==automaticEntry.supply)errors.push('Fornecimento diverge da proposta automática: revise as cargas e o quadro.');
 if(!voltageConfirmed)errors.push('Informe VFN e VFF válidas no Tipo de instalação para validar o alimentador multifásico.');
 if(settings.supply!=='single'&&voltageConfirmed&&Math.abs(voltageFF/voltageFN-Math.sqrt(3))>0.08)errors.push('Relação VFF/VFN incompatível com o modelo de fases defasadas de 120°. Revise o fornecimento.');
 if(circuits.some(c=>!(feederCircuitElectrical(c,settings,feederRooms).current>0)))errors.push('Existem circuitos sem corrente de projeto válida; revise o dimensionamento dos circuitos.');
 // Circuitos terminais não são recalculados/salvos automaticamente: divergência bloqueia a aprovação do alimentador.
 for(const c of circuits){
  const e=feederCircuitElectrical(c,settings,feederRooms);
  if(!(e.voltage>0&&Number.isFinite(e.current)&&e.current>0))errors.push(`${c.title}: tensão ou potência incompatível com a ligação elétrica; confirme VFN/VFF.`);
  else if(!liveCircuitSizing(c,settings,feederRooms))errors.push(`${c.title}: não foi possível determinar cabo e disjuntor com a ligação e os parâmetros atuais.`);
 }
 const reducedDemand=demandMode!=='conservative'&&circuits.some(c=>effectiveFactor(c)<1);
 if(demandMode==='documented'&&demandGroupOrder.some(k=>!Number.isFinite(groupFactors[k])||!(groupFactors[k]>0&&groupFactors[k]<=1)))errors.push('Os fatores por grupo devem estar entre 0 e 1.');
 if(reducedDemand&&demandMode==='documented'&&demandJustification.trim().length<12)errors.push('Informe a referência técnica dos fatores de demanda reduzidos na memória de cálculo.');
 if(!circuits.length)errors.push('Cadastre os circuitos terminais antes de dimensionar o alimentador.');
 if(auditIssues.length)errors.push('Existem pendências na auditoria de cargas. Consulte a memória de cálculo.');
 if(circuits.some(c=>!(feederCircuitElectrical(c,settings,feederRooms).va>0)))errors.push('Há circuitos sem potência aparente válida (VA) ou potência ativa conversível (W).');
 if(!(voltage>0&&pf>0&&pf<=1))errors.push('Revise tensão e fator de potência em Tipo de instalação.');
 if(!(len>0&&Number.isFinite(len)))errors.push('Informe uma distância positiva em metros.');
 if(!table||ft===undefined||fg===undefined)errors.push('Revise método de instalação, temperatura e agrupamento em Tipo de instalação.');
 if(material==='aluminum')errors.push('Dimensionamento automático de alumínio indisponível; requer validação técnica.');
 if(settings.supply!=='three'&&circuits.some(c=>panelPoles(c,settings)===3))errors.push('Existem circuitos tripolares em alimentação não trifásica; revise as ligações.');
 if(settings.supply==='single'&&circuits.some(c=>panelPoles(c,settings)===2))errors.push('Existem circuitos bipolares em alimentação monofásica; revise as ligações.');
 // Etapa G: auditoria de conexões e proteções antes de autorizar o salvamento.
 // A seleção visual de uma fase não substitui o registro de uma ligação elétrica válida.
 for(const c of circuits){
  const poles=panelPoles(c,settings);
  const choices=panelChoices(settings,poles);
  const stored=String(c.data.panelConnection||c.data.panelPhase||'');
  if(!stored)errors.push(`${c.title}: ligação de fase não confirmada no quadro de distribuição; atribua a ligação antes de dimensionar o alimentador.`);
  if(stored&&!choices.includes(stored as PanelConnection))errors.push(`${c.title}: ligação ${stored} incompatível com o fornecimento; revise o quadro de distribuição.`);
  const result=liveCircuitSizing(c,settings,feederRooms);
  const circuitBreaker=Number(result?.breaker);
  if(!Number.isFinite(circuitBreaker)||circuitBreaker<=0)errors.push(`${c.title}: disjuntor terminal não dimensionado.`);
  else if(feederCircuitElectrical(c,settings,feederRooms).current>circuitBreaker+1e-6)errors.push(`${c.title}: corrente de projeto recalculada supera o disjuntor terminal.`);
  const circuitSection=Number(result?.selectedSection);
  if(!Number.isFinite(circuitSection)||circuitSection<=0)errors.push(`${c.title}: seção do circuito terminal não dimensionada.`);
 }
 if(demandApplied&&demandMode==='documented'&&circuits.some(c=>effectiveFactor(c)<1&&['other_tue','other'].includes(demandGroup(c))))errors.push('Redução em Outras TUE/Outras cargas exige classificação explícita do equipamento e critério individual; não é seguro aplicar fator genérico por título.');
 if(demandApplied&&demandMode==='external_table'&&circuits.some(c=>applianceEntries[c.id]?.kind==='heating'&&Number(c.data.power||0)<=0))errors.push('Verifique a potência dos aparelhos de aquecimento.');
 if(demandApplied&&!reducedDemand)errors.push('Para aplicar demanda ao alimentador, informe ao menos um fator de grupo inferior a 1.');
 if(demandApplied&&demandMode==='external_table'&&circuits.some(c=>demandCategory(c)==='tue'&&(!applianceEntries[c.id]||!Number.isInteger(applianceEntries[c.id].quantity)||applianceEntries[c.id].quantity<1||applianceEntries[c.id].quantity>100)))errors.push('Classifique todas as TUE e confirme quantidade inteira de 1 a 100 aparelhos por circuito antes de aplicar a demanda automática.');
 if(demandApplied&&demandMode==='documented'){
  // A indicação genérica de uma norma não documenta um fator de demanda.
  // A referência é declarada pelo responsável técnico e não validada automaticamente.
  const reference=demandJustification.trim();
  if(/(?:n[ -]?321[. -]?0001|321[. -]?0001)/i.test(reference)&&!/(?:outra fonte|metodologia complementar|estudo específico|estudo especifico)/i.test(reference))errors.push('A CELESC N-321.0001 (dezembro/2025) não fornece uma tabela geral de fatores residenciais para iluminação, TUG e TUE. Indique uma metodologia complementar específica e verificável; a norma de padrão de entrada, isoladamente, não justifica redução por grupo.');
  if(!/(celesc|nbr|norma|manual|projeto)/i.test(reference)||!/(tabela|item|seção|secao|anexo|memória|memoria)/i.test(reference)||!/(19|20)\d{2}/.test(reference))
   errors.push('Para utilizar demanda reduzida, registre documento, ano/edição e tabela/item aplicável. A referência declarada não é verificada automaticamente.');
 }

 // Reserva conservadora de queda para circuitos terminais: 2% no alimentador,
 // sem alegar conformidade da queda total (ainda requer cálculo específico).
 const feederDropBudget=2;
 const rho=0.0225;
 const candidates=Object.entries(table||{}).map(([section,base])=>{
  const size=Number(section),iz=base*(ft||0)*(fg||0)*harmonicNeutralFactor;
  const drop=2*ib*rho*len/size; // Estimativa resistiva superior simplificada; não substitui cálculo vetorial de queda.
  const dropPercent=100*drop/(voltageFN>0?voltageFN:voltage);
  const breaker=feederBreakers.find(n=>n>=ib-1e-9&&n<=iz+1e-9);
  return {size,iz,dropPercent,breaker};
 }).filter(x=>x.size>=6).sort((a,b)=>a.size-b.size);
 // O orçamento preliminar de 2% é apenas deste trecho; a queda total precisa ser verificada.
 // Em sistemas desequilibrados, adota-se a maior corrente fasorial por fase para a ampacidade.
 // A queda estimada é resistiva e simplificada; reatância e impedância do neutro exigem revisão.
 const chosen=errors.length?undefined:candidates.find(x=>x.iz>=ib&&x.iz>=neutralIb&&x.dropPercent<=feederDropBudget&&x.breaker);
 const terminalBreakers=circuits.map(c=>({id:c.id,title:c.title,breaker:Number(liveCircuitSizing(c,settings,feederRooms)?.breaker)})).filter(c=>Number.isFinite(c.breaker)&&c.breaker>0);
 const largestTerminalBreaker=terminalBreakers.length?Math.max(...terminalBreakers.map(c=>c.breaker)):null;
 const coordinationStatus=!chosen?'pendente':terminalBreakers.length!==circuits.length?'incompleto':largestTerminalBreaker!==null&&chosen.breaker===largestTerminalBreaker?'nominais iguais':largestTerminalBreaker!==null&&chosen.breaker<largestTerminalBreaker?'geral nominalmente menor':'sem seletividade demonstrada';
 const terminalDropValue=totalTerminalDrop.trim()===''?NaN:Number(totalTerminalDrop);
 const totalDrop=chosen&&Number.isFinite(terminalDropValue)?chosen.dropPercent+terminalDropValue:NaN;
 const overloadI2=chosen?1.45*chosen.breaker:NaN; // Somente para disjuntor IEC 60898-1; não presumir outras curvas/dispositivos.
 const overloadI2Limit=chosen?1.45*chosen.iz:NaN;
 // Hipótese explícita: I₂ = 1,45 × In apenas para disjuntores IEC 60898-1.
 // A conferência numérica não substitui a identificação do dispositivo instalado.
 const overloadNominalPass=Boolean(chosen&&ib<=chosen.breaker+1e-9&&chosen.breaker<=chosen.iz+1e-9);
 const overloadI2Pass=Boolean(chosen&&Number.isFinite(overloadI2)&&overloadI2<=overloadI2Limit+1e-9);
 const coordinationAudit={generalBreaker:chosen?.breaker??null,largestTerminalBreaker,terminalBreakers,status:coordinationStatus,overloadNominalPass:chosen?overloadNominalPass:null,overloadI2Pass:chosen?overloadI2Pass:null,overloadI2Model:"IEC 60898-1 (hipótese; verificar dispositivo)",selectivityVerified:false,reason:'Correntes nominais não comprovam seletividade. Exige curvas e dados de curto-circuito dos dispositivos.'};
 const upstreamNominal=celescEntry?.breakerIEC??null;
 const upstreamNominalCompatible=Boolean(chosen&&upstreamNominal!==null&&chosen.breaker<=upstreamNominal);
 const validationIssues=[
  ...(!Number.isFinite(terminalDropValue)||terminalDropValue<0?['Informe a maior queda de tensão terminal verificada.']:[]),
  ...(Number.isFinite(totalDrop)&&totalDrop>4?['Queda total estimada acima de 4%; confirmar o limite normativo aplicável.']:[]),
  ...(!overloadNominalPass||!overloadI2Pass?['Coordenação de sobrecarga preliminar não satisfeita: verificar Ib ≤ In ≤ Iz e I₂ ≤ 1,45 × Iz.']:[]),
  ...(!shortCircuitChecked?['Falta comprovação de curto-circuito (Icc, capacidade de interrupção e atuação).']:[]),
  ...(!protectionChecked?['Falta comprovação de proteção contra choques, sobrecarga e dispositivo adotado.']:[]),
  ...(!neutralChecked?['Falta análise do neutro e harmônicas conforme cargas reais.']:[]),
  ...(!upstreamChecked?['Falta conferência do padrão CELESC e coordenação a montante.']:[]),
  ...(!upstreamNominalCompatible?['Disjuntor do QD excede o nominal do padrão ou padrão não determinado.']:[]),
  ...(technicalReference.trim().length<12?['Registre a referência das verificações técnicas.']:[])
 ];
 const technicalValidated=Boolean(chosen&&!errors.length&&!validationIssues.length);
 const neutral=chosen?.size||0,pe=chosen?peSection(chosen.size):0; // Neutro integral, sujeito a verificação de harmônicas.
 const fmt=(n:number)=>Number.isFinite(n)?feederFormat(n):'—';
 async function save(){
  if(!projectId||saving||!chosen||errors.length)return;
  setSaving(true);setMessage('');
  try{
   const pr=await supabase.from('eletripro_projects').select('installation').eq('id',projectId).eq('owner_id',userId).single();
   if(pr.error)throw pr.error;
   const installation={...(pr.data?.installation||{}),demandJustification:demandMode==='external_table'?externalResidentialReference:demandJustification,demandGroupFactors:selectedFactors,demandMode,demandAppliances:applianceEntries,applyDocumentedDemand:demandApplied,feeder:{length,demandFactor:String(appliedDemandFactor),voltage:String(voltage),powerFactor:String(pf),maxDrop:String(feederDropBudget),groupCount:settings.groupCount,breaker:String(chosen.breaker),neutralSection:String(neutral),notes:(demandMode==='external_table'?externalResidentialReference:demandJustification)||'Demanda conservadora de 100%; verificar concessionária e demais critérios.',technicalValidation:{status:technicalValidated?'verificacoes_declaradas':'pendente',terminalDropPercent:Number.isFinite(terminalDropValue)?terminalDropValue:null,totalDropPercent:Number.isFinite(totalDrop)?totalDrop:null,shortCircuitChecked,protectionChecked,neutralChecked,upstreamChecked,reference:technicalReference.trim(),issues:validationIssues,validatedAt:technicalValidated?new Date().toISOString():null,automaticallyVerified:false},calculation:{sourceRevision:feederSourceRevision(circuits,feederRooms,settings),coordinationAudit,installationAssumption:{method,description:method==='B1'?'Condutores isolados em eletroduto embutido em alvenaria (premissa residencial)':'Método informado em configurações avançadas; verificar instalação física',confirmedBySystem:false},celescEntry:celescEntry?{...celescEntry,installedKW,source:celescEntryReference}:null,power:sumPower,demand:appliedDemandFactor,demandedVA:appliedDemandedVA,proposedDemandFactor:demand,proposedDemandVA:demandedVA,phaseDemand,phaseUpperBounds,phaseSizingBounds,demandApplied,demandJustification:demandMode==='external_table'?externalResidentialReference:demandJustification,groupFactors:selectedFactors,automaticResidentialCircuitFactors:demandMode==='external_table'?circuits.map(c=>({id:c.id,title:c.title,category:autoResidential.kindFor(c),quantity:applianceEntries[c.id]?.quantity||0,factor:autoResidential.factorForCircuit(c)})):null,automaticResidentialAudit:demandMode==='external_table'?{installedKW:autoResidential.installedKW,heatingCount:autoResidential.heatingCount,stoveCount:autoResidential.stoveCount,ovenCount:autoResidential.ovenCount,airCount:autoResidential.airCount,stoveFactor:autoResidential.stove,ovenFactor:autoResidential.oven,source:externalResidentialReference,method:'fator específico por circuito, não fator único de TUE'}:null,neutralIb,neutralFundamental,feederTopology,supply:settings.supply,voltageFN,voltageFF,ib,section:chosen.size,iz:chosen.iz,dropPercent:chosen.dropPercent,pe,neutral,breaker:chosen.breaker,loaded:loadedDescription,harmonicNeutralFactor,method,material,insulation,temperature:settings.temperature,groupMode:settings.groupMode,groupCount:Number(settings.groupCount),updatedAt:new Date().toISOString()}}};
   const res=await supabase.from('eletripro_projects').update({installation,updated_at:new Date().toISOString()}).eq('id',projectId).eq('owner_id',userId);
   if(res.error)throw res.error;setMessage(technicalValidated?'✓ Dimensionamento salvo com verificações técnicas declaradas. A aprovação executiva permanece sob responsabilidade do profissional habilitado.':'✓ Pré-dimensionamento salvo com pendências técnicas identificadas. Não liberado para execução.');
  }catch(e){setMessage('Erro ao salvar: '+String(e))}finally{setSaving(false)}
 }
 return <section className="panel sizing-form"><h2>Alimentador geral do quadro de distribuição</h2>
 <p className="hint">A AjudaElétrica utiliza automaticamente os circuitos e os parâmetros de Tipo de instalação. O disjuntor indicado é o do quadro de distribuição, não o da caixa de medição.</p>
 {!celescEntry&&<p className="hint" role="alert">Sem classificação automática CELESC para esta carga/tensão. Não valide o alimentador até confirmar o fornecimento.</p>}
 <p className="hint"><strong>Composição do alimentador (fornecimento da concessionária): {feederTopology}.</strong> O campo ‘Composição dos condutores’ do cadastro de instalação se aplica aos circuitos internos e não altera a topologia do alimentador. A presença do neutro deve ser confirmada no padrão de fornecimento real.</p>
 <p className="hint" role="note">Tensão dos circuitos cadastrada: {fmt(voltage)} V. Alimentação: VFN {voltageFN>0?fmt(voltageFN):"não informada"} V; VFF {voltageFF>0?fmt(voltageFF):"não informada"} V. Os circuitos existentes não são convertidos automaticamente. Confira a tensão e a ligação de cada circuito antes do projeto executivo.</p>
 {loading?<p>Carregando circuitos...</p>:<>
 <div className="two"><label>Distância da caixa de medição até o QD (m)<input type="number" min="0.1" step="0.1" value={length} onChange={e=>{setLength(e.target.value);setMessage('')}}/></label></div>
 <div className="panel" style={{marginBottom:16}}>
 <h3>Enquadramento do padrão de entrada — CELESC (indicativo)</h3>
 <p className="hint">Este quadro é independente do alimentador interno do QD. A categoria usa a carga instalada C, sem fatores de demanda. Fonte: {celescEntryReference}. A classificação não substitui a conferência da edição vigente, do trecho físico, das notas e da aprovação pela concessionária.</p>
 <div className="ep-summary-grid">
  <div><span>Carga instalada considerada</span><strong>{fmt(installedKW)} kW</strong></div>
  <div><span>Categoria CELESC</span><strong>{celescEntry?.category||'Não determinada'}</strong></div>
  <div><span>Disjuntor IEC/DIN do padrão</span><strong>{celescEntry?celescEntry.breakerIEC+' A':'—'}</strong></div>
  <div><span>Ramal de entrada</span><strong>Conferir Tabela 01</strong></div>
  <div><span>Fornecimento proposto</span><strong>{celescEntry?(celescEntry.supply==='single'?'Monofásico':celescEntry.supply==='two'?'Bifásico':'Trifásico'):'—'}</strong></div>
 </div>
 {celescEntry?<p className="hint">Faixa: {celescEntry.range}. A seção dos ramais deve ser conferida na coluna apropriada da Tabela 01; não é a seção do alimentador interno. Disjuntor do padrão: {celescEntry.breakerIEC} A; disjuntor do QD: {chosen?chosen.breaker+' A':'a dimensionar'}.</p>:<p className="hint" role="status">Classificação indisponível para as tensões/cargas informadas ou fora do limite de 75 kW. Confirme a rede e a norma aplicável.</p>}
 </div>
 <h3>Alimentador interno — medição até QD (NBR 5410)</h3>
 <div className="ep-summary-grid">
 <div><span>Condutor de fase</span><strong>{chosen?fmt(chosen.size)+' mm²':'—'}</strong></div>
 <div><span>Disjuntor geral do QD</span><strong>{chosen?fmt(chosen.breaker||0)+' A':'—'}</strong></div>
 <div><span>Condutor neutro (preliminar)</span><strong>{chosen?fmt(neutral)+' mm²':'—'}</strong></div>
 <div><span>Condutor de proteção PE (preliminar)</span><strong>{chosen?fmt(pe)+' mm²':'—'}</strong></div>
 </div>
 <div className="panel"><h3>Coordenação dos disjuntores — verificação preliminar</h3>
 <div className="ep-summary-grid"><div><span>Disjuntor geral do QD</span><strong>{chosen?fmt(chosen.breaker||0)+' A':'—'}</strong></div><div><span>Maior disjuntor terminal</span><strong>{largestTerminalBreaker!==null?fmt(largestTerminalBreaker)+' A':'—'}</strong></div><div><span>Comparação nominal</span><strong>{coordinationStatus}</strong></div></div>
 <p className="hint" role="status">Correntes nominais iguais são permitidas quando os critérios de proteção e dimensionamento são atendidos. A seletividade <strong>não está demonstrada</strong> pela comparação nominal, mesmo quando o disjuntor geral é maior. Verificar curvas tempo-corrente, corrente de curto-circuito, capacidade de interrupção e coordenação do fabricante.</p>
 {details&&<div style={{overflowX:'auto'}}><table><thead><tr><th>Circuito terminal</th><th>Disjuntor</th><th>Comparação com geral</th></tr></thead><tbody>{terminalBreakers.map(c=><tr key={c.id}><td data-label='Circuito terminal'>{c.title}</td><td data-label='Disjuntor'>{fmt(c.breaker)} A</td><td data-label='Comparação com geral'>{chosen?(c.breaker===chosen.breaker?'Igual':c.breaker>chosen.breaker?'Maior':'Menor'):'Pendente'}</td></tr>)}</tbody></table></div>}
 </div>
 <button type="button" className="secondary" onClick={()=>setDetails(v=>!v)}>{details?'Ocultar memória de cálculo':'Mostrar memória de cálculo'}</button>
 {details&&<div className="panel"><h3>Auditoria automática das cargas</h3><p className="hint">A AjudaElétrica identifica o tipo e a potência aparente de cada circuito. Os ambientes vinculados alimentam os circuitos, mas não são somados novamente, evitando dupla contagem. A demanda por grupo é exibida para auditoria. O alimentador usa 100% das cargas por padrão; fatores documentados só entram no pré-dimensionamento com confirmação explícita do responsável técnico.</p>
 <div className="ep-summary-grid">{demandCategories.map(k=><div key={k}><span>{demandLabels[k]}</span><strong>{fmt(demandTotals[k])} VA</strong><small>{demandAudit.filter(x=>x.category===k).length} circuito(s)</small></div>)}</div>
 <p className="hint" role="status"><strong>Critério efetivamente aplicado:</strong> {demandApplied?'Fatores documentados confirmados':'100% da potência instalada (fatores propostos ainda não aplicados)'}. Potência usada no dimensionamento: {fmt(appliedDemandedVA)} VA. Potência com fatores propostos: {fmt(demandedVA)} VA.</p><h4>Equipamentos identificados automaticamente</h4><div style={{overflowX:'auto'}}><table><thead><tr><th>Grupo de carga</th><th>Circuitos</th><th>Potência (VA)</th><th>Demanda considerada (VA)</th></tr></thead><tbody>{groupTotals.map(({group,items})=><tr key={group}><td data-label='Grupo de carga'>{demandGroupLabels[group]}</td><td data-label='Circuitos'>{items.length}</td><td data-label='Potência (VA)'>{fmt(items.reduce((a,x)=>a+x.va,0))}</td><td data-label='Demanda considerada (VA)'>{fmt(items.reduce((a,x)=>a+x.va*effectiveFactor(x.c),0))}</td></tr>)}</tbody></table></div><p className="hint">A coluna demanda desta auditoria é uma simulação proposta; não é aplicada até a confirmação técnica. Cargas classificadas como Outras TUE/Outras cargas não podem receber redução genérica sem identificação específica. A identificação dos equipamentos usa o nome e o tipo dos circuitos. Confira as classificações abaixo; títulos genéricos podem exigir revisão. Os fatores por grupo são informativos por padrão; podem entrar no pré-dimensionamento somente com confirmação expressa e referência técnica documentada.</p><div style={{overflowX:'auto'}}><table><thead><tr><th>Circuito</th><th>Categoria</th><th>Equipamento identificado</th><th>Potência (VA)</th><th>Fator</th><th>Demanda (VA)</th><th>Origem</th></tr></thead><tbody>{demandAudit.map(({c,category,group,va})=><tr key={c.id}><td data-label='Circuito'>{c.title}</td><td data-label='Categoria'>{demandLabels[category]}</td><td data-label='Equipamento identificado'>{demandGroupLabels[group]}</td><td data-label='Potência (VA)'>{fmt(va)}</td><td data-label='Fator'>{fmt(effectiveFactor(c))}</td><td data-label='Demanda (VA)'>{fmt(va*effectiveFactor(c))}</td><td data-label='Origem'>{demandCircuitSource(c)}</td></tr>)}</tbody></table></div>
 {auditIssues.length>0?<div><strong>Pendências de cadastro</strong>{auditIssues.map((issue,i)=><p className="hint" key={i}>{issue}</p>)}</div>:<p className="hint">Todos os circuitos possuem categoria reconhecida e potência aparente disponível.</p>}
 </div>}
 {details&&<div className="panel"><h3>Auditoria de tensão e corrente por circuito</h3><p className="hint">Comparação informativa entre a corrente terminal salva e a corrente derivada da potência aparente e da tensão da ligação. Divergências superiores a 5% bloqueiam o salvamento; o circuito terminal precisa ser redimensionado individualmente.</p><div style={{overflowX:'auto'}}><table><thead><tr><th>Circuito</th><th>Ligação</th><th>Tensão (V)</th><th>VA</th><th>Ib dimensionado (A)</th><th>Ib por ligação (A)</th><th>Estado</th></tr></thead><tbody>{circuits.map(c=>{const e=feederCircuitElectrical(c,settings,feederRooms);return <tr key={c.id}><td data-label='Circuito'>{c.title}</td><td data-label='Ligação'>{String(c.data.panelConnection||c.data.panelPhase||'não atribuída')}</td><td data-label='Tensão (V)'>{fmt(e.voltage)}</td><td data-label='VA'>{fmt(e.va)}</td><td data-label='Ib dimensionado (A)'>{fmt(liveCircuitSizing(c,settings,feederRooms)?.current||NaN)}</td><td data-label='Ib por ligação (A)'>{fmt(e.current)}</td><td data-label='Estado'>{liveCircuitSizing(c,settings,feederRooms)&&Math.abs(liveCircuitSizing(c,settings,feederRooms)!.current-e.current)<=0.05*e.current?'Conferido':'Revisar circuito'}</td></tr>})}</tbody></table></div></div>}
 {details&&<div className="panel"><h3>Critérios de demanda por grupo</h3><p className="hint">Sem uma tabela de demanda aplicável e documentada, o modo conservador considera 100% das cargas. A AjudaElétrica não inventa fatores normativos.</p><p className="hint"><strong>Referência conferida:</strong> CELESC N-321.0001, dezembro/2025, estabelece critérios de fornecimento e dimensionamento do padrão de entrada, mas não apresenta tabela geral de fatores de demanda residenciais para iluminação, TUG e TUE. Portanto, citar somente essa norma não habilita redução automática do alimentador interno. A Tabela 04 trata especificamente de motores e não deve ser aplicada a chuveiros, tomadas ou iluminação.</p>
 <label>Metodologia<select value={demandMode} onChange={e=>{setDemandMode(e.target.value as 'conservative'|'documented'|'external_table');setApplyDocumentedDemand(false)}}><option value="conservative">Conservadora — 100% das cargas</option><option value="documented">Fatores por grupo — critérios documentados pelo responsável técnico</option><option value="external_table">Cálculo automático demonstrativo — tabelas externas CEDRAP (exige validação)</option></select></label>
 {demandMode==='external_table'&&<div className="panel"><h4>Cadastro estruturado de equipamentos</h4><p className="hint">Classifique cada TUE e informe quantos aparelhos efetivamente estão ligados ao circuito. A classificação sugerida pelo título é apenas uma indicação, não altera o cálculo até você selecioná-la. Quantidade é usada na tabela de simultaneidade; a potência do circuito continua sendo a soma registrada, sem multiplicação adicional. Selecione "Outro" quando a tabela não se aplicar.</p><div style={{overflowX:'auto'}}><table><thead><tr><th>Circuito TUE</th><th>Sugestão pelo nome</th><th>Classificação confirmada</th><th>Quantidade de aparelhos</th><th>Fator calculado</th></tr></thead><tbody>{circuits.filter(c=>demandCategory(c)==='tue').map(c=><tr key={c.id}><td data-label='Circuito TUE'>{c.title}</td><td data-label='Sugestão pelo nome'>{applianceKindLabels[automaticApplianceClass(c)==='unclassified'?'unclassified':automaticApplianceClass(c)==='residential_ac'?'residential_ac':automaticApplianceClass(c)==='stove'?'stove':'oven']}</td><td data-label='Classificação confirmada'><select aria-label={'Equipamento de '+c.title} value={applianceEntries[c.id]?.kind||'unclassified'} onChange={e=>{const kind=e.target.value as ApplianceKind;setApplianceEntries(old=>({...old,[c.id]:{kind,quantity:old[c.id]?.quantity||1}}));setApplyDocumentedDemand(false)}}>{applianceKinds.map(k=><option key={k} value={k}>{applianceKindLabels[k]}</option>)}</select></td><td data-label='Quantidade de aparelhos'><input aria-label={'Quantidade de '+c.title} type="number" min="1" max="100" step="1" value={applianceEntries[c.id]?.quantity||1} onChange={e=>{setApplianceEntries(old=>({...old,[c.id]:{kind:old[c.id]?.kind||'unclassified',quantity:Number(e.target.value)}}));setApplyDocumentedDemand(false)}}/></td><td data-label='Fator calculado'>{fmt(autoResidential.factorForCircuit(c))}</td></tr>)}</tbody></table></div><p className="hint">Circuitos antigos não recebem classificação automática presumida. Revise cada TUE antes de confirmar a demanda. O cadastro é salvo no projeto junto com a memória de cálculo; não exige alteração no banco.</p></div>}
 {demandMode==='external_table'&&<div className="sizing-warning"><strong>Metodologia externa, não CELESC</strong><p>Fonte: {externalResidentialReference}</p><p>Iluminação + TUG: {fmt(autoResidential.installedKW)} kW de potência ativa, fator {fmt(autoResidential.factors.lighting)}. Chuveiros + torneiras: {autoResidential.heatingCount} aparelho(s) cadastrados, fator {fmt(autoResidential.factors.shower)}. Fogões/cooktops: {autoResidential.stoveCount} aparelho(s), fator {fmt(autoResidential.stove)} (Tabela 16). Fornos/micro-ondas/secadoras/lava-louças: {autoResidential.ovenCount} aparelho(s), fator {fmt(autoResidential.oven)} (Tabela 15). Ar-condicionado residencial: {autoResidential.airCount} aparelho(s), fator 1,00 (item 9.5.6). Outras TUE sem classificação específica: 100%.</p><p>Esta metodologia foi publicada por outra distribuidora e NÃO é presumida aplicável à CELESC. Confirme as quantidades e classificações cadastradas, a potência de placa, o escopo das tabelas e a aceitação técnica. Motores, boilers, hidromassagem e equipamentos especiais sem identificação inequívoca permanecem em 100%; não se aplica fator genérico.</p><label style={{display:'flex',gap:8,alignItems:'start'}}><input type="checkbox" checked={applyDocumentedDemand} onChange={e=>setApplyDocumentedDemand(e.target.checked)}/><span>Sou o responsável técnico e confirmo a aplicabilidade desta metodologia externa ao alimentador deste projeto, incluindo a contagem e a classificação estruturadas dos aparelhos e as potências de placa.</span></label></div>}
 {demandMode==='documented'&&<><div className="two">{demandGroupOrder.map(k=><label key={k}>{demandGroupLabels[k]} — fator (0 a 1)<input type="number" min="0.01" max="1" step="0.01" value={groupFactors[k]} onChange={e=>setGroupFactors(o=>({...o,[k]:Number(e.target.value)}))}/></label>)}</div><label>Referência técnica, tabela e justificativa<input value={demandJustification} onChange={e=>setDemandJustification(e.target.value)} placeholder="Documento, edição/ano, tabela/item e condições de aplicação"/></label><label style={{display:'flex',gap:8,alignItems:'start'}}><input type="checkbox" checked={applyDocumentedDemand} onChange={e=>setApplyDocumentedDemand(e.target.checked)}/><span>Aplicar os fatores documentados no pré-dimensionamento do alimentador. Confirmo que verifiquei a fonte, a edição, as condições de aplicação e a simultaneidade dos equipamentos. A AjudaElétrica não valida automaticamente esses fatores.</span></label></>}
 </div>}
 {details&&<div className="panel"><h3>Rastreabilidade da seleção do alimentador</h3><p className="hint">As alternativas são avaliadas pela corrente por fase da metodologia selecionada (100% por padrão; fatores documentados somente quando confirmados), capacidade corrigida e queda resistiva estimada exclusivamente neste trecho. A coluna decisão indica por que uma seção foi descartada. A aprovação é preliminar: reserva 2% de queda para este trecho, mas não contempla curto-circuito, seletividade nem queda total.</p><div style={{overflowX:'auto'}}><table><thead><tr><th>Seção (mm²)</th><th>Iz corrigida (A)</th><th>Queda (%)</th><th>Disjuntor (A)</th><th>Decisão</th></tr></thead><tbody>{candidates.map(x=><tr key={x.size}><td data-label='Seção (mm²)'>{fmt(x.size)}</td><td data-label='Iz corrigida (A)'>{fmt(x.iz)}</td><td data-label='Queda (%)'>{fmt(x.dropPercent)}</td><td data-label='Disjuntor (A)'>{x.breaker?fmt(x.breaker):'—'}</td><td data-label='Decisão'>{x.iz<ib?'Iz inferior à corrente de projeto':x.iz<neutralIb?'Neutro exige revisão':x.dropPercent>feederDropBudget?'Queda do trecho superior a '+feederDropBudget+'%':!x.breaker?'Sem disjuntor compatível':chosen?.size===x.size?'Primeira alternativa preliminar':'Alternativa possível'}</td></tr>)}</tbody></table></div></div>}
 {details&&<div className="ep-summary-grid">
 {([['Potência ativa dos circuitos',fmt(sumPower)+' W'],['Potência aparente considerada',fmt(sumVA)+' VA'],['Demanda proposta',fmt(demand*100)+' % (média ponderada)'],['Fator efetivamente aplicado',fmt(appliedDemandFactor*100)+' %'],['Demanda aplicada ao alimentador',demandApplied?'Sim — referência declarada pelo responsável técnico':'Não — 100% das cargas'],['Potência aparente usada no dimensionamento',fmt(appliedDemandedVA)+' VA'],['Potência aparente com fatores propostos',fmt(demandedVA)+' VA'],['Corrente de projeto para seleção (Ib — '+(demandApplied?'demanda documentada':'100% das cargas')+')',fmt(ib)+' A'],['Corrente estimada no neutro (fundamental)',fmt(neutralFundamental)+' A'],['Critério conservador para seção do neutro',fmt(neutralIb)+' A'],['Composição do alimentador',feederTopology],['Origem da composição','Fornecimento da concessionária (independente dos circuitos internos)'],...Object.entries(phaseDemand).map(([phase,current])=>['Fase '+phase+' — fasorial',fmt(current)+' A'] as [string,string]),...Object.entries(phaseUpperBounds).map(([phase,current])=>['Fase '+phase+' — limite conservador',fmt(current)+' A'] as [string,string]),...Object.entries(phaseSizingBounds).map(([phase,current])=>['Fase '+phase+' — limite para dimensionamento ('+(demandApplied?'documentado':'100%')+')',fmt(current)+' A'] as [string,string][]),['Tensão geral cadastrada dos circuitos',fmt(voltage)+' V'],['Tensão fase-neutro (VFN)',settings.supply==='single'?fmt(voltage)+' V':voltageFN>0?fmt(voltageFN)+' V':'não informada'],['Tensão fase-fase (VFF)',settings.supply==='single'?'não aplicável':voltageFF>0?fmt(voltageFF)+' V':'não informada'],['Correntes recalculadas por ligação','FN: VFN; FF: VFF; trifásico: √3 × VFF'],['Método de instalação',method],['Condutores carregados (NBR 5410, Tabela 46)',loadedDescription],['Fator conservador de neutro harmônico',fmt(harmonicNeutralFactor)],['Temperatura',settings.temperature+' °C'],['Fator de temperatura',fmt(ft||0)],['Fator de agrupamento',fmt(fg||0)],['Capacidade corrigida (Iz)',chosen?fmt(chosen.iz)+' A':'—'],['Queda resistiva estimada',chosen?fmt(chosen.dropPercent)+' %':'—'],['Auditoria de conexões e proteções',errors.length?`${errors.length} pendência(s)`:'Sem pendências cadastrais'] ] as [string,string][]).map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}
 </div>}
 <div className="panel"><h3>Verificação técnica do alimentador — responsável habilitado</h3>
 <p className="hint">O cálculo automático é preliminar. A confirmação abaixo registra verificações externas, sem alegar que o aplicativo calculou Icc, impedância de falta, seletividade, harmônicas ou queda dos circuitos terminais.</p>
 <div className="two"><label>Maior queda de tensão terminal verificada (%)<input type="number" min="0" max="100" step="0.01" value={totalTerminalDrop} onChange={e=>setTotalTerminalDrop(e.target.value)} placeholder="Ex.: 1,5"/></label><div><span>Queda total somada (estimativa)</span><strong>{Number.isFinite(totalDrop)?fmt(totalDrop)+' %':'Pendente'}</strong><p className="hint">Soma conservadora de estimativas; verificar o limite aplicável ao ponto de entrega e às cargas.</p></div></div>
 <p className="hint" role="status"><strong>Coordenação de sobrecarga (hipótese IEC 60898-1):</strong> {chosen?(overloadNominalPass&&overloadI2Pass?"I_b ≤ I_n ≤ I_z e I₂ ≤ 1,45 × I_z atendidos numericamente.":"Incompatibilidade numérica; revisar seção ou proteção."):"Pendente de dimensionamento."} A seletividade e a proteção em curto-circuito não são demonstradas por esta comparação.</p>
 <p className="hint">Disjuntor geral: {chosen?fmt(chosen.breaker)+' A':'—'}; Iz: {chosen?fmt(chosen.iz)+' A':'—'}; I₂ = 1,45 × In = {Number.isFinite(overloadI2)?fmt(overloadI2)+' A':'—'} (apenas hipótese IEC 60898-1); 1,45 × Iz = {Number.isFinite(overloadI2Limit)?fmt(overloadI2Limit)+' A':'—'}. Confirme a norma e o modelo do dispositivo.</p>
 <p className="hint">Padrão CELESC: {upstreamNominal!==null?fmt(upstreamNominal)+' A':'não determinado'}; QD: {chosen?fmt(chosen.breaker)+' A':'não determinado'}. {upstreamNominalCompatible?'Compatibilidade nominal preliminar; seletividade não demonstrada.':'Incompatibilidade nominal ou ausência de dados: revisar antes da aprovação.'}</p>
 <label style={{display:'flex',gap:8,alignItems:'start'}}><input type="checkbox" checked={shortCircuitChecked} onChange={e=>setShortCircuitChecked(e.target.checked)}/>Conferi Icc mínima/máxima, capacidade de interrupção, atuação em falta e suportabilidade térmica dos condutores.</label>
 <label style={{display:'flex',gap:8,alignItems:'start'}}><input type="checkbox" checked={protectionChecked} onChange={e=>setProtectionChecked(e.target.checked)}/>Conferi a proteção contra choques e sobrecorrentes, incluindo I₂ e as características reais do dispositivo.</label>
 <label style={{display:'flex',gap:8,alignItems:'start'}}><input type="checkbox" checked={neutralChecked} onChange={e=>setNeutralChecked(e.target.checked)}/>Conferi a seção do neutro, as cargas não lineares/harmônicas e o PE nas condições reais.</label>
 <label style={{display:'flex',gap:8,alignItems:'start'}}><input type="checkbox" checked={upstreamChecked} onChange={e=>setUpstreamChecked(e.target.checked)}/>Conferi padrão de entrada CELESC, proteção a montante e coordenação dos dispositivos.</label>
 <label>Referências das verificações (documento, edição, cálculos e responsável)<input value={technicalReference} onChange={e=>setTechnicalReference(e.target.value)} placeholder="Memória de cálculo / laudo, edição e responsável"/></label>
 <p role="status" className="hint"><strong>{technicalValidated?'Verificações declaradas — sujeitas à responsabilidade técnica':'Pré-dimensionamento — verificações pendentes'}</strong></p>
 {validationIssues.map((issue,i)=><p key={i} className="hint" role="alert">{issue}</p>)}
 </div>
 {errors.map((e,i)=><p key={i} className="hint" role="alert">{e}</p>)}
 {!errors.length&&!chosen&&<p className="hint" role="alert">Nenhuma combinação válida de condutor e disjuntor foi encontrada nas tabelas disponíveis.</p>}
 <p className="hint">Referência inicial de fornecimento: CELESC. A AjudaElétrica não presume fatores de demanda da concessionária: a aplicação de reduções exige declaração expressa do projetista, sem validação normativa automática. O cálculo do alimentador interno do QD não deve ser confundido com o dimensionamento do padrão de entrada.</p><p className="hint">Resultado preliminar: demanda conservadora de 100% por padrão. O dimensionamento utiliza a maior soma conservadora de correntes por fase, evitando subdimensionamento por cancelamento fasorial presumido. Fatores reduzidos só afetam o pré-dimensionamento mediante confirmação explícita e justificativa técnica; a referência declarada não é verificada pelo sistema; após salvar, reabra o Quadro de distribuição para atualizar o resumo por fase. A queda de tensão calculada usa orçamento conservador de 2% apenas para o alimentador, não inclui reatância nem os circuitos terminais e NÃO comprova o limite total. Antes da execução, o responsável técnico deve validar demanda, queda total, curto-circuito, capacidade de interrupção, proteção contra choques, seletividade, neutro, PE e requisitos da concessionária.</p>
 <div className="ep-form-footer"><button className="primary" disabled={saving||!chosen||errors.length>0} onClick={()=>void save()}>{saving?'Salvando...':'Salvar dimensionamento do QD'}</button></div>
 {message&&<p role="status">{message}</p>}
 </>}</section>;
}

type MaterialRow={id:string;description:string;quantity:number;unit:string;unit_price:number;item_type?:'material'|'labor';source_key?:string|null};
type GeneratedMaterial=MaterialRow & {source_key:string|null};

async function ensureEletriProject(clientId:string,userId:string){
 if(!supabase)throw new Error('Supabase indisponível');
 const found=await supabase.from('eletripro_projects').select('id').eq('client_id',clientId).maybeSingle();
 if(found.error)throw found.error;
 if(found.data?.id)return String(found.data.id);
 const created=await supabase.from('eletripro_projects').insert({client_id:clientId,owner_id:userId}).select('id').single();
 if(created.error){
  // Outra aba/dispositivo pode ter criado o projeto simultaneamente.
  const retry=await supabase.from('eletripro_projects').select('id').eq('client_id',clientId).maybeSingle();
  if(retry.data?.id)return String(retry.data.id);
  throw created.error;
 }
 return String(created.data.id);
}
// v0.7.39: sincronização automática por circuito; preserva preços e itens manuais.
function materialRouteLength(c:SavedCircuit,rooms?:SavedEnvironment[]):number{
 const d=c.data||{},saved=Number(d.length);
 if(saved>0&&Number.isFinite(saved)&&!d.lengthEstimated)return saved;
 const links=Array.isArray(d.loadLinks)?d.loadLinks as CircuitLoadLink[]:[];
 if(rooms&&links.length)return estimateCircuitRoute(links,rooms)??0;
 return saved>0&&Number.isFinite(saved)?saved:0;
}
function generatedCircuitItems(c:SavedCircuit,settings?:InstallationSettings,rooms?:SavedEnvironment[],catalog:CatalogDescription[]=[]){
 const d=c.data||{},r=(d.results||{}) as Record<string,unknown>;
 const live=settings?liveCircuitSizing(c,settings,rooms):null;
 const section=Number(settings?live?.selectedSection:r.selectedSection),breaker=Number(settings?live?.breaker:r.breaker),length=materialRouteLength(c,rooms);
 if(!(section>0&&breaker>0))return null;
 const cfg=(settings||d.installationSnapshot||defaultInstallation) as InstallationSettings;
 const wiring=String(d.wiring||cfg.wiring||'phase-neutral');
 const choices=panelChoices(cfg,panelPoles(c,cfg));
 const stored=String(d.panelConnection||d.panelPhase||'A') as PanelConnection;
 const connection=choices.includes(stored)?stored:choices[0];
 const list=budgetCableItems({connection,length:Number.isFinite(length)&&length>0?length:0,size:section,material:String(d.material||cfg.conductorMaterial||'copper'),insulation:String(d.insulation||cfg.conductorInsulation||'PVC 70 °C'),circuit:String(d.circuit||'tug'),wiring,breaker,curve:String(live?.curve||r.curve||'a confirmar'),poles:wiring==='phase-neutral'?1:wiring==='phase-phase'?2:3,catalog});
 return list.map((item,i)=>({description:item.description,quantity:item.quantity,unit:item.unit,unit_price:item.unitPrice,source_key:`${c.id}:${item.id.startsWith('dj-')?'breaker':item.sourceRole||i}`}));
}
async function syncCircuitMaterials(projectId:string,circuit:SavedCircuit|null,removedId?:string,settings?:InstallationSettings,rooms?:SavedEnvironment[],preloaded?:{existing:GeneratedMaterial[];catalog:CatalogDescription[]}){
 if(!supabase)throw new Error('Supabase indisponível');
 const id=removedId||circuit?.id;
 if(!id)return;
 const found=preloaded?{data:preloaded.existing,error:null}:await supabase.from('eletripro_materials').select('id,source_key,description,quantity,unit,unit_price').eq('project_id',projectId).not('source_key','is',null);
 if(found.error)throw found.error;
 const existing=((found.data||[]) as GeneratedMaterial[]).filter(x=>x.source_key?.startsWith(id+':'));
 const catalog=circuit?(preloaded?.catalog??await loadActiveElectricalCatalog()):[];
 const desired=circuit?generatedCircuitItems(circuit,settings,rooms,catalog):[];
 // Sem dimensionamento válido, não apaga materiais existentes: exige revisão.
 if(desired===null)throw new Error('Circuito sem dimensionamento completo. Materiais anteriores preservados para revisão.');
 const inserts=(desired||[]).filter(item=>!existing.some(x=>x.source_key===item.source_key)).map(item=>({project_id:projectId,...item,item_type:'material'}));
 const updates=(desired||[]).flatMap(item=>{const old=existing.find(x=>x.source_key===item.source_key);return old&&(old.description!==item.description||Number(old.quantity)!==Number(item.quantity)||old.unit!==item.unit)?[{old,item}]:[]});
 const results=await Promise.all([...updates.map(({old,item})=>supabase!.from('eletripro_materials').update({description:item.description,quantity:item.quantity,unit:item.unit}).eq('id',old.id).eq('project_id',projectId)),...(inserts.length?[supabase.from('eletripro_materials').insert(inserts)]:[])]);
 for(const r of results)if(r.error)throw r.error;
 const stale=existing.filter(x=>!(desired||[]).some(y=>y.source_key===x.source_key));
 if(stale.length){const r=await supabase.from('eletripro_materials').delete().eq('project_id',projectId).in('id',stale.map(x=>x.id));if(r.error)throw r.error;}
}
// Orçamento operacional único, separado dos orçamentos históricos.
const UNIFIED_BUDGET_TITLE='Instalação elétrica — Mão de obra';
const LEGACY_BUDGET_TITLE='Lista unificada — Materiais e mão de obra';
const BOARD_SERVICE='Instalação do quadro de distribuição — disjuntor geral, DR geral, DPS, disjuntores dos circuitos e conexões internas';
async function syncUnifiedBudget(projectId:string){
 if(!supabase)throw new Error('Supabase indisponível');
 const b=await supabase.from('eletripro_budgets').select('id').eq('project_id',projectId).in('title',[UNIFIED_BUDGET_TITLE,LEGACY_BUDGET_TITLE]).limit(1);
 if(b.error)throw b.error;
 if(b.data?.length)return;
 const created=await supabase.from('eletripro_budgets').insert({project_id:projectId,title:UNIFIED_BUDGET_TITLE,status:'rascunho'});
 if(created.error)throw created.error;
}
function consolidateMaterialRows(items:MaterialRow[]):MaterialRow[]{
 const grouped=new Map<string,MaterialRow>();
 for(const item of items){
  const key=[(item.item_type||'material'),String(item.description||'').trim().normalize('NFC').toLocaleLowerCase('pt-BR'),String(item.unit||'').trim().toLocaleLowerCase('pt-BR'),Number(item.unit_price||0)].join('\u0001');
  const old=grouped.get(key);
  if(old)grouped.set(key,{...old,quantity:Number(old.quantity||0)+Number(item.quantity||0)});
  else grouped.set(key,{...item,quantity:Number(item.quantity||0)});
 }
 return [...grouped.values()].sort((a,b)=>a.description.localeCompare(b.description,'pt-BR',{sensitivity:'base',numeric:true}));
}
function infrastructureEstimates(rooms:SavedEnvironment[],circuits:SavedCircuit[],catalog:CatalogDescription[]):MaterialRow[]{
 let outlets=0,lights=0,commands=0;
 for(const room of rooms){const e=estimateRoom(room);if(!e)continue;outlets+=e.outlets??0;const n=room.data.surveyMode==='existing'?Math.max(0,Number(room.data.lightCount)||0):1;lights+=n;commands+=n;}
 const route=Math.round(circuits.reduce((sum,c)=>sum+materialRouteLength(c,rooms),0)*100)/100;
 const specs:[string,string,number,string,string[]][]=[['outlet','Tomada 10 A 2P+T',outlets,'un',['tomada','10a']],['switch','Interruptor simples',commands,'un',['interruptor','simples']],['socket','Bocal E27',lights,'un',['bocal','e27']],['box','Caixa 4x2',outlets+commands,'un',['caixa','4x2']],['oct','Caixa octogonal',lights,'un',['caixa','octogonal']],['conduit','Eletroduto corrugado 25 mm',route,'m',['eletroduto','corrugado','25mm']]];
 return specs.filter(x=>x[2]>0).map(([key,name,quantity,unit,terms])=>{const matches=catalog.filter(c=>c.active&&c.unit===unit&&terms.every(t=>catalogKey(c.name).includes(t)));const match=matches.length===1?matches[0]:null;return {id:key,source_key:'infra-auto:'+key,description:match?.name||name+' (cadastrar)',quantity,unit,unit_price:Number(match?.unit_price)||0,item_type:'material'}});
}
function ProjectInfrastructure({clientId,userId}:{clientId:string;userId:string}){
 const [rows,setRows]=useState<MaterialRow[]>([]),[suggestions,setSuggestions]=useState<MaterialRow[]>([]),[catalog,setCatalog]=useState<CatalogDescription[]>([]),[pid,setPid]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[draft,setDraft]=useState<MaterialRow|null>(null);
 async function load(){setBusy(true);try{const id=await ensureEletriProject(clientId,userId);const [a,b,c,cat]=await Promise.all([supabase!.from('eletripro_environments').select('id,title,data').eq('project_id',id),supabase!.from('eletripro_circuits').select('id,title,data').eq('project_id',id),supabase!.from('eletripro_materials').select('id,description,quantity,unit,unit_price,source_key,item_type').eq('project_id',id).like('source_key','infra-%'),loadActiveElectricalCatalog()]);for(const r of [a,b,c])if(r.error)throw r.error;setPid(id);setCatalog(cat);setRows(c.data||[]);setSuggestions(infrastructureEstimates(a.data||[],b.data||[],cat));}catch(e:any){setMessage(e.message||String(e))}finally{setBusy(false)}}
 useEffect(()=>{void load()},[clientId,userId]);
 async function save(r:MaterialRow){if(!pid||busy)return;setBusy(true);try{const payload={description:r.description.trim(),quantity:r.quantity,unit:r.unit,unit_price:r.unit_price,item_type:'material',source_key:r.source_key||'infra-manual:'+crypto.randomUUID()};const old=rows.find(x=>x.id===r.id||x.source_key===r.source_key);const result=old?await supabase!.from('eletripro_materials').update(payload).eq('project_id',pid).eq('id',old.id):await supabase!.from('eletripro_materials').insert({...payload,project_id:pid});if(result.error)throw result.error;setDraft(null);await load()}catch(e:any){setMessage(e.message||String(e))}finally{setBusy(false)}}
 async function apply(){if(!pid||busy)return;setBusy(true);try{const missing=suggestions.filter(x=>!rows.some(r=>r.source_key===x.source_key));if(missing.length){const r=await supabase!.from('eletripro_materials').insert(missing.map(({id,...x})=>({...x,project_id:pid})));if(r.error)throw r.error;}await load()}catch(e:any){setMessage(e.message||String(e))}finally{setBusy(false)}}
 async function remove(r:MaterialRow){if(!window.confirm('Excluir item de infraestrutura?'))return;const result=await supabase!.from('eletripro_materials').delete().eq('project_id',pid).eq('id',r.id);if(result.error)setMessage(result.error.message);else await load()}
 return <section className="panel ep-infra-panel"><style>{` .ep-infra-card{display:grid;gap:10px;min-width:0;padding:12px;margin:8px 0;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 18%,transparent);border-radius:12px;background:color-mix(in srgb,currentColor 4%,transparent)} .ep-infra-top{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:10px} .ep-infra-top strong{min-width:0;overflow-wrap:anywhere;line-height:1.35} .ep-infra-qty{white-space:nowrap;padding:4px 8px;border-radius:8px;background:color-mix(in srgb,currentColor 9%,transparent);font-weight:600} .ep-infra-actions{display:flex;gap:8px;min-width:0} .ep-infra-card .ep-infra-actions button{position:static;flex:1 1 0;width:auto;min-width:0;max-width:100%;margin:0;white-space:normal;min-height:44px} @media(max-width:600px){.ep-infra-panel .panel-heading,.ep-infra-panel .ep-circuit-heading{display:flex;flex-wrap:wrap;gap:10px}.ep-infra-panel .panel-heading button,.ep-infra-panel .ep-circuit-heading button{width:100%}.ep-infra-panel .ep-infra-bulk{width:100%;margin:8px 0}} `}</style><div className="panel-heading"><h2>Infraestrutura</h2><button className="primary" disabled={busy||!pid} onClick={()=>setDraft({id:crypto.randomUUID(),description:'',quantity:1,unit:'un',unit_price:0})}>+ Incluir item</button></div><p className="hint">Estimativa: uma caixa por tomada ou comando, um comando e bocal por ponto de luz (um ponto por ambiente de projeto); eletroduto pela soma dos trajetos dos circuitos, sem descontar compartilhamento. Confirme quantidades, diâmetro e ocupação antes da compra.</p><button className="outline ep-infra-bulk" disabled={busy||!pid} onClick={()=>void apply()}>Incluir estimativas faltantes</button>{suggestions.filter(x=>!rows.some(r=>r.source_key===x.source_key)).map(r=><div key={r.id} className="ep-infra-card"><div className="ep-infra-top"><strong>{r.description}</strong><span className="ep-infra-qty">{reportNum(r.quantity)} {r.unit}</span></div><div className="ep-infra-actions"><button className="outline" onClick={()=>setDraft({...r})}>Revisar e incluir</button></div></div>)}{rows.map(r=><div key={r.id} className="ep-infra-card"><div className="ep-infra-top"><strong>{r.description}</strong><span className="ep-infra-qty">{reportNum(r.quantity)} {r.unit}</span></div><small>{r.unit_price>0?moneyBR(r.unit_price):'Sem valor cadastrado'}</small><div className="ep-infra-actions"><button className="outline" onClick={()=>setDraft({...r})}>Editar</button><button className="outline" onClick={()=>void remove(r)}>Excluir</button></div></div>)}{rows.length>0&&<strong>{rows.some(r=>!r.unit_price)?'Total parcial':'Total de infraestrutura'}: {moneyBR(rows.reduce((a,r)=>a+r.quantity*r.unit_price,0))}</strong>}{draft&&<div className="ep-budget-item-overlay"><div className="panel sizing-form ep-budget-item-dialog" role="dialog"><h3>Item de infraestrutura</h3><label>Banco de dados<select value="" onChange={e=>{const c=catalog[Number(e.target.value)];if(c)setDraft({...draft,description:c.name,unit:c.unit||'un',unit_price:Number(c.unit_price)||0})}}><option value="">Selecionar material</option>{catalog.map((c,i)=><option key={i} value={i}>{c.name}</option>)}</select></label><label>Descrição<input value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><label>Unidade<input value={draft.unit} onChange={e=>setDraft({...draft,unit:e.target.value})}/></label><label>Quantidade<input type="number" min="0" step="0.01" value={draft.quantity} onChange={e=>setDraft({...draft,quantity:Number(e.target.value)})}/></label><label>Valor unitário (R$)<input type="number" min="0" step="0.01" value={draft.unit_price} onChange={e=>setDraft({...draft,unit_price:Number(e.target.value)})}/></label><button className="primary" disabled={busy||!draft.description.trim()||!draft.unit.trim()||!Number.isFinite(draft.quantity)||draft.quantity<=0||!Number.isFinite(draft.unit_price)||draft.unit_price<0} onClick={()=>void save({...draft,description:catalog.some(c=>c.name===draft.description)?draft.description:draft.description.replace(/ \(cadastrar\)$/,'')+' (cadastrar)'})}>Salvar</button><button className="outline" onClick={()=>setDraft(null)}>Cancelar</button></div></div>}{message&&<p role="alert">{message}</p>}</section>
}
function MaterialsPanel({clientId,userId,localBudget,client,professional,logo,accent,settings}:{clientId:string;userId:string;localBudget:BudgetItem[];client:Client;professional:string;logo:string;accent:string;settings:InstallationSettings}){
 const [rows,setRows]=useState<MaterialRow[]>([]),[projectId,setProjectId]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const [description,setDescription]=useState(''),[quantity,setQuantity]=useState('1'),[unit,setUnit]=useState('un'),[unitPrice,setUnitPrice]=useState('0');
 const [editingId,setEditingId]=useState<string|null>(null);
 const [selectedGroup,setSelectedGroup]=useState<MaterialRow[]|null>(null);
 const [editorOpen,setEditorOpen]=useState(false);
 const [manualCatalog,setManualCatalog]=useState<CatalogDescription[]>([]),[catalogChoice,setCatalogChoice]=useState('');
 useEffect(()=>{let live=true;if(editorOpen)void loadActiveElectricalCatalog().then(items=>{if(live)setManualCatalog(items)});return()=>{live=false}},[editorOpen]);
 const [refreshCount,setRefreshCount]=useState(0);
 const [itemType,setItemType]=useState<'material'|'labor'>('material');
 const [exportMaterials,setExportMaterials]=useState(true),[exportValues,setExportValues]=useState(true),[exportLabor,setExportLabor]=useState(false);
 useEffect(()=>{
  let live=true;setRows([]);setProjectId('');setStatus('Carregando materiais...');
  void (async()=>{try{
   if(!supabase)throw new Error('Supabase indisponível');
   const id=await ensureEletriProject(clientId,userId);
   const warnings:string[]=[];
   if(refreshCount===0){
    setBusy(true);
    try{await refreshGenerated(id,warnings)}catch(e){warnings.push(String(e))}finally{if(live)setBusy(false)}
   }
   const result=await supabase.from('eletripro_materials').select('id,description,quantity,unit,unit_price,item_type').eq('project_id',id).order('created_at',{ascending:true});
   if(result.error)throw result.error;
   if(live){setProjectId(id);setRows((result.data||[]) as MaterialRow[]);setStatus(warnings.length?'Revisar: '+warnings.join('; '):'');}
  }catch(e){if(live)setStatus('Erro ao carregar materiais: '+(e instanceof Error?e.message:String(e)))}})();
  return()=>{live=false};
 },[clientId,userId,refreshCount]);
 const reset=()=>{setEditorOpen(false);setCatalogChoice('');setEditingId(null);setDescription('');setQuantity('1');setUnit('un');setUnitPrice('0');setItemType('material')};
 async function save(){
  if(!supabase||!projectId||busy)return;
  const q=Number(quantity),price=Number(unitPrice),desc=description.trim();
  if(itemType!=='material'){setStatus('Mão de obra deve ser cadastrada na aba Orçamento.');return}
  if(!desc||!Number.isFinite(q)||q<0||!Number.isFinite(price)||price<0){setStatus('Informe descrição, quantidade e preço válidos.');return}
  setBusy(true);setStatus('Salvando...');
  const payload={description:desc,quantity:q,unit,unit_price:price,item_type:itemType,updated_at:new Date().toISOString()};
  const result=editingId
   ?await supabase.from('eletripro_materials').update(payload).eq('id',editingId).eq('project_id',projectId)
   :await supabase.from('eletripro_materials').insert({project_id:projectId,...payload});
  setBusy(false);
  if(result.error){setStatus('Erro ao salvar: '+result.error.message);return}
  try{await syncUnifiedBudget(projectId)}catch(e){setStatus('Material salvo, mas orçamento não sincronizado: '+String(e))}reset();setStatus('✓ Material salvo com sucesso.');setRefreshCount(x=>x+1);
 }
 const sameGroup=(a:MaterialRow,b:MaterialRow)=>
  (a.item_type||'material')===(b.item_type||'material')&&
  String(a.description||'').trim().normalize('NFC').toLocaleLowerCase('pt-BR')===String(b.description||'').trim().normalize('NFC').toLocaleLowerCase('pt-BR')&&
  String(a.unit||'').trim().toLocaleLowerCase('pt-BR')===String(b.unit||'').trim().toLocaleLowerCase('pt-BR')&&
  Number(a.unit_price||0)===Number(b.unit_price||0);
 const openEditor=(r:MaterialRow)=>{setSelectedGroup(null);setCatalogChoice('');setEditorOpen(true);setEditingId(r.id);setDescription(r.description);setQuantity(String(r.quantity));setUnit(r.unit);setUnitPrice(String(r.unit_price));setItemType(r.item_type||'material')};
 async function removeGroup(group:MaterialRow[]){
  if(!supabase||!projectId||busy||!group.length||!window.confirm(`Excluir ${group.length} registro(s) de \"${group[0].description}\"? Esta ação remove todos os registros que compõem a linha agrupada.`))return;
  setBusy(true);setStatus('Excluindo grupo...');
  try{
   const ids=group.map(r=>r.id);
   const result=await supabase.from('eletripro_materials').delete().eq('project_id',projectId).in('id',ids);
   if(result.error)throw result.error;
   await syncUnifiedBudget(projectId);
   setSelectedGroup(null);setStatus('✓ Grupo excluído com sucesso.');setRefreshCount(x=>x+1);
  }catch(e){setStatus('Erro ao excluir grupo: '+String(e))}finally{setBusy(false)}
 }
 async function remove(row:MaterialRow){
  if(!supabase||!projectId||busy||!window.confirm('Excluir o material '+row.description+'?'))return;
  setBusy(true);const result=await supabase.from('eletripro_materials').delete().eq('id',row.id).eq('project_id',projectId);
  setBusy(false);if(result.error){setStatus('Erro ao excluir: '+result.error.message);return}
  if(editingId===row.id)reset();try{await syncUnifiedBudget(projectId)}catch(e){setStatus('Exclusão salva, mas orçamento não sincronizado: '+String(e))}setRefreshCount(x=>x+1);
 }
 async function refreshGenerated(id:string,skipped:string[]){
   if(!supabase)throw new Error('Supabase indisponível');
   const [cr,er,mr,catalog]=await Promise.all([supabase.from('eletripro_circuits').select('id,title,data').eq('project_id',id),supabase.from('eletripro_environments').select('id,title,data').eq('project_id',id),supabase.from('eletripro_materials').select('id,source_key,description,quantity,unit,unit_price').eq('project_id',id).not('source_key','is',null),loadActiveElectricalCatalog()]);
   if(cr.error)throw cr.error;if(er.error)throw er.error;if(mr.error)throw mr.error;
   const currentRooms=(er.data||[]) as SavedEnvironment[];
   const circuits=(cr.data||[]) as SavedCircuit[];
   for(let i=0;i<circuits.length;i+=4)await Promise.all(circuits.slice(i,i+4).map(async c=>{try{await syncCircuitMaterials(id,c,undefined,settings,currentRooms,{existing:(mr.data||[]) as GeneratedMaterial[],catalog});if(!(materialRouteLength(c,currentRooms)>0))skipped.push(c.title+': metragem pendente')}catch(e){skipped.push(c.title+': '+String(e))}}));
   await syncUnifiedBudget(id);
 }
 async function consolidateAll(){
  if(!projectId||busy)return;
  setBusy(true);setStatus('Conferindo todos os circuitos...');
  try{const skipped:string[]=[];await refreshGenerated(projectId,skipped);setStatus(skipped.length?'Revisar: '+skipped.join('; '):'Materiais e orçamento sincronizados.');setRefreshCount(x=>x+1)}catch(e){setStatus('Erro na consolidação: '+String(e))}finally{setBusy(false)}
 }
 async function importBudget(){
  if(!supabase||!projectId||busy||!localBudget.length)return;
  if(!window.confirm(`Importar ${localBudget.length} itens do orçamento local para Materiais? Itens já existentes não serão substituídos e poderão ficar duplicados.`))return;
  setBusy(true);setStatus('Importando itens...');
  const materialDraft=localBudget.filter(item=>item.itemType!=='labor');
  if(!materialDraft.length){setStatus('O rascunho não possui materiais para importar.');setBusy(false);return}
  const result=await supabase.from('eletripro_materials').insert(materialDraft.map(item=>({project_id:projectId,description:item.description,quantity:item.quantity,unit:item.unit,unit_price:item.unitPrice,item_type:'material'})));
  setBusy(false);if(result.error){setStatus('Erro na importação: '+result.error.message);return}
  try{await syncUnifiedBudget(projectId)}catch(e){setStatus('Importação salva, mas orçamento não sincronizado: '+String(e))}setRefreshCount(x=>x+1);
 }
 return <section className="panel ep-materials-modern"><div className="ep-materials-title"><h2><Layers size={22}/> Lista de materiais</h2><span>{consolidateMaterialRows(rows.filter(r=>r.item_type!=='labor')).length} itens</span></div><div className="ep-materials-toolbar"><button type="button" className="outline" disabled={busy||!projectId} onClick={()=>void consolidateAll()} aria-label="Atualizar materiais"><RefreshCw size={18}/> Atualizar</button><button type="button" className="primary" onClick={()=>{reset();setEditorOpen(true)}} disabled={busy||!projectId}><Plus size={18}/> Adicionar material</button></div><details className="ep-materials-note"><summary>ⓘ Critérios da estimativa</summary><p>Materiais dos circuitos atualizados ao abrir. Metragens estimadas: 5 m de alimentação presumida + maior dimensão de cada ambiente vinculado, uma vez por ambiente. Comprimentos medidos prevalecem. Confira trajetos antes da compra; PE da iluminação não incluído nesta estimativa.</p></details>
 {status&&<p className="hint" role="status" style={status.startsWith('✓')?{color:'#22c55e'}:undefined}>{status}</p>}
 <div className="ep-record-list">{consolidateMaterialRows(rows.filter(r=>r.item_type!=='labor')).map((r,index)=>{
  const group=rows.filter(item=>sameGroup(item,r));
  return <div className="ep-material-record" key={group.map(item=>item.id).join('-')}>
   <span className="ep-record-number">{String(index+1).padStart(2,'0')}</span>
   <div className="ep-material-info"><strong>{r.item_type==='labor'?'Mão de obra · ':''}{r.description}</strong>
    <span>{Number(r.quantity).toLocaleString('pt-BR',{maximumFractionDigits:3})} {r.unit} × {moneyBR(Number(r.unit_price))} · <b>{moneyBR(Number(r.quantity)*Number(r.unit_price))}</b></span>
   </div>
   <div className="ep-material-actions"><button className="outline" disabled={busy} onClick={()=>group.length===1?openEditor(group[0]):setSelectedGroup(group)}>Editar</button>
    <button className="outline" disabled={busy} onClick={()=>void removeGroup(group)}>Excluir</button></div>
  </div>})}</div>
 {selectedGroup&&<div className="ep-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedGroup(null)}}><div className="panel sizing-form ep-editor-card" role="dialog" aria-modal={true} aria-label="Editar itens agrupados">
  <div className="ep-editor-heading"><h3>Editar itens do grupo</h3><button type="button" className="ep-close" aria-label="Fechar" onClick={()=>setSelectedGroup(null)}><X size={20}/></button></div>
  <p className="hint">Este grupo reúne {selectedGroup.length} registros. Selecione um registro para editar sem alterar os demais.</p>
  <div className="ep-record-list">{selectedGroup.map((r,index)=><div className="ep-material-record" key={r.id}><span className="ep-record-number">{String(index+1).padStart(2,'0')}</span><div className="ep-material-info"><strong>{r.description}</strong><span>{reportNum(r.quantity)} {r.unit} × {moneyBR(Number(r.unit_price))} · <b>{moneyBR(Number(r.quantity)*Number(r.unit_price))}</b></span></div><div className="ep-material-actions"><button className="outline" onClick={()=>openEditor(r)}>Editar</button><button className="outline" onClick={()=>{setSelectedGroup(null);void remove(r)}}>Excluir</button></div></div>)}</div>
 </div></div>}

 {rows.filter(r=>r.item_type!=='labor').length===0&&<div className="ep-materials-empty"><Layers size={30}/><strong>Nenhum material cadastrado</strong></div>}
 <div className="ep-total-highlight"><span><Wallet size={20}/> Total de materiais</span><strong>{moneyBR(rows.filter(r=>r.item_type!=='labor').reduce((sum,r)=>sum+Number(r.quantity)*Number(r.unit_price),0))}</strong></div>
 {editorOpen&&<div className="ep-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)reset()}}><div className="panel sizing-form ep-editor-card ep-material-editor" role="dialog" aria-modal={true} aria-label={editingId?'Editar material':'Cadastrar material'}><div className="ep-editor-heading"><h3>{editingId?'Editar material':'Cadastrar material'}</h3><button type="button" className="ep-close" aria-label="Fechar" onClick={reset} disabled={busy}><X size={20}/></button></div>
 <div className="ep-material-editor-body">
 <label>Banco de Dados Elétricos<select value={catalogChoice} onChange={e=>{const value=e.target.value;setCatalogChoice(value);if(value!==''){const item=manualCatalog[Number(value)];if(item){setDescription(item.name);setUnit(item.unit||(item.category==='cabo'?'m':'un'));setUnitPrice(String(item.unit_price??0))}}}}><option value="">Descrição personalizada</option>{manualCatalog.map((item,i)=><option key={i} value={String(i)}>{item.name}</option>)}</select></label>
 <label>Descrição<input value={description} readOnly={catalogChoice!==''} onChange={e=>setDescription(e.target.value)}/></label>
 <div className="two"><label>Quantidade<input type="number" min="0" step="0.001" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><label>Unidade<select value={unit} onChange={e=>setUnit(e.target.value)}><option value="un">un</option><option value="m">m</option><option value="m²">m²</option><option value="h">h</option><option value="kg">kg</option></select></label></div>
 <label>Preço unitário (R$)<input type="number" min="0" step="0.01" value={unitPrice} onChange={e=>setUnitPrice(e.target.value)}/></label>
 </div><div className="ep-material-editor-actions"><button className="primary" disabled={busy||!projectId||!description.trim()} onClick={()=>void save()}>{editingId?'Atualizar material':'Salvar material'}</button> <button type="button" className="outline" onClick={reset} disabled={busy}>Fechar</button></div></div></div>}
 <div className="ep-export-panel">
 <h3><FileText size={20}/> Exportar lista</h3>
 
 <div className="ep-material-export-options">
 <label style={{display:'flex',alignItems:'center',gap:7}}><input type="checkbox" checked={exportMaterials} onChange={e=>setExportMaterials(e.target.checked)}/> Lista de materiais</label>

 <label style={{display:'flex',alignItems:'center',gap:7}}><input type="checkbox" checked={exportValues} onChange={e=>setExportValues(e.target.checked)}/> Valores</label>
 </div>
 <button type="button" className="primary" disabled={busy||(!exportMaterials&&!exportLabor)} onClick={()=>void (async()=>{
  const selected=consolidateMaterialRows(rows.filter(r=>r.item_type!=='labor'&&exportMaterials)).filter(r=>Number(r.quantity)>0).sort((a,b)=>String(a.description||'').localeCompare(String(b.description||''),'pt-BR',{sensitivity:'base',numeric:true}));
  if(!selected.length){setStatus('Não há itens das categorias selecionadas para exportar.');return;}
  setBusy(true);setStatus('Gerando PDF...');
  try{
   const headers=['Categoria','Descrição','Quantidade','Unidade',...(exportValues?['Preço unitário','Subtotal']:[])];
   const data=selected.map(r=>[r.item_type==='labor'?'Mão de obra':'Material',r.description,reportNum(r.quantity),r.unit,...(exportValues?[moneyBR(Number(r.unit_price)||0),moneyBR((Number(r.quantity)||0)*(Number(r.unit_price)||0))]:[])]);
   const total=exportValues?moneyBR(selected.reduce((a,r)=>a+(Number(r.quantity)||0)*(Number(r.unit_price)||0),0)):undefined;
   await downloadTechnicalPdf({company:professional||'AjudaElétrica',logo,accent,client:client.name,phone:client.phone||'',email:client.email||'',address:client.location||undefined,sections:[{title:'Lista de materiais',headers,rows:data,kind:'materials'}],total},`AjudaElétrica-Materiais-${client.name.replace(/[^a-zA-Z0-9À-ÿ_-]+/g,'-')}${maintenanceMode?'-Manutencao-'+maintenanceId:''}.pdf`);
   setStatus('PDF gerado com sucesso.');
  }catch(e){setStatus('Erro ao gerar PDF: '+(e instanceof Error?e.message:String(e)))}finally{setBusy(false)}
 })()}><FileText size={18}/> Exportar PDF</button>
 </div>
 {localBudget.length>0&&<div style={{marginTop:16}}><button className="outline" disabled={busy||!projectId} onClick={()=>void importBudget()}>Importar materiais do rascunho local</button><p className="hint">Importação opcional. Confira duplicidades antes de importar novamente. O orçamento local não será apagado.</p></div>}
 </section>
}


// v0.7.22 — Orçamentos por projeto no Supabase. Rascunho local preservado até importação explícita.
type BudgetOrigin={key:string;quantity:number;description:string;unit:string;itemType:'material'|'labor'};
type BudgetSyncState={origins:Record<string,BudgetOrigin>;excluded:string[]};
type CloudBudget={id:string;title:string;status:string;sync_state?:BudgetSyncState|null};
type CloudBudgetItem={id:string;description:string;quantity:number;unit:string;unit_price:number;item_type:'material'|'labor'};
type BudgetEditItem=BudgetItem & {cloudId?:string;itemType:'material'|'labor'};
function BudgetsPanel({clientId,userId,client,professional,logo,accent}:{clientId:string;userId:string;localBudget:BudgetItem[];client:Client;professional:string;logo:string;accent:string}){
 const [projectId,setProjectId]=useState('');
 const [serviceTemplates,setServiceTemplates]=useState<{description:string;quantity:number;key:string}[]>([]);
 const syncState=React.useRef<BudgetSyncState>({origins:{},excluded:[]});
 const syncReady=React.useRef(false);
 const [serviceWarning,setServiceWarning]=useState('');
 const [budgets,setBudgets]=useState<CloudBudget[]>([]);
 const [selectedId,setSelectedId]=useState<string|null>(null);
 const [title,setTitle]=useState('Novo orçamento');
 const [editorOpen,setEditorOpen]=useState(false);
 
 const [items,setItems]=useState<BudgetEditItem[]>([]);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false);
 const [status,setStatus]=useState('');
 const [materials,setMaterials]=useState<MaterialRow[]>([]);
 const [pdfOptions,setPdfOptions]=useState({labor:true,materials:false,quantity:true,unitPrice:true,total:true,client:true});
 const [pdfBusy,setPdfBusy]=useState(false);
 const [itemEditor,setItemEditor]=useState<BudgetEditItem|null>(null);
 const [addingItem,setAddingItem]=useState(false);

 const request=React.useRef(0);
 const selectedRef=React.useRef<string|null>(null);
 useEffect(()=>{if(!selectedId)return;const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)newBudget()};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[selectedId,busy]);
 const dirtyRef=React.useRef(false);
 const updateDirty=(value:boolean)=>{dirtyRef.current=value;setDirty(value)};
 const setSelection=(id:string|null)=>{selectedRef.current=id;setSelectedId(id)};
 const uuid=()=>typeof crypto!=='undefined'&&'randomUUID'in crypto?crypto.randomUUID():`tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
 const confirmDiscard=()=>!dirtyRef.current||window.confirm('Existem alterações não salvas. Deseja descartá-las?');
 const setRowsDirty=(fn:(old:BudgetEditItem[])=>BudgetEditItem[])=>{setItems(fn);updateDirty(true)};
 const sortBudgetRows=(rows:BudgetEditItem[])=>[...rows].sort((a,b)=>a.description.localeCompare(b.description,'pt-BR',{sensitivity:'base',numeric:true}));
 const sourceRows=()=>serviceTemplates.map(x=>({...x,unit:'un',unitPrice:0,itemType:'labor' as const}));
 function reconcile(rows:BudgetEditItem[]){
  const state=syncState.current;const desired=sourceRows();const used=new Set<string>();const next=[...rows];
  for(const src of desired){
   if(state.excluded.includes(src.key))continue;
   let index=next.findIndex(x=>state.origins[x.id]?.key===src.key);
   if(index<0)index=next.findIndex(x=>!used.has(x.id)&&!state.origins[x.id]&&x.itemType===src.itemType&&x.description.trim().toLocaleLowerCase('pt-BR')===src.description.trim().toLocaleLowerCase('pt-BR')&&x.unit===src.unit);
   if(index<0){const id=uuid();next.push({id,description:src.description,quantity:src.quantity,unit:src.unit,unitPrice:src.unitPrice,itemType:src.itemType});index=next.length-1;}
   const item=next[index],prev=state.origins[item.id];used.add(item.id);
   if(prev){next[index]={...item,description:item.description===prev.description?src.description:item.description,quantity:item.quantity===prev.quantity?src.quantity:item.quantity,unit:item.unit===prev.unit?src.unit:item.unit};}
   state.origins[item.id]={key:src.key,description:src.description,quantity:src.quantity,unit:src.unit,itemType:src.itemType};
  }
  return next.filter(x=>{const prev=state.origins[x.id];if(!prev||used.has(x.id))return true;if(x.description!==prev.description||x.quantity!==prev.quantity||x.unit!==prev.unit||x.unitPrice!==0){delete state.origins[x.id];return true;}delete state.origins[x.id];return false;});
 }
 const loadItems=async(id:string,req:number)=>{
  if(!supabase)return;
  const result=await supabase.from('eletripro_budget_items').select('id,description,quantity,unit,unit_price,item_type').eq('budget_id',id).order('created_at',{ascending:true});
  if(req!==request.current)return;
  if(result.error){setStatus('Erro ao carregar itens: '+result.error.message);return}
  const raw=(result.data||[]) as CloudBudgetItem[];
  const row=budgets.find(x=>x.id===id);
  const grouped=raw.filter(x=>x.item_type==='labor');
  const loaded:BudgetEditItem[]=grouped.map(x=>({id:x.id,cloudId:x.id,description:x.description,quantity:Number(x.quantity),unit:x.unit,unitPrice:Number(x.unit_price),itemType:x.item_type||'material'}));
  syncState.current=row?.sync_state?JSON.parse(JSON.stringify(row.sync_state)):{origins:{},excluded:[]};
  const before=JSON.stringify(loaded);
  const next=row?.status==='rascunho'&&syncReady.current?reconcile(loaded):loaded;
  setItems(sortBudgetRows(next));
  updateDirty(JSON.stringify(next)!==before||grouped.length!==raw.length);

 };
 useEffect(()=>{
  const req=++request.current;
  setEditorOpen(false);setProjectId('');setBudgets([]);setSelection(null);setTitle('Novo orçamento');setItems([]);updateDirty(false);setLoading(true);setStatus('Carregando orçamentos...');
  void (async()=>{try{
   if(!supabase)throw new Error('Supabase indisponível');
   const id=await ensureEletriProject(clientId,userId);
   const [br,mr,er,cr]=await Promise.all([
    supabase.from('eletripro_budgets').select('id,title,status,sync_state').eq('project_id',id).order('created_at',{ascending:true}),
    supabase.from('eletripro_materials').select('id,description,quantity,unit,unit_price,item_type').eq('project_id',id).order('created_at',{ascending:true}),
    supabase.from('eletripro_environments').select('id,title,data').eq('project_id',id),
    supabase.from('eletripro_circuits').select('id,title,data').eq('project_id',id)
   ]);
   if(req!==request.current)return;
   if(br.error)throw br.error;
   const rooms=(er.data||[]) as SavedEnvironment[];
   const counts=rooms.map(r=>estimateRoom(r)?.outlets);
   const circuits=(cr.data||[]) as SavedCircuit[];
   syncReady.current=!cr.error;
   setServiceWarning(er.error||cr.error?'Não foi possível consultar todas as cargas. Confira os serviços manualmente.':counts.some(n=>n==null)?'Há ambientes sem quantidade de tomadas definida. Confira a previsão.':'');
   setServiceTemplates([
    ...circuits.map(c=>({key:'labor:circuit:'+c.id,description:'Instalação de circuito — '+c.title,quantity:1})),
    {key:'labor:board',description:BOARD_SERVICE,quantity:1}
   ]);
   setProjectId(id);setBudgets((br.data||[]) as CloudBudget[]);
   if(mr.error)setStatus('Orçamentos carregados; materiais indisponíveis: '+mr.error.message);
   else{setMaterials((mr.data||[]) as MaterialRow[]);setStatus('Orçamentos carregados do Supabase.');}
  }catch(e){if(req===request.current)setStatus('Erro ao carregar: '+(e instanceof Error?e.message:String(e)))}
  finally{if(req===request.current)setLoading(false)}
  })();
  return()=>{request.current++};
 },[clientId,userId]);
 async function selectBudget(row:CloudBudget){
  if(busy||loading||!confirmDiscard())return;
  const req=++request.current;setItemEditor(null);setEditorOpen(true);setLoading(true);setSelection(row.id);setTitle(row.title===LEGACY_BUDGET_TITLE?UNIFIED_BUDGET_TITLE:row.title);setItems([]);updateDirty(false);setStatus('Carregando itens...');
  await loadItems(row.id,req);
  if(req===request.current)setLoading(false);
 }
 function closeBudget(){if(busy||loading||!confirmDiscard())return;setItemEditor(null);setEditorOpen(false);setItems([]);setSelection(null);setTitle('Novo orçamento');updateDirty(false)}
 function newBudget(){
  if(busy||loading||!confirmDiscard())return;
  syncState.current={origins:{},excluded:[]};
  setItemEditor(null);setEditorOpen(true);setSelection(null);setTitle(UNIFIED_BUDGET_TITLE);setItems(sortBudgetRows(reconcile([])));updateDirty(true);setStatus('Novo orçamento. Preencha os dados e clique em Salvar orçamento.');
 }
 async function save(){
  if(!supabase||!projectId||busy||loading)return;
  if(!title.trim()){setStatus('Informe o nome do orçamento.');return}
  if(items.some(x=>!x.description.trim()||!Number.isFinite(x.quantity)||x.quantity<0||!Number.isFinite(x.unitPrice)||x.unitPrice<0)){setStatus('Revise as descrições, quantidades e preços.');return}
  setBusy(true);setStatus('Salvando orçamento...');
  let budgetId=selectedRef.current;
  try{
   if(budgetId){
    const r=await supabase.from('eletripro_budgets').update({title:title.trim(),updated_at:new Date().toISOString()}).eq('id',budgetId).eq('project_id',projectId).select('id').single();
    if(r.error)throw r.error;
   }else{
    const r=await supabase.from('eletripro_budgets').insert({project_id:projectId,title:title.trim(),status:'rascunho'}).select('id').single();
    if(r.error)throw r.error;
    budgetId=r.data.id;setSelection(budgetId);
    setBudgets(old=>[...old,{id:budgetId!,title:title.trim(),status:'rascunho'}]);
   }
   const existing=await supabase.from('eletripro_budget_items').select('id').eq('budget_id',budgetId).eq('item_type','labor');
   if(existing.error)throw existing.error;
   const state=syncState.current;
   const keepIds=new Set(items.map(x=>x.id));
   const excluded=[...new Set([...state.excluded,...Object.entries(state.origins).filter(([id])=>!keepIds.has(id)).map(([,o])=>o.key)])];
   const origins:Record<string,BudgetOrigin>={};
   const persisted=items.map(item=>{const id=item.cloudId||crypto.randomUUID();if(state.origins[item.id])origins[id]=state.origins[item.id];return {...item,id,cloudId:id};});
   const payload=persisted.map(item=>({id:item.id,budget_id:budgetId,description:item.description.trim(),quantity:item.quantity,unit:item.unit,unit_price:item.unitPrice,item_type:item.itemType}));
   if(payload.length){const r=await supabase.from('eletripro_budget_items').upsert(payload,{onConflict:'id'});if(r.error)throw r.error;}
   const keep=new Set(persisted.map(x=>x.id));const removed=(existing.data||[]).filter(x=>!keep.has(x.id)).map(x=>x.id);
   if(removed.length){const r=await supabase.from('eletripro_budget_items').delete().eq('budget_id',budgetId).in('id',removed);if(r.error)throw r.error;}
   const metadata={origins,excluded};
   const meta=await supabase.from('eletripro_budgets').update({sync_state:metadata}).eq('id',budgetId).eq('project_id',projectId);if(meta.error)throw meta.error;
   syncState.current=metadata;setItems(sortBudgetRows(persisted));setBudgets(old=>old.map(x=>x.id===budgetId?{...x,title:title.trim(),sync_state:metadata}:x));
   updateDirty(false);setStatus('Orçamento salvo no Supabase.');
  }catch(e){setStatus('Falha ao salvar: '+(e instanceof Error?e.message:String(e))+'. Confira o orçamento antes de tentar novamente.')}
  finally{setBusy(false)}
 }
 async function removeBudget(){
  if(!supabase||!selectedId||!projectId||busy||!window.confirm('Excluir este orçamento e TODOS os seus itens do Supabase?'))return;
  setBusy(true);const id=selectedId;
  const r=await supabase.from('eletripro_budgets').delete().eq('id',id).eq('project_id',projectId);
  setBusy(false);
  if(r.error){setStatus('Erro ao excluir: '+r.error.message);return}
  setBudgets(old=>old.filter(x=>x.id!==id));setEditorOpen(false);setSelection(null);setTitle('Novo orçamento');setItems([]);updateDirty(false);setStatus('Orçamento excluído.');
 }
 const materialTotal=items.filter(x=>x.itemType!=='labor').reduce((sum,x)=>sum+x.quantity*x.unitPrice,0);
 const laborTotal=items.filter(x=>x.itemType==='labor').reduce((sum,x)=>sum+x.quantity*x.unitPrice,0);
 const total=laborTotal;
 async function exportBudgetPdf(){
  if(pdfBusy||loading||busy)return;
  if(!items.length){setStatus('Inclua itens antes de gerar o PDF.');return}
  const included=items.filter(x=>x.quantity>0&&(x.itemType==='labor'?pdfOptions.labor:pdfOptions.materials)).sort((a,b)=>a.description.localeCompare(b.description,'pt-BR',{numeric:true,sensitivity:'base'}));
  if(!included.length){setStatus('Selecione ao menos uma categoria com itens para o PDF.');return}
  const headers=['Descrição',...(pdfOptions.quantity?['Quantidade','Unidade']:[]),...(pdfOptions.unitPrice?['Valor unitário']:[]),...(pdfOptions.total?['Subtotal']:[])];
  const rows=included.map(x=>[x.description,...(pdfOptions.quantity?[x.quantity.toLocaleString('pt-BR',{maximumFractionDigits:3}),x.unit]:[]),...(pdfOptions.unitPrice?[moneyBR(x.unitPrice)]:[]),...(pdfOptions.total?[moneyBR(x.quantity*x.unitPrice)]:[])]);
  setPdfBusy(true);
  try{
   await downloadTechnicalPdf({title:'Orçamento de serviços',company:professional||'AjudaElétrica',logo,accent,client:pdfOptions.client?client.name:'Não informado',phone:pdfOptions.client?client.phone||undefined:undefined,email:pdfOptions.client?client.email||undefined:undefined,address:pdfOptions.client?client.location||undefined:undefined,sections:(['material','labor'] as const).filter(kind=>included.some(x=>x.itemType===kind)).map(kind=>({title:(kind==='labor'?'Mão de obra':'Lista de materiais')+' — '+title,headers,rows:rows.filter((_,i)=>included[i].itemType===kind)})),total:pdfOptions.total?moneyBR(included.reduce((sum,x)=>sum+x.quantity*x.unitPrice,0)):undefined},'AjudaElétrica-Orcamento-'+title.replace(/[^a-zA-Z0-9À-ÿ_-]/g,'-').slice(0,45)+'.pdf');
   setStatus('PDF do orçamento gerado.');
  }catch(e){setStatus('Erro ao gerar PDF: '+(e instanceof Error?e.message:String(e)))}finally{setPdfBusy(false)}
 }
 return <div style={{display:'grid',gap:16}}>
 <section className="panel"><div className="panel-heading"><div><h2>Orçamentos e mão de obra</h2></div><button className="outline" type="button" disabled={busy||loading} onClick={newBudget}><Plus size={16}/> Novo orçamento</button></div>
 {loading?<p className="hint">Carregando...</p>:budgets.length===0?<p className="hint">Nenhum orçamento salvo neste projeto.</p>:<div className="ep-record-list">{budgets.map((b,index)=><button key={b.id} type="button" disabled={busy} className="ep-record" onClick={()=>void selectBudget(b)}><span className="ep-record-number">{String(index+1).padStart(2,'0')}</span><span className="ep-record-name">{b.title}</span><span aria-hidden="true">›</span></button>)}</div>}
 {status&&/erro|falha/i.test(status)&&<p className="hint" role="alert">{status}</p>}
 </section>

 {editorOpen&&<div className="ep-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)closeBudget()}}><section className="panel ep-editor-card ep-budget-modern" role="dialog" aria-modal={true} aria-label={selectedId?'Editar orçamento':'Novo orçamento'}><div className="ep-editor-heading"><h2><Calculator size={20}/> {selectedId?'Editar orçamento':'Novo orçamento'}</h2>{<button type="button" className="ep-close" aria-label="Fechar" disabled={busy||loading} onClick={closeBudget}><X size={20}/></button>}</div>
 <div className="ep-edit-body ep-budget-body">
 <div className="ep-budget-hero"><Wallet size={25}/><div><span>Total de mão de obra</span><strong>{moneyBR(total)}</strong></div></div>{dirty&&<small className="ep-budget-dirty" role="status">Alterações não salvas</small>}
 <label>Nome do orçamento<input maxLength={160} value={title} disabled={busy||loading} onChange={e=>{setTitle(e.target.value);updateDirty(true)}}/></label>
 <div className="panel-heading"><h3><ClipboardList size={18}/> Lista de serviços</h3><button className="primary" type="button" disabled={busy||loading} onClick={()=>{setAddingItem(true);setItemEditor({id:uuid(),description:'',quantity:1,unit:'un',unitPrice:0,itemType:'labor'})}}><Plus size={16}/> Adicionar item</button></div>
 
 {serviceWarning&&<p className="hint">{serviceWarning}</p>}
 <div className="ep-record-list">{sortBudgetRows(items).map((x,index)=><div className="ep-material-record" key={x.id}><span className="ep-record-number">{String(index+1).padStart(2,'0')}</span><div className="ep-material-info"><strong>{x.description}</strong><span>{x.itemType==='labor'?'Mão de obra':'Material'} · {reportNum(x.quantity)} {x.unit} · {moneyBR(x.unitPrice)}/ {x.unit}</span><strong className="ep-budget-subtotal">{moneyBR(x.quantity*x.unitPrice)}</strong><span hidden></span></div><div className="ep-material-actions"><button className="outline" disabled={busy||loading} onClick={()=>{setAddingItem(false);setItemEditor({...x})}} aria-label="Editar item"><span aria-hidden="true">✎</span> Editar</button><button className="outline" disabled={busy||loading} onClick={()=>{if(window.confirm('Excluir '+x.description+' da lista?')){const origin=syncState.current.origins[x.id];if(origin)syncState.current.excluded=[...new Set([...syncState.current.excluded,origin.key])];setRowsDirty(old=>old.filter(y=>y.id!==x.id))}}} aria-label="Excluir item"><span aria-hidden="true">×</span> Excluir</button></div></div>)}</div>
 {!items.length&&<p className="hint">Nenhum item na lista.</p>}
 {itemEditor&&<div className="ep-budget-item-overlay"><div className="panel sizing-form ep-budget-item-dialog" role="dialog" aria-label={addingItem?"Adicionar item":"Editar item"}><div className="ep-editor-heading"><h3>{addingItem?'Adicionar item':'Editar item'}</h3><button className="outline" onClick={()=>setItemEditor(null)}>Cancelar</button></div>
 <label>Descrição<input value={itemEditor.description} readOnly={!addingItem} onChange={e=>setItemEditor(old=>old?{...old,description:e.target.value}:old)}/></label>
 {addingItem&&<div className="two"><label>Tipo<select value={itemEditor.itemType} onChange={e=>setItemEditor(old=>old?{...old,itemType:e.target.value as 'material'|'labor'}:old)}><option value="labor">Mão de obra</option></select></label><label>Unidade<select value={itemEditor.unit} onChange={e=>setItemEditor(old=>old?{...old,unit:e.target.value}:old)}>{['un','serviço','m','m²','h'].map(u=><option key={u}>{u}</option>)}</select></label></div>}
 <label>Quantidade</label><div style={{display:'flex',alignItems:'center',gap:8}}><button className="outline" disabled={itemEditor.quantity<=0} onClick={()=>setItemEditor(old=>old?{...old,quantity:Math.max(0,old.quantity-1)}:old)}>−</button>{itemEditor.itemType==='material'?<input type="number" min="0" step="0.001" value={itemEditor.quantity} onChange={e=>setItemEditor(old=>old?{...old,quantity:Math.max(0,Number(e.target.value))}:old)}/>:<strong>{itemEditor.quantity}</strong>}<button className="primary" onClick={()=>setItemEditor(old=>old?{...old,quantity:old.quantity+1}:old)}>+</button></div>
 {itemEditor.quantity>0&&<label>Valor unitário (R$)<input type="number" min="0" step="0.01" value={itemEditor.unitPrice} onChange={e=>setItemEditor(old=>old?{...old,unitPrice:Number(e.target.value)}:old)}/></label>}
 <strong>Total: {moneyBR(itemEditor.quantity*itemEditor.unitPrice)}</strong><button className="primary" disabled={!itemEditor.description.trim()||!Number.isFinite(itemEditor.quantity)||itemEditor.quantity<0||!Number.isFinite(itemEditor.unitPrice)||itemEditor.unitPrice<0} onClick={()=>{const item={...itemEditor,description:itemEditor.description.trim()};setRowsDirty(old=>sortBudgetRows(addingItem?[...old,item]:old.map(x=>x.id===item.id?item:x)));setItemEditor(null)}}>Confirmar item</button></div></div>}

    <details className="ep-budget-details"><summary>Personalizar PDF</summary><fieldset className="ep-budget-pdf-options">
 <div className="ep-budget-pdf-grid">{([['labor','Mão de obra / serviços'],['quantity','Quantidades e unidades'],['unitPrice','Valores unitários'],['total','Subtotais e total'],['client','Dados do cliente']] as const).map(([key,label])=><label key={key}><input type="checkbox" checked={pdfOptions[key]} onChange={e=>setPdfOptions(old=>({...old,[key]:e.target.checked}))}/>{label}</label>)}</div>
 <button type="button" className="outline" disabled={pdfBusy||busy||loading||!!itemEditor} onClick={()=>void exportBudgetPdf()}>{pdfBusy?'Gerando PDF...':'Gerar PDF do orçamento'}</button>
 </fieldset></details>
 <p className="hint" role="status">{status}</p>
 </div><div className="ep-budget-footer"><button className="primary" disabled={busy||loading||!projectId||!title.trim()||!!itemEditor} onClick={()=>void save()}>{busy?'Salvando...':'Salvar orçamento'}</button>{selectedId&&<button className="outline" disabled={busy||loading} onClick={()=>void removeBudget()}>Excluir orçamento</button>}<button className="outline" disabled={busy||loading} onClick={closeBudget}>Cancelar</button></div>
 </section></div>} </div>;
}


// Manutenção: registros separados dos parâmetros de projeto novo, armazenados no JSON do projeto.
type MaintenanceStatus='not_started'|'scheduled'|'in_progress'|'waiting'|'awaiting_payment'|'completed'|'cancelled';
type MaintenanceCircuit={id:string;name:string;phase:string;power:string;breaker:string;section:string;condition:string;notes:string;length?:string;newLoad?:boolean;newPower?:string;changeBreaker?:boolean;changeCables?:boolean;proposedBreaker?:string;proposedSection?:string;conductorCount?:string;materialUnitPrice?:string;breakerUnitPrice?:string;laborDescription?:string;laborPrice?:string;circuitVoltage?:string;referenceMethod?:string;loadedConductors?:string;ambientTemp?:string;groupedCircuits?:string;powerFactor?:string;phaseConductors?:string;neutralConductors?:string;earthConductors?:string;}
type MaintenanceCount={type:string;isAC?:boolean;quantity:number;unitPrice?:number;powerVA?:number;lengthM?:number;voltageV?:number;coolingBTU?:number;consumptionW?:number;powerFactor?:number};
type MaintenanceInfrastructure={id:string;description:string;unit:string;quantity:number;unitPrice:number};
type MaintenanceData={id?:string;completedAt?:string;amount?:number;boardLaborPrice?:string;boardLaborEnabled?:boolean;infrastructure?:MaintenanceInfrastructure[];additionalServices?:MaintenanceCount[];outlets?:MaintenanceCount[];lightingFixtures?:MaintenanceCount[];dedicatedCircuits?:MaintenanceCount[];status:MaintenanceStatus;scheduledDate?:string;scheduledTime?:string;visitDate:string;existingSupply:string;existingVoltage:string;circuitConnection?:string;existingMainBreaker:string;existingFeederSection:string;existingDR:string;existingDPS:string;grounding:string;observations:string;missingGrounding?:boolean;extraServices?:string;generalLaborDescription?:string;generalLaborPrice?:string;circuits:MaintenanceCircuit[];updatedAt?:string};
function maintenanceLaborRows(m:MaintenanceData):MaterialRow[]{
 const rows:MaterialRow[]=[];
 const amount=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)&&n>=0?n:0};
 for(const [key,label] of [['outlets','Tomadas'],['lightingFixtures','Iluminação'],['dedicatedCircuits','Circuitos específicos'],['additionalServices','Serviços adicionais']] as const){
  for(const [i,x] of (m[key]||[]).entries())if(amount(x.quantity)>0)rows.push({id:`labor-${key}-${i}`,item_type:'labor',description:`${label} — ${x.type}`,quantity:amount(x.quantity),unit:'un',unit_price:amount(x.unitPrice)});
 }
 for(const c of m.circuits)rows.push({id:`labor-${c.id}`,item_type:'labor',description:`${c.laborDescription?.trim()||'Adequação do circuito'} — ${c.name}`,quantity:1,unit:'serviço',unit_price:amount(c.laborPrice)});
 if(m.boardLaborEnabled)rows.push({id:'board-labor',item_type:'labor',description:BOARD_SERVICE,quantity:1,unit:'serviço',unit_price:amount(m.boardLaborPrice)});
 if(m.generalLaborDescription?.trim()||amount(m.generalLaborPrice)>0)rows.push({id:'general-labor',item_type:'labor',description:`Mão de obra geral — ${m.generalLaborDescription?.trim()||'Serviços de manutenção'}`,quantity:1,unit:'serviço',unit_price:amount(m.generalLaborPrice)});
 return rows;
}
const maintenanceStatusLabels:Record<MaintenanceStatus,string>={not_started:'Não iniciada',scheduled:'Agendada',in_progress:'Em andamento',waiting:'Aguardando materiais',awaiting_payment:'Aguardando pagamento',completed:'Concluída',cancelled:'Cancelada'};
const maintenanceDefaults:MaintenanceData={outlets:[],lightingFixtures:[],dedicatedCircuits:[],status:'not_started',scheduledTime:'',visitDate:'',existingSupply:'',existingVoltage:'',circuitConnection:'',existingMainBreaker:'',existingFeederSection:'',existingDR:'',existingDPS:'',grounding:'',observations:'',missingGrounding:false,extraServices:'',generalLaborDescription:'',generalLaborPrice:'',circuits:[]};
const validMaintenanceStatuses=Object.keys(maintenanceStatusLabels) as MaintenanceStatus[];
const safeMaintenance=(raw:unknown):MaintenanceData=>{const x=(raw&&typeof raw==='object'?raw:{}) as Partial<MaintenanceData>;return {...maintenanceDefaults,...x,infrastructure:Array.isArray(x.infrastructure)?x.infrastructure:[],additionalServices:Array.isArray(x.additionalServices)?x.additionalServices:[],scheduledTime:typeof x.scheduledTime==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x.scheduledTime)?x.scheduledTime:'',status:validMaintenanceStatuses.includes(x.status as MaintenanceStatus)?x.status!:'not_started',circuits:Array.isArray(x.circuits)?x.circuits:[],outlets:Array.isArray(x.outlets)?x.outlets:[],lightingFixtures:Array.isArray(x.lightingFixtures)?x.lightingFixtures:[],dedicatedCircuits:Array.isArray(x.dedicatedCircuits)?x.dedicatedCircuits:[]}};
// Pré-dimensionamento condicionado aos parâmetros informados e às tabelas já implementadas.
function maintenanceRecords(installation:any):MaintenanceData[]{
 const raw=Array.isArray(installation?.maintenances)?installation.maintenances:installation?.maintenance?[{...installation.maintenance,id:'legacy'}]:[];
 return raw.map((m:any)=>safeMaintenance(m));
}
function maintenanceAmount(m:MaintenanceData,catalog:CatalogDescription[]=[]){return [...maintenanceMaterialRows(m,catalog),...maintenanceLaborRows(m)].reduce((n,x)=>n+Number(x.quantity||0)*Number(x.unit_price||0),0);}
const maintenanceBreakerRatings=[6,10,16,20,25,32,40,50,63,80,100,125];
function maintenanceCircuitSizing(c:MaintenanceCircuit,existingVoltage:string,minSection=1.5){
 const power=Number(c.newPower),voltage=Number(c.circuitVoltage||existingVoltage),pf=Number(c.powerFactor||1);
 const method=c.referenceMethod||'B1',loaded=c.loadedConductors||'2';
 const temp=String(c.ambientTemp||'30'),group=String(c.groupedCircuits||'1');
 const ft=temperature5410['PVC 70 °C']?.[temp],fg=grouping5410.bundle?.[group];
 if(!c.newLoad||!(power>0)||!(voltage>0)||!(pf>0&&pf<=1)||!ft||!fg||!['B1','B2','C'].includes(method)||!['2','3'].includes(loaded))return null;
 const ib=power/voltage; // potência aparente em VA; fator de potência não deve ser aplicado novamente
 const table=ampacity5410['PVC 70 °C']?.copper?.[method]?.[loaded]||{};
 const length=Number(c.length),dropLimit=4;
 const choices=Object.entries(table).map(([section,base])=>({section:Number(section),iz:base*ft*fg})).filter(x=>x.section>=minSection).sort((a,b)=>a.section-b.section);
 const valid=choices.map(x=>{
  const breaker=terminalBreakerRating(maintenanceBreakerRatings,x.section,ib,x.iz);
  // Estimativa resistiva, cobre 0,0225 ohm.mm²/m a quente, ida e volta monofásica.
  const drop=length>0?100*(2*length*ib*0.0225/x.section)/voltage:null;
  return {...x,breaker,drop,valid:breaker!==undefined&&(drop===null||drop<=dropLimit)};
 }).find(x=>x.valid);
 return {ib,voltage,method,loaded,ft,fg,choice:valid||null,dropPending:!(length>0),dropLimit};
}
const maintenanceAC=(x:MaintenanceCount)=>x.isAC??(x.type==='Ar-condicionado');
const maintenancePower=(x:MaintenanceCount)=>maintenanceAC(x)?Number(x.coolingBTU||0)*0.1:Number(x.powerVA||0);
function maintenanceDedicatedSizing(x:MaintenanceCount,m:MaintenanceData){if(!m.circuitConnection||!(Number(x.lengthM)>0)||!(maintenancePower(x)>0)||!(x.quantity>0))return null;return maintenanceCircuitSizing({id:'',name:x.type,phase:'',power:'',breaker:'',section:'',condition:'',notes:'',newLoad:true,newPower:String(x.quantity*maintenancePower(x)),circuitVoltage:m.existingVoltage,length:String(x.lengthM),referenceMethod:'B1',loadedConductors:'2',ambientTemp:'30',groupedCircuits:'1'},m.existingVoltage,2.5);}
const maintenanceDateBR=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)?`${v.slice(8,10)}/${v.slice(5,7)}/${v.slice(0,4)}`:(v||'Não informada');
function MaintenanceChoices({title,value,options,onChange}:{title:string;value:string;options:{value:string;label:string}[];onChange:(value:string)=>void}){
 return <div className="maintenance-field"><strong>{title}</strong><div className="maintenance-choices" role="group" aria-label={title}>{options.map(o=><button type="button" key={o.value} className={'maintenance-choice'+(value===o.value?' selected':'')} aria-pressed={value===o.value} onClick={()=>onChange(value===o.value?'':o.value)}>{o.label}</button>)}</div></div>;
}
const maintenanceOptions=(values:string[])=>values.map(value=>({value,label:value}));
function MaintenancePanel({client,userId,maintenanceId,recordNumber,onSaved,onReport,hasConflict}:{recordNumber:number;client:Client;userId:string;maintenanceId:string;onSaved:()=>void;onReport:()=>void;hasConflict:(date:string,time:string)=>boolean}){
 const [data,setData]=useState<MaintenanceData>(maintenanceDefaults),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[message,setMessage]=useState(''),[expanded,setExpanded]=useState(true),[loadFailed,setLoadFailed]=useState(false);
 const [revenueDraft,setRevenueDraft]=useState<{next:MaintenanceData;values:RevenueChoice}|null>(null);
 const [step,setStep]=useState(0);
 const [maintenanceCatalog,setMaintenanceCatalog]=useState<CatalogDescription[]>([]);
 const [infraDraft,setInfraDraft]=useState<MaintenanceInfrastructure|null>(null);
 const [infraChoice,setInfraChoice]=useState('');
 const [infraSearch,setInfraSearch]=useState('');
 const openInfra=(row?:MaintenanceInfrastructure)=>{setInfraChoice('');setInfraSearch('');setInfraDraft(row?{...row}:{id:crypto.randomUUID(),description:'',unit:'un',quantity:1,unitPrice:0})};
 const saveInfra=()=>{if(!infraDraft||!infraDraft.description.trim()||!infraDraft.unit.trim()||!Number.isFinite(infraDraft.quantity)||infraDraft.quantity<=0||!Number.isFinite(infraDraft.unitPrice)||infraDraft.unitPrice<0)return;const row={...infraDraft,description:infraDraft.description.trim(),unit:infraDraft.unit.trim()};setData(d=>({...d,infrastructure:(d.infrastructure||[]).some(x=>x.id===row.id)?(d.infrastructure||[]).map(x=>x.id===row.id?row:x):[...(d.infrastructure||[]),row]}));setInfraDraft(null)};

 useEffect(()=>{let live=true;void loadActiveElectricalCatalog().then(v=>{if(live)setMaintenanceCatalog(v)});return()=>{live=false}},[client.id,userId,step]);
 useEffect(()=>{setStep(0);setInfraDraft(null);let live=true;setLoading(true);void(async()=>{const r=await supabase.from('eletripro_projects').select('installation').eq('client_id',client.id).eq('owner_id',userId).maybeSingle();if(live){const found=maintenanceRecords(r.data?.installation).find(m=>m.id===maintenanceId);setData(safeMaintenance(found));setExpanded(!found);setLoadFailed(!!r.error||!found);setMessage(r.error?'Erro ao carregar: '+r.error.message:!found?'Manutenção não encontrada.':'');setLoading(false)}})();return()=>{live=false}},[client.id,userId]);
 const update=(key:keyof MaintenanceData,value:string|boolean)=>setData(d=>({...d,[key]:value}));
 const changeCount=(key:'outlets'|'lightingFixtures'|'dedicatedCircuits'|'additionalServices',type:string,delta:number)=>setData(d=>{const current=d[key]||[];const old=current.find(x=>x.type===type);const quantity=Math.max(0,Math.min(9999,(old?.quantity||0)+delta));return {...d,[key]:[...current.filter(x=>x.type!==type),{...old,type,quantity,unitPrice:old?.unitPrice||0}]};});
 const changeUnitPrice=(key:'outlets'|'lightingFixtures'|'dedicatedCircuits'|'additionalServices',type:string,raw:string)=>setData(d=>{const current=d[key]||[];const old=current.find(x=>x.type===type);const parsed=Number(raw);const unitPrice=Number.isFinite(parsed)?Math.min(9999999,Math.max(0,parsed)):0;return {...d,[key]:[...current.filter(x=>x.type!==type),{...old,type,quantity:old?.quantity||0,unitPrice}]};});
 const [itemModal,setItemModal]=useState<'outlets'|'lightingFixtures'|'dedicatedCircuits'|'additionalServices'|null>(null);
 const [itemName,setItemName]=useState(''),[itemPower,setItemPower]=useState(''),[itemLength,setItemLength]=useState(''),[itemAC,setItemAC]=useState(false);
 const [itemQty,setItemQty]=useState('1'),[itemPrice,setItemPrice]=useState('0');
 const openItem=(key:'outlets'|'lightingFixtures'|'dedicatedCircuits'|'additionalServices')=>{setItemModal(key);setItemQty('1');setItemPrice('0');setItemName('');setItemPower('');setItemLength('');setItemAC(false)};
 const saveItem=()=>{if(!itemModal||!itemName.trim()||!Number.isInteger(Number(itemQty))||Number(itemQty)<1||Number(itemQty)>9999||!Number.isFinite(Number(itemPrice))||Number(itemPrice)<0)return;const key=itemModal,type=itemName.trim();if((data[key]||[]).some(x=>x.type.toLowerCase()===type.toLowerCase()))return;const dedicated=key==='dedicatedCircuits';if(dedicated&&(!(Number(itemPower)>0)||!(Number(itemLength)>0)))return;setData(d=>({...d,[key]:[...(d[key]||[]),{type,quantity:dedicated?1:Number(itemQty),unitPrice:Number(itemPrice),...(dedicated?{isAC:itemAC,powerVA:itemAC?Number(itemPower)*0.1:Number(itemPower),coolingBTU:itemAC?Number(itemPower):undefined,lengthM:Number(itemLength)}:{})}]}));setItemModal(null)};
 const dedicatedSizing=(item:MaintenanceCount)=>maintenanceDedicatedSizing(item,data);
 const moneyBR=(value:number)=>value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const renderCounts=(title:string,key:'outlets'|'lightingFixtures'|'additionalServices')=><details className="maintenance-field ep-point-group"><summary>{title}<small>{(data[key]||[]).reduce((n,x)=>n+x.quantity,0)} un. · {moneyBR((data[key]||[]).reduce((n,x)=>n+x.quantity*(x.unitPrice||0),0))}</small></summary><button type="button" className="primary" onClick={()=>openItem(key)}>{key==='additionalServices'?'+ Incluir serviço':'+ Incluir item'}</button>{(data[key]||[]).length>0&&<div className="maintenance-price-scroll"><table className="maintenance-price-table"><thead><tr><th>Item</th><th>Quantidade</th><th>Preço unitário (R$)</th><th>Total</th></tr></thead><tbody>{(data[key]||[]).map(x=>x.type).map(type=>{const item=(data[key]||[]).find(x=>x.type===type);const quantity=item?.quantity||0;return <tr key={type}><td data-label="Item">{type}</td><td data-label="Quantidade"><div className="maintenance-counter-actions"><button type="button" className="outline" disabled={!quantity} onClick={()=>changeCount(key,type,-1)}>−</button><output>{quantity}</output><button type="button" className="outline" onClick={()=>changeCount(key,type,1)}>+</button></div></td><td data-label="Unitário (R$)">{<input type="number" min="0" step="0.01" value={item?.unitPrice??0} onChange={e=>changeUnitPrice(key,type,e.target.value)}/>}</td><td data-label="Subtotal">{moneyBR(quantity*(item?.unitPrice||0))}<button type="button" className="outline ep-point-delete" onClick={()=>setData(d=>({...d,[key]:(d[key]||[]).filter(x=>x.type!==type)}))}>Excluir</button></td></tr>})}</tbody></table></div>}</details>;
 const renderDedicated=()=> <details className="maintenance-field ep-point-group"><summary>Circuitos específicos<small>{(data.dedicatedCircuits||[]).reduce((n,x)=>n+x.quantity,0)} un. · {moneyBR((data.dedicatedCircuits||[]).reduce((n,x)=>n+x.quantity*(x.unitPrice||0),0))}</small></summary><button type="button" className="primary" onClick={()=>openItem('dedicatedCircuits')}>+ Incluir circuito</button><div className="maintenance-price-scroll"><table className="maintenance-price-table"><thead><tr><th>Circuito</th><th>Potência</th><th>Comprimento (m)</th><th>Disjuntor / cabo sugeridos</th><th>Valor (R$)</th><th>Total</th><th>Ações</th></tr></thead><tbody>{(data.dedicatedCircuits||[]).filter(x=>x.quantity>0).map(item=>{const result=dedicatedSizing(item);return <tr key={item.type}><td data-label="Circuito">{item.type}{item.quantity>1?` (${item.quantity} un.)`:''}</td><td data-label="Potência">{maintenanceAC(item)?`${item.coolingBTU||0} BTU/h / ${maintenancePower(item)} W`:`${item.powerVA||0} VA`}</td><td data-label="Comprimento (m)"><input type="number" min="0.1" step="any" value={item.lengthM??''} onChange={e=>setData(d=>({...d,dedicatedCircuits:(d.dedicatedCircuits||[]).map(x=>x.type===item.type?{...x,lengthM:Number(e.target.value)}:x)}))}/></td><td data-label="Disjuntor / cabo">{result?.choice?<div className="ep-sizing-pair"><div><small>Disjuntor sugerido</small><strong>{result.choice.breaker} A</strong></div><div><small>Cabo sugerido</small><strong>{result.choice.section} mm²</strong></div></div>:'Dimensionamento pendente / revisão técnica'}</td><td data-label="Unitário (R$)"><input type="number" min="0" step="0.01" value={item.unitPrice??0} onChange={e=>changeUnitPrice('dedicatedCircuits',item.type,e.target.value)}/></td><td data-label="Subtotal">{moneyBR(item.quantity*(item.unitPrice||0))}</td><td data-label="Ações"><button type="button" className="outline" onClick={()=>setData(d=>({...d,dedicatedCircuits:(d.dedicatedCircuits||[]).filter(x=>x.type!==item.type)}))}>Excluir</button></td></tr>})}</tbody></table></div></details>;
 const [draft,setDraft]=useState<MaintenanceCircuit|null>(null);
 const editCircuit=(c:MaintenanceCircuit)=>setDraft({...c});
 const updateDraft=(key:keyof MaintenanceCircuit,value:string|boolean)=>setDraft(d=>d?{...d,[key]:value}:d);
 const draftSizing=draft&&data.circuitConnection&&Number(draft.length)>0?maintenanceCircuitSizing({...draft,newLoad:true,circuitVoltage:data.existingVoltage,referenceMethod:'B1',loadedConductors:'2',ambientTemp:'30',groupedCircuits:'1',powerFactor:'1'},data.existingVoltage,2.5):null;
 const draftValid=!!(draft?.name.trim()&&Number(draft.section)>0&&Number(draft.breaker)>0&&Number(draft.length)>0&&Number(draft.newPower)>0&&draftSizing?.choice&&Number(draft.laborPrice||0)>=0);
 const commitDraft=()=>{if(!draft||!draftValid||!draftSizing?.choice)return;const choice=draftSizing.choice;const saved:MaintenanceCircuit={...draft,newLoad:true,circuitVoltage:data.existingVoltage,phase:data.circuitConnection||'',referenceMethod:'B1',loadedConductors:'2',ambientTemp:'30',groupedCircuits:'1',powerFactor:'1',proposedBreaker:String(choice.breaker),proposedSection:String(choice.section),phaseConductors:data.circuitConnection==='F+F+T'?'2':'1',neutralConductors:data.circuitConnection==='F+F+T'?'0':'1',earthConductors:'1',laborDescription:draft.laborDescription||'Adequação do circuito'};setData(d=>({...d,circuits:d.circuits.some(c=>c.id===saved.id)?d.circuits.map(c=>c.id===saved.id?saved:c):[...d.circuits,saved]}));setDraft(null);setMessage('Circuito atualizado. Clique em Salvar manutenção para gravar.');};
 const save=async(next:MaintenanceData=data,confirmedAmount?:number)=>{if(saving||loadFailed)return;if(data.status==='completed'&&next.status==='awaiting_payment'&&!window.confirm('A receita de finalização anterior será removida. Os recebimentos parciais serão mantidos. Continuar?'))return;if(next.status==='completed'&&confirmedAmount===undefined){let paid=0;try{paid=receiptTotal(await fetchReceipts(userId,client.id,maintenanceId))}catch(e:any){setMessage(e.message);return;}setRevenueDraft({next,values:{paid,materials:revenueSum(maintenanceMaterialRows(next,maintenanceCatalog)),labor:revenueSum(maintenanceLaborRows(next)),previousAmount:data.status==='completed'?(data.amount??maintenanceAmount(data)):undefined}});return;}if(!['completed','cancelled','awaiting_payment'].includes(next.status)&&next.scheduledDate&&next.scheduledTime&&hasConflict(next.scheduledDate,next.scheduledTime)){setMessage('Já existe outro atendimento nesta data e horário. Escolha outro horário.');return;}if(next.scheduledTime&&(!next.scheduledDate||!/^([01]\d|2[0-3]):[0-5]\d$/.test(next.scheduledTime))){setMessage('Informe uma data de realização e um horário válido.');return;}setSaving(true);setMessage('');try{const r=await supabase.from('eletripro_projects').select('id,installation').eq('client_id',client.id).eq('owner_id',userId).maybeSingle();if(r.error)throw r.error;const records=maintenanceRecords(r.data?.installation);const previous=records.find(m=>m.id===maintenanceId);if(!previous)throw new Error("Manutenção não encontrada");const maintenance={...next,id:maintenanceId,updatedAt:new Date().toISOString(),completedAt:next.status==='completed'?(previous.completedAt||new Date().toISOString()):undefined,amount:next.status==='completed'?confirmedAmount:next.status==='awaiting_payment'?maintenanceAmount(next,maintenanceCatalog):undefined};const installation={...(r.data?.installation||{}),maintenances:records.map(m=>m.id===maintenanceId?maintenance:m)};const saved=r.data?.id?await supabase.from('eletripro_projects').update({installation,updated_at:new Date().toISOString()}).eq('id',r.data.id).eq('owner_id',userId):await supabase.from('eletripro_projects').insert({client_id:client.id,owner_id:userId,installation});if(saved.error)throw saved.error;setData(maintenance);setRevenueDraft(null);onSaved();setExpanded(false);setMessage('Manutenção salva no Supabase.')}catch(e:any){setMessage('Erro ao salvar: '+(e?.message||'Falha desconhecida'))}finally{setSaving(false)}};
 return <section className={`sizing-form ep-maintenance ep-maint-unified${!expanded?' ep-maint-compact':' ep-maint-editor'}`} >{revenueDraft&&<RevenueDialog values={revenueDraft.values} busy={saving} onCancel={()=>setRevenueDraft(null)} onConfirm={amount=>void save(revenueDraft.next,amount)}/ >}{loading?<p>Carregando manutenção...</p>:loadFailed?<p role="alert">{message}</p>:!expanded?<><article className="ep-maint-record"><div className="ep-maint-record-title ep-maint-unified-title"><span className="ep-maint-symbol"><Wrench size={18}/></span><strong>Manutenção {recordNumber}</strong><div className="ep-maint-status-picker"><SlimStatus label={maintenanceStatusLabels[data.status]}/><ChevronDown size={13}/><select aria-label="Alterar status da manutenção" disabled={saving} value={data.status} onChange={e=>void save({...data,status:e.target.value as MaintenanceStatus})}>{validMaintenanceStatuses.map(value=><option key={value} value={value}>{maintenanceStatusLabels[value]}</option>)}</select></div></div><div className="ep-maint-dates"><div><CalendarDays size={17}/><span>Visita<strong>{maintenanceDateBR(data.visitDate)}</strong></span></div><div><Clock size={17}/><span>Realização<strong>{data.scheduledDate?maintenanceDateBR(data.scheduledDate)+(data.scheduledTime?' às '+data.scheduledTime:''):'Não agendada'}</strong></span></div></div>{!loading&&!loadFailed&&!expanded&&['scheduled','in_progress','waiting','awaiting_payment','completed'].includes(data.status)&&<ReceiptPanel owner={userId} client={client.id} keyId={maintenanceId} total={data.status==='awaiting_payment'?(data.amount??maintenanceAmount(data,maintenanceCatalog)):maintenanceAmount(data,maintenanceCatalog)} finalAmount={data.status==='completed'?data.amount||0:0} onSaved={async()=>{if(data.status==='awaiting_payment'){const paid=receiptTotal(await fetchReceipts(userId,client.id,maintenanceId));const total=data.amount??maintenanceAmount(data,maintenanceCatalog);if(total>0&&Math.round(paid*100)>=Math.round(total*100)){await save({...data,status:'completed'},0);return;}}onSaved();}}/ >}<div className="ep-maint-unified-actions"><button type="button" className="primary" disabled={saving} onClick={()=>{setStep(0);setExpanded(true)}}><FolderOpen size={16}/> Abrir serviço</button><button type="button" className="outline" disabled={saving} onClick={onReport}><FileText size={16}/> Configurar PDF</button>{data.status==='completed'&&<button type="button" className="outline" disabled={saving} onClick={()=>void save(data)}>Corrigir receita</button>}</div></article>{message&&<p role="status" className="hint">{message}</p>}</>:<><div className="ep-maint-modern-heading"><Wrench size={19}/><h2>Editar manutenção {recordNumber}</h2></div><nav className="ep-maint-nav ep-maint-step-tabs" aria-label="Etapas da manutenção" style={{gridTemplateColumns:"repeat(auto-fit,minmax(90px,1fr))"}}>{['Visita','Pontos','Circuitos','Infraestrutura','Resumo'].map((label,index)=><button key={label} type="button" className={step===index?'primary':'outline'} aria-pressed={step===index} onClick={()=>setStep(index)}>{label}</button>)}</nav><div className="ep-maint-step" hidden={step!==0}><label>Status<select value={data.status} onChange={e=>update('status',e.target.value)}>{validMaintenanceStatuses.map(value=><option key={value} value={value}>{maintenanceStatusLabels[value]}</option>)}</select></label>
 <label>Data da visita<input type="date" value={data.visitDate} onChange={e=>update('visitDate',e.target.value)}/></label><div className="ep-maint-schedule" style={{display:'grid',gridTemplateColumns:'minmax(0,3fr) minmax(0,2fr)',gap:12,alignItems:'end',gridColumn:'1 / -1'}}><label style={{minWidth:0}}>Realização<input style={{width:'100%',minWidth:0}} type="date" value={data.scheduledDate||''} onChange={e=>setData(d=>({...d,scheduledDate:e.target.value,scheduledTime:e.target.value?d.scheduledTime:''}))}/></label><label style={{minWidth:0}}>Horário<input style={{width:'100%',minWidth:0}} type="time" step={60} disabled={!data.scheduledDate} value={data.scheduledTime||''} onChange={e=>update('scheduledTime',e.target.value)}/></label></div>
 <MaintenanceChoices title="Tipo da rede" value={data.existingSupply} options={[{value:'single',label:'Monofásico'},{value:'two',label:'Bifásico'},{value:'three',label:'Trifásico'}]} onChange={value=>update('existingSupply',value)}/>
 <MaintenanceChoices title="Tensão do circuito (V)" value={data.existingVoltage} options={maintenanceOptions(['127','220','380','440'])} onChange={value=>setData(d=>({...d,existingVoltage:value,circuitConnection:''}))}/>
 {data.existingVoltage&&<><MaintenanceChoices title="Ligação do circuito" value={data.circuitConnection||''} options={[{value:'F+N+T',label:'F+N+T'},{value:'F+F+T',label:'F+F+T'}]} onChange={value=>update('circuitConnection',value)}/><details><summary>Orientação técnica</summary><p className="hint">Confirme a ligação e a tensão reais. F = fase, N = neutro, T = terra (PE). Não utilize F+F+T em 127 V sem verificação técnica.</p></details></>}

 <MaintenanceChoices title="Disjuntor geral existente (A)" value={['50','63'].includes(data.existingMainBreaker)?data.existingMainBreaker:data.existingMainBreaker?'other':''} options={[{value:'50',label:'50 A'},{value:'63',label:'63 A'},{value:'other',label:'Outro'}]} onChange={value=>update('existingMainBreaker',value==='other'?'other':value)}/>{!['','50','63'].includes(data.existingMainBreaker)&&<label>Outro disjuntor geral (A)<input type="number" min="1" value={data.existingMainBreaker==='other'?'':data.existingMainBreaker} onChange={e=>update('existingMainBreaker',e.target.value||'other')}/></label>}
 <MaintenanceChoices title="Seção do alimentador existente (mm²)" value={['10','16'].includes(data.existingFeederSection)?data.existingFeederSection:data.existingFeederSection?'other':''} options={[{value:'10',label:'10 mm²'},{value:'16',label:'16 mm²'},{value:'other',label:'Outro'}]} onChange={value=>update('existingFeederSection',value==='other'?'other':value)}/>{!['','10','16'].includes(data.existingFeederSection)&&<label>Outra seção do alimentador (mm²)<input type="number" min="0.1" step="any" value={data.existingFeederSection==='other'?'':data.existingFeederSection} onChange={e=>update('existingFeederSection',e.target.value||'other')}/></label>}
 <div className="two"><MaintenanceChoices title="Possui DR?" value={data.existingDR} options={[{value:'yes',label:'Sim'},{value:'no',label:'Não'},{value:'unknown',label:'Não verificado'}]} onChange={value=>update('existingDR',value)}/><MaintenanceChoices title="Possui DPS?" value={data.existingDPS} options={[{value:'yes',label:'Sim'},{value:'no',label:'Não'},{value:'unknown',label:'Não verificado'}]} onChange={value=>update('existingDPS',value)}/></div>
 <MaintenanceChoices title="Aterramento" value={data.missingGrounding?'inadequate':data.grounding==='Aterramento verificado'?'verified':data.grounding==='Aterramento não verificado'?'unknown':''} options={[{value:'verified',label:'Verificado'},{value:'inadequate',label:'Ausente / inadequado'},{value:'unknown',label:'Não verificado'}]} onChange={value=>setData(d=>({...d,missingGrounding:value==='inadequate',grounding:value==='verified'?'Aterramento verificado':value==='unknown'?'Aterramento não verificado':value==='inadequate'?'Aterramento ausente ou inadequado':''}))}/>
 <label>Medições e detalhes do aterramento<input value={data.grounding} onChange={e=>update('grounding',e.target.value)} placeholder="Informações complementares (opcional)"/></label>
 </div><div className="ep-maint-step ep-points-step" hidden={step!==1}>{renderCounts('Tomadas','outlets')}
 {renderCounts('Iluminação','lightingFixtures')}
 {renderDedicated()}
 {itemModal&&<div className="ep-item-overlay" role="presentation"><div role="dialog" aria-modal="true" aria-label="Incluir cadastro" className="panel ep-item-dialog" onKeyDown={e=>{if(e.key==='Escape')setItemModal(null)}}><h3>{itemModal==='dedicatedCircuits'?'Incluir circuito':itemModal==='additionalServices'?'Incluir serviço':itemModal==='outlets'?'Incluir tomada':'Incluir iluminação'}</h3><label>{itemModal==='additionalServices'?'Descrição':'Nome'}<input value={itemName} onChange={e=>setItemName(e.target.value)} placeholder="Informe o nome"/></label>{itemModal==='dedicatedCircuits'?<><label className="ep-item-check"><input type="checkbox" checked={itemAC} onChange={e=>setItemAC(e.target.checked)}/> Ar-condicionado</label><div className="ep-item-grid"><label>{itemAC?'Capacidade (BTU/h)':'Potência (VA)'}<input type="number" min="1" value={itemPower} onChange={e=>setItemPower(e.target.value)}/></label><label>Comprimento (m)<input type="number" min="0.1" step="any" value={itemLength} onChange={e=>setItemLength(e.target.value)}/></label></div></>:null}<div className="ep-item-grid">{itemModal!=='dedicatedCircuits'&&<label>Quantidade<input type="number" min="1" max="9999" step="1" value={itemQty} onChange={e=>setItemQty(e.target.value)}/></label>}<label>Valor unitário (R$)<input type="number" min="0" step="0.01" value={itemPrice} onChange={e=>setItemPrice(e.target.value)}/></label></div><div className="ep-item-total"><span>Subtotal</span><strong>{moneyBR((itemModal==='dedicatedCircuits'?1:Number(itemQty)||0)*(Number(itemPrice)||0))}</strong></div><div className="ep-item-grid"><button type="button" className="outline" onClick={()=>setItemModal(null)}>Cancelar</button><button type="button" className="primary" disabled={!itemName.trim()||(data[itemModal]||[]).some(x=>x.type.toLowerCase()===itemName.trim().toLowerCase())||!Number.isInteger(Number(itemQty))||Number(itemQty)<1||Number(itemQty)>9999||!Number.isFinite(Number(itemPrice))||Number(itemPrice)<0||(itemModal==='dedicatedCircuits'&&(!(Number(itemPower)>0)||!(Number(itemLength)>0)))} onClick={saveItem}>Salvar</button></div></div></div>}
 {renderCounts('Serviços adicionais','additionalServices')}
 <details className="ep-point-group"><summary>Mão de obra geral e observações</summary>{data.extraServices&&<label>Serviços anteriores<textarea rows={2} value={data.extraServices} onChange={e=>update('extraServices',e.target.value)}/></label>}
 <div className="two"><label>Mão de obra geral (descrição)<input value={data.generalLaborDescription||''} onChange={e=>update('generalLaborDescription',e.target.value)} placeholder="Ex.: execução dos serviços de manutenção"/></label><label>Valor da mão de obra geral (R$)<input type="number" min="0" step="0.01" value={data.generalLaborPrice||''} onChange={e=>update('generalLaborPrice',e.target.value)}/></label></div>
 <label>Observações e não conformidades<textarea rows={3} value={data.observations} onChange={e=>update('observations',e.target.value)}/></label></details>
 </div><div className="ep-maint-step ep-circuits-step" hidden={step!==2}><div className="ep-circuit-heading"><h3>Circuitos existentes</h3>{!draft&&<button type="button" className="outline" onClick={()=>setDraft({id:crypto.randomUUID(),name:'',phase:'',power:'',breaker:'',section:'',condition:'',notes:'',length:'',newLoad:false,newPower:'',changeBreaker:false,changeCables:false,conductorCount:''})}>+ Incluir circuito</button>}</div>{!draft&&data.circuits.length===0&&<small>Nenhum circuito cadastrado.</small>}{draft?<div className="ep-circuit-form"><h3>{data.circuits.some(c=>c.id===draft.id)?'Editar circuito':'Incluir circuito existente'}</h3><label>Nome do circuito<input value={draft.name} onChange={e=>updateDraft('name',e.target.value)}/></label><h4>Instalação atual</h4><div className="ep-circuit-grid"><label>Cabo existente (mm²)<input type="number" min="0.1" step="any" value={draft.section} onChange={e=>updateDraft('section',e.target.value)}/></label><label>Disjuntor existente (A)<input type="number" min="1" value={draft.breaker} onChange={e=>updateDraft('breaker',e.target.value)}/></label></div><h4>Adequação</h4><div className="ep-circuit-grid"><label>Nova potência (VA)<input type="number" min="1" value={draft.newPower||''} onChange={e=>updateDraft('newPower',e.target.value)}/></label><label>Comprimento (m)<input type="number" min="0.1" step="any" value={draft.length||''} onChange={e=>updateDraft('length',e.target.value)}/></label><label>Mão de obra (R$)<input type="number" min="0" step="0.01" value={draft.laborPrice||''} onChange={e=>updateDraft('laborPrice',e.target.value)}/></label></div><h4>Adequações</h4>{draftSizing?.choice?<div className="ep-replace-grid">{([{label:'Cabos',old:draft.section,proposed:draftSizing.choice.section,unit:'mm²',field:'changeCables'},{label:'Disjuntor',old:draft.breaker,proposed:draftSizing.choice.breaker,unit:'A',field:'changeBreaker'}] as const).map(item=><div className="ep-replace-card" key={item.field}><strong>{item.label}</strong><small>Existente: {item.old||'—'} {item.unit}</small><small>Recomendado</small><b>{item.proposed} {item.unit}</b>{Number(item.old)>0&&Number(item.old)<item.proposed&&<small className="ep-review-note">Abaixo do valor sugerido</small>}<label className="ep-replace-check"><input type="checkbox" checked={!!draft[item.field]} onChange={e=>updateDraft(item.field,e.target.checked)}/> Substituir</label></div>)}</div>:<p className="hint">Informe potência, comprimento, tensão e ligação para dimensionar.</p>}<div className="ep-circuit-actions"><button type="button" className="primary" disabled={!draftValid} onClick={commitDraft}>Salvar circuito</button><button type="button" className="outline" onClick={()=>setDraft(null)}>Cancelar</button></div></div>:<div className="ep-circuit-list">{data.circuits.map(c=><article className="ep-circuit-record" key={c.id}><strong>{c.name}</strong><div className="ep-circuit-grid"><div><small>Nova potência</small><b>{c.newPower||'—'} VA</b></div><div><small>Comprimento</small><b>{c.length||'—'} m</b></div></div><div className="ep-replace-grid">{[{label:'Cabos',old:c.section,next:c.proposedSection,unit:'mm²',replace:c.changeCables},{label:'Disjuntor',old:c.breaker,next:c.proposedBreaker,unit:'A',replace:c.changeBreaker}].map(item=><div className="ep-replace-card" key={item.label}><strong>{item.label}</strong><small>Existente: {item.old||'—'} {item.unit}</small><small>Recomendado</small><b>{item.next||'—'} {item.unit}</b><small>{item.replace?'Substituição selecionada':'Sem troca selecionada'}</small></div>)}</div><div className="ep-circuit-actions"><button type="button" className="outline" onClick={()=>editCircuit(c)}>Editar</button><button type="button" className="outline" onClick={()=>setData(d=>({...d,circuits:d.circuits.filter(x=>x.id!==c.id)}))}>Excluir</button></div></article>)}</div>}</div><div className="ep-maint-step" hidden={step!==3}><style>{` .ep-infra-card{display:grid;gap:10px;min-width:0;padding:12px;margin:8px 0;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 18%,transparent);border-radius:12px;background:color-mix(in srgb,currentColor 4%,transparent)} .ep-infra-top{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:10px} .ep-infra-top strong{min-width:0;overflow-wrap:anywhere;line-height:1.35} .ep-infra-qty{white-space:nowrap;padding:4px 8px;border-radius:8px;background:color-mix(in srgb,currentColor 9%,transparent);font-weight:600} .ep-infra-actions{display:flex;gap:8px;min-width:0} .ep-infra-card .ep-infra-actions button{position:static;flex:1 1 0;width:auto;min-width:0;max-width:100%;margin:0;white-space:normal;min-height:44px} @media(max-width:600px){.ep-infra-panel .panel-heading,.ep-infra-panel .ep-circuit-heading{display:flex;flex-wrap:wrap;gap:10px}.ep-infra-panel .panel-heading button,.ep-infra-panel .ep-circuit-heading button{width:100%}.ep-infra-panel .ep-infra-bulk{width:100%;margin:8px 0}} `}</style><div className="ep-circuit-heading"><h3>Itens de infraestrutura</h3><button type="button" className="outline" onClick={()=>openInfra()}>+ Incluir item</button></div>{!(data.infrastructure||[]).length&&<small>Nenhum item cadastrado.</small>}{infraDraft&&<div className="ep-circuit-form"><h3>Incluir / editar infraestrutura</h3><label>Pesquisar no banco de dados<input value={infraSearch} onChange={e=>setInfraSearch(e.target.value)}/></label><label>Material<select value={infraChoice} onChange={e=>{const v=e.target.value;setInfraChoice(v);const c=maintenanceCatalog[Number(v)];if(v!==''&&c)setInfraDraft(d=>d?{...d,description:c.name,unit:c.unit||'un',unitPrice:Number(c.unit_price)||0}:d)}}><option value="">Selecione ou informe manualmente</option>{maintenanceCatalog.map((c,i)=>({c,i})).filter(({c})=>c.active&&catalogKey(c.name).includes(catalogKey(infraSearch))).map(({c,i})=><option key={i} value={String(i)}>{c.name} — {c.unit||'un'}</option>)}</select></label><label>Descrição<input value={infraDraft.description} onChange={e=>{setInfraChoice('');setInfraDraft(d=>d?{...d,description:e.target.value}:d)}}/></label><div className="ep-circuit-grid"><label>Unidade<input value={infraDraft.unit} onChange={e=>setInfraDraft(d=>d?{...d,unit:e.target.value}:d)}/></label><label>Quantidade<input type="number" min="0.001" step="any" value={infraDraft.quantity||''} onChange={e=>setInfraDraft(d=>d?{...d,quantity:Number(e.target.value)}:d)}/></label><label>Valor unitário (R$)<input type="number" min="0" step="0.01" value={infraDraft.unitPrice} onChange={e=>setInfraDraft(d=>d?{...d,unitPrice:Number(e.target.value)}:d)}/></label></div><div className="ep-circuit-actions"><button type="button" className="primary" onClick={saveInfra}>Salvar item</button><button type="button" className="outline" onClick={()=>setInfraDraft(null)}>Cancelar</button></div></div>}<div>{(data.infrastructure||[]).map(row=><div key={row.id} className="ep-infra-card"><div className="ep-infra-top"><strong>{row.description}</strong><span className="ep-infra-qty">{row.quantity} {row.unit}</span></div><small>{moneyBR(row.unitPrice)} / {row.unit} · Total: {moneyBR(row.quantity*row.unitPrice)}</small><div className="ep-infra-actions"><button type="button" className="outline" onClick={()=>openInfra(row)}>Editar</button><button type="button" className="outline" onClick={()=>setData(d=>({...d,infrastructure:(d.infrastructure||[]).filter(x=>x.id!==row.id)}))}>Excluir</button></div></div>)}</div>{!!data.infrastructure?.length&&<div className="ep-total-highlight"><span>{data.infrastructure.some(x=>!x.unitPrice)?'Total parcial de infraestrutura':'Total de infraestrutura'}</span><strong>{moneyBR(data.infrastructure.reduce((n,x)=>n+x.quantity*x.unitPrice,0))}</strong></div>}</div><div className="ep-maint-step ep-summary-step" hidden={step!==4}><h3>Lista de materiais</h3><div className="ep-labor-summary">{maintenanceMaterialRows(data,maintenanceCatalog).map(row=><div key={row.id}><span>{row.description}<small>{row.quantity} {row.unit}</small></span><strong>{row.unit_price>0?moneyBR(row.unit_price)+" / "+row.unit:"Sem valor cadastrado"}</strong></div>)}</div>{maintenanceMaterialRows(data,maintenanceCatalog).length>0&&<div className="ep-total-highlight"><span>{maintenanceMaterialRows(data,maintenanceCatalog).some(row=>!(row.unit_price>0))?"Total parcial de materiais":"Total de materiais"}</span><strong>{moneyBR(maintenanceMaterialRows(data,maintenanceCatalog).reduce((sum,row)=>sum+row.quantity*row.unit_price,0))}</strong></div>}<h3>Mão de obra</h3><div className="ep-labor-summary">{maintenanceLaborRows(data).map(row=><div key={row.id}><span>{row.description}<small>{row.quantity} × {moneyBR(row.unit_price)}</small></span><strong>{moneyBR(row.quantity*row.unit_price)}</strong></div>)}</div><div className="ep-total-highlight"><span>Total de mão de obra</span><strong>{moneyBR(maintenanceLaborRows(data).reduce((sum,row)=>sum+row.quantity*row.unit_price,0))}</strong></div>
 <div className="ep-maint-step-actions"><button type="button" className="primary" disabled={saving} onClick={()=>void save()}>{saving?'Salvando...':'Salvar manutenção'}</button><button type="button" className="outline" onClick={onReport}>Configurar PDF</button></div></div><div className="ep-maint-step-actions">{step>0&&<button type="button" className="outline" onClick={()=>setStep(step-1)}>Voltar</button>}{step<4&&<button type="button" className="primary" onClick={()=>setStep(step+1)}>Próxima etapa</button>}</div>{message&&<p className="hint" role="status">{message}</p>}</>}</section>;
}
function maintenanceReportSections(m:MaintenanceData,projectCircuits:SavedCircuit[],feederCalc:Record<string,unknown>|undefined):ReportSection[]{
 const sections:ReportSection[]=[];
 sections.push({title:'Levantamento da instalação existente',headers:['Parâmetro','Situação encontrada'],rows:[['Status',maintenanceStatusLabels[m.status]],['Data da visita',maintenanceDateBR(m.visitDate)],['Fornecimento',translated(m.existingSupply)],['Tensão do circuito (V)',m.existingVoltage||'Não informada'],['Ligação do circuito',m.circuitConnection||'Não informada'],['Disjuntor geral (A)',m.existingMainBreaker||'Não informado'],['Alimentador — seção (mm²)',m.existingFeederSection||'Não informada'],['DR',m.existingDR==='yes'?'Presente':m.existingDR==='no'?'Ausente':'Não verificado'],['DPS',m.existingDPS==='yes'?'Presente':m.existingDPS==='no'?'Ausente':'Não verificado'],['Aterramento / inspeção',m.grounding||'Não informado'],['Aterramento inadequado/ausente',m.missingGrounding?'Sim':'Não informado'],['Observações',m.observations||'Nenhuma registrada']]});
 sections.push({title:'Circuitos da instalação existente',headers:['Circuito','Ligação','Potência atual (VA)','Nova potência (VA)','Comprimento (m)','Disjuntor (A)','Seção (mm²)','Condição'],rows:m.circuits.map(c=>[c.name||'Sem identificação',c.phase||'—',c.power||'—',c.newLoad?(c.newPower||'Pendente'):'Sem alteração',c.length||'—',c.breaker||'—',c.section||'—',c.condition==='ok'?'Sem anomalia aparente':c.condition==='issue'?'Não conformidade':c.condition==='review'?'Requer avaliação':'Não verificada'])});
 return sections;
}
function maintenanceMaterialRows(m:MaintenanceData,catalog:CatalogDescription[]=[]):MaterialRow[]{
 const rows:MaterialRow[]=[];
 const add=(generic:string,unit:string,quantity:number,match?:string|null)=>{
  if(!Number.isFinite(quantity)||quantity<=0)return;
  const candidates=catalog.filter(x=>x.active&&x.name===match&&(x.unit||'un')===unit);
  const item=candidates.length===1?candidates[0]:undefined;
  rows.push({id:String(rows.length),item_type:'material',description:item?.name||generic+' (cadastrar)',unit,quantity,unit_price:item&&Number(item.unit_price)>0?Number(item.unit_price):0});
 };
 const cable=(section:number,color:string,length:number)=>{if(section>0)add(`Cabo cobre ${section} mm² ${color}`,'m',length,catalogCableDescription(catalog,section,'copper','PVC 70 °C',color));};
 const breaker=(n:number,poles:number)=>{if(n>0){const matches=catalog.filter(x=>x.active&&x.category==='disjuntor'&&Number(x.nominal_a)===n&&Number(x.poles)===poles&&catalogKey(x.curve)==='c');add(`Disjuntor ${n} A ${poles} polo(s) curva C`,'un',1,matches.length===1?matches[0].name:null);}};
 const cables=(section:number,length:number,phases:number,neutral:number,earth:number)=>{if(phases>0)cable(section,'preto',length);if(phases>1)cable(section,'branco',length);if(phases>2)cable(section,'vermelho',length);if(neutral>0)cable(section,'azul-claro',length*neutral);if(earth>0)cable(section,'verde',length*earth);};
 for(const c of m.circuits){const two=(c.phase||m.circuitConnection)==='F+F+T';if(c.changeCables)cables(Number(c.proposedSection),Number(c.length),Number(c.phaseConductors??(two?2:1)),Number(c.neutralConductors??(two?0:1)),1);if(c.changeBreaker)breaker(Number(c.proposedBreaker),two?2:1);}
 for(const x of [...(m.outlets||[]),...(m.lightingFixtures||[])]){const matches=catalog.filter(i=>i.active&&i.category==='outros'&&catalogKey(i.name)===catalogKey(x.type)&&(i.unit||'un')==='un');add(x.type,'un',x.quantity,matches.length===1?matches[0].name:null);}
 for(const x of m.dedicatedCircuits||[]){const result=maintenanceDedicatedSizing(x,m);if(!result?.choice)continue;const two=m.circuitConnection==='F+F+T';cables(result.choice.section,Number(x.lengthM),two?2:1,two?0:1,1);breaker(Number(result.choice.breaker),two?2:1);}
 for(const x of m.infrastructure||[]){if(!Number.isFinite(x.quantity)||x.quantity<=0)continue;const matches=catalog.filter(c=>c.active&&catalogKey(c.name)===catalogKey(x.description)&&(c.unit||'un')===x.unit);rows.push({id:'infra-'+x.id,item_type:'material',description:matches.length===1?matches[0].name:x.description.replace(/ \(cadastrar\)$/i,'')+' (cadastrar)',unit:x.unit,quantity:x.quantity,unit_price:Number(x.unitPrice)||0});}
 return consolidateMaterialRows(rows);
}
function maintenanceProposalSections(m:MaintenanceData,_projectCircuits:SavedCircuit[],_feederCalc:Record<string,unknown>|undefined):ReportSection[]{
 const rows:(string|number|null|undefined)[][]=[];
 const push=(item:string,current:string,recommended:string)=>rows.push([item,current,recommended]);
 for(const c of m.circuits){
  const sizing=maintenanceCircuitSizing(c,m.existingVoltage);
  const changes:string[]=[];
  if(c.newLoad)changes.push(`Carga: ${c.power||'?'} → ${c.newPower||'?'} VA`);
  if(c.changeBreaker)changes.push(`Trocar disjuntor ${c.breaker||'?'} A por ${c.proposedBreaker||'a definir'} A`);
  if(c.changeCables)changes.push(`Trocar cabos ${c.section||'?'} por ${c.proposedSection||'a definir'} mm² (${c.length||'?'} m/condutor)`);
  if(!changes.length)changes.push('Nenhuma intervenção selecionada');
  const proposal=sizing?.choice?`Referência calculada: ${sizing.choice.breaker} A e ${sizing.choice.section} mm²; Iz ${sizing.choice.iz.toFixed(1)} A. `:c.newLoad?'Dimensionamento não determinado; conferir parâmetros. ':'';
  push(c.name||'Circuito',`Disj. ${c.breaker||'?'} A; cabos ${c.section||'?'} mm²; ${c.power||'?'} VA`,`${changes.join('; ')}. ${proposal}Confirmar método, queda total, Icc e proteção.`);
 }
 if(m.existingDR!=='yes')push('DR',m.existingDR==='no'?'Ausente':'Não verificado','Verificar aplicação obrigatória, tipo e sensibilidade nos circuitos pertinentes.');
 if(m.existingDPS!=='yes')push('DPS',m.existingDPS==='no'?'Ausente':'Não verificado','Verificar necessidade e coordenação conforme instalação.');
 if(m.missingGrounding)push('Aterramento','Ausente ou inadequado','Executar adequação e verificar continuidade e condições de proteção.');else if(!m.grounding.trim())push('Aterramento','Não informado','Inspecionar e realizar verificações pertinentes.');
 if(m.extraServices?.trim())push('Serviços adicionais','Solicitados pelo cliente',m.extraServices.trim());
 if(!rows.length)push('Levantamento','Sem circuitos cadastrados','Cadastrar circuitos existentes para gerar a proposta.');
 return [{title:'Proposta preliminar de adequação',headers:['Circuito / item','Situação existente','Recomendação técnica'],rows}];
}

type ReportOptions={maintenanceSurvey:boolean;maintenanceProposal:boolean;installation:boolean;environments:boolean;circuits:boolean;distribution:boolean;feeder:boolean;materials:boolean;labor:boolean;values:boolean};
const reportDefaults:ReportOptions={maintenanceSurvey:false,maintenanceProposal:false,installation:true,environments:true,circuits:true,distribution:true,feeder:true,materials:true,labor:true,values:true};
const reportLabels:Record<string,string>={residential:'Residencial',commercial:'Comercial',industrial:'Industrial (baixa tensão)',single:'Monofásico',two:'Bifásico',three:'Trifásico',copper:'Cobre',aluminum:'Alumínio',bundle:'Feixe ou conduto fechado',singleLayer:'Camada única', 'phase-neutral':'Fase + neutro','phase-phase':'Duas fases','lighting':'Iluminação','tug':'Tomadas de uso geral (TUG)','tue':'Tomadas de uso específico (TUE)'};
const reportText=(v:unknown)=>v===null||v===undefined||v===''?'Não informado':String(v);
const translated=(v:unknown)=>reportLabels[String(v)]||reportText(v);
const reportNum=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)?n.toLocaleString('pt-BR',{maximumFractionDigits:2}):reportText(v)};
function TechnicalReport({client,userId,professional,logo,accent,settings,maintenanceMode=false,maintenanceId="legacy"}:{maintenanceId?:string;client:Client;userId:string;professional:string;logo:string;accent:string;settings:InstallationSettings;maintenanceMode?:boolean}){
 const [options,setOptions]=useState<ReportOptions>(maintenanceMode?{maintenanceSurvey:true,maintenanceProposal:false,installation:false,environments:false,circuits:false,distribution:false,feeder:false,materials:true,labor:true,values:true}:{...reportDefaults});
 const [materialValues,setMaterialValues]=useState(true),[laborValues,setLaborValues]=useState(true);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const [budgets,setBudgets]=useState<CloudBudget[]>([]),[budgetId,setBudgetId]=useState(''),[budgetLoading,setBudgetLoading]=useState(!maintenanceMode),[itemsLoading,setItemsLoading]=useState(false),[budgetError,setBudgetError]=useState('');
 useEffect(()=>{if(maintenanceMode)return;let active=true;setBudgetLoading(true);(async()=>{try{const pr=await supabase.from('eletripro_projects').select('id').eq('client_id',client.id).eq('owner_id',userId).maybeSingle();if(pr.error)throw pr.error;const r=pr.data?await supabase.from('eletripro_budgets').select('id,title,status').eq('project_id',pr.data.id).order('updated_at',{ascending:false}):{data:[],error:null};if(r.error)throw r.error;if(active){setBudgets(r.data||[]);setBudgetId(r.data?.length===1?r.data[0].id:'')}}catch(e:any){if(active)setBudgetError(e?.message||'Falha ao carregar orçamentos.')}finally{if(active)setBudgetLoading(false)}})();return()=>{active=false}},[client.id,userId,maintenanceMode]);
 useEffect(()=>{if(maintenanceMode)return;let active=true;setBudgetError('');if(!budgetId){setItemsLoading(false);return}setItemsLoading(true);(async()=>{try{const r=await supabase.from('eletripro_budget_items').select('id,description,quantity,unit,unit_price,item_type').eq('budget_id',budgetId).order('description');if(r.error)throw r.error;}catch(e:any){if(active)setBudgetError(e?.message||'Falha ao carregar itens.')}finally{if(active)setItemsLoading(false)}})();return()=>{active=false}},[budgetId,maintenanceMode]);
 const needsBudget=!maintenanceMode&&options.labor;
 const budgetBlocked=needsBudget&&(budgetLoading||itemsLoading||!budgetId||!!budgetError);
 const rowTotal=(m:MaterialRow)=>(Number(m.quantity)||0)*(Number(m.unit_price)||0);

 const change=(k:keyof ReportOptions,v:boolean)=>setOptions(o=>({...o,[k]:v}));
 const generate=async()=>{
  if(busy||budgetBlocked)return;setBusy(true);setError('');
  try{
   const pr=await supabase.from('eletripro_projects').select('id,installation').eq('client_id',client.id).eq('owner_id',userId).maybeSingle();
   if(pr.error)throw pr.error;
   const project=pr.data,id=project?.id;
   const catalog=await loadActiveElectricalCatalog();
   const [cr,er]=await Promise.all([
    id&&!maintenanceMode&&(options.circuits||options.distribution||options.feeder||options.maintenanceProposal||options.materials)?supabase.from('eletripro_circuits').select('id,title,data').eq('project_id',id).order('created_at',{ascending:true}):Promise.resolve({data:[],error:null}),
    id&&!maintenanceMode&&(options.environments||options.circuits||options.distribution||options.feeder||options.materials)?supabase.from('eletripro_environments').select('id,title,data').eq('project_id',id).order('created_at',{ascending:true}):Promise.resolve({data:[],error:null}),

   ]);
   for(const r of [cr,er])if(r.error)throw r.error;
   const circuits=(cr.data||[]) as SavedCircuit[],rooms=(er.data||[]) as SavedEnvironment[];
   const sections:ReportSection[]=[];
   const add=(title:string,headers:string[],rows:(string|number|null|undefined)[][],kind?:'materials')=>sections.push({title,headers,rows,kind});
   const d={...defaultInstallation,...settings,...(project?.installation||{})};
   if(options.installation)add('Parâmetros da instalação',['Parâmetro','Valor'],[
    ['Aplicação',translated(d.application)],['Fornecimento',translated(d.supply)],['Tensão (V)',d.voltage],['Método de referência',d.method],['Temperatura (°C)',d.temperature],['Fator de potência',d.powerFactor],['Material condutor',translated(d.conductorMaterial)],['Isolação',d.conductorInsulation],['Agrupamento',d.groupCount],['Disposição do agrupamento',translated(d.groupMode)],['Modo de instalação',translated(d.wiring)]
   ]);
   if(options.environments)add('Ambientes',['Ambiente','Características'],rooms.map(r=>{const a=r.data||{},estimate=estimateRoom(r);return [r.title,`Tipo: ${reportText(a.kind)} | Área: ${reportNum(estimate?.area??a.area)} m² | Dimensões: ${reportNum(a.width)} × ${reportNum(a.length)} m | Perímetro: ${estimate?reportNum(estimate.perimeter)+' m':'Não informado'} | Iluminação: ${a.surveyMode==='existing'?`${a.lightCount??'Não informado'} ponto(s), `:''}${estimate?.lighting!=null?reportNum(estimate.lighting)+' VA':'Não informado'} | TUG: ${estimate?.outlets??'Não informado'} ponto(s), ${estimate?.tug===null?'A definir':reportNum(estimate?.tug)+' VA'}${a.notes?' | Observações: '+a.notes:''}`]}));
   const result=(c:SavedCircuit)=>liveCircuitSizing(c,d,rooms);
   if(options.circuits)add('Circuitos dimensionados',['Circuito','Tipo','Potência aparente (VA)','Disjuntor (A)','Condutor (mm²)'],circuits.map(c=>[c.title,translated(c.data.circuit||c.data.type||( /iluminaç[aã]o|lighting/i.test(c.title)?'lighting':undefined)),reportNum(feederCircuitElectrical(c,d,rooms).va),reportText(result(c)?.breaker),reportText(result(c)?.selectedSection)]));
   if(options.distribution)add('Quadro de distribuição',['Circuito','Fase(s)','Disjuntor','Seção (mm²)','Corrente de Projeto (A)'],[...circuits].sort((a,b)=>(Number(result(b)?.breaker)||0)-(Number(result(a)?.breaker)||0)).map(c=>{const poles=panelPoles(c,d),valid=panelChoices(d,poles);const stored=String(c.data.panelConnection||c.data.panelPhase||'');const connection=valid.includes(stored as PanelConnection)?stored:valid[0];return [c.title,connection,result(c)?.breaker?`${result(c)?.breaker} A / ${poles} polo(s)`:'Não informado',reportText(result(c)?.selectedSection),reportNum(feederCircuitElectrical(c,d,rooms).current)]}));
   if(options.feeder){
    const feeder=project?.installation?.feeder as (FeederForm&{calculation?:Record<string,unknown>})|undefined;
    const f=feeder?.calculation;
    const currentCelesc=celescAutomaticSupply(circuits,d,rooms);
    const feederCurrent=Boolean(f&&typeof f.sourceRevision==='string'&&f.sourceRevision===feederSourceRevision(circuits,rooms,d));
    const savedFeederValue=(value:unknown)=>feederCurrent?reportNum(value):'Não exibido — recalcular alimentador';
    add('Alimentador geral',['Parâmetro','Valor'],f?[
     ['Situação do dimensionamento salvo',feederCurrent?'Referências de cargas e instalação inalteradas desde o salvamento (não substitui verificação técnica)':'DESATUALIZADO OU NÃO VERIFICÁVEL — recalcular alimentador antes de utilizar os valores salvos'],['CELESC — categoria atual (indicativa)',currentCelesc.entry?.category||'Não determinada — revisar parâmetros'],['CELESC — carga instalada atual (kW)',Number.isFinite(currentCelesc.installedKW)?reportNum(currentCelesc.installedKW):'Indisponível — conferir potências e ambientes'],['CELESC — disjuntor padrão IEC/DIN indicativo (A)',reportNum(currentCelesc.entry?.breakerIEC)],['CELESC — ramal entrada PVC 70 °C indicativo (mm²)',reportNum(currentCelesc.entry?.entryPVC)],['CELESC — ramal entrada XLPE/EPR 90 °C indicativo (mm²)',reportNum(currentCelesc.entry?.entryXLPE)],['CELESC — referência e limites',celescEntryReference],['Potência do alimentador salva (verificar unidade e atualização)',savedFeederValue(f.power)],['Fator de demanda',reportText(f.demand)],
     ['Aviso de atualização','Dados do alimentador salvos anteriormente; recalcular o alimentador após alterações de cargas, ambientes ou parâmetros da instalação.'],['Corrente de projeto salva (A)',savedFeederValue(f.ib)],['Condutor de fase salvo (mm²)',savedFeederValue(f.section)],
     ['Coordenação — maior disjuntor terminal (A)',savedFeederValue((f.coordinationAudit as Record<string,unknown>|null)?.largestTerminalBreaker)],['Coordenação — comparação nominal',feederCurrent?reportText((f.coordinationAudit as Record<string,unknown>|null)?.status):'Não exibido — recalcular alimentador'],['Seletividade comprovada','Não — verificar curvas e curto-circuito'],['Capacidade corrigida Iz (A)',savedFeederValue(f.iz)],['Disjuntor geral salvo (A)',savedFeederValue(f.breaker)],
     ['Neutro (mm²)',savedFeederValue(f.neutral)],['PE preliminar (mm²)',savedFeederValue(f.pe)],
     ['Queda resistiva estimada (%)',savedFeederValue(f.dropPercent)],
     ['Critério de demanda / observações',reportText(feeder?.notes)]
    ]:[['CELESC — carga instalada atual (kW)',Number.isFinite(currentCelesc.installedKW)?reportNum(currentCelesc.installedKW):'Indisponível — conferir dados'],['CELESC — categoria indicativa',currentCelesc.entry?.category||'Não determinada'],['Situação','Dimensionamento do alimentador ainda não cadastrado']]);
   }
   const selectedMaintenance=maintenanceRecords(project?.installation).find(m=>m.id===maintenanceId);if(maintenanceMode&&!selectedMaintenance)throw new Error("Manutenção não encontrada");const maintenance=safeMaintenance(selectedMaintenance);if(maintenanceMode)sections.push({title:"Identificação da manutenção",headers:["Serviço","Status","Data de realização"],rows:[["Manutenção elétrica",maintenanceStatusLabels[maintenance.status],maintenance.scheduledDate?maintenanceDateBR(maintenance.scheduledDate):"Não informada"]]});
   const feederCalc=(project?.installation?.feeder as {calculation?:Record<string,unknown>}|undefined)?.calculation;
   if(maintenanceMode&&options.maintenanceSurvey){sections.push(...maintenanceReportSections(maintenance,circuits,feederCalc));}


   const maintenanceMaterials:MaterialRow[]=maintenanceMode?maintenanceMaterialRows(maintenance,catalog):[];
   if(maintenanceMode)maintenanceMaterials.push(...maintenanceLaborRows(maintenance));
   let savedRows:MaterialRow[]=[];
   if(needsBudget){if(!id)throw new Error('Projeto não encontrado.');const selected=await supabase.from('eletripro_budgets').select('id,title').eq('project_id',id).eq('id',budgetId).single();if(selected.error)throw selected.error;const r=await supabase.from('eletripro_budget_items').select('id,description,quantity,unit,unit_price,item_type').eq('budget_id',budgetId).order('description');if(r.error)throw r.error;savedRows=(r.data||[]).filter(x=>x.item_type==='labor');add('Orçamento de referência',['Parâmetro','Valor'],[['Orçamento',selected.data.title]]);}
   if(!maintenanceMode&&options.materials&&id){const r=await supabase.from('eletripro_materials').select('id,description,quantity,unit,unit_price,item_type,source_key').eq('project_id',id);if(r.error)throw r.error;const current=(r.data||[]) as MaterialRow[];const estimates=infrastructureEstimates(rooms,circuits,catalog).filter(x=>!current.some(y=>y.source_key===x.source_key));savedRows=[...savedRows.filter(x=>x.item_type==='labor'),...consolidateMaterialRows([...current.filter(x=>x.item_type!=='labor'),...estimates])];}
   const chosen=(maintenanceMode?[...consolidateMaterialRows(maintenanceMaterials.filter(m=>m.item_type!=='labor')),...maintenanceMaterials.filter(m=>m.item_type==='labor')]:savedRows).filter(m=>Number(m.quantity)>0&&(m.item_type==='labor'?options.labor:options.materials));
   for(const kind of ['material','labor'] as const){if(!(kind==='labor'?options.labor:options.materials))continue;const rows=chosen.filter(m=>kind==='labor'?m.item_type==='labor':m.item_type!=='labor');if(!rows.length)continue;const show=kind==='labor'?laborValues:materialValues;const missing=kind==='material'&&rows.some(m=>!(m.unit_price>0));const data=rows.map(m=>[m.description,reportNum(m.quantity),m.unit,...(show?[kind==='material'&&!(m.unit_price>0)?'Sem valor cadastrado':moneyBR(m.unit_price),kind==='material'&&!(m.unit_price>0)?'—':moneyBR(rowTotal(m))]:[])]);if(show)data.push([missing?'Subtotal dos valores cadastrados':'Subtotal','','','',moneyBR(rows.reduce((sum,m)=>sum+rowTotal(m),0))]);add(kind==='labor'?'Mão de obra':'Lista de materiais',['Descrição','Quantidade','Unidade',...(show?['Preço unitário','Subtotal']:[])],data,'materials');}
   if(maintenanceMode&&options.materials){const pending=maintenance.circuits.filter(c=>c.changeCables&&(!(Number(c.length)>0)||!(Number(c.proposedSection)>0)||![c.phaseConductors??'1',c.neutralConductors??'1',c.earthConductors??'1'].some(v=>Number(v)>0)));if(pending.length)add('Pendências de quantitativos',['Circuito','Dados faltantes'],pending.map(c=>[c.name,'Informe comprimento, seção proposta e quantidade de condutores por tipo']));}
   let total:string|undefined;let totalNote:string|undefined;
   if(chosen.length>0){
    const visibleRows=chosen.filter(m=>m.item_type==='labor'?laborValues:materialValues);
    if(visibleRows.length>0){
     const materials=visibleRows.filter(m=>m.item_type!=='labor');
     const labor=visibleRows.filter(m=>m.item_type==='labor');
     const partial=visibleRows.length!==chosen.length||!options.materials||!options.labor||materials.some(m=>!(m.unit_price>0));
     const summary:(string|number|null|undefined)[][]=[];
     if(materials.length)summary.push(['Materiais',moneyBR(materials.reduce((sum,m)=>sum+rowTotal(m),0))]);
     if(labor.length)summary.push(['Mão de obra',moneyBR(labor.reduce((sum,m)=>sum+rowTotal(m),0))]);
     total=moneyBR(visibleRows.reduce((sum,m)=>sum+rowTotal(m),0));
     if(partial)totalNote='O valor total considera somente os itens com valores incluídos neste documento. Itens não precificados ou não selecionados não estão incluídos.';
     add('Resumo financeiro',['Descrição','Valor'],summary);
    }
   }
   await downloadTechnicalPdf({title:options.labor&&options.values&&!options.materials&&!options.maintenanceSurvey&&!options.installation&&!options.environments&&!options.circuits&&!options.distribution&&!options.feeder&&!options.maintenanceProposal?'Orçamento de mão de obra':undefined,company:professional||'AjudaElétrica',logo,accent,client:client.name,phone:client.phone||'',email:client.email||'',address:client.location||undefined,sections,total,totalNote},`AjudaElétrica-Relatorio-${client.name.replace(/[^a-zA-Z0-9À-ÿ_-]+/g,'-')}${maintenanceMode?'-Manutencao-'+maintenanceId:''}.pdf`);
  }catch(e:any){setError(e?.message||'Falha ao gerar o PDF. Confira os dados e tente novamente.')}finally{setBusy(false)}
 };
 return <section className="panel"><h2>Relatório técnico em PDF</h2><p>Selecione as seções desejadas. Descrição e quantidade aparecem em todas as listas exportadas. O arquivo PDF será baixado diretamente.</p><div className="ep-report-options">{([
 ['maintenanceSurvey','Levantamento da instalação existente'],['installation','Tipo de instalação'],['environments','Ambientes'],['circuits','Dimensionamento dos circuitos'],['distribution','Quadro de distribuição'],['feeder','Alimentador geral'],['materials','Lista de materiais'],['labor','Mão de obra'],['values','Valores e totais']
 ] as [keyof ReportOptions,string][]).filter(([key])=>maintenanceMode?['maintenanceSurvey','materials','labor'].includes(key):!['maintenanceSurvey','maintenanceProposal','values'].includes(key)).map(([key,label])=><label key={key}><input type="checkbox" checked={options[key]} onChange={e=>change(key,e.target.checked)}/> {label}</label>)}</div>{<div className="ep-report-options"><label><input type="checkbox" checked={materialValues} disabled={!options.materials} onChange={e=>setMaterialValues(e.target.checked)}/> Incluir valores dos materiais</label><label><input type="checkbox" checked={laborValues} disabled={!options.labor} onChange={e=>setLaborValues(e.target.checked)}/> Incluir valores de mão de obra</label></div>}{needsBudget&&<div><label>Orçamento de referência<select value={budgetId} disabled={budgetLoading||busy} onChange={e=>setBudgetId(e.target.value)}><option value="">Selecione um orçamento salvo</option>{budgets.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</select></label>{budgetLoading||itemsLoading?<p>Carregando orçamento...</p>:budgetError?<p role="alert">{budgetError}</p>:!budgets.length?<p>Salve um orçamento na aba Orçamento antes de exportar estas seções.</p>:null}</div>}<button className="primary" type="button" disabled={busy||budgetBlocked} onClick={()=>void generate()}>{busy?'Gerando PDF...':'Gerar relatório / PDF'}</button>{error&&<p role="alert" className="hint">{error}</p>}<p className="hint">A geração ocorre no navegador, usando os dados do Supabase. Nenhum registro é alterado.</p></section>
}


type PaymentHistoryItem={refunded_at?:string|null;id:string;plan_name:string;amount_cents:number;payment_method:string;status:string;created_at:string;subscription_applied_at:string|null;subscription_expires_at:string|null;payment_provider:string;mercado_pago_order_id:string|null};
type AdminAccount={contracted_plan?:string|null;id:string;email:string;full_name:string;plan:string;pro_expires_at:string|null;account_enabled:boolean;created_at:string;admin_access_mode?:string|null;is_admin?:boolean};
type AdminPlan={id:string;name:string;price_cents:number;billing_months:number;active:boolean};
type AdminPayment={id:string;account_id:string;amount_cents:number;paid_at:string};
type SubscriptionRequest={id:string;account_id:string;plan_id:string;plan_name:string;amount_cents:number;status:string;requested_at:string;email?:string};
const adminDate=(v:string|null)=>v?new Date(v).toLocaleDateString('pt-BR'):'—';

type ElectricalCatalogItem={id:string;unit:string;unit_price:number;category:'cabo'|'disjuntor'|'dr'|'dps'|'outros';name:string;description:string|null;section_mm2:number|null;nominal_a:number|null;poles:number|null;curve:string|null;material:string|null;insulation:string|null;active:boolean;updated_at:string};
const emptyElectricalItem={category:'cabo' as ElectricalCatalogItem['category'],name:'',description:'',section_mm2:'',nominal_a:'',poles:'',curve:'',material:'',insulation:'',active:true,unit:'m',unit_price:'0'};
function ElectricalCatalogAdmin(){
 const [open,setOpen]=useState(false); const [search,setSearch]=useState('');
 const [items,setItems]=useState<ElectricalCatalogItem[]>([]);
 const [filter,setFilter]=useState('todos');
 const [form,setForm]=useState({...emptyElectricalItem});
 const [editing,setEditing]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const load=async()=>{
  if(!supabase)return;
  const {data,error:loadError}=await supabase.from('eletripro_personal_catalog').select('*').order('category').order('name');
  if(loadError)setError('Não foi possível carregar o catálogo. '+loadError.message);
  else{setItems((data||[]) as ElectricalCatalogItem[]);setError('');}
 };
 useEffect(()=>{void load()},[]);
 const edit=(item:ElectricalCatalogItem)=>{
  setOpen(true);setEditing(item.id);setForm({category:item.category,name:item.name,description:item.description||'',section_mm2:item.section_mm2==null?'':String(item.section_mm2),nominal_a:item.nominal_a==null?'':String(item.nominal_a),poles:item.poles==null?'':String(item.poles),curve:item.curve||'',material:item.material||'',insulation:item.insulation||'',active:item.active,unit:item.unit,unit_price:String(item.unit_price)});
 };
 const save=async(e:React.FormEvent)=>{
  e.preventDefault();if(!supabase||busy)return;
  setError('');setNotice('');
  const payload={unit:form.unit,unit_price:Number(form.unit_price),category:form.category,name:form.name.trim(),description:form.description.trim()||null,section_mm2:form.category==='cabo'&&form.section_mm2?Number(form.section_mm2):null,nominal_a:!['cabo','outros'].includes(form.category)&&form.nominal_a?Number(form.nominal_a):null,poles:!['cabo','outros'].includes(form.category)&&form.poles?Number(form.poles):null,curve:form.category==='disjuntor'?(form.curve.trim()||null):null,material:form.category==='cabo'?(form.material.trim()||null):null,insulation:form.category==='cabo'?(form.insulation.trim()||null):null,active:form.active};
  if(!Number.isFinite(payload.unit_price)||payload.unit_price<0){setError('Valor unitário inválido.');return;}
  if(!payload.name){setError('Informe a descrição do dispositivo.');return;}
  if(form.category==='cabo'&&(!['1.5','2.5','4','6','10','16'].includes(form.section_mm2)||!['cobre','aluminio'].includes(catalogKey(form.material))||!['pvc70c','eprxlpe90c'].includes(catalogKey(form.insulation)))){setError('Selecione a seção, a isolação e o material do cabo.');return;}
  if(payload.section_mm2!==null&&(!Number.isFinite(payload.section_mm2)||payload.section_mm2<=0)){setError('Seção inválida.');return;}
  if(payload.nominal_a!==null&&(!Number.isFinite(payload.nominal_a)||payload.nominal_a<=0)){setError('Corrente nominal inválida.');return;}
  setBusy(true);
  const result=editing?await supabase.from('eletripro_personal_catalog').update(payload).eq('id',editing):await supabase.from('eletripro_personal_catalog').insert(payload);
  if(result.error)setError(result.error.message);
  else{setNotice(editing?'Registro atualizado.':'Registro cadastrado.');setEditing(null);setForm({...emptyElectricalItem});setOpen(false);await load();}
  setBusy(false);
 };
 const importDefaults=async()=>{
  if(!supabase||busy||items.length)return;setBusy(true);setError('');
  try{const r=await supabase.from('eletripro_electrical_catalog').select('category,name,description,section_mm2,nominal_a,poles,curve,material,insulation,active').eq('active',true);if(r.error)throw r.error;const rows=(r.data||[]).map(i=>({...i,unit:i.category==='cabo'?'m':'un',unit_price:0}));if(rows.length){const result=await supabase.from('eletripro_personal_catalog').insert(rows);if(result.error)throw result.error;await load();}else setNotice('Nenhum item padrão disponível.');}catch(e){setError(String((e as any).message||e));}finally{setBusy(false);}
 };
 const toggle=async(item:ElectricalCatalogItem)=>{
  if(!supabase||busy)return;setBusy(true);setError('');
  const {error:saveError}=await supabase.from('eletripro_personal_catalog').update({active:!item.active}).eq('id',item.id);
  if(saveError)setError(saveError.message);else await load();
  setBusy(false);
 };
 const visibleItems=items.filter(item=>(filter==='todos'||item.category===filter)&&normalizeClientSearch(item.name).includes(normalizeClientSearch(search)));
 return <div className="ep-admin ep-catalog-slim"><section className="panel ep-catalog-top">
  <div className="ep-catalog-head"><div><h2>{visibleItems.length} <small>{visibleItems.length===1?'item':'itens'}{visibleItems.length!==items.length?` de ${items.length}`:' cadastrados'}</small></h2></div><button className="primary" onClick={()=>{setEditing(null);setForm({...emptyElectricalItem});setError('');setOpen(true)}}><Plus size={18}/> Incluir item</button></div>
  {error&&<p className="notice" role="alert">{error}</p>}{notice&&<p className="hint" role="status">{notice}</p>}
  {items.length===0&&<button className="outline" disabled={busy} onClick={()=>void importDefaults()}>Importar catálogo padrão</button>}
 {open&&<div className="ep-modal-backdrop"><div className="panel ep-editor-card" role="dialog" aria-modal="true"><form className="form" onSubmit={save}>
 {error&&<p role="alert">{error}</p>}
   <h3>{editing?'Editar dispositivo':'Incluir item'}</h3>
   <div className="two"><label>Categoria<select value={form.category} onChange={e=>setForm({...form,category:e.target.value as ElectricalCatalogItem['category'],unit:e.target.value==='cabo'?'m':'un'})}><option value="cabo">Cabo</option><option value="disjuntor">Disjuntor</option><option value="dr">DR</option><option value="dps">DPS</option><option value="outros">Outros</option></select></label><label>Descrição / identificação<input required maxLength={180} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label></div>
   <label>Observações técnicas<textarea rows={2} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
   {form.category==='cabo'?<div className="ep-catalog-choices">{([
 ['section_mm2','Seção nominal (mm²)',[['1.5','1,5 mm²'],['2.5','2,5 mm²'],['4','4,0 mm²'],['6','6,0 mm²'],['10','10 mm²'],['16','16 mm²']]],
 ['insulation','Isolação',[['PVC 70 °C','PVC 70 ºC'],['EPR / XLPE 90 °C','EPR / XLPE 90 ºC']]],
 ['material','Material',[['Cobre','Cobre'],['Alumínio','Alumínio']]]
 ] as const).map(([field,label,options])=><fieldset key={field} className="ep-catalog-choice"><legend>{label}</legend><div className="ep-catalog-choice-buttons">{options.map(([value,caption])=><button key={value} type="button" aria-pressed={catalogKey(form[field])===catalogKey(value)} className="outline" onClick={()=>setForm(old=>({...old,[field]:value}))}>{caption}</button>)}</div></fieldset>)}</div>:form.category!=='outros'?<div className="two"><label>Corrente nominal (A)<input type="number" min="0.1" step="any" value={form.nominal_a} onChange={e=>setForm({...form,nominal_a:e.target.value})}/></label><label>Número de polos<input type="number" min="1" max="4" step="1" value={form.poles} onChange={e=>setForm({...form,poles:e.target.value})}/></label>{form.category==='disjuntor'&&<label>Curva<input value={form.curve} placeholder="Ex.: C" onChange={e=>setForm({...form,curve:e.target.value})}/></label>}</div>:null}
   <div className="two"><label>Unidade<select value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}>{['un','m','rl','cx','kit','pct'].map(u=><option key={u}>{u}</option>)}</select></label><label>Valor unitário (R$)<input type="number" min="0" step="0.01" required value={form.unit_price} onChange={e=>setForm({...form,unit_price:e.target.value})}/></label></div>
   <label><input type="checkbox" checked={form.active} onChange={e=>setForm({...form,active:e.target.checked})}/> Dispositivo ativo</label>
   <div className="actions"><button className="primary" disabled={busy} type="submit">{busy?'Salvando...':editing?'Salvar alterações':'Cadastrar'}</button><button type="button" disabled={busy} className="outline" onClick={()=>{setOpen(false);setEditing(null);setForm({...emptyElectricalItem})}}>Cancelar</button></div>
  </form></div></div>}
 </section><section className="panel ep-catalog-results">
 <div className="ep-catalog-filters"><label className="ep-catalog-search"><Search size={18}/><input aria-label="Pesquisar material" placeholder="Pesquisar material..." value={search} onChange={e=>setSearch(e.target.value)}/></label><label><select aria-label="Filtrar categoria" value={filter} onChange={e=>setFilter(e.target.value)}><option value="todos">Todas as categorias</option><option value="cabo">Cabos</option><option value="disjuntor">Disjuntores</option><option value="dr">DR</option><option value="dps">DPS</option><option value="outros">Outros</option></select></label></div>

 <div className="ep-catalog-grid">{visibleItems.map(item=>{return <article className="ep-catalog-item" key={item.id}>
 <div className="ep-catalog-main"><div className="ep-catalog-name-line"><strong className="ep-catalog-name">{item.name}</strong>{!item.active&&<span className="ep-catalog-state inactive">Inativo</span>}</div>{(()=>{const norm=(v:unknown)=>catalogKey(String(v??'').replace(/²/g,'2'));const name=norm(item.name);const specs=item.category==='cabo'?[item.section_mm2!=null?String(item.section_mm2).replace('.',',')+' mm²':'',item.material,item.insulation]:[item.nominal_a!=null?item.nominal_a+' A':'',item.poles!=null?item.poles+' polos':'',item.curve?'Curva '+item.curve:''];const extra=[item.category,...specs,item.description].filter((v):v is string=>typeof v==='string'&&!!norm(v)&&!name.includes(norm(v)));const unique=extra.filter((v,i)=>extra.findIndex(x=>norm(x)===norm(v))===i);return unique.length?<div className="ep-catalog-spec">{unique.join(' · ')}</div>:null})()}</div>
 <div className="ep-catalog-side"><strong className="ep-catalog-price">{moneyBR(Number(item.unit_price))}<small> / {item.unit}</small></strong><div className="ep-catalog-actions"><button className="ep-catalog-edit" type="button" disabled={busy} aria-label={'Editar '+item.name} title="Editar" onClick={()=>edit(item)}><SquarePen size={17}/></button><button className={item.active?'ep-catalog-off':'ep-catalog-on'} type="button" disabled={busy} aria-label={(item.active?'Desativar ':'Reativar ')+item.name} title={item.active?'Desativar':'Reativar'} onClick={()=>{if(window.confirm((item.active?'Desativar ':'Reativar ')+item.name+'?'))void toggle(item)}}><Power size={17}/></button></div></div></article>})}</div>
 {!visibleItems.length&&!error&&<p className="hint">{items.length?'Nenhum item encontrado.':'Nenhum dispositivo cadastrado.'}</p>}
 </section></div>;
}

function AdminPanel({section}:{section:string}){
 const[accounts,setAccounts]=useState<AdminAccount[]>([]),[plans,setPlans]=useState<AdminPlan[]>([]),[payments,setPayments]=useState<AdminPayment[]>([]),[requests,setRequests]=useState<SubscriptionRequest[]>([]);
 const[busy,setBusy]=useState(false),[error,setError]=useState(''),[search,setSearch]=useState('');
 const[planName,setPlanName]=useState(''),[price,setPrice]=useState(''),[months,setMonths]=useState('1');
 const[editingPlan,setEditingPlan]=useState<string|null>(null);
 async function load(){if(!supabase)return;setBusy(true);setError('');const r=await supabase.rpc('eletripro_admin_dashboard');if(r.error){setError(r.error.message)}else{const d=r.data||{};setAccounts(d.accounts||[]);setPlans(d.plans||[]);setPayments(d.payments||[]);setRequests(d.requests||[])}setBusy(false)}
 useEffect(()=>{void load()},[]);
 async function updateAccount(id:string,changes:Record<string,unknown>){if(!supabase)return;setBusy(true);const r=await supabase.rpc('eletripro_admin_update_account',{p_account_id:id,p_changes:changes});if(r.error)setError(r.error.message);else {await load();if(changes.admin_access_mode)window.dispatchEvent(new Event('eletripro-admin-mode-changed'));if(changes.plan!==undefined||changes.pro_expires_at!==undefined||changes.account_enabled!==undefined)window.dispatchEvent(new Event('eletripro-profile-changed'))}setBusy(false)}
 async function savePlan(e:React.FormEvent){e.preventDefault();if(!supabase)return;const value=Number(price.replace(',','.'));if(!planName.trim()||!Number.isFinite(value)||value<0)return setError('Informe nome e valor válido.');setBusy(true);const r=await supabase.rpc('eletripro_admin_save_plan',{p_id:editingPlan,p_name:planName.trim(),p_price_cents:Math.round(value*100),p_billing_months:Number(months),p_active:true});if(r.error)setError(r.error.message);else{setEditingPlan(null);setPlanName('');setPrice('');await load();window.dispatchEvent(new Event('eletripro-plans-changed'))}setBusy(false)}
 const now=new Date();const monthKey=(v:string|Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit"}).format(new Date(v));const month=monthKey(now);
 const monthRevenue=payments.filter(p=>monthKey(p.paid_at)===month).reduce((n,p)=>n+p.amount_cents,0)/100;
 const active=accounts.filter(a=>a.account_enabled&&(!a.pro_expires_at||new Date(a.pro_expires_at)>now));
 const months6=Array.from({length:6},(_,i)=>{const [y,m]=month.split("-").map(Number);const d=new Date(Date.UTC(y,m-1-5+i,15));return monthKey(d)});
 const planLabel=(a:AdminAccount)=>a.is_admin&&a.admin_access_mode==="pro_isento"?"Pro Isento":a.plan==="free"||(a.pro_expires_at&&new Date(a.pro_expires_at)<=now)?"Free":a.plan==="pro"?(a.contracted_plan||"Pro sem plano identificado"):a.plan;
 const chart=(values:number[],currency=false)=>{const max=Math.max(1,...values);return <div className="ep-admin-bars">{values.map((v,i)=><div className="ep-admin-bar-item" key={months6[i]}><span>{currency?brl(v):v}</span><div style={{height:Math.max(3,v/max*130)+'px'}}/><small>{months6[i].slice(5)}/{months6[i].slice(2,4)}</small></div>)}</div>};
 return <div className="ep-admin">
 {error&&<p className="notice" role="alert">{error}</p>}
 <div className="ep-admin-toolbar"><p>Gestão da plataforma · dados do Supabase</p><button className="outline" onClick={()=>void load()} disabled={busy}>Atualizar</button></div>
 {section==='Indicadores administrativos'&&<><div className="ep-admin-cards"><div className="panel"><small>Receita bruta confirmada no mês</small><h2>{brl(monthRevenue)}</h2></div><div className="panel"><small>Contas ativas</small><h2>{active.length}</h2></div><div className="panel"><small>Contas desativadas</small><h2>{accounts.filter(a=>!a.account_enabled).length}</h2></div><div className="panel"><small>Contas cadastradas</small><h2>{accounts.length}</h2></div></div><div className="ep-admin-charts"><section className="panel"><h3>Evolução de contas cadastradas</h3>{chart(months6.map(m=>accounts.filter(a=>monthKey(a.created_at)<=m).length))}</section><section className="panel"><h3>Evolução das receitas brutas confirmadas</h3>{chart(months6.map(m=>payments.filter(p=>monthKey(p.paid_at)===m).reduce((n,p)=>n+p.amount_cents,0)/100),true)}</section></div><section className="panel"><h3>Quantidade de usuários por plano</h3>{Array.from(new Set([...plans.filter(p=>p.active&&!/homologa/i.test(p.name)).map(p=>p.name),'Free','Pro Isento',...accounts.map(planLabel).filter(n=>!/homologa/i.test(n))])).map(name=><p key={name}>{name}: <strong>{accounts.filter(a=>planLabel(a)===name).length}</strong></p>)}</section></>}
 {section==='Gestão de contas'&&<section className="panel ep-accounts-panel"><h2>Contas cadastradas</h2><label>Pesquisar por nome ou e-mail<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Pesquisar conta"/></label><div className="ep-admin-table"><table><thead><tr><th>Conta</th><th>Plano financeiro</th><th>Validade</th><th>Status</th><th>Ações</th></tr></thead><tbody>{accounts.filter(a=>(a.email+' '+a.full_name).toLowerCase().includes(search.toLowerCase())).map(a=><tr key={a.id}><td data-label='Conta'>{a.full_name||'Sem nome'}<small style={{display:'block'}}>{a.email}</small></td><td data-label='Plano financeiro'><select aria-label="Plano da conta" value={a.plan} disabled={busy} onChange={e=>void updateAccount(a.id,{plan:e.target.value})}><option value="free">Free</option><option value="pro">Pro (legado)</option>{plans.filter(p=>p.active||p.name===a.plan).map(p=><option key={p.id} value={p.name}>{p.name}</option>)}</select></td><td data-label='Validade'><input className={a.pro_expires_at?'ep-validity-date':'ep-validity-date is-empty'} type="date" aria-label="Validade do plano" disabled={busy} value={a.pro_expires_at?.slice(0,10)||''} onChange={e=>void updateAccount(a.id,{pro_expires_at:e.target.value?new Date(e.target.value+'T23:59:59').toISOString():null})}/></td><td data-label='Status'><span className={'ep-account-status '+(!a.account_enabled?'is-disabled':a.pro_expires_at&&new Date(a.pro_expires_at)<=now?'is-expired':'is-active')}>{!a.account_enabled?'Desativada':a.pro_expires_at&&new Date(a.pro_expires_at)<=now?'Vencida':'Ativa'}</span></td><td data-label='Ações'><button className="outline" disabled={busy} onClick={()=>{if(window.confirm(a.account_enabled?'Desativar esta conta?':'Ativar esta conta?'))void updateAccount(a.id,{account_enabled:!a.account_enabled})}}>{a.account_enabled?'Desativar':'Ativar'}</button></td></tr>)}</tbody></table></div><p className="hint">Plano financeiro e modo de utilização do administrador são independentes. Para testar bloqueios, altere o modo em Configurações administrativas. Alterações financeiras são salvas imediatamente e não representam confirmação de pagamento.</p></section>}
 {section==='Gestão de contas'&&<section className="panel"><h2>Solicitações de assinatura</h2><p className="hint">Confirme somente pagamentos efetivamente recebidos. A confirmação ativa ou prorroga o acesso Pro a partir da data de pagamento.</p>{requests.filter(r=>r.status==='pending').length===0?<p>Nenhuma solicitação pendente.</p>:requests.filter(r=>r.status==='pending').map(r=><div className="ep-admin-plan" key={r.id}><span><strong>{r.email||r.account_id}</strong><small style={{display:'block'}}>{r.plan_name} · {brl(r.amount_cents/100)} · {adminDate(r.requested_at)}</small></span><div><button className="primary" disabled={busy} onClick={async()=>{if(!supabase||!window.confirm('O pagamento foi efetivamente recebido?'))return;setBusy(true);const result=await supabase.rpc('eletripro_admin_confirm_subscription',{p_request_id:r.id});if(result.error)setError(result.error.message);await load();setBusy(false)}}>Confirmar pagamento</button> <button className="outline" disabled={busy} onClick={async()=>{if(!supabase||!window.confirm('Rejeitar esta solicitação?'))return;setBusy(true);const result=await supabase.rpc('eletripro_admin_reject_subscription',{p_request_id:r.id});if(result.error)setError(result.error.message);await load();setBusy(false)}}>Rejeitar</button></div></div>)}</section>}
 {section==='Configurações administrativas'&&<><section className="panel"><h2>Modo de utilização dos administradores</h2><p className="hint">Somente administradores podem receber estes modos de teste. A alteração afeta a área profissional, mas não retira o acesso às abas administrativas.</p>{accounts.filter(a=>a.is_admin).map(a=><div className="ep-admin-plan" key={a.id}><span><strong>{a.full_name||a.email}</strong><small style={{display:'block'}}>{a.email}</small></span><label>Modo de acesso<select disabled={busy} value={a.admin_access_mode||'free'} onChange={e=>void updateAccount(a.id,{admin_access_mode:e.target.value})}><option value="free">Free — testar limites e bloqueios</option><option value="pro_isento">Pro Isento — todos os recursos, sem cobrança</option></select></label></div>)}</section><section className="panel"><h2>{editingPlan?'Editar plano':'Cadastrar plano'}</h2><form onSubmit={savePlan} className="form"><label>Nome do plano<input required value={planName} onChange={e=>setPlanName(e.target.value)}/></label><label>Valor (R$)<input required inputMode="decimal" value={price} onChange={e=>setPrice(e.target.value)} placeholder="49,90"/></label><label>Frequência de cobrança<select value={months} onChange={e=>setMonths(e.target.value)}><option value="1">Mensal</option><option value="3">Trimestral</option><option value="6">Semestral</option><option value="12">Anual</option></select></label><button className="primary" disabled={busy}>Salvar plano</button>{editingPlan&&<button type="button" className="outline" onClick={()=>{setEditingPlan(null);setPlanName('');setPrice('')}}>Cancelar edição</button>}</form></section><section className="panel"><h2>Planos cadastrados</h2>{plans.map(p=><div className="ep-admin-plan" key={p.id}><span><strong>{p.name}</strong> · {brl(p.price_cents/100)} / {({1:'mês',3:'trimestre',6:'semestre',12:'ano'} as Record<number,string>)[p.billing_months]} · {p.active?'Ativo':'Inativo'}</span><div><button className="outline" onClick={()=>{setEditingPlan(p.id);setPlanName(p.name);setPrice((p.price_cents/100).toFixed(2).replace('.',','));setMonths(String(p.billing_months))}}>Editar</button> <button className="outline" disabled={busy} onClick={async()=>{if(!supabase)return;setBusy(true);const r=await supabase.rpc('eletripro_admin_save_plan',{p_id:p.id,p_name:p.name,p_price_cents:p.price_cents,p_billing_months:p.billing_months,p_active:!p.active});if(r.error)setError(r.error.message);else{await load();window.dispatchEvent(new Event('eletripro-plans-changed'))}setBusy(false)}}>{p.active?'Desativar':'Ativar'}</button></div></div>)}</section></>}
 </div>
}
const ELETRIPRO_TERMS_VERSION='2026-11-30';
function AjudaEletricaTerms({onClose}:{onClose:()=>void}){
const sections=[
["1. Apresentação e objeto","A AjudaElétrica é uma plataforma digital de apoio à gestão de serviços de eletricidade, incluindo cadastro de clientes, projetos, estimativas de dimensionamento, manutenção, listas de materiais, orçamentos, relatórios e ferramentas administrativas. As funcionalidades disponíveis variam conforme o plano contratado e podem ser aprimoradas ao longo do tempo."],
["2. Adesão, elegibilidade e cadastro","Ao criar uma conta, o usuário declara ter capacidade legal para contratar, fornecer informações verdadeiras, completas e atualizadas e aceitar estes termos. Os campos indicados como obrigatórios devem ser preenchidos, inclusive quando o acesso ocorrer por provedores externos, como o Google. O acesso inicial é concedido no plano Free, sujeito aos limites apresentados na plataforma."],
["3. Conta, autenticação e segurança","A conta é pessoal. O usuário deve proteger suas credenciais, não compartilhar acesso indevidamente e comunicar suspeitas de uso não autorizado. A autenticação por terceiros está sujeita também às regras desses provedores. A AjudaElétrica poderá restringir acessos em caso de indícios de fraude, violação destes termos ou riscos à segurança, respeitada a legislação aplicável."],
["4. Uso técnico e responsabilidade profissional","Cálculos, sugestões de cabos, disjuntores, proteções, demanda, distribuição de fases e relatórios são ferramentas de apoio e dependem da qualidade e integridade dos dados informados. Não constituem laudo, aprovação automática de projeto, ART ou substituição de inspeção presencial. O usuário é responsável por verificar condições reais de instalação, normas técnicas aplicáveis, inclusive ABNT NBR 5410 quando pertinente, exigências da concessionária, legislação e necessidade de profissional legalmente habilitado. Nenhuma recomendação automática deve ser executada sem validação técnica."],
["5. Informações de clientes e terceiros","Ao inserir nomes, telefones, endereços, documentos ou informações técnicas de clientes e terceiros, o usuário declara possuir fundamento legal adequado para o tratamento desses dados e compromete-se a utilizá-los apenas para finalidades legítimas. É sua responsabilidade evitar inclusão excessiva de informações, controlar o acesso e respeitar direitos dos titulares."],
["6. Planos, preços e funcionalidades","O plano Free possui limites de utilização. Os planos pagos concedem acesso às funcionalidades descritas na oferta vigente no momento da contratação. Valores, duração, recursos e eventuais condições promocionais são informados antes da confirmação. Alterações de preço não modificam retroativamente períodos já pagos, ressalvadas hipóteses previstas em lei."],
["7. Pagamentos, ativação e renovação","Pagamentos podem ser processados por provedores externos, como o Mercado Pago, conforme os meios oferecidos no checkout. O acesso pago é liberado após confirmação efetiva do pagamento. Em regra, o período contratado começa na confirmação; se houver assinatura paga ainda vigente, a renovação antecipada acrescenta o novo período ao vencimento existente, conforme a oferta. Não há cobrança recorrente automática sem contratação e autorização expressas. Parcelamentos, taxas e disponibilidade de meios de pagamento dependem das condições apresentadas no checkout."],
["8. Cancelamento, arrependimento e reembolso","O usuário poderá deixar de renovar sua assinatura. Solicitações de cancelamento, arrependimento e reembolso serão analisadas conforme o Código de Defesa do Consumidor e demais normas aplicáveis, inclusive o direito de arrependimento nas contratações realizadas fora do estabelecimento comercial, quando cabível. O exercício de direitos legais não poderá ser afastado por estes termos. Os canais de atendimento deverão ser disponibilizados pelo responsável pela plataforma."],
["9. Privacidade e proteção de dados","Dados de identificação, contato, cadastro profissional, autenticação, uso da plataforma e registros de pagamentos são tratados para disponibilizar o serviço, administrar contas, cumprir obrigações legais, prevenir fraudes e atender solicitações. Serviços de infraestrutura e pagamento podem atuar como operadores ou controladores independentes conforme suas atividades. O tratamento deverá observar a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), incluindo segurança, transparência, necessidade e direitos dos titulares. Informações adicionais, prazos de retenção e canais para solicitações devem constar de aviso de privacidade próprio."],
["10. Documentos, conteúdo e propriedade intelectual","Os dados, projetos, orçamentos e relatórios inseridos ou produzidos pelo usuário permanecem sob sua responsabilidade, respeitados os direitos de terceiros. A plataforma, sua marca, código, interface e recursos são protegidos pela legislação aplicável. O usuário recebe autorização limitada de uso, sem transferência de propriedade intelectual."],
["11. Condutas proibidas","É proibido utilizar a AjudaElétrica para fraude, violação de direitos de terceiros, acesso não autorizado, exploração de vulnerabilidades, distribuição de conteúdo malicioso ou manipulação de pagamentos e permissões. Também é vedado apresentar resultados automáticos como certificações técnicas sem a validação profissional exigida."],
["12. Disponibilidade, atualizações e limitações","O serviço poderá passar por manutenção, indisponibilidade temporária e atualizações de segurança ou funcionalidades. Serão adotadas medidas razoáveis para preservar a integridade do sistema e dos registros. A plataforma não garante funcionamento ininterrupto nem elimina a obrigação de conferência técnica das informações geradas. Nada nesta cláusula exclui responsabilidades que não possam ser afastadas por lei."],
["13. Alterações dos termos","Mudanças relevantes serão informadas por meios adequados. Quando exigido pela legislação ou quando houver alteração material das condições, poderá ser solicitado novo aceite. A versão e a data de vigência deverão ser identificáveis."],
["14. Atendimento e solução de controvérsias","Dúvidas, solicitações de privacidade, cancelamentos e reclamações deverão ser encaminhadas aos canais oficiais informados pelo responsável pela AjudaElétrica. Aplicam-se a legislação brasileira e as regras de proteção ao consumidor, inclusive quanto ao foro competente."],
["15. Programa Indique e Ganhe","Cada conta possui um cupom individual. A indicação é opcional e vinculada no cadastro; autoindicações e duplicidades não são permitidas. O benefício depende da confirmação do pagamento elegível e dos percentuais e condições vigentes do programa. Os benefícios são registrados em percentuais de desconto para assinaturas, não constituem dinheiro ou saldo bancário e não conferem direito automático de saque. O desconto poderá ser reservado durante o pagamento e consumido após sua confirmação. Cancelamentos, estornos, contestações ou fraude poderão ocasionar reversão dos benefícios conforme as regras aplicáveis. O usuário pode acompanhar indicações, descontos disponíveis e reservados, saldo e movimentações na aba Indique e Ganhe. Alterações serão comunicadas, respeitando os direitos adquiridos e a legislação aplicável."],
["16. Declaração de aceite","Ao selecionar a caixa de concordância, o usuário confirma que teve oportunidade de ler este documento, compreendeu suas condições e aceita o Termo de Adesão e Uso identificado pela versão indicada abaixo. O aceite não substitui consentimentos específicos quando estes forem legalmente necessários."]
];
return <div className="ep-terms-backdrop" role="presentation"><section className="ep-terms-dialog" role="dialog" aria-modal="true" aria-labelledby="ep-terms-title"><div className="ep-terms-heading"><span className="ep-terms-kicker">AJUDAELÉTRICA • CONDIÇÕES DE UTILIZAÇÃO</span><h2 id="ep-terms-title">Termo de Adesão e Uso</h2><p>Leia atentamente as condições de acesso, utilização técnica, contratação e proteção de dados.</p><small>Versão {ELETRIPRO_TERMS_VERSION} • Legislação brasileira</small></div><div className="ep-terms-content">{sections.map(([heading,body])=><section className="ep-terms-section" key={heading}><h3>{heading}</h3><p>{body}</p></section>)}<p className="ep-terms-note"><strong>Informação importante:</strong> este termo deve ser acompanhado de identificação do responsável legal pela plataforma, canais de suporte e aviso de privacidade antes de sua adoção definitiva.</p></div><div className="ep-terms-actions"><button type="button" className="primary" onClick={onClose}>Fechar</button></div></section></div>}

function GoogleMark(){return <svg className="ep-google-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.03 46.98 31.88 46.98 24.55z"/><path fill="#FBBC05" d="M10.53 28.59A14.41 14.41 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.2A23.88 23.88 0 0 0 0 24c0 3.87.93 7.51 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.92-2.13 15.89-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48z"/></svg>}
function validRegistrationCpf(value:string){const d=value.replace(/\D/g,'');if(d.length!==11||/^(\d)\1{10}$/.test(d))return false;for(const n of [9,10]){let sum=0;for(let i=0;i<n;i++)sum+=Number(d[i])*(n+1-i);if((sum*10%11)%10!==Number(d[n]))return false;}return true;}
function validRegistrationMobile(value:string){return /^(?:1[1-9]|2[12478]|3[1234578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])9[0-9]{8}$/.test(normalizeMobile(value));}
function registrationError(error:any){const m=String(error?.message||'');if(m.includes('electrician_details_cpf_unique'))return 'CPF já cadastrado. Utilize sua conta existente ou entre em contato com o suporte.';if(m.includes('electrician_details_phone_unique'))return 'Celular já cadastrado. Utilize sua conta existente ou entre em contato com o suporte.';return m;}
function App(){const [manualTour,setManualTour]=useState(false);const [referralCode,setReferralCode]=useState(initialReferral);const [referralOpen,setReferralOpen]=useState(false);const [referralReady,setReferralReady]=useState(false);const [referralError,setReferralError]=useState('');const [referralLinked,setReferralLinked]=useState(false);const[session,setSession]=useState<any>(null),[email,setEmail]=useState(()=>localStorage.getItem('ep_remember_email')||''),[password,setPassword]=useState(''),[mode,setMode]=useState<'login'|'signup'>(()=>initialReferral()?'signup':'login'),[msg,setMsg]=useState(''),[tab,setTab]=useState(()=>sessionStorage.getItem('ep_active_tab')==='Personalização'?'Meu Perfil':sessionStorage.getItem('ep_active_tab')||'Painel'),[menu,setMenu]=useState(false),[clients,setClients]=useState<Client[]>([]),[plan,setPlan]=useState('free'),[financialPlan,setFinancialPlan]=useState('free'),[planLabel,setPlanLabel]=useState('Free'),[planExpires,setPlanExpires]=useState<string|null>(null),[name,setName]=useState(''),[phone,setPhone]=useState(''),[clientEmail,setClientEmail]=useState(''),[editing,setEditing]=useState<string|null>(null),[loading,setLoading]=useState(false),[professional,setProfessional]=useState(localStorage.getItem('ep_professional')||''),[accent,setAccent]=useState(localStorage.getItem('ep_accent')||'#a3a3a3'),[logo,setLogo]=useState(localStorage.getItem('ep_logo')||''),[fullName,setFullName]=useState(''),[mobile,setMobile]=useState(''),[cpf,setCpf]=useState(''),[birth,setBirth]=useState(''),[street,setStreet]=useState(''),[number,setNumber]=useState(''),[complement,setComplement]=useState(''),[neighborhood,setNeighborhood]=useState(''),[city,setCity]=useState(''),[state,setState]=useState(''),[document,setDocument]=useState<File|null>(null),[logoFile,setLogoFile]=useState<File|null>(null),[logoPath,setLogoPath]=useState(''),[accountMenu,setAccountMenu]=useState(false),[profileLoaded,setProfileLoaded]=useState(false),[profileError,setProfileError]=useState(''),[isAdmin,setIsAdmin]=useState(false),[adminAccessMode,setAdminAccessMode]=useState<'free'|'pro_isento'>('free'),[availablePlans,setAvailablePlans]=useState<AdminPlan[]>([]),[subscriptionRequests,setSubscriptionRequests]=useState<SubscriptionRequest[]>([]),[subscriptionBusy,setSubscriptionBusy]=useState(false);const[paymentHistory,setPaymentHistory]=useState<PaymentHistoryItem[]>([]),[paymentHistoryError,setPaymentHistoryError]=useState(''),[paymentStatusNotice,setPaymentStatusNotice]=useState(''),[paymentHistoryBusy,setPaymentHistoryBusy]=useState(false),[checkingPaymentId,setCheckingPaymentId]=useState<string|null>(null);const[freeCreatesUsed,setFreeCreatesUsed]=useState(0),[freeEditsUsed,setFreeEditsUsed]=useState(0),[clientFormOpen,setClientFormOpen]=useState(false);const[checkoutPlan,setCheckoutPlan]=useState<AdminPlan|null>(null);const[termsAccepted,setTermsAccepted]=useState(false),[termsOpen,setTermsOpen]=useState(false),[registrationComplete,setRegistrationComplete]=useState(false),[registrationBusy,setRegistrationBusy]=useState(false);
 const [profileTab,setProfileTab]=useState<'dados'|'marca'>(()=>sessionStorage.getItem('ep_active_tab')==='Personalização'?'marca':'dados');
 useEffect(()=>{sessionStorage.setItem('ep_active_tab',tab)},[tab]);

 const [historyExpanded,setHistoryExpanded]=useState(false);
 const [rememberEmail,setRememberEmail]=useState(()=>Boolean(localStorage.getItem('ep_remember_email')));
 const [showPassword,setShowPassword]=useState(false);
 useEffect(()=>{if(rememberEmail&&email.trim())localStorage.setItem('ep_remember_email',email.trim());else if(!rememberEmail)localStorage.removeItem('ep_remember_email')},[rememberEmail,email]);
 const [workflows,setWorkflows]=useState<WorkflowRow[]>([]);const [serviceReceipts,setServiceReceipts]=useState<ServiceReceipt[]>([]);
 const [workflowClient,setWorkflowClient]=useState<Client|null>(null);
 const [workflowStatus,setWorkflowStatus]=useState<WorkStatus>('awaiting');
 const [workflowBudget,setWorkflowBudget]=useState('');
 const [workflowStart,setWorkflowStart]=useState('');
 const [workflowTime,setWorkflowTime]=useState('');
 const [maintenanceByClient,setMaintenanceByClient]=useState<Record<string,MaintenanceData[]>>({});
 const [serviceBusy,setServiceBusy]=useState(false);
 const [servicesReady,setServicesReady]=useState(false);
 const localDay=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const [calendarMonth,setCalendarMonth]=useState(()=>localDay().slice(0,7));
 const [agendaDay,setAgendaDay]=useState('');
 const [agendaFiltersOpen,setAgendaFiltersOpen]=useState(false);
 const [agendaClient,setAgendaClient]=useState('');
 const [agendaKind,setAgendaKind]=useState('all');
 const [agendaView,setAgendaView]=useState('month');
 const maintenanceEntries=Object.entries(maintenanceByClient as Record<string,MaintenanceData[]>).flatMap(([id,records])=>records.map(m=>({id,m})));
 const agendaEvents=[...workflows.filter(w=>['approved','in_progress'].includes(w.status)&&w.planned_start_date).map(w=>({id:w.client_id,kind:'project',maintenanceId:'',date:w.planned_start_date!,time:w.planned_start_time?.slice(0,5)||'',status:statusNames[w.status]})),...maintenanceEntries.filter(({m})=>!['completed','cancelled','awaiting_payment'].includes(m.status)&&m.scheduledDate).map(({id,m})=>({id,maintenanceId:m.id||'legacy',kind:'maintenance',date:m.scheduledDate!,time:m.scheduledTime||'',status:maintenanceStatusLabels[m.status]}))].sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'99:99').localeCompare(b.time||'99:99'));
 const agendaFiltered=agendaEvents.filter(e=>(!agendaClient||e.id===agendaClient)&&(agendaKind==='all'||e.kind===agendaKind));
 const agendaVisible=agendaFiltered.filter(e=>agendaDay?e.date===agendaDay:e.date.startsWith(calendarMonth));
 const agendaConflict=(e:typeof agendaEvents[number])=>!!e.time&&agendaEvents.some(x=>x.date===e.date&&x.time===e.time&&(x.id!==e.id||x.kind!==e.kind||x.maintenanceId!==e.maintenanceId));
 const changeAgendaMonth=(delta:number)=>{const [y,m]=calendarMonth.split('-').map(Number);const d=new Date(y,m-1+delta,1);setCalendarMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);setAgendaDay('')};
 const [clientLocation,setClientLocation]=useState('');
 const [clientSearch,setClientSearch]=useState('');const [expandedCustomer,setExpandedCustomer]=useState<string|null>(null);const [pendingOnly,setPendingOnly]=useState(false);
 useEffect(()=>{setExpandedCustomer(null)},[tab,session?.user?.id,clientSearch,pendingOnly]);
 const [nextClientAction,setNextClientAction]=useState<{id:string;name:string}|null>(null);
 const [workflowChoices,setWorkflowChoices]=useState<BudgetChoice[]>([]);
 const [workflowRevenue,setWorkflowRevenue]=useState<RevenueChoice|null>(null);
 const [workflowBusy,setWorkflowBusy]=useState(false);
 const [workflowLoading,setWorkflowLoading]=useState(false);
 const [showEarnings,setShowEarnings]=useState(false);
 const [budgetItems,setBudgetItems]=useState<BudgetItem[]>([]);
 const [activeClientId,setActiveClientId]=useState<string|null>(()=>sessionStorage.getItem('ep_active_client_id')||null);
 const [reportMaintenanceMode,setReportMaintenanceMode]=useState(()=>sessionStorage.getItem('ep_maintenance_mode')==='true');
 const [clientAreaTab,setClientAreaTab]=useState(()=>sessionStorage.getItem('ep_client_area_tab')||'Tipo de instalação');
 useEffect(()=>{if(activeClientId)sessionStorage.setItem('ep_active_client_id',activeClientId);else sessionStorage.removeItem('ep_active_client_id');sessionStorage.setItem('ep_maintenance_mode',String(reportMaintenanceMode));sessionStorage.setItem('ep_client_area_tab',clientAreaTab)},[activeClientId,reportMaintenanceMode,clientAreaTab]);
 const budgetLoadedFor=React.useRef<string|null>(null);
 const clientAreaTabs=['Manutenção','Tipo de instalação','Ambientes','Dimensionamento','Quadro de distribuição','Infraestrutura','Materiais','Orçamento','Relatórios'];
 const clientAreaOpen=clientAreaTabs.includes(tab);
 const activeClient=clients.find(c=>c.id===activeClientId);
 const clientStorageKey=(suffix:string)=>`eletripro-client-${session?.user?.id||'anon'}-${activeClientId||'none'}-${suffix}`;
 const [activeMaintenanceId,setActiveMaintenanceId]=useState(()=>sessionStorage.getItem("ep_maintenance_id")||"legacy");
 const viewMaintenance=(id:string,mid?:string)=>{const selected=mid||maintenanceByClient[id]?.[0]?.id||"legacy";setActiveMaintenanceId(selected);sessionStorage.setItem("ep_maintenance_id",selected);setReportMaintenanceMode(true);setActiveClientId(id);setClientAreaTab('Manutenção');setTab('Manutenção');setMenu(false);setAccountMenu(false);setMsg('')};
 const viewClient=(id:string)=>{setReportMaintenanceMode(false);setActiveClientId(id);setClientAreaTab('Tipo de instalação');setTab('Tipo de instalação');setMenu(false);setAccountMenu(false);setMsg('')};
 const projectActive=(id:string)=>workflows.some(w=>w.client_id===id&&!['finished','cancelled','awaiting_payment'].includes(w.status));
 const maintenanceActive=(id:string)=>(maintenanceByClient[id]||[]).some(m=>!['completed','cancelled','awaiting_payment'].includes(m.status));
 const startService=async(id:string,kind:'project'|'maintenance')=>{
  if(!servicesReady||serviceBusy||!session?.user?.id)return;
  if(!isPro&&(kind==='project'&&maintenanceActive(id)||kind==='maintenance'&&projectActive(id))){setMsg('Já existe outro serviço em andamento.');return;}
  if(kind==='project'&&workflows.some(w=>w.client_id===id)||kind==='maintenance'&&maintenanceByClient[id]?.length&&!isPro){kind==='project'?viewClient(id):viewMaintenance(id);return;}
  setServiceBusy(true);let mid:string|undefined;try{
   if(kind==='project'){const r=await supabase.from('eletripro_client_workflow').upsert({client_id:id,owner_id:session.user.id,status:'awaiting',amount:0},{onConflict:'client_id'});if(r.error)throw r.error;}
   else {const r=await supabase.from('eletripro_projects').select('installation').eq('client_id',id).eq('owner_id',session.user.id).maybeSingle();if(r.error)throw r.error;const records=maintenanceRecords(r.data?.installation);if(!isPro&&records.length){viewMaintenance(id,records[0].id);return;}mid=crypto.randomUUID();const saved=await supabase.from('eletripro_projects').upsert({client_id:id,owner_id:session.user.id,installation:{...(r.data?.installation||{}),maintenances:[...records,{...maintenanceDefaults,id:mid,updatedAt:new Date().toISOString()}]}},{onConflict:'client_id'});if(saved.error)throw saved.error;}
   await loadWorkflows();kind==='project'?viewClient(id):viewMaintenance(id,mid);
  }catch(e:any){setMsg('Erro ao iniciar serviço: '+e.message)}finally{setServiceBusy(false)}
 };
 const openClient=(id:string)=>void startService(id,'project');
 const openMaintenance=(id:string)=>void startService(id,'maintenance');
 const [manualDescription,setManualDescription]=useState(''),[manualUnit,setManualUnit]=useState('un'),[manualQty,setManualQty]=useState('1'),[manualPrice,setManualPrice]=useState('0');
 const addManualBudgetItem=()=>{const desc=manualDescription.trim();const qty=Number(manualQty),price=Number(manualPrice);if(!desc||!Number.isFinite(qty)||qty<=0||!Number.isFinite(price)||price<0)return;setBudgetItems(old=>[...old,{id:'manual-'+Date.now()+'-'+Math.random().toString(36).slice(2),description:desc,unit:manualUnit,quantity:qty,unitPrice:price}]);setManualDescription('');setManualQty('1');setManualPrice('0')};
 const [installationSettings,setInstallationSettings]=useState<InstallationSettings>(readInstallation);
 const [supplyCircuits,setSupplyCircuits]=useState<SavedCircuit[]>([]);
 const [supplyRooms,setSupplyRooms]=useState<SavedEnvironment[]>([]);
 const [supplyLoaded,setSupplyLoaded]=useState(false);
 const autoSupply=celescAutomaticSupply(supplyCircuits,installationSettings,supplyRooms);
 const effectiveInstallation:InstallationSettings=autoSupply.supply?{...installationSettings,supply:autoSupply.supply}:installationSettings;
 const supplyReady=supplyLoaded&&Boolean(autoSupply.supply)&&!autoSupply.requiresTechnicalReview;
 const supplyRevision=supplyCircuits.map(c=>[c.id,c.data.power,c.data.powerVA,c.data.pf,c.data.panelPoles,c.data.poles,c.data.results?.poles].join(':')).sort().join('|')+'-'+supplyRooms.map(r=>[r.id,JSON.stringify(r.data)].join(':')).sort().join('|')+'-'+autoSupply.supply;
 useEffect(()=>{let active=true;setSupplyLoaded(false);setSupplyCircuits([]);setSupplyRooms([]);
  if(!activeClientId||!session?.user?.id||!supabase)return;
  void(async()=>{try{const id=await ensureEletriProject(activeClientId,session.user.id);const [r,er]=await Promise.all([supabase.from('eletripro_circuits').select('id,title,data').eq('project_id',id),supabase.from('eletripro_environments').select('id,title,data').eq('project_id',id)]);if(active){if(r.error||er.error){setSupplyCircuits([]);setSupplyRooms([]);setMsg('Erro ao atualizar as cargas: '+(r.error||er.error)?.message)}else{setSupplyCircuits((r.data||[]) as SavedCircuit[]);setSupplyRooms((er.data||[]) as SavedEnvironment[])}}}finally{if(active)setSupplyLoaded(true)}})();
  return()=>{active=false};
 },[activeClientId,session?.user?.id,tab]);

  const [installationLoading,setInstallationLoading]=useState(false);
  const [installationSaving,setInstallationSaving]=useState(false);
  const [installationStatus,setInstallationStatus]=useState('');
  const installationRequest=React.useRef(0);
 const updateInstallation=(next:InstallationSettings)=>{setInstallationSettings(next);setInstallationStatus('Alterações não salvas no Supabase.');if(activeClientId)localStorage.setItem(clientStorageKey('installation'),JSON.stringify(next))};
  async function saveInstallation(){
    if(!supabase||!session?.user?.id||!activeClientId||installationLoading)return;
    const clientId=activeClientId;
    setInstallationSaving(true);setInstallationStatus('');
    const existing=await supabase.from('eletripro_projects').select('installation').eq('client_id',clientId).eq('owner_id',session.user.id).maybeSingle();
    if(existing.error){setInstallationStatus('Erro ao carregar parâmetros anteriores: '+existing.error.message);setInstallationSaving(false);return}
    const {error}=await supabase.from('eletripro_projects').upsert({client_id:clientId,owner_id:session.user.id,installation:{...(existing.data?.installation||{}),...installationSettings},updated_at:new Date().toISOString()},{onConflict:'client_id'});
    if(activeClientId===clientId)setInstallationStatus(error?'Erro ao salvar: '+error.message:'Tipo de instalação salvo no Supabase.');
    setInstallationSaving(false);
  }
 const addSizingToBudget=(items:BudgetItem[])=>{setBudgetItems(prev=>[...prev,...items]);navigate('Materiais');setMsg('Itens adicionados ao rascunho local. Para sincronizá-los, use Importar itens do orçamento local em Materiais/Orçamentos.');};
 useEffect(()=>{
    const request=++installationRequest.current;
    if(!activeClientId||!session?.user?.id||!supabase){setInstallationLoading(false);return}
    const clientId=activeClientId;
    setInstallationLoading(true);setInstallationStatus('');
    // Usar rascunho local somente enquanto não houver projeto salvo no banco.
    const localKey=`eletripro-client-${session.user.id}-${clientId}-installation`;
    let fallback=defaultInstallation;
    try{const raw=localStorage.getItem(localKey);if(raw)fallback={...defaultInstallation,...JSON.parse(raw)}}catch{}
    setInstallationSettings(fallback);
    void (async()=>{
      const {data,error}=await supabase.from('eletripro_projects').select('installation').eq('client_id',clientId).maybeSingle();
      if(request!==installationRequest.current)return;
      if(error){setInstallationStatus('Não foi possível carregar o projeto: '+error.message)}
      else if(data){const loaded={...defaultInstallation,...(data.installation||{})};setInstallationSettings(loaded);localStorage.setItem(localKey,JSON.stringify(loaded));setInstallationStatus('')}
      else setInstallationStatus('Projeto ainda não salvo. Clique em Salvar.');
      setInstallationLoading(false);
    })();
    return()=>{installationRequest.current++};
  },[activeClientId,session?.user?.id]);
  useEffect(()=>{if(!activeClientId||!session?.user?.id)return;budgetLoadedFor.current=null;try{const raw=localStorage.getItem(clientStorageKey('installation'));const saved=localStorage.getItem(clientStorageKey('budget'));setBudgetItems(saved?JSON.parse(saved):[])}catch{setBudgetItems([])}},[activeClientId,session?.user?.id]);
 useEffect(()=>{if(!activeClientId||!session?.user?.id)return;if(budgetLoadedFor.current!==activeClientId){budgetLoadedFor.current=activeClientId;return}localStorage.setItem(clientStorageKey('budget'),JSON.stringify(budgetItems))},[budgetItems,activeClientId,session?.user?.id]);
useEffect(()=>{setReferralOpen(false);setReferralLinked(false);setReferralReady(false);setReferralError('');if(!session?.user?.id||!supabase)return;let live=true;supabase.rpc('eletripro_referral_mine').then(({data,error})=>{if(live){if(error||!data){setReferralError(error?.message||'Cupom indisponível.');return}setReferralReady(true);setReferralOpen(data?.open===true);setReferralLinked(data?.linked===true);if(data?.open){const saved=sessionStorage.getItem('ep_oauth_referral');if(saved!==null)setReferralCode(normalizeReferral(saved));}sessionStorage.removeItem('ep_oauth_referral');}});return()=>{live=false}},[session?.user?.id]);
useEffect(()=>{if(!supabase)return;supabase.auth.getSession().then(({data})=>setSession(data.session));const{data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
useEffect(()=>{let cancelled=false;if(!session?.user?.id||!supabase){setIsAdmin(false);setAdminAccessMode('free');return}supabase.rpc('eletripro_admin_my_access').then(({data,error})=>{if(!cancelled){setIsAdmin(!error&&data?.is_admin===true);setAdminAccessMode(!error&&data?.is_admin===true&&data?.access_mode==='pro_isento'?'pro_isento':'free')}});return()=>{cancelled=true}},[session?.user?.id]);
useEffect(()=>{if(!session?.user?.id||!supabase)return;let cancelled=false;const load=async()=>{const [p,r]=await Promise.all([supabase!.rpc('eletripro_public_plans'),supabase!.rpc('eletripro_my_subscription_requests')]);if(!cancelled){if(!p.error)setAvailablePlans(p.data||[]);else setMsg('Não foi possível carregar os planos cadastrados: '+p.error.message);if(!r.error)setSubscriptionRequests(r.data||[])}};void load();window.addEventListener('eletripro-plans-changed',load);window.addEventListener('focus',load);return()=>{cancelled=true;window.removeEventListener('eletripro-plans-changed',load);window.removeEventListener('focus',load)}},[session?.user?.id,tab]);
useEffect(()=>{if(!session?.user?.id||!supabase)return;const reload=()=>{supabase!.rpc('eletripro_admin_my_access').then(({data,error})=>{if(!error&&data?.is_admin){setAdminAccessMode(data.access_mode==='pro_isento'?'pro_isento':'free')}})};window.addEventListener('eletripro-admin-mode-changed',reload);return()=>window.removeEventListener('eletripro-admin-mode-changed',reload)},[session?.user?.id]);
useEffect(()=>{if(tab==='Assinatura'&&session?.user?.id)void loadPaymentHistory()},[tab,session?.user?.id]);
useEffect(()=>{if(!session?.user?.id)return;const reload=()=>{void refresh()};window.addEventListener('eletripro-profile-changed',reload);return()=>window.removeEventListener('eletripro-profile-changed',reload)},[session?.user?.id]);
useEffect(()=>{if(session&&supabase){setProfileLoaded(false);setProfileError('');void refresh().catch(e=>{setProfileError(e instanceof Error?e.message:String(e));setProfileLoaded(true)})}else {setProfileLoaded(false);setProfileError('');setLogo('');setLogoPath('');setProfessional('');setAccent('#a3a3a3')}},[session?.user?.id]);
async function loadWorkflows(){
 if(!supabase||!session?.user?.id)return;
 setServicesReady(false);
 const [r,m]=await Promise.all([supabase.from('eletripro_client_workflow').select('client_id,status,budget_id,completed_at,amount,planned_start_date,planned_start_time').eq('owner_id',session.user.id),supabase.from('eletripro_projects').select('client_id,installation').eq('owner_id',session.user.id)]);
 if(m.error){setMsg(m.error.message);return;}
 setMaintenanceByClient(Object.fromEntries((m.data||[]).map((x:any):[string,MaintenanceData[]]=>[x.client_id,maintenanceRecords(x.installation)]).filter(([,records]:[string,MaintenanceData[]])=>records.length))); 
 if(r.error){setMsg('Indicadores indisponíveis: '+r.error.message+'. Execute o SQL da versão 0.7.30.');return}
 try{setServiceReceipts(await fetchReceipts(session.user.id))}catch(e:any){setMsg(e.message);return;}
 setWorkflows((r.data||[]).map(x=>({...x,amount:Number(x.amount||0)})) as WorkflowRow[]);setServicesReady(true);
}
async function openWorkflow(client:Client){
 if(!supabase)return;
 const saved=workflows.find(x=>x.client_id===client.id);
 setWorkflowClient(client);setWorkflowStatus(saved?.status||'awaiting');setWorkflowBudget(saved?.budget_id||'');setWorkflowStart(saved?.planned_start_date||'');setWorkflowTime(saved?.planned_start_time?.slice(0,5)||'');
 setWorkflowChoices([]);setWorkflowLoading(true);
 try{
  const project=await supabase.from('eletripro_projects').select('id').eq('client_id',client.id).maybeSingle();
  if(project.error)throw project.error;
  if(project.data?.id){
   await syncUnifiedBudget(project.data.id);
   const budgets=await supabase.from('eletripro_budgets').select('id,title').eq('project_id',project.data.id);
   if(budgets.error)throw budgets.error;
   const [materialRows,roomRows,circuitRows,catalog]=await Promise.all([supabase.from('eletripro_materials').select('id,description,quantity,unit,unit_price,item_type,source_key').eq('project_id',project.data.id),supabase.from('eletripro_environments').select('id,title,data').eq('project_id',project.data.id),supabase.from('eletripro_circuits').select('id,title,data').eq('project_id',project.data.id),loadActiveElectricalCatalog()]);
   for(const result of [materialRows,roomRows,circuitRows])if(result.error)throw result.error;
   const current=(materialRows.data||[]) as MaterialRow[];
   const estimates=infrastructureEstimates(roomRows.data||[],circuitRows.data||[],catalog).filter(x=>!current.some(y=>y.source_key===x.source_key));
   const materials=revenueSum(consolidateMaterialRows([...current.filter(x=>x.item_type!=='labor'),...estimates]));
   const choices:BudgetChoice[]=[];
   for(const b of budgets.data||[]){
    const items=await supabase.from('eletripro_budget_items').select('quantity,unit_price,item_type').eq('budget_id',b.id);
    if(items.error)throw items.error;
    const labor=revenueSum((items.data||[]).filter(x=>x.item_type==='labor'));choices.push({id:b.id,title:b.title,amount:Math.round((materials+labor)*100)/100,materials,labor});
   }
   setWorkflowChoices(choices);
  }
 }catch(e){setMsg('Não foi possível consultar os orçamentos: '+(e instanceof Error?e.message:String(e)))}
 finally{setWorkflowLoading(false)}
}
async function saveWorkflow(confirmedAmount?:number){
 if(!supabase||!session?.user?.id||!workflowClient||workflowBusy)return;
 const prev=workflows.find(x=>x.client_id===workflowClient.id);
 const budget=workflowChoices.find(x=>x.id===workflowBudget);
 if(['approved','in_progress'].includes(workflowStatus)&&(!workflowStart||!workflowTime)){setMsg('Informe a data e o horário previstos de início para serviços aprovados ou em execução.');return}
 if(['approved','in_progress'].includes(workflowStatus)&&agendaEvents.some(e=>e.date===workflowStart&&e.time===workflowTime&&(e.kind!=='project'||e.id!==workflowClient.id))){setMsg('Já existe outro atendimento nesta data e horário. Escolha outro horário.');return}
 if(['finished','awaiting_payment'].includes(workflowStatus)&&!budget){setMsg('Selecione um orçamento para registrar o ganho da execução.');return}
 if(workflowStatus==='finished'&&confirmedAmount===undefined){let paid=0;try{paid=receiptTotal(await fetchReceipts(session.user.id,workflowClient.id,'project'))}catch(e:any){setMsg(e.message);return;}setWorkflowRevenue({materials:budget!.materials,labor:budget!.labor,paid,previousAmount:prev?.status==='finished'&&prev.budget_id===budget!.id?Number(prev.amount):undefined});return;}
 if(prev?.status==='finished'&&workflowStatus!=='finished'&&!window.confirm('Retirar o status Finalizado removerá esse ganho dos indicadores. Continuar?'))return;
 setWorkflowBusy(true);
 const completedAt=workflowStatus==='finished'?(prev?.status==='finished'&&prev.completed_at?prev.completed_at:new Date().toISOString()):null;
 const payload={client_id:workflowClient.id,owner_id:session.user.id,status:workflowStatus,budget_id:budget?.id||null,amount:workflowStatus==='finished'?confirmedAmount!:workflowStatus==='awaiting_payment'?budget!.amount:0,completed_at:completedAt,planned_start_date:workflowStart||null,planned_start_time:workflowTime||null};
 const r=await supabase.from('eletripro_client_workflow').upsert(payload,{onConflict:'client_id'});
 setWorkflowBusy(false);
 if(r.error){setMsg('Erro ao salvar andamento: '+r.error.message);return}
 setWorkflowRevenue(null);setWorkflowClient(null);await loadWorkflows();setMsg('Situação do cliente atualizada.');
}
async function loadPaymentHistory(){
 if(!supabase||!session?.user?.id)return;
 setPaymentHistoryBusy(true);
 const {data,error}=await supabase.from('eletripro_payment_intents')
  .select('id,plan_name,amount_cents,payment_method,status,created_at,subscription_applied_at,subscription_expires_at,payment_provider,mercado_pago_order_id')
  .eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(30);
 if(error){setPaymentHistoryBusy(false);setPaymentHistoryError('Não foi possível carregar o histórico: '+error.message);return}
 const rows=(data||[]) as PaymentHistoryItem[];
 const refunds=rows.some(h=>h.status==='refunded')?await supabase.rpc('eletripro_my_refund_dates'):null;
 const dates=new Map<string,string>((refunds?.data||[]).map((r:{intent_id:string;refunded_at:string})=>[r.intent_id,r.refunded_at]));
 const free=await supabase.rpc('eletripro_my_free_renewals');
 const freeRows:PaymentHistoryItem[]=(free.data||[]).map((r:{id:string;plan_name:string;created_at:string;expires_at:string})=>({id:'free:'+r.id,plan_name:r.plan_name,amount_cents:0,payment_method:'Desconto integral',status:'free_renewal',created_at:r.created_at,subscription_applied_at:r.created_at,subscription_expires_at:r.expires_at,payment_provider:'referral',mercado_pago_order_id:null}));
 setPaymentHistoryError([refunds?.error?'Não foi possível consultar as datas dos reembolsos.':'',free.error?'Não foi possível consultar as renovações gratuitas.':''].filter(Boolean).join(' '));
 setPaymentHistory([...rows.map(h=>({...h,refunded_at:dates.get(h.id)||null})),...freeRows].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0,30));
 setPaymentHistoryBusy(false);
}
async function checkPaymentStatus(intentId:string){
 if(!supabase||checkingPaymentId)return;
 const item=paymentHistory.find(h=>h.id===intentId);
 if(!item||item.payment_provider!=='orders_api'||!item.mercado_pago_order_id||!/^ORD/i.test(item.mercado_pago_order_id)){
  setPaymentStatusNotice('Pedido indisponível para consulta.');
  return;
 }
 setCheckingPaymentId(intentId);setPaymentStatusNotice('Consultando o Mercado Pago...');
 try{
  const {data,error}=await supabase.functions.invoke(/^ORDTST/i.test(item.mercado_pago_order_id)?'eletripro-payment-status-orders-test':'eletripro-payment-status-orders',{body:{intent_id:intentId}});
  if(error){
   const status=error?.context?.status;
   setPaymentStatusNotice(status===503?'Consulta de homologação temporariamente indisponível (HTTP 503). O pagamento e a assinatura não foram alterados.':`Não foi possível consultar o pagamento${status?' (HTTP '+status+')':''}: ${error.message}`);
  }else{
   const status=String(data?.status||'desconhecido');
   setPaymentStatusNotice(`Consulta concluída. Situação: ${({approved:'aprovado',pending:'pendente',in_process:'em processamento',expired:'expirado',rejected:'rejeitado',cancelled:'cancelado',refunded:'reembolsado'} as Record<string,string>)[status]||status}. ${data?.applied?'Assinatura já aplicada.':'Nenhuma nova ativação realizada.'}`);
  }
  await loadPaymentHistory();await refresh();
 }catch(e){setPaymentStatusNotice('Falha na consulta: '+(e instanceof Error?e.message:String(e)))}
 finally{setCheckingPaymentId(null)}
}
async function refresh(){if(!supabase)return;const[{data:cs,error:ce},{data:profile}]=await Promise.all([supabase.from('clients').select('id,name,email,phone,location,edit_count').order('created_at',{ascending:false}),supabase.from('profiles').select('plan,pro_expires_at,free_client_creates_used,free_client_edits_used').single()]);if(ce)setMsg(ce.message);setClients(cs||[]);if(activeClientId&&!(cs||[]).some(c=>c.id===activeClientId)){setActiveClientId(null);if(clientAreaTabs.includes(tab))setTab('Clientes')}setFreeCreatesUsed(Number(profile?.free_client_creates_used||0));setFreeEditsUsed(Number(profile?.free_client_edits_used||0));setPlan(profile?.plan&&profile.plan!=='free'&&profile?.pro_expires_at&&new Date(profile.pro_expires_at)>new Date()?'pro':'free');setFinancialPlan(profile?.plan||'free');setPlanLabel(profile?.plan||'Free');setPlanExpires(profile?.pro_expires_at||null);await loadAccount();await loadWorkflows()}
const referralCheckoutTest=referralPreviewEnabled&&isAdmin&&session?.user?.app_metadata?.eletripro_referral_sandbox===true;
function startMercadoPagoCheckout(planId:string){
 const selected=availablePlans.find(p=>p.id===planId&&p.active);
 if(!selected){setMsg('Plano indisponível. Atualize a página.');return}
 if(!session?.user?.id){setMsg('Entre na sua conta para assinar.');return}
 setCheckoutPlan(selected);
}
async function auth(){if(!supabase)return;setLoading(true);setMsg('');if(mode==='signup'&&!termsAccepted){setMsg('Leia e aceite o Termo de Adesão para criar sua conta.');setLoading(false);return;}if(mode==='signup'&&(!fullName.trim()||cpf.replace(/\D/g,'').length!==11||!birth||normalizeMobile(mobile).length!==11||!street.trim()||!number.trim()||!neighborhood.trim()||!city.trim()||!state||!email.trim()||!password)){setMsg('Preencha os campos obrigatórios e informe um celular com DDD e 11 dígitos. Complemento e documento são opcionais.');setLoading(false);return}if(mode==='signup'&&(!validRegistrationCpf(cpf)||!validRegistrationMobile(mobile))){setMsg('Informe um CPF válido e um celular válido com DDD.');setLoading(false);return;}if(mode==='signup'){try{await validateReferral(referralCode)}catch(e:any){setMsg(e.message);setLoading(false);return}}const{error}=mode==='login'?await supabase.auth.signInWithPassword({email,password}):await supabase.auth.signUp({email,password,options:{data:{referral_code:referralCode,full_name:fullName,phone_contact:normalizeMobile(mobile),cpf:cpf.replace(/\D/g,''),birth_date:birth,street,street_number:number,address_complement:complement,neighborhood,city,state_code:state,terms_accepted_at:new Date().toISOString(),terms_version:ELETRIPRO_TERMS_VERSION}}});setLoading(false);setMsg((error?registrationError(error):'')||(mode==='signup'?'Conta solicitada. Confirme seu e-mail. Os dados serão validados ao primeiro acesso.':''))}

async function loadAccount(){if(!supabase||!session?.user?.id)return;const uid=session.user.id;
 const [{data:b,error:be},{data:d,error:de}]=await Promise.all([supabase.from('branding').select('professional_name,accent_color,logo_path').eq('user_id',uid).maybeSingle(),supabase.from('electrician_details').select('full_name,cpf,birth_date,phone,street,street_number,address_complement,neighborhood,city,state_code').eq('user_id',uid).maybeSingle()]);
 if(be||de){setProfileError(be?.message||de?.message||'Erro ao carregar perfil');setProfileLoaded(true);return}setProfileError('');
 setProfessional(b?.professional_name||'');setAccent(b?.accent_color||'#a3a3a3');setLogoPath(b?.logo_path||'');
 if(b?.logo_path){const {data,error}=await supabase.storage.from('eletripro-logos').createSignedUrl(b.logo_path,3600);if(!error&&data)setLogo(data.signedUrl)}else setLogo('');
 setFullName(d?.full_name||session.user.user_metadata?.full_name||'');setCpf(d?.cpf||session.user.user_metadata?.cpf||'');setBirth(d?.birth_date||session.user.user_metadata?.birth_date||'');setMobile(formatMobile(d?.phone||session.user.user_metadata?.phone_contact||''));setStreet(d?.street||session.user.user_metadata?.street||'');setNumber(d?.street_number||session.user.user_metadata?.street_number||'');setComplement(d?.address_complement||session.user.user_metadata?.address_complement||'');setNeighborhood(d?.neighborhood||session.user.user_metadata?.neighborhood||'');setCity(d?.city||session.user.user_metadata?.city||'');setState(d?.state_code||session.user.user_metadata?.state_code||'');setRegistrationComplete(Boolean(d?.full_name?.trim()&&validRegistrationCpf(d?.cpf||'')&&d?.birth_date&&validRegistrationMobile(d?.phone||'')&&d?.street?.trim()&&d?.street_number?.trim()&&d?.neighborhood?.trim()&&d?.city?.trim()&&d?.state_code));setProfileLoaded(true)
}
async function finishRegistration(e:React.FormEvent){
 e.preventDefault();if(!supabase||!session||!referralReady)return;
 const digits=normalizeMobile(mobile);const cpfDigits=cpf.replace(/\D/g,'');
 if(!termsAccepted){setMsg('Leia e aceite o Termo de Adesão.');return}
 if(!fullName.trim()||cpfDigits.length!==11||!birth||digits.length!==11||!street.trim()||!number.trim()||!neighborhood.trim()||!city.trim()||!state){setMsg('Preencha todos os dados obrigatórios. Complemento e documento são opcionais.');return}
 if(!validRegistrationCpf(cpf)||!validRegistrationMobile(mobile)){setMsg('Informe um CPF válido e um celular válido com DDD.');return;}
 setRegistrationBusy(true);setMsg('');
 if(referralOpen&&referralCode){const r=await supabase.rpc('eletripro_referral_claim',{p_code:referralCode});if(r.error||r.data==='invalid'){setRegistrationBusy(false);setMsg(r.error?.message||'Cupom de indicação inválido.');return}if(r.data==='linked'){setReferralOpen(false);setReferralLinked(true)}}
 const {error}=await supabase.rpc('eletripro_complete_registration',{p_full_name:fullName.trim(),p_cpf:cpfDigits,p_birth_date:birth,p_phone:digits,p_street:street.trim(),p_street_number:number.trim(),p_address_complement:complement.trim(),p_neighborhood:neighborhood.trim(),p_city:city.trim(),p_state_code:state,p_terms_version:ELETRIPRO_TERMS_VERSION});
 setRegistrationBusy(false);if(error){setMsg(registrationError(error));return}
 setRegistrationComplete(true);setMsg('Cadastro concluído. Bem-vindo à AjudaElétrica!');await refresh();
}
async function saveProfile(e:React.FormEvent){e.preventDefault();if(!supabase||!session)return;const digits=normalizeMobile(mobile);if(digits&&digits.length!==11){setMsg('Telefone deve conter DDD e 9 dígitos.');return}if(cpf.replace(/\D/g,'').length!==11||!fullName.trim()||!birth||!street.trim()||!number.trim()||!neighborhood.trim()||!city.trim()||!state||digits.length!==11){setMsg('Preencha todos os campos obrigatórios do perfil.');return}if(!validRegistrationCpf(cpf)||!validRegistrationMobile(mobile)){setMsg('Informe um CPF válido e um celular válido com DDD.');return;}setLoading(true);setMsg('');const {error}=await supabase.from('electrician_details').upsert({user_id:session.user.id,full_name:fullName.trim()||null,cpf:cpf.replace(/\D/g,'')||null,birth_date:birth||null,phone:digits||null,street:street||null,street_number:number||null,address_complement:complement||null,neighborhood:neighborhood||null,city:city||null,state_code:state||null},{onConflict:'user_id'});setLoading(false);setMsg(error?registrationError(error):'Dados pessoais salvos no Supabase.')}

 async function google(){if(!supabase)return;setMsg('');if(mode==='signup'&&!termsAccepted){setMsg('Para continuar com o Google, leia e aceite o Termo de Adesão.');return;}if(mode==='signup'){try{await validateReferral(referralCode)}catch(e:any){setMsg(e.message);return}sessionStorage.setItem('ep_oauth_referral',referralCode)}else sessionStorage.removeItem('ep_oauth_referral');const{error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin,queryParams:{prompt:'select_account'}}});if(error)setMsg(error.message)}
 async function saveClient(e:React.FormEvent){e.preventDefault();if(!supabase)return;setMsg('');if(!name.trim()||phone.replace(/\D/g,'').length!==11||!clientLocation.trim()){setMsg('Informe nome, telefone com DDD e 11 dígitos, e local.');return}setLoading(true);const payload={name:name.trim(),email:clientEmail.trim()||null,phone:phone.trim(),location:clientLocation.trim()};const result=editing?await supabase.from('clients').update(payload).eq('id',editing):await supabase.from('clients').insert(payload).select('id').single();setLoading(false);if(result.error){const m=result.error.message;setMsg(m.includes('cadastro gratuito')?'Você já utilizou seu cadastro gratuito. Assine um plano para cadastrar mais clientes.':m.includes('edição gratuita')?'Você já utilizou sua edição gratuita. Assine um plano para continuar editando.':result.error.code==='42501'?'Não foi possível realizar esta operação. Verifique suas permissões.':'Não foi possível salvar o cliente. Tente novamente.');return}if(!editing&&result.data?.id)setNextClientAction({id:result.data.id,name:payload.name});setName('');setPhone('');setClientEmail('');setClientLocation('');setEditing(null);setClientFormOpen(false);setMsg('Cliente salvo com sucesso.');await refresh()}
 function edit(c:Client){setClientFormOpen(true);setEditing(c.id);setName(c.name);setPhone(formatClientPhone(c.phone||''));setClientEmail(c.email||'');setClientLocation(c.location||'');document.getElementById('client-form')?.scrollIntoView({behavior:'smooth'})}
 async function deleteClient(c:Client){if(!supabase||!session?.user?.id||loading)return;if(!window.confirm(`Excluir definitivamente o cliente \"${c.name}\"? Os projetos, ambientes, circuitos, orçamentos e outros registros vinculados também poderão ser excluídos. Esta ação não pode ser desfeita.`))return;setLoading(true);setMsg('');try{const {data,error}=await supabase.from('clients').delete().eq('id',c.id).eq('owner_id',session.user.id).select('id');if(error)throw error;if(!data?.length)throw new Error('Cliente não excluído. Atualize a página e verifique se pertence à sua conta.');if(editing===c.id){setClientFormOpen(false);setEditing(null);setName('');setPhone('');setClientEmail('')}if(activeClientId===c.id){setActiveClientId(null);setTab('Clientes')}if(nextClientAction?.id===c.id)setNextClientAction(null);await refresh();setMsg('Cliente excluído com sucesso.')}catch(e){setMsg('Não foi possível excluir o cliente: '+(e instanceof Error?e.message:String(e)))}finally{setLoading(false)}}
 function navigate(t:string){if(t==='Personalização'){setProfileTab('marca');t='Meu Perfil'}else if(t==='Meu Perfil')setProfileTab('dados');if(t==='Clientes'||t==='Painel'||t==='Agenda'||t==='Financeiro')void loadWorkflows();if(clientAreaTabs.includes(t)&&activeClientId&&((reportMaintenanceMode&&!['Manutenção','Relatórios'].includes(t))||(!reportMaintenanceMode&&t==='Manutenção'))){return;}if(clientAreaTabs.includes(t)){if(!activeClientId){setTab('Clientes');setMsg('Abra um cliente para acessar suas abas.');return}setClientAreaTab(t)}setTab(t);setMenu(false);setAccountMenu(false);setMsg('')}
 async function saveBrand(){if(!supabase||!session)return;setLoading(true);setMsg('');let nextPath=logoPath;try{if(logoFile){const ext=logoFile.type==='image/png'?'png':logoFile.type==='image/webp'?'webp':'jpg';const path=`${session.user.id}/empresa-${Date.now()}.${ext}`;const {error:uploadError}=await supabase.storage.from('eletripro-logos').upload(path,logoFile,{contentType:logoFile.type,upsert:false});if(uploadError)throw uploadError;nextPath=path}const{error}=await supabase.from('branding').upsert({user_id:session.user.id,professional_name:professional.trim(),accent_color:accent,logo_path:nextPath||null},{onConflict:'user_id'});if(error)throw error;setLogoPath(nextPath);setLogoFile(null);if(nextPath){const{data}=await supabase.storage.from('eletripro-logos').createSignedUrl(nextPath,3600);if(data)setLogo(data.signedUrl)}setMsg('Identidade profissional salva no Supabase.')}catch(err){setMsg(err instanceof Error?err.message:'Não foi possível salvar a identidade profissional.')}finally{setLoading(false)}}
async function pickLogo(file?:File){if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2097152){setMsg('Use PNG, JPG ou WebP de até 2 MB.');return}setLogoFile(file);const r=new FileReader();r.onload=()=>setLogo(String(r.result));r.readAsDataURL(file)}
const countStatus=(status:WorkStatus)=>clients.filter(c=>(workflows.find(w=>w.client_id===c.id)?.status||'awaiting')===status).length;
const pendingPayments=[...workflows.filter(w=>w.status==='awaiting_payment').map(w=>({client:w.client_id,key:'project',total:w.amount})),...maintenanceEntries.filter(({m})=>m.status==='awaiting_payment').map(({id,m})=>({client:id,key:m.id||'legacy',total:m.amount??maintenanceAmount(m)}))];
const pendingBalance=pendingPayments.reduce((sum,p)=>sum+Math.max(0,p.total-receiptTotal(serviceReceipts.filter(r=>r.client_id===p.client&&r.service_key===p.key))),0);
const currentMonth=localDay().slice(0,7);
const finishedRows=[...serviceReceipts.map(r=>({completed_at:r.received_on,amount:Number(r.amount)})),...workflows.filter(w=>w.status==='finished'&&w.completed_at),...maintenanceEntries.filter(({m})=>m.status==='completed'&&(m.completedAt||m.updatedAt)).map(({m})=>({completed_at:m.completedAt||m.updatedAt,amount:m.amount??maintenanceAmount(m)}))];
const earningsMonth=finishedRows.filter(w=>w.completed_at!.slice(0,7)===currentMonth).reduce((n,w)=>n+Number(w.amount||0),0);
const earningsTotal=finishedRows.reduce((n,w)=>n+Number(w.amount||0),0);
const monthlyEarnings=Object.entries(finishedRows.reduce((acc,w)=>{const key=w.completed_at!.slice(0,7);acc[key]=(acc[key]||0)+Number(w.amount||0);return acc},{} as Record<string,number>)).sort((a,b)=>b[0].localeCompare(a[0]));
const isPro=isAdmin?adminAccessMode==='pro_isento':plan==='pro',canCreate=isPro||freeCreatesUsed<1,selected=clients.find(c=>c.id===editing),canEdit=isPro||freeEditsUsed<1;
const title=(t:string)=>sections.find(s=>s[0]===t)?.[1]||Zap;
const nav=sections.filter(([t])=>!clientAreaTabs.includes(t)).map(([t,Icon])=><button key={t} className={'nav-item '+(tab===t?'active':'')} onClick={()=>navigate(t)}><Icon size={19}/><span>{t}</span></button>);
if(!supabase)return <div className="center"><section className="auth-card ep-access-card"><div className="brand"><Zap/><span>Ajuda<span className="ep-brand-pro">Elétrica</span><small>Dimensionamento e Orçamentos</small></span></div><h1>Configuração necessária</h1><p>Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para conectar o Supabase.</p></section></div>;
if(!session)return <div className="center"><section className="auth-card"><div className="brand"><Zap/><span>Ajuda<span className="ep-brand-pro">Elétrica</span><small>Dimensionamento e Orçamentos</small></span></div><h1>{mode==='login'?'Acesse sua conta':'Crie sua conta'}</h1><button type="button" className="google ep-google-button" onClick={google}><GoogleMark/> Continuar com Google</button><div className="or">ou</div>{mode==='signup'&&<><label>Nome completo<input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Seu nome"/></label><div className="two"><label>CPF<input value={cpf} onChange={e=>setCpf(e.target.value)} placeholder="000.000.000-00" inputMode="numeric"/></label><label>Nascimento<input type="date" value={birth} onChange={e=>setBirth(e.target.value)}/></label></div><label>Telefone celular (DDD + número)<input type="tel" inputMode="tel" autoComplete="tel-national" maxLength={15} value={mobile} onChange={e=>setMobile(formatMobile(e.target.value))} placeholder="(48) 99999-9999"/></label><label>Endereço<input autoComplete="address-line1" value={street} onChange={e=>setStreet(e.target.value)} placeholder="Rua, avenida ou servidão"/></label><div className="address-pair"><label>Número<input autoComplete="address-line2" value={number} onChange={e=>setNumber(e.target.value)} placeholder="Nº ou S/N"/></label><label>Complemento (opcional)<input value={complement} onChange={e=>setComplement(e.target.value)} placeholder="Apto, bloco, casa..."/></label></div><label>Bairro<input autoComplete="address-level3" value={neighborhood} onChange={e=>setNeighborhood(e.target.value)} placeholder="Seu bairro"/></label><div className="address-city-state"><label>Cidade<input autoComplete="address-level2" value={city} onChange={e=>setCity(e.target.value)} placeholder="Cidade"/></label><label>Estado (UF)<select autoComplete="address-level1" value={state} onChange={e=>setState(e.target.value)}><option value="">Selecione</option>{statesBR.map(uf=><option key={uf} value={uf}>{uf}</option>)}</select></label></div><label className="upload"><Upload size={17}/> {document?document.name:'Selecionar documento com foto'}<input type="file" accept="image/png,image/jpeg,application/pdf" onChange={e=>setDocument(e.target.files?.[0]||null)}/></label><p className="hint">Protótipo: o documento não será enviado nem armazenado. A validação de identidade será implementada com armazenamento privado e consentimento.</p></> }{mode==='signup'&&<label>Cupom de indicação (opcional)<input autoComplete="off" maxLength={35} value={referralCode} onChange={e=>setReferralCode(normalizeReferral(e.target.value))} placeholder="EP-..."/></label>}{mode==='signup'&&<div className="ep-terms-consent"><label className="ep-terms-check"><input type="checkbox" checked={termsAccepted} onChange={e=>setTermsAccepted(e.target.checked)}/><span>Li e concordo com o <button type="button" className="ep-terms-link" onClick={()=>setTermsOpen(true)}>Termo de Adesão e Uso</button>.</span></label></div>}<label>E-mail<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@exemplo.com"/></label><label>Senha<div className="ep-password-field"><input type={showPassword?"text":"password"} autoComplete={mode==='signup'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Sua senha"/><button type="button" className="ep-password-toggle" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?"Ocultar senha":"Mostrar senha"} aria-pressed={showPassword}>{showPassword?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></label><div className="ep-auth-options"><label><input type="checkbox" checked={rememberEmail} onChange={e=>setRememberEmail(e.target.checked)}/> Lembrar e-mail</label></div><button disabled={loading} onClick={auth} className="primary">{mode==='login'?'Entrar':'Criar conta'} <ArrowRight size={17}/></button><button className="link-button" onClick={()=>{setMode(mode==='login'?'signup':'login');setMsg('')}}>{mode==='login'?'Ainda não tem conta? Cadastre-se':'Já tem conta? Entrar'}</button>{msg&&<div className="notice">{msg}</div>}{termsOpen&&<AjudaEletricaTerms onClose={()=>setTermsOpen(false)}/>}</section></div>;
if(session && !profileLoaded)return <div className="ep-auth-wait" aria-label="Preparando sua área de trabalho"/>;
if(session && profileError)return <div className="center"><section className="auth-card"><h2>Não foi possível abrir sua conta</h2><p>{profileError}</p><button className="primary" onClick={()=>void refresh().catch(e=>setProfileError(String(e)))}>Tentar novamente</button></section></div>;
if(session && !registrationComplete)return <div className="center"><section className="auth-card ep-registration-card"><div className="brand"><Zap/><span>Ajuda<span className="ep-brand-pro">Elétrica</span><small>Dimensionamento e Orçamentos</small></span></div><h1>Completar cadastro</h1><form onSubmit={finishRegistration}>
<label>Nome completo<input required value={fullName} onChange={e=>setFullName(e.target.value)}/></label>
<div className="two"><label>CPF<input required inputMode="numeric" value={cpf} onChange={e=>setCpf(e.target.value)}/></label><label>Data de nascimento<input required type="date" value={birth} onChange={e=>setBirth(e.target.value)}/></label></div>
<label>Celular com DDD<input required type="tel" value={mobile} onChange={e=>setMobile(formatMobile(e.target.value))}/></label>
<label>Endereço<input required value={street} onChange={e=>setStreet(e.target.value)}/></label>
<div className="two"><label>Número<input required value={number} onChange={e=>setNumber(e.target.value)}/></label><label>Complemento (opcional)<input value={complement} onChange={e=>setComplement(e.target.value)}/></label></div>
<label>Bairro<input required value={neighborhood} onChange={e=>setNeighborhood(e.target.value)}/></label>
<div className="two"><label>Cidade<input required value={city} onChange={e=>setCity(e.target.value)}/></label><label>Estado (UF)<select required value={state} onChange={e=>setState(e.target.value)}><option value="">Selecione</option>{statesBR.map(uf=><option key={uf} value={uf}>{uf}</option>)}</select></label></div>
<div className="ep-terms-consent"><label className="ep-terms-check"><input type="checkbox" checked={termsAccepted} onChange={e=>setTermsAccepted(e.target.checked)}/><span>Li e concordo com o <button type="button" className="ep-terms-link" onClick={()=>setTermsOpen(true)}>Termo de Adesão e Uso</button>.</span></label></div>
{referralError&&<p role="alert">{referralError} <button type="button" className="outline" onClick={()=>location.reload()}>Tentar novamente</button></p>}{referralOpen&&<label>Cupom de indicação (opcional)<input autoComplete="off" maxLength={35} value={referralCode} onChange={e=>setReferralCode(normalizeReferral(e.target.value))} placeholder="EP-..."/></label>}{referralLinked&&<small>Indicação vinculada</small>}<button className="primary" type="submit" disabled={registrationBusy||!referralReady}>{registrationBusy?'Salvando...':'Concluir cadastro e acessar'}</button>
<button type="button" className="link-button" onClick={()=>supabase?.auth.signOut()}>Sair da conta</button>
{msg&&<div className="notice">{msg}</div>}{termsOpen&&<AjudaEletricaTerms onClose={()=>setTermsOpen(false)}/>}</form></section></div>;
return <div className="app" style={{'--accent':accent} as React.CSSProperties}><OnboardingTour key={session.user.id} userId={session.user.id} completed={session.user.user_metadata?.ajuda_tour_completed_v1===true} accent={accent} navigate={navigate} manual={manualTour} onClose={()=>setManualTour(false)}/><aside className={menu?'open':''}><div className="sidebar-head"><div className="brand"><Zap/><span>Ajuda<span className="ep-brand-pro">Elétrica</span><small>Dimensionamento e Orçamentos</small></span></div><button className="icon-button close-menu" onClick={()=>setMenu(false)} aria-label="Fechar menu"><X/></button></div><span className="eyebrow">ÁREA PROFISSIONAL</span><nav>{nav}<button className={'nav-item '+(tab==='Banco de Dados Elétricos'?'active':'')} onClick={()=>navigate('Banco de Dados Elétricos')}><Layers size={19}/><span>Banco de Dados Elétricos</span></button><button className={'nav-item '+(tab==='Indique e Ganhe'?'active':'')} onClick={()=>navigate('Indique e Ganhe')}><Users size={19}/><span>Indique e Ganhe</span></button><button className="nav-item" onClick={()=>navigate('Ajuda e suporte')}><Headset size={19}/><span>Ajuda e suporte</span></button>{isAdmin&&<><span className="eyebrow">ADMINISTRAÇÃO</span>{['Gestão de contas','Indicadores administrativos','Configurações administrativas','Programa de indicação','Atendimentos'].map(t=><button key={t} className={'nav-item '+(tab===t?'active':'')} onClick={()=>navigate(t)}><ShieldCheck size={19}/><span>{t}</span></button>)}</>}</nav><div className="sidebar-bottom"><span className="plan-chip">Plano {isAdmin&&adminAccessMode==='pro_isento'?'PRO ISENTO':isPro?'PRO':'FREE'}</span><button className="nav-item" onClick={()=>supabase.auth.signOut()}><LogOut size={19}/> Sair</button></div></aside>{menu&&<div className="scrim" onClick={()=>setMenu(false)}/>}<nav className="ep-mobile-bottom-nav" aria-label="Navegação principal no celular">{sections.filter(([t])=>!clientAreaTabs.includes(t)&&t!=='Financeiro').map(([t,Icon])=><button type="button" key={t} className={!menu&&tab===t?'active':''} aria-current={!menu&&tab===t?'page':undefined} onClick={()=>navigate(t)}><Icon size={22}/><span>{t==='Painel'?'Início':t}</span></button>)}<button type="button" className={menu||tab==='Financeiro'||!sections.some(([t])=>t===tab&&!clientAreaTabs.includes(t))?'active':''} aria-expanded={menu} onClick={()=>setMenu(true)}><Menu size={22}/><span>Mais</span></button></nav><div className="main-wrap"><header className="topbar"><button className="icon-button mobile-menu" onClick={()=>setMenu(true)} aria-label="Abrir menu"><Menu/></button><div className="top-brand"><Zap size={20}/><span className="ep-brand-word">Ajuda<span className="ep-brand-pro">Elétrica</span></span></div><div className="ep-header-title">{tab==='Painel'?'Visão geral':tab}</div><div className="account-wrap"><button className="account-trigger" onClick={()=>setAccountMenu(!accountMenu)} aria-expanded={accountMenu} aria-label="Abrir menu da empresa"><span className="company-avatar">{logo?<img src={logo} alt="Logomarca da empresa"/>:<Building2 size={18}/>}</span><span className="company-name">{professional||'Configurar minha empresa'}</span><ChevronDown size={15}/></button>{accountMenu&&<div className="account-dropdown"><button onClick={()=>{navigate('Meu Perfil');setAccountMenu(false)}}>Meu Perfil</button><button onClick={()=>{navigate('Personalização');setAccountMenu(false)}}>Personalização</button><button onClick={()=>{navigate('Assinatura');setAccountMenu(false)}}>Assinatura</button><button onClick={()=>{setAccountMenu(false);void supabase.auth.signOut()}}>Sair</button></div>}</div></header><main className={`content${tab==='Gestão de contas'?' ep-accounts-page':''}`}><div className="page-heading"><div><span className="eyebrow">SUA ÁREA DE TRABALHO</span><h1>{tab==='Painel'?'Visão geral':tab}</h1></div><span className="plan-chip">{isAdmin&&adminAccessMode==='pro_isento'?'Pro Isento':isPro?planLabel:'Free'}</span></div>{msg&&<div className="notice">{msg}</div>}
{tab==='Financeiro'&&<Finance key={session.user.id} owner={session.user.id} clients={clients} ready={servicesReady} company={professional} accent={accent} logo={logo} income={finishedRows.filter(r=>Number(r.amount)>0).map(r=>({date:r.completed_at!,amount:Number(r.amount),description:'Recebimento de serviço'}))}/>}
{tab==='Painel'&&<section className="ep-home-dashboard" aria-label="Visão geral">
 <div className="ep-home-metrics">
 <article><Users size={20}/><span>Clientes</span><strong>{clients.length}</strong></article>
 <article><FolderOpen size={20}/><span>Projetos ativos</span><strong>{servicesReady?clients.filter(c=>projectActive(c.id)).length:'—'}</strong></article>
 <article><Wrench size={20}/><span>Manutenções ativas</span><strong>{servicesReady?maintenanceEntries.filter(({m})=>!['completed','cancelled','awaiting_payment'].includes(m.status)).length:'—'}</strong></article>
 <article><CalendarDays size={20}/><span>Agendados</span><strong>{servicesReady?agendaEvents.filter(e=>e.date>=localDay()).length:'—'}</strong></article>
 </div>
 <article className="panel"><h3>Aguardando pagamento</h3><p>{servicesReady?pendingPayments.length:'—'} serviço(s) · A receber: <strong>{servicesReady?brl(pendingBalance):'—'}</strong></p><button className="outline" onClick={()=>{setPendingOnly(true);navigate('Clientes')}}>Consultar clientes</button></article>
 <FinanceDashboard key={session.user.id} owner={session.user.id} ready={servicesReady} income={finishedRows.filter(r=>Number(r.amount)>0).map(r=>({date:r.completed_at!,amount:Number(r.amount),description:'Recebimento de serviço'}))} onOpen={()=>navigate('Financeiro')}/>
 <article className="ep-home-block ep-home-upcoming"><div className="ep-home-block-head"><h2><CalendarDays size={18}/> Próximos atendimentos</h2><button type="button" className="ep-home-detail" onClick={()=>navigate('Agenda')}>Ver agenda <ChevronRight size={15}/></button></div>{!servicesReady?<p>Agenda indisponível ou em carregamento.</p>:agendaEvents.filter(e=>e.date>=localDay()).length===0?<p>Nenhum atendimento agendado.</p>:agendaEvents.filter(e=>e.date>=localDay()).slice(0,3).map(e=><div className="ep-home-line" key={e.kind+e.id+e.maintenanceId}><span className="ep-home-date">{maintenanceDateBR(e.date)}<small>{e.time||'Sem horário'}</small></span><div><strong>{clients.find(c=>c.id===e.id)?.name||'Cliente'}</strong><small>{e.kind==='project'?'Projeto':'Manutenção'} · <SlimStatus label={e.status}/></small></div></div>)}</article>
 </section>}
{tab==='Agenda'&&<section className="panel ep-calendar-panel ep-agenda-modern"><div className="panel-heading ep-agenda-heading"><div><h2>Agenda de serviços</h2><p>Organize seus atendimentos</p></div><button type="button" className="outline ep-agenda-icon" aria-label="Atualizar agenda" title="Atualizar agenda" onClick={()=>void loadWorkflows()}><RefreshCw size={18}/></button><button className="outline" onClick={()=>{setCalendarMonth(localDay().slice(0,7));setAgendaDay(localDay())}}>Hoje</button></div>
{servicesReady&&<div className="ep-agenda-stats"><div><CalendarDays size={18}/><strong>{agendaFiltered.filter(e=>e.date.startsWith(calendarMonth)).length}</strong><small>Atendimentos do mês</small></div><div><Wrench size={18}/><strong>{agendaFiltered.filter(e=>e.date.startsWith(calendarMonth)&&e.kind==='maintenance').length}</strong><small>Manutenções</small></div></div>}
<div className="ep-agenda-toolbar"><div className="ep-agenda-switch"><button aria-pressed={agendaView==='month'} onClick={()=>{setAgendaDay('');setAgendaView('month')}}>Calendário</button><button aria-pressed={agendaView==='list'} onClick={()=>{setAgendaDay('');setAgendaView('list')}}>Lista</button></div><button className="outline ep-agenda-filter-toggle" aria-expanded={agendaFiltersOpen} onClick={()=>setAgendaFiltersOpen(v=>!v)}><SlidersHorizontal size={16}/> Filtros{(agendaClient||agendaKind!=='all')?' •':''}</button></div>
{agendaFiltersOpen&&<div className="ep-agenda-filters"><label>Cliente<select value={agendaClient} onChange={e=>setAgendaClient(e.target.value)}><option value="">Todos os clientes</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Tipo de serviço<select value={agendaKind} onChange={e=>setAgendaKind(e.target.value)}><option value="all">Todos</option><option value="project">Projetos</option><option value="maintenance">Manutenções</option></select></label></div>}
<div className="ep-agenda-controls"><button className="outline ep-agenda-icon" onClick={()=>changeAgendaMonth(-1)} aria-label="Mês anterior"><ChevronLeft size={20}/></button><label className="ep-agenda-month-picker"><span aria-hidden="true">{new Date(Number(calendarMonth.slice(0,4)),Number(calendarMonth.slice(5,7))-1,1).toLocaleDateString('pt-BR',{month:'long'})+' '+calendarMonth.slice(0,4)}</span><input aria-label="Mês da agenda" type="month" value={calendarMonth} onChange={e=>{if(e.target.value){setCalendarMonth(e.target.value);setAgendaDay('')}}}/></label><button className="outline ep-agenda-icon" onClick={()=>changeAgendaMonth(1)} aria-label="Próximo mês"><ChevronRight size={20}/></button></div>
{!servicesReady?<p role="status">Agenda indisponível ou em carregamento. Use Atualizar para tentar novamente.</p>:<>{agendaView==='month'&&<div className="ep-calendar-grid" aria-label="Agenda mensal">{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(day=><div key={day} className="ep-calendar-weekday">{day}</div>)}{Array.from({length:(()=>{const [y,m]=calendarMonth.split('-').map(Number);return new Date(y,m-1,1).getDay()+new Date(y,m,0).getDate()})()},(_,index)=>{const [y,m]=calendarMonth.split('-').map(Number);const day=index-new Date(y,m-1,1).getDay()+1;if(day<1)return <div key={index} className="ep-calendar-empty"/>;const date=`${calendarMonth}-${String(day).padStart(2,'0')}`;const events=agendaFiltered.filter(e=>e.date===date);return <button type="button" key={date} aria-pressed={agendaDay===date} className={'ep-calendar-day ep-agenda-day'+(events.length?' ep-calendar-has-events':'')+(date===localDay()?' ep-agenda-today':'')} aria-label={`${maintenanceDateBR(date)}, ${events.length} atendimentos${date===localDay()?", hoje":""}`} onClick={()=>setAgendaDay(agendaDay===date?'':date)}><strong>{day}</strong><span className="ep-agenda-marker" aria-hidden="true">{events.length>0?events.length:""}</span></button>})}</div>}{agendaView==='month'&&<div className="ep-agenda-legend"><span/> Dia com atendimento</div>}
<div className="panel-heading ep-agenda-list-head"><h3>{agendaDay?maintenanceDateBR(agendaDay):'Atendimentos do mês'} · {agendaVisible.length}</h3>{agendaDay&&<button className="outline" onClick={()=>setAgendaDay('')}>Ver mês inteiro</button>}</div>{agendaVisible.length===0?<p className="hint">Nenhum atendimento neste período.</p>:<div className="ep-calendar-items">{agendaVisible.map(e=>{const c=clients.find(c=>c.id===e.id);return <article className="ep-calendar-item" key={e.kind+e.id+e.maintenanceId}><div className="ep-agenda-time"><Clock size={16}/><strong>{e.time||'Sem horário'}</strong><small>{maintenanceDateBR(e.date)}</small></div><div><strong>{c?.name||'Cliente'}</strong><p className="ep-agenda-service">{e.kind==='project'?<FolderOpen size={15}/>:<Wrench size={15}/>} {e.kind==='project'?'Projeto':'Manutenção'} · <SlimStatus label={e.status}/></p><small>{c?.location||'Local não informado'} · {c?.phone||'Telefone não informado'}</small>{agendaConflict(e)&&<p role="alert" className="sizing-warning">Outro atendimento no mesmo horário.</p>}</div><button className="outline" disabled={!c} onClick={()=>{if(c)e.kind==='project'?void openWorkflow(c):viewMaintenance(c.id,e.maintenanceId)}}>Abrir atendimento <ChevronRight size={16}/></button></article>})}</div>}
{agendaEvents.some(e=>!e.time)&&<p className="hint">Há atendimentos sem horário definido. Revise os respectivos registros.</p>}</>}</section>}
{tab==='Clientes'&&<>{nextClientAction&&<section className="panel ep-next-action ep-next-compact"><div className="ep-next-summary"><CheckCircle2 size={22}/><div role="status"><strong>Cliente cadastrado</strong><h2>{nextClientAction.name}</h2></div><button type="button" className="ep-next-dismiss" aria-label="Agora não" title="Agora não" onClick={()=>setNextClientAction(null)}><X size={19}/></button></div><div className="ep-next-action-buttons"><button type="button" className="primary" onClick={()=>{const id=nextClientAction.id;setNextClientAction(null);openClient(id)}}><FolderOpen size={17}/> Iniciar projeto</button><button type="button" className="outline" onClick={()=>{const id=nextClientAction.id;setNextClientAction(null);openMaintenance(id)}}><Wrench size={17}/> Manutenção</button></div></section>}<section className="panel ep-customers"><div className="panel-heading ep-customers-heading"><div><h2>Meus clientes</h2><p>{clients.length} {clients.length===1?"cliente cadastrado":"clientes cadastrados"} · {isPro?'Cadastros sem limite':`${freeCreatesUsed} de 1 cadastro gratuito utilizado`}</p></div>{canCreate&&<button className="primary" onClick={()=>{setClientFormOpen(true);setEditing(null);setName('');setPhone('');setClientEmail('');setClientLocation('');setTimeout(()=>document.getElementById('client-form')?.scrollIntoView({behavior:'smooth'}),0)}}><Plus size={17}/> Novo cliente</button>}</div><label><input type="checkbox" checked={pendingOnly} onChange={e=>setPendingOnly(e.target.checked)}/> Somente aguardando pagamento</label><div className="ep-client-search"><Search size={19}/><input type="search" aria-label="Pesquisar clientes" placeholder="Pesquisar clientes" value={clientSearch} onChange={e=>setClientSearch(e.target.value)}/>{clientSearch&&<button type="button" onClick={()=>setClientSearch('')} aria-label="Limpar pesquisa"><X size={17}/></button>}</div>{clients.length===0?<div className="empty"><Users size={28}/><h3>Nenhum cliente cadastrado</h3><p>Cadastre seu primeiro cliente para começar.</p></div>:clients.filter(c=>matchesClientSearch(c,clientSearch)&&(!pendingOnly||pendingPayments.some(p=>p.client===c.id))).length===0?<div className="empty"><Search size={28}/><h3>Nenhum cliente encontrado</h3><p>Tente outro nome, telefone ou endereço.</p><button type="button" className="outline" onClick={()=>setClientSearch('')}>Limpar pesquisa</button></div>:clients.filter(c=>matchesClientSearch(c,clientSearch)&&(!pendingOnly||pendingPayments.some(p=>p.client===c.id))).map(c=><div className={'client ep-customer-record ep-customer-accordion'+(expandedCustomer===c.id?' is-expanded':'')} key={c.id}>
<button type="button" className="ep-customer-toggle" aria-expanded={expandedCustomer===c.id} aria-controls={expandedCustomer===c.id?'customer-actions-'+c.id:undefined} onClick={()=>setExpandedCustomer(current=>current===c.id?null:c.id)}><span>{c.name}</span><ChevronDown size={19} aria-hidden="true"/></button>
{expandedCustomer===c.id&&<div className="ep-customer-expanded" id={'customer-actions-'+c.id}>
<div className="ep-customer-actions">{(projectActive(c.id)||workflows.some(w=>w.client_id===c.id&&w.status==='awaiting_payment'))&&<button className="outline ep-project-status" data-status={workflows.find(w=>w.client_id===c.id)?.status} onClick={()=>void openWorkflow(c)}><SlimStatus label={statusNames[workflows.find(w=>w.client_id===c.id)!.status]}/></button>}<div className="ep-customer-service">{servicesReady&&(isPro||!maintenanceActive(c.id))&&(projectActive(c.id)||workflows.some(w=>w.client_id===c.id&&w.status==='awaiting_payment')||!workflows.some(w=>w.client_id===c.id))&&<button disabled={serviceBusy} className="primary" onClick={()=>workflows.some(w=>w.client_id===c.id)?viewClient(c.id):openClient(c.id)}><FolderOpen size={17}/> Projeto</button>}{servicesReady&&(isPro||!projectActive(c.id))&&<button disabled={serviceBusy} className={maintenanceActive(c.id)?'primary':'outline'} onClick={()=>maintenanceByClient[c.id]?.length?viewMaintenance(c.id):openMaintenance(c.id)}><Wrench size={17}/> Manutenções <span className="ep-service-count">{maintenanceByClient[c.id]?.length||0}</span></button>}</div></div>
<div className="ep-customer-extra"><details className="ep-customer-contact"><summary>Dados do cliente</summary><div className="ep-customer-details">{c.phone&&<p><Phone size={15} aria-hidden="true"/> {c.phone}</p>}{c.location&&<p><MapPin size={15}/> {c.location}</p>}{c.email&&<p><Mail size={15}/> {c.email}</p>}{!c.phone&&!c.location&&!c.email&&<p>Sem dados de contato.</p>}{!isPro&&<small>{freeEditsUsed} de 1 edição gratuita utilizada na conta</small>}</div></details><details className="ep-client-menu"><summary aria-label="Opções do cliente"><MoreVertical size={20}/></summary><div className="ep-client-menu-items"><button className="outline" disabled={loading||!canEdit} title={!canEdit?"Limite de 1 edição do plano Free atingido":"Editar cadastro"} onClick={e=>{e.currentTarget.closest("details")?.removeAttribute("open");edit(c)}}><Pencil size={16}/> Editar</button><button className="outline" disabled={loading} onClick={e=>{e.currentTarget.closest("details")?.removeAttribute("open");void deleteClient(c)}}><Trash2 size={16}/> Excluir</button></div></details></div></div>}</div>)}</section>{clientFormOpen&&(editing?canEdit:canCreate)&&<div className="ep-modal-backdrop"><form id="client-form" role="dialog" aria-modal="true" aria-label="Cadastro de cliente" className="panel form ep-editor-card ep-client-modal" onSubmit={saveClient}><h2>{editing?'Editar cliente':'Novo cliente'}</h2><label>Nome completo<input required value={name} onChange={e=>setName(e.target.value)}/></label><label>Telefone<input required type="tel" inputMode="numeric" placeholder="(48) 9 9999-9999" value={phone} onChange={e=>setPhone(formatClientPhone(e.target.value))}/></label><label>Local (endereço ou condomínio)<input required value={clientLocation} onChange={e=>setClientLocation(e.target.value)}/></label><label>E-mail<input type="email" value={clientEmail} onChange={e=>setClientEmail(e.target.value)}/></label><div className="ep-client-modal-actions"><button type="button" className="outline" disabled={loading} onClick={()=>{setEditing(null);setClientFormOpen(false);setName('');setPhone('');setClientEmail('');setClientLocation('')}}>Fechar</button><button type="submit" className="primary" disabled={loading||(editing?!canEdit:!canCreate)}>Salvar</button></div></form></div>}{!canCreate&&!editing&&<section className="panel"><p>Você já utilizou o cadastro gratuito do plano Free. Excluir um cliente não libera um novo cadastro.</p><button className="primary" onClick={()=>navigate('Assinatura')}>Conhecer Pro</button></section>}</>}
{tab==='Clientes'&&<section className="panel ep-customer-history"><h2><ClipboardList size={20}/> Histórico de serviços</h2>{!servicesReady?<p>Carregando serviços...</p>:<>{workflows.filter(w=>['finished','cancelled'].includes(w.status)).map(w=><div className="client" key={'p-'+w.client_id}><div><strong>{clients.find(c=>c.id===w.client_id)?.name||'Cliente'}</strong><p>Projeto · <SlimStatus label={statusNames[w.status]}/> · {maintenanceDateBR(w.planned_start_date||'')} {w.planned_start_time?.slice(0,5)}</p></div><button className="outline" onClick={()=>viewClient(w.client_id)}>Consultar projeto</button></div>)}{maintenanceEntries.filter(({m})=>['completed','cancelled'].includes(m.status)).map(({id,m})=><div className="client" key={'m-'+id+m.id}><div><strong>{clients.find(c=>c.id===id)?.name||'Cliente'}</strong><p>Manutenção · <SlimStatus label={maintenanceStatusLabels[m.status]}/> · {maintenanceDateBR(m.scheduledDate||'')} {m.scheduledTime}</p></div><button className="outline" onClick={()=>viewMaintenance(id,m.id)}>Consultar manutenção</button></div>)}{!workflows.some(w=>['finished','cancelled'].includes(w.status))&&!maintenanceEntries.some(({m})=>['completed','cancelled'].includes(m.status))&&<p className="hint">Nenhum serviço finalizado ou cancelado.</p>}</>}</section>}
{tab==='Meu Perfil'&&<section className="panel ep-profile-header"><div className="ep-profile-identity"><span className="company-avatar">{logo?<img src={logo} alt="Logomarca"/>:<Users/>}</span><div><h2>{fullName||'Meu Perfil'}</h2><small>{professional||'Perfil e personalização'}</small></div></div><div className="ep-profile-tabs" role="group" aria-label="Configurações do perfil"><button type="button" className={profileTab==='dados'?'primary':''} aria-pressed={profileTab==='dados'} onClick={()=>setProfileTab('dados')}><Users size={18}/> Meu Perfil</button><button type="button" className={profileTab==='marca'?'primary':''} aria-pressed={profileTab==='marca'} onClick={()=>setProfileTab('marca')}><Palette size={18}/> Personalização</button></div></section>}
{tab==='Meu Perfil'&&profileTab==='marca'&&<div className="brand-grid ep-profile-brand"><section className="panel form"><h2>Identidade profissional</h2><label>Nome profissional ou empresa<input value={professional} onChange={e=>setProfessional(e.target.value)} placeholder="Ex.: Minha Elétrica"/></label><label>Logomarca (PNG, JPG ou WebP)<span className="upload"><Upload size={18}/> Selecionar imagem<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>pickLogo(e.target.files?.[0])}/></span></label><label>Cor de destaque</label><div className="swatches">{colors.map(c=><button type="button" key={c} onClick={()=>setAccent(c)} aria-label={'Selecionar '+c} className={accent===c?'selected':''} style={{background:c}}/>)}</div><button className="primary" disabled={loading} onClick={saveBrand}>Salvar personalização</button></section><section className="panel"><h2>Prévia do documento</h2><div className="paper"><div className="paper-head">{logo?<img src={logo} alt="Logomarca"/>:<div className="paper-logo" style={{background:accent}}><Zap/></div>}<div><strong>{professional||'Sua empresa elétrica'}</strong><small>Orçamento de serviços</small></div></div><div className="paper-line" style={{background:accent}}/><p>CLIENTE: Nome do cliente</p><div className="paper-row"><span>Descrição dos serviços</span><span>Valor</span></div><div className="paper-row"><span>Instalação elétrica residencial</span><span>R$ 1.500,00</span></div><div className="paper-total">Total: R$ 1.500,00</div></div></section></div>}
{tab==='Meu Perfil'&&profileTab==='dados'&&<form className="panel form profile-form ep-profile-form" onSubmit={saveProfile}><details className="ep-profile-group"><summary><Users size={18}/> Dados pessoais <ChevronDown size={18}/></summary><div className="ep-profile-fields"><label>E-mail<input type="email" value={session.user.email||''} disabled/></label><label>Nome completo<input value={fullName} onChange={e=>setFullName(e.target.value)}/></label><div className="two"><label>CPF<input inputMode="numeric" value={cpf} onChange={e=>setCpf(e.target.value.replace(/\D/g,'').slice(0,11))}/></label><label>Nascimento<input type="date" value={birth} onChange={e=>setBirth(e.target.value)}/></label></div><label>Telefone celular<input type="tel" inputMode="tel" placeholder="(48) 99999-9999" value={mobile} onChange={e=>setMobile(formatMobile(e.target.value))}/></label></div></details><details className="ep-profile-group"><summary><MapPin size={18}/> Endereço <ChevronDown size={18}/></summary><div className="ep-profile-fields"><label>Rua / avenida<input value={street} onChange={e=>setStreet(e.target.value)}/></label><div className="two"><label>Número<input value={number} onChange={e=>setNumber(e.target.value)}/></label><label>Complemento<input value={complement} onChange={e=>setComplement(e.target.value)}/></label></div><label>Bairro<input value={neighborhood} onChange={e=>setNeighborhood(e.target.value)}/></label><div className="two"><label>Cidade<input value={city} onChange={e=>setCity(e.target.value)}/></label><label>Estado<select value={state} onChange={e=>setState(e.target.value)}><option value="">Selecione</option>{statesBR.map(st=><option key={st} value={st}>{st}</option>)}</select></label></div></div></details><button className="primary" type="submit" disabled={loading||!profileLoaded}>Salvar alterações</button></form>}
{isAdmin&&['Gestão de contas','Indicadores administrativos','Configurações administrativas'].includes(tab)&&<AdminPanel section={tab}/>}{isAdmin&&tab==='Programa de indicação'&&<><ReferralAdmin/><RefundReviews/></>}{tab==='Indique e Ganhe'&&<ReferralUser key={session.user.id}/>}{tab==='Banco de Dados Elétricos'&&<ElectricalCatalogAdmin/>}{tab==='Ajuda e suporte'&&<><button type="button" className="outline" onClick={()=>setManualTour(true)}>Tour guiado</button><Support key={session.user.id} userId={session.user.id} admin={false}/></>} {isAdmin&&tab==='Atendimentos'&&<Support key={'admin'+session.user.id} userId={session.user.id} admin/>}
{checkoutPlan&&session?.user?.id&&<IntegratedCheckout referralTest={referralCheckoutTest} plan={checkoutPlan} userId={session.user.id} isAdmin={isAdmin} onClose={()=>setCheckoutPlan(null)} onActivated={async()=>{await refresh();await loadPaymentHistory()}}/>}{tab==='Assinatura'&&<section className="panel subscription ep-sub-compact"><div className="ep-sub-header"><Crown size={22}/><h2>Assinatura</h2></div><div className="ep-sub-status"><div className="ep-sub-current"><Crown size={26}/><div><span>Plano atual</span><strong>{plan==='pro'?'Pro':'Free'}</strong><span className="ep-sub-state">Ativo</span></div></div><div className="ep-sub-validity"><span><CalendarDays size={15}/> Validade</span><strong>{plan==='pro'&&planExpires?adminDate(planExpires):'—'}</strong>{isAdmin&&<span className="ep-sub-admin">{adminAccessMode==='pro_isento'?'Pro Isento':'Free (teste)'}</span>}</div></div><h3 className="ep-sub-title">Planos disponíveis</h3><div className="ep-sub-grid">{availablePlans.filter(p=>p.active).sort((a,b)=>a.price_cents-b.price_cents).map(p=><article className="ep-sub-card" key={p.id}><div className="ep-sub-card-info">{p.billing_months===1?<Zap size={22}/>:p.billing_months>=12?<Crown size={22}/>:<Layers size={22}/>}<div><h3>{p.name.replace(/^Plano\s+/i,'')}</h3><p className="ep-sub-duration">{p.billing_months} {p.billing_months===1?'mês':'meses'}</p></div></div><div className="ep-sub-cost"><strong className="ep-sub-price">{brl(p.price_cents/100)}</strong><p className="ep-sub-equivalent">{brl(p.price_cents/100/Math.max(1,p.billing_months))}/mês</p></div><button className="primary" disabled={subscriptionBusy} onClick={()=>void startMercadoPagoCheckout(p.id)}>{subscriptionBusy?'Aguarde...':'Assinar'}</button></article>)}</div>{availablePlans.filter(p=>p.active).length===0&&<p>Nenhum plano disponível.</p>}{subscriptionRequests.some(r=>r.status==='pending')&&<p className="hint">Solicitação antiga pendente de análise.</p>}
<div className="ep-sub-history"><div className="ep-sub-history-head"><button type="button" className="ep-sub-history-toggle" aria-expanded={historyExpanded} onClick={()=>setHistoryExpanded(v=>!v)}><Clock size={18}/><span>Histórico de pagamentos</span><ChevronDown size={18} className={historyExpanded?'expanded':''}/></button>{historyExpanded&&<button className="outline ep-sub-refresh" disabled={paymentHistoryBusy} onClick={()=>void (async()=>{await loadPaymentHistory();await refresh()})()}><RefreshCw size={16}/>{paymentHistoryBusy?'Atualizando...':'Atualizar'}</button>}</div>
{paymentHistoryError&&<p role="alert">{paymentHistoryError}</p>}{paymentStatusNotice&&<p className="ep-payment-status-notice" role="status">{paymentStatusNotice}</p>}
{historyExpanded&&!paymentHistoryBusy&&!paymentHistoryError&&paymentHistory.length===0&&<p className="hint">Nenhum pagamento registrado.</p>}
{historyExpanded&&paymentHistory.length>0&&<div className="ep-sub-history-scroll"><table><thead><tr><th>Data</th><th>Plano</th><th>Valor</th><th>Forma de pagamento</th><th>Status</th></tr></thead><tbody>{paymentHistory.map(h=><React.Fragment key={h.id}><tr><td data-label='Data'>{adminDate(h.created_at)}</td><td data-label='Plano'>{h.plan_name}</td><td data-label='Valor'>{brl(h.amount_cents/100)}</td><td data-label='Forma de pagamento'>{h.payment_method==='pix'?'PIX':h.payment_method==='credit_card'?'Cartão':h.payment_method}</td><td data-label='Status'>{({free_renewal:'Renovação gratuita',approved:'Aprovado',refunded:'Estornado',pending:'Pendente',expired:'Expirado',cancelled:'Cancelado',rejected:'Rejeitado',in_process:'Em processamento',creating:'Em processamento'} as Record<string,string>)[h.status]||h.status}</td></tr>{h.status==='refunded'&&<tr style={{color:'#ef4444'}}><td data-label='Data'>{h.refunded_at?adminDate(h.refunded_at):'—'}</td><td data-label='Plano'>{h.plan_name}</td><td data-label='Valor'>{brl(-h.amount_cents/100)}</td><td data-label='Forma de pagamento'>{h.payment_method==='pix'?'PIX':h.payment_method==='credit_card'?'Cartão':h.payment_method}</td><td data-label='Status'>Reembolso</td></tr>}</React.Fragment>)}</tbody></table></div>}</div></section>}
{clientAreaOpen&&activeClient&&<section className={`panel ep-client-workspace${reportMaintenanceMode?' ep-work-compact':' ep-project-workspace'}`} style={{marginBottom:16}}><button className="ep-work-back" onClick={()=>navigate('Clientes')}><ChevronLeft size={18}/> Voltar aos clientes</button><div className="ep-work-client"><span className="ep-customer-avatar">{activeClient.name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</span><div><h2>{activeClient.name}</h2>{activeClient.phone&&<p>{activeClient.phone}</p>}{activeClient.email&&<p>{activeClient.email}</p>}{activeClient.location&&<p>{activeClient.location}</p>}</div></div><div className="ep-work-tabs">{(reportMaintenanceMode?['Manutenção','Relatórios']:clientAreaTabs.filter(t=>t!=='Manutenção')).map(t=><button key={t} className={tab===t?'primary':'outline'} onClick={()=>navigate(t)}>{reportMaintenanceMode?t:<>{React.createElement(({ 'Tipo de instalação':Building2,Ambientes:Ruler,Dimensionamento:Zap,'Quadro de distribuição':LayoutDashboard,Materiais:ClipboardList,'Orçamento':Calculator,'Relatórios':FileText} as Record<string,typeof Zap>)[t]||FileText,{size:18,'aria-hidden':true})}<span>{({'Tipo de instalação':'Instalação',Dimensionamento:'Circuitos','Quadro de distribuição':'Quadro'} as Record<string,string>)[t]||t}</span></>}</button>)}</div></section>}
{tab==='Manutenção'&&activeClient&&<section className="panel ep-maint-list"><div className="ep-maint-list-heading"><div><h2>Manutenções</h2><p>{(maintenanceByClient[activeClient.id]||[]).length} cadastradas</p></div>{isPro&&<button className="primary" disabled={serviceBusy||!servicesReady} onClick={()=>openMaintenance(activeClient.id)}><Plus size={17}/> Nova manutenção</button>}</div><div className="ep-maint-list-grid ep-maint-unified-grid">{(maintenanceByClient[activeClient.id]||[]).map((m,i)=><MaintenancePanel key={'maintenance-'+activeClientId+'-'+m.id} maintenanceId={m.id} recordNumber={i+1} onSaved={()=>void loadWorkflows()} client={activeClient} userId={session.user.id} hasConflict={(date,time)=>agendaEvents.some(e=>e.date===date&&e.time===time&&(e.kind!=='maintenance'||e.id!==activeClientId||e.maintenanceId!==m.id))} onReport={()=>{setActiveMaintenanceId(m.id);sessionStorage.setItem("ep_maintenance_id",m.id);setReportMaintenanceMode(true);navigate('Relatórios')}}/>)}</div></section>}
<div className={clientAreaOpen&&activeClient&&!reportMaintenanceMode?"ep-project-content":"ep-project-inactive"}>
{tab==='Tipo de instalação'&&activeClient&&<><InstallationSetup settings={installationSettings} onChange={updateInstallation} onSave={()=>void saveInstallation()} saving={installationLoading||installationSaving}/>{installationStatus&&installationStatus.startsWith("Erro")&&<p className="hint" role="alert">{installationStatus}</p>}</>}
{tab==='Dimensionamento'&&activeClient&&<CircuitSizing key={activeClientId} clientId={activeClientId} userId={session.user.id} settings={effectiveInstallation}/>}
{false&&tab==='Alimentador geral'&&activeClient&&(supplyReady?<FeederPanel key={'feeder-'+activeClientId+'-'+supplyRevision} clientId={activeClientId!} userId={session.user.id} settings={effectiveInstallation}/>:<section className="panel" role="alert"><h3>Alimentador aguardando enquadramento</h3><p>{!supplyLoaded?'Atualizando circuitos...':autoSupply.reason||'Não há fornecimento CELESC válido para os circuitos e tensões cadastrados. Revise as cargas e as tensões antes de dimensionar.'}</p></section>)}
{tab==='Quadro de distribuição'&&activeClient&&<><section className="panel ep-supply-overview" aria-label="Fornecimento automático"><h3><Zap size={21}/>Fornecimento sugerido — CELESC</h3><div className="ep-supply-summary"><div><Plug size={20}/><span>Carga instalada</span><strong>{!supplyLoaded?'Calculando...':Number.isFinite(autoSupply.installedKW)?autoSupply.installedKW.toLocaleString('pt-BR',{maximumFractionDigits:2})+' kW':'—'}</strong></div><div><Layers size={20}/><span>Modalidade sugerida</span><strong>{!supplyLoaded?'Calculando...':autoSupply.supply==='single'?'Monofásico':autoSupply.supply==='two'?'Bifásico':autoSupply.supply==='three'?'Trifásico':'Não determinada'}</strong></div><div><BarChart3 size={20}/><span>Categoria indicativa</span><strong>{autoSupply.entry?.category||'—'}</strong></div><div><LayoutDashboard size={20}/><span>Disjuntor do padrão</span><strong>{autoSupply.entry?.breakerIEC?autoSupply.entry.breakerIEC+' A':'—'}</strong></div></div><small className="ep-supply-reference">CELESC N-321.0001 · Referência indicativa</small></section>{supplyLoaded&&!supplyReady&&<section className="ep-supply-alert" role="status"><AlertTriangle size={22}/><div><strong>Fornecimento pendente de enquadramento</strong>{autoSupply.requiresTechnicalReview?<small>Circuito tripolar: confirmar fornecimento trifásico.</small>:<small>Confira cargas e tensões em Instalação.</small>}</div></section>}<DistributionPanel key={activeClientId+'-'+supplyRevision} clientId={activeClientId!} userId={session.user.id} settings={effectiveInstallation}/></>}
{tab==='Ambientes'&&activeClient&&<Environments key={activeClientId} clientId={activeClientId!} userId={session.user.id}/>}
{tab==='Relatórios'&&activeClient&&((supplyReady||reportMaintenanceMode)?<TechnicalReport key={'report-'+activeClientId+'-'+activeMaintenanceId+'-'+supplyRevision+'-'+(reportMaintenanceMode?'maintenance':'project')} client={activeClient} userId={session.user.id} professional={professional} logo={logo} accent={accent} settings={effectiveInstallation} maintenanceMode={reportMaintenanceMode} maintenanceId={activeMaintenanceId}/>:<section className="panel" role="alert">Relatório técnico bloqueado: fornecimento automático não validado. {autoSupply.reason}</section>)}
{tab==='Infraestrutura'&&activeClient&&<ProjectInfrastructure key={'infra-'+activeClientId} clientId={activeClientId!} userId={session.user.id}/>}
{tab==='Materiais'&&activeClient&&<div className="ep-material-budget-layout"><MaterialsPanel key={'materials-'+activeClientId} clientId={activeClientId!} userId={session.user.id} localBudget={budgetItems} client={activeClient} professional={professional} logo={logo} accent={accent} settings={effectiveInstallation}/></div>}
{tab==='Orçamento'&&activeClient&&<BudgetsPanel key={'budget-'+activeClientId} clientId={activeClientId!} userId={session.user.id} localBudget={budgetItems} client={activeClient} professional={professional} logo={logo} accent={accent}/>}
</div>
{workflowClient&&<div className="ep-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!workflowBusy)setWorkflowClient(null)}}>
 <section className="ep-workflow-dialog" role="dialog" aria-modal="true" aria-label="Situação do cliente">
 <div className="ep-workflow-head"><div><h2>Situação do cliente</h2><p>{workflowClient.name}</p></div><button className="outline" onClick={()=>setWorkflowClient(null)} disabled={workflowBusy} aria-label="Fechar"><X size={18}/></button></div>
 <label>Andamento<select value={workflowStatus} disabled={workflowBusy} onChange={e=>setWorkflowStatus(e.target.value as WorkStatus)}><option value="awaiting">Aguardando aprovação</option><option value="approved">Aprovado</option><option value="in_progress">Em execução</option><option value="awaiting_payment">Aguardando pagamento</option><option value="finished">Finalizado</option><option value="cancelled">Cancelado</option></select></label>{["approved","in_progress"].includes(workflowStatus)&&<label>Data prevista de início<input type="date" required value={workflowStart} onChange={e=>setWorkflowStart(e.target.value)}/></label>}{["approved","in_progress"].includes(workflowStatus)&&<label>Horário de execução<input type="time" required value={workflowTime} onChange={e=>setWorkflowTime(e.target.value)}/></label>}
 {['approved','in_progress','awaiting_payment','finished'].includes(workflowStatus)&&<><label>Orçamento selecionado<select value={workflowBudget} disabled={workflowBusy||workflowLoading} onChange={e=>setWorkflowBudget(e.target.value)}><option value="">Selecione o orçamento</option>{workflowChoices.map(b=><option key={b.id} value={b.id}>{b.title} — {brl(b.amount)}</option>)}</select></label><p className="hint">Confirme os itens comercializados ao salvar. Somente o total selecionado será registrado como ganho.</p></>}
 {['approved','in_progress','awaiting_payment','finished'].includes(workflows.find(w=>w.client_id===workflowClient.id)?.status||'')&&workflowChoices.some(b=>b.id===workflowBudget)&&<ReceiptPanel owner={session.user.id} client={workflowClient.id} keyId="project" total={workflows.find(w=>w.client_id===workflowClient.id&&w.status==='awaiting_payment')?.amount??workflowChoices.find(b=>b.id===workflowBudget)!.amount} finalAmount={workflows.find(w=>w.client_id===workflowClient.id&&w.status==='finished')?.amount||0} onSaved={async()=>{const saved=workflows.find(w=>w.client_id===workflowClient.id);if(saved?.status==='awaiting_payment'){const paid=receiptTotal(await fetchReceipts(session.user.id,workflowClient.id,'project'));if(saved.amount>0&&Math.round(paid*100)>=Math.round(saved.amount*100)){const result=await supabase.from('eletripro_client_workflow').update({status:'finished',amount:0,completed_at:new Date().toISOString()}).eq('owner_id',session.user.id).eq('client_id',workflowClient.id).eq('status','awaiting_payment');if(result.error)throw result.error;setWorkflowStatus('finished');}}await loadWorkflows();}}/>}
 <div className="ep-summary-actions"><button className="primary" disabled={workflowBusy||workflowLoading} onClick={()=>void saveWorkflow()}>{workflowBusy?'Salvando...':'Salvar'}</button><button className="outline" disabled={workflowBusy} onClick={()=>setWorkflowClient(null)}>Fechar</button></div>
 </section></div>}
 {workflowRevenue&&workflowClient&&<RevenueDialog values={workflowRevenue} busy={workflowBusy} onCancel={()=>setWorkflowRevenue(null)} onConfirm={amount=>void saveWorkflow(amount)}/>}
 {showEarnings&&<div className="ep-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setShowEarnings(false)}}>
 <section className="ep-workflow-dialog" role="dialog" aria-modal="true" aria-label="Ganhos por mês"><div className="ep-workflow-head"><h2>Ganhos por mês</h2><button className="outline" onClick={()=>setShowEarnings(false)} aria-label="Fechar"><X size={18}/></button></div>
 {monthlyEarnings.length?monthlyEarnings.map(([month,total])=><div className="ep-month-row" key={month}><span>{monthLabel(month+'-01')}</span><strong>{brl(total)}</strong></div>):<p>Nenhum recebimento registrado.</p>}
 <div className="ep-total-highlight"><span>Total acumulado</span><strong>{brl(earningsTotal)}</strong></div><button className="outline" onClick={()=>setShowEarnings(false)}>Fechar</button></section></div>}
 {!['Financeiro','Painel','Agenda','Clientes','Personalização','Meu Perfil','Assinatura','Tipo de instalação','Dimensionamento','Ambientes','Quadro de distribuição','Infraestrutura','Materiais','Orçamento','Relatórios','Gestão de contas','Indicadores administrativos','Configurações administrativas','Programa de indicação','Indique e Ganhe','Banco de Dados Elétricos','Manutenção','Ajuda e suporte','Atendimentos'].includes(tab)&&<section className="panel empty"><div className="feature-icon">{React.createElement(title(tab),{size:30})}</div><h2>{tab}</h2><p>Módulo em desenvolvimento. Os cálculos elétricos serão liberados somente após validação técnica dos critérios aplicáveis da NBR 5410.</p>{tab==='Dimensionamento'&&<span className="plan-chip">Acesso Free limitado</span>}</section>}
</main><footer>AjudaElétrica · Interface v0.7.37 · Dados de demonstração identificados</footer></div></div>}
createRoot(document.getElementById('root')!).render(<App/>);
