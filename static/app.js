const $ = id => document.getElementById(id);
let state = {phase:'idle', events:[], target:{}};
let running = false;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const ROUTES = [
  {key:'shopping', match:/购物|买|商品|数据线|购物车|京东|淘宝|价格|自营|外卖|点餐/, app:'购物 App', goal:'搜索、比较并加入购物车', result:'目标商品已加入购物车，支付未执行', risk:'支付前交接'},
  {key:'schedule', match:/提醒|待办|记得|日历|明天|后天|闹钟|日程|会议/, app:'日历 / 提醒 App', goal:'解析时间、事项和参与人', result:'提醒草稿已填写，等待用户确认保存', risk:'保存前交接'},
  {key:'web', match:/文章|链接|收藏|保存|稍后阅读|网页|浏览器|书签/, app:'浏览器 / 阅读 App', goal:'打开内容、保存、收藏或打标签', result:'目标内容已保存并完成状态验证', risk:'账号同步前交接'},
  {key:'files', match:/文件|文件夹|下载|PDF|图片|照片|整理|重命名|压缩/, app:'文件 / 相册 App', goal:'查找、分类、移动或重命名文件', result:'目标文件已整理，数量和位置已核验', risk:'批量修改前交接'},
  {key:'message', match:/邮件|短信|微信|消息|回复|发给|通知|沟通/, app:'邮件 / 消息 App', goal:'读取上下文、生成回复或准备发送', result:'回复草稿已生成，未自动发送', risk:'发送前交接'},
  {key:'research', match:/查|搜索|比较|资料|价格|高铁|酒店|路线|天气|新闻|推荐/, app:'搜索 / 地图 App', goal:'搜索信息、筛选候选并汇总结果', result:'候选结果已整理，关键字段完成核验', risk:'预订或付款前交接'},
  {key:'note', match:/总结|纪要|提炼|翻译|改写|写一份|生成文案|整理成/, app:'笔记 / 文档 App', goal:'读取内容、生成结构化结果并保存草稿', result:'结构化草稿已生成，未覆盖原文', risk:'保存或分享前交接'},
  {key:'media', match:/音乐|歌单|视频|播放|下载视频|播客|照片墙/, app:'媒体 App', goal:'搜索、筛选、收藏或加入播放列表', result:'目标内容已加入收藏或播放列表', risk:'公开分享前交接'}
];
const FALLBACK = {key:'general', app:'目标 App', goal:'理解任务、观察界面并完成可验证动作', result:'任务结果已生成，等待用户确认最后一步', risk:'不确定或高风险动作前交接'};
function chooseRoute(task) { return ROUTES.find(route => route.match.test(task)) || FALLBACK; }
function buildSteps(route) { return [
  ['observe',`读取${route.app}当前界面，确认用户前台没有被切换`],
  ['decide',`理解任务目标：${route.goal}`],
  ['act','根据当前页面选择入口并执行第一步动作'],
  ['observe','检测加载、弹窗或页面变化，等待稳定后重新观察'],
  ['decide','根据当前可见内容筛选候选，不使用固定坐标或固定顺序'],
  ['verify',`${route.result}；核验任务对象、关键字段和目标状态`],
  ['handoff',`${route.risk}，Agent 停止并等待用户本人接管`]
]; }
function log(kind, text) { state.events=[{kind,text},...(state.events||[])].slice(0,30); renderLog(); }
function renderLog() { $('eventLog').innerHTML=state.events.length?state.events.map(e=>`<div class="event"><b>${e.kind.toUpperCase()}</b><span>${escapeHtml(e.text)}</span></div>`).join(''):'<div class="empty">输入任务后，这里会显示 Agent 的真实决策过程。</div>'; }

