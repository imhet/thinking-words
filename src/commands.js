/**
 * Thinking Words - 命令处理
 */

import * as fs from 'fs';
import { BUILTIN_PRESETS, getPreset, getAllPresetNames, getRandomPresetName, getRandomVerb } from './presets.js';
import {
  getSettings, writeSpinnerVerbs, getCurrentSpinnerVerbs,
  getCustomPresets, addCustomPreset, removeCustomPreset,
  getStats, updateStats,
  getAutoConfig, saveAutoConfig,
  mergeVerbs, validateVerbs
} from './config.js';

/**
 * 获取所有预设（内置 + 自定义）
 */
function getAllPresets() {
  const custom = getCustomPresets();
  return { ...BUILTIN_PRESETS, ...custom };
}

/**
 * 获取预设词组
 */
function getPresetVerbs(name) {
  const preset = getPreset(name);

  if (!preset) {
    // 检查是否是自定义预设
    const custom = getCustomPresets();
    if (custom[name]) {
      return {
        name,
        description: custom[name].description || name,
        verbs: custom[name].verbs || [],
        isCustom: true
      };
    }
    return null;
  }

  // 处理 time-based 动态预设
  if (name === 'timeBased' || name === 'time-based') {
    const hour = new Date().getHours();
    const timeBased = BUILTIN_PRESETS.timeBased;
    const result = timeBased.getTimeBasedVerbs(hour);
    return {
      name: 'time-based',
      description: result.description,
      verbs: result.verbs,
      isDynamic: true
    };
  }

  return {
    name,
    description: preset.description,
    verbs: preset.verbs || [],
    examples: preset.examples || []
  };
}

/**
 * 命令：随机切换
 */
export async function randomSwitch(params, utils) {
  const presetName = getRandomPresetName();
  await switchToPreset(presetName, utils);
}

/**
 * 命令：指定切换
 */
export async function switchPreset(params, utils) {
  const [presetName] = params;

  if (!presetName) {
    console.error('请指定预设名称');
    console.log('可用预设:', getAllPresetNames().join(', '));
    return;
  }

  await switchToPreset(presetName, utils);
}

/**
 * 切换到指定预设
 */
async function switchToPreset(presetName, utils) {
  const preset = getPresetVerbs(presetName);

  if (!preset) {
    console.error(`预设 "${presetName}" 不存在`);
    console.log('可用预设:', getAllPresetNames().join(', '));
    return;
  }

  const success = writeSpinnerVerbs(preset.verbs, preset.name);
  if (!success) {
    console.error('切换失败');
    return;
  }

  // 更新统计
  updateStats(preset.name);

  // 显示反馈
  console.log(`✓ 已切换到预设: ${preset.name} (${preset.description})`);
  console.log(`  词组数量: ${preset.verbs.length}`);
  console.log(`  示例词组: ${getRandomVerb(preset)}`);
  console.log('\n提示: 重启 Claude Code 使配置生效');
}

/**
 * 命令：列出所有预设
 */
export function listPresets() {
  console.log('📋 所有预设列表\n');
  console.log('【内置预设】\n');

  for (const [name, preset] of Object.entries(BUILTIN_PRESETS)) {
    if (name === 'timeBased') continue;

    const count = preset.isDefault ? '231 (默认英文)' : preset.verbs?.length || '-';
    const examples = preset.examples ? preset.examples.join(', ') : '-';

    console.log(`  ${name.padEnd(12)} ${preset.description.padEnd(10)}  数量:${count}  示例:${examples}`);
  }

  const custom = getCustomPresets();
  const customNames = Object.keys(custom);

  if (customNames.length > 0) {
    console.log('\n【自定义预设】\n');
    for (const name of customNames) {
      const preset = custom[name];
      const examples = preset.verbs?.slice(0, 3).join(', ') || '-';
      console.log(`  ${name.padEnd(12)} ${preset.description?.padEnd(10) || '-'}  数量:${preset.verbs?.length || 0}  示例:${examples}`);
    }
  }

  console.log('\n动态预设:');
  console.log('  time-based    时间感知（根据早/下午/傍晚/深夜自动选择）');
}

/**
 * 命令：查看当前配置
 */
