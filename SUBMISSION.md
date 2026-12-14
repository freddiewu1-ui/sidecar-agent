# Sidecar Agent · 作业交付说明

## 一句话介绍

Sidecar 让用户继续使用手机前台，同时在隔离执行屏中根据自然语言完成多类手机任务，并在高风险边界主动交给用户接管。

## 提交项 1：GitHub 仓库

GitHub 仓库链接：[https://github.com/freddiewu1-ui/sidecar-agent](https://github.com/freddiewu1-ui/sidecar-agent)

仓库为公开仓库，评审方可以直接访问。提交仓库时保留整个项目目录，不要只上传 `static` 文件夹。

## 提交项 3：技术选型说明

本项目采用“浏览器演示层 + 可替换的 Android 适配层”设计。

- 演示层使用 Python 标准库提供本地 HTTP 服务，使用原生 HTML、CSS、JavaScript 实现界面，不依赖第三方包，下载后即可运行。
- 页面分为用户前台和 Agent 隔离执行屏两个区域，用来直观证明用户可以继续操作，同时 Agent 仍在执行任务。
- Agent 采用 `Observe → Decide → Act → Verify` 状态循环：先观察当前页面，再决定动作，只在 Agent 区域执行，最后验证结果，而不是播放固定点击序列。
- 当前演示支持购物、提醒、网页收藏、文件整理、信息检索、消息/邮件、笔记总结和媒体整理等任务路线；未命中固定分类时进入通用安全路线。
- 真机适配计划使用 Android `AccessibilityService` 读取和操作控件，使用 `MediaProjection` 获取实时画面，使用 `VirtualDisplay` 将目标 App 放到 Agent 的独立显示区域。
- 对支付、登录、验证码、发送消息、权限授权和批量修改等高风险动作，Agent 会主动暂停并交给用户确认，避免替用户完成不可逆操作。

选择浏览器演示而不是直接实现完整 Android 真机版本，是为了在没有 Android SDK、ADB 和特定设备环境的情况下保证评审可以稳定运行；核心 Agent 循环和隔离交互已经通过浏览器双面板完整展示，后续可以通过 Adapter 接入真实 Android App。

## 交付内容

- `server.py`：零依赖本地启动服务
- `static/index.html`：完整演示页面
- `static/app.js`：多任务识别、通用 Agent 任务循环和用户接管逻辑
- `static/styles.css`：演示界面
- `README.md`：技术说明、权限设计、答辩准备
- `tests/test_server.py`：启动和接口 smoke test

## 最简单的运行方式

```bash
cd sidecar-agent
python3 server.py
```

打开 `http://127.0.0.1:8765`，可以点击购物、提醒、收藏文章、整理文件、查信息、做总结等快捷任务，也可以自己输入自然语言任务。

也可以直接双击打开 `static/index.html`，无需服务端即可观看前端演示。

## 1 分钟演示词

“我现在让 Sidecar 帮我找一根 50 元以内、评价较好的 Type-C 数据线，加入购物车但不要支付。任务开始后，我继续在左侧聊天并发送消息。右侧是 Agent 的隔离执行屏，它会观察页面、判断当前商品是否满足条件、核验详情，再把商品放进购物车。现在结果已经验证，但 Agent 停在支付前，最后一步必须由我本人确认。”

## 作业要求对应关系

| 作业要求 | 本项目展示 |
| --- | --- |
| 用户和 Agent 同时使用手机 | 左侧前台聊天与右侧隔离执行屏同时运行 |
| Agent 不是固定脚本 | 每一步有 Observe / Decide / Act / Verify 日志 |
| 不打扰用户 | Agent 不修改前台、不抢键盘、不抢焦点 |
| 结果可验证 | 购物车出现明确商品、价格和未支付状态 |
| 主动交接 | 支付前自动停下并请求用户接管 |

## 注意

本交付包是可直接演示的轻量版本。它把 Android 的隔离屏适配抽象成了浏览器里的两个独立面板，便于在没有 Android SDK 的环境中稳定演示 Agent 核心。真机接入方式已经写在 README 中，不把模拟演示伪装成真实京东操作。
