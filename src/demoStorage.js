import { getConversations as getTenantConversations, getSupportRequests as getTenantSupport, saveConversation as persistConversation, saveSupportRequest, updateSupportRequests as persistSupport, getActiveCompanyId } from './saasStore.js'

const LEGACY_CALLS='ranveer_demo_conversations'
const LEGACY_SUPPORT='ranveer_demo_support_requests'
function migrateLegacy(){
  try {
    if(localStorage.getItem('ranveer_saas_legacy_migrated'))return
    const id='ranveer-demo'
    const conversations=JSON.parse(localStorage.getItem(LEGACY_CALLS)||'[]')
    const support=JSON.parse(localStorage.getItem(LEGACY_SUPPORT)||'[]')
    conversations.forEach(x=>persistConversation({...x,companyId:id}))
    support.forEach(x=>saveSupportRequest({...x,companyId:id}))
    localStorage.setItem('ranveer_saas_legacy_migrated','true')
  } catch { /* browser storage may be unavailable */ }
}
export const getConversations=()=>{migrateLegacy();return getTenantConversations()}
export const getSupportRequests=()=>{migrateLegacy();return getTenantSupport()}

export function createConversation({name,language,voice,companyId=getActiveCompanyId()}){
  const conversation={id:`DEMO-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,companyId,name:name.trim()||'Guest customer',phone:'',pickup:'',dest:'',size:'',date:'',packing:'',additionalRequirements:'',language,voice,startedAt:new Date().toISOString(),endedAt:null,status:'In progress',transcript:[]}
  saveConversation(conversation)
  return conversation
}
export function saveConversation(conversation){return persistConversation({...conversation,companyId:conversation.companyId||getActiveCompanyId()})}
export function createSupportRequest(conversation,reason){
  const request={id:`SUP-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,companyId:conversation.companyId||getActiveCompanyId(),conversationId:conversation.id,name:conversation.name,phone:conversation.phone||'',pickup:conversation.pickup||'',dest:conversation.dest||'',size:conversation.size||'',date:conversation.date||'',packing:conversation.packing||'',additionalRequirements:conversation.additionalRequirements||'',transcript:[...(conversation.transcript||[])],reason,time:new Date().toISOString(),status:'Pending'}
  saveSupportRequest(request)
  return request
}
export function updateSupportRequests(requests){const others=getTenantSupport().filter(existing=>!requests.some(item=>item.id===existing.id));requests.forEach(item=>saveSupportRequest({...item,companyId:getActiveCompanyId()}));others.forEach(item=>saveSupportRequest(item))}
export function toAdminCall(conversation){const seconds=conversation.endedAt?Math.max(0,Math.round((new Date(conversation.endedAt)-new Date(conversation.startedAt))/1000)):0;return {...conversation,duration:`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`,date:new Date(conversation.startedAt).toLocaleString(),status:conversation.status,lang:conversation.language}}
