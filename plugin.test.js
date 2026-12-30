const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

const raw = '---\nurl: https://youtu.be/Example_123\n---\n## Transcript\n我们来学习软件开发。';
const traditional = raw.replace('我们来学习软件开发。', '我們來學習軟件開發。');

async function setup() {
  const events = {}, commands = {}, queue = new Set(), backups = [], notices = [];
  const file = { extension: 'md', basename: 'sample', text: raw };
  const vault = {
    on: (name, cb) => { events[name] = cb; },
    read: async f => f.text,
    process: async (f, cb) => { f.text = cb(f.text); },
    adapter: { getBasePath: () => '/example/vault' }
  };
  const disk = {
    mkdir: async () => {},
    writeFile: async (_path, data) => backups.push(data)
  };
  class Plugin {
    constructor() {
      this.app = { vault, workspace: { onLayoutReady: cb => cb(), getActiveFile: () => file } };
      this.manifest = require('./manifest.json');
    }
    loadData() { return this.data; }
    saveData(data) { this.data = data; }
    addSettingTab(tab) { this.tab = tab; }
    addCommand(cmd) { commands[cmd.id] = cmd.callback; }
    registerEvent() {}
  }
  class TFile {}
  Object.setPrototypeOf(file, TFile.prototype);
  class Setting {
    setName() { return this; }
    setDesc() { return this; }
    setHeading() { return this; }
    addDropdown(cb) {
      cb({ addOptions() { return this; }, setValue() { return this; }, onChange() {} });
      return this;
    }
  }
  class Notice { constructor(text) { notices.push(text); } }
  const obsidian = { Plugin, TFile, PluginSettingTab: class {}, Notice, Setting };
  const context = {
    module: {}, URL, Object, console,
    require: id => id === 'obsidian' ? obsidian : id === 'node:fs/promises' ? disk : require(id),
    setTimeout: (cb, delay) => {
      if (delay < 60000) queue.add(cb);
      return cb;
    },
    clearTimeout: cb => queue.delete(cb)
  };
  const entry = process.env.TEST_BUNDLE === '1' ? 'dist/main.js' : 'plugin.js';
  vm.runInNewContext(fs.readFileSync(entry, 'utf8'), context);
  const plugin = new context.module.exports();
  await plugin.onload();
  return { plugin, events, file, commands, queue, backups, disk, notices };
}

test('settings render two public forms and the project once, without attaching note data', async () => {
  const { plugin, backups } = await setup();
  const links = [], texts = [];
  class Element {
    childElementCount = 0;
    empty() { links.length = texts.length = this.childElementCount = 0; }
    createEl(tag, options = {}) {
      this.childElementCount++;
      if (options.text) texts.push(options.text);
      if (tag === 'a') links.push(options.href);
      return new Element();
    }
    createSpan(options) { return this.createEl('span', options); }
  }
  plugin.tab.containerEl = new Element();
  plugin.tab.display();
  plugin.tab.display();
  const project = 'https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter';
  const forms = ['bug_report.yml', 'feature_request.yml'];
  const urls = forms.map(name => project + '/issues/new?template=' + name);
  assert.deepEqual(links, [...urls, project]);
  const readme = fs.readFileSync('README.md', 'utf8');
  for (const [i, name] of forms.entries()) {
    assert.ok(fs.existsSync('.github/ISSUE_TEMPLATE/' + name));
    assert.ok(readme.includes(urls[i]));
  }
  assert.ok(texts.some(text => text.includes(plugin.manifest.version) && text.includes('公开')));
  assert.equal(plugin.mode, 'off');
  assert.deepEqual(backups, []);
});

test('manual no-ops give specific guidance without editing the file or creating backups', async () => {
  const { file, commands, notices, backups } = await setup();
  for (const [input, hint] of [
    ['', '笔记为空'],
    ['## Transcript\n頭髮', 'source 或 url'],
    [traditional.replace('## Transcript', '## 逐字稿'), '未找到逐字稿'],
    [traditional.replace('我們來學習軟件開發。', '\n## Notes\n我自己的筆記'), '没有正文'],
    [traditional.replace('我們來學習軟件開發。', 'English only'), '中文正文'],
    [raw, '没有需要转换的文字']
  ]) {
    file.text = input;
    await commands['simplify-current']();
    assert.ok(notices.pop().includes(hint), hint);
    assert.equal(file.text, input);
  }
  file.extension = 'png';
  await commands['simplify-current']();
  assert.match(notices.pop(), /Markdown/);
  assert.deepEqual(backups, []);
  assert.deepEqual(notices, []);
});

test('automatic skips stay quiet and a delayed transcript can still be converted', async () => {
  const { plugin, events, file, queue, backups, notices } = await setup();
  await plugin.setMode('cn');
  file.text = '## Transcript\n頭髮';
  events.create(file);
  await [...queue][0]();
  assert.equal(queue.size, 0);
  file.text = traditional.split('## Transcript')[0];
  events.create(file);
  await [...queue][0]();
  assert.deepEqual(notices, []);
  assert.deepEqual(backups, []);
  file.text = traditional;
  events.modify(file);
  await [...queue][0]();
  assert.equal(file.text, raw);
  assert.deepEqual(backups, [traditional]);
  assert.equal(notices.length, 1);
});

test('fresh install is manual, automatic traditional conversion backs up original', async () => {
  const { plugin, events, file, queue, backups } = await setup();
  events.create(file);
  assert.equal(queue.size, 0);
  await plugin.setMode('t');
  events.create(file);
  await [...queue][0]();
  assert.equal(file.text, traditional);
  assert.deepEqual(backups, [raw]);
  assert.equal(queue.size, 0);
});

test('manual action cancels pending conversion, and does not change default', async () => {
  const { plugin, events, file, commands, queue } = await setup();
  await plugin.setMode('cn');
  events.create(file);
  await commands['traditional-current']();
  assert.equal(queue.size, 0);
  assert.equal(file.text, traditional);
  assert.equal(plugin.mode, 'cn');
});

test('failed backup or concurrent edit prevents stale write', async () => {
  const { plugin, file, disk } = await setup();
  disk.writeFile = async () => { throw Error('disk full'); };
  await assert.rejects(plugin.convertFile(file, 't'), /disk full/);
  assert.equal(file.text, raw);
  disk.writeFile = async () => { file.text += ' new text'; };
  await assert.rejects(plugin.convertFile(file, 't'), /changed/);
  assert.equal(file.text, raw + ' new text');
});