export function showCurrent() {
  const current = getCurrentSpinnerVerbs();

  if (!current) {
    console.log('当前未配置自定义 spinner 词组，使用 Claude Code 默认');
    return;
  }

  console.log('当前配置:');
  console.log(`  来源: ${current.source || '未知'}`);
  console.log(`  词组数量: ${current.verbs?.length || 0}`);

  if (current.verbs && current.verbs.length > 0) {
    const samples = current.verbs.slice(0, 3);
    console.log(`  示例: ${samples.join(', ')}`);

    if (current.source?.startsWith('mix:')) {
      const mixed = current.source.replace('mix:', '').split(',');
      console.log(`  混合预设: ${mixed.join(', ')}`);
    }
  }
}

/**
 * 命令：预览预设
 */
export function previewPreset(params) {
  const [presetName] = params;

  if (!presetName) {
    console.error('请指定要预览的预设名称');
    return;
  }

  const preset = getPresetVerbs(presetName);
  if (!preset) {
    console.error(`预设 "${presetName}" 不存在`);
    return;
  }

  console.log(`预设预览: ${preset.name}\n`);
  console.log(`  描述: ${preset.description}`);
  console.log(`  词组数量: ${preset.verbs.length}`);

  const samples = preset.verbs.slice(0, 5);
  console.log(`  示例词组: ${samples.join(', ')}`);

  console.log('\n提示: 使用 /thinking-words <预设名> 切换到此预设');
}

/**
 * 命令：添加自定义预设
 */
export function addPreset(params) {
  if (params.length < 2) {
    console.error('用法: /thinking-words add <名称> <词组1> <词组2> ...');
    console.error('示例: /thinking-words add my-style "思考中" "分析中" "生成中"');
    return;
  }

  const [name, ...verbs] = params;

  // 校验词组
  const validation = validateVerbs(verbs);
  if (!validation.valid) {
    console.error('词组校验失败:');
    for (const error of validation.errors) {
      console.error(`  - ${error}`);
    }
    return;
  }

  const config = {
    description: '自定义预设',
    verbs,
    weight: 1.0,
    example: verbs.slice(0, 3)
  };

  const success = addCustomPreset(name, config);
  if (success) {
    console.log(`✓ 已添加自定义预设: ${name}`);
    console.log(`  词组数量: ${verbs.length}`);
    console.log(`  示例: ${verbs[0]}`);
    console.log('\n提示: 使用 /thinking-words <名称> 切换到此预设');
  } else {
    console.error('添加失败');
  }
}

/**
 * 命令：删除自定义预设
 */
export function removePreset(params) {
  const [name] = params;

  if (!name) {
    console.error('用法: /thinking-words remove <预设名称>');
    return;
  }

  const success = removeCustomPreset(name);
  if (success) {
    console.log(`✓ 已删除自定义预设: ${name}`);
  } else {
    console.error(`预设 "${name}" 不存在或删除失败`);
  }
}

/**
 * 命令：混合预设
 */
export async function mixPresets(params, utils) {
  if (params.length < 2) {
    console.error('用法: /thinking-words mix <预设1> <预设2> ...');
    console.error('示例: /thinking-words mix classical cute');
    return;
  }

  const allPresets = getAllPresets();
  const verbsArrays = [];

  for (const name of params) {
    const preset = getPresetVerbs(name);
    if (!preset) {
      console.error(`预设 "${name}" 不存在`);
      return;
    }
    verbsArrays.push(preset.verbs);
  }

  const merged = mergeVerbs(verbsArrays);
  const source = `mix:${params.join(',')}`;

  const success = writeSpinnerVerbs(merged, source);
  if (!success) {
    console.error('混合失败');
    return;
  }

  updateStats(source);

  console.log(`✓ 已混合预设: ${params.join(', ')}`);
  console.log(`  混合后词组数量: ${merged.length}`);
  console.log(`  示例: ${merged[Math.floor(Math.random() * merged.length)]}`);
  console.log('\n提示: 重启 Claude Code 使配置生效');
}

/**
 * 命令：恢复默认
 */
