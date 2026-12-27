// Each cue occupies a two-second slot in the compressed audio sprite.
const cues = {
  goal: [0, 1.35],
  red: [2, 1.25],
  penalty: [4, 0.29],
  injury: [6, 0.45],
  whistle: [8, 1],
};

export function createMatchAudio(enabled) {
  let context, buffer, loading;
  const playing = new Map();

  function unlock() {
    if (!enabled) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context ??= new AudioContext();
      void context.resume().catch(() => {});
      loading ??= fetch(new URL('./match-effects.mp3?v=1.21', import.meta.url))
        .then(response => {
          if (!response.ok) throw new Error('Could not load match effects');
          return response.arrayBuffer();
        })
        .then(data => context.decodeAudioData(data))
        .then(decoded => { buffer = decoded; })
        .catch(() => { loading = undefined; });
    } catch {
      // Audio support is optional. The match can continue silently.
    }
  }

  function stop() {
    for (const source of playing.values()) source.stop();
    playing.clear();
  }

  function play(cue) {
    if (!enabled || !context || !cues[cue]) return;
    if (!buffer) return;
    if (context.state !== 'running') return;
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
