# Thinking Words - Claude Code 思考词组切换工具

> 切换 Claude Code 的 spinner 思考词组，支持 11 种内置预设和自定义预设。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node Version](https://img.shields.io/badge/node-%3E%3D18+-green.svg)

## 功能特点

- ✨ **11 种内置预设风格**：古风、武侠、可爱、赛博朋克、程序员梗等
- 🎨 **自定义预设**：支持添加、删除、管理自己的词组
- 🔄 **混合预设**：将多个预设的词组合并，增加多样性
- 📊 **使用统计**：记录切换历史，智能推荐最适合的预设
- ⏰ **时间感知**：根据早/下午/傍晚/深夜自动选择词组
- 🔧 **配置管理**：支持导出/导入，方便备份和分享
- 💾 **自动切换**：定时任务在不同时间段自动切换预设

## 安装

### 方式一：手动复制（最简单）

将 `SKILL.md` 复制到 Claude Code 的技能目录：

```bash
# 手动复制
cp thinking-words/SKILL.md ~/.claude/skills/thinking-words/

# 或使用软链接（推荐）
ln -s $(pwd)/thinking-words ~/.claude/skills/thinking-words
```

---

### 方式二：使用 NPX（无需安装）

无需安装，直接使用 npx 运行：

```bash
# 在任何目录运行（自动下载）
npx thinking-words@latest wuxia
npx thinking-words@latest list
```

---

### 方式三：全局安装 CLI

```bash
cd thinking-words
npm install -g .
```

全局安装后可以使用：
```bash
thinking-words wuxia
thinking-words list
```

**安装后自动提示：** 运行 `npm install` 后会自动显示安装指南

## 使用方式

### 基本命令

```bash
# 随机切换
/thinking-words

# 切换到指定预设
/thinking-words classical
/thinking-words wuxia

# 恢复默认
/thinking-words default
```

### 查询命令

```bash
# 查看所有预设
/thinking-words list

# 查看当前配置
/thinking-words show

# 预览预设（不切换）
/thinking-words preview wuxia
```

### 自定义预设

```bash
# 添加自定义预设
/thinking-words add my-style "思考中" "分析中" "生成中"

# 删除自定义预设
/thinking-words remove my-style

# 混合多个预设
/thinking-words mix classical cute
```

### 导入导出

```bash
# 导出配置
/thinking-words export
/thinking-words export ~/backup.json

# 导入配置
/thinking-words import ~/backup.json
```

### 统计与推荐

```bash
# 查看使用统计
/thinking-words stats

# 智能推荐
/thinking-words recommend
```

### 自动切换

```bash
# 查看自动切换配置
/thinking-words auto

# 启用自动切换
/thinking-words auto on

# 关闭自动切换
/thinking-words auto off

# 修改时间段配置
/thinking-words auto set morning cute
/thinking-words auto set night minimal
```

## 内置预设

| 预设 | 风格 | 数量 | 示例 |
|-------|--------|------|------|
| default | 默认英文 | 231 | Thinking... |
| classical | 中文古风 | 108 | 静思中、煮茶中 |
| simple | 简洁中文 | 28 | 思考中、处理中 |
| cute | 可爱卖萌 | 16 | 努力思考中~ |
| japanese | 日式风格 | 16 | 考え中 |
| cyberpunk | 赛博朋克 | 16 | 神经元同步中 |
| wuxia | 武侠江湖 | 106 | 悟道中、御剑中 |
| programmer | 程序员梗 | 32 | debug中、祈祷中 |
| emoji | 纯 Emoji | 16 | 🤔、🚀 |
| minimal | 极简 | 1 | ... |
| time-based | 时间感知 | 动态 | 根据时间段变化 |

**time-based 预设**：
- 早晨 (06:00-12:00)：晨思中、醒脑中、清醒中
- 下午 (12:00-18:00)：午思中、下午茶中、小憩中
- 傍晚 (18:00-22:00)：晚思中、收尾中、整理中
- 深夜 (22:00-06:00)：夜思中、沉思中、静夜思

## 配置文件

所有配置文件位于 `~/.claude/` 目录：

| 文件 | 作用 |
|------|------|
| `settings.json` | Claude Code 主配置，存储 spinnerVerbs |
| `spinner-presets.json` | 用户自定义预设存储 |
| `thinking-words-stats.json` | 使用频率统计 |
| `thinking-words-auto.json` | 自动切换配置 |
| `thinking-words-export.json` | 导出配置（默认路径）|

## 项目结构

```
thinking-words/
├── SKILL.md              # Claude Code 技能文档
├── README.md             # 本文件
├── package.json          # npm 包配置
├── index.mjs             # 主入口
├── src/
│   ├── presets.js        # 内置预设数据
│   ├── commands.js       # 命令处理逻辑
│   └── config.js        # 配置文件操作
├── scripts/             # 可选脚本
└── examples/            # 示例配置
```

## 开发

```bash
# 运行
node index.mjs

# 测试（待实现）
npm test
```

## 开发

```bash
# 克隆仓库
git clone <repo-url>
cd thinking-words

# （可选）本地测试
node index.mjs wuxia
```

## 贡献

欢迎提交 Issue 和 Pull Request！

- 🐛 发现问题？提交 [Issue](../../issues)
- 💡 有好点子？提交 [Pull Request](../../pulls)

## 更新日志

### v1.0.0 (2026-03-30)

- ✨ 首次发布
- 📦 完整实现 11 种内置预设
- 🎨 支持自定义预设和混合预设
- 📊 使用统计和智能推荐
- ⏰ 时间感知动态预设
- 💾 自动切换功能
- 🔧 配置导出/导入

## License

[MIT](LICENSE)

