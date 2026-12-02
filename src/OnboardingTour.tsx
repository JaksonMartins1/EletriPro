import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {supabase} from './supabase';
const steps=[
 ['Boas-vindas','Conheça o AjudaElétrica em poucos passos.','Painel'],
 ['Painel','Acompanhe clientes, projetos, atendimentos e ganhos.','Painel'],
 ['Clientes','Cadastre um cliente para iniciar um projeto ou uma manutenção.','Clientes'],
 ['Projetos e manutenções','Na ficha do cliente, escolha Abrir projeto ou a opção de manutenção.','Clientes'],
 ['Ambientes e circuitos','Dentro do projeto, configure o tipo de instalação, cadastre ambientes e use Dimensionamento para calcular cabos e disjuntores.','Clientes'],
 ['Quadro de distribuição','Dentro do projeto, abra Quadro de distribuição para conferir circuitos e cargas.','Clientes'],
 ['Materiais e orçamentos','Use Materiais e Orçamento dentro do projeto para organizar quantidades, preços e mão de obra.','Clientes'],
 ['Relatórios','Abra Relatórios dentro do projeto ou da manutenção para gerar documentos em PDF.','Clientes'],
 ['Agenda','Acompanhe os atendimentos programados.','Agenda'],
 ['Meu Perfil','Atualize seus dados e personalize a identidade profissional.','Meu Perfil'],
 ['Assinatura','Consulte os planos e o histórico de pagamentos.','Assinatura'],
 ['Indique e Ganhe','Consulte seu código e os benefícios por indicação.','Indique e Ganhe'],
 ['Ajuda e suporte','Solicite atendimento ou reveja este tour quando quiser.','Ajuda e suporte']
] as const;
export default function OnboardingTour({userId,completed,accent,navigate,manual,onClose}:{userId:string;completed:boolean;accent:string;navigate:(tab:string)=>void;manual:boolean;onClose:()=>void}){
 const [open,setOpen]=useState(!completed),[step,setStep]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(''),[rect,setRect]=useState<DOMRect|null>(null);
 const nav=useRef(navigate);nav.current=navigate;const dialog=useRef<HTMLDivElement>(null);const previous=useRef<HTMLElement|null>(null);
 useEffect(()=>{if(manual){setStep(0);setOpen(true);setError('')}},[manual]);
 useEffect(()=>{if(!open)return;nav.current(steps[step][2]);const update=()=>{const el=document.querySelector('.page-heading');setRect(el?.getBoundingClientRect()||null)};const frame=requestAnimationFrame(update);window.addEventListener('resize',update);window.addEventListener('scroll',update,true);return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',update);window.removeEventListener('scroll',update,true)}},[open,step]);
 useEffect(()=>{if(!open)return;previous.current=document.activeElement as HTMLElement;dialog.current?.focus();const app=document.querySelector('.app') as HTMLElement|null;const old=app?.inert;if(app)app.inert=true;return()=>{if(app)app.inert=old||false;previous.current?.focus()}},[open]);
 async function finish(){if(busy)return;setBusy(true);setError('');try{if(!completed){const {data,error}=await supabase!.auth.getUser();if(error||data.user?.id!==userId)throw new Error('Sessão indisponível');const result=await supabase!.auth.updateUser({data:{ajuda_tour_completed_v1:true}});if(result.error)throw result.error;}setOpen(false);onClose();nav.current('Painel')}catch{setError('Não foi possível salvar. Tente novamente.')}finally{setBusy(false)}}
 if(!open)return null;
 return createPortal(<div style={{position:'fixed',inset:0,zIndex:100000,color:'#f5f5f5',fontFamily:'inherit'}}>
 <div aria-hidden="true" style={rect?{position:'fixed',left:rect.left-4,top:rect.top-4,width:rect.width+8,height:rect.height+8,border:`2px solid ${accent}`,borderRadius:10,boxShadow:'0 0 0 200vmax rgba(0,0,0,.76)',pointerEvents:'none'}:{position:'absolute',inset:0,background:'rgba(0,0,0,.76)'}}/>
 <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="ajuda-tour-title" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();void finish()}if(e.key==='Tab'){const buttons=Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')||[]);if(!buttons.length)return;const first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialog.current)){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}} style={{position:'absolute',bottom:'max(24px, env(safe-area-inset-bottom))',left:'50%',transform:'translateX(-50%)',width:'min(440px, calc(100% - 32px))',maxHeight:'75dvh',overflow:'auto',background:'#202020',border:`1px solid ${accent}`,borderRadius:16,padding:20,boxShadow:'0 12px 40px #0008',boxSizing:'border-box'}}>
 <small>TOUR GUIADO · {step+1} de {steps.length}</small><div style={{height:4,background:'#444',borderRadius:4,margin:'12px 0'}}><div style={{height:4,width:`${(step+1)/steps.length*100}%`,background:accent,borderRadius:4}}/></div>
 <h2 id="ajuda-tour-title" style={{margin:'12px 0'}}>{steps[step][0]}</h2><p style={{lineHeight:1.5}}>{steps[step][1]}</p>{error&&<p role="alert">{error}</p>}
 <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginTop:20}}><button type="button" className="outline" disabled={busy} onClick={()=>void finish()}>Pular</button><span style={{flex:1}}/><button type="button" className="outline" disabled={busy||step===0} onClick={()=>setStep(s=>s-1)}>Voltar</button><button type="button" className="primary" style={{background:accent,color:'#111'}} disabled={busy} onClick={()=>step===steps.length-1?void finish():setStep(s=>s+1)}>{busy?'Salvando…':step===steps.length-1?'Concluir':step===0?'Iniciar':'Próximo'}</button></div></div></div>,document.body);
}
