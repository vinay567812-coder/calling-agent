// Browser-local prototype storage. This is not secure tenant isolation; never use it for production data.
const KEYS = {
  companies: 'ranveer_saas_companies', settings: 'ranveer_saas_settings', scripts: 'ranveer_saas_scripts',
  faqs: 'ranveer_saas_faqs', customers: 'ranveer_saas_customers', conversations: 'ranveer_saas_conversations',
  support: 'ranveer_saas_support', active: 'ranveer_saas_active_company',
}
const now = () => new Date().toISOString()
function read(key, fallback = []) { try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return Array.isArray(fallback) ? (Array.isArray(value) ? value : fallback) : (value ?? fallback) } catch { return fallback } }
function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false } }
const baseCompany = { id:'ranveer-demo', name:'Ranveer Packers & Movers (Demo)', status:'Active', ownerName:'', email:'', phone:'', address:'', website:'', logo:'/logo.png', createdAt:'2026-01-01T00:00:00.000Z', services:['Home shifting','Office shifting','Local shifting','Domestic shifting','Packing and unpacking','Loading and unloading','Transportation','Storage services'], serviceAreas:{cities:[],states:[],local:[],routes:[]}, settings:{assistantName:'Ranveer Moving Assistant', greeting:'Hello, welcome to Ranveer Packers & Movers. How can I help with your move?', languages:['Hindi','English','Hinglish'], voice:'Female', responseStyle:'Warm and helpful', supportInstructions:'Create a follow-up request for a team member.', primary:'#10243A', secondary:'#16A6A0', accent:'#F28C38', personality:'Helpful moving assistant', tone:'Warm and professional', topics:'Packers & movers services, move requirements and general process', avoid:'Exact prices, unverified availability, confirmed bookings', handover:'Complaints, negotiation, uncertain answers or human requests' } }
const initialFaqs = [
 ['Home shifting','How does home shifting work?','Share your pickup and destination, home size, and preferred date so the team can guide you.'],
 ['Office shifting','Can you help plan an office move?','Share both locations, approximate inventory, and timing requirements for a team follow-up.'],
 ['Packing','What packing services are available?','Packing needs depend on your items. Tell us whether you need full packing or selected-item support.'],
 ['Transportation','How is my move transported?','Transport arrangements depend on your route and move details. The team can review suitable options.'],
 ['Pricing','How is the moving cost calculated?','Costs depend on route, property size, and packing needs. The business team must review details and confirm a quote.'],
 ['Insurance','Is transit protection available?','Options can vary by move. Ask the team to explain the available coverage for your relocation.'],
 ['Booking','How do I confirm a booking?','Share your preferred date and move details. The team must confirm availability and booking.'],
 ['Tracking','Can I track my move?','The support team can help with tracking once your move details are confirmed.'],
 ['Complaints','How can I raise a concern?','I can create a human support request so a team member can follow up.'],
].map(([category,question,answer],i)=>({id:`ranveer-faq-${i+1}`,companyId:'ranveer-demo',category,question,answer,language:'English'}))
const initialScripts = [
 ['Greeting','Hello, welcome to {company}. I am {assistant}. How can I help with your move?'], ['Customer welcome','Thank you for contacting us. I can collect your move requirements one step at a time.'],
 ['Moving requirements','May I ask for your pickup, destination, property size, moving date, and packing needs?'], ['Booking response','I can note your preferred date. The team must confirm availability and booking.'],
 ['Pricing response','I cannot confirm an exact price. The business team needs to review your move details and confirm a quote.'],
 ['Complaint handling','I am sorry about your experience. I will send a request to the human support team.'], ['Human handover','I am creating a follow-up request for a team member.'], ['Closing message','Thank you. Your details are saved in this browser demo for the team to review.'],
].map(([title,content],i)=>({id:`ranveer-script-${i+1}`,companyId:'ranveer-demo',title,content,updatedAt:now()}))
function seed() {
  const seededCompanies=read(KEYS.companies)
  if (!seededCompanies.some(company=>company.id==='ranveer-demo')) seededCompanies.unshift(baseCompany)
  const demoProfiles=[
    {...baseCompany,id:'northstar-demo',name:'Northstar Relocations (Demo)',logo:'',createdAt:'2026-02-12T10:00:00.000Z',services:['Home shifting','Packing and unpacking','Transportation'],settings:{...baseCompany.settings,assistantName:'Northstar Move Guide',greeting:'Hello, welcome to Northstar Relocations (Demo). How can I help with your move?'}},
    {...baseCompany,id:'bluepeak-demo',name:'BluePeak Packers & Movers (Demo)',logo:'',createdAt:'2026-03-08T10:00:00.000Z',services:['Office shifting','Local shifting','Storage services'],settings:{...baseCompany.settings,assistantName:'BluePeak Assistant',greeting:'Hello, welcome to BluePeak Packers & Movers (Demo). What would you like help with?'}},
  ]
  for(const company of demoProfiles)if(!seededCompanies.some(item=>item.id===company.id))seededCompanies.push(company)
  write(KEYS.companies,seededCompanies)
  if (!read(KEYS.settings).length) write(KEYS.settings,[{companyId:'ranveer-demo',...baseCompany.settings}])
  const companySettings=read(KEYS.settings)
  for(const company of seededCompanies)if(!companySettings.some(item=>item.companyId===company.id))companySettings.push({companyId:company.id,...baseCompany.settings,...company.settings})
  write(KEYS.settings,companySettings)
  if (!read(KEYS.faqs).length) write(KEYS.faqs,initialFaqs)
  if (!read(KEYS.scripts).length) write(KEYS.scripts,initialScripts)
  for (const collection of ['customers','conversations','support']) if (!read(KEYS[collection]).length) write(KEYS[collection],[])
  const conversations=read(KEYS.conversations)
  const samples=[
    {id:'DEMO-CALL-001',companyId:'ranveer-demo',isDemo:true,name:'Demo · Asha Customer',phone:'Demo contact · 0000000001',pickup:'Demo · Andheri, Mumbai',dest:'Demo · Baner, Pune',size:'2 BHK',date:'2026-12-28',packing:'Full packing requested',language:'English',voice:'Female',startedAt:'2026-12-16T09:10:00.000Z',endedAt:'2026-12-16T09:14:00.000Z',status:'Resolved',transcript:[{role:'assistant',text:'Hello, welcome to Ranveer Packers & Movers (Demo).',at:'2026-12-16T09:10:00.000Z'},{role:'user',text:'I am planning a 2 BHK home move from Mumbai to Pune.',at:'2026-12-16T09:10:30.000Z'},{role:'assistant',text:'I have saved these demo details for the team. They need to confirm the quote and availability.',at:'2026-12-16T09:12:00.000Z'}]},
    {id:'DEMO-CALL-002',companyId:'ranveer-demo',isDemo:true,name:'Demo · Dev Customer',phone:'Demo contact · 0000000002',pickup:'Demo · Indiranagar, Bengaluru',dest:'Demo · Whitefield, Bengaluru',size:'1 BHK',date:'2026-12-30',packing:'Fragile-item packing',language:'Hinglish',voice:'Male',startedAt:'2026-12-16T11:30:00.000Z',endedAt:'2026-12-16T11:35:00.000Z',status:'Human handover',transcript:[{role:'assistant',text:'Namaste! Demo enquiry.',at:'2026-12-16T11:30:00.000Z'},{role:'user',text:'I want to speak to a person about my move.',at:'2026-12-16T11:32:00.000Z'}]},
  ]
  for(const sample of samples)if(!conversations.some(item=>item.id===sample.id))conversations.push(sample)
  write(KEYS.conversations,conversations)
  const customers=read(KEYS.customers)
  for(const call of samples)if(!customers.some(item=>item.id===call.id))customers.push({id:call.id,companyId:call.companyId,isDemo:true,name:call.name,phone:call.phone,pickup:call.pickup,destination:call.dest,size:call.size,date:call.date,language:call.language,status:call.status,conversationId:call.id})
  write(KEYS.customers,customers)
  const support=read(KEYS.support)
  const sampleSupport=[{id:'SUP-DEMO-001',companyId:'ranveer-demo',isDemo:true,conversationId:'DEMO-CALL-002',name:'Demo · Dev Customer',phone:'Demo contact · 0000000002',reason:'Demo request to speak with a person',time:'2026-12-16T11:32:00.000Z',status:'Pending'}]
  for(const item of sampleSupport)if(!support.some(existing=>existing.id===item.id))support.push(item)
  write(KEYS.support,support)
  const scripts=read(KEYS.scripts),faqs=read(KEYS.faqs)
  for(const company of demoProfiles){for(const [index,item] of initialScripts.entries()){const id=`${company.id}-script-${index+1}`;if(!scripts.some(row=>row.id===id))scripts.push({...item,id,companyId:company.id,isDemo:true})}for(const [index,item] of initialFaqs.entries()){const id=`${company.id}-faq-${index+1}`;if(!faqs.some(row=>row.id===id))faqs.push({...item,id,companyId:company.id,isDemo:true})}}
  write(KEYS.scripts,scripts);write(KEYS.faqs,faqs)
  if (!localStorage.getItem(KEYS.active)) { try { localStorage.setItem(KEYS.active,'ranveer-demo') } catch { /* storage can be unavailable */ } }
}
export function getCompanies(){seed();return read(KEYS.companies)}
export function getCompany(id){return getCompanies().find(x=>x.id===id)||null}
export function getActiveCompanyId(){seed();return localStorage.getItem(KEYS.active)||'ranveer-demo'}
export function setActiveCompanyId(id){if(!getCompany(id))return false;try{localStorage.setItem(KEYS.active,id);return true}catch{return false}}
export function getActiveCompany(){return getCompany(getActiveCompanyId())||getCompanies()[0]}
function makeId(prefix){return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`}
export function createCompany(data){seed();const company={...baseCompany,...data,id:makeId('company'),name:data.name.trim(),status:data.status||'Active',createdAt:now(),settings:{...baseCompany.settings,...data.settings}};write(KEYS.companies,[company,...getCompanies()]);write(KEYS.settings,[{companyId:company.id,...company.settings},...read(KEYS.settings)]);write(KEYS.scripts,[...initialScripts.map((item,index)=>({...item,id:`${company.id}-script-${index+1}`,companyId:company.id})),...read(KEYS.scripts)]);write(KEYS.faqs,[...initialFaqs.map((item,index)=>({...item,id:`${company.id}-faq-${index+1}`,companyId:company.id})),...read(KEYS.faqs)]);return company}
export function updateCompany(id,patch){const companies=getCompanies().map(c=>c.id===id?{...c,...patch,settings:{...c.settings,...(patch.settings||{})}}:c);write(KEYS.companies,companies);if(patch.settings){const settings=read(KEYS.settings).filter(x=>x.companyId!==id);write(KEYS.settings,[{companyId:id,...getCompanySettings(id),...patch.settings},...settings])}return companies.find(c=>c.id===id)||null}
export function setCompanyStatus(id,status){return updateCompany(id,{status})}
export function getCompanySettings(id){const company=getCompany(id);return {...baseCompany.settings,...(company?.settings||{}),...(read(KEYS.settings).find(x=>x.companyId===id)||{})}}
export function updateCompanySettings(id,settings){const all=read(KEYS.settings).filter(x=>x.companyId!==id);write(KEYS.settings,[{companyId:id,...getCompanySettings(id),...settings},...all]);const companies=getCompanies().map(c=>c.id===id?{...c,settings:{...c.settings,...settings}}:c);write(KEYS.companies,companies);return getCompanySettings(id)}
export function listRecords(collection,companyId=getActiveCompanyId()){seed();return read(KEYS[collection]).filter(x=>x.companyId===companyId)}
function putRecord(collection,item){seed();const key=KEYS[collection];const rows=read(key);const record={...item,companyId:item.companyId||getActiveCompanyId()};const index=rows.findIndex(x=>x.id===record.id);if(index>=0)rows[index]=record;else rows.unshift(record);write(key,rows);return record}
function removeRecord(collection,id,companyId=getActiveCompanyId()){const key=KEYS[collection];write(key,read(key).filter(x=>!(x.id===id&&x.companyId===companyId)))}
export const getCompanyScripts=id=>listRecords('scripts',id)
export const saveCompanyScript=item=>putRecord('scripts',{...item,id:item.id||makeId('script'),updatedAt:now()})
export const deleteCompanyScript=(id,companyId=getActiveCompanyId())=>removeRecord('scripts',id,companyId)
export const getCompanyFaqs=id=>listRecords('faqs',id)
export const saveCompanyFaq=item=>putRecord('faqs',{...item,id:item.id||makeId('faq'),updatedAt:now()})
export const deleteCompanyFaq=(id,companyId=getActiveCompanyId())=>removeRecord('faqs',id,companyId)
export const getCustomers=id=>listRecords('customers',id)
export const saveCustomer=item=>putRecord('customers',{...item,id:item.id||makeId('customer'),updatedAt:now()})
export const getConversations=id=>listRecords('conversations',id)
export const saveConversation=item=>{const record=putRecord('conversations',item);saveCustomer({id:record.id,companyId:record.companyId,name:record.name,phone:record.phone||'',pickup:record.pickup||'',destination:record.dest||'',size:record.size||'',date:record.date||'',packing:record.packing||'',additionalRequirements:record.additionalRequirements||'',language:record.language,voice:record.voice,status:record.status,conversationId:record.id,startedAt:record.startedAt,endedAt:record.endedAt});return record}
export const getSupportRequests=id=>listRecords('support',id)
export const saveSupportRequest=item=>putRecord('support',{...item,id:item.id||makeId('support')})
export const updateSupportRequests=items=>{const id=getActiveCompanyId();for(const item of items)putRecord('support',{...item,companyId:id})}
export const storageKeys=KEYS
