import { Alert, Platform } from 'react-native';

/**
 * react-native-web 没有实现 Alert.alert（点击后静默无反应）。
 * 这里在 web 上用浏览器原生 alert / confirm 兜底，
 * 让「删除 / 清空 / 导入 / 载入示例」等二次确认在网页预览里也能正常工作。
 * 原生 iOS / Android 不受影响，仍走系统弹窗。
 */
const g = globalThis as any;

if (Platform.OS === 'web' && typeof g !== 'undefined' && typeof g.confirm === 'function' && Alert) {
  (Alert as any).alert = (
    title: string,
    message?: string,
    buttons?: Array<{ text?: string; onPress?: () => void; style?: string }>,
  ) => {
    const body = [title, message].filter(Boolean).join('\n\n');
    const list = buttons ?? [];

    if (list.length === 0) {
      g.alert(body);
      return;
    }
    if (list.length === 1) {
      g.alert(body);
      list[0].onPress?.();
      return;
    }

    // 有「取消 / 确认」两个按钮：confirm 返回 true 时触发非 cancel 的那个
    if (g.confirm(body)) {
      const primary = list.find((b) => b.style !== 'cancel') ?? list[list.length - 1];
      primary?.onPress?.();
    }
  };
}

export {};