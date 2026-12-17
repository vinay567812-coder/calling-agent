import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Headphones, Home, Languages, Mic, MicOff, Phone, ShieldCheck, Sparkles, Volume2 } from 'lucide-react'
import { createConversation, createSupportRequest, saveConversation } from './demoStorage.js'
import Logo from './Logo.jsx'

function Badge({ children, tone = 'neutral' }) { return <span className={'badge ' + tone}>{children}</span> }
function Card({ children, className = '' }) { return <section className={'card ' + className}>{children}</section> }

const languageCode = { English: 'en-IN', Hindi: 'hi-IN', Hinglish: 'hi-IN' }
const requirementPrompts = {
  English: { phone: 'What contact number can the moving team use to follow up?', pickup: 'Where will the move start? Please share your pickup locality and city.', dest: 'What is the destination locality and city?', size: 'What size is the home or office, such as 1 BHK or an approximate number of rooms?', date: 'What date are you planning to move?', packing: 'Would you like packing help? You can mention full packing, fragile items, or that you will pack yourself.' },
  Hindi: { phone: 'मूविंग टीम आपसे किस संपर्क नंबर पर बात कर सकती है?', pickup: 'आपका सामान कहाँ से उठाना है? कृपया इलाका और शहर बताएं।', dest: 'सामान कहाँ पहुँचाना है? कृपया इलाका और शहर बताएं।', size: 'घर या ऑफिस का आकार क्या है, जैसे 1 BHK या कमरों की अनुमानित संख्या?', date: 'आप किस तारीख़ को शिफ्ट करने की सोच रहे हैं?', packing: 'क्या आपको पैकिंग में मदद चाहिए? पूरी पैकिंग, नाज़ुक सामान या खुद पैक करने की जानकारी दें।' },
  Hinglish: { phone: 'Moving team follow-up ke liye kaunsa contact number use kare?', pickup: 'Move kahan se start hoga? Pickup locality aur city batayein.', dest: 'Destination locality aur city kya hai?', size: 'Ghar ya office ka size kya hai, jaise 1 BHK ya rooms ki approximate sankhya?', date: 'Aap kis date ko move plan kar rahe hain?', packing: 'Packing help chahiye? Full packing, fragile items, ya self packing bata dein.' },
}
const namePrompts = { English: 'What name should I use for your move enquiry?', Hindi: 'आपकी मूव पूछताछ के लिए मैं आपका क्या नाम लिखूँ?', Hinglish: 'Move enquiry ke liye main aapka kya naam note karun?' }

const greetings = {
  English: (name) => `Hello${name ? ` ${name}` : ''}, welcome to Ranveer Packers & Movers. I can help with your move. Are you planning a home move or an office move?`,
  Hindi: (name) => `नमस्ते${name ? ` ${name}` : ''}, रणवीर पैकर्स एंड मूवर्स में आपका स्वागत है। मैं आपकी शिफ्टिंग में मदद करूँगा। क्या आप घर शिफ्ट कर रहे हैं या ऑफिस?`,
  Hinglish: (name) => `Namaste${name ? ` ${name}` : ''}! Ranveer Packers & Movers mein welcome. Main aapki move details mein help karunga. Aap home shift kar rahe hain ya office?`,
}

function getRecognition() {
  if (typeof window === 'undefined') return null
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  return Recognition ? new Recognition() : null
}

function isHandoverRequest(text) {
  return /\b(human|person|agent|representative|team member|call me|speak to|talk to|complaint|complain|negotiate|negotiation|discount|lower the price|manager|supervisor|check availability|book me|reserve for me|confirm (?:my |the )?booking)\b|शिकायत|इंसान|व्यक्ति|बात कर|मैनेजर|मोल.?भाव/i.test(text)
}

