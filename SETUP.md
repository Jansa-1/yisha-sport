# 运动健康小程序 - 上线配置指南

## 一、云函数 API Key 配置

AI 拍照识食功能需要配置阿里云 DashScope API Key：

1. 登录 [阿里云 DashScope 控制台](https://dashscope.aliyun.com)
2. 开通"模型服务灵积"，获取 API Key
3. 打开 **微信云开发控制台** → 云函数 → `recognizeFood` → 环境变量
4. 添加环境变量：
   - 键：`DASHSCOPE_API_KEY`
   - 值：你的 DashScope API Key（sk- 开头）
5. 点击**部署云函数**

未配置 API Key 时，拍照识食功能会提示用户"API Key 未配置"并回退到本地食物库推荐。

## 二、微信审核前准备

### 2.1 隐私政策

- 登录 [微信小程序管理后台](https://mp.weixin.qq.com)
- 设置 → 基本设置 → 服务内容声明 → 填写隐私保护指引
- 可参考本小程序内 `pages/privacy/privacy.wxml` 中的隐私政策文本

### 2.2 功能配置

- 开发 → 开发管理 → 接口设置 → 确认以下接口已开通：
  - 获取微信头像（chooseAvatar）
  - 获取微信昵称（input type="nickname"）
  - 云开发 SDK
  - 图片选择（chooseMedia）

### 2.3 云开发环境

- 确认云开发环境 `jansa-1-d7g9h5tff85ca24e4` 已创建
- 确保数据库集合 `userData` 已创建（首次使用时可自动创建）
- 确保 `recognizeFood` 云函数已上传并部署

## 三、发布设置

### 3.1 project.config.json 已配置

| 配置项 | 值 | 说明 |
|--------|-----|------|
| `minified` | true | 代码压缩 |
| `uploadWithSourceMap` | false | 不上传源码映射 |
| `libVersion` | 3.16.1 | 稳定基础库版本 |
| `ignoreUploadUnusedFiles` | true | 忽略未使用文件 |

### 3.2 发布步骤

1. 微信开发者工具 → 上传
2. 版本号：建议 1.0.0
3. 登录管理后台 → 版本管理 → 提交审核
4. 审核通过后发布上线

## 四、常见问题

**Q: 云同步不工作？**
A: 检查 `app.ts` 中 `wx.cloud.init()` 的 env 是否正确，确认微信云开发环境已激活。

**Q: AI 识别功能报错？**
A: 确认已在云控制台配置 `DASHSCOPE_API_KEY` 环境变量并重新部署云函数。DashScope API 免费额度：每月 100 万 tokens（约 2000-5000 次识别）。

**Q: 登录后数据没同步回来？**
A: 确认本地数据未被清除（登出不会删除数据）。如果云端数据为空，可能是之前未在登录状态下使用导致数据未上传。
