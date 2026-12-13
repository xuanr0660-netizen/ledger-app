# 项目约定

## 构建前必须升级版本号（硬性要求）

每次执行 `eas build` 之前，**先改 `app.json`**：

```json
"version": "1.2.0",        // 至少升一位小版本，功能有变化时升中版本
"android": {
  "versionCode": 3         // 每次都 +1，绝不能和已发布的相同
}
```

原因：安卓（尤其小米/HyperOS）遇到和已安装应用**相同 versionCode** 的 APK，常常不把它当更新，点开就是「打开旧应用」或提示「已安装」，安装界面根本不出现。用户已经踩过这个坑。

### 检查清单

1. 确认 `app.json` 的 `version` 和 `android.versionCode` 都比上一次构建大
2. `git commit` 后再构建（EAS 用当前工作区打包，未提交的改动也会进包，但记录对不上）
3. 构建命令：

```powershell
$nodeDir = 'C:\Users\XuanRan\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin'
$env:PATH = "$nodeDir;C:\Program Files\Git\cmd;" + $env:PATH
Set-Location 'C:\Users\XuanRan\Documents\deepseek-harness\default-workspace\ledger-app'
& "$nodeDir\node.exe" 'C:\Users\XuanRan\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' dlx eas-cli@latest build -p android --profile preview --non-interactive
```

4. 构建完成后把 APK 下载链接发给用户

### 版本号历史

| version | versionCode | 说明 |
| --- | --- | --- |
| 1.0.0 | 1 | 首版 |
| 1.1.0 | 2 | 导入账单、动画优化 |
| 1.2.0 | 3 | 查账单二级页、日历大额、导出、暗色修复 |