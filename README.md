# 记一笔 · 手机记账 App

一款纯本地、无需登录的记账 App。基于 **Expo + React Native + TypeScript**，一套代码同时跑 iOS / Android / Web。

> 所有数据只存在手机本地（AsyncStorage），不上传任何服务器，卸载 App 即清除。

## 界面预览

| 明细（首页） | 统计 |
| --- | --- |
| ![明细](screenshots/01-明细.png) | ![统计](screenshots/02-统计.png) |

| 记一笔 | 设置 |
| --- | --- |
| ![记一笔](screenshots/03-记一笔.png) | ![设置](screenshots/04-设置.png) |

---

## 一、功能

### 1. 记账
- **3×4 自定义数字键盘**：3 秒记完一笔，不用弹系统键盘
- **支出 / 收入** 双类型，10 + 6 个预置分类（可增删改、隐藏）
- 选择**账户**（现金 / 微信 / 支付宝 / 银行卡，可增删）、**日期**（滚轮选择）
- **备注**可选
- 记录可**点击编辑**、**长按删除**

### 2. 明细
- 首页只显示**当前月**，顶部是账本名和年月，点年月用滚轮换月
- 列表**滑到顶部/底部自动切换**上/下个月（网页版暂不支持滑动，用滚轮换月）
- 右上角 🔍 进入**查账单**二级页：搜索框 + 时间范围（本月 / 上月 / 近 3 月 / 今年 / 全部 / **自定义起止日**）
- 查账单页可**跨月搜索**（备注、分类名、日期、金额），结果带日期分组和当日小计，点任意记录直接跳去修改
- 显示支出 / 收入 / 结余三栏，右侧显示当前月份的笔数
- 按日分组，每天显示当日小计
- 顶部可切换账本（日常 / 旅行 / 装修…独立核算）
- 月度预算进度条（超支变红，显示该月预算）

### 3. 统计
- **切换月份**：点顶部的「2026年12月 ▾」，用滚轮选年月（不用左右点来点去）
- 环形图看**分类占比**（Top 6 + 其他）
- 笔数 / 日均 / 最大单笔
- 分类排行（金额 + 百分比 + 进度条）
- **近 6 个月**支出 / 收入柱状图对比
- **导出报表**：一张 750 宽的完整长图（PNG，直接发微信 / 存相册）+ 当月明细 CSV

### 4. 设置
- **账本管理**：多账本独立记账
- **分类管理**：图标、名称、颜色自定；**115 个图标按吃喝 / 出行 / 购物 / 居家 / 娱乐 / 健康 / 学习 / 人情 / 工作 / 生活 10 组分类挑选**；关闭开关隐藏（历史记录仍保留）
- **账户管理**：期初余额 + 自动结余
- **周期账单**：房租、会员订阅等每月自动记一笔（当天打开 App 自动补记）
- **月度预算**：总预算 + 分类预算
- **数据与备份**：导出 CSV（Excel 可打开）/ 导出 JSON 完整备份 / 导入账单（合并）/ 导入恢复 / 载入示例 / 清空
- **导入账单**：粘贴 CSV 或文本，自动识别日期、收支、金额、分类、账户；缺的分类和账户自动创建；可跳过完全相同的已有记录；**合并导入不覆盖原数据**
- **暗色模式**：跟随系统自动切换

### 5. 进阶（钱迹风格）
- **资产负债总览**：首页摘要卡显示「净值 = 资产 − 负债」、资产 / 负债小字、别人欠我 / 我欠别人；设置页顶部有完整资产概览（含每个账户余额）
- **账户转账**：现金 → 银行卡之类的账户间划转，**不计入收支**，只影响账户余额
- **债务借还**：「别人欠我 / 我欠别人」两本账，可标记结清、编辑、删除；未结清金额进入应收 / 应付
- **应用锁**：设置 4 位数字密码，App 冷启动时先解锁再进账本（运行中打开开关不会立刻锁住，下次启动生效）
- **连续记账**：开启后保存一笔留在页面并提示「已记 -xx」，可接着记下一笔；可在设置里关掉
- **记账日历**：设置 → 记账日历，按月看每天花了多少（支出越多底色越深），点某天看当天明细，点顶部月份用滚轮换月
- **标签**：记账时可加最多 6 个标签（空格或逗号分隔，自动去 `#`），标签跟在金额下方

---

## 二、运行

依赖已装好（`node_modules` 齐全），**不需要再 `npm install`**。
本机 Node 不是全局安装，所以启动脚本里已写死便携版 Node 的路径，直接双击即可，不用配环境变量。

### 1. 双击启动（最简单）

| 脚本 | 用途 |
| --- | --- |
| **`start-web.cmd`** | 浏览器预览，启动后自动打开 `http://localhost:8081`，界面按手机比例居中 |
| **`start-expo.cmd`** | 手机真机，终端会打印二维码，手机用 Expo Go 扫 |

关闭黑色命令行窗口即停止服务。

### 2. 手动命令（脚本被拦截时用）

PowerShell 或 CMD 里：

```bat
set "PATH=C:\Users\XuanRan\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin;%PATH%"
cd /d "C:\Users\XuanRan\Documents\deepseek-harness\default-workspace\ledger-app"
node node_modules\expo\bin\cli start --web
```

把 `start --web` 换成 `start` 就是真机模式。

