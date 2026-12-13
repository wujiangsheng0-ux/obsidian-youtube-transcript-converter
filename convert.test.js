const { test } = require('node:test');
const assert = require('node:assert/strict');
const { convertNote } = require('./convert');

const head = '---\ntitle: 標題与简介\nsource: "https://www.youtube.com/watch?v=Example_123"\n---\n說明\n## Transcript\n';
const cn = '**0:00** · 我们聊聊头发和软件开发。';
const t = '**0:00** · 我們聊聊頭髮和軟件開發。';

for (const [target, from, to] of [['cn', t, cn], ['t', cn, t]]) {
  test(target + ' preserves chapters, line endings, timestamps, personal notes and repeated runs', () => {
    for (const nl of ['\n', '\r\n']) {
      const raw = (head + '### 開場\n' + from + '\n## Notes\n' + from).replaceAll('\n', nl);
      const expected = raw.replace(from, to);
      assert.equal(convertNote(raw, target), expected);
      assert.equal(convertNote(expected, target), expected);
    }
  });

  test(target + ' protects links, tags, code and timeline links', () => {
    const raw = head.replace('source:', 'url:').replace('www.youtube.com/watch?v=', 'youtu.be/') +
      '> - [0:00](https://youtu.be/Example_123?t=0) ' + from + '\n' +
      '[[標題与简介]] [連結](文件與链接.md) https://example.org/資料 #標籤 `程序與开发`\n' +
      '~~~\n' + from + '\n## Notes\n~~~\n' + from;
    assert.equal(convertNote(raw, target), raw.replace(from, to).slice(0, -from.length) + to);
  });

  test(target + ' skips non-video notes, other languages, and code fences', () => {
    for (const raw of [
      head.replace('youtube.com', 'youtube.com.example.org') + from,
      head.replace('## Transcript', '## Notes') + from,
      head.replace('watch?v=Example_123', 'about') + from,
      head + '日本語の學習です\n東京大學', head + '學問은 좋다', head + 'hello',
      head, head + to, '## Transcript\n' + from,
      head.replace('## Transcript', '~~~\n## Transcript\n' + from + '\n~~~') + from
    ]) assert.equal(convertNote(raw, target), raw);
  });
}
test('disabled or unknown direction cannot edit a note', () => {
  for (const mode of [undefined, 'off', 'other']) {
    assert.equal(convertNote(head + cn + t, mode), head + cn + t);
  }
});
