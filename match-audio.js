// Each cue occupies a two-second slot in the compressed audio sprite.
const cues = {
  goal: [0, 1.35],
  red: [2, 1.9],
  penalty: [4, 0.29],
  injury: [6, 1.9],
  whistle: [8, 1],
};

export function createMatchAudio(enabled) {
  let context, buffer, loading, ready;
  let generation = 0;
  const playing = new Map();

  function unlock() {
    if (!enabled) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context ??= new AudioContext();
      const resume = context.state === 'running' ? Promise.resolve() : context.resume();
      loading ??= fetch(new URL('./match-effects.mp3?v=1.22', import.meta.url))
        .then(response => {
          if (!response.ok) throw new Error('Could not load match effects');
          return response.arrayBuffer();
        })
        .then(data => context.decodeAudioData(data))
        .then(decoded => { buffer = decoded; })
        .catch(() => { loading = undefined; });
      ready = Promise.all([resume, loading]).catch(() => {});
    } catch {
      // Audio support is optional. The match can continue silently.
    }
  }

  function stop() {
    generation++;
    for (const source of playing.values()) source.stop();
    playing.clear();
  }

  function play(cue) {
    if (!enabled || !context || !cues[cue]) return;
    if (buffer && context.state === 'running') {
      playReady(cue);
      return;
    }
    const requested = performance.now();
    const current = generation;
    void ready?.then(() => {
      if (enabled && current === generation && performance.now() - requested < 900 &&
          buffer && context.state === 'running') playReady(cue);
    });
  }

  function playReady(cue) {
    const source = context.createBufferSource();
    const volume = context.createGain();
    volume.gain.value = 0.65;
    source.buffer = buffer;
    source.connect(volume).connect(context.destination);
    playing.get(cue)?.stop();
    playing.set(cue, source);
    source.onended = () => {
      source.disconnect();
      volume.disconnect();
      if (playing.get(cue) === source) playing.delete(cue);
    };
    source.start(0, ...cues[cue]);
  }

  return {
    unlock,
    play,
    stop,
    setEnabled(value) {
      enabled = value;
      if (value) unlock();
      else stop();
    },
  };
}
