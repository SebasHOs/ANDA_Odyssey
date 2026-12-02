// Cada efecto tiene envolvente corta. El contexto nace dentro de un gesto del usuario.
export class FinalAudio {
  unlock() {
    if (document.hidden) return;
    this.activated=true;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx && Audio) this.ctx = new Audio();
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch { /* El final también se puede jugar en silencio. */ }
  }
  tone(hz, length, gain = 0.05, type = 'sine', offset = 0, endHz = hz) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || document.hidden) return;
    const osc = ctx.createOscillator(), env = ctx.createGain(), t = ctx.currentTime + offset;
    osc.type = type;
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(endHz,t+length);
    env.gain.setValueAtTime(0.0001,t);
    env.gain.exponentialRampToValueAtTime(gain,t+0.015);
    env.gain.exponentialRampToValueAtTime(0.0001,t+length);
    osc.connect(env); env.connect(ctx.destination);
    osc.start(t); osc.stop(t+length);
    osc.onended = () => { osc.disconnect(); env.disconnect(); };
  }
  static() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || document.hidden) return;
    const buf = ctx.createBuffer(1,Math.ceil(ctx.sampleRate*0.24),ctx.sampleRate);
    const samples = buf.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = (Math.random()*2-1)*0.085*(1-i/samples.length);
    const signal = ctx.createBufferSource(); signal.buffer = buf; signal.connect(ctx.destination);
    signal.onended = () => signal.disconnect(); signal.start();
  }
  async playLine(name,valid,done,distort=false) {
    const ctx=this.ctx;
    if(!ctx || !this.activated || !valid())return 0;
    const abort=new AbortController(), timeout=setTimeout(()=>abort.abort(),4500);
    try {
      const response=await fetch('/assets/final/voz-'+name+'.wav',{signal:abort.signal});
      if(!response.ok || !valid())return 0;
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
      if(!valid())return 0;
      this.stopVoiceClip();
      const source=ctx.createBufferSource(),meter=ctx.createAnalyser();
      source.buffer=buffer;meter.fftSize=256;
      source.connect(meter);meter.connect(ctx.destination);
      this.voiceSource=source;this.meter=meter;this.samples=new Uint8Array(meter.fftSize);
      if(distort){
        const now=ctx.currentTime;
        source.playbackRate.setValueAtTime(1,now);
        source.playbackRate.linearRampToValueAtTime(.92,now+buffer.duration*.60);
        source.playbackRate.linearRampToValueAtTime(.77,now+buffer.duration);
      }
      source.onended=()=>{if(this.voiceSource===source)this.stopVoiceClip();if(valid())done();};
      source.start();return buffer.duration*(distort?1.12:1);
    }catch{return 0;}finally{clearTimeout(timeout);}
  }
  voiceLevel() {
    if(!this.meter)return 0;
    this.meter.getByteTimeDomainData(this.samples);
    let energy=0;
    for(const value of this.samples)energy+=((value-128)/128)**2;
    return Math.min(1,Math.sqrt(energy/this.samples.length)*5);
  }
  stopVoiceClip() {
    const s=this.voiceSource;
    if(!s)return;
    s.onended=null;try{s.stop();}catch{/* Ya terminó. */}
    s.disconnect();this.meter.disconnect();this.voiceSource=this.meter=null;
  }
  breath(stress=0) {
    const ctx=this.ctx;
    if (!ctx || ctx.state!=='running' || document.hidden)return;
    if(!this.air) {
      this.air=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const noise=this.air.getChannelData(0);
      for(let i=0;i<noise.length;i++)noise[i]=Math.random()*2-1;
    }
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    const t=ctx.currentTime,span=0.95-stress*0.25;
    source.buffer=this.air;source.loop=true;filter.type='bandpass';filter.Q.value=0.8;
    filter.frequency.setValueAtTime(600,t);filter.frequency.linearRampToValueAtTime(1150,t+span*0.4);
    gain.gain.setValueAtTime(0.001,t);gain.gain.linearRampToValueAtTime(0.075+stress*0.055,t+span*.30);
    gain.gain.exponentialRampToValueAtTime(0.001,t+span);
    source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};source.start(t);source.stop(t+span);
  }
  clang() { this.tone(610,0.22,0.018,'triangle',0,370); this.tone(937,0.16,0.012,'sine',0.05); }
  pulse(n) { this.tone(76,0.18,0.07+(n-7)*0.03,'sine',0,44); this.tone(62,0.21,0.07,'sine',0.22,36); }
  alarm() { this.tone(286,0.65,0.07,'sawtooth',0,440); this.tone(286,0.8,0.06,'sawtooth',0.7,440); }
  chime() { this.tone(587,0.22,0.06); this.tone(784,0.44,0.045,'sine',0.14); }
  close() { this.ctx?.close().catch(() => {}); }
}