export function restoreDefault() {
  const settings = getSettings();

  if (settings.spinnerVerbs) {
    delete settings.spinnerVerbs;

    const success = utils.saveFile(utils.getConfigPath(utils.CONFIG.SETTINGS_FILE), settings);
    if (success) {
      console.log('✓ 已恢复默认设置（Claude Code 内置英文思考词）');
      console.log('\n提示: 重启 Claude Code 使配置生效');
    } else {
      console.error('恢复默认失败');
    }
  } else {
    console.log('当前已经是默认设置');
  }
}

/**
 * 命令：查看使用统计
 */
export function showStats() {
  const stats = getStats();

  console.log('📊 使用统计\n');

  if (Object.keys(stats.counts).length === 0) {
    console.log('暂无使用记录');
    console.log('\n提示: 切换预设后将记录使用次数');
    return;
  }

  console.log('【使用次数排行】\n');
  const sorted = Object.entries(stats.counts).sort((a, b) => b[1] - a[1]);
  for (const [name, count] of sorted) {
    const bar = '▀'.repeat(Math.min(count, 20));
    console.log(`  ${name.padEnd(15)} ${String(count).padStart(3)}  ${bar}`);
  }

  if (stats.favorite) {
    console.log(`\n最常用预设: ${stats.favorite}`);
  }

  console.log(`总切换次数: ${stats.history.length}`);
}

/**
 * 命令：导出配置
 */
export function exportConfig(params) {
  const [filePath] = params;
  const custom = getCustomPresets();

  if (Object.keys(custom).length === 0) {
    console.log('暂无自定义预设可导出');
    return;
  }

  const data = {
    exported_at: new Date().toISOString().split('T')[0],
    version: '1.0',
    presets: custom
  };

  const exportPath = filePath || utils.getConfigPath(utils.CONFIG.EXPORT_FILE);
  const success = utils.saveFile(exportPath, data);

  if (success) {
    console.log(`✓ 已导出到: ${exportPath}`);
    console.log(`  预设数量: ${Object.keys(custom).length}`);
  } else {
    console.error('导出失败');
  }
}

/**
 * 命令：导入配置
 */
export function importConfig(params) {
  const [filePath] = params;

  if (!filePath) {
    console.error('用法: /thinking-words import <文件路径>');
    return;
  }

  const data = utils.getFile(filePath);
  if (!data || !data.presets) {
    console.error('导入文件格式错误: 缺少 presets 字段');
    return;
  }

  const custom = getCustomPresets();
  const merged = { ...custom, ...data.presets };

  const success = utils.saveFile(
    utils.getConfigPath(utils.CONFIG.CUSTOM_PRESETS_FILE),
    { presets: merged }
  );

  if (success) {
    const newCount = Object.keys(data.presets).length;
    console.log(`✓ 已导入 ${newCount} 个预设`);
    if (newCount > 0) {
      console.log(`  新预设: ${Object.keys(data.presets).join(', ')}`);
    }
  } else {
    console.error('导入失败');
  }
}

/**
 * 妻令：查看自动切换配置
 */
export function showAutoConfig() {
  const config = getAutoConfig();

  console.log('⏰ 自动切换配置\n');
  console.log(`状态: ${config.enabled ? '已启用' : '未启用'}\n`);

  if (config.schedule) {
    console.log('时间段配置:');
    for (const [time, setting] of Object.entries(config.schedule)) {
      const timeZh = { morning: '早晨', afternoon: '下午', evening: '傍晚', night: '深夜' }[time];
      console.log(`  ${timeZh.padEnd(4)} ${setting.time.padStart(5)} → ${setting.preset}`);
    }
  }

  if (config.enabled) {
    console.log('\n提示: 自动切换需要 Claude Code 运行中才能触发');
  } else {
    console.log('\n提示: 使用 /thinking-words auto on 启用自动切换');
  }
}

/**
 * 妻令：启用自动切换
 */
export function enableAutoSwitch() {
  const config = getAutoConfig();
  config.enabled = true;

  const success = saveAutoConfig(config);
  if (success) {
    console.log('✓ 已启用自动切换');
    console.log('\n配置:');
    console.log('  早晨 06:00 → classical');
    console.log('  下午 12:00 → simple');
    console.log('  傍晚 18:00 → wuxia');
    console.log('  深夜 22:00 → minimal');
    console.log('\n提示: 使用 /thinking-words auto set 修改配置');
  } else {
    console.error('启用失败');
  }
}

