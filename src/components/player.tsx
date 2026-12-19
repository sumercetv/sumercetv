'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Brand } from './brand';
import { Icon } from './icons';
import { allowedEmbed, isPublicMedia } from '@/lib/links';
import type { Stream } from '@/lib/types';
import { track } from '@/lib/analytics';
export function Player({ stream, whatsapp = '' }: { stream: Stream; whatsapp?: string }) {
  const [started,setStarted] = useState(false);
  const [status,setStatus] = useState<'idle'|'loading'|'playing'|'paused'|'error'>('idle');
  const [attempt,setAttempt] = useState(0);
  const [muted,setMuted] = useState(true);
  const [volume,setVolume] = useState(1);
  const [full,setFull] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(()=>{ const sync=()=>setFull(document.fullscreenElement===frame.current); document.addEventListener('fullscreenchange',sync); return ()=>document.removeEventListener('fullscreenchange',sync); },[]);
  const ready = stream.enabled && stream.published && !!stream.source_url;
  const embed = stream.source_type === 'embed' && allowedEmbed(stream.source_url);
  useEffect(()=>{
    if(!started || !ready || embed) return;
    let disposed = false;
    let hls: import('hls.js').default | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    let recoveries = 0;
    const el = video.current;
    if(!el) return;
    const fail = ()=>{ if(!disposed) setStatus('error'); };
    const nativeError = ()=>{if(disposed)return;if(recoveries>=3){fail();return;}setStatus('loading');clearTimeout(retry);retry=setTimeout(()=>{if(!disposed){el!.load();void play();}},1000*2**recoveries++);};
    const playing = ()=>{ clearTimeout(watchdog); if(!disposed) setStatus('playing'); };
    const waiting = ()=>{ if(!disposed) setStatus('loading'); clearTimeout(watchdog); watchdog = setTimeout(fail,20000); };
    const paused = ()=>{ if(!disposed) setStatus('paused'); };
    const play = ()=>el.play().catch(()=>{ if(!disposed) setStatus('paused'); });
    el.addEventListener('playing',playing); el.addEventListener('waiting',waiting); el.addEventListener('stalled',waiting); el.addEventListener('pause',paused); el.addEventListener('ended',fail);
    watchdog = setTimeout(fail,25000);
    async function setup(){
      // hls.js (MSE) primero: errores y reintentos controlados en Chrome, Edge, Firefox y Android.
      // HLS nativo solo donde no hay MSE (Safari en iPhone antiguo).
      const { default: Hls } = await import('hls.js');
      if(disposed) return;
      if(!Hls.isSupported()){
        if(!el!.canPlayType('application/vnd.apple.mpegurl')){fail();return;}
        el!.src = stream.source_url;
        el!.addEventListener('error',nativeError);
        await play(); return;
      }
      hls = new Hls({ enableWorker: true, maxBufferLength: 20, manifestLoadPolicy: { default: { maxTimeToFirstByteMs: 10000, maxLoadTimeMs: 20000, timeoutRetry: { maxNumRetry: 1, retryDelayMs: 1000, maxRetryDelayMs: 4000 }, errorRetry: { maxNumRetry: 1, retryDelayMs: 1000, maxRetryDelayMs: 4000 } } } });
      hls.loadSource(stream.source_url); hls.attachMedia(el!);
      hls.on(Hls.Events.MANIFEST_PARSED,()=>{ if(!disposed) void play(); });
      hls.on(Hls.Events.ERROR,(_event,data)=>{
        if(!data.fatal || disposed) return;
        if(recoveries >= 3){ hls?.destroy(); fail(); return; }
        const delay = 1000 * 2 ** recoveries++;
        setStatus('loading');
        clearTimeout(retry);
        retry = setTimeout(()=>{ if(disposed) return; if(data.type === Hls.ErrorTypes.NETWORK_ERROR) hls?.startLoad(); else if(data.type === Hls.ErrorTypes.MEDIA_ERROR) hls?.recoverMediaError(); else { hls?.destroy(); fail(); } },delay);
      });
    }
    void setup().catch(fail);
    return ()=>{ disposed=true;clearTimeout(retry);clearTimeout(watchdog);hls?.destroy();el.removeEventListener('playing',playing);el.removeEventListener('waiting',waiting);el.removeEventListener('stalled',waiting);el.removeEventListener('pause',paused);el.removeEventListener('ended',fail);el.removeEventListener('error',nativeError);el.removeAttribute('src');el.load(); };
  },[started,ready,embed,stream.source_url,attempt]);
  function start(){setStatus('loading');setStarted(true);track('play_en_vivo',{source_type:stream.source_type});}
  function togglePlay(){const el=video.current;if(!el)return;if(status==='playing')el.pause();else void el.play().catch(()=>setStatus('paused'));}
  function toggleMute(){const el=video.current;const next=!muted;setMuted(next);if(el){el.muted=next;if(!next&&el.volume===0){el.volume=.6;setVolume(.6);}}}
  function changeVolume(v:number){const el=video.current;setVolume(v);if(el){el.volume=v;el.muted=v===0;}setMuted(v===0);}
  function toggleFull(){const el=frame.current;if(document.fullscreenElement){void document.exitFullscreen().catch(()=>{});return;}if(el?.requestFullscreen){void el.requestFullscreen().catch(()=>{});return;}
    // iPhone: solo el video puede ir a pantalla completa.
    (video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();}
  // Respaldo cuando la señal no está configurada o no carga: nunca dejar al visitante sin salida.
  const fallback = <div className="player-offline" role={status==='error' ? 'alert' : undefined}><Brand large/><h2>{ready ? 'La señal no está disponible en este momento.' : 'Nos encontramos pronto.'}</h2><p>{ready ? 'Puede ser una pausa en la transmisión. Intenta de nuevo en unos minutos o escríbenos: con gusto te atendemos.' : 'La señal en línea no está disponible en este momento. Escríbenos y con gusto te atendemos.'}</p><div className="actions player-fallback-actions">{ready && status==='error' && <button className="button button-outline" onClick={()=>{setStatus('loading');setAttempt(a=>a+1);}}>Reintentar</button>}{whatsapp && <a className="button button-yellow" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola SUMERCÉ TV, quiero información sobre la señal y la pauta.')}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18}/>Escríbenos por WhatsApp</a>}<Link className="button button-blue" href="/contacto?servicio=Publicidad">Cotizar un espacio</Link></div></div>;
  const text = !ready ? 'Señal no disponible' : embed ? 'Señal del proveedor' : ({ idle:'Señal lista para ver', loading:'Conectando con la señal…', playing:'En vivo', paused:'Pausado', error:'No se pudo conectar con la señal' }[status]);
  const controls = ready && started && !embed && status!=='error';
  // Controles dentro de la pantalla, como un televisor: siempre visibles en celular; en computador se ocultan mientras se reproduce y el cursor no está encima.
  return <div ref={frame} className={`player-shell${full?' is-full':''}`}><div className="player" data-state={controls?status:'idle'}>
    {ready && started ? embed ? <iframe src={stream.source_url} title={stream.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation"/> : <video ref={video} muted={muted} playsInline preload="none" poster={stream.poster_url && isPublicMedia(stream.poster_url) ? stream.poster_url : undefined} aria-label={stream.title} onClick={togglePlay}/> : <>{stream.poster_url && isPublicMedia(stream.poster_url) && <Image quality={85} className="player-poster" src={stream.poster_url} alt="" fill sizes="(max-width: 1200px) 100vw, 1200px"/>}{ready ? <div className="player-offline player-start">{!(stream.poster_url && isPublicMedia(stream.poster_url)) && <Brand large/>}<button className="player-big-play" onClick={start} aria-label="Ver la señal en vivo"><Icon name="play" size={34}/></button><p>Toca para ver la señal en vivo</p></div> : fallback}</>}
    {ready && started && !embed && status==='error' && <div className="player-fallback">{fallback}</div>}
    {controls && status==='loading' && <span className="player-spinner" aria-hidden="true"/>}
    {controls && <div className="player-bar">
      <button className="pc-btn" onClick={togglePlay} aria-label={status==='playing'?'Pausar':'Reproducir'} title={status==='playing'?'Pausar':'Reproducir'}><Icon name={status==='playing'?'pause':'play'} size={22}/></button>
      <button className="pc-btn" onClick={toggleMute} aria-label={muted?'Activar audio':'Silenciar'} title={muted?'Activar audio':'Silenciar'}><Icon name={muted?'mute':'volume'} size={22}/></button>
      <input className="pc-volume" type="range" min="0" max="1" step="0.05" value={muted?0:volume} aria-label="Volumen" onChange={e=>changeVolume(Number(e.target.value))}/>
      <span className={`pc-live${status==='playing'?' is-live':''}`}><span className="pc-live-dot" aria-hidden="true"/>{status==='playing'?'EN VIVO':text}</span>
      <button className="pc-btn pc-full" onClick={toggleFull} aria-label={full?'Salir de pantalla completa':'Pantalla completa'} title={full?'Salir de pantalla completa':'Pantalla completa'}><Icon name={full?'minimize':'maximize'} size={22}/></button>
    </div>}
    {controls && muted && status==='playing' && <button className="player-unmute" onClick={toggleMute}><Icon name="mute" size={18}/>Activar audio</button>}
  </div><p className="sr-only" role="status" aria-live="polite">{text}</p></div>;
}