### 3. 真机运行（推荐）

1. 手机应用商店搜索 **Expo Go** 并安装；
2. 手机和电脑连**同一个 Wi-Fi**；
3. 双击 `start-expo.cmd`，等终端出现二维码：
   - iPhone：用**相机**扫码 → 点弹出的「在 Expo Go 中打开」；
   - Android：打开 Expo Go → 「Scan QR code」；
4. 手机上就是真实 App 了，数据存在手机本地；改代码保存会自动热重载。

> 同一 Wi-Fi 下扫码连不上时，多半是 Windows 防火墙拦了 8081 端口，允许 Node.js 通过专用网络即可。

### 4. 打包成独立 App（不依赖 Expo Go）

需要注册 [Expo](https://expo.dev) 账号（免费）：

```bat
set "PATH=C:\Users\XuanRan\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin;%PATH%"
cd /d "C:\Users\XuanRan\Documents\deepseek-harness\default-workspace\ledger-app"
npx eas-cli login
npx eas-cli build -p android --profile preview   :: 云构建出 APK，下载后直接装
npx eas-cli build -p ios --profile preview       :: iOS 需 Apple 开发者账号才能装真机
```

`app.json` 里的包名已设为 `com.xuanran.ledger`，可自行修改。

---

## 三、目录结构

```
ledger-app/
├── start-web.cmd            # 双击：浏览器预览
├── start-expo.cmd           # 双击：手机真机（二维码）
├── screenshots/             # 界面截图
├── App.tsx                  # 入口（转发到 src/App）
├── app.json                 # Expo 配置（名称、包名、图标、启动页）
├── src/
│   ├── App.tsx              # 根组件：Tab 切换、弹层、Web 手机框
│   ├── types.ts             # 数据模型
│   ├── nav.ts               # 二级页路由类型
│   ├── theme.ts             # 亮 / 暗两套配色 + 分类色板
│   ├── theme-context.tsx    # 主题 Provider
│   ├── store/
│   │   ├── db.tsx           # 全局状态（AsyncStorage 持久化 + 周期账单补记 + 预算）
│   │   └── backup.ts        # 导出 CSV / JSON、解析导入、示例数据
│   ├── lib/
│   │   ├── format.ts        # 金额格式化（分 → 元）、解析输入
│   │   ├── date.ts          # 年月日工具
│   │   ├── stats.ts         # 汇总、分类统计、账户余额、时间范围查询、搜索
│   │   ├── range.ts         # 时间范围（本月/上月/近3月/今年/全部/自定义起止）
│   │   ├── icons.ts         # 115 个分类图标，按 10 组分类
│   │   └── export.ts        # CSV 导出 + 报表节点（同一份数据渲染组件 / 序列化 SVG）
│   ├── components/
│   │   ├── ui.tsx           # 通用组件（卡片、列表行、按钮、弹层、键盘…）
│   │   ├── TxList.tsx       # 按日期分组的账单列表（明细与将来的账本预览共用）
│   │   ├── RangeChips.tsx   # 时间范围一行（本月/上月/近3月/今年/全部/自定义）
│   │   ├── charts.tsx       # 环形图、柱状图、进度条
│   │   ├── report-svg.tsx   # 报表 SVG 组件（原生端 toDataURL 导出 PNG）
│   │   ├── DateWheelSheet.tsx # 滚轮选日期（年月日 / 年月两种模式）
│   │   └── Keypad.tsx       # 记账数字键盘
│   └── screens/
│       ├── ListScreen.tsx   # 明细（首页，当前月 + 滑动换月）
│       ├── SearchScreen.tsx # 查账单（二级页：跨月搜索 + 时间范围）
│       ├── StatsScreen.tsx  # 统计
│       ├── SettingsScreen.tsx
│       ├── EntryScreen.tsx  # 记一笔 / 编辑
│       └── manage.tsx       # 账本/分类/账户/周期账单/预算/数据 六个二级页
```

---

## 四、数据结构

```ts
Tx        { id, type:'expense'|'income', amount:分, categoryId, accountId,
            bookId, date:'YYYY-MM-DD', note, createdAt }

Category  { id, name, type, emoji, color, archived, sort }
Account   { id, name, emoji, initialBalance:分, archived, sort }
Book      { id, name, emoji, sort }
Budget    { id, bookId, amount:分, categoryId?, createdAt }
Recurring { id, type, amount:分, categoryId, accountId, note,
            day:1-31, enabled, lastRunMonth, createdAt }
```

- 金额一律以**分（整数）**存储，避免浮点误差，展示时除 100。
- **JSON 备份**：`{ version, exportedAt, txs, categories, accounts, books, budgets, recurring, settings }`。
- **CSV**：带 BOM，Excel 直接双击打开不乱码。数据页导出全量（`日期,类型,分类,金额(元),账户,账本,备注`），统计页导出当月（`日期,类型,分类,金额(元),账户,备注`）。

---

## 五、已知限制

- 周期账单依赖「打开 App」触发补记，不是后台定时任务（纯本地 App 不做后台推送，更省电）。
- 多设备同步、云备份不做（本地优先）。
- Web 版只是预览，正式使用请跑在手机上。

## 六、许可证

本项目基于 [MIT License](./LICENSE) 开源，© 2026 XuanRan。
欢迎学习、二次开发与商用，保留版权声明即可。
