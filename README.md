# 全宽对话

`@local/wide-chat` 是一个本地 DSH 插件，用来手动调节对话正文的宽度。它把默认的窄栏改成 60%～100% 的指定比例，调整入口在插件自己的页面里，不占用对话界面。

当前版本为 1.2.0，在 DSH 0.3.0-rc.1 的桌面版上验证。

## 功能

- 宽度按对话列的百分比计算，范围 60%～100%，默认 100%。
- 插件页面内同时提供滑块和数字输入框，可以拖动，也可以直接填写。
- 所有会话、所有页面共用一个值。宽度保存在 profile 配置中，DSH 重启、桌面端换端口、换浏览器后仍然生效。
- 对话正文、输入框卡片和停靠卡片一起变化，保持同一列对齐。
- 控件使用 DSH 的主题 token，明暗主题下外观一致。
- 停用或移除插件后，宽度立即回到 DSH 默认值。

## 环境要求

- DSH 0.3.0-rc.1 的 Web 渲染层（桌面版窗口或浏览器页面）。CLI 与 TUI 不受影响。
- Host 半边依赖 `@deepseek-ai/schemastery` 3.20.0，已在 `package.json` 中声明。
- 浏览器端是纯 JavaScript bundle，不需要构建步骤。

## 安装

本插件是一个 bundle，通过当前 profile 的 Loader 注册。

### 从 GitHub 安装（推荐）

1. 打开侧边栏的「插件」。
2. 点「添加插件」旁的箭头，选「安装第三方插件」。
3. 填入 `github:zhanghui67/dsh-wide-chat` 或 `https://github.com/zhanghui67/dsh-wide-chat`，按提示完成安装。
4. 在「已安装插件」里启用「全宽对话」。

安装后插件位于当前 profile 的 `node_modules` 下，与其它插件一致，不依赖本源码目录。更新时在插件页对该 bundle 执行更新，或移除后重新安装。

### 本地目录（开发用）

在 profile 目录执行（把 `/path/to/dsh-wide-chat` 换成实际路径）：

```sh
pnpm add link:/path/to/dsh-wide-chat
```

然后在 profile 的 `package.json` 里，把 `@local/wide-chat` 加入 `dsh.profile.bundles`，重启 DSH。

## 使用

1. 打开侧边栏的「插件」，进入「已安装插件」，点开「全宽对话」。
2. 在页面描述与组件列表之间找到「对话宽度」。
3. 拖动滑块，或在数字框里填写 60%～100% 之间的整数，然后按 Enter 或移开焦点。
4. 状态行显示「保存中…」「已保存。」或失败提示。回到任意对话即可看到效果。

拖动滑块时宽度即时预览，松手才写入；数字框在按 Enter 或移开焦点时写入。写入失败时，控件恢复为上次保存的值。

## 配置

唯一的配置字段如下：

| 字段 | 类型 | 范围 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `wideChatWidth` | 整数 | 60%～100% | 100 | 对话正文宽度百分比 |

宽度由 DSH 的配置编辑器写入当前 profile 的 `cordis.patch.yml`，形如：

```yaml
- id: wide-chat
  name: "@local/wide-chat"
  config:
    wideChatWidth: 90
```

这是 DSH 写入的配置覆盖行，`disabled` 等标记由插件管理器维护。手工修改时，`wideChatWidth` 必须保持在 60%～100% 的整数范围内，否则该行配置校验失败。删除该行或其中的 `config`，宽度回到默认的 100%；手工修改后需要重新加载 profile 才会生效。

## 卸载

在「插件 → 已安装插件 → 全宽对话」里停用，宽度立即恢复为 DSH 默认值；移除会同时删除 profile 里的依赖与 bundle 选择。手动安装的情况下，也可以在 profile 目录执行 `pnpm remove @local/wide-chat`，并把 `@local/wide-chat` 从 `dsh.profile.bundles` 中删掉。

## 工作原理

Host 半边 `index.js` 声明 `Config`，把 `wideChatWidth` 标为 volatile。volatile 字段会随 boot graph 同步到浏览器端，写入后原地更新，不重启插件。

浏览器半边 `client.js` 读取这个值，向 `[data-conversation-content]` 注入：

```css
[data-conversation-content] {
  --dsh-chat-content-width: 90% !important;
}
```

对话正文、输入框卡片和停靠卡片的宽度都从这一个变量派生。插件页面的控件通过 DSH 的 `configForms` 服务把新值写回 Host 配置。插件不写 localStorage，读写都走 DSH 的配置与 RPC 通道。

配置区注册在 `plugins.bundle.config` 槽位，键是包名 `@local/wide-chat`。

## 目录结构

```text
dsh-wide-chat/
├── index.js            Host 半边：volatile 配置与 settings 策略
├── client.js           浏览器半边：宽度样式与插件页控件（纯 JavaScript）
├── cordis.patch.yml    bundle 的 Loader 行
├── locale/
│   ├── en.json         英文显示元数据
│   └── zh.json         中文显示元数据
├── docs/
│   └── DETAIL.md       插件详情页文档
├── icon.svg            插件图标
├── LICENSE             MIT 许可
├── package.json        包清单、dsh.bundle / dsh.client 声明、依赖
├── pnpm-lock.yaml      依赖锁定
└── README.md           本文档
```

`node_modules/` 是本目录安装的 schemastery 依赖，不属于源码。

## 开发

- 没有构建步骤。`client.js` 由 Host 直接作为客户端 bundle 提供，必须以 `window.__ModuleLoader__.load` 注册；不能使用 JSX、TypeScript 或静态 import。
- React 从页面模块表获取：`require('react')`。
- 修改 `client.js` 后，已打开的页面不会自动热替换（桌面端未运行 `pnpm run dev:web`）。刷新页面，或在插件页把该行停用再启用。
- 修改 `index.js` 后，在插件页把该行停用再启用，即可重新加载 Host 半边。
- 依赖安装：在本目录执行 `pnpm install`。
- 语法自检：`node --check index.js client.js`。
- 修改宽度范围或默认值时，要同时更新 Host 的 `Config`、`client.js` 里的 `MIN`、`MAX`、`DEFAULT` 和本文档。

## 已知限制

- DSH 自带的宽度手柄仍然显示，但拖动不会改变实际宽度，手柄保存的宽度值也不生效。
- 侧边「会话面板」的占位宽度仍按 DSH 解析出的原始像素宽度计算。比例很窄且同时打开会话面板时，可能出现少量留白偏差。
- 依赖 `--dsh-chat-content-width` 变量。DSH 大版本升级并改动对话布局后，需要重新确认这条覆盖是否仍然有效。
- 只作用于 Web 渲染层，与 CLI 和 TUI 无关。

## 版本说明

- 1.2.0：宽度控件从对话状态栏移到插件页面；移除浏览器 localStorage 回退。
- 1.1.0：新增 60%～100% 手动调节与 volatile 配置持久化。
- 1.0.0：固定 100% 全宽的样式注入。

## 许可

本项目基于 [MIT 许可](LICENSE) 发布。
