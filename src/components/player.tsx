'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Brand } from './brand';
import { Icon } from './icons';
import { allowedEmbed, isPublicMedia } from '@/lib/links';
import type { Stream } from '@/lib/types';
import { track } from '@/lib/analytics';
type HlsPlayer = import('hls.js').default;
// Punto en vivo: el que calcula hls.js o, en HLS nativo, unos segundos antes del final de lo disponible.
function livePoint(el: HTMLVideoElement, hls: HlsPlayer | null){const sync=hls?.liveSyncPosition;if(typeof sync==='number'&&Number.isFinite(sync))return sync;const s=el.seekable;return s.length?Math.max(s.start(s.length-1),s.end(s.length-1)-6):null;}
function liveGap(el: HTMLVideoElement, hls: HlsPlayer | null){const p=livePoint(el,hls);return p===null?0:p-el.currentTime;}
export function Player({ stream, whatsapp = '' }: { stream: Stream; whatsapp?: string }) {
  const [started,setStarted] = useState(false);
  const [status,setStatus] = useState<'idle'|'loading'|'playing'|'paused'|'error'>('idle');
  const [attempt,setAttempt] = useState(0);
  const [muted,setMuted] = useState(true);
  const [volume,setVolume] = useState(1);
  const [full,setFull] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<import('hls.js').default | null>(null);
  const [behind,setBehind] = useState(false);
  // Pausa hecha por la persona (botón). Cualquier otra pausa es del navegador y se reanuda sola en vivo.
  const userPaused = useRef(false);
  // Reconexiones completas seguidas (se reinician cuando la señal vuelve a reproducirse).
  const reconnects = useRef(0);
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
    // Corte de la señal o lista terminada: reconectar desde cero hasta 6 veces (2 s, 4 s, … hasta 15 s) antes de mostrar el error.
    const reconnect = ()=>{ if(disposed) return; if(reconnects.current>=6){ fail(); return; } const wait=Math.min(15000,2000*2**reconnects.current++); setStatus('loading'); clearTimeout(retry); retry=setTimeout(()=>{ if(!disposed) setAttempt(a=>a+1); },wait); };
    const nativeError = ()=>{if(disposed)return;if(recoveries>=3){reconnect();return;}setStatus('loading');clearTimeout(retry);retry=setTimeout(()=>{if(!disposed){el!.load();void play();}},1000*2**recoveries++);};
    const playing = ()=>{ clearTimeout(watchdog); recoveries=0; reconnects.current=0; userPaused.current=false; if(!disposed) setStatus('playing'); };
    const waiting = ()=>{ if(!disposed) setStatus('loading'); clearTimeout(watchdog); watchdog = setTimeout(reconnect,20000); };
    // El navegador pausa el video (pestaña oculta, ahorro de energía, otro audio): volver al vivo en cuanto se pueda.
    const resumeLive = ()=>{ if(disposed || userPaused.current || document.visibilityState!=='visible') return; const p=livePoint(el,hls ?? null); if(p!==null && p-el.currentTime>10) el.currentTime=p; if(el.paused) void play(); };
    const paused = ()=>{ if(disposed) return; if(userPaused.current){ setStatus('paused'); return; } setTimeout(resumeLive,800); };
    const visible = ()=>{ if(document.visibilityState==='visible') resumeLive(); };
    document.addEventListener('visibilitychange',visible);
    const play = ()=>el.play().catch(()=>{ if(!disposed) setStatus('paused'); });
    el.addEventListener('playing',playing); el.addEventListener('waiting',waiting); el.addEventListener('stalled',waiting); el.addEventListener('pause',paused); el.addEventListener('ended',reconnect);
    // Atraso respecto a la señal en vivo: más de 10 s por detrás del punto en vivo cuenta como diferido.
    const lag = ()=>{ if(!disposed) setBehind(liveGap(el,hls ?? null) > 10); };
    el.addEventListener('timeupdate',lag);
    watchdog = setTimeout(reconnect,25000);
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
      hlsRef.current = hls; hls.loadSource(stream.source_url); hls.attachMedia(el!);
      hls.on(Hls.Events.MANIFEST_PARSED,()=>{ if(!disposed) void play(); });
      hls.on(Hls.Events.ERROR,(_event,data)=>{
        if(!data.fatal || disposed) return;
        if(recoveries >= 3){ hls?.destroy(); reconnect(); return; }
        const delay = 1000 * 2 ** recoveries++;
        setStatus('loading');
        clearTimeout(retry);
        retry = setTimeout(()=>{ if(disposed) return; if(data.type === Hls.ErrorTypes.NETWORK_ERROR) hls?.startLoad(); else if(data.type === Hls.ErrorTypes.MEDIA_ERROR) hls?.recoverMediaError(); else { hls?.destroy(); reconnect(); } },delay);
      });
    }
    void setup().catch(fail);
    return ()=>{ disposed=true;hlsRef.current=null;document.removeEventListener('visibilitychange',visible);el.removeEventListener('timeupdate',lag);clearTimeout(retry);clearTimeout(watchdog);hls?.destroy();el.removeEventListener('playing',playing);el.removeEventListener('waiting',waiting);el.removeEventListener('stalled',waiting);el.removeEventListener('pause',paused);el.removeEventListener('ended',reconnect);el.removeEventListener('error',nativeError);el.removeAttribute('src');el.load(); };
  },[started,ready,embed,stream.source_url,attempt]);
  function start(){setStatus('loading');setStarted(true);track('play_en_vivo',{source_type:stream.source_type});}
  function goLive(){const el=video.current;if(!el)return;const p=livePoint(el,hlsRef.current);if(p!==null&&p-el.currentTime>2)el.currentTime=p;setBehind(false);void el.play().catch(()=>setStatus('paused'));}
  // Como un televisor: al reanudar se vuelve a la señal en vivo, no al punto donde se pausó.
  function togglePlay(){const el=video.current;if(!el)return;if(status==='playing'){userPaused.current=true;el.pause();}else{userPaused.current=false;goLive();}}
  function toggleMute(){const el=video.current;const next=!muted;setMuted(next);if(el){el.muted=next;if(!next&&el.volume===0){el.volume=.6;setVolume(.6);}}}
  function changeVolume(v:number){const el=video.current;setVolume(v);if(el){el.volume=v;el.muted=v===0;}setMuted(v===0);}
  function toggleFull(){const el=frame.current;if(document.fullscreenElement){void document.exitFullscreen().catch(()=>{});return;}if(el?.requestFullscreen){void el.requestFullscreen().catch(()=>{});return;}
    // iPhone: solo el video puede ir a pantalla completa.
    (video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();}
  // Respaldo cuando la señal no está configurada o no carga: nunca dejar al visitante sin salida.
  const fallback = <div className="player-offline" role={status==='error' ? 'alert' : undefined}><Brand large/><h2>{ready ? 'La señal no está disponible en este momento.' : 'Nos encontramos pronto.'}</h2><p>{ready ? 'Puede ser una pausa en la transmisión. Intenta de nuevo en unos minutos o escríbenos: con gusto te atendemos.' : 'La señal en línea no está disponible en este momento. Escríbenos y con gusto te atendemos.'}</p><div className="actions player-fallback-actions">{ready && status==='error' && <button className="button button-outline" onClick={()=>{reconnects.current=0;setStatus('loading');setAttempt(a=>a+1);}}>Reintentar</button>}{whatsapp && <a className="button button-yellow" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola SUMERCÉ TV, quiero información sobre la señal y la pauta.')}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18}/>Escríbenos por WhatsApp</a>}<Link className="button button-blue" href="/contacto?servicio=Publicidad">Cotizar un espacio</Link></div></div>;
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
      {status==='playing'&&behind ? <button className="pc-live pc-behind" onClick={goLive}><span className="pc-live-dot" aria-hidden="true"/>DIFERIDO · volver al vivo</button> : <span className={`pc-live${status==='playing'?' is-live':''}`}><span className="pc-live-dot" aria-hidden="true"/>{status==='playing'?'EN VIVO':text}</span>}
      <button className="pc-btn pc-full" onClick={toggleFull} aria-label={full?'Salir de pantalla completa':'Pantalla completa'} title={full?'Salir de pantalla completa':'Pantalla completa'}><Icon name={full?'minimize':'maximize'} size={22}/></button>
    </div>}
    {controls && muted && status==='playing' && <button className="player-unmute" onClick={toggleMute}><Icon name="mute" size={18}/>Activar audio</button>}
  </div><p className="sr-only" role="status" aria-live="polite">{text}</p></div>;
}
