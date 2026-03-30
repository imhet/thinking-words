/**
 * Thinking Words - 配置文件操作
 */

import * as fs from 'fs';
import * as path from 'path';

const CONFIG_DIR = process.env.HOME ? `${process.env.HOME}/.claude` : `${process.cwd()}/.claude`;

export const FILES = {
  SETTINGS: path.join(CONFIG_DIR, 'settings.json'),
  CUSTOM_PRESETS: path.join(CONFIG_DIR, 'spinner-presets.json'),
  STATS: path.join(CONFIG_DIR, 'thinking-words-stats.json'),
  AUTO: path.join(CONFIG_DIR, 'thinking-words-auto.json'),
  EXPORT: path.join(CONFIG_DIR, 'thinking-words-export.json')
};

/**
 * 读取 JSON 文件
 */
export function readJSON(filePath, defaultValue = null) {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error(`读取文件失败 ${filePath}:`, e.message);
  }
  return defaultValue;
}

/**
 * 写入 JSON 文件
 */
export function writeJSON(filePath, data) {
  try {
    // 确保目录存在
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (e) {
    console.error(`写入文件失败 ${filePath}:`, e.message);
    return false;
  }
}

/**
 * 获取当前 settings.json 配置
 */
export function getSettings() {
  return readJSON(FILES.SETTINGS, {});
}

/**
 * 写入 settings.json 的 spinnerVerbs 配置
 */
export function writeSpinnerVerbs(verbs, source) {
  const settings = getSettings();

  settings.spinnerVerbs = {
    mode: 'replace',
    verbs,
    source
  };

  return writeJSON(FILES.SETTINGS, settings);
}

/**
 * 获取当前 spinnerVerbs 配置
 */
export function getCurrentSpinnerVerbs() {
  const settings = getSettings();
  return settings.spinnerVerbs || null;
}

/**
 * 获取自定义预设
 */
export function getCustomPresets() {
  const data = readJSON(FILES.CUSTOM_PRESETS, { presets: {} });
  return data.presets || {};
}

/**
 * 保存自定义预设
 */
export function saveCustomPresets(presets) {
  const data = readJSON(FILES.CUSTOM_PRESETS, {});
  data.presets = presets;
  return writeJSON(FILES.CUSTOM_PRESETS, data);
}

/**
 * 添加自定义预设
 */
export function addCustomPreset(name, config) {
  const presets = getCustomPresets();
  presets[name] = {
    ...config,
    created_at: new Date().toISOString().split('T')[0],
    weight: config.weight || 1.0
  };
  return saveCustomPresets(presets);
}

/**
 * 删除自定义预设
 */
export function removeCustomPreset(name) {
  const presets = getCustomPresets();
  if (!presets[name]) return false;
  delete presets[name];
  return saveCustomPresets(presets);
}

/**
 * 获取使用统计
 */
export function getStats() {
  return readJSON(FILES.STATS, {
    history: [],
    counts: {},
    favorite: null
  });
}

/**
 * 更新使用统计
 */
export function updateStats(presetName) {
  const stats = getStats();

  // 添加历史记录（保留最近 100 条）
  stats.history.unshift({
    preset: presetName,
    time: new Date().toISOString()
  });
  if (stats.history.length > 100) {
    stats.history = stats.history.slice(0, 100);
  }

  // 更新计数
  stats.counts[presetName] = (stats.counts[presetName] || 0) + 1;

  // 更新最常用预设
  let maxCount = 0;
  for (const [name, count] of Object.entries(stats.counts)) {
    if (count > maxCount) {
      maxCount = count;
      stats.favorite = name;
    }
  }

  return writeJSON(FILES.STATS, stats);
}

/**
 * 获取自动切换配置
 */
export function getAutoConfig() {
  return readJSON(FILES.AUTO, {
    enabled: false,
    schedule: {
      morning: { time: '06:00', preset: 'classical' },
      afternoon: { time: '12:00', preset: 'simple' },
      evening: { time: '18:00', preset: 'wuxia' },
      night: { time: '22:00', preset: 'minimal' }
    }
  });
}

/**
 * 保存自动切换配置
 */
export function saveAutoConfig(config) {
  return writeJSON(FILES.AUTO, config);
}

/**
 * 合并词组并去重
 */
export function mergeVerbs(presetArrays) {
  const all = new Set();
  for (const verbs of presetArrays) {
    for (const verb of verbs) {
      all.add(verb);
    }
  }
  return Array.from(all);
}

/**
 * 校验词组
 */
export function validateVerbs(verbs) {
  const errors = [];

  if (!Array.isArray(verbs)) {
    errors.push('词组必须是数组');
    return { valid: false, errors };
  }

  if (verbs.length < 3) {
    errors.push(`至少需要 3 个词组，当前只有 ${verbs.length} 个`);
  }

  for (const verb of verbs) {
    if (typeof verb !== 'string') {
      errors.push(`词组 "${verb}" 不是字符串`);
    } else if (verb.length < 2 || verb.length > 15) {
      errors.push(`词组 "${verb}" 长度为 ${verb.length}，超出限制（2-15字符）`);
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
