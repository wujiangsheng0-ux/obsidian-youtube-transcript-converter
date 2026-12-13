const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

const raw = '---\nurl: https://youtu.be/Example_123\n---\n## Transcript\n我们来学习软件开发。';
const traditional = raw.replace('我们来学习软件开发。', '我們來學習軟件開發。');

async function setup() {
  const events = {}, commands = {}, queue = new Set(), backups = [];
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
      this.manifest = { id: 'test' };
    }
    loadData() { return this.data; }
    saveData(data) { this.data = data; }
    addSettingTab() {}
    addCommand(cmd) { commands[cmd.id] = cmd.callback; }
    registerEvent() {}
  }
  class TFile {}
  Object.setPrototypeOf(file, TFile.prototype);
  const obsidian = { Plugin, TFile, PluginSettingTab: class {}, Notice: class {} };
  const context = {
    module: {}, URL, Object, console,
    require: id => id === 'obsidian' ? obsidian : id === 'node:fs/promises' ? disk : require(id),
    setTimeout: (cb, delay) => {
      if (delay < 60000) queue.add(cb);
      return cb;
    },
    clearTimeout: cb => queue.delete(cb)
  };
  vm.runInNewContext(fs.readFileSync('plugin.js', 'utf8'), context);
  const plugin = new context.module.exports();
  await plugin.onload();
  return { plugin, events, file, commands, queue, backups, disk };
}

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
