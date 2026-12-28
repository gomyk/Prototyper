import Phaser from '/vendor/phaser.js';
import { ENEMY_MIX, enemyGain, createEnemyMixer } from './enemy-audio.js';
const MIX = {
  ...ENEMY_MIX,
  'cart-wood':.36, 'map-cloth':.42,
  hit: 0.83, claw: 0.78, dagger: 0.76, bow: 0.77, spell: 0.72, thorn: 0.74, loot: 0.55,
  hurt: 0.67, fall: 0.72, revive: 0.77, 'revive-short': 0.77,
  'skill-guard': 0.89, 'skill-roar': 0.85, 'skill-grace': 0.77,
  'skill-salve': 0.74, 'skill-ambush': 0.89, 'skill-snare': 0.83, 'quest-next': 0.42,
  'quest-accept': 0.57, 'quest-complete': 0.68, 'level-up': 0.77,
};
const EFFECTS = Object.keys(MIX);
const VARIED = new Set([...Object.keys(ENEMY_MIX), 'hit', 'claw', 'dagger', 'bow', 'spell', 'thorn', 'hurt']);
const RATES = [1, 0.967, 1.029, 0.985];

export function createEngine(canvas) {
  const mount = canvas.parentElement;
  function renderSize() {
    const w = Math.max(1, mount.clientWidth);
    const h = Math.max(1, mount.clientHeight);
    // Limit the extra work on large displays without reducing CSS resolution.
    const scale = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3200000 / (w*h))));
    return { width: Math.round(w*scale), height: Math.round(h*scale) };
  }
  return new Promise(resolve => {
    let update = () => {};
    let tap = () => {};
    const mix = createEnemyMixer();
    let cue = 0;
    let signalId=0;
    function cancelSignal(){signalId++;}
    let volume = 1, enemyVolume = 1;

    class Wellside extends Phaser.Scene {
      constructor() {
        super('wellside');
      }

      preload() {
        for (const effect of EFFECTS) this.load.audio(effect, '/src/audio/' + effect + '.wav');
      }

      create() {
        const view = this.textures.createCanvas('wellside-view', this.scale.width, this.scale.height);
        this.add.image(0, 0, view).setOrigin(0);
        const resize = () => {
          const { width, height } = renderSize();
          if (width === this.scale.width && height === this.scale.height) return;
          this.scale.resize(width, height);
          view.setSize(width, height);
        };
        const observer = new ResizeObserver(resize);
        observer.observe(mount);
        window.addEventListener('resize', resize);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
          observer.disconnect();
          window.removeEventListener('resize', resize);
        });
        this.input.on(Phaser.Input.Events.POINTER_UP, pointer => {
          const rect = canvas.getBoundingClientRect();
          const sx = rect.width / this.scale.width, sy = rect.height / this.scale.height;
          if (Math.hypot((pointer.upX - pointer.downX) * sx, (pointer.upY - pointer.downY) * sy) > 14) return;
          tap(rect.left + pointer.x * sx, rect.top + pointer.y * sy);
        });
        canvas.dataset.engine = 'Phaser ' + Phaser.VERSION;
        canvas.dataset.sfx = String(EFFECTS.filter(effect => this.cache.audio.exists(effect)).length);
        resolve({
          surface: view.getCanvas(),
          run(frame, onTap) { update = frame; tap = onTap; },
          mute: value => {if(value)cancelSignal();this.sound.setMute(value);},
          cancelSignal,
          signal: (pulses,after) => {
            const id=++signalId;
            const key='quest-next';
            if(document.hidden || this.sound.mute || !volume || !this.cache.audio.exists(key))return;
            if(after){
              const last=pulses.at(-1);
              this.time.delayedCall(last.delay+last.duration+60,()=>{
                if(id===signalId && !document.hidden && !this.sound.mute && volume>0)after();
              });
            }
            for(const {delay,duration,tag} of pulses){
              this.time.delayedCall(delay,()=>{
                if(id!==signalId || document.hidden || this.sound.mute || !volume)return;
                const rate=385/duration; // length of the existing switch click in ms
                if(this.sound.play(key,{rate,volume:volume*MIX[key]})){
                  canvas.dataset.lastSound=tag??(duration>230?'horn-long':'horn-short');
                }
              });
            }
          },
          volume: value => { volume = Math.max(0, Math.min(1, value)); },
          enemyVolume: value => { enemyVolume = value; },
          play: effects => {
            if (this.sound.mute || volume === 0) return;
            const ready = mix(effects.filter(effect => enemyGain(effect, enemyVolume) > 0 &&
              this.cache.audio.exists(effect)), performance.now());
            if (!ready.length) return;
            const headroom = Math.min(1, 1.15 / Math.sqrt(ready.length));
            const sequence = ready.includes('quest-complete') && ready.includes('level-up');
            for (const effect of ready) {
              if (effect === 'level-up' && sequence) {
                this.time.delayedCall(1900, () => {
                  if (!document.hidden && !this.sound.mute && volume > 0 && this.sound.play('level-up', { volume: volume * MIX['level-up'] })) {
                    canvas.dataset.lastSound = 'level-up';
                  }
                });
                continue;
              }
              const rate = VARIED.has(effect) ? RATES[cue++ % RATES.length] : 1;
              if (this.sound.play(effect, { volume: volume * enemyGain(effect, enemyVolume) * MIX[effect] * headroom, rate })) {
                canvas.dataset.lastSound = effect;
              }
            }
          },
        });
      }

      update(time) {
        update(time);
      }
    }

    new Phaser.Game({
      type: Phaser.CANVAS,
      canvas,
      ...renderSize(),
      scale: { mode: Phaser.Scale.NONE },
      pixelArt: false,
      autoFocus: false,
      disableContextMenu: true,
      banner: false,
      backgroundColor: '#272727',
      scene: [Wellside],
    });
  });
}
