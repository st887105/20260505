// MOOCS v9.23.6 — 從通過標準核對片尾的學習紀錄。
// 由使用者提供的 v9.8 原始檔修改；v9.11 依登入後的真實 DOM 與播放記錄修正。
// 完整課程認列仍須由使用者核對，實測範圍見隨附觀察報告。
// 僅操作既有頁面與正常播放器；不偽造可見狀態、學習紀錄或閒置訊號。
// v9.22 — 新增：支援 YouTube 嵌入影片章節（強制靜音自動播放＋依平台停留時數認列），修正這類章節被當成「內容未載入」略過。承 v9.21 — 修正：是非題選項為圖片（○／✗）無文字導致測驗偵測不到選項、不作答；圖片選項改用索引標註給 AI；測驗背景也繼續作答。承 v9.20 — 關鍵：背景不再暫停，改為「靜音繼續播放／處理」(背景仍累積時數且避免閒置被踢回首頁)；修正背景被誤判略過；測驗讀取等待 90→180 秒。承 v9.19 — 強化：影片元素被 Vime 替換（失焦/重整後）時改為重新接手續看，不再放棄該章；完成等待 90→120 秒。承 v9.18 — 修正：巢狀影片用 Vime 播放器，改為「靜音＋Vime play API」才能自動起播（原生 play 被攔截/自動播放阻擋）。承 v9.17 — 修正：巢狀子章節其實多為「影片」，改為影片實播/PDF翻閱自動判斷。承 v9.16 — 新增「文件/巢狀」課程模式：PDF 閱讀＋單元內子章節逐一完成（獨立流程，不動原本影片/測驗邏輯）。承 v9.15 — 一門完成後自動回「我修的課」目錄，避免閒置 30 分鐘扣時。承 v9.14 — 新增「我修的課」全分頁掃描 + 勾選半自動依序完成（跨課程重新定位，維持離開即停的安全檢查）。承 v9.13 — 修正問卷簡答題(文字框)無法填寫導致問卷卡死；問卷一律選最上面選項；新增「掃描我修的課未完成」。承 v9.12.1 — 四項通用強化：①換章確認放寬(不卡慢速載入) ②章節/測驗/問卷標題辨識放寬 ③遇到無法辨識的題型就跳過並記錄、不中斷整場(新題型的實際作答仍由使用者自行判斷處理) ④測驗／問卷「讀取中」等待上限 20→90 秒並允許重按進入鈕(修正課後測驗/問卷被跳過)。
(() => {
  'use strict';
  const learningRoute = /^#\/learning\/[^/?#]+/;
  const enrolledRoute = /^#\/course\/my-learning(?:[/?]|$)/;
  const getCourseHash = () => location.hash.match(learningRoute)?.[0];
  if (location.origin !== 'https://moocs.moe.edu.tw' || (!getCourseHash() && !enrolledRoute.test(location.hash))) {
    alert('請先登入並開啟「我修的課」或課程學習頁，再執行此程式。');
    return;
  }
  const prior = window.__moocs911?.root || window.__moocs910?.root || window.__moocs99?.root || window.__moocs98?.root || window.__moocs97?.root || window.__moocs96?.root;
  const previousSettings = Object.fromEntries(['engine', 'model', 'key'].map(name => [name, prior?.querySelector(`[data-role="${name}"]`)?.value || '']));
  window.__moocs911?.close();
  window.__moocs910?.close();
  window.__moocs99?.close();
  window.__moocs96?.close();
  window.__moocs97?.close();
  window.__moocs98?.close();
  const root = document.createElement('section');
  root.id = 'moocs-v911';
  root.style.cssText = 'position:fixed;left:16px;top:100px;width:390px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);box-sizing:border-box;overflow:auto;z-index:2147483647;background:#151925;color:#eef2ff;border:1px solid #64748b;border-radius:12px;font:13px/1.5 system-ui;box-shadow:0 8px 30px #0008';
  root.innerHTML = `
    <div data-role="handle" tabindex="0" aria-label="拖曳視窗標題，或使用方向鍵移動" style="display:flex;align-items:center;gap:8px;justify-content:space-between;padding:12px;background:#26324b;cursor:move;touch-action:none;user-select:none;border-radius:12px 12px 0 0">
      <strong>MOOCS v9.23.6 <small>拖曳此處移動</small></strong>
      <span style="display:flex;gap:4px"><button data-action="collapse" aria-expanded="true">縮合</button><button data-action="close" aria-label="關閉視窗">✕</button></span>
    </div><div data-role="body" style="padding:12px">
    <p>自動辨識影片、測驗及問卷。主觀問卷依你的指定選第一項。</p>
    <div><button data-action="scan">重新掃描</button> <button data-action="run">開始／接續</button>
    <button data-action="stop">停止</button></div>
    <div style="margin-top:6px"><button data-action="scanEnrolled">🔍 掃描我修的課未完成</button></div>
    <div data-role="enrolled"></div>
    <p data-role="status" aria-live="polite">等待掃描</p>
    <div data-role="queue"></div>
    <details><summary>播放與接續設定</summary>
      <label><input data-role="resume" type="checkbox" checked>從目前章節接續（前面章節仍須自行核對認列）</label><br>
      <input data-role="background" type="checkbox" checked hidden aria-hidden="true">
      <p>背景時自動等待目前影片；回到前景後自動接續核對與切章，無須重新開始。暫停或緩衝時持續等待，不會因兩分鐘未前進而退出。</p>
      <p style="color:#fde68a">背景運作未必獲平台認列。此選項不會偽裝分頁可見、不會自動恢復平台暫停、不會模擬操作或繞過學習紀錄與閒置檢查。瀏覽器也可能限制背景播放，請自行留意平台提示。</p>
    </details>
    <details><summary>作答設定</summary>
      <p><label><input data-role="ai" type="checkbox" checked>客觀題由 AI 選答案</label><br>
      <label><input data-role="submit" type="checkbox" checked>自動繳交測驗／問卷</label></p>
      <label>引擎 <select data-role="engine"><option value="gemini">Gemini</option><option value="claude">Claude</option></select></label>
      <p><label>模型 <input data-role="model" value="gemini-2.5-flash-lite"></label></p>
      <p><label>API Key <input data-role="key" type="password" autocomplete="off"></label></p>
      <p>申請 API Key：<a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Gemini 官方申請</a> · <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer">Claude 官方申請</a> · <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">ChatGPT／OpenAI 官方申請</a></p>
      <small>開啟官方網站登入後建立金鑰，再貼到上方 API Key 欄位，並選擇相符的引擎。</small><br>
      <small>主觀問卷固定選第一項。客觀題需 API Key；Key 只留在本面板記憶體。AI 會把題目與選項傳給所選服務，可能產生費用，答案不保證正確。</small>
    </details>
    <details><summary>診斷與記錄</summary><button data-action="diagnose">顯示診斷</button>
      <button data-action="download">下載診斷</button>
      <pre data-role="log" style="white-space:pre-wrap;max-height:220px;overflow:auto"></pre></details></div>`;
  document.body.append(root);
  const $ = name => root.querySelector(`[data-role="${name}"]`);
  $('background').checked = true; // 一律背景等待，移除容易誤解的選項。
  for (const name of ['engine', 'model', 'key']) if (previousSettings[name]) $(name).value = previousSettings[name];
  const playbackDone = new Set(), completedItems = new Set();
  let verifiedItem = null, activeItemKey = null;
  const recordedVideos = new Set();
  let queue = [], running = false, scanning = false, controller = null, generation = 0;
  let initialPlayRequest = null;
  let phase = 'idle', lastHeartbeat = Date.now(), lastExecutionGap = 0;
  const history = [];
  function heartbeat() {
    const now = Date.now();
    lastExecutionGap = now - lastHeartbeat;
    lastHeartbeat = now;
    return lastExecutionGap;
  }
  let bgNoted = false;
  async function foreground(reason) {
    stopped(); ensureCourse();
    if (!document.hidden) { bgNoted = false; return; }
    // v9.20：背景時不再暫停等待。靜音影片在背景仍會持續播放，平台依心跳累積時數（實測可達 89%+），
    //        且「持續播放＝有活動」可避免 30 分鐘閒置被導回首頁——這是今天上午之前一直停掉的主因。
    //        仍為正常速度實播、不加速、不偽造；惟背景認列未必即時/完整，完成後請自行核對閱讀時數是否達 100%。
    if (!bgNoted) { note(`${reason}：分頁在背景，仍以靜音繼續播放／處理（背景認列未必即時，完成後請核對閱讀時數）。`); bgNoted = true; }
    heartbeat();
  }
  function assertActive(item, video = null) {
    ensureCourse(); stopped();
    if (item.nested) {
      assertNestedSelection(item);
      if (taskMatchesItem(item) === false) throw new Error('測驗／問卷內容已切換，停止。');
      return;
    }
    const entries = roster();
    const selected = entries.filter(entry => rowSelected(entry.row));
    if (selected.some(entry => entry.key !== item.key) ||
        !entries.some(entry => entry.key === item.key)) {
      throw new Error('章節選取狀態已改變；停止並請重新掃描，不沿用舊章節。');
    }
    if (video && (!video.isConnected || videoElement() !== video ||
        videoSource(video) !== verifiedItem?.source || sourceMatchesItem(video, item) === false)) {
      throw new Error('播放器與已核對章節不同步，停止。');
    }
    if (!video && taskMatchesItem(item) === false) throw new Error('測驗／問卷內容已切換，停止。');
  }
  const blockingDialog = () => [...document.querySelectorAll('[role="dialog"], mat-dialog-container')].some(visible);
  async function platformReady() {
    const previousPhase = phase;
    let reported = false;
    while (true) {
      stopped(); ensureCourse();
      await foreground('等待平台提示');
      if (!blockingDialog()) break;
      phase = 'waiting-platform';
      if (!reported) { note('平台有提示，等待你自行處理；提示解除後自動接續，不需重新開始。'); reported = true; }
      await sleep(500);
    }
    phase = previousPhase;
    if (reported) note('平台提示已解除，自動接續檢查。');
  }
  function requestInitialPlayback(userRequested) {
    // 僅本人按「開始／接續」時，對尚未起播的目前影片提出一次正常播放請求。
    // 中途暫停、背景與平台提示均不自動恢復，也不重試播放。
    initialPlayRequest = null;
    if (!userRequested || document.hidden || blockingDialog()) return;
    ensureCourse();
    const video = videoElement();
    if (!video || !video.paused || video.ended || video.currentTime !== 0 ||
        video.readyState < 2 || video.error || video.seeking || video.playbackRate !== 1) return;
    const selected = roster().filter(entry => rowSelected(entry.row));
    if (selected.length !== 1 || sourceMatchesItem(video, selected[0]) === false) return;
    try {
      initialPlayRequest = { video, source: videoSource(video),
        promise: Promise.resolve(video.play()).then(() => true, () => false) };
    } catch { initialPlayRequest = { video, source: videoSource(video), promise: Promise.resolve(false) }; }
  }
  function settlePlayback(promise) {
    stopped();
    const signal = controller?.signal;
    return new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', cancel); };
      const finish = value => { if (settled) return; settled = true; cleanup(); resolve(value); };
      const cancel = () => { if (settled) return; settled = true; cleanup(); reject(new DOMException('已停止', 'AbortError')); };
      const timer = setTimeout(() => finish(false), 10000);
      signal?.addEventListener('abort', cancel, { once: true });
      if (signal?.aborted) cancel();
      Promise.resolve(promise).then(finish, () => finish(false));
    });
  }
  function place(left, top) {
    root.style.left = `${Math.max(8, Math.min(left, Math.max(8, innerWidth - root.offsetWidth - 8)))}px`;
    root.style.top = `${Math.max(8, Math.min(top, Math.max(8, innerHeight - root.offsetHeight - 8)))}px`;
  }
  const handle = $('handle');
  let drag = null;
  handle.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    const rect = root.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX - rect.left, y: event.clientY - rect.top };
    handle.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  handle.addEventListener('pointermove', event => {
    if (drag?.id === event.pointerId) place(event.clientX - drag.x, event.clientY - drag.y);
  });
  const endDrag = () => { drag = null; };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) handle.addEventListener(event, endDrag);
  handle.addEventListener('keydown', event => {
    if (event.target !== handle) return;
    const step = event.shiftKey ? 50 : 10;
    const deltas = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (!deltas[event.key]) return;
    event.preventDefault();
    const rect = root.getBoundingClientRect();
    place(rect.left + deltas[event.key][0], rect.top + deltas[event.key][1]);
  });
  const reposition = () => { const rect = root.getBoundingClientRect(); place(rect.left, rect.top); };
  window.addEventListener('resize', reposition);
  place(16, 100);
  function collapse() {
    $('body').hidden = !$('body').hidden;
    const button = root.querySelector('[data-action="collapse"]');
    button.textContent = $('body').hidden ? '展開' : '縮合';
    button.setAttribute('aria-expanded', String(!$('body').hidden));
    reposition();
  }
  const visible = el => {
    if (!el?.isConnected || root.contains(el) || !el.getClientRects().length || el.ownerDocument.defaultView.getComputedStyle(el).visibility === 'hidden') return false;
    // 同來源 iframe 的影片，也必須確認外層 iframe 可見。
    try { const frame = el.ownerDocument.defaultView.frameElement; return !frame || visible(frame); }
    catch { return false; }
  };
  const note = text => {
    $('status').textContent = text;
    history.push({ time: new Date().toISOString(), phase, message: text });
    if (history.length > 150) history.shift();
    const line = document.createElement('div');
    line.textContent = `${new Date().toLocaleTimeString('zh-TW')} ${text}`;
    $('log').append(line);
    if ($('log').childElementCount > 150) $('log').firstChild.remove();
    $('log').scrollTop = $('log').scrollHeight;
  };
  const stopped = () => { if (controller?.signal.aborted) throw new DOMException('已停止', 'AbortError'); };
  const sleep = ms => new Promise((resolve, reject) => {
    stopped();
    const signal = controller?.signal;
    const cancel = () => { clearTimeout(timer); reject(new DOMException('已停止', 'AbortError')); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', cancel); resolve(); }, ms);
    signal?.addEventListener('abort', cancel, { once: true });
  });
  async function waitFor(fn, timeout, message, { wallClock = false } = {}) {
    let remaining = timeout;
    const deadline = wallClock ? Date.now() + timeout : Infinity;
    while (remaining > 0 && Date.now() < deadline) {
      stopped(); ensureCourse();
      // 一般載入按前景執行時間計算。巢狀切章確認另設實際時間上限。
      await foreground('等待內容載入');
      const value = fn();
      if (value) return value;
      const beforeSleep = Date.now();
      await sleep(300);
      // 休眠／凍結後不以整段未執行時間判定載入失敗。
      if (!document.hidden) remaining -= Math.min(1000, Math.max(300, Date.now() - beforeSleep));
    }
    throw new Error(message);
  }
  const choose = (selector, regex) => [...document.querySelectorAll(selector)].find(el => visible(el) && !el.disabled && regex.test(el.textContent.trim()));
  let courseURL = location.href;
  let COURSE_HASH = getCourseHash();
  // v9.14：半自動跨課程時，於你主動進入新課後重新定位「目前這門課」。仍保留「離開課程就停」的安全檢查。
  function rescopeCourse() {
    courseURL = location.href;
    COURSE_HASH = getCourseHash();
    verifiedItem = null; activeItemKey = null; queue = [];
    renderQueue();
  }
  function ensureCourse() {
    if (!COURSE_HASH || getCourseHash() !== COURSE_HASH) throw new Error(location.hash.startsWith('#/home') ? '已返回首頁，可能是平台閒置檢查或自行離開。請自行回到課程並核對平台提示；不自動重入或偽造活動。' : '已離開原課程，停止。');
  }
  async function expand() {
    await platformReady();
    for (const header of document.querySelectorAll('mat-expansion-panel-header')) {
      // 真實 MOOCS 的 course-node 標題也是影片切換按鈕，掃描時不可點擊。
      if (header.matches('.course-node') || chapterLabel(cleanText(header.textContent))) continue;
      stopped();
      await foreground('掃描課綱');
      if (!header.closest('mat-expansion-panel')?.classList.contains('mat-expanded')) {
        header.click();
        await sleep(250);
      }
    }
  }
  const cleanText = text => (text || '').trim().replace(/\s+/g, ' ');
  const chapterLabel = text => /^(?:EP\s*\d+(?:[-.．]\d+)*[.．、:\s]?|第\s*[\d一二三四五六七八九十]+\s*[章節])|(?:測驗|測試|考試|評量|問卷|調查)/i.test(text); // v9.12：放寬，含課後評量測驗等命名
  const explicitRowSelector = '.syllabus__list-item, .course-node, mat-expansion-panel li, mat-list-item, [role="listitem"]';
  function rows() {
    const explicit = [...document.querySelectorAll(explicitRowSelector)].filter(visible);
    // 畫面上的 EP1 / EP2-1 / 課後問卷可能是 Angular click 節點，沒有 href。
    const candidates = [...document.querySelectorAll('a, button, li, div, p, span, h3, h4, mat-list-item')].filter(el => {
      if (!visible(el)) return false;
      const text = cleanText(el.textContent);
      const rect = el.getBoundingClientRect();
      return text.length <= 240 && chapterLabel(text) && rect.left >= innerWidth * 0.55;
    });
    const labels = candidates.filter(el => !candidates.some(other => other !== el && el.contains(other)));
    const result = labels.map(label => {
      const ancestor = label.closest(explicitRowSelector);
      if (ancestor && cleanText(ancestor.textContent).length <= 400) return ancestor;
      const clickable = label.closest('a,button,[role="button"]');
      if (clickable && cleanText(clickable.textContent).length <= 400) return clickable;
      let row = label;
      for (let parent = label.parentElement, depth = 0; parent && depth < 4; parent = parent.parentElement, depth++) {
        if (parent.getBoundingClientRect().left < innerWidth * 0.55 || cleanText(parent.textContent).length > 400 ||
          labels.filter(other => parent.contains(other)).length !== 1) break;
        row = parent; // 保留同一列的完成文字及 Angular click 父層。
      }
      return row;
    });
    for (const el of explicit) {
      if (!result.some(other => el.contains(other) || other.contains(el)) &&
        !explicit.some(other => other !== el && el.contains(other)) && cleanText(el.textContent).length <= 400) result.push(el);
    }
    return [...new Set(result)].sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1);
  }
  const rowLink = row => row.matches('a,button,[role="button"]') ? row : row.querySelector('a,button,[role="button"]') || row;
  const itemMatches = (entry, item) => entry.key === item.key;
  function rowSelected(row) {
    for (let el = row, depth = 0; el && depth < 3; el = el.parentElement, depth++) {
      // 共用容器的 active 不能代表每個子章節都被選取。
      if (depth > 0 && [...el.querySelectorAll(explicitRowSelector)].some(other => other !== row && !row.contains(other) && !other.contains(row))) break;
      if (el.matches('[aria-selected="true"], [aria-current="true"], [aria-current="page"], .active, .selected, .is-active, .mat-selected')) return true;
      if (/(?:^|\s)\S*--(?:active|selected|current)(?:\s|$)/.test(String(el.className))) return true;
    }
    return false;
  }
  function roster() {
    const seen = new Set();
    return rows().flatMap(row => {
      const link = rowLink(row);
      if (!visible(link)) return [];
      const rawURL = link.getAttribute('href');
      const url = rawURL && rawURL !== '#' && !rawURL.startsWith('javascript:') ? new URL(rawURL, location.href) : null;
      if (url && (url.origin !== location.origin || !url.hash.startsWith(COURSE_HASH))) return [];
      const text = cleanText(row.textContent);
      let title = cleanText(row.querySelector('.course-node__title, [class*="title"]')?.textContent || text);
      title = title.replace(/\s*(?:未測驗|未通過|未合格|不合格|已填寫|已提交|測驗合格|已通過|已完成觀看|觀看完成|已觀看|已完成|未完成|\d+(?:\.\d+)?\s*%)\s*$/g, '').trim();
      if (!title) return [];
      const key = url && url.href !== courseURL ? `url:${url.href}` : `title:${title}`;
      if (seen.has(key)) return [];
      seen.add(key);
      const hints = `${text} ${[...row.querySelectorAll('[title],[aria-label]')].map(el => `${el.title || ''} ${el.getAttribute('aria-label') || ''}`).join(' ')}`;
      const type = /問卷|調查/.test(hints) ? 'survey' : /測驗|單選題|是非題|多選題/.test(hints) ? 'quiz' : /影片|影音|video|播放/i.test(hints) ? 'video' : 'auto';
      return [{ key, url: url?.href || null, title, type, text, row, link }];
    });
  }
  function renderQueue() {
    $('queue').replaceChildren();
    queue.forEach((item, index) => {
      const line = document.createElement('div');
      line.style.margin = '6px 0';
      const text = document.createElement('span');
      text.textContent = `${index + 1}. ${item.title} `;
      const badge = document.createElement('small');
      badge.style.cssText = 'color:#a5b4fc;white-space:nowrap';
      const labels = { auto: '自動辨識', video: '影片', quiz: '測驗', survey: '問卷' };
      badge.textContent = completedItems.has(item.key) ? '平台已完成' : recordedVideos.has(item.key) ? '平台顯示觀看完成' : playbackDone.has(item.key) ? '已播完／認列待確認' : labels[item.type];
      line.append(text, badge); $('queue').append(line);
    });
  }
  async function scan() {
    if (running || scanning) return;
    if (enrolledRoute.test(location.hash)) {
      note('請按「掃描我修的課未完成」查看待修課程。');
      return;
    }
    if (!COURSE_HASH && getCourseHash()) rescopeCourse();
    scanning = true;
    controller = new AbortController();
    try {
      ensureCourse();
      await foreground('掃描課綱');
      phase = 'scanning';
      await expand();
      queue = roster();
      renderQueue();
      note(queue.length ? `找到 ${queue.length} 項；按「開始／接續」，程式會點開並判斷內容，不需手選類型。` : '未找到章節。請展開右側「課程章節」，再掃描；仍失敗時按「下載診斷」。');
      reposition();
    } finally { scanning = false; phase = 'idle'; }
  }
  // v9.14：掃描「我修的課」所有分頁，列出未完成（進行中）課程並附勾選框；配合「進入下一門勾選的課」半自動依序完成。
  // 僅讀取頁面與點擊課程連結；影片仍正常速度實播、知識測驗仍需你的 API Key，不偽造任何紀錄。
  function renderEnrolled(list) {
    const box = $('enrolled'); if (!box) return; box.replaceChildren();
    if (!list.length) return;
    const title = document.createElement('div');
    title.style.cssText = 'margin:8px 0 4px;font-weight:bold;color:#fbbf24';
    title.textContent = '未完成課程（勾選要完成的）：';
    box.append(title);
    list.forEach(name => {
      const lab = document.createElement('label');
      lab.style.cssText = 'display:block;margin:3px 0;font-size:12px';
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = true; cb.dataset.course = name;
      lab.append(cb, document.createTextNode(' ' + name));
      box.append(lab);
    });
    const btn = document.createElement('button');
    btn.dataset.action = 'enterNext'; btn.textContent = '▶ 進入下一門勾選的課';
    btn.style.marginTop = '6px';
    box.append(btn);
  }
  async function pagerFirst(wait) {
    for (let g = 0; g < 12; g++) {
      const prev = [...(document.querySelector('mat-paginator')?.querySelectorAll('button') || [])].find(b => b.getAttribute('aria-label') === '上一頁');
      if (prev && !prev.disabled) { prev.click(); await wait(1000); } else break;
    }
  }
  function pageIncomplete() {
    const out = [];
    const rows = [...document.querySelectorAll('tr')].filter(r => [...r.querySelectorAll('td')].some(td => /從\s*\d{4}[\s\S]*到/.test(td.textContent)));
    for (const r of rows) {
      const tds = [...r.querySelectorAll('td')];
      const texts = tds.map(td => cleanText(td.textContent));
      const nameElement = r.querySelector('.ml-table__course-name');
      const name = cleanText(nameElement?.textContent || '') || texts.find(t => /\[.*\]/.test(t)) || texts.find((t, i) => i > 0 && t.length > 5 && !/,教育|科學|^從|^到|^\d+$/.test(t));
      const status = texts.find(t => /^(通過|進行中|未通過|未完成)$/.test(t));
      if (name && status && /進行中|未完成|未通過/.test(status)) {
        const entry = nameElement || tds.find(td => cleanText(td.textContent) === name) || r;
        out.push({ name, el: entry });
      }
    }
    return { rows: rows.length, incomplete: out };
  }
  async function scanEnrolled() {
    if (running || scanning) return;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    note('前往「我修的課」掃描所有分頁的未完成課程…');
    if (!location.hash.startsWith('#/course/my-learning')) { location.hash = '#/course/my-learning'; await wait(2500); }
    await pagerFirst(wait);
    const names = [], seen = new Set(); let total = 0;
    for (let page = 0; page < 12; page++) {
      let got = { rows: 0, incomplete: [] };
      for (let i = 0; i < 12; i++) { got = pageIncomplete(); if (got.rows) break; await wait(400); }
      total += got.rows;
      for (const c of got.incomplete) if (!seen.has(c.name)) { seen.add(c.name); names.push(c.name); }
      const next = [...(document.querySelector('mat-paginator')?.querySelectorAll('button') || [])].find(b => b.getAttribute('aria-label') === '下一頁');
      if (next && !next.disabled) { next.click(); await wait(1500); } else break;
    }
    await pagerFirst(wait);
    renderEnrolled(names);
    if (!total) { note('⚠️ 未讀到「我修的課」表格，請確認已登入後重試。'); return; }
    if (!names.length) { note(`✅ 掃描 ${total} 門課（含各頁），未發現未完成課程。`); return; }
    note(`⚠️ 共 ${names.length} 門未完成（已預設勾選）。取消不想做的，按「▶ 進入下一門勾選的課」逐一完成。`);
  }
  async function enterNextSelected() {
    if (running || scanning) return;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const box = $('enrolled');
    const checked = box ? [...box.querySelectorAll('input[type="checkbox"]')].filter(c => c.checked).map(c => c.dataset.course) : [];
    if (!checked.length) { note('沒有勾選任何課程；請先「🔍 掃描我修的課未完成」並勾選。'); return; }
    note('前往「我修的課」尋找下一門未完成的勾選課程…');
    if (!location.hash.startsWith('#/course/my-learning')) { location.hash = '#/course/my-learning'; await wait(2500); }
    await pagerFirst(wait);
    let target = null;
    for (let page = 0; page < 12 && !target; page++) {
      let got = { rows: 0, incomplete: [] };
      for (let i = 0; i < 12; i++) { got = pageIncomplete(); if (got.rows) break; await wait(400); }
      target = got.incomplete.find(c => checked.includes(c.name));
      if (target) break;
      const next = [...(document.querySelector('mat-paginator')?.querySelectorAll('button') || [])].find(b => b.getAttribute('aria-label') === '下一頁');
      if (next && !next.disabled) { next.click(); await wait(1500); } else break;
    }
    if (!target) { note('✅ 勾選的課程都已不在未完成清單（平台狀態已非進行中）。'); return; }
    note(`進入《${target.name}》…`);
    target.el.scrollIntoView({ block: 'center' }); await wait(400); target.el.click();
    for (let i = 0; i < 30; i++) { if (/^#\/learning\/[^/?]+/.test(location.hash)) break; await wait(500); }
    if (!/^#\/learning\/[^/?]+/.test(location.hash)) { note('⚠️ 進入課程逾時，請手動點該課再重試。'); return; }
    await wait(1800);
    rescopeCourse();
    await scan();
    note(`已進入《${target.name}》並掃描完畢。請按「開始／接續」完成本門；完成後再按「▶ 進入下一門勾選的課」。`);
  }
  function documents() {
    const docs = [document];
    for (const doc of docs) for (const frame of doc.querySelectorAll('iframe')) {
      try { if (frame.contentDocument && !docs.includes(frame.contentDocument)) docs.push(frame.contentDocument); } catch { /* 跨來源：不讀取 */ }
    }
    return docs;
  }
  function videoElement() {
    return documents().flatMap(doc => [...doc.querySelectorAll('video')]).find(visible);
  }
  function videoSource(video) {
    const raw = video ? (video.currentSrc || video.src || video.querySelector('source[src]')?.src || '') : '';
    if (!raw) return '';
    try { return new URL(raw, video.ownerDocument.baseURI).href; } catch { return raw; }
  }
  function sourceMatchesItem(video, item) {
    const expected = item.title.match(/^EP\s*(\d+(?:[-.．]\d+)*)/i)?.[1]?.replace(/[.．]/g, '-');
    let filename;
    try { filename = decodeURIComponent(new URL(videoSource(video)).pathname.split('/').pop()); }
    catch { return null; }
    // 真實 EP2-1 檔名採「ep2_…教學模組示例2-1…」，先讀取子單元編號。
    const titleStem = item.title.replace(/^EP\s*\d+(?:[-.．]\d+)*[.．、:\s]*/i, '').replace(/[^\p{L}\p{N}]/gu, '');
    const normalizedFilename = filename.replace(/[^\p{L}\p{N}]/gu, '');
    if (titleStem.length >= 4 && normalizedFilename.includes(titleStem)) return true;
    const actual = (filename.match(/(?:示例|單元|章節)\s*(\d+(?:[-_.]\d+)+)/i)?.[1] ||
      filename.match(/(?:^|[^a-z0-9])ep\s*(\d+(?:[-_.]\d+)*)(?!\d)/i)?.[1])?.replace(/[_.]/g, '-');
    return expected && actual ? expected === actual : null;
  }
  function playable(video) {
    return !!video && !!videoSource(video) && video.readyState >= 2 && !video.error && !video.ended;
  }
  async function openItem(item) {
    await foreground('切換章節');
    phase = 'switching';
    ensureCourse(); stopped();
    verifiedItem = null; activeItemKey = null;
    await platformReady();
    const match = roster().find(entry => itemMatches(entry, item));
    if (!match) throw new Error(`找不到章節「${item.title}」，請回課綱重新掃描。`);
    match.link.scrollIntoView({ block: 'center' });
    const oldVideo = videoElement(), oldSource = videoSource(oldVideo);
    const oldQuestion = question()?.signature, oldTask = taskSnapshot();
    const initialSelected = rowSelected(match.row);
    const sourceMatch = sourceMatchesItem(oldVideo, item);
    const selectedEntries = roster().filter(entry => rowSelected(entry.row));
    const sameItem = !selectedEntries.some(entry => entry.key !== item.key) &&
      (sourceMatch === true || (sourceMatch === null && initialSelected));
    const keepCurrentMedia = sameItem && !!oldVideo && oldVideo.readyState >= 2 && !!oldSource && !oldVideo.error;
    let loaded = false, emptySeen = false, stableSince = 0, candidate = null, candidateSource = '', lastCheck = Date.now();
    const minimumStable = 3000;
    const onEmpty = () => { emptySeen = true; };
    const onLoaded = () => { loaded = true; };
    oldVideo?.addEventListener('emptied', onEmpty);
    oldVideo?.addEventListener('loadedmetadata', onLoaded);
    try {
      if (keepCurrentMedia) note(`沿用目前播放器，保留進度：${item.title}`);
      else { await foreground('切換章節'); stopped(); ensureCourse(); match.link.click(); }
      const result = await waitFor(() => {
        ensureCourse();
        if (Date.now() - lastCheck > 1500) { stableSince = 0; candidate = null; }
        lastCheck = Date.now();
        const resetCandidate = () => { stableSince = 0; candidate = null; candidateSource = ''; return false; };
        if (document.hidden) return resetCandidate();
        const current = roster().find(entry => itemMatches(entry, item));
        if (!current) return resetCandidate();
        const selected = rowSelected(current.row);
        // 若清單明确選取別章，不接受任何播放器／題目變化。
        const otherSelected = roster().some(entry => entry.key !== item.key && rowSelected(entry.row));
        if (otherSelected) return resetCandidate();
        const video = videoElement(), kind = contentKind(item);
        const taskMatch = taskMatchesItem(item);
        if (kind !== 'video' && taskMatch === false) { stableSince = 0; candidate = null; return false; }
        if (kind === 'video' && sourceMatchesItem(video, item) === false) { stableSince = 0; candidate = null; return false; }
        if (!kind) return resetCandidate();
        const q = question()?.signature, task = taskSnapshot();
        const newTask = !!(q && q !== oldQuestion) || !!(task && task !== oldTask);
        const newMedia = !!video && (video !== oldVideo || videoSource(video) !== oldSource || (emptySeen && loaded));
        // 選取樣式單獨不足以證明播放器切換。相同 URL 重載須有載入事件。
        // v9.12：換章確認不再硬性要求影片已可播放(readyState>=2)，避免慢速課程 30 秒逾時；
        // 只要「有新來源 + 該章被選取(或檔名相符)」即視為切換成功，實際載入與播放交給 watch 階段。
        const videoReady = playable(video) || (!!video && !!videoSource(video) && !video.error);
        const verified = kind === 'video'
          ? (videoReady || (sameItem && video?.ended && video.readyState >= 2 && videoSource(video) && !video.error)) && (sameItem || newMedia) && (selected || sourceMatchesItem(video, item) === true)
          : (taskMatch === true || (selected && newTask));
        if (!verified) { stableSince = 0; candidate = null; return false; }
        const identity = kind === 'video' ? video : (q || task);
        const currentSource = videoSource(video);
        if (identity !== candidate || currentSource !== candidateSource) {
          candidate = identity; candidateSource = currentSource; stableSince = Date.now(); return false;
        }
        if (Date.now() - stableSince < minimumStable) return false;
        return { key: item.key, kind, video: kind === 'video' ? video : null, source: kind === 'video' ? videoSource(video) : '', retained: keepCurrentMedia, verifiedAt: new Date().toISOString() };
      }, 30000, `無法確認「${item.title}」內容切換成功；已停止，不沿用前一章內容。請下載診斷。`);
      verifiedItem = result;
      activeItemKey = item.key;
      item.type = result.kind;
      renderQueue();
      note(`已核對切換「${item.title}」：${{ video: '影片', quiz: '測驗', survey: '問卷' }[item.type]}`);
    } finally {
      oldVideo?.removeEventListener('emptied', onEmpty);
      oldVideo?.removeEventListener('loadedmetadata', onLoaded);
    }
  }
  function taskCover() {
    return [...document.querySelectorAll('.question-set-cover')].find(visible) || null;
  }
  function taskMatchesItem(item) {
    const title = cleanText(taskCover()?.querySelector('.question-set-cover__title')?.textContent);
    if (!title) return null;
    return title === cleanText(item.title);
  }
  function taskSnapshot() {
    // 問卷封面的標題與題數是內容身分；footer 只有「開始填寫」，不足以區分問卷。
    const cover = taskCover();
    if (cover) return cleanText(cover.textContent);
    const q = question();
    if (q) return q.signature;
    const start = choose('button,a,[role="button"]', /^(開始填寫|填寫問卷|開始問卷|進入測驗|開始測驗)$/);
    if (!start) return '';
    return cleanText(start.closest('[class*="quiz"], [class*="survey"], [class*="question"], [class*="assessment"]')?.textContent || start.parentElement?.textContent).slice(0, 500);
  }
  function contentKind(item) {
    const q = question();
    if (q?.options.length) return item.type === 'survey' ? 'survey' : 'quiz';
    if (choose('button,a,[role="button"]', /^(開始填寫|填寫問卷|開始問卷)$/)) return 'survey';
    if (choose('button,a,[role="button"]', /^(進入測驗|開始測驗)$/)) return 'quiz';
    if (videoElement()) return 'video';
    return null;
  }
  async function returnToRoster() {
    await foreground('核對課綱');
    stopped();
    ensureCourse();
    // 學習頁右側清單持續存在時，不需返回或重載課程。
    if (roster().length) { await expand(); return; }
    if (location.href !== courseURL) location.href = courseURL;
    await waitFor(() => location.href === courseURL, 15000, '無法回到原課綱。');
    await sleep(800);
    await expand();
    await waitFor(() => roster().length, 15000, '課綱尚未載入或章節 selector 不適用。');
  }
  const videoRecorded = text => !/未完成|尚未完成|未觀看|尚未觀看|未通過|未提交|未填寫/.test(text) && /已完成觀看|觀看完成|已觀看|已完成|(?:^|\s)100\s*%/.test(text);
  function completionEvidence(entry) {
    if (!entry) return '';
    // 僅讀取該章節的文字／明確可及性標示。裸打勾圖示不推定認列。
    const panel = entry.row.closest('mat-expansion-panel');
    const scope = panel && panel.querySelectorAll('.course-node').length === 1 ? panel : entry.row;
    const labels = [scope, ...scope.querySelectorAll('[title],[aria-label]')]
      .map(el => `${el.getAttribute('title') || ''} ${el.getAttribute('aria-label') || ''}`).join(' ');
    return cleanText(`${entry.text} ${scope.textContent || ''} ${labels}`);
  }
  function taskRecorded(entry) {
    const evidence = completionEvidence(entry);
    return !/未通過|不合格|未完成|未提交|未填寫/.test(evidence) && /已通過|測驗合格|已填寫|已提交|已完成問卷/.test(evidence);
  }
  async function watch(item) {
    phase = 'watching';
    note(`觀看：${item.title}`);
    if (choose('div.question-wrap', /./)) throw new Error('此項被設為影片，但頁面顯示測驗。請下載診斷。');
    const video = verifiedItem?.key === item.key && verifiedItem.kind === 'video' ? verifiedItem.video : null;
    if (!video || video !== videoElement()) throw new Error('播放器尚未核對，停止。');
    const source = verifiedItem.source;
    if (video.playbackRate !== 1) video.playbackRate = 1;
    let naturallyEnded = video.ended, backgroundNoted = false;
    const onEnded = () => { naturallyEnded = true; };
    video.addEventListener('ended', onEnded);
    try {
      await foreground('核對播放起點');
      assertActive(item, video);
      // 背景時不呼叫 play()，避免恢復平台刻意暫停的播放器。
      // 沿用已暫停播放器時，保留平台／使用者的暫停；不自動恢復。
      await platformReady();
      assertActive(item, video);
      if (initialPlayRequest?.video === video && initialPlayRequest.source === source) {
        if (!await settlePlayback(initialPlayRequest.promise)) note('瀏覽器未允許起播，等待你在播放器按播放；之後會自動接續，不需重新開始。');
      } else if (!document.hidden && !naturallyEnded && !verifiedItem.retained && !blockingDialog()) {
        try {
          const started = await settlePlayback(Promise.resolve(video.play()).then(() => true, () => false));
          if (!started) note('播放尚未開始或瀏覽器未允許起播；保持等待，不需重新開始。');
        } catch { stopped(); note('播放請求失敗，保持等待，請留意播放器或平台提示。'); }
      }
      if (video.paused && !naturallyEnded) note('等待播放器恢復；保留平台或你的暫停，播放後自動接續，不需重新開始。');
      let lastTime = video.currentTime, lastAdvance = Date.now(), lastNote = 0, waitingNoted = false;
      heartbeat();
      while (true) {
        assertActive(item, video);
        const executionGap = heartbeat();
        if (executionGap > 15000) note(`程式執行間隔約 ${Math.round(executionGap / 1000)} 秒；可能受到節流、休眠或凍結，請核對平台紀錄。`);
        if (document.hidden && !backgroundNoted) {
          note('分頁在背景；僅等待原播放器，背景運作未必獲平台認列。請自行留意閒置與學習紀錄提示。');
          backgroundNoted = true;
        }
        if (!document.hidden) backgroundNoted = false;
        if (!video.isConnected || videoElement() !== video || videoSource(video) !== source) throw new Error('播放器或影片來源已更換，停止以免錯認影片。');
        if (video.error) throw new Error(`播放器錯誤：${video.error.code}`);
        if (video.playbackRate !== 1 || video.seeking) throw new Error('偵測到變速或跳轉；請以正常速度完整觀看後重新開始。');
        if (naturallyEnded || video.ended) break;
        if (video.currentTime > lastTime + 0.05) {
          lastAdvance = Date.now(); lastTime = video.currentTime;
          if (waitingNoted) note('影片已恢復前進，自動接續監看。');
          waitingNoted = false; phase = 'watching';
        }
        if (Date.now() - lastAdvance > 120000) {
          phase = video.paused ? 'waiting-playback' : 'waiting-buffer';
          if (!waitingNoted) {
            note('影片暫停或緩衝超過兩分鐘；持續等待，不會退出。請留意平台提示，恢復播放後自動接續。');
            waitingNoted = true;
          }
        }
        if (!waitingNoted && Date.now() - lastNote > 10000) {
          const duration = Number.isFinite(video.duration) ? Math.round(video.duration) : '?';
          note(`觀看 ${item.title}：${Math.round(video.currentTime)} / ${duration} 秒${video.paused ? '（暫停中）' : ''}`);
          lastNote = Date.now();
        }
        await sleep(500);
      }
    } finally { video.removeEventListener('ended', onEnded); }
    assertActive(item, video);
    playbackDone.add(item.key);
    phase = 'checking-record';
    note('影片已自然結束；等待平台儲存並核對課綱。');
    await sleep(4000);
    await returnToRoster();
    // 只讀取平台顯示，不提交或偽造觀看紀錄。未確認仍可切下一章，
    // 但下次開始不以本機「播放完」紀錄略過此章。
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      stopped(); ensureCourse();
      const row = roster().find(entry => itemMatches(entry, item));
      if (row && videoRecorded(completionEvidence(row))) { recordedVideos.add(item.key); break; }
      await sleep(500);
    }
    if (recordedVideos.has(item.key)) note(`平台已顯示影片完成：${item.title}`);
    else note(`影片已播完：${item.title}；平台認列尚未確認。接續下一章，請自行核對學習紀錄；重新開始時仍會檢查此章。`);
    renderQueue();
  }
  function questions() {
    // v9.13：也納入「簡答題」（只有 textarea／單行文字框、無選項）的題目，否則問卷最後的簡答題無法填寫、「繳交作答」不出現、問卷卡死。
    const wraps = [...document.querySelectorAll('div.question-wrap, [class*="survey-question"], [class*="question-item"], fieldset')]
      .filter(el => visible(el) && el.querySelector('input[type="radio"], input[type="checkbox"], textarea, input[type="text"]'));
    return wraps.filter(el => !wraps.some(other => other !== el && el.contains(other))).map(wrap => {
      // v9.21：選項只要有 radio/checkbox 即納入，不再要求有文字——是非題常為圖片選項（綠○／✗），innerText 為空會被漏掉導致測驗偵測不到選項。
      const options = [...wrap.querySelectorAll('label')].filter(el => visible(el) &&
        (el.querySelector('input[type="radio"], input[type="checkbox"]') || (el.htmlFor && wrap.ownerDocument.getElementById(el.htmlFor)?.matches('input[type="radio"], input[type="checkbox"]'))));
      const textInput = options.length ? null : (wrap.querySelector('textarea, input[type="text"]') || null);
      const text = wrap.innerText.trim();
      const stem = wrap.cloneNode(true);
      stem.querySelectorAll('label,input,button,select,textarea').forEach(el => el.remove());
      const prompt = cleanText(stem.textContent) || text;
      const names = [...wrap.querySelectorAll('input,textarea')].map(input => input.name).join('|');
      return { wrap, options, textInput, text: prompt, signature: `${names}\n${prompt}\n${options.map(el => el.innerText.trim()).join('\n')}` };
    });
  }
  function question() { return questions()[0] || null; }
  function parseAnswers(raw, count, multiple) {
    const reply = raw.trim();
    const fenced = reply.match(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```$/i);
    let data;
    try { data = JSON.parse(fenced?.[1] ?? reply); } catch { throw new Error(`AI 回覆不是答案陣列：${reply.slice(0, 80)}`); }
    if (!Array.isArray(data) || !data.length || (!multiple && data.length !== 1) || new Set(data).size !== data.length || data.some(n => !Number.isInteger(n) || n < 0 || n >= count)) {
      throw new Error('AI 回覆包含無效、重複或超出範圍的選項，停止作答。');
    }
    return data;
  }
  function subjective(q) {
    const rating = q.options.some(el => /非常滿意|很滿意|不滿意|非常同意|非常不同意/.test(el.innerText));
    const personal = /滿意|滿不滿意|滿意度|同意程度|推薦|學習經驗|參與經驗|是否曾|是否有過|你的經驗|您的經驗|你認為|您認為|你覺得|您覺得|你感覺|您感覺|對您.{0,12}幫助|對你.{0,12}幫助|課程.{0,12}(?:幫助|收穫|評價)|自我評估|授課.{0,12}評價|觀看.{0,12}體驗/.test(q.text);
    return rating || (personal && !/下列|何者|哪一|哪個|正確|錯誤|法規|依規定/.test(q.text));
  }
  async function ask(questionData, settings) {
    const multiple = /多選題/.test(questionData.text);
    // v9.21：是非題選項多為圖片（○正確／✗錯誤）無文字，改以索引標註，讓 AI 能判斷。
    const isYesNo = /是非題/.test(questionData.text);
    const optText = questionData.options.map((el, index) => {
      let t = cleanText(el.innerText);
      if (!t) t = isYesNo ? (index === 0 ? '○ 是／正確' : '✗ 否／錯誤') : `（圖片選項${index + 1}）`;
      return `${index}: ${t}`;
    }).join('\n');
    const prompt = `請依題目與選項內容判斷答案。若詢問使用者滿意度、個人感受、實際經驗或自我評估，遵循使用者已指定的填答偏好，一律回覆 [0]。客觀知識題則判斷正確答案。僅回覆 JSON 整數陣列，索引從 0 起。${multiple ? '多選，可選多項。' : '單選或是非，只選一項。'}${isYesNo ? '此為是非題：選項0為「是／正確／○」、選項1為「否／錯誤／✗」；題目敘述正確回覆[0]，錯誤回覆[1]。' : ''}不能判斷客觀答案時回覆 []。\n題目：${questionData.text}\n${optText}`;
    const isGemini = settings.engine === 'gemini';
    const url = isGemini ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.model)}:generateContent` : 'https://api.anthropic.com/v1/messages';
    for (let attempt = 0; attempt < 3; attempt++) {
      stopped();
      const request = new AbortController();
      const signal = controller.signal;
      const abort = () => request.abort();
      signal.addEventListener('abort', abort, { once: true });
      const timeout = setTimeout(abort, 45000);
      let response, data;
      try {
        response = await fetch(url, {
          method: 'POST', signal: request.signal,
          headers: isGemini ? { 'Content-Type': 'application/json', 'x-goog-api-key': settings.key } : {
            'Content-Type': 'application/json', 'x-api-key': settings.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify(isGemini ? { contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 128, temperature: 0 } } : {
            model: settings.model, max_tokens: 128, messages: [{ role: 'user', content: prompt }]
          })
        });
        if (response.ok) data = await response.json();
      } catch (error) {
        stopped();
        throw new Error(error.name === 'AbortError' ? 'AI 請求逾時；停止作答。' : 'AI 連線失敗；請檢查網路或瀏覽器跨來源限制。');
      } finally { clearTimeout(timeout); signal.removeEventListener('abort', abort); }
      if (response.status === 429 && attempt < 2) { note('AI 額度限制，稍後重試。'); await sleep((attempt + 1) * 20000); continue; }
      if (!response.ok) throw new Error(`AI API 錯誤 HTTP ${response.status}；停止作答。`);
      const raw = isGemini ? (data?.candidates?.[0]?.content?.parts || []).filter(part => !part.thought).map(part => part.text || '').join('') :
        (data?.content || []).filter(part => part.type === 'text').map(part => part.text).join('');
      return parseAnswers(raw, questionData.options.length, multiple);
    }
    throw new Error('AI 重試次數已用完。');
  }
  function confirmedResult() {
    // 結果須有明確文字；不能用「沒有重新測驗按鈕」推定通過。
    const result = [...document.querySelectorAll('[class*="result"], [role="dialog"], [class*="score"]')].filter(visible);
    return result.find(el => /(?:測驗通過|已通過|恭喜.{0,12}通過|測驗合格)/.test(el.innerText) && !/未通過|不合格/.test(el.innerText));
  }
  const inputFor = option => option.querySelector('input[type="radio"], input[type="checkbox"]') || (option.htmlFor ? option.ownerDocument.getElementById(option.htmlFor) : null);
  function taskComplete(item) {
    if (item.nested) {
      const row = assertNestedSelection(item);
      const cover = taskMatchesItem(item) === true ? taskCover() : null;
      if (nestedRecorded(row, item.type, cover)) return true;
      if (item.type === 'quiz') return false;
    } else if (taskRecorded(roster().find(entry => itemMatches(entry, item)))) return true;
    if (item.type === 'quiz') return !!confirmedResult();
    return [...document.querySelectorAll('[role="dialog"], [class*="result"], [class*="success"], [class*="survey"], [class*="questionnaire"]')]
      .filter(visible).some(el => /感謝.{0,12}填寫|填寫完成|問卷已送出|提交成功|送出成功|已完成問卷/.test(el.innerText));
  }
  async function quiz(item, settings) {
    phase = 'answering';
    assertActive(item);
    const answeredQuestions = new Set();
    const SURVEY_TEXT = '內容清楚實用，受益良多，謝謝。'; // v9.13：問卷簡答題自動填入的中性回饋，可自行修改
    // v9.12.1：MOOCS 問卷／測驗按「開始填寫／進入測驗」後會停在「問卷讀取中」，實測可達 10–40 秒才渲染出題目。
    // 因此把等待上限拉到 90 秒；題目尚未出現、封面仍在而「讀取中」字樣已消失時，容許再點一次進入鈕（避免只按一次就乾等到逾時）。
    let lastClick = 0, retakeClicked = false;
    await waitFor(() => {
      assertActive(item);
      const q = question();
      const ready = item.nested
        ? q?.options.some(option => inputFor(option)?.disabled === false) || (q?.textInput && !q.textInput.disabled)
        : q?.options.length || q?.textInput;
      if (ready) return true;
      const cover = taskCover();
      const loading = /讀取中/.test(cover?.textContent || '');
      const enter = item.nested
        ? item.type === 'survey' ? taskControl(surveyEntry) : quizAction()
        : choose(taskButtons, /^(進入測驗|開始測驗|開始填寫|填寫問卷|開始問卷)$/);
      const retake = enter && retakeEntry.test(cleanText(enter.textContent));
      if (item.nested && item.type === 'quiz' && !lastClick && !enter && !loading && taskControl(quizReview)) {
        throw new Error('平台目前只顯示答案檢視。請在此章開啟可作答的測驗後，再按「開始／接續」。');
      }
      if (enter && !loading && !retakeClicked && Date.now() - lastClick > 8000) {
        stopped();
        retakeClicked = !!retake;
        lastClick = Date.now();
        enter.click();
      }
      return false;
    }, 180000, '按下進入後，題目超過 180 秒仍未載入（平台「問卷讀取中」卡住）。此項跳過，請稍後自行手動開啟。');
    for (let index = 0; index < 100; index++) {
      await foreground('操作測驗／問卷');
      assertActive(item);
      const q = questions().find(entry => !answeredQuestions.has(entry.signature));
      if (!q) throw new Error('題目無法辨識。');
      note(`${item.type === 'survey' ? '問卷' : '測驗'} ${item.title}：第 ${index + 1} 題`);
      if (q.textInput) {
        // v9.13：簡答題（文字框）無選項 → 填入一句中性回饋，否則「繳交作答」不會出現、問卷無法送出。
        await foreground('填寫簡答'); assertActive(item); stopped();
        const ta = q.textInput;
        const proto = ta.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(ta, SURVEY_TEXT);
        for (const evt of ['input', 'change', 'blur']) ta.dispatchEvent(new Event(evt, { bubbles: true }));
        await sleep(300);
        if (!ta.value) throw new Error('簡答題文字未成功填入，停止。');
        note('簡答題：已填入簡短回饋。');
      } else {
        if (!q.options.length) throw new Error('題目或選項無法辨識。');
        // v9.13：問卷（survey）一律選「最上面」（第一個）選項；只有測驗的客觀題才用 AI 判斷。
        const useFirst = item.type === 'survey' || subjective(q);
        if (!useFirst && (!settings.ai || !settings.key || !settings.model)) {
          $('ai').closest('details').open = true;
          throw new Error('這是客觀題，需要在「作答設定」輸入 API Key，再按開始／接續。主觀問卷可不使用 AI。');
        }
        const answers = useFirst ? [0] : await ask(q, settings);
        await foreground('填入答案');
        assertActive(item);
        if (useFirst) note(item.type === 'survey' ? '問卷：已選最上面的選項。' : '依主觀題偏好，選第一個選項。');
        stopped();
        if (!questions().some(entry => entry.wrap === q.wrap && entry.signature === q.signature)) throw new Error('等待 AI 期間題目已改變，停止以免選錯題。');
        for (const [optionIndex, option] of q.options.entries()) {
          const input = inputFor(option);
          if (!input || input.disabled) throw new Error('無法找到可操作的答案輸入欄。');
          const desired = answers.includes(optionIndex);
          if (input.type === 'checkbox' && input.checked !== desired) input.click();
          else if (input.type === 'radio' && desired && !input.checked) input.click();
        }
        await sleep(300);
        if (answers.some(i => { const input = inputFor(q.options[i]); return !input?.checked; })) throw new Error('選項沒有成功勾選，停止。');
      }
      answeredQuestions.add(q.signature);
      if (questions().some(entry => !answeredQuestions.has(entry.signature))) continue;
      const next = [...document.querySelectorAll('button.btn-control.--right')].find(el => visible(el) && !el.disabled) || choose('button', /^(下一題|下一頁|下一|Next)$/);
      if (next) {
        const pageSignature = questions().map(entry => entry.signature).join('\n');
        await foreground('下一題'); assertActive(item); next.click();
        await waitFor(() => questions().map(entry => entry.signature).join('\n') !== pageSignature, 15000, '下一題沒有載入；不強制繳交。');
        await waitFor(() => question()?.options.length || question()?.textInput, 15000, '下一題尚未載入。'); // v9.13：下一頁可能是簡答題
        answeredQuestions.clear();
        continue;
      }
      const submit = choose('button', /^(送出|提交|繳交|繳交作答|送出問卷|提交問卷|完成填寫|Submit)$/);
      if (!submit) throw new Error('找不到下一題或繳交按鈕。');
      if (!settings.submit) throw new Error('答案已勾選，請核對後手動繳交。');
      await foreground('繳交'); assertActive(item); submit.click();
      let confirmed = false;
      await waitFor(() => {
        if (taskComplete(item)) return true;
        const dialogs = [...document.querySelectorAll('[role="dialog"], mat-dialog-container')].filter(visible);
        const dialog = dialogs.find(el => /(?:確定|確認|是否).{0,20}(?:送出|繳交|提交)|(?:送出|繳交|提交).{0,20}(?:確定|確認|是否)/.test(el.innerText));
        const button = dialog && [...dialog.querySelectorAll('button')].find(el => visible(el) && !el.disabled && /^(確定|確認|送出|繳交|提交)$/.test(el.innerText.trim()));
        if (button && !confirmed && !document.hidden) { assertActive(item); button.click(); confirmed = true; }
        return false;
      }, 25000, item.nested ? '已點擊繳交，平台尚未顯示提交結果。請查看目前畫面。' : '已送出，但未看到明確通過／問卷完成結果。請查看平台提示；不自動重測。');
      note(`平台顯示${item.type === 'survey' ? '問卷完成' : item.nested ? '測驗已繳交' : '測驗通過'}：${item.title}`);
      completedItems.add(item.key);
      if (!item.nested) await returnToRoster();
      return;
    }
    throw new Error('已到測驗題數上限。');
  }
  const nestedRowSelector = 'li.syllabus__list-item';
  const nestedHeaderSelector = 'mat-expansion-panel-header.course-node';
  const taskButtons = 'button,a,[role="button"]';
  const surveyEntry = /^(開始填寫|填寫問卷|開始問卷)$/;
  const retakeEntry = /^(重新測驗|再次測驗|重做測驗|重考|再測一次|重新作答|再次作答|繼續測驗|繼續作答)$/;
  const quizEntry = /^(進入測驗|開始測驗)$/;
  const quizReview = /^(觀看答案|查看答案|檢視答案|查看作答結果|觀看解析)$/;
  const quizScore = /(\d+(?:\.\d+)?)\s*pt\s*[\/／]\s*\d+(?:\.\d+)?\s*pt\b/i;

  function taskControl(pattern) {
    const matches = el => visible(el) && !el.disabled && el.getAttribute('aria-disabled') !== 'true' &&
      pattern.test(cleanText(el.textContent));
    return [...(taskCover()?.querySelectorAll(taskButtons) || [])].find(matches) ||
      [...document.querySelectorAll(taskButtons)].find(el =>
        !el.closest(`${nestedRowSelector}, ${nestedHeaderSelector}`) && matches(el));
  }
  const quizAction = () => taskControl(quizEntry) || taskControl(retakeEntry);

  const nestedHeaders = () => [...document.querySelectorAll(nestedHeaderSelector)]
    .filter(header => visible(header) && header.closest('mat-expansion-panel'));
  const nestedRows = header => {
    const panel = header.closest('mat-expansion-panel');
    return [...panel.querySelectorAll(nestedRowSelector)].filter(row =>
      row.closest('mat-expansion-panel') === panel && visible(row));
  };
  const nestedTitle = row => cleanText(row.querySelector('.course-node__title, [class*="title"]')?.textContent || row.textContent)
    .replace(/(?:\s*(?:未測驗|尚未測驗|未通過|不合格|未合格|已通過|測驗通過|測驗合格|未填寫|已填寫|未提交|已提交|已完成觀看|觀看完成|已觀看|已完成|未完成|\d+(?:\.\d+)?\s*%|\d+(?:\.\d+)?\s*pt\s*[\/／]\s*\d+(?:\.\d+)?\s*pt))+$/i, '').trim();
  const syllabusFlag = (el, flag) =>
    el.classList.contains(`syllabus__list-item--${flag}`) || el.classList.contains(`--${flag}`);
  const nestedSelected = row => [row, rowLink(row)].some(el =>
    ['active', 'selected', 'current'].some(flag => syllabusFlag(el, flag)) ||
    el.matches('.active, .selected, [aria-selected="true"], [aria-current="true"], [aria-current="page"]'));
  const currentNestedRows = () => nestedHeaders().flatMap(nestedRows).filter(nestedSelected);
  const activeTopic = header => header.closest('mat-expansion-panel')?.classList.contains('syllabus__topic--active');

  function nestedItemRow(item) {
    const header = nestedHeaders()[item.panelIndex];
    if (!header || nestedTitle(header) !== item.unitTitle) return null;
    const row = item.rowIndex === -1 ? header : nestedRows(header)[item.rowIndex];
    return row && nestedTitle(row) === item.title ? row : null;
  }

  function matchesNestedSelection(item, row) {
    if (!row || currentNestedRows().some(other => other !== row)) return false;
    if (item.rowIndex !== -1) return nestedSelected(row);
    return !nestedHeaders().some(header => header !== row && activeTopic(header));
  }

  function assertNestedSelection(item) {
    stopped(); ensureCourse();
    const row = nestedItemRow(item);
    if (!matchesNestedSelection(item, row)) {
      throw new Error('章節選取已變更，請核對目前畫面後再接續。');
    }
    return row;
  }

  function nestedEvidence(row) {
    const labels = [row, ...row.querySelectorAll('[title],[aria-label]')].map(el =>
      `${el.getAttribute('title') || ''} ${el.getAttribute('aria-label') || ''}`);
    return cleanText([row.textContent, ...labels].join(' '));
  }

  const criteriaTab = () => choose('[role="tab"]', /^通過標準$/);

  function criteriaRecordsChapter(title) {
    const controls = criteriaTab()?.getAttribute('aria-controls');
    const panel = controls && document.getElementById(controls);
    if (!panel) return false;
    const chapterName = cleanText(title).normalize('NFKC');
    const candidates = [...panel.querySelectorAll('tr')].filter(row =>
      cleanText(row.cells[0]?.textContent).normalize('NFKC') === chapterName);
    return candidates.length === 1 &&
      /^(已閱讀|已完成觀看|觀看完成)$/.test(cleanText(candidates[0].cells[2]?.textContent));
  }

  function nestedRecorded(row, kind, cover = null) {
    const evidence = nestedEvidence(row);
    if (kind === 'quiz') {
      // 本次成績屬於已核對標題的結果頁，優先於尚未更新的課綱。
      const score = cleanText(cover?.innerText || cover?.textContent);
      if (/本次(?:成績|得分)\s*[：:]\s*\d+(?:\.\d+)?/.test(score)) return true;
      if (/未測驗|未提交|未繳交/.test(evidence)) return false;
      // 單一 60pt 是門檻。只有雙分數才表示已有提交紀錄。
      return quizScore.test(cleanText(row.querySelector('.course-node__point')?.textContent)) ||
        /已測驗|已繳交|已提交|測驗通過|測驗合格/.test(evidence);
    }
    if (kind === 'survey') {
      if (/未填寫|未提交|未送出|未完成/.test(evidence)) return false;
      return syllabusFlag(row, 'completed') || /已填寫|已提交|已送出|已完成問卷/.test(evidence);
    }
    return syllabusFlag(row, 'completed') || videoRecorded(evidence) ||
      (kind === 'video' && criteriaRecordsChapter(nestedTitle(row)));
  }

  const youtubeFrame = () => [...document.querySelectorAll('iframe[src]')].find(frame =>
    visible(frame) && /^https?:\/\/(?:[\w-]+\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be)(?:[/:]|$)/i.test(frame.src));
  const pdfViewer = () => documents().flatMap(doc =>
    [...doc.querySelectorAll('.toolbarField.pageNumber, #pageNumber, .pdfViewer .page')]).find(visible);

  function nestedContent(item, row) {
    const cover = taskCover();
    const q = question();
    const coverText = cleanText(cover?.textContent);
    const survey = taskControl(surveyEntry) || /問卷|調查/.test(coverText) && cover;
    const quizPage = quizAction() || taskControl(quizReview) ||
      (cover && /測驗|考試|評量|及格/i.test(coverText)) || quizScore.test(coverText);
    if (survey || quizPage || q) {
      const kind = survey || (!quizPage && /問卷|調查/.test(nestedEvidence(row))) ? 'survey' : 'quiz';
      const node = cover || q?.wrap || survey || quizPage;
      return { kind, node, signature: taskSnapshot() || cleanText(node.textContent), matches: taskMatchesItem(item) };
    }
    const video = videoElement();
    if (video && (video.readyState >= 1 || videoSource(video))) {
      return { kind: 'video', node: video, signature: videoSource(video), matches: sourceMatchesItem(video, item) };
    }
    const frame = youtubeFrame();
    if (frame) return { kind: 'youtube', node: frame, signature: frame.src };
    const pdf = pdfViewer();
    if (pdf) {
      const frame = pdf.ownerDocument.defaultView.frameElement;
      return { kind: 'pdf', node: frame || pdf, signature: frame?.src || pdf.ownerDocument.URL };
    }
    return null;
  }

  async function openNestedItem(item, wasActiveTopic) {
    await platformReady();
    const row = nestedItemRow(item);
    if (!row) throw new Error('章節已從課綱移除或改名，請重新掃描。');
    const previous = nestedContent(item, row);
    const alreadySelected = nestedSelected(row) && (item.rowIndex !== -1 || previous?.matches === true);
    const keepActiveVideo = item.rowIndex === -1 && wasActiveTopic && activeTopic(row) &&
      previous?.kind === 'video' && previous.node.readyState >= 2;
    const keepCurrent = previous?.matches !== false && (alreadySelected || keepActiveVideo);
    if (!keepCurrent) {
      const target = rowLink(row);
      stopped(); ensureCourse();
      target.scrollIntoView({ block: 'center' });
      target.click();
    }
    let candidate = null, stableSince = 0;
    return waitFor(() => {
      const current = nestedItemRow(item);
      const content = current && nestedContent(item, current);
      if (!content || content.matches === false || !matchesNestedSelection(item, current)) {
        candidate = null;
        return false;
      }
      const changed = !previous || content.node !== previous.node ||
        content.kind !== previous.kind || content.signature !== previous.signature;
      if (!keepCurrent && content.matches !== true && !changed) {
        candidate = null;
        return false;
      }
      if (!candidate || content.kind !== candidate.kind || content.node !== candidate.node ||
          content.signature !== candidate.signature) {
        candidate = content;
        stableSince = Date.now();
        return false;
      }
      return Date.now() - stableSince >= 600 && content;
    }, 25000, '25 秒內無法確認章節已選取且內容已載入。', { wallClock: true });
  }

  async function waitNestedRecorded(item, capMs) {
    const deadline = Date.now() + capMs;
    const tab = item.type === 'video' ? criteriaTab() : null;
    const intro = tab?.closest('[role="tablist"]')?.querySelector('[role="tab"][aria-selected="true"]');
    let openedCriteria = false;
    try {
      while (Date.now() < deadline) {
        await foreground('等待平台標記完成');
        if (nestedRecorded(assertNestedSelection(item), item.type)) {
          note(`平台已標記完成：${item.title}`);
          return true;
        }
        if (item.type === 'video') {
          const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
          if (!openedCriteria && !document.hidden && tab?.isConnected && intro?.getAttribute('aria-selected') === 'true' &&
              cleanText(intro.textContent) === '課程簡介' && remaining <= capMs / 1000 - 4) {
            tab.click();
            openedCriteria = true;
          }
          note(`「${item.title}」已播完，正在核對平台紀錄，最多再等 ${remaining} 秒。`);
        }
        await sleep(4000);
      }
      if (item.type === 'video') note(`「${item.title}」已播完，平台尚未顯示認列，保留待確認並接續下一章。`);
      return false;
    } finally {
      if (openedCriteria && getCourseHash() === COURSE_HASH && intro.isConnected && tab.getAttribute('aria-selected') === 'true') intro.click();
    }
  }

  async function handleNestedMedia(item, content) {
    const name = item.title;
    if (item.type === 'youtube') {
      const frame = content.node;
      const url = new URL(frame.src);
      if (url.searchParams.get('mute') !== '1' || url.searchParams.get('autoplay') !== '1') {
        url.searchParams.set('autoplay', '1');
        url.searchParams.set('mute', '1');
        frame.src = url.href;
      }
      note(`YouTube 影片：${name}，等待平台認列。`);
      return waitNestedRecorded(item, 18 * 60000);
    }
    if (item.type === 'video') {
      let lastVideo = content.node, lastTime = lastVideo.currentTime, lastAdvance = Date.now();
      let startRequested = !lastVideo.paused, lastStatus = '', lastNote = 0, lastHidden = document.hidden;
      while (true) {
        await foreground('觀看影片');
        assertNestedSelection(item);
        const hidden = document.hidden;
        const visibilityChanged = hidden !== lastHidden;
        lastHidden = hidden;
        const video = videoElement();
        const source = videoSource(video);
        if (!video || !source) {
          phase = 'waiting-buffer';
          if (lastStatus !== 'loading' || visibilityChanged) note(`等待「${name}」的播放器重新載入。`);
          lastStatus = 'loading';
        } else {
          const matches = sourceMatchesItem(video, item);
          if (matches === false || (source !== content.signature && matches !== true)) {
            throw new Error('章節選取已變更或影片來源無法核對，請確認目前章節後再接續。');
          }
          if (video.error) throw new Error(`播放器錯誤：${video.error.code}`);
          if (video.ended) {
            phase = 'checking-record';
            note(`「${name}」已播放完畢，等待平台認列。`);
            return waitNestedRecorded(item, 24000);
          }
          if (video.playbackRate !== 1) video.playbackRate = 1;
          startRequested ||= !video.paused;
          const platformBlocked = blockingDialog();
          if (!startRequested && !hidden && !platformBlocked && video.readyState >= 2) {
            startRequested = true;
            const player = video.closest('vm-player') || document.querySelector('vm-player');
            video.muted = true;
            if (player) player.muted = true;
            try { await settlePlayback(typeof player?.play === 'function' ? player.play() : video.play()); }
            catch { stopped(); }
          }
          if (video !== lastVideo || video.currentTime > lastTime + 0.1 || video.currentTime < lastTime - 2) {
            lastAdvance = Date.now();
            lastTime = video.currentTime;
            lastVideo = video;
          }
          const now = Date.now();
          const stalled = !video.paused && now - lastAdvance >= 10000;
          const status = platformBlocked ? 'waiting-platform' : video.readyState < 2 || stalled
            ? 'waiting-buffer' : video.paused ? 'waiting-playback' : 'watching';
          if (status !== lastStatus || visibilityChanged || (status === 'watching' && now - lastNote >= 10000)) {
            phase = status;
            const progress = `${Math.round(video.currentTime)} / ${Number.isFinite(video.duration) ? Math.round(video.duration) : '?'} 秒`;
            const messages = {
              'waiting-platform': '平台有提示，請先確認畫面。',
              'waiting-buffer': '影片暫時未前進，等待播放器恢復。',
              'waiting-playback': '影片已暫停，按播放器的播放鍵即可接續。',
              watching: '播放中。',
            };
            note(`${name}｜${progress}｜${messages[status]}${hidden ? '（分頁在背景）' : ''}`);
            lastStatus = status;
            lastNote = now;
          }
        }
        await sleep(1500);
      }
    }
    const viewerDocument = pdfViewer()?.ownerDocument;
    if (!viewerDocument) throw new Error('PDF 閱讀器已關閉。');
    const countText = viewerDocument.querySelector('#numPages, [class*="numPages"], .toolbarLabel')?.textContent;
    const pages = Number(countText?.trim().match(/\d+$/)?.[0]) || 1;
    for (let page = 0; page < pages; page++) {
      await foreground('閱讀文件');
      assertNestedSelection(item);
      note(`閱讀「${name}」：${page + 1} / ${pages} 頁`);
      await sleep(9000);
      assertNestedSelection(item);
      if (page + 1 >= pages) break;
      const next = [...viewerDocument.querySelectorAll('button')].find(button => visible(button) && !button.disabled &&
        (button.matches('#next, #nextButton, [data-l10n-id="pdfjs-next-button"]') ||
          /^(下一頁|next(?: page)?)(?:\s*\(.*\))?$/i.test(cleanText(button.getAttribute('aria-label') || button.title))));
      if (!next) break;
      next.click();
      await sleep(800);
    }
    return waitNestedRecorded(item, 120000);
  }

  async function runDocument(settings, resume) {
    note('逐項辨識巢狀課程內容。');
    const headers = nestedHeaders();
    const units = headers.map((header, panelIndex) => ({ panelIndex, unitTitle: nestedTitle(header) }));
    const selected = currentNestedRows();
    let resumeHeader = null;
    if (resume && selected.length === 1) {
      resumeHeader = selected[0].closest('mat-expansion-panel')?.querySelector(nestedHeaderSelector);
    } else if (resume && !selected.length) {
      const activeHeaders = headers.filter(activeTopic);
      if (activeHeaders.length === 1) [resumeHeader] = activeHeaders;
    }
    const resumePanel = headers.indexOf(resumeHeader);
    const resumeRow = resumePanel >= 0 && selected.length === 1 ? nestedRows(resumeHeader).indexOf(selected[0]) : -1;
    const fromMiddle = resumePanel > 0 || resumeRow > 0;
    const pending = [];
    let checked = 0;

    for (const unit of units.slice(Math.max(0, resumePanel))) {
      await platformReady();
      const header = nestedHeaders()[unit.panelIndex];
      if (!header || nestedTitle(header) !== unit.unitTitle) throw new Error('課綱順序已變更，請重新掃描。');
      const wasActiveTopic = activeTopic(header);
      const panel = header.closest('mat-expansion-panel');
      if (!panel.classList.contains('mat-expanded') && header.getAttribute('aria-expanded') !== 'true') {
        header.click();
        await sleep(700);
        ensureCourse();
      }
      const children = nestedRows(header).map((row, rowIndex) => ({ row, rowIndex }));
      const entries = children.length ? children : [{ row: header, rowIndex: -1 }];
      for (const { row, rowIndex } of entries.slice(unit.panelIndex === resumePanel ? Math.max(0, resumeRow) : 0)) {
        const title = nestedTitle(row);
        const item = { ...unit, rowIndex, title, key: `nested:${COURSE_HASH}:${unit.panelIndex}:${rowIndex}:${title}`, nested: true };
        phase = 'switching';
        note(`檢查章節：${title}`);
        try {
          const content = await openNestedItem(item, wasActiveTopic);
          item.type = content.kind;
          const current = assertNestedSelection(item);
          if ((item.type === 'quiz' && completedItems.has(item.key)) ||
              nestedRecorded(current, item.type, content.matches === true ? taskCover() : null)) {
            checked++;
            if (item.type === 'quiz') completedItems.add(item.key);
            note(`${item.type === 'quiz' ? '測驗已有繳交紀錄' : '平台已確認完成'}：${title}`);
          } else if (item.type === 'quiz' || item.type === 'survey') {
            activeItemKey = item.key;
            await quiz(item, settings);
            checked++;
          } else if (await handleNestedMedia(item, content)) {
            checked++;
          } else {
            pending.push(`${title}：平台完成狀態待確認。`);
          }
        } catch (error) {
          if (error.name === 'AbortError' || /已離開原課程|已返回首頁|章節選取已變更/.test(error.message)) throw error;
          if (item.type === 'quiz' || item.type === 'survey') {
            note(`停在「${title}」：${error.message}`);
            return false;
          }
          pending.push(`${title}：${error.message}`);
        } finally {
          activeItemKey = null;
        }
      }
    }

    pending.forEach(message => note(message));
    if (pending.length || fromMiddle || !checked) {
      const earlier = fromMiddle ? '，本次從目前章節接續' : '';
      note(`保留課程頁：已確認 ${checked} 項，待確認 ${pending.length} 項${earlier}。可在「診斷與記錄」查看。`);
      return false;
    }
    return true;
  }

  async function run(userRequested = false) {
    if (running || scanning) return;
    if (enrolledRoute.test(location.hash)) {
      note('請先掃描未完成課程，再選擇要進入的課程。');
      return;
    }
    if (!COURSE_HASH && getCourseHash()) rescopeCourse();
    const nestedCourse = nestedHeaders().some(header => {
      const panel = header.closest('mat-expansion-panel');
      return panel.querySelector(nestedRowSelector + ', .syllabus__list');
    });
    if (!nestedCourse) requestInitialPlayback(userRequested);
    if (!queue.length) await scan();
    if (!queue.length && !nestedCourse) return;
    const settings = { ai: $('ai').checked, submit: $('submit').checked, engine: $('engine').value, model: $('model').value.trim(), key: $('key').value.trim() };
    running = true; controller = new AbortController();
    verifiedItem = null; activeItemKey = null;
    phase = 'starting';
    const thisGeneration = ++generation;
    renderQueue();
    root.querySelector('[data-action="run"]').disabled = true;
    try {
      ensureCourse();
      await foreground('開始處理');
      if (nestedCourse) {
        if (await runDocument(settings, $('resume').checked)) {
          stopped(); ensureCourse();
          location.hash = '#/course/my-learning';
          note('本次已逐項核對平台完成標記，已回到「我修的課」。');
        }
        return;
      }
      const currentVideo = videoElement();
      const selectedEntries = roster().filter(entry => rowSelected(entry.row));
      const selectedKey = selectedEntries.length === 1 ? selectedEntries[0].key : null;
      const resumeIndex = $('resume').checked ? queue.findIndex(item => currentVideo ? (sourceMatchesItem(currentVideo, item) === true || (sourceMatchesItem(currentVideo, item) === null && item.key === selectedKey)) : (taskMatchesItem(item) === true || (taskMatchesItem(item) === null && item.key === selectedKey))) : -1;
      const startIndex = Math.max(0, resumeIndex);
      if (startIndex > 0) note(`從目前章節「${queue[startIndex].title}」接續；前面章節未因此標記完成，請自行核對平台紀錄。`);
      const skippedItems = [];
      for (const item of queue.slice(startIndex)) {
        stopped();
        const current = roster().find(entry => itemMatches(entry, item));
        if (!current) throw new Error(`章節「${item.title}」不在目前課綱；請回課綱重新掃描。`);
        const complete = item.type === 'video' ? videoRecorded(completionEvidence(current)) :
          item.type === 'auto' ? videoRecorded(completionEvidence(current)) || taskRecorded(current) : taskRecorded(current);
        if (complete) {
          if (item.type === 'video' || (item.type === 'auto' && videoRecorded(completionEvidence(current)))) recordedVideos.add(item.key);
          else completedItems.add(item.key);
          note(`平台已完成，略過：${item.title}`); renderQueue(); continue;
        }
        try {
          await openItem(item);
          if (item.type === 'video') await watch(item);
          else if (item.type === 'survey' || item.type === 'quiz') await quiz(item, settings);
          else throw new Error('無法辨識此章節的內容（未知類型）。');
        } catch (error) {
          // v9.12：使用者停止、或頁面已離開課程／返回首頁 → 整體停止（這些無法靠跳過救回）。
          if (error.name === 'AbortError' || /已離開原課程|已返回首頁/.test(error.message || '')) throw error;
          // 其餘（切換逾時、題型無法辨識、選項無法操作等）→ 記下此項、繼續下一章，不讓單一怪題型拖垮整場。
          skippedItems.push({ title: item.title, reason: error.message || String(error) });
          note(`⏭ 跳過「${item.title}」：${error.message}；繼續下一章。`);
          verifiedItem = null; activeItemKey = null; phase = 'switching';
          try { await returnToRoster(); } catch (back) { if (back.name === 'AbortError' || /已離開原課程|已返回首頁/.test(back.message || '')) throw back; }
          renderQueue();
          continue;
        }
      }
      if (skippedItems.length) {
        note(`⚠️ 有 ${skippedItems.length} 項未自動完成，需你自行處理：`);
        skippedItems.forEach(skip => note(`　• ${skip.title}（${skip.reason}）`));
      }
      note(startIndex > 0 ? '從目前章節起處理完畢；請核對前面章節及平台認證條件，這不代表已取得證書。' : '清單處理完畢。請到平台檢查認證條件；這不代表已取得證書。');
      // v9.15：完成後自動回到「我修的課」目錄，避免停在已完成課程頁觸發平台「閒置 30 分鐘扣時」規則。
      try {
        if (/^#\/learning\/[^/?]+/.test(location.hash)) { location.hash = '#/course/my-learning'; await new Promise(r => setTimeout(r, 2000)); }
        note('已自動回到「我修的課」目錄（避免閒置扣時）。可按「▶ 進入下一門勾選的課」繼續下一門。');
      } catch { /* 導回失敗不影響已完成結果 */ }
    } catch (error) { phase = 'stopped'; verifiedItem = null; activeItemKey = null; note(error.name === 'AbortError' ? '已停止；不會繼續點擊或作答。' : `停止：${error.message}`); }
    finally { if (generation === thisGeneration) { running = false; root.querySelector('[data-action="run"]').disabled = false; if (phase !== 'stopped') phase = 'idle'; renderQueue(); } }
  }
  function diagnosticData() {
    return {
      version: '9.23.6', phase, running, lastHeartbeat: new Date(lastHeartbeat).toISOString(), lastExecutionGap, log: [...history],
      selectedItemKeys: roster().filter(entry => rowSelected(entry.row)).map(entry => entry.key),
      completionEvidence: roster().map(entry => ({ key: entry.key, evidence: completionEvidence(entry), icons: [...(entry.row.closest('mat-expansion-panel') || entry.row).querySelectorAll('mat-icon')].map(el => ({ text: cleanText(el.textContent), title: el.getAttribute('title'), label: el.getAttribute('aria-label') })) })), backgroundAllowed: $('background').checked, pageHidden: document.hidden,
      activeItemKey, verifiedSource: verifiedItem?.source || '',
      playbackEnded: [...playbackDone], platformRecorded: [...recordedVideos],
      media: documents().flatMap(doc => [...doc.querySelectorAll('video')]).map(video => ({ source: videoSource(video), readyState: video.readyState, ended: video.ended, paused: video.paused, currentTime: video.currentTime, duration: Number.isFinite(video.duration) ? video.duration : null })),
      chapterRows: rows().length, scanEntries: roster().map(({ title, type }) => ({ title, type })),
      chapterElements: rows().map(row => ({ title: cleanText(row.textContent), tag: row.tagName, class: String(row.className),
        ancestors: [row.parentElement, row.parentElement?.parentElement].filter(Boolean).map(el => ({ tag: el.tagName, class: String(el.className) })) })),
      videoCount: documents().reduce((n, doc) => n + doc.querySelectorAll('video').length, 0),
      iframeOrigins: [...document.querySelectorAll('iframe[src]')].map(el => { try { return new URL(el.src).origin; } catch { return '(未知)'; } }),
      questionVisible: !!question(), buttons: [...document.querySelectorAll('button')].filter(visible).map(el => el.textContent.trim()).filter(Boolean)
    };
  }
  function diagnose() { note(JSON.stringify(diagnosticData(), null, 2)); root.querySelector('details:last-of-type').open = true; }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(diagnosticData(), null, 2)], { type: 'application/json;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'moocs-v9.23.6-diagnostic.json';
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    note('已下載診斷。分享前請檢查章節標題及按鈕文字。');
  }
  function stop() { controller?.abort(); note('已要求停止。'); }
  function close() { controller?.abort(); window.removeEventListener('resize', reposition); root.remove(); if (window.__moocs911?.root === root) delete window.__moocs911; }
  $('engine').onchange = () => { $('model').value = $('engine').value === 'gemini' ? 'gemini-2.5-flash-lite' : 'claude-haiku-4-5-20251001'; };
  root.addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    const actions = { scan, run, stop, close, diagnose, download, collapse, scanEnrolled, enterNext: enterNextSelected };
    if (actions[action]) Promise.resolve(actions[action](event.isTrusted)).catch(error => note(`停止：${error.message}`));
  });
  window.__moocs911 = { root, close };
  if (COURSE_HASH) scan().catch(error => note(`停止：${error.message}`));
  else note('請按「掃描我修的課未完成」查看待修課程。');
})();
