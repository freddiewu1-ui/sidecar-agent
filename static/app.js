const $ = id => document.getElementById(id);
let state = {phase:'idle', events:[]};
let running = false;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const ROUTES = [
  {key:'shopping', match:/购物|买|商品|数据线|购物车|京东|淘宝|价格|自营|外卖|点餐/, app:'购物 App', goal:'搜索、比较并加入购物车', result:'目标商品已加入购物车，支付未执行', risk:'支付前交接'},
  {key:'schedule', match:/提醒|待办|记得|日历|明天|后天|闹钟|日程|会议/, app:'日历 / 提醒 App', goal:'解析时间、事项和参与人', result:'提醒或日程已生成并完成字段核验', risk:'保存前交接'},
  {key:'web', match:/文章|链接|收藏|保存|稍后阅读|网页|浏览器|书签/, app:'浏览器 / 阅读 App', goal:'打开内容、保存、收藏或打标签', result:'目标内容已保存并完成状态验证', risk:'账号同步前交接'},
  {key:'files', match:/文件|文件夹|下载|PDF|图片|照片|整理|重命名|压缩/, app:'文件 / 相册 App', goal:'查找、分类、移动或重命名文件', result:'目标文件已整理，数量和位置已核验', risk:'批量修改前交接'},
  {key:'message', match:/邮件|短信|微信|消息|回复|发给|通知|沟通/, app:'邮件 / 消息 App', goal:'读取上下文、生成回复或准备发送', result:'回复草稿已生成，未自动发送', risk:'发送前交接'},
  {key:'research', match:/查|搜索|比较|资料|价格|高铁|酒店|路线|天气|新闻|推荐/, app:'搜索 / 地图 App', goal:'搜索信息、筛选候选并汇总结果', result:'候选结果已整理，关键字段完成核验', risk:'预订或付款前交接'},
  {key:'note', match:/总结|纪要|提炼|翻译|改写|写一份|生成文案|整理成/, app:'笔记 / 文档 App', goal:'读取内容、生成结构化结果并保存草稿', result:'结构化草稿已生成，未覆盖原文', risk:'保存或分享前交接'},
  {key:'media', match:/音乐|歌单|视频|播放|下载视频|播客|照片墙/, app:'媒体 App', goal:'搜索、筛选、收藏或加入播放列表', result:'目标内容已加入收藏或播放列表', risk:'公开分享前交接'}
];
const FALLBACK = {key:'general', app:'目标 App', goal:'理解任务、观察界面并完成可验证动作', result:'任务结果已生成，等待用户确认最后一步', risk:'不确定或高风险动作前交接'};

function chooseRoute(task) { return ROUTES.find(route => route.match.test(task)) || FALLBACK; }
function buildSteps(route, task) { return [
  ['observe',`读取${route.app}当前界面，确认用户前台没有被切换`],
  ['decide',`理解任务目标：${route.goal}`],
  ['act',`根据当前页面选择入口并执行第一步动作`],
  ['observe','检测加载、弹窗或页面变化，等待稳定后重新观察'],
  ['decide','根据当前可见内容筛选候选，不使用固定坐标或固定顺序'],
  ['verify',`${route.result}；核验任务对象、关键字段和目标状态`],
  ['handoff',`${route.risk}，Agent 停止并等待用户本人接管`]
]; }
function log(kind, text) { state.events=[{kind,text},...(state.events||[])].slice(0,30); renderLog(); }
function renderLog() { $('eventLog').innerHTML=state.events.length?state.events.map(e=>`<div class="event"><b>${e.kind.toUpperCase()}</b><span>${escapeHtml(e.text)}</span></div>`).join(''):'<div class="empty">输入任务后，这里会显示 Agent 的真实决策过程。</div>'; }

function renderAgentScreen() {
  const route=state.route||FALLBACK, step=state.steps?.[Math.max(0,state.step-1)], stage=state.phase==='handoff'?'handoff':state.step<2?'home':state.step<5?'working':'verify';
  let inner='';
  if(stage==='home') inner=`<div class="shop-body"><div class="shop-title">${route.app}</div><div class="verify">Agent 正在观察目标 App，用户前台保持不变</div></div>`;
  if(stage==='working') inner=`<div class="shop-body"><div class="shop-title">${route.goal}</div><div class="cart-item"><span class="cart-check">⌁</span><div><b>当前动作由界面状态决定</b><div class="product-note">${escapeHtml(step?.[1]||'正在读取界面')}</div></div></div><div class="verify">加载和弹窗会触发重新观察 ✓</div></div>`;
  if(stage==='verify') inner=`<div class="shop-body"><div class="shop-title">结果核验</div><div class="verify">${escapeHtml(route.result)}<br/>对象、字段、状态已核对 ✓</div></div>`;
  if(stage==='handoff') inner=`<div class="shop-body"><div class="shop-title">已到达用户确认边界</div><div class="verify" style="background:#fff7e9;color:#9b6d28">${escapeHtml(route.risk)}<br/>Agent 已安全停下</div></div>`;
  $('agentPhone').innerHTML=`<div class="phone-top"><span>9:41</span><span>▮▮▮ Wi-Fi ᛒ</span></div><div class="shop-nav"><span>${route.app} · Agent 隔离屏</span><span>⌁</span></div>${inner}`;
}
function render() { renderAgentScreen(); renderLog(); $('statusText').textContent=state.status||'等待任务'; $('statusSub').textContent=state.phase==='handoff'?'请接管最后一步，Agent 不会越过用户确认':'Agent 会重新观察页面再决定下一步'; $('progressBar').style.width=`${state.total?Math.round(state.step/state.total*100):0}%`; $('runningPill').textContent=state.phase==='running'?'● 执行中':state.phase==='handoff'?'● 等待接管':state.phase==='done'?'✓ 已完成':'● 待命'; $('agentFoot').textContent=state.phase==='running'?'Agent 正在观察隔离屏':state.phase==='handoff'?'已到达用户确认边界':state.phase==='done'?'结果已验证':'尚未开始任务'; }

async function runAgent() { const task=$('taskInput').value.trim(); if(!task||running)return; running=true; const route=chooseRoute(task); const steps=buildSteps(route,task); state={task,route,steps,phase:'running',status:`已识别任务类型：${route.app}`,step:0,total:steps.length,events:[]}; render(); log('system','任务已进入后台队列，用户屏幕保持不变'); await sleep(600); for(let i=0;i<steps.length;i++){await sleep(i===3?850:600); const step=steps[i]; state.step=i+1; state.status=step[1]; render(); log(step[0],step[1]);} await sleep(500); state.phase='handoff'; state.status=`${route.result}，${route.risk}`; render(); log('handoff','已到达安全边界：Agent 停止，等待用户本人接管'); running=false; }
function sendChat(){const body=$('chatBody');body.insertAdjacentHTML('beforeend','<div class="bubble self">我边聊天边让 Sidecar 在后台处理，前台没有被打断。</div>');body.scrollTop=body.scrollHeight;$('typingPreview').textContent='消息已发送 · 继续使用前台';}
$('startBtn').addEventListener('click',runAgent);$('sendChat').addEventListener('click',sendChat);document.querySelectorAll('.quick-tasks button').forEach(button=>button.addEventListener('click',()=>{$('taskInput').value=button.dataset.task;}));render();
