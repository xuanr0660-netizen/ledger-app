import { Platform } from 'react-native';

/**
 * Web 端样式修正：浏览器给 input/textarea 的默认焦点描边（部分系统下是亮黄色）
 * 会和 App 自己的输入框样式打架，这里统一去掉。
 * 只影响 Web，原生端不执行。
 */
export function installWebStyleFixes() {
  if (Platform.OS !== 'web') return;
  if (typeof document === 'undefined') return;
  const id = 'ledger-web-style-fix';
  if (document.getElementById(id)) return;
  const el = document.createElement('style');
  el.id = id;
  el.textContent = [
    'input, textarea, select, [contenteditable="true"] {',
    '  outline: none !important;',
    '  outline-offset: 0 !important;',
    '  box-shadow: none !important;',
    '  -webkit-tap-highlight-color: transparent !important;',
    '}',
    'input:focus, textarea:focus, select:focus {',
    '  outline: none !important;',
    '  box-shadow: none !important;',
    '}',
    '/* 去掉 Android Chrome 自动填充的黄色底 */',
    'input:-webkit-autofill,',
    'input:-webkit-autofill:hover,',
    'input:-webkit-autofill:focus {',
    '  -webkit-box-shadow: 0 0 0 1000px transparent inset !important;',
    '  transition: background-color 9999s ease-out 0s;',
    '}',
  ].join('\n');
  document.head.appendChild(el);
}