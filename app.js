(() => {
  "use strict";

  const STORAGE_KEY = "kokushi_scheduler_v1";

  // QBオンライン「1周目問題のみ」A〜Z 全26科目（計2,430問）に完全一致
  const DEFAULT_SUBJECTS = [
    { id: "A", name: "A 消化管", total: 130, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "B", name: "B 肝・胆・膵", total: 110, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "C", name: "C 循環器", total: 144, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "D", name: "D 内分泌・代謝", total: 128, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "E", name: "E 腎・泌尿器", total: 107, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "F", name: "F 免疫・膠原病", total: 73, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "G", name: "G 血液", total: 99, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "H", name: "H 感染症", total: 106, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "I", name: "I 呼吸器", total: 115, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "J", name: "J 神経", total: 120, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "K", name: "K 中毒", total: 23, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "L", name: "L 救急", total: 69, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "M", name: "M 麻酔科", total: 26, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "N", name: "N 医学総論", total: 63, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "O", name: "O 小児科", total: 170, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "P", name: "P 産科", total: 82, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "Q", name: "Q 婦人科", total: 70, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "R", name: "R 眼科", total: 54, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "S", name: "S 耳鼻咽喉科", total: 57, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "T", name: "T 整形外科", total: 76, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "U", name: "U 精神科", total: 69, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "V", name: "V 皮膚科", total: 58, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "W", name: "W 泌尿器科", total: 32, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "X", name: "X 放射線科", total: 34, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "Y", name: "Y 公衆衛生", total: 149, blue: 0, red: 0, currentLap: 1, targetLaps: 1 },
    { id: "Z", name: "Z 必修", total: 266, blue: 0, red: 0, currentLap: 1, targetLaps: 1 }
  ];

  // アルファベット抜きの表記ゆれ対応（厳密一致用）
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
      version: 2,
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

  // ==================== 永続化・旧データ移行・URL同期 ====================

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
    const hasBlueRed = s.blue !== undefined || s.red !== undefined;
    let blue = hasBlueRed
      ? clampInt(s.blue, 0, total, 0)
      : clampInt(s.solved, 0, total, 0);
    let red = hasBlueRed ? clampInt(s.red, 0, total, 0) : 0;

    if (blue + red > total) {
      red = Math.max(0, total - blue);
    }

    return {
      id: s.id || `sub_${idx}`,
      name: String(s.name || `科目${idx + 1}`),
      total,
      blue,
      red,
      currentLap: clampInt(s.currentLap, 1, 99, 1),
      targetLaps: clampInt(s.targetLaps, 1, 99, 1)
    };
  }

  function normalizeState(input) {
    const base = createDefaultState();
    if (!input || typeof input !== "object") return base;
    const k = input.kokushi || {};
    return {
      version: 2,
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
        logs: Array.isArray(k.logs)
          ? k.logs.slice(0, 150).map((lg, i) => ({
              id: lg.id || `lg_${Date.now()}_${i}`,
              date: String(lg.date || getLocalDateStr()),
              timestamp: lg.timestamp || new Date().toISOString(),
              subjectId: String(lg.subjectId || ""),
              subjectName: String(lg.subjectName || "科目"),
              mode: lg.mode === "review" ? "review" : "new",
              blueDelta: clampInt(lg.blueDelta, -9999, 9999, 0),
              redDelta: clampInt(lg.redDelta, -9999, 9999, 0),
              note: String(lg.note || "")
            }))
          : []
      },
      otherProjects: {
        memo: typeof input.otherProjects?.memo === "string" ? input.otherProjects.memo : ""
      }
    };
  }

  function encodeStateForUrl(st) {
    const k = st.kokushi;
    const compact = {
      v: 2,
      t: [k.targets.examName, k.targets.examDate, k.targets.shortGoalTitle, k.targets.shortGoalDate],
      m: k.mockExams.map((x) => [x.name, x.date]),
      l: [k.lecture.title, k.lecture.completed, k.lecture.total],
      s: k.subjects.map((x) => [x.id, x.name, x.total, x.blue, x.red, x.currentLap, x.targetLaps]),
      g: k.logs.slice(0, 10).map((x) => [
        x.date,
        x.subjectId,
        x.subjectName,
        x.mode === "review" ? 1 : 0,
        x.blueDelta,
        x.redDelta,
        x.note
      ]),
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

    const isV2 = c.v >= 2;
    const subjects = (c.s || []).map((x) =>
      isV2
        ? { id: x[0], name: x[1], total: x[2], blue: x[3], red: x[4], currentLap: x[5], targetLaps: x[6] }
        : { id: x[0], name: x[1], total: x[2], solved: x[3], currentLap: x[4], targetLaps: x[5] }
    );
    const logs = (c.g || []).map((x, i) => ({
      id: `sync_lg_${Date.now()}_${i}`,
      date: x[0],
      timestamp: new Date().toISOString(),
      subjectId: x[1],
      subjectName: x[2],
      mode: x[3] === 1 ? "review" : "new",
      blueDelta: x[4],
      redDelta: x[5],
      note: x[6] || ""
    }));

    return normalizeState({
      version: 2,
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
    const blue = Math.min(total, Math.max(0, sub.blue));
    const red = Math.min(total - blue, Math.max(0, sub.red));
    const attempted = blue + red;
    const gray = Math.max(0, total - attempted);

    const targetTotal = total * Math.max(1, sub.targetLaps);
    const cumulativeAttempted = Math.min(
      targetTotal,
      (Math.max(1, sub.currentLap) - 1) * total + attempted
    );
    const remaining = Math.max(0, targetTotal - cumulativeAttempted);

    const bluePct = (blue / total) * 100;
    const redPct = (red / total) * 100;
    const attemptRate = (attempted / total) * 100;
    const accuracy = attempted > 0 ? (blue / attempted) * 100 : null;

    return {
      total,
      blue,
      red,
      gray,
      attempted,
      targetTotal,
      cumulativeAttempted,
      remaining,
      bluePct,
      redPct,
      attemptRate,
      accuracy
    };
  }

  function calcOverallStats() {
    let totalBlue = 0;
    let totalRed = 0;
    let totalGray = 0;
    let totalCurrentLap = 0;
    let targetTotal = 0;
    let cumulativeAttempted = 0;
    let remaining = 0;

    for (const sub of state.kokushi.subjects) {
      const p = calcSubjectProgress(sub);
      totalBlue += p.blue;
      totalRed += p.red;
      totalGray += p.gray;
      totalCurrentLap += p.total;
      targetTotal += p.targetTotal;
      cumulativeAttempted += p.cumulativeAttempted;
      remaining += p.remaining;
    }

    const totalAttempted = totalBlue + totalRed;
    const attemptRate = targetTotal > 0 ? (cumulativeAttempted / targetTotal) * 100 : 0;
    const accuracy = totalAttempted > 0 ? (totalBlue / totalAttempted) * 100 : null;

    return {
      totalBlue,
      totalRed,
      totalGray,
      totalCurrentLap,
      totalAttempted,
      targetTotal,
      cumulativeAttempted,
      remaining,
      attemptRate,
      accuracy
    };
  }

  function calcTodayReportedCount() {
    const today = getLocalDateStr();
    let count = 0;
    for (const lg of state.kokushi.logs) {
      if (lg.date !== today) continue;
      if (lg.mode === "new") {
        count += Math.max(0, lg.blueDelta) + Math.max(0, lg.redDelta);
      } else {
        count += Math.max(0, lg.blueDelta);
      }
    }
    return count;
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

    const dailyQuota = shortDays > 0 ? Math.ceil(stats.remaining / shortDays) : stats.remaining;
    document.getElementById("dailyQuota").textContent = dailyQuota.toLocaleString();
    document.getElementById("remainingTotalText").textContent =
      `未実施/目標残 ${stats.remaining.toLocaleString()} 問`;

    const todayDone = calcTodayReportedCount();
    const todayPct = dailyQuota > 0 ? Math.min(100, (todayDone / dailyQuota) * 100) : 100;
    document.getElementById("todayProgressLabel").textContent =
      `今日の実施報告: ${todayDone.toLocaleString()} / ${dailyQuota.toLocaleString()} 問`;
    document.getElementById("todayProgressPct").textContent = `${Math.round(todayPct)}%`;
    document.getElementById("todayProgressBar").style.width = `${todayPct}%`;

    document.getElementById("chartCenterPct").textContent = `${Math.round(stats.attemptRate)}%`;
    document.getElementById("totalBlueText").textContent = `${stats.totalBlue.toLocaleString()} 問`;
    document.getElementById("totalRedText").textContent = `${stats.totalRed.toLocaleString()} 問`;
    document.getElementById("totalGrayText").textContent = `${stats.totalGray.toLocaleString()} 問`;
    document.getElementById("overallAttemptRateText").textContent = `${stats.attemptRate.toFixed(1)}%`;
    document.getElementById("overallAccuracyText").textContent =
      stats.accuracy !== null ? `${stats.accuracy.toFixed(1)}%` : "--%";
    document.getElementById("totalTargetText").textContent = `${stats.targetTotal.toLocaleString()} 問`;

    renderOverallChart(stats.totalBlue, stats.totalRed, stats.totalGray);
  }

  function renderOverallChart(blue, red, gray) {
    const ctx = document.getElementById("overallChart");
    if (!ctx || typeof Chart === "undefined") return;

    const dataValues = blue === 0 && red === 0 && gray === 0 ? [0, 0, 1] : [blue, red, gray];
    if (overallChart) {
      overallChart.data.datasets[0].data = dataValues;
      overallChart.update();
      return;
    }

    overallChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["青（正解）", "赤（不正解）", "灰（未実施）"],
        datasets: [
          {
            data: dataValues,
            backgroundColor: ["#2563eb", "#ef4444", "#e2e8f0"],
            borderWidth: 0
          }
        ]
      },
      options: {
        cutout: "72%",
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

    if (currentSort === "rateAsc") {
      items.sort((a, b) => a.p.attemptRate - b.p.attemptRate);
    } else if (currentSort === "rateDesc") {
      items.sort((a, b) => b.p.attemptRate - a.p.attemptRate);
    } else if (currentSort === "redDesc") {
      items.sort((a, b) => b.p.red - a.p.red);
    } else if (currentSort === "remainDesc") {
      items.sort((a, b) => b.p.gray - a.p.gray);
    }

    container.innerHTML = items
      .map(({ sub, p }) => {
        const accLabel = p.accuracy !== null ? `正答 ${p.accuracy.toFixed(0)}%` : "未着手";
        return `
          <div class="subject-row" data-subject-id="${escapeHtml(sub.id)}">
            <div class="subject-top">
              <div class="subject-name-wrap">
                <span class="subject-name">${escapeHtml(sub.name)}</span>
                <span class="lap-pill">${sub.currentLap}周目 / 目標${sub.targetLaps}周</span>
                <span class="lap-pill">${accLabel}</span>
              </div>
              <div class="subject-numbers">
                <span class="chip-blue">青 ${p.blue}</span>
                <span class="chip-red">赤 ${p.red}</span>
                <span class="chip-gray">灰 ${p.gray} / 全${p.total}</span>
                <span class="subject-pct">${p.attemptRate.toFixed(0)}%</span>
              </div>
            </div>

            <div class="progress-track" title="青: ${p.blue}問 / 赤: ${p.red}問 / 灰: ${p.gray}問">
              <div class="progress-fill fill-blue" style="width: ${p.bluePct.toFixed(2)}%"></div>
              <div class="progress-fill fill-red" style="width: ${p.redPct.toFixed(2)}%"></div>
            </div>

            <div class="subject-controls">
              <div class="inline-edit-group">
                <label class="inline-field text-blue">
                  青
                  <input
                    type="number"
                    min="0"
                    max="${p.total}"
                    value="${p.blue}"
                    class="inline-num-input"
                    data-inline-color="blue"
                    data-subject-id="${escapeHtml(sub.id)}"
                    aria-label="${escapeHtml(sub.name)}の青（正解）数"
                  />
                </label>
                <label class="inline-field text-red">
                  赤
                  <input
                    type="number"
                    min="0"
                    max="${p.total}"
                    value="${p.red}"
                    class="inline-num-input"
                    data-inline-color="red"
                    data-subject-id="${escapeHtml(sub.id)}"
                    aria-label="${escapeHtml(sub.name)}の赤（不正解）数"
                  />
                </label>
              </div>
              <div class="subject-actions">
                <button class="btn btn-accent btn-xs" data-report-subject="${escapeHtml(sub.id)}" type="button">+ 報告</button>
                <button class="btn btn-outline btn-xs" data-edit-subject="${escapeHtml(sub.id)}" type="button">詳細編集</button>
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
      .map((lg) => {
        const isReview = lg.mode === "review";
        const badge = isReview
          ? `<span class="badge-mode-review">復習クリア</span>`
          : `<span class="badge-mode-new">新規演習</span>`;
        const summary = isReview
          ? `赤→青 <strong class="text-blue">+${lg.blueDelta}問</strong>`
          : `<span class="text-blue">青 +${lg.blueDelta}</span> / <span class="text-red">赤 +${lg.redDelta}</span>`;
        return `
          <div class="log-item">
            <div class="log-main">
              <div class="log-head">
                <span class="log-date">${escapeHtml(lg.date)}</span>
                ${badge}
                <strong>${escapeHtml(lg.subjectName)}</strong>
                <span>${summary}</span>
              </div>
              ${lg.note ? `<div class="log-note">${escapeHtml(lg.note)}</div>` : ""}
            </div>
            <button class="btn btn-outline btn-xs" data-undo-log="${escapeHtml(lg.id)}" type="button">取消</button>
          </div>
        `;
      })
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
      .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`)
      .join("");

    if (preselectSubjectId) {
      select.value = preselectSubjectId;
    }

    document.querySelector('input[name="reportMode"][value="new"]').checked = true;
    toggleReportModeUI("new");
    document.getElementById("reportNewBlue").value = "0";
    document.getElementById("reportNewRed").value = "0";
    document.getElementById("reportReviewCleared").value = "0";
    document.getElementById("reportNote").value = "";
    updateReportSubjectHint();
    openModal("reportModal");
  }

  function toggleReportModeUI(mode) {
    document.getElementById("reportModeNewFields").style.display = mode === "new" ? "grid" : "none";
    document.getElementById("reportModeReviewFields").style.display = mode === "review" ? "block" : "none";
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
    hint.textContent = `現在: 青 ${p.blue}問 ／ 赤 ${p.red}問 ／ 灰（未実施）${p.gray}問（全${p.total}問）`;
  }

  function submitReport(e) {
    e.preventDefault();
    const subjectId = document.getElementById("reportSubjectSelect").value;
    const sub = state.kokushi.subjects.find((s) => s.id === subjectId);
    if (!sub) return;

    const mode = document.querySelector('input[name="reportMode"]:checked')?.value || "new";
    const note = document.getElementById("reportNote").value.trim();

    let blueDelta = 0;
    let redDelta = 0;

    if (mode === "new") {
      const addBlue = clampInt(document.getElementById("reportNewBlue").value, 0, 9999, 0);
      const addRed = clampInt(document.getElementById("reportNewRed").value, 0, 9999, 0);
      if (addBlue + addRed === 0) {
        showToast("1問以上を入力してください");
        return;
      }
      const prevBlue = sub.blue;
      const prevRed = sub.red;
      sub.blue = Math.min(sub.total, sub.blue + addBlue);
      sub.red = Math.min(sub.total - sub.blue, sub.red + addRed);
      blueDelta = sub.blue - prevBlue;
      redDelta = sub.red - prevRed;
    } else {
      const cleared = clampInt(document.getElementById("reportReviewCleared").value, 0, 9999, 0);
      if (cleared === 0) {
        showToast("1問以上を入力してください");
        return;
      }
      const actualCleared = Math.min(sub.red, cleared);
      if (actualCleared === 0) {
        showToast("この科目には復習対象の赤問題がありません");
        return;
      }
      sub.red -= actualCleared;
      sub.blue = Math.min(sub.total - sub.red, sub.blue + actualCleared);
      blueDelta = actualCleared;
      redDelta = -actualCleared;
    }

    state.kokushi.logs.unshift({
      id: `lg_${Date.now()}`,
      date: getLocalDateStr(),
      timestamp: new Date().toISOString(),
      subjectId: sub.id,
      subjectName: sub.name,
      mode,
      blueDelta,
      redDelta,
      note
    });
    if (state.kokushi.logs.length > 150) {
      state.kokushi.logs = state.kokushi.logs.slice(0, 150);
    }

    saveState();
    renderAll();
    closeModal("reportModal");
    showToast(`${sub.name} の実施報告を反映しました`);
  }

  function undoLog(logId) {
    const idx = state.kokushi.logs.findIndex((l) => l.id === logId);
    if (idx < 0) return;
    const lg = state.kokushi.logs[idx];
    if (!window.confirm(`「${lg.subjectName}」の報告を取り消し、科目数値も元に戻しますか？`)) {
      return;
    }
    const sub = state.kokushi.subjects.find((s) => s.id === lg.subjectId);
    if (sub) {
      sub.blue = clampInt(sub.blue - lg.blueDelta, 0, sub.total, sub.blue);
      sub.red = clampInt(sub.red - lg.redDelta, 0, sub.total - sub.blue, sub.red);
    }
    state.kokushi.logs.splice(idx, 1);
    saveState();
    renderAll();
    showToast("報告を取り消しました");
  }

  // ==================== mediLink JSON一括取込（A〜Z 26科目・青赤灰対応） ====================

  function getGeminiExtractionPrompt() {
    const names = state.kokushi.subjects.map((s) => s.name).join("、");
    return [
      "添付したmediLink（QBオンライン）の進捗画面スクリーンショット（複数枚）から、科目ごとの「青（〇 正解）」「赤（× 不正解）」「灰（- 未実施）」「総問題数（青+赤+灰）」を読み取り、JSON配列形式のみを出力してください（余計な説明文は不要です）。",
      "",
      "※スクリーンショットは複数枚にわたっています。スクロールで重複している科目は1つにまとめて出力してください。",
      "※科目名はスクリーンショット上の表記（A 消化管 などアルファベット付き）をそのまま出力してください。",
      `対象科目名リスト: ${names}`,
      "",
      "出力フォーマット例:",
      "[",
      '  {"name": "A 消化管", "blue": 116, "red": 14, "gray": 0, "total": 130},',
      '  {"name": "B 肝・胆・膵", "blue": 100, "red": 10, "gray": 0, "total": 110}',
      "]"
    ].join("\n");
  }

  function findSubjectByName(rawName) {
    const trimmed = String(rawName || "").trim();
    if (!trimmed) return null;
    const compact = trimmed.replace(/\s+/g, "");

    // 1. 完全一致
    let match = state.kokushi.subjects.find((s) => s.name.replace(/\s+/g, "") === compact);
    if (match) return match;

    // 2. 先頭アルファベット記号 (A〜Z) での厳密一致（E 腎・泌尿器 と W 泌尿器科 の衝突を防止）
    const codeMatch = trimmed.match(/^([A-Za-z])[\s ]/);
    if (codeMatch) {
      const code = codeMatch[1].toUpperCase();
      match = state.kokushi.subjects.find((s) => s.id.toUpperCase() === code);
      if (match) return match;
    }

    // 3. 先頭アルファベットを除いた科目名での厳密一致・エイリアス一致
    const body = compact.replace(/^[A-Za-z]/, "");
    for (const sub of state.kokushi.subjects) {
      const subBody = sub.name.replace(/\s+/g, "").replace(/^[A-Za-z]/, "");
      if (subBody === body) return sub;
      const aliases = SUBJECT_ALIASES[sub.id] || [];
      if (aliases.some((a) => a.replace(/\s+/g, "") === body)) {
        return sub;
      }
    }

    return null;
  }

  function applyMedilinkJson() {
    const raw = document.getElementById("medilinkJsonInput").value.trim();
    const updateTotal = document.getElementById("updateTotalCheckbox").checked;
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

        const hasBlue = Number.isFinite(Number(item.blue));
        const hasRed = Number.isFinite(Number(item.red));
        const hasGray = Number.isFinite(Number(item.gray));
        const hasTotal = Number.isFinite(Number(item.total)) && Number(item.total) > 0;
        const hasSolved = Number.isFinite(Number(item.solved));

        if (updateTotal) {
          if (hasTotal) {
            sub.total = Math.round(Number(item.total));
          } else if (hasBlue && hasRed && hasGray) {
            const sum = Math.round(Number(item.blue) + Number(item.red) + Number(item.gray));
            if (sum > 0) sub.total = sum;
          }
        }

        if (hasBlue || hasRed) {
          const newBlue = hasBlue ? Math.max(0, Math.round(Number(item.blue))) : sub.blue;
          const newRed = hasRed ? Math.max(0, Math.round(Number(item.red))) : sub.red;
          sub.blue = Math.min(sub.total, newBlue);
          sub.red = Math.min(sub.total - sub.blue, newRed);
        } else if (hasSolved) {
          sub.blue = Math.min(sub.total, Math.max(0, Math.round(Number(item.solved))));
          sub.red = Math.min(sub.total - sub.blue, sub.red);
        }

        if (Number.isFinite(Number(item.currentLap)) && Number(item.currentLap) >= 1) {
          sub.currentLap = Math.round(Number(item.currentLap));
        }
        updatedCount++;
      }

      if (updatedCount === 0) {
        alert("一致する科目が見つかりませんでした。旧15科目データが残っている場合は「JSON → データを初期化」で26科目に切り替えてから再度お試しください。");
        return;
      }

      saveState();
      renderAll();
      closeModal("medilinkModal");
      document.getElementById("medilinkJsonInput").value = "";

      const msg =
        unmatched.length > 0
          ? `${updatedCount}科目を更新（未一致: ${unmatched.join(", ")}）`
          : `${updatedCount}科目の青・赤・総数を一括更新しました`;
      showToast(msg);
    } catch (e) {
      alert("JSONの解析に失敗しました。\n詳細: " + e.message);
    }
  }

  // ==================== モーダル制御・汎用フォーム ====================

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
      ? { id: `custom_${Date.now()}`, name: "", total: 200, blue: 0, red: 0, currentLap: 1, targetLaps: 1 }
      : state.kokushi.subjects.find((s) => s.id === subjectId);
    if (!sub) return;

    document.getElementById("editModalTitle").textContent = isNew ? "科目を追加" : `${sub.name} を編集`;
    const form = document.getElementById("editModalForm");
    form.innerHTML = `
      <div class="form-group">
        <label>科目・臓器名</label>
        <input type="text" name="name" class="input" value="${escapeHtml(sub.name)}" required />
      </div>
      <div class="form-group">
        <label>総問題数</label>
        <input type="number" name="total" min="1" class="input" value="${sub.total}" required />
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label class="text-blue">青（正解）</label>
          <input type="number" name="blue" min="0" class="input" value="${sub.blue}" required />
        </div>
        <div class="form-group">
          <label class="text-red">赤（不正解）</label>
          <input type="number" name="red" min="0" class="input" value="${sub.red}" required />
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
      const blue = clampInt(fd.get("blue"), 0, total, 0);
      const red = clampInt(fd.get("red"), 0, total - blue, 0);
      const updated = {
        id: sub.id,
        name: String(fd.get("name")).trim() || "無題科目",
        total,
        blue,
        red,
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

    document.getElementById("openReportModalBtn").addEventListener("click", () => openReportModal());
    document.getElementById("openReportModalBtn2").addEventListener("click", () => openReportModal());
    document.getElementById("reportSubjectSelect").addEventListener("change", updateReportSubjectHint);
    document.querySelectorAll('input[name="reportMode"]').forEach((radio) => {
      radio.addEventListener("change", (e) => toggleReportModeUI(e.target.value));
    });
    document.getElementById("reportForm").addEventListener("submit", submitReport);

    document.getElementById("logList").addEventListener("click", (e) => {
      const logId = e.target.dataset.undoLog;
      if (logId) undoLog(logId);
    });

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

    document.getElementById("subjectSortSelect").addEventListener("change", (e) => {
      currentSort = e.target.value;
      renderSubjects();
    });
    document.getElementById("addSubjectBtn").addEventListener("click", () => openSubjectEditModal());

    const subjectList = document.getElementById("subjectList");
    subjectList.addEventListener("change", (e) => {
      const color = e.target.dataset.inlineColor;
      const id = e.target.dataset.subjectId;
      if (!color || !id) return;
      const sub = state.kokushi.subjects.find((s) => s.id === id);
      if (!sub) return;

      if (color === "blue") {
        sub.blue = clampInt(e.target.value, 0, sub.total, sub.blue);
        if (sub.blue + sub.red > sub.total) sub.red = Math.max(0, sub.total - sub.blue);
      } else if (color === "red") {
        sub.red = clampInt(e.target.value, 0, sub.total, sub.red);
        if (sub.blue + sub.red > sub.total) sub.blue = Math.max(0, sub.total - sub.red);
      }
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

    document.getElementById("openMedilinkModalBtn").addEventListener("click", () => openModal("medilinkModal"));
    document.getElementById("copyGeminiPromptBtn").addEventListener("click", async () => {
      await copyText(getGeminiExtractionPrompt());
      showToast("Gemini用プロンプト（A〜Z・複数枚対応）をコピーしました");
    });
    document.getElementById("applyMedilinkJsonBtn").addEventListener("click", applyMedilinkJson);

    document.getElementById("copySyncUrlBtn").addEventListener("click", async () => {
      await copyText(document.getElementById("syncUrlInput").value);
      showToast("同期URLをコピーしました");
    });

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
      showToast("A〜Z 26科目で初期化しました");
    });

    let memoTimer = null;
    document.getElementById("otherMemoInput").addEventListener("input", (e) => {
      state.otherProjects.memo = e.target.value;
      clearTimeout(memoTimer);
      memoTimer = setTimeout(() => saveState(), 400);
    });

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
