#!/usr/bin/env node

/**
 * Thinking Words - Claude Code 思考词组切换工具
 * 主入口文件
 */

import { commands } from './src/commands.js';

const CONFIG = {
  CLAUDE_DIR: process.env.HOME ? `${process.env.HOME}/.claude` : `${process.cwd()}/.claude`,
  SETTINGS_FILE: 'settings.json',
  CUSTOM_PRESETS_FILE: 'spinner-presets.json',
  STATS_FILE: 'thinking-words-stats.json',
  AUTO_FILE: 'thinking-words-auto.json',
  EXPORT_FILE: 'thinking-words-export.json'
};

function getConfigPath(filename) {
  return `${CONFIG.CLAUDE_DIR}/${filename}`;
}

function getFile(path) {
  try {
    const fs = await import('fs');
    if (fs.existsSync(path)) {
      const data = fs.readFileSync(path, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error(`Error reading file ${path}:`, e.message);
  }
  return null;
}

function saveFile(path, data) {
  try {
    const fs = await import('fs');
    fs.writeFileSync(path, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (e) {
    console.error(`Error writing file ${path}:`, e.message);
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const [command, ...params] = args;

  console.log('Thinking Words 思考词组切换工具');
  console.log('=================================\n');

  if (!command || command === 'help') {
    showHelp();
    return;
  }

  const handler = commands[command];
  if (!handler) {
    console.error(`未知命令: ${command}`);
    showHelp();
    return;
  }

  await handler(params, {
    getConfigPath,
    getFile,
    saveFile,
    CONFIG
  });
}

function showHelp() {
  console.log(`使用方式:
  /thinking-words                 随机切换预设
  /thinking-words classical        切换到指定预设
  /thinking-words list            列出所有预设
  /thinking-words show            查看当前配置
  /thinking-words add <name> <words>...  添加自定义预设
  /thinking-words remove <name>     删除自定义预设
  /thinking-words mix <preset1> <preset2>... 混合预设
  /thinking-words preview <preset> 预览预设
  /thinking-words export [path]    导出配置
  /thinking-words import <path>     导入配置
  /thinking-words stats            查看使用统计
  /thinking-words recommend        智能推荐
  /thinking-words default          恢复默认
  /thinking-words auto             查看自动切换配置
  /thinking-words auto on          启用自动切换
  /thinking-words auto off         关闭自动切换
  /thinking-words auto set <time> <preset>  修改自动切换配置

可用预设: default, classical, simple, cute, japanese, cyberpunk, wuxia, programmer, emoji, minimal, time-based
`);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
