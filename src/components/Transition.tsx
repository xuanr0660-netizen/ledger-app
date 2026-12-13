/**
 * 轻量转场：内容切换时淡入 + 轻微上浮。
 *
 * 为什么不用 React Navigation 的动画：这个 App 的页面切换本来就分两套——
 * tab 之间是「原地替换」，二级页是原生 Modal（自带系统滑动动画）。
 * 这里只补 tab 切换那一下，避免硬切。
 *
 * 全部走 useNativeDriver，动画在原生层跑，120Hz 屏幕上不会被 JS 线程拖成 60。
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ViewStyle } from 'react-native';

export function FadeSlide({
  children,
  trigger,
  offset = 12,
  duration = 240,
  style,
}: {
  children: React.ReactNode;
  /** 变化时重播动画，一般传当前 tab / 路由名 */
  trigger: string;
  /** 起始下沉距离（dp） */
  offset?: number;
  duration?: number;
  style?: ViewStyle;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [trigger, anim, duration]);

  return (
    <Animated.View
      style={[
        { flex: 1 },
        style,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [offset, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}