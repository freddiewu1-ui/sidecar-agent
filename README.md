# Sidecar Agent

> 一个在用户继续使用手机时，通过隔离显示屏操作 App 的旁路 Agent 演示。

## 提交信息

- GitHub 仓库：[freddiewu1-ui/sidecar-agent](https://github.com/freddiewu1-ui/sidecar-agent)
- 仓库为公开仓库，评审方可以直接访问。

## 当前可运行版本

本仓库提供一个零依赖的浏览器演示，启动后即可看到完整闭环：

- 左侧用户前台可以继续聊天、点击“模拟发送”；
- 右侧 Agent 在隔离屏观察不同类型的目标 App；
- 根据自然语言自动选择购物、提醒/日历、网页收藏、文件整理、邮件/消息、信息检索、笔记总结、媒体整理等任务路线；
- Agent 根据当前页面状态选择下一步，而不是播放固定点击动画；
- 每一步都会重新观察并记录决策和验证结果；
- 在支付、发送、批量修改、账号同步等高风险边界停下，交给用户接管；
- 最终结果在 Agent 隔离屏中按任务类型验证。

## 启动

需要 Python 3.9+，不需要安装第三方包：

```bash
cd sidecar-agent
python3 server.py
```

打开 <http://127.0.0.1:8765>，可以点击快捷任务，也可以自己输入自然语言任务。没有命中固定分类时，会进入通用安全路线。

## 技术选型说明

### 演示层：Python 标准库 + 原生 HTML/CSS/JavaScript

本项目选择 Python 标准库提供本地 HTTP 服务，前端使用原生 HTML、CSS 和 JavaScript，没有引入第三方依赖。这样做的原因是：

1. 项目下载后即可运行，降低评审环境中的安装和依赖问题。
2. 前端可以直接展示“用户前台”和“Agent 隔离执行屏”两个同时运行的区域，清楚体现不打扰用户的核心体验。
3. Python 服务负责保存任务状态和提供接口，浏览器负责实时渲染过程，结构简单，便于调试和替换。

### Agent 核心：Observe → Decide → Act → Verify

Agent 采用状态驱动的任务循环，而不是固定坐标点击脚本：

- `Observe`：读取当前模拟 App 状态、页面内容和任务进度。
- `Decide`：根据自然语言任务和当前状态选择下一步动作。
- `Act`：只在右侧 Agent 隔离屏中执行动作，不操作用户左侧前台。
- `Verify`：检查动作后的结果是否满足目标；失败时重新观察或进入安全交接。

这种设计可以应对页面变化、弹窗、等待和不同类型任务，也能在答辩中通过日志证明每一步是基于当前状态作出的决策。

### 真机落地：Android AccessibilityService + MediaProjection + VirtualDisplay

浏览器版本是为了保证作业能够稳定演示，真实 Android 版本的技术路线选择如下：

- `AccessibilityService`：读取目标 App 的可访问节点，并执行语义化点击、输入等操作。
- `MediaProjection`：获取 Agent 执行区域的实时画面，作为视觉观察和演示投屏来源。
- `VirtualDisplay`：把目标 App 放到独立显示区域，让 Agent 与用户前台同时工作。
- 节点优先、视觉兜底：优先使用可访问节点定位控件，节点不可用时再使用屏幕图像理解。
- 用户接管机制：登录、验证码、支付、发送消息、权限授权和批量修改等高风险步骤不自动完成，而是停下并请求用户确认。

### 选择这些技术的取舍

没有直接实现完整 Android 真机版本，是因为真机适配需要 Android SDK、ADB、Java 环境以及不同厂商对多屏和无障碍能力的支持。当前版本优先保证核心产品逻辑可运行、可观察、可验证；同时通过 Adapter 接口保留了后续接入真实 Android App 的路径。

## 为什么这样设计

作业的关键不是“让模型会点按钮”，而是证明用户和 Agent 能同时使用同一台设备。Sidecar 将用户的主显示和 Agent 的执行显示隔离：Agent 只读写后台显示，绝不切换用户前台 App、抢焦点或注入用户键盘。状态提示只用于告知进度，不承担输入功能。

演示版将真实 Android 设备上的 `AccessibilityService + MediaProjection + VirtualDisplay` 抽象成浏览器里的两个独立显示面板。要接真机时，将 `DemoAppAdapter` 替换为 Android Adapter 即可，Agent 的核心循环不变：

```text
observe(screen + accessibility tree)
  → decide(structured action)
  → act(on agent display only)
  → verify(post-condition)
  → recover or handoff
```

## 真机适配接口

推荐的 Android 落地方式：

1. 宿主 App 申请 AccessibilityService，读取目标 App 的可访问节点。
2. 使用 MediaProjection 获取 Agent 显示区域截图；节点优先，截图作为视觉兜底。
3. 创建 VirtualDisplay，把目标 App 启动到 Agent displayId。
4. 使用节点 action 或带 displayId 的手势执行动作。
5. 用户主屏只保留一个 `FLAG_NOT_FOCUSABLE | FLAG_NOT_TOUCHABLE` 的小状态胶囊。
6. 登录、验证码、支付、权限弹窗都转成 handoff，不自动越过。

普通用户设备需要用户明确开启无障碍和投屏权限；不依赖 Root。若系统或目标 App 不支持第二显示屏，可退化为第二台 Android 设备/模拟器，使用同一账号完成真实任务。

## 防止“脚本冒充 Agent”的约束

- 不保存商品卡片的固定坐标。
- 每次动作前读取当前屏幕状态。
- 页面加载、弹窗、无结果时重新观察并恢复。
- 商品选择来自当前可见文本和约束，而不是固定第一个按钮。
- 动作完成后必须验证购物车状态。
- 高风险边界由 Agent 主动停下，而不是继续执行。

## 30 分钟答辩重点

- 为什么隔离显示能保证不打扰用户。
- 观察—决策—操作—验证循环如何区别于固定脚本。
- 目标 App 页面变化、弹窗和网络等待如何恢复。
- 为什么支付、登录和验证码必须交给用户。
- 为什么演示结果是真实状态，而不是进度条。
- 真机权限如何申请，以及普通用户如何安装和使用。

## 当前边界

此目录中的浏览器版本是可运行的演示和 Agent 核心逻辑样板；它不伪装成已经连接京东或任意真实 Android App。真机 Adapter 需要在有 Android SDK/ADB/Java 的环境中编译和安装，这是部署层工作，不影响当前演示闭环。