function getKnowledgeReply(text, language, companyFaqs = [], scripts = [], companyName = 'Ranveer Packers & Movers', assistantName = 'Moving Assistant', services = []) {
  const lower = text.toLowerCase()
  const customFaq = companyFaqs.find(item => item.question && item.answer && (lower.includes(item.question.toLowerCase()) || item.question.toLowerCase().split(/\W+/).filter(word=>word.length>3).some(word=>lower.includes(word))))
  if (customFaq && !/(?:₹\s?\d|\b(?:rs\.?|inr)\s?\d|\b(?:price|cost|quote)\b.{0,25}\b\d{2,}|\b(?:booking confirmed|booked successfully|confirmed booking|available today|guaranteed availability)\b)/i.test(customFaq.answer)) return customFaq.answer
  const configuredScript=(kind)=>{const content=scripts.find(item=>item.title?.toLowerCase().includes(kind))?.content||'';if(!content||/(?:₹|\b(?:rs\.?|inr)\s*\d|\d+\s*(?:rupees|rs\b)|\b(?:booking confirmed|booked successfully|confirmed booking|available today|guaranteed)\b)/i.test(content))return '';return content.replaceAll('{company}',companyName).replaceAll('{assistant}',assistantName)}
  if (/\b(price|pricing|cost|how much|rate|rates|quote|quotation|estimate|charges)\b/i.test(lower)) {const script=configuredScript('pricing');if(script&&/team|business/i.test(script)&&/quote|price|quotation|review|confirm/i.test(script))return script}
  if (/\b(book|booking|confirm|schedule|reserve)\b/i.test(lower)) {const script=configuredScript('booking');if(script&&/team/i.test(script)&&/confirm|availability|preferred date/i.test(script))return script}
  const requestedService=services.find(service=>service&&lower.includes(service.toLowerCase()))
  if(requestedService)return language==='Hinglish'?`${requestedService} ke baare mein move details note kar sakta hoon. Team route aur availability confirm karegi.`:language==='Hindi'?`${requestedService} ke liye aapki zaroorat note ki ja sakti hai. Team route aur uplabdhata ki pushti karegi.`:`I can note your interest in ${requestedService}. The business team needs to confirm route coverage and availability.`
  const hi = language === 'Hindi'
  const hinglish = language === 'Hinglish'
  const answer = (en, hindi, mix) => hi ? hindi : hinglish ? mix : en
  if (/\b(price|pricing|cost|how much|rate|rates|quote|quotation|estimate|charges|कितना|कीमत|रेट|कोटेशन|किराया)\b/i.test(lower)) return answer(
    'I can’t confirm an exact quote or price here. Moving costs depend on your route, home size and packing needs. The business team needs to review your details and confirm a quote. I can request a team follow-up for you.',
    'मैं यहाँ सटीक कीमत या कोटेशन की पुष्टि नहीं कर सकता। खर्च दूरी, घर के आकार और पैकिंग की ज़रूरत पर निर्भर करता है। टीम आपकी जानकारी देखकर कोटेशन की पुष्टि करेगी। मैं टीम से संपर्क का अनुरोध कर सकता हूँ।',
    'Main yahan exact price ya quote confirm nahi kar sakta. Cost route, home size aur packing needs par depend karti hai. Team details dekh kar quote confirm karegi. Main team follow-up request kar sakta hoon.'
  )
  if (/\b(insurance|transit protection|coverage|बीमा|इंश्योरेंस)\b/i.test(lower)) return answer('Transit protection options can vary by move. The team can explain the options for your items and route.', 'ट्रांज़िट सुरक्षा के विकल्प हर मूव के अनुसार अलग हो सकते हैं। टीम आपके सामान और रूट के लिए उपलब्ध विकल्प समझा सकती है।', 'Transit protection options move ke hisaab se vary karte hain. Team aapke items aur route ke options samjha sakti hai.')
  if (/\b(track|tracking|where is my|मेरा सामान|ट्रैक)\b/i.test(lower)) return answer('Tracking help is available after the team confirms your move details. Share your booking reference with the team for an update.', 'टीम द्वारा मूव की जानकारी की पुष्टि के बाद ट्रैकिंग में मदद मिल सकती है। अपडेट के लिए टीम को अपना बुकिंग रेफ़रेंस दें।', 'Move details confirm hone ke baad tracking help mil sakti hai. Update ke liye team ko booking reference dein.')
  if (/\b(pack|packing|boxes|fragile|पैकिंग|सामान पैक)\b/i.test(lower)) return answer('Packing can be discussed based on your items, including fragile belongings. Tell me whether you need full packing or help with selected items.', 'पैकिंग की ज़रूरत आपके सामान के अनुसार तय की जा सकती है, नाज़ुक सामान सहित। बताएं कि पूरी पैकिंग चाहिए या चुनिंदा सामान की मदद।', 'Packing aapke items ke hisaab se plan ho sakti hai, fragile items bhi. Full packing ya selected items ki help batayein.')
  if (/\b(book|booking|confirm|schedule|reserve|बुकिंग|बुक करना)\b/i.test(lower)) return answer('I can collect your preferred move date, but the team must confirm availability and booking. No booking is confirmed in this demo.', 'मैं आपकी पसंदीदा तारीख़ दर्ज कर सकता हूँ, लेकिन उपलब्धता और बुकिंग की पुष्टि टीम करेगी। इस डेमो में बुकिंग पक्की नहीं होती।', 'Main preferred move date note kar sakta hoon, par availability aur booking team confirm karegi. Is demo mein booking confirm nahi hoti.')
  if (/\b(office|commercial|workplace|ऑफिस|दफ़्तर)\b/i.test(lower)) return answer('For an office move, the team will need both locations, an approximate inventory and your preferred timing.', 'ऑफिस शिफ्टिंग के लिए टीम को दोनों पते, सामान की अनुमानित सूची और पसंदीदा समय चाहिए होगा।', 'Office move ke liye team ko dono locations, approximate inventory aur preferred timing chahiye hogi.')
  if (/\b(home|house|flat|apartment|घर|मकान|फ्लैट)\b/i.test(lower)) return answer('For a home move, we can note the pickup, destination, home size, date and packing needs for the team.', 'घर शिफ्टिंग के लिए मैं पिकअप, मंज़िल, घर का आकार, तारीख़ और पैकिंग की ज़रूरत टीम के लिए दर्ज कर सकता हूँ।', 'Home move ke liye main pickup, destination, home size, date aur packing needs team ke liye note kar sakta hoon.')
  if (/\b(transport|truck|vehicle|transportation|वाहन|ट्रांसपोर्ट)\b/i.test(lower)) return answer('Transport arrangements depend on the route and move details. The team can recommend the suitable option once they review them.', 'ट्रांसपोर्ट की व्यवस्था रूट और मूव की जानकारी पर निर्भर करती है। टीम जानकारी देखकर सही विकल्प बता सकती है।', 'Transport arrangement route aur move details par depend karta hai. Team details dekh kar suitable option batayegi.')
  if (/\b(requirement|prepare|moving checklist|move details|क्या चाहिए|ज़रूरत)\b/i.test(lower)) return answer('The team usually needs your contact number, pickup and destination, property size, moving date and packing requirements.', 'टीम को आमतौर पर संपर्क नंबर, पिकअप और मंज़िल, घर का आकार, शिफ्टिंग की तारीख़ और पैकिंग की ज़रूरत चाहिए होती है।', 'Team ko usually contact number, pickup aur destination, property size, move date aur packing requirements chahiye hoti hain.')
  return null
}

