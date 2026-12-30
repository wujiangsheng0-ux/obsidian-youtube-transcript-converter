# YouTube Transcript Converter

**YouTube 字幕与逐字稿简繁转换** · [在 Obsidian 社区插件市场安装](https://community.obsidian.md/plugins/youtube-transcript-simplifier)

剪藏 YouTube 视频后，发现标题是简体，字幕却是繁体？在 Obsidian 桌面版里，打开笔记就能对逐字稿执行**繁体转简体**或**简体转繁体**。也可以设定默认方向，让新剪藏自动转换。

插件用 OpenCC 在本地处理 `## Transcript` 正文，保留时间戳、章节和链接。每次修改前都会备份原文。

**Convert YouTube transcripts offline** between Simplified Chinese and Traditional Chinese. Use OpenCC on one note or automatically convert new clips. Timestamps and links stay intact.

[下载最新安装包](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/releases/latest) · [繁體中文使用說明](#繁體中文使用說明) · [English](#english)

[报告问题](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/issues/new?template=bug_report.yml) · [提出建议](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/issues/new?template=feature_request.yml) · [查看已有反馈](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/issues)

## 反馈与试用

第一次试用时，可以把[下方示例](#匹配范围)复制到一篇空白测试笔记中，手动转为繁体。检查逐字稿里的“头发”是否变成“頭髮”，时间戳和 `## Notes` 下的文字应保留原样。

如果有哪一步让你停下来，欢迎写下当时想做什么、看到了什么、希望怎样改进。也可以从插件设置页打开反馈表单。**GitHub 上提交的内容公开可见**，请用虚构示例，勿上传私人笔记、备份、账号信息或完整日志。插件不会自动提交反馈或收集使用数据。

## 转换模式

| 模式 | 新剪藏的逐字稿 |
| --- | --- |
| 仅手动转换（默认） | 保留原文，随时从命令面板选择方向 |
| 自动转简体 | `頭髮和軟件開發` → `头发和软件开发` |
| 自動轉繁體 | `头发和软件开发` → `頭髮和軟件開發` |

## 安装与使用

1. 在 [Releases](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/releases/latest) 下载名称以 `youtube-transcript-simplifier-` 开头的 ZIP 安装包。GitHub 自动生成的 Source code 压缩包只包含源码。
2. 将 ZIP 中的 `youtube-transcript-simplifier` 文件夹解压到库的 `.obsidian/plugins/` 目录。确认 `main.js` 和 `manifest.json` 直接位于该文件夹下。为兼容旧版，插件 ID 沿用原名。
3. 重新加载 Obsidian，在「设置 → 第三方插件」启用 **YouTube Transcript Converter**。插件设置里可选自动方向。
4. 对已有笔记，打开命令面板，搜索 `YouTube Transcript Converter`，选择转简体或轉繁體。手动命令不改变自动方向。

手动转换后文字没变时，请先看屏幕提示。检查视频来源、标题和正文后再试。自动模式会安静地跳过不匹配的笔记。

## 匹配范围

以下为虚构的视频地址及示例文字。笔记开头需要有 `source` 或 `url` 属性，正文中需要有二级标题 `## Transcript`。

```markdown
---
source: "https://www.youtube.com/watch?v=Example_123"
---
视频简介保留原样。

## Transcript

### 开场

**0:00** · 我们聊聊头发和软件开发。

## Notes

这里的个人笔记不会被转换。
```

- 自动模式监听库加载完成后新建的 Markdown 文件。剪藏写入后约 1.2 秒处理，允许先创建空笔记再写入正文。不会启动时批量扫描旧笔记。同步或导入的新文件也可能触发。
- 处理第一个 `## Transcript` 下的正文，到下一个一级或二级标题为止。请把自己的笔记放在单独的 `## Notes` 下。常见的 Markdown 链接、双链、代码块、行内代码、标签和章节标题保持原样。
- 插件使用 [opencc-js](https://github.com/nk2028/opencc-js) 的通用繁简词典，未启用地域用词替换。简繁转换可能有歧义，尤其是姓名、专名或多语言文本。反向转换无法保证还原原文。插件不会下载、校正或翻译字幕。
- 目前仅支持桌面端。建议先用示例笔记确认结果，再开启自动转换。

## 备份与隐私

每次转换前，插件会在**笔记库的上一级目录**下的 `backups/youtube-transcript-simplifier/` 存放整篇原始 Markdown。这样可以恢复有歧义的繁简转换，也能避免备份被当前库当作新剪藏再次处理或出现在搜索中。文件名含原笔记名、时间和随机后缀。备份失败或写入前检测到笔记已变化时会停止本次转换。

备份会包含笔记内的其他内容，且不会自动清理。若库位于共享目录，请先检查上一级目录的访问权限和同步范围。恢复时从备份复制需要的段落，以免覆盖后续编辑。

## 繁體中文使用說明

[回報問題](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/issues/new?template=bug_report.yml) · [提出建議](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/issues/new?template=feature_request.yml)。提交內容會公開，請使用虛構範例，勿附上私人筆記或備份。

剪藏的 YouTube 字幕需要簡繁轉換嗎？選擇「自動轉繁體」即可為新逐字稿執行簡體轉繁體。需要繁體轉簡體時，也可以從命令面板單獨轉換一篇筆記。

從 [Releases](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/releases/latest) 下載安裝包，將其中的 `youtube-transcript-simplifier` 資料夾放到筆記庫的 `.obsidian/plugins/`，重新載入並啟用外掛。開啟外掛設定，選擇「自動轉繁體」。既有筆記可從命令面板選擇「將目前 YouTube 逐字稿轉為繁體並備份」。原文會備份至筆記庫上一層的 `backups/youtube-transcript-simplifier/`。如需還原，請使用備份。

## English

[Report a bug](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/issues/new?template=bug_report.yml) · [Suggest an improvement](https://github.com/wujiangsheng0-ux/obsidian-youtube-transcript-converter/issues/new?template=feature_request.yml). Issues are public. Use fictional examples and leave out private notes and backups.

Install [YouTube Transcript Converter](https://community.obsidian.md/plugins/youtube-transcript-simplifier) from Community plugins in Obsidian Desktop and enable it. For manual installation, extract the release ZIP into your vault’s `.obsidian/plugins/` directory and reload Obsidian. New installations default to manual mode. Use the command palette for existing notes or choose a direction in settings for new notes. A YouTube video URL in the `source` or `url` property and a `## Transcript` section are required.

Before each change, the plugin writes a complete copy of the original note outside the vault, in `../backups/youtube-transcript-simplifier/`. This lets you restore ambiguous conversions and keeps backups out of the current vault's search results and automatic conversion queue. Backups are retained until you remove them. Check parent directory permissions and sync settings before use. The plugin does not send notes over the network or collect telemetry.

## 本地构建

使用 Node.js 22 和 npm。运行以下命令，构建结果位于 `dist/`。安装只需要构建产物，词典已经包含在插件里。

```sh
npm ci --ignore-scripts
npm test
npm run build
```

构建完成后，可设置环境变量 `TEST_BUNDLE=1` 再运行 `npm test`，用打包后的 `dist/main.js` 验证插件行为。依赖版本固定在 `package-lock.json` 中。发行包内附 opencc-js 和词典的第三方许可声明。

## License

The plugin is available under the [MIT License](./LICENSE). The bundled [opencc-js](https://github.com/nk2028/opencc-js) library and OpenCC dictionary data retain their respective MIT and Apache-2.0 licenses. Their notices are included in the release.
