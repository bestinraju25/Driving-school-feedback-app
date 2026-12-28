// Cuts a stretch out of a long audio file in the browser and saves it as a small MP3 that fades in and out.
import { Mp3Encoder } from '@breezystack/lamejs';
export const length = file => new Promise((ok, no) => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => { ok(a.duration); URL.revokeObjectURL(a.src); }; a.onerror = () => no(Error('audio')); a.src = URL.createObjectURL(file); });
export async function trim(file, total, from, secs) {
  // an MP3 can be cut before decoding, which keeps an hour-long file from filling a phone's memory
  const mp3 = /mpeg|mp3/.test(file.type) || /\.mp3$/i.test(file.name), lead = mp3 && file.size > 8e6 ? Math.max(0, from - 2) : 0;
  const part = lead || (mp3 && file.size > 8e6) ? file.slice(Math.floor(lead / total * file.size), Math.ceil(Math.min(1, (from + secs + 4) / total) * file.size)) : file;
  const ctx = new OfflineAudioContext(2, 44100, 44100), pcm = await ctx.decodeAudioData(await part.arrayBuffer()).catch(() => { throw Error('audio'); });
  const sr = 44100, a = Math.floor((from - lead) * sr), n = Math.min(Math.floor(secs * sr), pcm.length - a), fade = Math.min(sr * 2.5, n / 3), ch = [0, pcm.numberOfChannels > 1 ? 1 : 0].map(c => pcm.getChannelData(c));
  if (n < sr) throw Error('audio');
  const enc = new Mp3Encoder(2, sr, 112), out = [], B = 1152;
  for (let i = 0; i < n; i += B) {
    const m = Math.min(B, n - i), [l, r] = ch.map(d => { const o = new Int16Array(m); for (let k = 0; k < m; k++) { const p = i + k, g = Math.min(1, p / fade, (n - p) / fade); o[k] = Math.max(-1, Math.min(1, d[a + p])) * g * 32767; } return o; });
    out.push(enc.encodeBuffer(l, r)); if (i % (B * 200) === 0) await new Promise(q => setTimeout(q)); // let the page breathe
  }
  out.push(enc.flush()); return new Blob(out, { type: 'audio/mpeg' });
}