function extractValue(field, text) {
  if (field === 'phone') {
    const match = text.match(/(?:\+?\d[\d\s().-]{7,}\d)/)
    return match?.[0]?.trim() || ''
  }
  return text.trim()
}

function applyResponseStyle(text, tone='', personality='') {
  const style=`${tone} ${personality}`.toLowerCase()
  if(style.includes('concise')||style.includes('brief'))return text.split(/(?<=[.!?])\s+/).slice(0,2).join(' ')
  if((style.includes('warm')||style.includes('friendly'))&&!/^(sure|of course|thank you|hello)/i.test(text))return `Of course. ${text}`
  return text
}

export default function VoiceConversation({ name, language, voice, onEnd, onRestart, companyId, companyName='Ranveer Packers & Movers', assistantName='Moving Assistant', greeting: configuredGreeting='', instructions={}, services=[], faqs=[], scripts=[], microphoneAccess=null, initialNotice='' }) {
  const [conversation, setConversation] = useState(() => createConversation({ name, language, voice, companyId }))
  const [state, setState] = useState('Thinking')
  const [callEnded, setCallEnded] = useState(false)
  const [durationSeconds, setDurationSeconds] = useState(0)
  const [muted, setMuted] = useState(false)
  const [draft, setDraft] = useState('')
  const [supportRequest, setSupportRequest] = useState(null)
  const [notice, setNotice] = useState(initialNotice)
  const [recognitionSupported] = useState(() => Boolean(getRecognition())&&microphoneAccess!==false)
  const recognitionRef = useRef(null)
  const shouldListenRef = useRef(false)
  const speakingRef = useRef(false)
  const endedRef = useRef(false)
  const mutedRef = useRef(false)
  const awaitingRef = useRef(null)
  const collectingRef = useRef(false)
  const latestConversationRef = useRef(conversation)
  const handleMessageRef = useRef(() => {})
  const responseTimerRef = useRef(null)
  const lastSpeechRef = useRef({ text: '', at: 0 })

  useEffect(() => {
    const timer=window.setInterval(()=>{if(!endedRef.current)setDurationSeconds(Math.max(0,Math.floor((Date.now()-new Date(conversation.startedAt).getTime())/1000)))},1000)
    return ()=>window.clearInterval(timer)
  },[conversation.startedAt])

  const updateConversation = useCallback((update) => {
    const next = update(latestConversationRef.current)
    latestConversationRef.current = next
    saveConversation(next)
    setConversation(next)
  }, [])

  const appendMessage = useCallback((role, text) => {
    updateConversation((current) => ({ ...current, transcript: [...current.transcript, { role, text, at: new Date().toISOString() }] }))
  }, [updateConversation])

  const startListening = useCallback(() => {
    const recognition = recognitionRef.current
    if (endedRef.current || supportRequest) return
    if (!recognition) { setState('Paused'); return }
    shouldListenRef.current = true
    try {
      recognition.start()
      setState('Listening')
      setNotice('')
    } catch (error) {
      if (error?.name !== 'InvalidStateError') setNotice('Microphone could not start. You can still type your message below.')
    }
  }, [supportRequest])

  const speak = useCallback((text) => {
    const synth = window.speechSynthesis
    const SpeechUtterance = window.SpeechSynthesisUtterance
    if (mutedRef.current || !synth || !SpeechUtterance) {
      speakingRef.current = false
      if (!endedRef.current && !supportRequest) {
        shouldListenRef.current = true
        startListening()
      } else setState('Ready')
      return
    }
    shouldListenRef.current = true
    speakingRef.current = true
    try { recognitionRef.current?.stop() } catch { /* already stopped */ }
    synth.cancel()
    const utterance = new SpeechUtterance(text)
    utterance.lang = languageCode[language] || 'en-IN'
    const voices = synth.getVoices()
    const languagePrefix = utterance.lang.split('-')[0].toLowerCase()
    const matchingLanguage = voices.filter((item) => item.lang?.toLowerCase().startsWith(languagePrefix))
    const preference = voice.toLowerCase()
    const genderMatch = (item) => new RegExp(preference, 'i').test(item.name || '')
    utterance.voice = matchingLanguage.find(genderMatch) || matchingLanguage[0] || voices.find(genderMatch) || null
    utterance.onstart = () => { speakingRef.current = true; setState('Speaking') }
    utterance.onend = () => {
      speakingRef.current = false
      if (shouldListenRef.current && !endedRef.current && !supportRequest) startListening()
      else if (!endedRef.current) setState('Ready')
    }
    utterance.onerror = () => {
      speakingRef.current = false
      setNotice('Speech playback is unavailable. You can continue by typing or using the microphone.')
      if (shouldListenRef.current && !endedRef.current && !supportRequest) startListening()
    }
    speakingRef.current = true
    setState('Speaking')
    synth.speak(utterance)
  }, [language, voice, startListening, supportRequest])

  const handover = useCallback((reason, configuredConfirmation = '') => {
    endedRef.current = true
    shouldListenRef.current = false
    window.clearTimeout(responseTimerRef.current)
    try { recognitionRef.current?.stop() } catch { /* already stopped */ }
    window.speechSynthesis?.cancel()
    speakingRef.current = false
    const quoteHelp = reason.startsWith('Exact quotation')
    const confirmation = language === 'Hindi'
      ? quoteHelp ? 'मैं सटीक कोटेशन की पुष्टि नहीं कर सकता। टीम आपकी मूव की जानकारी देखकर कीमत बताएगी। मैंने टीम के फ़ॉलो-अप के लिए अनुरोध इस ब्राउज़र में सेव किया है।' : 'मैंने आपकी बात टीम तक पहुँचाने के लिए एक सहायता अनुरोध दर्ज किया है। यह डेमो अनुरोध इस ब्राउज़र में सेव है।'
      : language === 'Hinglish'
        ? quoteHelp ? 'Main exact quotation confirm nahi kar sakta. Team aapki move details dekh kar price confirm karegi. Maine follow-up request is browser mein save ki hai.' : 'Maine team follow-up ke liye support request save ki hai. Yeh demo request isi browser mein stored hai.'
        : quoteHelp ? 'I can’t confirm an exact quote. The business team needs to review your move details and confirm the price. I’ve saved a follow-up request in this browser.' : 'I’ve saved a human support request for the team to follow up. This demo request is stored in this browser.'
    const finalConfirmation=configuredConfirmation?`${configuredConfirmation} A human support request was saved in this browser demo.`:confirmation
    updateConversation((current) => ({ ...current, endedAt: new Date().toISOString(), durationSeconds:Math.max(0,Math.floor((Date.now()-new Date(current.startedAt).getTime())/1000)), status: 'Human handover', transcript: [...current.transcript, { role: 'assistant', text: finalConfirmation, at: new Date().toISOString() }] }))
    const request=createSupportRequest(latestConversationRef.current,reason)
    setSupportRequest(request)
    setState('Human support requested')
    setCallEnded(true)
    setNotice(finalConfirmation)
    if (!mutedRef.current && window.speechSynthesis && window.SpeechSynthesisUtterance) {
      const utterance = new window.SpeechSynthesisUtterance(finalConfirmation)
      utterance.lang = languageCode[language] || 'en-IN'
      const matchingVoices = window.speechSynthesis.getVoices().filter((item) => item.lang?.toLowerCase().startsWith(utterance.lang.slice(0, 2)))
      const preferredVoice = matchingVoices.find((item) => new RegExp(voice, 'i').test(item.name || '')) || matchingVoices[0]
      if (preferredVoice) utterance.voice = preferredVoice
      utterance.onstart = () => setState('Speaking')
      utterance.onend = () => setState('Human support requested')
      window.speechSynthesis.speak(utterance)
    }
  }, [language, updateConversation, voice])

  const handleUserMessage = useCallback((rawText) => {
    const text = rawText.trim()
    if (!text || endedRef.current || supportRequest) return
    shouldListenRef.current = false
    try { recognitionRef.current?.stop() } catch { /* already stopped */ }
    appendMessage('user', text)
    setState('Thinking')
    const restrictedTopic=(instructions.avoid||'').split(/[,;\n]/).map(item=>item.trim().toLowerCase()).filter(item=>item.length>4).find(item=>text.toLowerCase().includes(item))
    if(restrictedTopic){handover(`Company assistant guardrail: ${restrictedTopic}`);return}
    const configuredHandover=(instructions.handover||'').split(/[,;\n]/).map(item=>item.trim().toLowerCase()).filter(item=>item.length>3).find(item=>text.toLowerCase().includes(item))
    if(configuredHandover){handover(`Company-configured human support topic: ${configuredHandover}`);return}
    if (isHandoverRequest(text)) {
      handover(/complaint|complain|शिकायत/i.test(text) ? 'Customer complaint' : /negotiat|discount|lower the price|मोल.?भाव/i.test(text) ? 'Price negotiation requested' : 'Customer requested a human')
      return
    }
    const knowledgeReply = getKnowledgeReply(text, language, faqs, scripts, companyName, assistantName, services)
    if (knowledgeReply && /\b(price|pricing|cost|how much|rate|quote|quotation|estimate|charges|कितना|कीमत|रेट|कोटेशन)\b/i.test(text)) {
      handover('Exact quotation requested; business team must confirm pricing', knowledgeReply)
      return
    }
    if (!knowledgeReply && /\b(can you|could you|is it possible|do you offer|are you able to|will you)\b/i.test(text) && /[?？]$/.test(text.trim())) {
      handover('Assistant could not confidently answer')
      return
    }

    const current = latestConversationRef.current
    const awaiting = awaitingRef.current
    let details = { name: current.name, phone: current.phone, pickup: current.pickup, dest: current.dest, size: current.size, date: current.date, packing: current.packing, additionalRequirements: current.additionalRequirements||'' }
    if (awaiting) {
      const value = extractValue(awaiting, text)
      if (value) details[awaiting] = value
      awaitingRef.current = null
    } else {
      const phone = extractValue('phone', text)
      if (phone && !details.phone) details.phone = phone
      const route=text.match(/(?:from\s+(.+?)\s+to\s+(.+?)(?:\s+(?:for|on)\s+|$)|(.+?)\s+se\s+(.+?)\s+shift)/i)
      if(route){details.pickup=details.pickup||route[1]||route[3]||'';details.dest=details.dest||route[2]||route[4]||''}
      const size=text.match(/\b(\d+\s?bhk|\d+\s?(?:bed)?room(?:s)?)\b/i)
      if(size&&!details.size)details.size=size[0]
      if(/fragile|packing|pack myself|unpack|special item/i.test(text)&&!details.packing)details.packing=text
      if(/also|additional|special requirement|need help with/i.test(text))details.additionalRequirements=text
    }
    const recognizedMove = /\b(move|moving|shift|shifting|relocat|home|house|flat|office|pack|booking|pickup|destination|truck|insurance|track)\b|घर|शिफ्ट|ऑफिस|पैकिंग|सामान/i.test(text)
    if (recognizedMove) collectingRef.current = true
    updateConversation((item) => ({ ...item, ...details }))

    let reply = knowledgeReply
    if (!reply && !recognizedMove && !collectingRef.current) {
      reply = language === 'Hindi' ? 'मैं पैकर्स और मूवर्स की जानकारी में मदद कर सकता हूँ। आप घर या ऑफिस शिफ्ट कर रहे हैं?' : language === 'Hinglish' ? 'Main Packers & Movers se related help kar sakta hoon. Aap home ya office shift kar rahe hain?' : 'I can help with Packers & Movers questions. Are you planning a home move or an office move?'
    }
    if (!reply && collectingRef.current) {
      const prompts = requirementPrompts[language] || requirementPrompts.English
      const missing = [...(name.trim() ? [] : ['name']), 'pickup', 'dest', 'size', 'date', 'packing', 'phone'].find((field) => !details[field] || (field === 'name' && details.name === 'Guest customer'))
      if (missing) {
        awaitingRef.current = missing
        reply = missing === 'name' ? namePrompts[language] || namePrompts.English : prompts[missing]
      } else {
        collectingRef.current = false
        reply = language === 'Hindi' ? 'धन्यवाद। मैंने आपकी मूव की जानकारी टीम के लिए इस ब्राउज़र में सेव कर दी है। तारीख़ और बुकिंग की पुष्टि टीम करेगी।' : language === 'Hinglish' ? 'Thanks! Aapki move details team ke liye is browser mein save kar di hain. Date aur booking team confirm karegi.' : 'Thanks. I’ve saved these move details for the team in this browser. The team will confirm the date and booking.'
      }
    }
    if (!reply) reply = language === 'Hindi' ? 'मैं इस बारे में निश्चित नहीं हूँ। मैं टीम से संपर्क का अनुरोध कर सकता हूँ।' : language === 'Hinglish' ? 'Is baare mein main sure nahi hoon. Main team follow-up request kar sakta hoon.' : 'I’m not certain about that. I can request a follow-up from the team.'
    if (!knowledgeReply && /\bnot sure|not certain|cannot help|can’t help|uncertain\b/i.test(reply)) {
      handover('Assistant could not confidently answer')
      return
    }
    reply=applyResponseStyle(reply,instructions.tone,instructions.personality)
    appendMessage('assistant', reply)
    responseTimerRef.current = window.setTimeout(() => { if (!endedRef.current && !supportRequest) speak(reply) }, 250)
  }, [appendMessage, handover, language, speak, supportRequest, updateConversation, faqs, scripts, companyName, assistantName, instructions])

  handleMessageRef.current = handleUserMessage

  useEffect(() => {
    const recognition = microphoneAccess===false?null:getRecognition()
    recognitionRef.current = recognition
    if (recognition&&microphoneAccess!==false) {
      recognition.lang = languageCode[language] || 'en-IN'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.onresult = (event) => {
        const text = event.results?.[event.results.length - 1]?.[0]?.transcript
        if (text) {
          const normalized=text.trim().toLowerCase(), now=Date.now()
          if(lastSpeechRef.current.text===normalized&&now-lastSpeechRef.current.at<1600)return
          lastSpeechRef.current={text:normalized,at:now}
          shouldListenRef.current = false
          handleMessageRef.current(text)
        }
      }
      recognition.onerror = (event) => {
        if(event.error==='no-speech'){setState('Listening');return}
        shouldListenRef.current = false
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') setNotice('Microphone permission was denied. Allow microphone access in your browser settings, or type your message below.')
        else if (event.error !== 'aborted') setNotice('Microphone recognition paused. Restart listening or use the optional text fallback.')
        if (!endedRef.current) setState('Paused')
      }
      recognition.onend = () => {
        if (shouldListenRef.current && !speakingRef.current && !endedRef.current && !supportRequest) {
          window.setTimeout(() => { try { recognition.start(); setState('Listening') } catch { /* a recognizer can still be winding down */ } }, 300)
        } else if (!endedRef.current && !speakingRef.current && !supportRequest) setState('Paused')
      }
    } else {
      if(microphoneAccess===false)setNotice(initialNotice||'Microphone permission is unavailable. You can continue with the text fallback below.')
      else setNotice(initialNotice||'Speech recognition is not supported in this browser. Type a message below to continue.')
    }
    const greeting = configuredGreeting
      ? configuredGreeting.replaceAll('{company}', companyName).replaceAll('{assistant}', assistantName).replaceAll('{name}', name.trim())
      : name.trim()
      ? (greetings[language] || greetings.English)(name.trim())
      : `${language === 'Hindi' ? 'नमस्ते। रणवीर पैकर्स एंड मूवर्स में आपका स्वागत है।' : language === 'Hinglish' ? 'Namaste! Ranveer Packers & Movers mein welcome.' : 'Hello, welcome to Ranveer Packers & Movers.'} ${namePrompts[language] || namePrompts.English}`
    if (!name.trim()) awaitingRef.current = 'name'
    setConversation((current) => {
      const next = { ...current, transcript: [...current.transcript, { role: 'assistant', text: greeting, at: new Date().toISOString() }] }
      latestConversationRef.current = next
      saveConversation(next)
      return next
    })
    setState('Connecting')
    const saveInterrupted=()=>{if(endedRef.current)return;const interrupted={...latestConversationRef.current,endedAt:new Date().toISOString(),status:'Interrupted',durationSeconds:Math.max(0,Math.floor((Date.now()-new Date(latestConversationRef.current.startedAt).getTime())/1000))};latestConversationRef.current=interrupted;saveConversation(interrupted);endedRef.current=true}
    window.addEventListener('pagehide',saveInterrupted)
    const timer = window.setTimeout(() => {
      if(recognition&&microphoneAccess!==false){shouldListenRef.current=true;try{recognition.start()}catch(error){if(error?.name!=='InvalidStateError'){setNotice('Could not connect to the microphone. You can continue with text.');setState('Paused')}}}
      speak(greeting)
      if (!recognition) setState('Paused')
    }, 250)
    return () => {
      window.removeEventListener('pagehide',saveInterrupted)
      window.clearTimeout(timer)
      shouldListenRef.current = false
      recognition?.stop()
      window.speechSynthesis?.cancel()
      saveInterrupted()
    }
  // This effect starts one conversation session with the selected voice settings.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submitText = (event) => {
    event.preventDefault()
    if (!draft.trim()) return
    const text = draft
    setDraft('')
    handleUserMessage(text)
  }

  const toggleMute = () => {
    const next = !mutedRef.current
    mutedRef.current = next
    setMuted(next)
    if (next && speakingRef.current) {
      window.speechSynthesis?.cancel()
      speakingRef.current = false
      if (shouldListenRef.current) startListening()
    }
  }

  const endConversation = () => {
    const elapsed=Math.max(0,Math.floor((Date.now()-new Date(latestConversationRef.current.startedAt).getTime())/1000))
    endedRef.current = true
    setDurationSeconds(elapsed)
    shouldListenRef.current = false
    window.clearTimeout(responseTimerRef.current)
    try { recognitionRef.current?.stop() } catch { /* already stopped */ }
    window.speechSynthesis?.cancel()
    updateConversation((current) => ({ ...current, endedAt: new Date().toISOString(), durationSeconds:elapsed, status: supportRequest ? 'Human handover' : 'Completed' }))
    setCallEnded(true)
    setState('Call ended')
  }
  const handleHome = () => {
    if (!endedRef.current) endConversation()
    onEnd?.()
  }

  const formatDuration=(seconds)=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
  return <main className="conversation-page voice-first-page">
    <header className="user-top"><Link to="/" className="back-brand"><span className="brand"><Logo src={companyId==='ranveer-demo'?'/logo.png':''} alt={companyName+' logo'} compact/><span><b>{companyName}</b><small>IN-BROWSER VOICE DEMO</small></span></span></Link><Badge tone="demo">LOCAL DEMO</Badge><Link className="voice-home-link" to="/" onClick={handleHome}><Home size={16}/> Home</Link><Link className="admin-link" to="/admin/calls">Call logs <ArrowRight size={15}/></Link></header>
    {callEnded?<section className="voice-ended card"><div className="ended-check"><Check size={26}/></div><span className="eyebrow">{supportRequest?'HUMAN SUPPORT REQUEST SAVED':'CONVERSATION SAVED'}</span><h1>{supportRequest?'The team can follow up.':'Thanks for speaking with us.'}</h1><p>{supportRequest?'Your request is saved in this browser for '+companyName+'. No phone transfer was made.':'Your conversation and the details you shared are saved in this browser demo.'}</p><div className="ended-summary"><span>Duration <b>{formatDuration(durationSeconds)}</b></span><span>Language <b>{language}</b></span><span>Status <b>{conversation.status}</b></span></div>{supportRequest&&<div className="voice-notice success"><ShieldCheck size={16}/>{supportRequest.reason}</div>}<details className="conversation-details"><summary>Conversation details</summary><Transcript conversation={conversation} assistantName={assistantName}/></details><div className="ended-actions"><button className="btn primary" onClick={onRestart}>Start another conversation</button><button className="btn secondary" onClick={onEnd}>Return to move setup</button></div></section>:<div className="voice-first-wrap"><div className="conversation-title"><span className="eyebrow">BROWSER VOICE DEMO - NO PHONE CALL</span><h1>Speak with {assistantName}</h1><p>Share your moving plans naturally. We will ask for details one step at a time.</p></div><section className="voice-first-card card"><div className="voice-first-meta"><Badge tone="demo">{companyName}</Badge><span className="call-duration"><span className={state==='Listening'?'live-dot':''}/>{formatDuration(durationSeconds)}</span></div><div className={'voice-orb voice-first-orb '+(state==='Listening'?'listening ':'')+(state==='Speaking'?'speaking':'')}><div className="orb-ring ring-a"/><div className="orb-ring ring-b"/><div className="orb-ring ring-c"/><div className="orb-core"><Mic size={42}/></div></div><span className={'call-state state-'+state.toLowerCase().replaceAll(' ','-')} aria-live="polite">{state}</span><h2>{assistantName}</h2><p className="voice-first-caption">{state==='Connecting'?'Connecting to your microphone...':state==='Listening'?'Listening now. Speak naturally.':state==='Thinking'?'Thinking about your move...':state==='Speaking'?'Speaking. I will listen again when I finish.':state==='Paused'?'Microphone paused. You can restart listening or type below.':'Your call is ending.'}</p><div className="voice-first-controls"><button className={state==='Listening'?'control-btn active':'control-btn'} onClick={state==='Listening'?()=>{shouldListenRef.current=false;recognitionRef.current?.stop();setState('Paused')}:startListening} disabled={!recognitionSupported||Boolean(supportRequest)}><span>{state==='Listening'?<MicOff size={20}/>:<Mic size={20}/>}</span>{state==='Listening'?'Pause microphone':'Start listening'}</button><button className={'control-btn '+(muted?'active':'')} onClick={toggleMute}><span>{muted?<MicOff size={20}/>:<Volume2 size={20}/>}</span>{muted?'Unmute voice':'Mute voice'}</button><button className="control-btn" onClick={()=>handover('Customer requested human support')} disabled={Boolean(supportRequest)}><span><Headphones size={20}/></span>Request a person</button><button className="end-btn" onClick={endConversation}><Phone size={18}/>End conversation</button></div>{notice&&<div className="voice-notice"><ShieldCheck size={16}/>{notice}</div>}<details className="conversation-details"><summary>Conversation details <span>{conversation.transcript.length} transcript entries</span></summary><Transcript conversation={conversation} assistantName={assistantName}/></details><details className="voice-fallback"><summary>{recognitionSupported?'Optional text fallback':'Speech recognition unavailable - type instead'}</summary><form className="voice-text-form" onSubmit={submitText}><label htmlFor="voice-fallback-input">Your message</label><div><input id="voice-fallback-input" value={draft} onChange={event=>setDraft(event.target.value)} placeholder="Type a moving question or detail..." disabled={Boolean(supportRequest)}/><button className="btn primary" disabled={!draft.trim()||Boolean(supportRequest)}>Send</button></div></form></details><p className="voice-capability"><Volume2 size={14}/> {recognitionSupported?'Speech recognition availability depends on your browser and microphone permission.':'Use the optional text fallback to continue.'} Browser voice is not a telephone call.</p></section></div>}
  </main>
}
function Transcript({conversation,assistantName}){return <div className="transcript transcript-review"><div className="transcript-messages">{conversation.transcript.map((message,index)=><div className={'message '+(message.role==='user'?'user-message':'ai-message')} key={message.at+'-'+index}><b>{message.role==='assistant'?assistantName:conversation.name||'Customer'} <small>{new Date(message.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></b><p>{message.text}</p></div>)}</div></div>}