function targetHeader(route, subtitle='Agent 正在读取页面状态') { return `<div class="live-target"><span class="live-dot"></span> LIVE TARGET APP · ${escapeHtml(subtitle)}</div><div class="target-nav"><b>${escapeHtml(route.app)}</b><span>后台隔离屏</span></div>`; }
function renderShopping(route) {
  const cart = state.target.cart ? `<div class="target-result"><b>购物车 · 1 件</b><span>Type-C 数据线 · ¥29.90</span><em>已核验 · 未支付</em></div>` : '';
  return `${targetHeader(route, state.target.cart?'购物车状态已真实改变':'正在观察商品列表')}<div class="target-search">搜索：Type-C 数据线 <span>⌕</span></div><div class="target-list"><div class="target-product"><div class="target-thumb cable">USB-C</div><div><b>Type-C 快充数据线 1m</b><small>评价 4.9 · 2.1 万条评价</small><strong>¥29.90</strong></div><button class="target-action">${state.target.cart?'已加入':'加入购物车'}</button></div><div class="target-product"><div class="target-thumb cable alt">USB-C</div><div><b>编织 Type-C 数据线 2m</b><small>评价 4.7 · 8600 条评价</small><strong>¥39.90</strong></div><button class="target-action">${state.target.cart?'候选':'加入购物车'}</button></div></div>${cart}`;
}
function renderSchedule(route) {
  const t=state.target;
  const form=`<div class="target-form-card"><div class="target-form-title">新建提醒</div><label>日期<input value="${escapeHtml(t.date||'明天')}" readonly></label><label>时间<input value="${escapeHtml(t.time||'上午 9:00')}" readonly></label><label>事项<input value="${escapeHtml(t.title||'给客户发送合同')}" readonly></label><button class="target-save">${t.saved?'已保存':'等待用户确认保存'}</button></div>`;
  return `${targetHeader(route, t.saved?'提醒已写入日历状态':'正在解析提醒字段')}<div class="target-calendar"><div class="calendar-date">12月24日 · 周四</div>${t.saved?'<div class="target-result"><b>09:00 给客户发送合同</b><span>日历提醒已创建</span><em>已核验</em></div>':form}</div>`;
}
function renderGeneric(route) {
  const t=state.target;
  const labels={web:['稍后阅读','AI Agent 设计文章','已保存并添加标签：AI'],files:['工作资料文件夹','会议材料.pdf','已移动 · 位置已核验'],message:['回复草稿','明天下午可以，收到后我确认。','未发送'],research:['搜索结果','高铁 G123 · 07:12 出发','候选结果已核验'],note:['会议纪要草稿','一、市场数据；二、行动项；三、负责人','未覆盖原文'],media:['跑步歌单','Morning Run · 12 首','已加入播放列表'],general:['任务结果','Agent 已完成可验证动作','等待用户确认']};
  const item=labels[route.key]||labels.general;
  return `${targetHeader(route, t.completed?'结果状态已真实改变':'正在观察目标页面')}<div class="target-generic"><div class="generic-title">${item[0]}</div><div class="generic-item"><b>${item[1]}</b><span>${t.completed?item[2]:'Agent 正在读取并处理当前内容'}</span></div>${t.completed?'<div class="target-result"><b>结果已验证</b><span>对象、关键字段和状态已核对</span><em>完成</em></div>':''}</div>`;
}
function renderAgentScreen() {
  const route=state.route||FALLBACK;
  let inner=route.key==='shopping'?renderShopping(route):route.key==='schedule'?renderSchedule(route):renderGeneric(route);
  if(state.phase==='handoff') inner+=`<div class="boundary-banner"><b>已到达用户确认边界</b><span>${escapeHtml(route.risk)}</span><small>Agent 已安全停下，最后一步由用户本人决定</small></div>`;
  $('agentPhone').innerHTML=`<div class="phone-top"><span>9:41</span><span>▮▮▮ Wi-Fi ᛒ</span></div>${inner}`;
}
function applyAction(route, index, task) {
  if(index===2) {
    if(route.key==='shopping') state.target.cart=true;
    if(route.key==='schedule') { state.target.date='明天'; state.target.time='上午 9:00'; state.target.title=task.replace(/^.*提醒我?/,'').trim()||'给客户发送合同'; }
    if(['web','files','message','research','note','media'].includes(route.key)) state.target.completed=true;
  }
  if(index===5) state.target.verified=true;
}
function render() { renderAgentScreen(); renderLog(); $('statusText').textContent=state.status||'等待任务'; $('statusSub').textContent=state.phase==='handoff'?'请接管最后一步，Agent 不会越过用户确认':'Agent 会重新观察真实目标页面再决定下一步'; $('progressBar').style.width=`${state.total?Math.round(state.step/state.total*100):0}%`; $('runningPill').textContent=state.phase==='running'?'● 执行中':state.phase==='handoff'?'● 等待接管':state.phase==='done'?'✓ 已完成':'● 待命'; $('agentFoot').textContent=state.phase==='running'?'正在读取并操作目标 App 页面':state.phase==='handoff'?'已到达用户确认边界':state.phase==='done'?'结果已验证':'尚未开始任务'; }
async function runAgent() { const task=$('taskInput').value.trim(); if(!task||running)return; running=true; const route=chooseRoute(task); const steps=buildSteps(route); state={task,route,steps,phase:'running',status:`已识别任务类型：${route.app}`,step:0,total:steps.length,events:[],target:{}}; render(); log('system','任务已进入后台队列，用户屏幕保持不变'); await sleep(700); for(let i=0;i<steps.length;i++){await sleep(i===3?900:700); const step=steps[i]; applyAction(route,i,task); state.step=i+1; state.status=step[1]; render(); log(step[0],step[1]);} await sleep(500); state.phase='handoff'; state.status=`${route.result}，${route.risk}`; render(); log('handoff','已到达安全边界：Agent 停止，等待用户本人接管'); running=false; }
function sendChat(){const body=$('chatBody');body.insertAdjacentHTML('beforeend','<div class="bubble self">我边聊天边让 Sidecar 在后台处理，前台没有被打断。</div>');body.scrollTop=body.scrollHeight;$('typingPreview').textContent='消息已发送 · 继续使用前台';}
$('startBtn').addEventListener('click',runAgent);$('sendChat').addEventListener('click',sendChat);document.querySelectorAll('.quick-tasks button').forEach(button=>button.addEventListener('click',()=>{$('taskInput').value=button.dataset.task;}));render();
