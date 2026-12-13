/** 分类图标库：按类别分组，约 110 个，覆盖常见记账户型。 */

export interface IconGroup {
  key: string;
  label: string;
  icons: string[];
}

export const CATEGORY_ICON_GROUPS: IconGroup[] = [
  {
    key: 'food',
    label: '吃喝',
    icons: [
      '🍜', '🍚', '🍔', '🍕', '🍟', '🍱', '🍣', '🍰', '🍩', '🍦',
      '☕', '🧋', '🍺', '🍷', '🥗', '🥩', '🍎', '🍇', '🍉', '🍞',
    ],
  },
  {
    key: 'transport',
    label: '出行',
    icons: [
      '🚌', '🚇', '🚕', '🚗', '🚲', '🛵', '✈️', '🚄', '🚢', '⛽',
      '🅿️', '🚦', '🏍️', '🚁', '🗺️',
    ],
  },
  {
    key: 'shopping',
    label: '购物',
    icons: [
      '🛍️', '👕', '👗', '👟', '👜', '💄', '💍', '🧴', '🛒', '🎁',
      '📦', '🧸', '👓',
    ],
  },
  {
    key: 'home',
    label: '居家',
    icons: ['🏠', '🏡', '🛋️', '💡', '🔧', '🧹', '🪑', '🛏️', '🚿', '🧺'],
  },
  {
    key: 'fun',
    label: '娱乐',
    icons: ['🎮', '🎬', '🎵', '🎤', '🎧', '🎲', '🎯', '🎳', '🎨', '📷', '🎪', '🎢', '🎰'],
  },
  {
    key: 'health',
    label: '健康',
    icons: ['🏥', '💊', '💉', '🦷', '🧘', '🏃', '🏋️', '🩺', '🛌', '🚭'],
  },
  {
    key: 'study',
    label: '学习',
    icons: ['📚', '✏️', '📖', '🎓', '💻', '📝', '📐', '🔬', '🗂️', '🖊️'],
  },
  {
    key: 'social',
    label: '人情',
    icons: ['🧧', '🎂', '💐', '👶', '💒', '🙏', '🎉', '👨‍👩‍👧'],
  },
  {
    key: 'work',
    label: '工作',
    icons: ['💼', '📈', '💰', '💵', '🏆', '📊', '⏰', '📋', '🤝', '🏷️'],
  },
  {
    key: 'life',
    label: '生活',
    icons: ['🐱', '🐶', '🌱', '🧾', '📱', '💳', '🔋', '🎫', '☂️', '🔑'],
  },
];

/** 扁平列表（兼容旧调用，也用于需要顺序遍历的场景） */
export const CATEGORY_ICONS: string[] = CATEGORY_ICON_GROUPS.flatMap((g) => g.icons);

/** 按 key 取图标；找不到时回落到「其他」 */
export function iconOfGroup(groupKey: string): string[] {
  return CATEGORY_ICON_GROUPS.find((g) => g.key === groupKey)?.icons ?? [];
}