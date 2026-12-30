const OpenCC = require('opencc-js');
const converters = new Map();

function converterFor(target) {
  if (!converters.has(target)) {
    const from = target === 'cn' ? 't' : 'cn';
    converters.set(target, OpenCC.Converter({ from, to: target }));
  }
  return converters.get(target);
}

function isYouTubeClip(header) {
  const fields = header.matchAll(/^(?:source|url):[ \t]*['"]?(https?:\/\/[^\s'"]+)/gmi);
  for (const [, value] of fields) {
    let url;
    try { url = new URL(value); } catch { continue; }
    const host = url.hostname.replace(/^www\./, '');
    let id;
    if (host === 'youtu.be') id = url.pathname.split('/')[1];
    else if (/^(?:(?:m|music)\.)?youtube(?:-nocookie)?\.com$/.test(host)) {
      id = url.pathname === '/watch' ? url.searchParams.get('v')
        : url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1];
    }
    if (/^[\w-]{11}$/.test(id || '')) return true;
  }
  return false;
}

// Keep timestamps, link targets, Obsidian references and inline code intact.
const tokens = /(`+)[^`]*?\1|\[\[.*?\]\]|!?\[(?:[^\]\\]|\\.)*\](?:\((?:[^()\r\n]|\([^()]*\))*\)|\[[^\]]*\])|<[^>]*>|https?:\/\/[^\s<>]+|#[\p{L}\p{N}_/-]+|[\p{Script=Han}]+/gu;
const han = /^\p{Script=Han}/u;
const foreign = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function inspectNote(raw, target) {
  const skip = status => ({ text: raw, status });
  if (target !== 'cn' && target !== 't') return skip('unchanged');
  const front = raw.match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?\n/m);
  if (!front || front.index !== 0 || !isYouTubeClip(front[1])) return skip('no-source');
  const lines = raw.slice(front[0].length).split(/(?<=\n)/);
  let inside = false, hasContent = false, fence = '', otherLetters = 0, chinese = 0;
  const candidates = [];
  for (const [i, line] of lines.entries()) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (marker && marker[1].startsWith(fence) && marker[1] === line.trim()) fence = '';
      continue;
    }
    if (marker) { fence = marker[1]; continue; }
    if (/^ {0,3}#{1,2}[ \t]/.test(line)) {
      if (inside) break;
      inside = /^##[ \t]+Transcript[ \t]*$/i.test(line.trim());
      continue;
    }
    if (!inside || !line.trim() || /^ {0,3}(?:#{3,6}\s|\[.+?\]:\s)/.test(line)) continue;
    hasContent = true;
    // Do not treat Japanese or Korean subtitles as traditional Chinese.
    const plain = line.replace(tokens, part => han.test(part) ? part : '');
    otherLetters += (plain.match(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu) || []).length;
    chinese += (plain.match(/\p{Script=Han}/gu) || []).length;
    if (!foreign.test(plain)) candidates.push(i);
  }
  if (!inside) return skip('no-heading');
  if (!hasContent) return skip('no-content');
  if (!chinese || otherLetters * 10 > chinese) return skip('no-chinese');
  const convert = converterFor(target);
  for (const i of candidates) {
    lines[i] = lines[i].replace(tokens, part => han.test(part) ? convert(part) : part);
  }
  const text = front[0] + lines.join('');
  return { text, status: text === raw ? 'unchanged' : 'changed' };
}

function convertNote(raw, target) {
  return inspectNote(raw, target).text;
}

module.exports = { convertNote, inspectNote };
