#!/usr/bin/env node

/**
 * Thinking Words - 安装后钩子
 * npm install 后自动提示用户安装技能到 Claude Code
 */

import * as fs from 'fs';
import * as path from 'path';

const SKILL_DIR = process.env.HOME
  ? `${process.env.HOME}/.claude/skills/thinking-words`
  : `${process.cwd()}/.claude/skills/thinking-words`;

const CURRENT_DIR = path.dirname(new URL(import.meta.url).pathname);

console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    Thinking Words 安装完成                          ║
╚══════════════════════════════════════════════════════════════╝

下一步：将技能安装到 Claude Code

推荐方式 1（软链接）：
  ln -s ${CURRENT_DIR} ${SKILL_DIR}

推荐方式 2（复制）：
  cp -r ${CURRENT_DIR}/SKILL.md ${SKILL_DIR}/

完成安装后，在 Claude Code 中使用：
  /thinking-words wuxia
  /thinking-words list
  /thinking-words --help

───────────────────────────────────────────────────────────────────────
文档：https://github.com/imhet/thinking-words
───────────────────────────────────────────────────────────────────────
`);
