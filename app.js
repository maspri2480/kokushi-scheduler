(() => {
  "use strict";

  const STORAGE_KEY = "kokushi_scheduler_v1";

  // ▼ 2027年版 QBオンライン A〜Z 全26科目
  //   A 消化管はいただいた実数値（全291問・残り23問＝実施済268問）を設定済み。
  //   他科目は画面の「一括設定（全数・残り）」からまとめて入力・保存できます。
  const DEFAULT_SUBJECTS = [
    { id: "A", name: "A 消化管", total: 291, solved: 268, currentLap: 1, targetLaps: 1 },
    { id: "B", name: "B 肝・胆・膵", total: 200, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "C", name: "C 循環器", total: 250, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "D", name: "D 内分泌・代謝", total: 200, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "E", name: "E 腎・泌尿器", total: 180, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "F", name: "F 免疫・膠原病", total: 130, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "G", name: "G 血液", total: 160, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "H", name: "H 感染症", total: 160, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "I", name: "I 呼吸器", total: 200, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "J", name: "J 神経", total: 200, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "K", name: "K 中毒", total: 50, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "L", name: "L 救急", total: 120, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "M", name: "M 麻酔科", total: 60, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "N", name: "N 医学総論", total: 120, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "O", name: "O 小児科", total: 250, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "P", name: "P 産科", total: 150, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "Q", name: "Q 婦人科", total: 130, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "R", name: "R 眼科", total: 100, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "S", name: "S 耳鼻咽喉科", total: 100, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "T", name: "T 整形外科", total: 130, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "U", name: "U 精神科", total: 120, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "V", name: "V 皮膚科", total: 100, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "W", name: "W 泌尿器科", total: 70, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "X", name: "X 放射線科", total: 70, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "Y", name: "Y 公衆衛生", total: 250, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "Z", name: "Z 必修", total: 400, solved: 0, currentLap: 1, targetLaps: 1 }
  ];

  const SUBJECT_ALIASES = {
    A: ["消化管"],
    B: ["肝・胆・膵", "肝胆膵"],
    C: ["循環器"],
    D: ["内分泌・代謝", "内分泌代謝"],
    E: ["腎・泌尿器", "腎泌尿器", "腎臓"],
    F: ["免疫・膠原病", "膠原病"],
    G: ["血液"],
    H: ["感染症"],
    I: ["呼吸器"],
    J: ["神経"],
    K: ["中毒"],
    L: ["救急"],
    M: ["麻酔科", "麻酔"],
    N: ["医学総論", "総論"],
    O: ["小児科", "小児"],
    P: ["産科"],
    Q: ["婦人科"],
    R: ["眼科"],
    S: ["耳鼻咽喉科", "耳鼻科"],
    T: ["整形外科", "整形"],
    U: ["精神科", "精神"],
    V: ["皮膚科", "皮膚"],
    W: ["泌尿器科"],
    X: ["放射線科", "放射線"],
    Y: ["公衆衛生"],
    Z: ["必修", "必修問題"]
  };

  function createDefaultState() {
    return {
      version: 3,
      updatedAt: new Date().toISOString(),
      kokushi: {
        targets: {
          examName: "第122回 医師国家試験",
          examDate: "2028-02-05",
          shortGoalTitle: "QB 1周達成＆復習体制構築",
          shortGoalDate: "2027-03-31"
        },
        mockExams: [
          { id: "m1", name: "模試（例：編集可）", date: "2027-06-01" }
        ],
        lecture: {
          title: "動画講座（Q-Assist等）",
          completed: 0,
          total: 300
        },
        subjects: DEFAULT_SUBJECTS.map((s) => ({ ...s })),
        logs: []
      },
      otherProjects: {
        memo: ""
      }
    };
  }

  let state = loadState();
  let overallChart = null;
  let currentSort = "default";

  // ==================== 永続化・旧データ互換・URL同期 ====================

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      return normalizeState(JSON.parse(raw));
    } catch {
      return createDefaultState();
    }
  }

  function saveState(showNotify = false) {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderLastUpdated();
    if (showNotify) showToast("保存しました");
  }

  function normalizeSubject(s, idx = 0) {
    const total = clampInt(s.total, 1, 99999, 100);
    let solved = 0;

    if (s.solved !== undefined && Number.isFinite(Number(s.solved))) {
      solved = clampInt(s.solved, 0, total, 0);
    } else if (s.remaining !== undefined && Number.isFinite(Number(s.remaining))) {
      solved = clampInt(total - Number(s.remaining), 0, total, 0);
    } else if (s.blue !== undefined || s.red !== undefined) {
      // 旧v2(青・赤)データからの自動移行
      solved = clampInt((Number(s.blue) || 0) + (Number(s.red) || 0), 0, total, 0);
    }

    return {
      id: s.id || `sub_${idx}`,
      name: String(s.name || `科目${idx + 1}`),
      total,
      solved,
      currentLap: clampInt(s.currentLap, 1, 99, 1),
      targetLaps: clampInt(s.targetLaps, 1, 99, 1)
    };
  }

  function normalizeLog(lg, idx = 0) {
    let delta = 0;
    if (lg.delta !== undefined) {
      delta = clampInt(lg.delta, 0, 9999, 0);
    } else if (lg.blueDelta !== undefined || lg.redDelta !== undefined) {
      delta = clampInt(Math.max(0, Number(lg.blueDelta) || 0) + Math.max(0, Number(lg.redDelta) || 0), 0, 9999, 0);
    }
    return {
      id: lg.id || `lg_${Date.now()}_${idx}`,
      date: String(lg.date || getLocalDateStr()),
      timestamp: lg.timestamp || new Date().toISOString(),
      subjectId: String(lg.subjectId || ""),
      subjectName: String(lg.subjectName || "科目"),
      delta,
      note: String(lg.note || "")
    };
  }

  function normalizeState(input) {
    const base = createDefaultState();
    if (!input || typeof input !== "object") return base;
    const k = input.kokushi || {};
    return {
      version: 3,
      updatedAt: input.updatedAt || new Date().toISOString(),
      kokushi: {
        targets: {
          examName: k.targets?.examName || base.kokushi.targets.examName,
          examDate: k.targets?.examDate || base.kokushi.targets.examDate,
          shortGoalTitle: k.targets?.shortGoalTitle || base.kokushi.targets.shortGoalTitle,
          shortGoalDate: k.targets?.shortGoalDate || base.kokushi.targets.shortGoalDate
        },
        mockExams: Array.isArray(k.mockExams)
          ? k.mockExams.map((m, i) => ({
              id: m.id || `m_${Date.now()}_${i}`,
              name: String(m.name || "模試"),
              date: String(m.date || "2027-06-01")
            }))
          : base.kokushi.mockExams,
        lecture: {
          title: k.lecture?.title || base.kokushi.lecture.title,
          completed: clampInt(k.lecture?.completed, 0, 99999, 0),
          total: clampInt(k.lecture?.total, 1, 99999, 300)
        },
        subjects:
          Array.isArray(k.subjects) && k.subjects.length > 0
            ? k.subjects.map((s, i) => normalizeSubject(s, i))
            : base.kokushi.subjects,
        logs: Array.isArray(k.logs) ? k.logs.slice(0, 150).map((lg, i) => normalizeLog(lg, i)) : []
      },
      otherProjects: {
        memo: typeof input.otherProjects?.memo === "string" ? input.otherProjects.memo : ""
      }
    };
  }

  function encodeStateForUrl(st) {
    const k = st.kokushi;
    const compact = {
      v: 3,
      t: [k.targets.examName, k.targets.examDate, k.targets.shortGoalTitle, k.targets.shortGoalDate],
      m: k.mockExams.map((x) => [x.name, x.date]),
      l: [k.lecture.title, k.lecture.completed, k.lecture.total],
      s: k.subjects.map((x) => [x.id, x.name, x.total, x.solved, x.currentLap, x.targetLaps]),
      g: k.logs.slice(0, 10).map((x) => [x.date, x.subjectId, x.subjectName, x.delta, x.note]),
      o: st.otherProjects.memo || ""
    };
    const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(compact));
    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}#sync=${compressed}`;
  }

  function decodeStateFromSyncParam(compressed) {
    const jsonStr = LZString.decompressFromEncodedURIComponent(compressed);
    if (!jsonStr) throw new Error("データの展開に失敗しました");
    const c = JSON.parse(jsonStr);

    let subjects = [];
    if (c.v === 2) {
      subjects = (c.s || []).map((x) => ({
        id: x[0], name: x[1], total: x[2], solved: (x[3] || 0) + (x[4] || 0), currentLap: x[5], targetLaps: x[6]
      }));
    } else {
      subjects = (c.s || []).map((x) => ({
        id: x[0], name: x[1], total: x[2], solved: x[3], currentLap: x[4], targetLaps: x[5]
      }));
    }

    const logs = (c.g || []).map((x, i) =>
      c.v === 3
        ? { id: `sync_lg_${Date.now()}_${i}`, date: x[0], subjectId: x[1], subjectName: x[2], delta: x[3], note: x[4] || "" }
        : { id: `sync_lg_${Date.now()}_${i}`, date: x[0], subjectId: x[1], subjectName: x[2], delta: Math.max(0, x[4] || 0) + Math.max(0, x[5] || 0), note: x[6] || "" }
    );

    return normalizeState({
      version: 3,
      updatedAt: new Date().toISOString(),
      kokushi: {
        targets: {
          examName: c.t?.[0],
          examDate: c.t?.[1],
          shortGoalTitle: c.t?.[2],
          shortGoalDate: c.t?.[3]
        },
        mockExams: (c.m || []).map((x, i) => ({ id: `m_${i}`, name: x[0], date: x[1] })),
        lecture: { title: c.l?.[0], completed: c.l?.[1], total: c.l?.[2] },
        subjects,
        logs
      },
      otherProjects: { memo: c.o || "" }
    });
  }

  function checkIncomingSyncUrl() {
    const hash = window.location.hash || "";
    const query = new URLSearchParams(window.location.search).get("sync");
    const payload = hash.startsWith("#sync=") ? hash.slice(6) : query;
    if (!payload) return;

    try {
      const incoming = decodeStateFromSyncParam(payload);
      if (
        window.confirm(
          "QRコード/共有URLから進捗データを受信しました。\n現在のこの端末のデータに上書きして取り込みますか？"
        )
      ) {
        state = incoming;
        saveState();
        renderAll();
        showToast("同期データを取り込みました");
      }
    } catch (e) {
      alert("同期URLの読み込みに失敗しました: " + e.message);
    } finally {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }

  // ==================== 計算ロジック ====================

  function getLocalDateStr(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function calcDaysLeft(dateStr) {
    if (!dateStr) return 0;
    const [y, m, d] = dateStr.split("-").map(Number);
    if (!y || !m || !d) return 0;
    const target = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }

  function calcSubjectProgress(sub) {
    const total = Math.max(1, sub.total);
    const solved = Math.min(total, Math.max(0, sub.solved));
    const remainingInLap = Math.max(0, total - solved);

    const targetTotal = total * Math.max(1, sub.targetLaps);
    const cumulativeSolved = Math.min(targetTotal, (Math.max(1, sub.currentLap) - 1) * total + solved);
    const remainingTotal = Math.max(0, targetTotal - cumulativeSolved);

    const lapRate = (solved / total) * 100;
    const isDone = remainingTotal === 0;

    return {
      total,
      solved,
      remainingInLap,
      targetTotal,
      cumulativeSolved,
      remainingTotal,
      lapRate,
      isDone
    };
  }

  function calcOverallStats() {
    let targetTotal = 0;
    let cumulativeSolved = 0;
    let remainingTotal = 0;
    let completedSubjects = 0;

    for (const sub of state.kokushi.subjects) {
      const p = calcSubjectProgress(sub);
      targetTotal += p.targetTotal;
      cumulativeSolved += p.cumulativeSolved;
      remainingTotal += p.remainingTotal;
      if (p.isDone) completedSubjects++;
    }

    const rate = targetTotal > 0 ? (cumulativeSolved / targetTotal) * 100 : 0;
    return {
      targetTotal,
      cumulativeSolved,
      remainingTotal,
      completedSubjects,
      subjectCount: state.kokushi.subjects.length,
      rate
    };
  }

  function calcTodayReportedCount() {
    const today = getLocalDateStr();
    return state.kokushi.logs
      .filter((lg) => lg.date === today)
      .reduce((sum, lg) => sum + Math.max(0, lg.delta || 0), 0);
  }

  // ==================== 描画 ====================

  function renderAll() {
    renderLastUpdated();
    renderCountdownsAndSummary();
    renderMockExams();
    renderSubjects();
    renderLogs();
    renderLecture();
    document.getElementById("otherMemoInput").value = state.otherProjects.memo || "";
  }

  function renderLastUpdated() {
    const el = document.getElementById("lastUpdatedText");
    if (!state.updatedAt) {
      el.textContent = "未保存";
      return;
    }
    const d = new Date(state.updatedAt);
    el.textContent = `最終更新: ${d.toLocaleString("ja-JP", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })}`;
  }

  function renderCountdownsAndSummary() {
    const { targets } = state.kokushi;
    const stats = calcOverallStats();

    const examDays = calcDaysLeft(targets.examDate);
    const shortDays = calcDaysLeft(targets.shortGoalDate);

    document.getElementById("examNameLabel").textContent = targets.examName;
    document.getElementById("examDaysLeft").textContent =
      examDays >= 0 ? examDays : `超過 ${Math.abs(examDays)}`;
    document.getElementById("examDateText").textContent = targets.examDate;

    document.getElementById("shortGoalLabel").textContent = targets.shortGoalTitle;
    document.getElementById("shortDaysLeft").textContent = shortDays >= 0 ? shortDays : 0;
    document.getElementById("shortDateText").textContent = targets.shortGoalDate;

    const dailyQuota = shortDays > 0 ? Math.ceil(stats.remainingTotal / shortDays) : stats.remainingTotal;
    document.getElementById("dailyQuota").textContent = dailyQuota.toLocaleString();
    document.getElementById("remainingTotalText").textContent = `残り ${stats.remainingTotal.toLocaleString()} 問`;

    const todayDone = calcTodayReportedCount();
    const todayPct = dailyQuota > 0 ? Math.min(100, (todayDone / dailyQuota) * 100) : 100;
    document.getElementById("todayProgressLabel").textContent =
      `今日の実施報告: ${todayDone.toLocaleString()} / ${dailyQuota.toLocaleString()} 問`;
    document.getElementById("todayProgressPct").textContent = `${Math.round(todayPct)}%`;
    document.getElementById("todayProgressBar").style.width = `${todayPct}%`;

    document.getElementById("chartCenterPct").textContent = `${stats.rate.toFixed(1)}%`;
    document.getElementById("totalSolvedText").textContent = `${stats.cumulativeSolved.toLocaleString()} 問`;
    document.getElementById("totalRemainText").textContent = `${stats.remainingTotal.toLocaleString()} 問`;
    document.getElementById("totalTargetText").textContent = `${stats.targetTotal.toLocaleString()} 問`;
    document.getElementById("completedSubjectsText").textContent =
      `${stats.completedSubjects} / ${stats.subjectCount}`;

    renderOverallChart(stats.cumulativeSolved, stats.remainingTotal);
  }

  function renderOverallChart(solved, remain) {
    const ctx = document.getElementById("overallChart");
    if (!ctx || typeof Chart === "undefined") return;

    const dataValues = solved === 0 && remain === 0 ? [0, 1] : [solved, remain];
    if (overallChart) {
      overallChart.data.datasets[0].data = dataValues;
      overallChart.update();
      return;
    }

    overallChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["実施済", "残り"],
        datasets: [
          {
            data: dataValues,
            backgroundColor: ["#0f766e", "#e2e8f0"],
            borderWidth: 0
          }
        ]
      },
      options: {
        cutout: "74%",
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (item) => ` ${item.label}: ${Number(item.raw).toLocaleString()} 問`
            }
          }
        }
      }
    });
  }

  function renderMockExams() {
    const list = document.getElementById("mockList");
    const mocks = [...state.kokushi.mockExams].sort((a, b) => a.date.localeCompare(b.date));

    if (mocks.length === 0) {
      list.innerHTML = `<span class="section-note">模試日程はまだ登録されていません。</span>`;
      return;
    }

    list.innerHTML = mocks
      .map((m) => {
        const days = calcDaysLeft(m.date);
        const daysLabel = days > 0 ? `あと ${days} 日` : days === 0 ? "本日" : `${Math.abs(days)}日前`;
        return `
          <div class="mock-chip">
            <div>
              <div><strong>${escapeHtml(m.name)}</strong> <span class="mock-days">${daysLabel}</span></div>
              <div class="mock-date">${escapeHtml(m.date)}</div>
            </div>
            <div class="mock-chip-actions">
              <button class="icon-btn" data-edit-mock="${escapeHtml(m.id)}" type="button">編集</button>
              <button class="icon-btn" data-delete-mock="${escapeHtml(m.id)}" type="button">✕</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderSubjects() {
    const container = document.getElementById("subjectList");
    const items = state.kokushi.subjects.map((sub) => ({
      sub,
      p: calcSubjectProgress(sub)
    }));

    if (currentSort === "remainDesc") {
      items.sort((a, b) => b.p.remainingInLap - a.p.remainingInLap);
    } else if (currentSort === "remainAsc") {
      items.sort((a, b) => a.p.remainingInLap - b.p.remainingInLap);
    } else if (currentSort === "rateAsc") {
      items.sort((a, b) => a.p.lapRate - b.p.lapRate);
    } else if (currentSort === "rateDesc") {
      items.sort((a, b) => b.p.lapRate - a.p.lapRate);
    }

    container.innerHTML = items
      .map(({ sub, p }) => {
        return `
          <div class="subject-row ${p.isDone ? "is-done" : ""}" data-subject-id="${escapeHtml(sub.id)}">
            <div class="subject-top">
              <div class="subject-name-wrap">
                <span class="subject-name">${escapeHtml(sub.name)}</span>
                <span class="lap-pill">${sub.currentLap}周目 / 目標${sub.targetLaps}周</span>
                ${p.isDone ? `<span class="done-pill">完了</span>` : ""}
              </div>
              <div class="subject-numbers">
                <span>実施 ${p.solved} / ${p.total}問</span>
                <span class="remain-highlight">残り ${p.remainingInLap}問</span>
                <span class="subject-pct">${p.lapRate.toFixed(0)}%</span>
              </div>
            </div>

            <div class="progress-track">
              <div class="progress-fill ${p.isDone ? "done" : ""}" style="width: ${Math.min(100, p.lapRate).toFixed(2)}%"></div>
            </div>

            <div class="subject-controls">
              <label class="inline-remain-edit">
                残り問題数を直接調整:
                <input
                  type="number"
                  min="0"
                  max="${p.total}"
                  value="${p.remainingInLap}"
                  class="inline-num-input"
                  data-inline-remain="${escapeHtml(sub.id)}"
                  aria-label="${escapeHtml(sub.name)}の残り問題数"
                />
                <span>/ 全${p.total}問</span>
              </label>
              <div class="subject-actions">
                <button class="btn btn-primary btn-xs" data-report-subject="${escapeHtml(sub.id)}" type="button">+ 報告</button>
                <button class="btn btn-outline btn-xs" data-edit-subject="${escapeHtml(sub.id)}" type="button">詳細</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderLogs() {
    const container = document.getElementById("logList");
    const logs = state.kokushi.logs || [];
    document.getElementById("logCountBadge").textContent = `${logs.length}件`;

    if (logs.length === 0) {
      container.innerHTML = `<p class="section-note">まだ実施報告はありません。上部の「+ 実施報告」または各科目の「+ 報告」から記録できます。</p>`;
      return;
    }

    container.innerHTML = logs
      .slice(0, 15)
      .map((lg) => `
        <div class="log-item">
          <div>
            <div class="log-head">
              <span class="log-date">${escapeHtml(lg.date)}</span>
              <strong>${escapeHtml(lg.subjectName)}</strong>
              <span class="log-delta">+${lg.delta}問 実施</span>
            </div>
            ${lg.note ? `<div class="log-note">${escapeHtml(lg.note)}</div>` : ""}
          </div>
          <button class="btn btn-outline btn-xs" data-undo-log="${escapeHtml(lg.id)}" type="button">取消</button>
        </div>
      `)
      .join("");
  }

  function renderLecture() {
    const lec = state.kokushi.lecture;
    const pct = lec.total > 0 ? Math.min(100, (lec.completed / lec.total) * 100) : 0;
    document.getElementById("lectureTitleText").textContent = lec.title;
    document.getElementById("lecturePctText").textContent = `${pct.toFixed(1)}%`;
    document.getElementById("lectureBar").style.width = `${pct}%`;
    document.getElementById("lectureCountText").textContent = `${lec.completed} / ${lec.total} コマ`;
  }

  // ==================== 実施報告 ====================

  function openReportModal(preselectSubjectId = null) {
    const select = document.getElementById("reportSubjectSelect");
    select.innerHTML = state.kokushi.subjects
      .map((s) => {
        const remain = Math.max(0, s.total - s.solved);
        return `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}（残り ${remain}問）</option>`;
      })
      .join("");

    if (preselectSubjectId) {
      select.value = preselectSubjectId;
    } else {
      // 未完了の先頭科目を自動選択
      const firstIncomplete = state.kokushi.subjects.find((s) => s.solved < s.total);
      if (firstIncomplete) select.value = firstIncomplete.id;
    }

    document.getElementById("reportCountInput").value = "10";
    document.getElementById("reportNote").value = "";
    updateReportSubjectHint();
    openModal("reportModal");
  }

  function updateReportSubjectHint() {
    const id = document.getElementById("reportSubjectSelect").value;
    const sub = state.kokushi.subjects.find((s) => s.id === id);
    const hint = document.getElementById("reportSubjectCurrentHint");
    if (!sub) {
      hint.textContent = "";
      return;
    }
    const p = calcSubjectProgress(sub);
    hint.textContent = `現在: 実施済 ${p.solved}問 ／ 残り ${p.remainingInLap}問（全${p.total}問）`;
  }

  function submitReport(e) {
    e.preventDefault();
    const subjectId = document.getElementById("reportSubjectSelect").value;
    const sub = state.kokushi.subjects.find((s) => s.id === subjectId);
    if (!sub) return;

    const addCount = clampInt(document.getElementById("reportCountInput").value, 1, 9999, 0);
    if (addCount <= 0) {
      showToast("1問以上を入力してください");
      return;
    }

    const remainBefore = Math.max(0, sub.total - sub.solved);
    if (remainBefore === 0) {
      showToast(`${sub.name} はすでに現在周回が完了しています`);
      return;
    }

    const actualDelta = Math.min(remainBefore, addCount);
    sub.solved += actualDelta;

    const note = document.getElementById("reportNote").value.trim();
    state.kokushi.logs.unshift({
      id: `lg_${Date.now()}`,
      date: getLocalDateStr(),
      timestamp: new Date().toISOString(),
      subjectId: sub.id,
      subjectName: sub.name,
      delta: actualDelta,
      note
    });
    if (state.kokushi.logs.length > 150) {
      state.kokushi.logs = state.kokushi.logs.slice(0, 150);
    }

    saveState();
    renderAll();
    closeModal("reportModal");
    showToast(`${sub.name} に +${actualDelta}問 を反映しました`);
  }

  function undoLog(logId) {
    const idx = state.kokushi.logs.findIndex((l) => l.id === logId);
    if (idx < 0) return;
    const lg = state.kokushi.logs[idx];
    if (!window.confirm(`「${lg.subjectName} +${lg.delta}問」の報告を取り消しますか？`)) {
      return;
    }
    const sub = state.kokushi.subjects.find((s) => s.id === lg.subjectId);
    if (sub) {
      sub.solved = Math.max(0, sub.solved - lg.delta);
    }
    state.kokushi.logs.splice(idx, 1);
    saveState();
    renderAll();
    showToast("報告を取り消しました");
  }

  // ==================== 全科目 一括初期設定モーダル ====================

  function openBulkEditModal() {
    const tbody = document.getElementById("bulkEditTableBody");
    tbody.innerHTML = state.kokushi.subjects
      .map((sub) => {
        const remain = Math.max(0, sub.total - sub.solved);
        return `
          <tr data-bulk-id="${escapeHtml(sub.id)}">
            <td><strong>${escapeHtml(sub.name)}</strong></td>
            <td>
              <input type="number" min="1" class="bulk-total-input" value="${sub.total}" aria-label="${escapeHtml(sub.name)}の全問題数" />
            </td>
            <td>
              <input type="number" min="0" class="bulk-remain-input" value="${remain}" aria-label="${escapeHtml(sub.name)}の残り問題数" />
            </td>
            <td class="bulk-solved-cell">${sub.solved} 問</td>
          </tr>
        `;
      })
      .join("");

    openModal("bulkEditModal");
  }

  function handleBulkInputPreview(e) {
    const row = e.target.closest("tr[data-bulk-id]");
    if (!row) return;
    const total = Math.max(1, Number(row.querySelector(".bulk-total-input").value) || 1);
    const remain = Math.max(0, Number(row.querySelector(".bulk-remain-input").value) || 0);
    const solved = Math.max(0, total - remain);
    row.querySelector(".bulk-solved-cell").textContent = `${solved} 問`;
  }

  function submitBulkEdit(e) {
    e.preventDefault();
    const rows = document.querySelectorAll("#bulkEditTableBody tr[data-bulk-id]");
    rows.forEach((row) => {
      const id = row.dataset.bulkId;
      const sub = state.kokushi.subjects.find((s) => s.id === id);
      if (!sub) return;
      const total = clampInt(row.querySelector(".bulk-total-input").value, 1, 99999, sub.total);
      const remain = clampInt(row.querySelector(".bulk-remain-input").value, 0, total, 0);
      sub.total = total;
      sub.solved = Math.max(0, total - remain);
    });

    saveState();
    renderAll();
    closeModal("bulkEditModal");
    showToast("全科目の問題数・残り問題数を一括保存しました");
  }

  // ==================== JSON貼付による一括更新 ====================

  function findSubjectByName(rawName) {
    const trimmed = String(rawName || "").trim();
    if (!trimmed) return null;
    const compact = trimmed.replace(/\s+/g, "");

    let match = state.kokushi.subjects.find((s) => s.name.replace(/\s+/g, "") === compact);
    if (match) return match;

    const codeMatch = trimmed.match(/^([A-Za-z])[\s ]/);
    if (codeMatch) {
      const code = codeMatch[1].toUpperCase();
      match = state.kokushi.subjects.find((s) => s.id.toUpperCase() === code);
      if (match) return match;
    }

    const body = compact.replace(/^[A-Za-z]/, "");
    for (const sub of state.kokushi.subjects) {
      const subBody = sub.name.replace(/\s+/g, "").replace(/^[A-Za-z]/, "");
      if (subBody === body) return sub;
      const aliases = SUBJECT_ALIASES[sub.id] || [];
      if (aliases.some((a) => a.replace(/\s+/g, "") === body)) return sub;
    }
    return null;
  }

  function applyBulkJson() {
    const raw = document.getElementById("bulkJsonInput").value.trim();
    if (!raw) {
      showToast("JSONを貼り付けてください");
      return;
    }

    try {
      const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.subjects)
          ? parsed.subjects
          : null;
      if (!list) throw new Error("配列形式のJSONではありません");

      let updatedCount = 0;
      const unmatched = [];

      for (const item of list) {
        const sub = findSubjectByName(item.name || item.subject);
        if (!sub) {
          unmatched.push(item.name || item.subject || "(不明)");
          continue;
        }
        if (Number.isFinite(Number(item.total)) && Number(item.total) > 0) {
          sub.total = Math.round(Number(item.total));
        }
        if (Number.isFinite(Number(item.remaining)) && Number(item.remaining) >= 0) {
          const rem = Math.min(sub.total, Math.round(Number(item.remaining)));
          sub.solved = Math.max(0, sub.total - rem);
        } else if (Number.isFinite(Number(item.solved)) && Number(item.solved) >= 0) {
          sub.solved = Math.min(sub.total, Math.round(Number(item.solved)));
        }
        updatedCount++;
      }

      if (updatedCount === 0) {
        alert("一致する科目が見つかりませんでした。");
        return;
      }

      saveState();
      renderAll();
      closeModal("jsonImportModal");
      document.getElementById("bulkJsonInput").value = "";
      showToast(
        unmatched.length > 0
          ? `${updatedCount}科目を更新（未一致: ${unmatched.join(", ")}）`
          : `${updatedCount}科目を一括更新しました`
      );
    } catch (e) {
      alert("JSONの解析に失敗しました。\n詳細: " + e.message);
    }
  }

  // ==================== モーダル制御・個別編集 ====================

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  }

  function openQrModal() {
    const url = encodeStateForUrl(state);
    const qrContainer = document.getElementById("qrCodeContainer");
    qrContainer.innerHTML = "";
    document.getElementById("syncUrlInput").value = url;

    const length = url.length;
    document.getElementById("qrMetaInfo").textContent =
      `同期URL文字数: ${length}文字（${length < 1300 ? "読み取り良好" : "やや長め・URLコピー推奨"}）`;

    if (typeof QRCode !== "undefined") {
      try {
        new QRCode(qrContainer, {
          text: url,
          width: 220,
          height: 220,
          colorDark: "#0f172a",
          colorLight: "#ffffff",
          correctLevel: QRCode.CorrectLevel.L
        });
      } catch {
        qrContainer.innerHTML = `<p class="section-note">データ量がQR上限を超えました。下の「URLコピー」をご利用ください。</p>`;
      }
    }
    openModal("qrModal");
  }

  function openSubjectEditModal(subjectId = null) {
    const isNew = !subjectId;
    const sub = isNew
      ? { id: `custom_${Date.now()}`, name: "", total: 100, solved: 0, currentLap: 1, targetLaps: 1 }
      : state.kokushi.subjects.find((s) => s.id === subjectId);
    if (!sub) return;

    const remain = Math.max(0, sub.total - sub.solved);
    document.getElementById("editModalTitle").textContent = isNew ? "科目を追加" : `${sub.name} の詳細設定`;
    const form = document.getElementById("editModalForm");
    form.innerHTML = `
      <div class="form-group">
        <label>科目・臓器名</label>
        <input type="text" name="name" class="input" value="${escapeHtml(sub.name)}" required />
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>全問題数</label>
          <input type="number" name="total" min="1" class="input" value="${sub.total}" required />
        </div>
        <div class="form-group">
          <label>残り問題数</label>
          <input type="number" name="remaining" min="0" class="input" value="${remain}" required />
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>現在の周回数</label>
          <input type="number" name="currentLap" min="1" max="20" class="input" value="${sub.currentLap}" required />
        </div>
        <div class="form-group">
          <label>目標周回数</label>
          <input type="number" name="targetLaps" min="1" max="20" class="input" value="${sub.targetLaps}" required />
        </div>
      </div>
      <div class="modal-footer-inline">
        ${!isNew ? `<button type="button" class="btn btn-danger btn-sm" id="deleteSubjectInModalBtn" style="margin-right:auto;">削除</button>` : ""}
        <button type="button" class="btn btn-outline" data-close-modal="editModal">キャンセル</button>
        <button type="submit" class="btn btn-primary">保存</button>
      </div>
    `;

    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const total = clampInt(fd.get("total"), 1, 99999, 100);
      const remaining = clampInt(fd.get("remaining"), 0, total, 0);
      const updated = {
        id: sub.id,
        name: String(fd.get("name")).trim() || "無題科目",
        total,
        solved: Math.max(0, total - remaining),
        currentLap: clampInt(fd.get("currentLap"), 1, 20, 1),
        targetLaps: clampInt(fd.get("targetLaps"), 1, 20, 1)
      };

      if (isNew) {
        state.kokushi.subjects.push(updated);
      } else {
        const idx = state.kokushi.subjects.findIndex((s) => s.id === sub.id);
        if (idx >= 0) state.kokushi.subjects[idx] = updated;
      }
      saveState(true);
      renderAll();
      closeModal("editModal");
    };

    const delBtn = form.querySelector("#deleteSubjectInModalBtn");
    if (delBtn) {
      delBtn.onclick = () => {
        if (!window.confirm(`「${sub.name}」を削除しますか？`)) return;
        state.kokushi.subjects = state.kokushi.subjects.filter((s) => s.id !== sub.id);
        saveState(true);
        renderAll();
        closeModal("editModal");
      };
    }

    openModal("editModal");
  }

  function openMockEditModal(mockId = null) {
    const isNew = !mockId;
    const mock = isNew
      ? { id: `m_${Date.now()}`, name: "", date: "2027-06-01" }
      : state.kokushi.mockExams.find((m) => m.id === mockId);
    if (!mock) return;

    document.getElementById("editModalTitle").textContent = isNew ? "模試・予定を追加" : "模試を編集";
    const form = document.getElementById("editModalForm");
    form.innerHTML = `
      <div class="form-group">
        <label>模試名</label>
        <input type="text" name="name" class="input" value="${escapeHtml(mock.name)}" placeholder="例: 夏メック模試" required />
      </div>
      <div class="form-group">
        <label>実施日</label>
        <input type="date" name="date" class="input" value="${escapeHtml(mock.date)}" required />
      </div>
      <div class="modal-footer-inline">
        <button type="button" class="btn btn-outline" data-close-modal="editModal">キャンセル</button>
        <button type="submit" class="btn btn-primary">保存</button>
      </div>
    `;

    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const updated = {
        id: mock.id,
        name: String(fd.get("name")).trim() || "模試",
        date: String(fd.get("date"))
      };
      if (isNew) {
        state.kokushi.mockExams.push(updated);
      } else {
        const idx = state.kokushi.mockExams.findIndex((m) => m.id === mock.id);
        if (idx >= 0) state.kokushi.mockExams[idx] = updated;
      }
      saveState(true);
      renderMockExams();
      closeModal("editModal");
    };

    openModal("editModal");
  }

  function openLectureEditModal() {
    const lec = state.kokushi.lecture;
    document.getElementById("editModalTitle").textContent = "講座コマ数の設定";
    const form = document.getElementById("editModalForm");
    form.innerHTML = `
      <div class="form-group">
        <label>講座タイトル</label>
        <input type="text" name="title" class="input" value="${escapeHtml(lec.title)}" required />
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>視聴済コマ数</label>
          <input type="number" name="completed" min="0" class="input" value="${lec.completed}" required />
        </div>
        <div class="form-group">
          <label>総コマ数</label>
          <input type="number" name="total" min="1" class="input" value="${lec.total}" required />
        </div>
      </div>
      <div class="modal-footer-inline">
        <button type="button" class="btn btn-outline" data-close-modal="editModal">キャンセル</button>
        <button type="submit" class="btn btn-primary">保存</button>
      </div>
    `;

    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const total = clampInt(fd.get("total"), 1, 99999, 300);
      state.kokushi.lecture = {
        title: String(fd.get("title")).trim() || "動画講座",
        total,
        completed: clampInt(fd.get("completed"), 0, total, 0)
      };
      saveState(true);
      renderLecture();
      closeModal("editModal");
    };

    openModal("editModal");
  }

  // ==================== イベント初期化 ====================

  function bindEvents() {
    // タブ切替
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        document.querySelectorAll(".tab-btn").forEach((b) => {
          const active = b.dataset.tab === target;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        document.querySelectorAll(".tab-panel").forEach((p) => {
          p.classList.toggle("active", p.id === `tab-${target}`);
        });
      });
    });

    // 実施報告
    document.getElementById("openReportModalBtn").addEventListener("click", () => openReportModal());
    document.getElementById("openReportModalBtn2").addEventListener("click", () => openReportModal());
    document.getElementById("reportSubjectSelect").addEventListener("change", updateReportSubjectHint);
    document.getElementById("reportForm").addEventListener("submit", submitReport);

    document.querySelectorAll("[data-add-report-count]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById("reportCountInput");
        const cur = Number(input.value) || 0;
        input.value = String(cur + Number(btn.dataset.addReportCount));
      });
    });

    document.getElementById("fillRemainingBtn").addEventListener("click", () => {
      const id = document.getElementById("reportSubjectSelect").value;
      const sub = state.kokushi.subjects.find((s) => s.id === id);
      if (!sub) return;
      const remain = Math.max(0, sub.total - sub.solved);
      document.getElementById("reportCountInput").value = String(Math.max(1, remain));
    });

    // 一括初期設定
    document.getElementById("openBulkEditBtn").addEventListener("click", openBulkEditModal);
    document.getElementById("bulkEditTableBody").addEventListener("input", handleBulkInputPreview);
    document.getElementById("bulkEditForm").addEventListener("submit", submitBulkEdit);

    // JSON貼付
    document.getElementById("openJsonImportBtn").addEventListener("click", () => openModal("jsonImportModal"));
    document.getElementById("applyBulkJsonBtn").addEventListener("click", applyBulkJson);

    // 実施ログ取消
    document.getElementById("logList").addEventListener("click", (e) => {
      const logId = e.target.dataset.undoLog;
      if (logId) undoLog(logId);
    });

    // ヘッダー
    document.getElementById("openQrModalBtn").addEventListener("click", openQrModal);
    document.getElementById("openBackupModalBtn").addEventListener("click", () => openModal("backupModal"));
    document.getElementById("openSettingsModalBtn").addEventListener("click", () => {
      const t = state.kokushi.targets;
      document.getElementById("inputExamName").value = t.examName;
      document.getElementById("inputExamDate").value = t.examDate;
      document.getElementById("inputShortTitle").value = t.shortGoalTitle;
      document.getElementById("inputShortDate").value = t.shortGoalDate;
      openModal("settingsModal");
    });

    document.getElementById("settingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      state.kokushi.targets = {
        examName: document.getElementById("inputExamName").value.trim(),
        examDate: document.getElementById("inputExamDate").value,
        shortGoalTitle: document.getElementById("inputShortTitle").value.trim(),
        shortGoalDate: document.getElementById("inputShortDate").value
      };
      saveState(true);
      renderCountdownsAndSummary();
      closeModal("settingsModal");
    });

    // 模試
    document.getElementById("addMockBtn").addEventListener("click", () => openMockEditModal());
    document.getElementById("mockList").addEventListener("click", (e) => {
      const editId = e.target.dataset.editMock;
      const delId = e.target.dataset.deleteMock;
      if (editId) openMockEditModal(editId);
      if (delId && window.confirm("この模試日程を削除しますか？")) {
        state.kokushi.mockExams = state.kokushi.mockExams.filter((m) => m.id !== delId);
        saveState(true);
        renderMockExams();
      }
    });

    // 講座コマ数
    document.getElementById("editLectureBtn").addEventListener("click", openLectureEditModal);
    document.getElementById("lecturePlusBtn").addEventListener("click", () => {
      const lec = state.kokushi.lecture;
      if (lec.completed < lec.total) {
        lec.completed++;
        saveState();
        renderLecture();
      }
    });
    document.getElementById("lectureMinusBtn").addEventListener("click", () => {
      const lec = state.kokushi.lecture;
      if (lec.completed > 0) {
        lec.completed--;
        saveState();
        renderLecture();
      }
    });

    // 科目リスト
    document.getElementById("subjectSortSelect").addEventListener("change", (e) => {
      currentSort = e.target.value;
      renderSubjects();
    });
    document.getElementById("addSubjectBtn").addEventListener("click", () => openSubjectEditModal());

    const subjectList = document.getElementById("subjectList");
    subjectList.addEventListener("change", (e) => {
      const id = e.target.dataset.inlineRemain;
      if (!id) return;
      const sub = state.kokushi.subjects.find((s) => s.id === id);
      if (!sub) return;
      const remain = clampInt(e.target.value, 0, sub.total, Math.max(0, sub.total - sub.solved));
      sub.solved = Math.max(0, sub.total - remain);
      saveState();
      renderCountdownsAndSummary();
      renderSubjects();
    });

    subjectList.addEventListener("click", (e) => {
      const reportId = e.target.dataset.reportSubject;
      if (reportId) {
        openReportModal(reportId);
        return;
      }
      const editId = e.target.dataset.editSubject;
      if (editId) openSubjectEditModal(editId);
    });

    // QR同期URLコピー
    document.getElementById("copySyncUrlBtn").addEventListener("click", async () => {
      await copyText(document.getElementById("syncUrlInput").value);
      showToast("同期URLをコピーしました");
    });

    // JSONエクスポート / インポート / リセット
    document.getElementById("exportJsonBtn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kokushi-backup-${getLocalDateStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("JSONをダウンロードしました");
    });

    document.getElementById("importJsonFile").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state = normalizeState(JSON.parse(String(reader.result)));
          saveState();
          renderAll();
          closeModal("backupModal");
          showToast("バックアップから復元しました");
        } catch {
          alert("有効なJSONファイルではありません。");
        } finally {
          e.target.value = "";
        }
      };
      reader.readAsText(file);
    });

    document.getElementById("resetDataBtn").addEventListener("click", () => {
      if (!window.confirm("すべてのデータを初期状態（A〜Z 26科目）に戻します。よろしいですか？")) return;
      state = createDefaultState();
      saveState();
      renderAll();
      closeModal("backupModal");
      showToast("データを初期化しました");
    });

    // 拡張枠メモ
    let memoTimer = null;
    document.getElementById("otherMemoInput").addEventListener("input", (e) => {
      state.otherProjects.memo = e.target.value;
      clearTimeout(memoTimer);
      memoTimer = setTimeout(() => saveState(), 400);
    });

    // モーダル閉じる
    document.addEventListener("click", (e) => {
      const closeTarget = e.target.dataset?.closeModal;
      if (closeTarget) closeModal(closeTarget);
      if (e.target.classList?.contains("modal-backdrop")) {
        e.target.classList.remove("open");
        e.target.setAttribute("aria-hidden", "true");
      }
    });
  }

  // ==================== ユーティリティ ====================

  function clampInt(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
  }

  let toastTimer = null;
  function showToast(message) {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // ==================== 起動 ====================

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    renderAll();
    checkIncomingSyncUrl();
  });
})();
