import React,{useEffect,useRef,useState} from 'react';
import {supabase} from './supabase';
import {useReferralQuote,previewAmount,installmentLimit} from './ReferralQuote';
import {CreditCard, ShieldCheck, LockKeyhole, CheckCircle2, Crown, X, Copy} from 'lucide-react';

type Plan={id:string;name:string;price_cents:number;billing_months:number};
type Result={request_key?:string;expires_at?:string;max_installments?:number;original_cents?:number;discount_percent?:number;amount_cents?:number;reservation_status?:string;local_status?:string;intent_id?:string;order_id?:string;payment_id?:string;status?:string;order_status?:string;payment_status?:string;applied?:boolean;subscription_expires_at?:string;pix?:{qr_code?:string|null;qr_code_base64?:string|null;ticket_url?:string|null}|null;error?:string;retryable?:boolean};
type Props={referralTest?:boolean;plan:Plan;userId:string;isAdmin:boolean;onClose:()=>void;onActivated:()=>Promise<void>};
const money=(n:number)=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
// O backend autoriza cada cobrança; a configuração do frontend controla apenas a interface.
const configuredEnvironment=import.meta.env.VITE_ELETRIPRO_PAYMENT_ENV;
const paymentEnvironment=configuredEnvironment==='commercial'?'commercial':configuredEnvironment==='pilot'?'pilot':'test';
const isCommercial=paymentEnvironment==='commercial';
const isPilot=paymentEnvironment==='pilot';
const pilotUsers=String(import.meta.env.VITE_ELETRIPRO_PILOT_USER_IDS||'').split(',').map(x=>x.trim());
const pilotPlan=String(import.meta.env.VITE_ELETRIPRO_PILOT_PLAN_ID||'');
const pilotPrice=Number(import.meta.env.VITE_ELETRIPRO_PILOT_PRICE_CENTS);
// Chave publicável apenas; nunca inserir access token de produção no frontend.
const publicKey=String(import.meta.env.VITE_MERCADOPAGO_PROD_PUBLIC_KEY || "").trim();

