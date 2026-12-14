(() => {
  "use strict";

  const STORAGE_KEY = "kokushi_scheduler_v1";

  // 初期データ（問題数は標準的な仮値。ユーザーが画面またはJSON取込で変更可能）
  const DEFAULT_SUBJECTS = [
    { id: "cardio", name: "循環器", total: 480, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "gi", name: "消化器", total: 680, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "resp", name: "呼吸器", total: 450, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "renal", name: "腎・泌尿器", total: 360, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "endo", name: "内分泌・代謝", total: 380, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "heme", name: "血液", total: 320, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "immune", name: "免疫・膠原病", total: 260, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "infect", name: "感染症", total: 260, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "neuro", name: "神経", total: 420, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "psych", name: "精神", total: 250, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "peds", name: "小児", total: 420, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "obgyn", name: "産婦", total: 460, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "minor", name: "マイナー科目", total: 850, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "pubhealth", name: "公衆衛生", total: 550, solved: 0, currentLap: 1, targetLaps: 1 },
    { id: "essential", name: "必修", total: 750, solved: 0, currentLap: 1, targetLaps: 1 }
  ];

  // mediLinkの表記ゆれ吸収用エイリアス
  const SUBJECT_ALIASES = {
    cardio: ["循環器", "循環"],
    gi: ["消化器", "消化管", "肝胆膵", "消化器・肝胆膵"],
    resp: ["呼吸器", "呼吸"],
    renal: ["腎・泌尿器", "腎臓", "泌尿器", "腎泌尿器"],
    endo: ["内分泌・代謝", "内分泌", "代謝", "内分泌代謝"],
    heme: ["血液", "血液内科"],
    immune: ["免疫・膠原病", "膠原病", "免疫", "アレルギー"],
    infect: ["感染症", "感染"],
    neuro: ["神経", "脳神経", "神経内科"],
    psych: ["精神", "精神科"],
    peds: ["小児", "小児科"],
    obgyn: ["産婦", "産婦人科", "産科", "婦人科", "産科・婦人科"],
    minor: ["マイナー", "マイナー科目", "眼科", "耳鼻科", "整形", "皮膚", "救急", "麻酔"],
    pubhealth: ["公衆衛生"],
    essential: ["必修", "必修問題"]
  };

  function createDefaultState() {
    return {
      version: 1,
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
        subjects: DEFAULT_SUBJECTS.map((s) => ({ ...s }))
      },
      otherProjects: {
        memo: ""
      }
    };
  }

  let state = loadState();
  let overallChart = null;
  let currentSort = "default";

  // ==================== 永続化・URL同期 ====================

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return normalizeState(parsed);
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

  function normalizeState(input) {
    const base = createDefaultState();
    if (!input || typeof input !== "object") return base;
    const k = input.kokushi || {};
    return {
      version: 1,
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
        subjects: Array.isArray(k.subjects) && k.subjects.length > 0
          ? k.subjects.map((s, i) => ({
              id: s.id || `sub_${i}`,
              name: String(s.name || `科目${i + 1}`),
              total: clampInt(s.total, 1, 99999, 100),
              solved: clampInt(s.solved, 0, 99999, 0),
              currentLap: clampInt(s.currentLap, 1, 99, 1),
              targetLaps: clampInt(s.targetLaps, 1, 99, 1)
            }))
          : base.kokushi.subjects
      },
      otherProjects: {
        memo: typeof input.otherProjects?.memo === "string" ? input.otherProjects.memo : ""
      }
    };
  }

  // QRコード容量を抑えるためのミニファイ変換（キーを短縮してLZString圧縮）
  function encodeStateForUrl(st) {
    const k = st.kokushi;
    const compact = {
      v: 1,
      t: [k.targets.examName, k.targets.examDate, k.targets.shortGoalTitle, k.targets.shortGoalDate],
      m: k.mockExams.map((x) => [x.name, x.date]),
      l: [k.lecture.title, k.lecture.completed, k.lecture.total],
      s: k.subjects.map((x) => [x.id, x.name, x.total, x.solved, x.currentLap, x.targetLaps]),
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
    return normalizeState({
      version: 1,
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
        subjects: (c.s || []).map((x) => ({
          id: x[0],
          name: x[1],
          total: x[2],
          solved: x[3],
          currentLap: x[4],
          targetLaps: x[5]
        }))
      },
      otherProjects: { memo: c.o || "" }
    });
  }

  function checkIncomingSyncUrl() {
    const hash = window.location.hash || "";
    const query = new URLSearchParams(window.location.search).get("sync");
    let payload = null;
    if (hash.startsWith("#sync=")) {
      payload = hash.slice(6);
    } else if (query) {
      payload = query;
    }
    if (!payload) return;

    try {
      const incoming = decodeStateFromSyncParam(payload);
      const ok = window.confirm(
        "QRコード/共有URLから進捗データを受信しました。\n現在のこの端末のデータに上書きして取り込みますか？"
      );
      if (ok) {
        state = incoming;
        saveState();
        renderAll();
        showToast("同期データを取り込みました");
      }
    } catch (e) {
      alert("同期URLの読み込みに失敗しました: " + e.message);
    } finally {
      // URLの同期パラメータを消去して再読込時の誤上書きを防ぐ
      window.history.replaceState(null, "", window.location.pathname);
    }
  }

  // ==================== 計算ロジック ====================

  function calcDaysLeft(dateStr) {
    if (!dateStr) return 0;
    const [y, m, d] = dateStr.split("-").map(Number);
    if (!y || !m || !d) return 0;
    const target = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffMs = target.getTime() - today.getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }

  function calcSubjectProgress(sub) {
    const total = Math.max(1, sub.total);
    const solvedInLap = Math.min(sub.solved, total);
    const targetTotal = total * Math.max(1, sub.targetLaps);
    const cumulativeSolved = Math.min(targetTotal, (Math.max(1, sub.currentLap) - 1) * total + solvedInLap);
    const remaining = Math.max(0, targetTotal - cumulativeSolved);
    const rate = targetTotal > 0 ? (cumulativeSolved / targetTotal) * 100 : 0;
    return { targetTotal, cumulativeSolved, remaining, rate };
  }

  function calcOverallStats() {
    let targetTotal = 0;
    let cumulativeSolved = 0;
    let remaining = 0;
    for (const sub of state.kokushi.subjects) {
      const p = calcSubjectProgress(sub);
      targetTotal += p.targetTotal;
      cumulativeSolved += p.cumulativeSolved;
      remaining += p.remaining;
    }
    const rate = targetTotal > 0 ? (cumulativeSolved / targetTotal) * 100 : 0;
    return { targetTotal, cumulativeSolved, remaining, rate };
  }

  // ==================== 描画 ====================

  function renderAll() {
    renderLastUpdated();
    renderCountdownsAndSummary();
    renderMockExams();
    renderLecture();
    renderSubjects();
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
    document.getElementById("examDaysLeft").textContent = examDays >= 0 ? examDays : `超過 ${Math.abs(examDays)}`;
    document.getElementById("examDateText").textContent = targets.examDate;

    document.getElementById("shortGoalLabel").textContent = targets.shortGoalTitle;
    document.getElementById("shortDaysLeft").textContent = shortDays >= 0 ? shortDays : 0;
    document.getElementById("shortDateText").textContent = targets.shortGoalDate;

    const dailyQuota = shortDays > 0 ? Math.ceil(stats.remaining / shortDays) : stats.remaining;
    document.getElementById("dailyQuota").textContent = dailyQuota.toLocaleString();
    document.getElementById("remainingTotalText").textContent = `残り ${stats.remaining.toLocaleString()} 問`;

    // サマリー数値
    const rateRounded = stats.rate.toFixed(1);
    document.getElementById("overallRateBadge").textContent = `${rateRounded}%`;
    document.getElementById("chartCenterPct").textContent = `${Math.round(stats.rate)}%`;
    document.getElementById("totalSolvedText").textContent = `${stats.cumulativeSolved.toLocaleString()} 問`;
    document.getElementById("totalTargetText").textContent = `${stats.targetTotal.toLocaleString()} 問`;
    document.getElementById("totalRemainText").textContent = `${stats.remaining.toLocaleString()} 問`;

    renderOverallChart(stats.cumulativeSolved, stats.remaining);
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
        labels: ["演習済", "未達成"],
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
              <button class="icon-btn" data-edit-mock="${escapeHtml(m.id)}" title="編集" type="button">編集</button>
              <button class="icon-btn" data-delete-mock="${escapeHtml(m.id)}" title="削除" type="button">✕</button>
            </div>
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

  function renderSubjects() {
    const container = document.getElementById("subjectList");
    const items = state.kokushi.subjects.map((sub) => ({
      sub,
      progress: calcSubjectProgress(sub)
    }));

    if (currentSort === "rateAsc") {
      items.sort((a, b) => a.progress.rate - b.progress.rate);
    } else if (currentSort === "rateDesc") {
      items.sort((a, b) => b.progress.rate - a.progress.rate);
    } else if (currentSort === "remainDesc") {
      items.sort((a, b) => b.progress.remaining - a.progress.remaining);
    }

    container.innerHTML = items
      .map(({ sub, progress }) => {
        const barClass = progress.rate >= 100 ? "done" : progress.rate < 25 ? "low" : "";
        return `
          <div class="subject-row" data-subject-id="${escapeHtml(sub.id)}">
            <div class="subject-top">
              <div class="subject-name-wrap">
                <span class="subject-name">${escapeHtml(sub.name)}</span>
                <span class="lap-pill">${sub.currentLap}周目 / 目標${sub.targetLaps}周</span>
              </div>
              <div class="subject-numbers">
                <span>${sub.solved} / ${sub.total}問</span>
                <span class="subject-pct">${progress.rate.toFixed(0)}%</span>
              </div>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${barClass}" style="width: ${Math.min(100, progress.rate)}%"></div>
            </div>
            <div class="subject-controls">
              <div class="inline-edit-group">
                <label>演習済:</label>
                <input
                  type="number"
                  min="0"
                  max="${sub.total}"
                  value="${sub.solved}"
                  class="inline-num-input"
                  data-inline-solved="${escapeHtml(sub.id)}"
                  aria-label="${escapeHtml(sub.name)}の演習済問題数"
                />
                <span>/ ${sub.total}</span>
                <button class="btn btn-outline btn-xs" data-quick-add="${escapeHtml(sub.id)}" data-delta="10" type="button">+10</button>
              </div>
              <div class="subject-actions">
                <button class="btn btn-outline btn-xs" data-edit-subject="${escapeHtml(sub.id)}" type="button">詳細編集</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // ==================== mediLink JSON一括取込 ====================

  function getGeminiExtractionPrompt() {
    const names = state.kokushi.subjects.map((s) => s.name).join("、");
    return [
      "添付したmediLink（QBオンライン）の進捗画面スクリーンショットから、科目ごとの「演習済（正解済）問題数」と「総問題数」を読み取り、以下のJSON配列形式のみを出力してください（説明文やコードブロック以外の余計な文章は不要です）。",
      "",
      `対象科目名リスト: ${names}`,
      "※画像に存在しない科目は出力から省略して構いません。科目名はできるだけ上記リストに合わせてください。",
      "",
      "出力フォーマット例:",
      "[",
      '  {"name": "循環器", "solved": 210, "total": 480},',
      '  {"name": "消化器", "solved": 320, "total": 680}',
      "]"
    ].join("\n");
  }

  function findSubjectByName(rawName) {
    const normalized = String(rawName || "").trim().replace(/\s+/g, "");
    if (!normalized) return null;

    // 1. 完全一致
    let match = state.kokushi.subjects.find((s) => s.name.replace(/\s+/g, "") === normalized);
    if (match) return match;

    // 2. エイリアス一致
    for (const sub of state.kokushi.subjects) {
      const aliases = SUBJECT_ALIASES[sub.id] || [];
      if (aliases.some((a) => normalized.includes(a) || a.includes(normalized))) {
        return sub;
      }
    }

    // 3. 部分一致
    return state.kokushi.subjects.find(
      (s) => normalized.includes(s.name) || s.name.includes(normalized)
    );
  }

  function applyMedilinkJson() {
    const raw = document.getElementById("medilinkJsonInput").value.trim();
    const updateTotal = document.getElementById("updateTotalCheckbox").checked;
    if (!raw) {
      showToast("JSONを貼り付けてください");
      return;
    }

    try {
      // マークダウンの ```json ... ``` 囲みがあっても自動で除去
      const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.subjects) ? parsed.subjects : null;
      if (!list) throw new Error("配列形式のJSONではありません");

      let updatedCount = 0;
      const unmatched = [];

      for (const item of list) {
        const sub = findSubjectByName(item.name || item.subject);
        if (!sub) {
          unmatched.push(item.name || item.subject || "(不明)");
          continue;
        }
        if (updateTotal && Number.isFinite(Number(item.total)) && Number(item.total) > 0) {
          sub.total = Math.round(Number(item.total));
        }
        if (Number.isFinite(Number(item.solved)) && Number(item.solved) >= 0) {
          sub.solved = Math.min(sub.total, Math.round(Number(item.solved)));
        }
        if (Number.isFinite(Number(item.currentLap)) && Number(item.currentLap) >= 1) {
          sub.currentLap = Math.round(Number(item.currentLap));
        }
        updatedCount++;
      }

      if (updatedCount === 0) {
        alert("一致する科目が見つかりませんでした。科目名を確認してください。");
        return;
      }

      saveState();
      renderAll();
      closeModal("medilinkModal");
      document.getElementById("medilinkJsonInput").value = "";

      const msg =
        unmatched.length > 0
          ? `${updatedCount}科目を更新（未一致: ${unmatched.join(", ")}）`
          : `${updatedCount}科目の進捗を一括更新しました`;
      showToast(msg);
    } catch (e) {
      alert("JSONの解析に失敗しました。\nフォーマットを確認してください。\n詳細: " + e.message);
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
      `同期URL文字数: ${length}文字（${length < 1200 ? "読み取り良好" : "やや長め・URLコピー推奨"}）`;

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
      ? { id: `custom_${Date.now()}`, name: "", total: 200, solved: 0, currentLap: 1, targetLaps: 1 }
      : state.kokushi.subjects.find((s) => s.id === subjectId);
    if (!sub) return;

    document.getElementById("editModalTitle").textContent = isNew ? "科目を追加" : `${sub.name} を編集`;
    const form = document.getElementById("editModalForm");
    form.innerHTML = `
      <div class="form-group">
        <label>科目・臓器名</label>
        <input type="text" name="name" class="input" value="${escapeHtml(sub.name)}" required />
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>総問題数</label>
          <input type="number" name="total" min="1" class="input" value="${sub.total}" required />
        </div>
        <div class="form-group">
          <label>現在の演習済数</label>
          <input type="number" name="solved" min="0" class="input" value="${sub.solved}" required />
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
      const updated = {
        id: sub.id,
        name: String(fd.get("name")).trim() || "無題科目",
        total,
        solved: clampInt(fd.get("solved"), 0, total, 0),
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

    // ヘッダーボタン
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

    // 目標設定フォーム保存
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

    // 模試イベント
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

    // 講座コマ数イベント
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

    // 科目リスト（並び替え・追加・インライン更新・+10・詳細編集）
    document.getElementById("subjectSortSelect").addEventListener("change", (e) => {
      currentSort = e.target.value;
      renderSubjects();
    });
    document.getElementById("addSubjectBtn").addEventListener("click", () => openSubjectEditModal());

    const subjectList = document.getElementById("subjectList");
    subjectList.addEventListener("change", (e) => {
      const id = e.target.dataset.inlineSolved;
      if (!id) return;
      const sub = state.kokushi.subjects.find((s) => s.id === id);
      if (!sub) return;
      sub.solved = clampInt(e.target.value, 0, sub.total, sub.solved);
      saveState();
      renderCountdownsAndSummary();
      renderSubjects();
    });

    subjectList.addEventListener("click", (e) => {
      const quickId = e.target.dataset.quickAdd;
      if (quickId) {
        const sub = state.kokushi.subjects.find((s) => s.id === quickId);
        if (!sub) return;
        const delta = Number(e.target.dataset.delta || 10);
        sub.solved = clampInt(sub.solved + delta, 0, sub.total, sub.solved);
        saveState();
        renderCountdownsAndSummary();
        renderSubjects();
        return;
      }
      const editId = e.target.dataset.editSubject;
      if (editId) openSubjectEditModal(editId);
    });

    // mediLink JSON取り込み
    document.getElementById("openMedilinkModalBtn").addEventListener("click", () => openModal("medilinkModal"));
    document.getElementById("copyGeminiPromptBtn").addEventListener("click", async () => {
      await copyText(getGeminiExtractionPrompt());
      showToast("Gemini用プロンプトをコピーしました");
    });
    document.getElementById("applyMedilinkJsonBtn").addEventListener("click", applyMedilinkJson);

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
      a.download = `kokushi-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
          const imported = normalizeState(JSON.parse(String(reader.result)));
          state = imported;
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
      if (!window.confirm("すべてのデータを初期状態に戻します。よろしいですか？")) return;
      state = createDefaultState();
      saveState();
      renderAll();
      closeModal("backupModal");
      showToast("データを初期化しました");
    });

    // 拡張枠メモの自動保存
    let memoTimer = null;
    document.getElementById("otherMemoInput").addEventListener("input", (e) => {
      state.otherProjects.memo = e.target.value;
      clearTimeout(memoTimer);
      memoTimer = setTimeout(() => saveState(), 400);
    });

    // モーダル閉じる（×ボタン・キャンセル・背景クリック）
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
