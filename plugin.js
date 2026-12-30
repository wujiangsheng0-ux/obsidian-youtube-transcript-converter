const { Plugin, TFile, Notice, PluginSettingTab, Setting } = require('obsidian');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { inspectNote } = require('./convert');

const modes = { cn: '自动转简体', t: '自動轉繁體', off: '仅手动转换' };
const labels = { cn: '简体', t: '繁體' };
const project = 'https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter';
const feedbackLinks = [
  ['报告问题', project + '/issues/new?template=bug_report.yml'],
  ['提出建议', project + '/issues/new?template=feature_request.yml'],
  ['查看项目 / Star', project]
];
const hints = {
  'no-file': '请先打开含有 YouTube 逐字稿的 Markdown 笔记。',
  empty: '当前笔记为空，请等待剪藏完成后重试。',
  'no-source': '未识别到 YouTube 视频链接。请检查笔记顶部的 source 或 url 属性。',
  'no-heading': '未找到逐字稿。请在正文上方单独一行写上 ## Transcript。',
  'no-content': '找到了 ## Transcript，但下面没有正文。请检查剪藏内容是否完整。',
  'no-chinese': '未识别到可转换的中文正文。插件只做简繁转换，不翻译字幕。',
  unchanged: '检查完成，逐字稿中没有需要转换的文字。'
};

class ConversionSettings extends PluginSettingTab {
  display() {
    this.containerEl.empty();
    new Setting(this.containerEl)
      .setName('新剪藏的 YouTube 中文逐字稿')
      .setDesc('只处理新建笔记中的 ## Transcript。已有笔记可用命令面板单独转换。')
      .addDropdown(dropdown => dropdown.addOptions(modes).setValue(this.plugin.mode)
        .onChange(async mode => {
          await this.plugin.setMode(mode);
        }));
    this.containerEl.createEl('p', {
      text: '每次转换前会将原文备份到库外的 ../backups/' + this.plugin.manifest.id + '/。'
    });
    new Setting(this.containerEl).setName('帮助改进这个插件').setHeading();
    this.containerEl.createEl('p', {
      text: '当前版本 ' + this.plugin.manifest.version + '。反馈会在 GitHub 公开。请用虚构示例，勿粘贴私人笔记、备份或账号信息。'
    });
    const links = this.containerEl.createEl('p');
    for (const [text, href] of feedbackLinks) {
      if (links.childElementCount) links.createSpan({ text: ' · ' });
      links.createEl('a', { text, href, attr: { target: '_blank', rel: 'noopener noreferrer' } });
    }
  }

  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
}

module.exports = class TranscriptConverter extends Plugin {
  async onload() {
    this.pending = new Map();
    const data = await this.loadData();
    this.mode = Object.hasOwn(modes, data?.mode) ? data.mode : 'off';
    this.addSettingTab(new ConversionSettings(this.app, this));
    for (const [target, id, name] of [
      ['cn', 'simplify-current', '将当前 YouTube 逐字稿转为简体并备份'],
      ['t', 'traditional-current', '將目前 YouTube 逐字稿轉為繁體並備份']
    ]) {
      this.addCommand({ id, name, callback: () => this.run(this.app.workspace.getActiveFile(), target) });
    }

    // Initial vault loading emits create for existing notes, too.
    this.app.workspace.onLayoutReady(() => {
      if (!this.pending) return;
      const vault = this.app.vault;
      this.registerEvent(vault.on('create', file => {
        if (this.mode === 'off' || !(file instanceof TFile) || file.extension !== 'md') return;
        this.forget(file);
        const entry = { expiry: setTimeout(() => this.forget(file), 60000) };
        this.pending.set(file, entry);
        this.schedule(file);
      }));
      this.registerEvent(vault.on('modify', file => this.schedule(file)));
      this.registerEvent(vault.on('delete', file => this.forget(file)));
    });
  }

  async setMode(mode) {
    if (!Object.hasOwn(modes, mode)) throw Error('Unknown conversion mode');
    await this.saveData({ mode });
    for (const file of this.pending.keys()) this.forget(file);
    this.mode = mode;
  }

  forget(file) {
    const entry = this.pending?.get(file);
    if (!entry) return;
    clearTimeout(entry.timer);
    clearTimeout(entry.expiry);
    this.pending.delete(file);
  }

  schedule(file) {
    const entry = this.pending?.get(file);
    if (!entry) return;
    clearTimeout(entry.timer);
    entry.timer = setTimeout(() => this.run(file, this.mode, entry), 1200);
  }

  async run(file, target, entry) {
    // An explicit command takes priority over a queued automatic conversion.
    if (!entry) this.forget(file);
    try {
      const status = await this.convertFile(file, target, entry);
      if (status === 'converted') {
        new Notice('YouTube 逐字稿已转为' + labels[target] + '，原文已备份。');
      } else if (!entry && hints[status]) {
        new Notice(hints[status]);
      }
      // A clipper may write the metadata first and the transcript later.
      if (entry && status !== 'empty' && this.pending?.get(file) === entry) this.forget(file);
      return status;
    } catch (err) {
      if (entry && this.pending?.get(file) === entry) this.forget(file);
      console.error('YouTube Transcript Converter', err);
      new Notice('逐字稿转换未完成，请检查备份目录或稍后重试。');
      return 'failed';
    }
  }

  async convertFile(file, target, entry) {
    if (!(file instanceof TFile) || file.extension !== 'md') return 'no-file';
    const vault = this.app.vault;
    const original = await vault.read(file);
    if (!original.trim() || (entry && !/^##[ \t]+Transcript[ \t]*\r?\n\s*\S/im.test(original))) return 'empty';
    const { text: next, status } = inspectNote(original, target);
    if (status !== 'changed') return status;
    const active = () => this.pending && (!entry || this.pending.get(file) === entry);
    if (!active()) return 'cancelled';
    const folder = path.resolve(vault.adapter.getBasePath(), '..', 'backups', this.manifest.id);
    const name = file.basename.slice(0, 64) + '-' + Date.now() + '-' + randomUUID().slice(0, 8) + '.md';
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, name), original, { flag: 'wx', mode: 0o600 });
    await vault.process(file, latest => {
      if (latest !== original || !active()) throw Error('Note or conversion mode changed');
      return next;
    });
    return 'converted';
  }

  onunload() {
    for (const file of this.pending.keys()) this.forget(file);
    this.pending = null;
  }
};
