import Phaser from '/vendor/phaser.js';
const MIX = {
  hit: 0.83, claw: 0.78, dagger: 0.76, bow: 0.77, spell: 0.72, thorn: 0.74, loot: 0.55,
  hurt: 0.67, fall: 0.72, revive: 0.77, 'revive-short': 0.77,
  'skill-guard': 0.89, 'skill-roar': 0.85, 'skill-grace': 0.77,
  'skill-salve': 0.74, 'skill-ambush': 0.89, 'skill-snare': 0.83, 'quest-next': 0.42,
  'quest-accept': 0.57, 'quest-complete': 0.68, 'level-up': 0.77,
};
const EFFECTS = Object.keys(MIX);
const VARIED = new Set(['hit', 'claw', 'dagger', 'bow', 'spell', 'thorn', 'hurt']);
const RATES = [1, 0.967, 1.029, 0.985];

export function createEngine(canvas) {
  const mount = canvas.parentElement;
  return new Promise(resolve => {
    let update = () => {};
    let tap = () => {};
    let cue = 0;
    let volume = 1;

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
          const width = Math.max(1, mount.clientWidth);
          const height = Math.max(1, mount.clientHeight);
          if (width === this.scale.width && height === this.scale.height) return;
          this.scale.resize(width, height);
          view.setSize(width, height);
        };
        const observer = new ResizeObserver(resize);
        observer.observe(mount);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => observer.disconnect());
        this.input.on(Phaser.Input.Events.POINTER_UP, pointer => {
          if (pointer.getDistance() > 14) return;
          const rect = canvas.getBoundingClientRect();
          tap(rect.left + pointer.x * rect.width / this.scale.width, rect.top + pointer.y * rect.height / this.scale.height);
        });
        canvas.dataset.engine = 'Phaser ' + Phaser.VERSION;
        canvas.dataset.sfx = String(EFFECTS.filter(effect => this.cache.audio.exists(effect)).length);
        resolve({
          surface: view.getCanvas(),
          run(frame, onTap) { update = frame; tap = onTap; },
          mute: value => this.sound.setMute(value),
          volume: value => { volume = Math.max(0, Math.min(1, value)); },
          play: effects => {
            if (this.sound.mute || volume === 0) return;
            const ready = [...new Set(effects)].filter(effect => this.cache.audio.exists(effect));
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
              if (this.sound.play(effect, { volume: volume * MIX[effect] * headroom, rate })) {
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
      width: Math.max(1, mount.clientWidth),
      height: Math.max(1, mount.clientHeight),
      scale: { mode: Phaser.Scale.NONE },
      pixelArt: true,
      autoFocus: false,
      disableContextMenu: true,
      banner: false,
      backgroundColor: '#272727',
      scene: [Wellside],
    });
  });
}