/**
 * 妻令：关闭自动切换
 */
export function disableAutoSwitch() {
  const config = getAutoConfig();
  config.enabled = false;

  const success = saveAutoConfig(config);
  if (success) {
    console.log('✓ 已关闭自动切换');
  } else {
    console.error('关闭失败');
  }
}

/**
 * 妻令：设置自动切换时间段
 */
export function setAutoTimeConfig(params) {
  const [time, presetName] = params;

  if (!time || !presetName) {
    console.error('用法: /thinking-words auto set <时间段> <预设>');
    console.error('时间段: morning, afternoon, evening, night');
    console.error('示例: /thinking-words auto set morning cute');
    return;
  }

  const timeMap = { morning: '早晨', afternoon: '下午', evening: '傍晚', night: '深夜' };
  if (!timeMap[time]) {
    console.error(`无效时间段: ${time}`);
    console.error('可用时间段: morning, afternoon, evening, night');
    return;
  }

  // 检查预设是否存在
  const preset = getPresetVerbs(presetName);
  if (!preset) {
    console.error(`预设 "${presetName}" 不存在`);
    return;
  }

  const config = getAutoConfig();
  config.schedule[time] = {
    time: config.schedule[time].time,
    preset: presetName
  };

  const success = saveAutoConfig(config);
  if (success) {
    console.log(`✓ 已设置: ${timeMap[time]} ${config.schedule[time].time} → ${presetName}`);
  } else {
    console.error('设置失败');
  }
}

/**
 * 妻令：智能推荐
 */
export function recommend() {
  const stats = getStats();
  const counts = stats.counts;
  const hasHistory = Object.keys(counts).length > 0;

  console.log('💡 智能推荐\n');

  if (hasHistory) {
    // 根据使用历史推荐
    console.log('基于使用历史推荐:');

    // 加入时间段偏好
    const hour = new Date().getHours();
    let timePref;
    if (hour >= 6 && hour < 12) timePref = 'classical';
    else if (hour >= 12 && hour < 18) timePref = 'simple';
    else if (hour >= 18 && hour < 22) timePref = 'wuxia';
    else timePref = 'minimal';

    // 计算推荐权重
    const weights = {};
    for (const [name, count] of Object.entries(counts)) {
      weights[name] = count + (name === timePref ? 1 : 0);
    }
    if (!weights[timePref]) {
      weights[timePref] = 1;
    }

    const sorted = Object.entries(weights).sort((a, b) => b[1] - a[1]);
    for (let i = 0; i < Math.min(3, sorted.length); i++) {
      const [name, weight] = sorted[i];
      const current = name === stats.favorite ? ' (当前最爱)' : '';
      console.log(`  ${i + 1}. ${name}${current}  权重:${weight}`);
    }
  } else {
    // 无历史，根据时间段推荐
    console.log('基于当前时间段推荐:');

    const hour = new Date().getHours();
    let recommend;
    let reason;

    if (hour >= 6 && hour < 12) {
      recommend = 'classical';
      reason = '早晨适合安静的古风词组';
    } else if (hour >= 12 && hour < 18) {
      recommend = 'simple';
      reason = '下午适合简洁高效的词组';
    } else if (hour >= 18 && hour < 22) {
      recommend = 'wuxia';
      reason = '傍晚适合武侠风味的词组';
    } else {
      recommend = 'minimal';
      reason = '深夜适合极简风格';
    }

    console.log(`  推荐预设: ${recommend}`);
    console.log(`  理由: ${reason}`);
  }
}

// 导出所有命令
export const commands = {
  'default': restoreDefault,
  list: listPresets,
  show: showCurrent,
  add: addPreset,
  remove: removePreset,
  mix: mixPresets,
  preview: previewPreset,
  export: exportConfig,
  import: importConfig,
  stats: showStats,
  recommend,
  'auto': showAutoConfig,
  [Symbol.for('auto-on')]: enableAutoSwitch,
  [Symbol.for('auto-off')]: disableAutoSwitch,
  [Symbol.for('auto-set')]: setAutoTimeConfig,
  [Symbol.for('switch')]: switchPreset,
  [Symbol.for('random')]: randomSwitch
};
