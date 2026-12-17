import React from 'react'

export default function Logo({src='/logo.png',alt='Ranveer Packers & Movers logo',className='',compact=false}) {
  return <span className={`logo-frame ${compact?'logo-compact':''} ${className}`.trim()}>{src?<img src={src} alt={alt} onError={event=>{event.currentTarget.style.display='none'}}/>:<span className="logo-placeholder" aria-label={alt}>{alt.trim().charAt(0).toUpperCase()||'C'}</span>}</span>
}