function PixSymbol(){return <img className="ep-pay-icon ep-pix-brand" src="/pix-logo.png" alt="" aria-hidden="true"/>}
// A chave de idempotência pertence a uma tentativa com preço e prazo definidos.
// Alterar o preço do plano nunca deve reutilizar a chave de uma cobrança anterior.
function keyFor(userId:string,planId:string,method:string,priceCents:number,billingMonths:number){return `eletripro-orders-${isCommercial?"commercial":paymentEnvironment}-checkout-v4:${userId}:${planId}:${method}:${priceCents}:${billingMonths}`}
// Preserve both deployed PIX namespaces; never silently merge competing attempts.
function recoverPixKey(storageKey:string){
 if(!isCommercial||!storageKey.includes(':pix:'))return storageKey;
 const legacy=storageKey.replace('eletripro-orders-commercial-','eletripro-orders-pilot-');
 const currentExists=Boolean(sessionStorage.getItem(storageKey)||sessionStorage.getItem(storageKey+':intent'));
 const legacyExists=Boolean(sessionStorage.getItem(legacy)||sessionStorage.getItem(legacy+':intent'));
 return legacyExists&&!currentExists?legacy:storageKey;
}
function getKey(storageKey:string){let key=sessionStorage.getItem(storageKey);if(!key){key=crypto.randomUUID();sessionStorage.setItem(storageKey,key)}return key}
function clearKey(storageKey:string){sessionStorage.removeItem(storageKey)}
async function invoke(name:string,body:Record<string,unknown>):Promise<Result>{
 if(!supabase)throw new Error('Supabase indisponível');
 if(name==='eletripro-payment-orders'||name==='eletripro-payment-status-orders'){if((!isPilot&&!isCommercial)||(name==='eletripro-payment-orders'&&body.payment_method!=='pix'&&!(isCommercial&&body.payment_method==='credit_card'&&['prepare','cancel'].includes(String(body.action)))))throw new Error('Operação fora do piloto');}
 else if(isCommercial||(name!=='eletripro-payment-orders-test'&&name!=='eletripro-payment-status-orders-test'))throw new Error('Função indisponível na homologação');
 if(name==='eletripro-payment-orders-test'&&!(body.action==='card_prepare'||body.action==='card_cancel'||(body.action==='card_confirm'&&body.amount_cents===0&&body.use_referral===true)))throw new Error('Cobranças bloqueadas na homologação');
 const {data,error}=await supabase.functions.invoke(name,{body});
 if(error){const response=(error as any).context as Response|undefined;let details:any=null;try{details=await response?.json()}catch{};const failure=new Error(details?.error||error.message||'Falha na comunicação') as Error & {paymentStatus?:string;intentId?:string};failure.paymentStatus=details?.status||details?.existing_status;failure.intentId=details?.intent_id;throw failure}
 if(data?.error)throw new Error(data.error);
 return data as Result;
}
let mpScript:Promise<void>|null=null;
function loadMpScript(){if(mpScript)return mpScript;mpScript=new Promise<void>((resolve,reject)=>{if((window as any).MercadoPago){resolve();return}const script=document.createElement('script');script.src='https://sdk.mercadopago.com/js/v2';script.onload=()=>resolve();script.onerror=()=>{mpScript=null;reject(new Error('Não foi possível carregar o SDK do Mercado Pago'))};document.head.appendChild(script)});return mpScript}
// Homologação: campos hospedados pelo SDK; nenhum token ou pagamento é enviado.
function CommercialCardFields({amountCents,maxInstallments}:{amountCents:number;maxInstallments:number}){
 const [options,setOptions]=useState<{n:number;total:number}[]>([]);
 const [selected,setSelected]=useState(0);
 const [notice,setNotice]=useState('Informe o número do cartão para consultar as condições.');
 useEffect(()=>{
  let alive=true,seq=0;const fields:any[]=[];
  if(!publicKey){setNotice('Configure a chave pública de produção do Mercado Pago.');return;}
  void loadMpScript().then(()=>{
   if(!alive)return;
   const mp=new (window as any).MercadoPago(publicKey,{locale:'pt-BR'});
   const number=mp.fields.create('cardNumber',{placeholder:'Número do cartão'});fields.push(number);number.mount('ep-commercial-number');
   const expiry=mp.fields.create('expirationDate',{placeholder:'MM/AA'});fields.push(expiry);expiry.mount('ep-commercial-expiry');
   const cvv=mp.fields.create('securityCode',{placeholder:'CVV'});fields.push(cvv);cvv.mount('ep-commercial-cvv');
   number.on('binChange',async({bin}:any)=>{
    if(!alive)return;const current=++seq;setOptions([]);setSelected(0);
    if(!/^\d{6,8}$/.test(String(bin||''))){setNotice('Informe o número do cartão.');return;}
    setNotice('Consultando parcelas no Mercado Pago…');
    try{
     const methods=await mp.getPaymentMethods({bin});
     const credit=(methods?.results||[]).filter((m:any)=>m.payment_type_id==='credit_card');
     if(credit.length!==1)throw new Error('Bandeira de crédito não identificada de forma única.');
     const rows=await mp.getInstallments({amount:(amountCents/100).toFixed(2),bin,paymentTypeId:'credit_card'});
     if(!alive||current!==seq)return;
     const matching=(Array.isArray(rows)?rows:[]).filter((r:any)=>r.payment_method_id===credit[0].id);
     const valid=(matching.length===1?matching[0].payer_costs||[]:[]).filter((r:any)=>Number.isInteger(r.installments)&&r.installments>=1&&r.installments<=maxInstallments&&r.installment_rate!=null&&Number(r.installment_rate)===0&&r.total_amount!=null&&Math.round(Number(r.total_amount)*100)===amountCents).map((r:any)=>({n:r.installments,total:amountCents}));
     setOptions(valid);setSelected(valid[0]?.n||0);setNotice(valid.length?'Condições sem juros retornadas pelo Mercado Pago.':'Nenhuma condição sem juros confirmada para este cartão.');
    }catch{if(alive&&current===seq)setNotice('Não foi possível confirmar as parcelas sem juros.');}
   });
  }).catch(()=>{if(alive)setNotice('Não foi possível carregar os campos seguros.');});
  return()=>{alive=false;seq++;for(const field of fields){try{field.unmount()}catch{}}};
 },[amountCents,maxInstallments]);
 return <div className="ep-checkout-content"><label>Número do cartão<div id="ep-commercial-number" className="ep-mp-field"/></label><div className="ep-checkout-two"><label>Validade<div id="ep-commercial-expiry" className="ep-mp-field"/></label><label>CVV<div id="ep-commercial-cvv" className="ep-mp-field"/></label></div><label>Nome do titular<input autoComplete="off" placeholder="Nome impresso no cartão"/></label><label>CPF<input autoComplete="off" inputMode="numeric" placeholder="CPF do titular"/></label><label>Parcelas sem juros<select disabled={!options.length} value={selected} onChange={e=>setSelected(Number(e.target.value))}>{!options.length&&<option value={0}>Aguardando consulta</option>}{options.map(o=><option key={o.n} value={o.n}>{o.n}x — total {money(o.total/100)}</option>)}</select></label><p role="status">{notice}</p>{selected>0&&<p>{selected}x de aproximadamente {money(amountCents/selected/100)} — total {money(amountCents/100)}</p>}<small>Homologação: não há envio de pagamento. Não informe validade, CVV ou CPF reais nesta etapa.</small></div>;
}
export default function IntegratedCheckout({plan,userId,isAdmin,onClose,onActivated,referralTest:requestedReferralTest=false}:Props){
 const referralTest=!isCommercial&&requestedReferralTest;
 const quote=useReferralQuote(userId,true);
 const [previewInstallments,setPreviewInstallments]=useState(1);
 const [showCardPreview,setShowCardPreview]=useState(false);
 const estimatedCents=quote===null?null:previewAmount(plan.price_cents,quote);
 const [prepared,setPrepared]=useState<Result|null>(null);
 const preparationStorageKey=`${isCommercial?"commercial-card":"referral-sandbox"}:${keyFor(userId,plan.id,'credit_card',plan.price_cents,plan.billing_months)}:prepare`;
 const [reservationKey,setReservationKey]=useState<string|null>(()=>(referralTest||isCommercial)?sessionStorage.getItem(preparationStorageKey):null);
 const previewCents=prepared?.amount_cents??estimatedCents;
 const maxInstallments=prepared?.max_installments??installmentLimit(plan.price_cents,previewCents??0);
 const [method,setMethod]=useState<'pix'|'credit_card'>(()=>reservationKey?'credit_card':'pix');
 const[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[result,setResult]=useState<Result|null>(null);
 const[cardReady,setCardReady]=useState(false);const formRef=useRef<any>(null);const activeRef=useRef(true);const submittingRef=useRef(false);
 const canUsePaymentEnvironment=isCommercial||(isPilot&&pilotUsers.length===2&&new Set(pilotUsers).size===2&&pilotUsers.includes(userId)&&plan.id===pilotPlan&&Number.isInteger(pilotPrice)&&pilotPrice>0&&plan.price_cents===pilotPrice);
 const isProduction=canUsePaymentEnvironment;
 const createFunction=isProduction?'eletripro-payment-orders':'eletripro-payment-orders-test';
 const statusFunction=isProduction?'eletripro-payment-status-orders':'eletripro-payment-status-orders-test';
 const storageKey=recoverPixKey((referralTest?"referral-sandbox:":"")+keyFor(userId,plan.id,method,plan.price_cents,plan.billing_months));
 useEffect(()=>{activeRef.current=true;return()=>{activeRef.current=false}},[]);
 useEffect(()=>{setResult(null);setMessage('');setCardReady(false);let cancelled=false;
  if(referralTest||method!=='credit_card'||!canUsePaymentEnvironment||isCommercial)return;
  if(!publicKey){setMessage('A chave pública do Mercado Pago ainda não foi configurada.');return}
  void loadMpScript().then(()=>{
   if(cancelled)return;
   const MP=(window as any).MercadoPago;
   const mp=new MP(publicKey,{locale:'pt-BR'});
   formRef.current=mp.cardForm({amount:(plan.price_cents/100).toFixed(2),iframe:true,form:{id:'ep-card-form',cardNumber:{id:'ep-card-number',placeholder:'Número do cartão'},expirationDate:{id:'ep-card-expiry',placeholder:'MM/AA'},securityCode:{id:'ep-card-cvv',placeholder:'CVV'},cardholderName:{id:'ep-card-holder',placeholder:'Nome impresso no cartão'},issuer:{id:'ep-card-issuer',placeholder:'Banco emissor'},installments:{id:'ep-card-installments',placeholder:'Parcelas'},identificationType:{id:'ep-card-id-type',placeholder:'Tipo de documento'},identificationNumber:{id:'ep-card-id-number',placeholder:'Número do documento'},cardholderEmail:{id:'ep-card-email',placeholder:'E-mail'}} ,callbacks:{onFormMounted:(error:any)=>{if(error){setMessage('Erro ao carregar campos seguros do cartão.');return}setCardReady(true)},onSubmit:()=>{}}});
  }).catch(e=>{if(!cancelled)setMessage(e.message)});
  return()=>{cancelled=true;try{formRef.current?.unmount?.()}catch{}formRef.current=null};
 },[method,plan.id,plan.price_cents,canUsePaymentEnvironment,referralTest]);
 async function checkStatus(intentId:string){try{const status=await invoke(statusFunction,{intent_id:intentId});if(!activeRef.current)return;const normalized=String(status.status||'').toLowerCase();const normalizedDetail=String(status.order_status||status.payment_status||'').toLowerCase();const terminal=normalized==='canceled'&&normalizedDetail==='expired'?'expired':normalized; // Production status is the authenticated persisted intent status returned by the server.
if(status.applied&&normalized!=='refunded'){setResult(old=>({...old,...status,pix:old?.pix}));clearKey(storageKey);sessionStorage.removeItem(`${storageKey}:intent`);setMessage('Pagamento confirmado! Assinatura Pro ativada.');await onActivated();return}if(['expired','cancelled','canceled','rejected','refunded'].includes(terminal)){if(referralTest&&!isProduction&&status.reservation_status!=='released'&&status.local_status!=='refunded'&&terminal!=='refunded'){setResult(old=>({...old,...status,pix:old?.pix}));setMessage('Aguardando conciliação e liberação do desconto pelo servidor.');return;}clearKey(storageKey);sessionStorage.removeItem(`${storageKey}:intent`);setResult(null);const label=terminal==='expired'?'PIX expirado':terminal==='refunded'?'Pagamento estornado':'Tentativa encerrada';setMessage(`${label}. Você já pode iniciar uma nova tentativa com uma nova chave de segurança.`);return}setResult(old=>({...old,...status,pix:status.pix===undefined?old?.pix:status.pix}));setMessage(normalized==='rejected'?'Pagamento recusado. Verifique os dados antes de tentar novamente.':status.pix?.qr_code?'':'Aguardando pagamento.')}catch(e){setMessage(e instanceof Error?e.message:String(e))}}
  useEffect(()=>{if(isProduction||(referralTest&&isAdmin)){const id=sessionStorage.getItem(`${storageKey}:intent`);if(id)setResult({intent_id:id,status:'pending'});}},[storageKey,isAdmin,method]);
 useEffect(()=>{if(!result?.intent_id||result.applied||!['pending','in_process'].includes(result.status||''))return;const id=result.intent_id;const timer=window.setInterval(()=>{void checkStatus(id)},10000);return()=>clearInterval(timer)},[result?.intent_id,result?.status,result?.applied,method]);
 async function prepareReferralCard(){
  if((!referralTest&&!isCommercial)||submittingRef.current)return;
  submittingRef.current=true;setBusy(true);setMessage('');
  const key=reservationKey??getKey(preparationStorageKey);setReservationKey(key);
  try{const r=await invoke(createFunction,{action:isCommercial?'prepare':'card_prepare',plan_id:plan.id,request_key:key,...(isCommercial?{payment_method:'credit_card'}:{})});
   if(r.request_key!==key||r.status!=='prepared'||!Number.isInteger(r.amount_cents)||r.amount_cents!<0||r.original_cents!==plan.price_cents||r.max_installments!==installmentLimit(r.original_cents,r.amount_cents!)||!r.expires_at||Date.parse(r.expires_at)<=Date.now())throw new Error('Reserva indisponível ou divergente. Cancele antes de tentar novamente.');
   setPrepared(r);setPreviewInstallments(1);
  }catch(e){setMessage(e instanceof Error?e.message:String(e))}finally{submittingRef.current=false;setBusy(false)}
 }
 useEffect(()=>{
  if((referralTest||isCommercial)&&reservationKey&&method==='credit_card')void prepareReferralCard();
 },[preparationStorageKey]);
 useEffect(()=>{
  if(!prepared?.expires_at)return;
  const timer=window.setTimeout(()=>{setPrepared(null);setMessage('Reserva expirada. Cancele ou consulte novamente antes de continuar.');},Math.max(0,Date.parse(prepared.expires_at)-Date.now()));
  return()=>window.clearTimeout(timer);
 },[prepared?.expires_at]);
 async function cancelReferralCard(){
  if(!reservationKey||submittingRef.current)return false;
  if(sessionStorage.getItem(preparationStorageKey+':free-confirm')===reservationKey){setMessage('Confirmação gratuita pendente. Consulte novamente antes de cancelar.');return false;}
  submittingRef.current=true;setBusy(true);
  try{const r=await invoke(createFunction,{action:isCommercial?'cancel':'card_cancel',request_key:reservationKey,...(isCommercial?{plan_id:plan.id,payment_method:'credit_card'}:{})});
   if(!['cancelled','expired'].includes(r.status||''))throw new Error('Reserva não liberada. Consulte o status.');
   clearKey(preparationStorageKey);setReservationKey(null);setPrepared(null);setMessage('Reserva liberada.');return true;
  }catch(e){setMessage(e instanceof Error?e.message:String(e));return false}finally{submittingRef.current=false;setBusy(false)}
 }
 async function confirmFreeRenewal(){
  if(!referralTest||!reservationKey||submittingRef.current)return;
  const pendingKey=preparationStorageKey+':free-confirm';
  const retry=sessionStorage.getItem(pendingKey)===reservationKey;
  if(!retry&&(prepared?.status!=='prepared'||prepared.amount_cents!==0||!prepared.expires_at||Date.parse(prepared.expires_at)<=Date.now()))return;
  submittingRef.current=true;setBusy(true);setMessage('');
  try{
   sessionStorage.setItem(pendingKey,reservationKey);
   const r=await invoke(createFunction,{action:'card_confirm',plan_id:plan.id,request_key:reservationKey,payment_method:'credit_card',use_referral:true,amount_cents:0});
   if(r.status!=='free_confirmed'||r.applied!==true||r.amount_cents!==0)throw new Error('Confirmação não reconhecida. Consulte novamente usando a mesma reserva.');
   setResult(r);clearKey(preparationStorageKey);clearKey(pendingKey);setReservationKey(null);setPrepared(null);
   try{await onActivated()}catch{setMessage('Renovação confirmada. Atualize a página para consultar a validade.');}
  }catch(e){setMessage((e instanceof Error?e.message:String(e))+' Confirme novamente com a mesma chave ou consulte o suporte.');}
  finally{submittingRef.current=false;setBusy(false)}
 }
 async function closeCheckout(){if(submittingRef.current)return;if(reservationKey&&!(await cancelReferralCard()))return;onClose()}
 async function createPix(){
  if(submittingRef.current||reservationKey)return;
  if(isCommercial){const other=storageKey.includes('orders-commercial-')?storageKey.replace('orders-commercial-','orders-pilot-'):storageKey.replace('orders-pilot-','orders-commercial-');if(sessionStorage.getItem(other)||sessionStorage.getItem(other+':intent')){setMessage('Existem tentativas PIX em duas versões do checkout. Consulte o histórico ou suporte antes de gerar outra cobrança.');return;}}
  if(!canUsePaymentEnvironment){setMessage(isPilot?'Checkout piloto disponível somente para a conta autorizada.':'PIX de homologação disponível somente para administrador.');return}
  if(result?.intent_id){submittingRef.current=true;setBusy(true);try{await checkStatus(result.intent_id)}finally{submittingRef.current=false;setBusy(false)}return}
  submittingRef.current=true;setBusy(true);setMessage(isProduction?'Solicitando PIX ao Mercado Pago...':'Gerando PIX de homologação com o valor atual do plano...');
  try{
   const r=await invoke(createFunction,{plan_id:plan.id,payment_method:'pix',request_key:getKey(storageKey),...(referralTest?{use_referral:true}:{})});
   setResult(r);
   if(r.intent_id)sessionStorage.setItem(`${storageKey}:intent`,r.intent_id);
   if(r.applied){clearKey(storageKey);sessionStorage.removeItem(`${storageKey}:intent`);await onActivated();setMessage('Assinatura já ativada.')}else setMessage(r.pix?.qr_code?(isProduction?'':'PIX de teste gerado. Não pague com dinheiro real.'):'Order registrada. Consulte o status; se não houver QR Code, confira a resposta da função.');
  }catch(e){
   const failure=e as Error & {paymentStatus?:string;intentId?:string};
   if(failure.intentId){
    // Falha de criação pode ter gerado uma Order: preservar a intent para consulta,
    // nunca reenviar a cobrança com outra chave sem verificar o status.
    sessionStorage.setItem(`${storageKey}:intent`,failure.intentId);
    setResult({intent_id:failure.intentId,status:failure.paymentStatus||'creating'});
    setMessage((failure.message||'Falha ao criar cobrança')+' Consulte a tentativa existente para verificar o status antes de gerar outro PIX.');
   }else{
    setMessage((e instanceof Error?e.message:String(e))+' Não gere outra cobrança antes de verificar o histórico.');
   }
  }
  finally{submittingRef.current=false;setBusy(false)}
 }
 async function createCard(event:React.FormEvent){event.preventDefault();if(isProduction||!canUsePaymentEnvironment||referralTest||submittingRef.current)return;if(result?.intent_id){await checkStatus(result.intent_id);return}if(!formRef.current||!cardReady){setMessage('Aguarde os campos seguros do cartão.');return}submittingRef.current=true;setBusy(true);setMessage('Validando os dados do cartão...');try{const values=formRef.current.getCardFormData();const installments=Number(values.installments);if(!Number.isInteger(installments)||installments<1||installments>(installmentLimit(plan.price_cents,estimatedCents??plan.price_cents)))throw new Error('Selecione uma opção válida de parcelas.');if(plan.price_cents<=10000&&installments!==1)throw new Error('Planos de até R$ 100,00 devem ser pagos em parcela única.');if(!String(values.paymentMethodId||'').trim())throw new Error('Aguarde a identificação da bandeira do cartão.');if(!String(values.identificationType||'').trim()||!String(values.identificationNumber||'').trim())throw new Error('Informe o documento do titular.');if(!values.token)throw new Error('Não foi possível tokenizar o cartão. Verifique os dados.');if(!canUsePaymentEnvironment)throw new Error(isPilot?'Checkout piloto disponível somente para a conta autorizada.':'Cartão em homologação: acesso exclusivo do administrador.');const r=await invoke(createFunction,{plan_id:plan.id,payment_method:'credit_card',request_key:getKey(storageKey),card:{token:values.token,payment_method_id:values.paymentMethodId,issuer_id:values.issuerId,installments,identification:{type:values.identificationType,number:values.identificationNumber}}});setResult(r);if(r.intent_id)sessionStorage.setItem(`${storageKey}:intent`,r.intent_id);if(r.applied){clearKey(storageKey);await onActivated();setMessage('Pagamento aprovado! Assinatura ativada.')}else setMessage(isProduction?'Order de cartão registrada. Consulte o status antes de outra tentativa.':'Order de cartão registrada em homologação. Consulte o status antes de outra tentativa.')}catch(e){const failure=e as Error & {paymentStatus?:string;intentId?:string};if(failure.paymentStatus==='rejected' && failure.intentId){clearKey(storageKey);sessionStorage.removeItem(`${storageKey}:intent`);setResult(null);setMessage('A tentativa anterior foi rejeitada e encerrada. Uma nova chave será usada. Confira os dados e clique novamente em Pagar com cartão para criar uma nova tentativa.')}else{setMessage((e instanceof Error?e.message:String(e))+' Se houve falha de rede, consulte o pagamento antes de tentar novamente.')}}finally{submittingRef.current=false;setBusy(false)}}
 if(result?.applied && result.status!=='refunded') return <div className="ep-checkout-backdrop"><section className="ep-checkout-modal" role="dialog" aria-modal="true" aria-label="Pagamento aprovado" style={{position:'relative'}}><button className="outline" aria-label="Fechar" onClick={onClose} style={{position:'absolute',top:16,right:16}}><X size={20}/></button><div role="status" style={{minHeight:240,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',textAlign:'center',gap:12,padding:'48px 12px'}}><h2 style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,fontSize:18,margin:0}}><CheckCircle2 size={28} color="#22c55e"/>{result.amount_cents===0?'RENOVAÇÃO GRATUITA CONFIRMADA':'PAGAMENTO APROVADO'}</h2><p style={{margin:0}}>Plano válido até: {result.subscription_expires_at&&!Number.isNaN(Date.parse(result.subscription_expires_at))?new Date(result.subscription_expires_at).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'}):'consulte sua assinatura'}</p></div></section></div>;
 const commercialCard=<div className="ep-checkout-content"><p>Cartão de crédito — homologação segura.</p>{!prepared&&<button type="button" className="outline" disabled={busy} onClick={()=>void prepareReferralCard()}>Consultar e reservar valor</button>}{reservationKey&&<button type="button" className="outline" disabled={busy} onClick={()=>void cancelReferralCard()}>Cancelar reserva</button>}{prepared&&<><p>Valor reservado: <strong>{money(prepared.amount_cents!/100)}</strong></p>{prepared.amount_cents!>0?<CommercialCardFields amountCents={prepared.amount_cents!} maxInstallments={maxInstallments}/>:<p>Valor integralmente coberto pelo desconto.</p>}</>}<button type="button" className="primary" disabled>Pagamento aguardando homologação</button></div>;
 const cardPreview=<div className="ep-checkout-content" style={{display:'grid',gap:12,border:'1px solid var(--border, #454950)',borderRadius:12,padding:14}}><div className="ep-pay-heading"><CreditCard size={24}/><div><strong>Cartão de crédito</strong><p>Cartão em homologação</p></div></div><fieldset disabled style={{border:0,padding:0,margin:0,display:'grid',gap:10,minWidth:0}}><label>Número do cartão<input placeholder="0000 0000 0000 0000"/></label><div className="ep-checkout-two"><label>Validade<input placeholder="MM/AA"/></label><label>CVV<input placeholder="•••"/></label></div><label>Nome impresso no cartão<input placeholder="Nome completo"/></label><label>CPF<input placeholder="000.000.000-00"/></label><label>E-mail<input placeholder="E-mail"/></label></fieldset><label>Parcelamento<select value={Math.min(previewInstallments,installmentLimit(plan.price_cents,estimatedCents??plan.price_cents))} onChange={e=>setPreviewInstallments(Number(e.target.value))}>{Array.from({length:installmentLimit(plan.price_cents,estimatedCents??plan.price_cents)},(_,i)=>i+1).map(n=><option key={n} value={n}>{n}x de {money(Math.floor((estimatedCents??plan.price_cents)/n)/100)}{(estimatedCents??plan.price_cents)%n?' (ajuste na última parcela)':''}</option>)}</select></label><small>Simulação de parcelas sem acréscimo. Condições do Mercado Pago ainda em validação. Não informe dados reais nesta prévia.</small><button type="button" className="primary" disabled>Pagamento com cartão indisponível</button></div>;
 if(isProduction)return <div className="ep-checkout-backdrop"><section className="ep-checkout-modal" role="dialog" aria-modal="true" aria-label="Assinatura" style={{maxHeight:"calc(100dvh - 24px)",overflowY:"auto",overscrollBehavior:"contain"}}><header className="ep-checkout-head"><div className="ep-pay-heading"><Crown size={25}/><div><h2>Assinar {plan.name}</h2><p>{plan.billing_months} {plan.billing_months===1?'mês':'meses'}</p></div></div><button className="outline" disabled={busy} onClick={()=>void closeCheckout()} aria-label="Fechar"><X size={20}/></button></header><div className="ep-checkout-content" style={{display:'grid',gap:12}}><div style={{border:'1px solid var(--border, #454950)',borderRadius:12,padding:14,display:'grid',gap:8}}><div style={{display:'flex',justifyContent:'space-between'}}><span>Valor do plano</span><strong>{money(plan.price_cents/100)}</strong></div>{quote!==null&&<div style={{display:'flex',justifyContent:'space-between'}}><span>Desconto ({quote}%)</span><strong style={{color:'#22c55e'}}>− {money((plan.price_cents-estimatedCents!)/100)}</strong></div>}<div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><span>Valor a pagar</span><strong style={{fontSize:24}}>{estimatedCents===null?'Consultando…':money((result?.amount_cents??estimatedCents)/100)}</strong></div></div>{result?.intent_id?<>{result.pix?.qr_code_base64&&<img className="ep-pix-image" alt="QR Code PIX" src={'data:image/png;base64,'+result.pix.qr_code_base64}/>}{result.pix?.qr_code&&<><textarea readOnly rows={3} value={result.pix.qr_code}/><button className="outline" onClick={async()=>{try{await navigator.clipboard.writeText(result.pix!.qr_code!);setMessage('Código PIX copiado.')}catch{setMessage('Copie o código manualmente.')}}}><Copy size={16}/> Copiar código PIX</button></>}<button className="primary" disabled={busy} onClick={()=>void createPix()}>Consultar pagamento anterior</button></>:estimatedCents===0?<><p style={{color:'#22c55e'}}>Nenhum pagamento será necessário.</p><button className="primary" disabled={busy} onClick={()=>void createPix()}>{busy?'Confirmando…':'Confirmar assinatura gratuita'}</button></>:<><div className="ep-checkout-tabs"><button className={!(showCardPreview||reservationKey)?"selected":""} type="button" disabled={busy||Boolean(reservationKey)} onClick={()=>setShowCardPreview(false)}><PixSymbol/> PIX</button><button type="button" className={showCardPreview||reservationKey?"selected":""} aria-expanded={showCardPreview||Boolean(reservationKey)} disabled={busy} onClick={()=>setShowCardPreview(true)}><CreditCard size={19}/> {isCommercial?"Cartão de crédito":"Prévia cartão"}</button></div>{(showCardPreview||Boolean(reservationKey))?(isCommercial?commercialCard:cardPreview):<><button className="primary" disabled={busy||estimatedCents===null} onClick={()=>void createPix()}>{busy?'Aguarde…':'Gerar PIX'}</button></>}</>}{message&&<p role="status">{message}</p>}</div></section></div>;
 if(isPilot||!referralTest)return <div className="ep-checkout-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="ep-checkout-modal" role="dialog" aria-modal="true" aria-label="Simulação de pagamento"><header className="ep-checkout-head"><div className="ep-pay-heading"><Crown size={25}/><div><h2>Assinar {plan.name}</h2><p>{plan.billing_months} {plan.billing_months===1?'mês':'meses'}</p><strong className="ep-pay-price">{money(plan.price_cents/100)}</strong></div></div><button type="button" className="outline" onClick={onClose} aria-label="Fechar"><X size={20}/></button></header><div className="ep-checkout-content"><p>Homologação — somente simulação, sem cobrança ou renovação.</p>{quote===null?<p>Consultando saldo de desconto. Se indisponível, reabra a janela.</p>:<><p>Desconto disponível: {quote.toLocaleString('pt-BR')}%</p><p>Valor final estimado: <strong>{money(estimatedCents!/100)}</strong></p></>}</div><div className="ep-checkout-tabs"><button type="button" className={method==='pix'?'selected':''} onClick={()=>setShowCardPreview(false)}><PixSymbol/> PIX</button><button type="button" aria-expanded={showCardPreview} className={showCardPreview?'selected':''} onClick={()=>setShowCardPreview(v=>!v)}><CreditCard size={19}/> Prévia cartão</button></div><div className="ep-checkout-content">{showCardPreview?cardPreview:estimatedCents===0?<p>Renovação gratuita prevista. Confirmação indisponível nesta simulação.</p>:null}<button type="button" className="primary" disabled>Pagamento bloqueado na homologação</button></div></section></div>;
 return <div className="ep-checkout-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)void closeCheckout()}}><section className="ep-checkout-modal" role="dialog" aria-modal="true" aria-label="Pagamento da assinatura"><header className="ep-checkout-head"><div className="ep-pay-heading"><Crown size={25}/><div><h2>Assinar {plan.name}</h2><p>{plan.billing_months} {plan.billing_months===1?'mês':'meses'}</p><strong className="ep-pay-price">{money(plan.price_cents/100)}</strong></div></div><button type="button" className="outline" onClick={()=>void closeCheckout()} aria-label="Fechar"><X size={20}/></button></header>{referralTest&&<div className="ep-referral-quote"><strong>Homologação de indicação</strong><small>Não pague com dinheiro real. O servidor determina o desconto e o valor final. Cartão disponível apenas para simulação, sem cobrança.</small>{typeof result?.amount_cents==='number'&&<><span>Desconto confirmado pelo servidor: {result.discount_percent??0}%</span><strong>Valor final: {money(result.amount_cents/100)}</strong></>}</div>}{result?.applied?<div className="ep-payment-approved" role="status"><CheckCircle2 size={76} strokeWidth={1.8}/><h2>{referralTest&&result.amount_cents===0?"RENOVAÇÃO GRATUITA CONFIRMADA":"PAGAMENTO APROVADO"}</h2><p>Sua assinatura Pro foi ativada com sucesso.</p><button type="button" className="primary" onClick={onClose}>Continuar</button></div>:<><div className="ep-checkout-tabs"><button type="button" className={method==='pix'?'selected':''} disabled={busy||Boolean(reservationKey)} aria-pressed={method==='pix'} onClick={()=>setMethod('pix')}><PixSymbol/> <span>PIX</span></button><button type="button" className={method==='credit_card'?'selected':''} disabled={busy||Boolean(result?.intent_id)} aria-pressed={method==='credit_card'} onClick={()=>setMethod('credit_card')}><CreditCard size={19} strokeWidth={2}/> <span>Cartão de crédito</span></button></div>
 {method==='pix'?<div className="ep-checkout-content"><p className="ep-checkout-explainer"><ShieldCheck size={17}/> Ativação após confirmação.</p>{result?.pix?.qr_code_base64&&<img className="ep-pix-image" alt="QR Code PIX" src={`data:image/png;base64,${result.pix.qr_code_base64}`}/>} {result?.pix?.qr_code&&<><label htmlFor="ep-pix-copy">PIX copia e cola</label><textarea id="ep-pix-copy" readOnly rows={3} value={result.pix.qr_code}/><button type="button" className="outline" onClick={async()=>{try{await navigator.clipboard.writeText(result.pix!.qr_code!);setMessage('Código PIX copiado.')}catch{setMessage('Selecione e copie o código PIX manualmente.')}}}><Copy size={16}/> Copiar código PIX</button></>}{!result?.applied&&<button type="button" className="primary" disabled={busy||!canUsePaymentEnvironment} onClick={()=>void createPix()}>{busy?'Aguarde...':result?.intent_id?'Verificar pagamento':isPilot?'Gerar PIX real (piloto)':isProduction?'Gerar PIX':'Gerar PIX de teste'}</button>}{!canUsePaymentEnvironment&&<p className="ep-checkout-message">{isPilot?'Checkout piloto disponível somente para a conta autorizada.':'PIX indisponível para usuários durante a homologação.'}</p>}</div>:referralTest?<div className="ep-checkout-content"><p className="ep-checkout-explainer">Preparação de cartão — nenhuma cobrança será criada.</p>{!prepared&&<button type="button" className="outline" disabled={busy} onClick={()=>void prepareReferralCard()}>Consultar e reservar desconto</button>}{reservationKey&&<button type="button" className="outline" disabled={busy} onClick={()=>void cancelReferralCard()}>Cancelar reserva</button>}{previewCents===null?<p>Saldo indisponível. Reabra o checkout para consultar novamente.</p>:<><p>{prepared?"Valor reservado pelo servidor:":"Valor estimado:"} <strong>{money(previewCents/100)}</strong></p>{previewCents===0?<p>Nenhum pagamento necessário. O saldo de desconto será utilizado nesta renovação.</p>:<><label>Parcelas<select value={Math.min(previewInstallments,maxInstallments)} onChange={e=>setPreviewInstallments(Number(e.target.value))}>{Array.from({length:maxInstallments},(_,i)=>i+1).map(n=><option key={n} value={n}>{n}x — {money(Math.floor(previewCents/n)/100)}{previewCents%n!==0?" (ajuste de centavos na última parcela)":""}</option>)}</select></label><p>Total sem acréscimo: {money(previewCents/100)}</p></>}</>}{reservationKey&&(sessionStorage.getItem(preparationStorageKey+':free-confirm')===reservationKey||(prepared?.status==='prepared'&&prepared.amount_cents===0))?<button type="button" className="primary" disabled={busy} onClick={()=>void confirmFreeRenewal()}>{busy?'Aguarde...':sessionStorage.getItem(preparationStorageKey+':free-confirm')===reservationKey?'Consultar confirmação gratuita':'Confirmar renovação gratuita'}</button>:<button type="button" className="primary" disabled>Pagamento com cartão aguardando homologação</button>}</div>:<form id="ep-card-form" className="ep-checkout-content" onSubmit={e=>void createCard(e)}><label>Número do cartão<div id="ep-card-number" className="ep-mp-field"/></label><div className="ep-checkout-two"><label>Validade<div id="ep-card-expiry" className="ep-mp-field"/></label><label>CVV<div id="ep-card-cvv" className="ep-mp-field"/></label></div><label>Nome no cartão<input id="ep-card-holder" required/></label><label>E-mail<input id="ep-card-email" type="email" required/></label><div className="ep-checkout-two"><label>Documento<select id="ep-card-id-type"/></label><label>Número<input id="ep-card-id-number" required/></label></div><div className="ep-checkout-two"><label>Banco emissor<select id="ep-card-issuer"/></label><label>Parcelas<select id="ep-card-installments"/></label></div>{plan.price_cents<=10000&&<p className="ep-checkout-explainer">Pagamento em 1x.</p>}<button type="submit" className="primary" disabled={busy||!canUsePaymentEnvironment||(!result?.intent_id&&!cardReady)||Boolean(result?.applied)}>{busy?'Processando...':result?.intent_id?'Consultar cartão existente':isProduction?'Assinar plano':'Testar cartão'}</button>{!canUsePaymentEnvironment&&<p className="ep-checkout-message">{isPilot?'Checkout piloto disponível somente para a conta autorizada.':'Cartão indisponível para usuários durante a homologação.'}</p>}</form>}
 </>}{!result?.applied&&result?.intent_id&&<div className="ep-checkout-status"><strong>Status: {result.applied?'Aprovado':({pending:'Aguardando pagamento',in_process:'Em processamento',creating:'Em processamento',approved:'Confirmando assinatura'} as Record<string,string>)[result.status||'']||result.status||'Em processamento'}</strong><button type="button" className="outline" disabled={busy} onClick={()=>void checkStatus(result.intent_id!)}>Verificar pagamento</button></div>}{!result?.applied&&message&&<p className="ep-checkout-message" role="status">{message}</p>}{!result?.applied&&<small className="ep-checkout-footnote"><LockKeyhole size={14}/> Pagamento seguro · Mercado Pago. {isPilot?'Ambiente piloto de produção: acesso restrito à conta autorizada.':isProduction?'Cobrança real.':'Ambiente de testes: não utilize cartões reais.'}</small>}</section></div>
}
