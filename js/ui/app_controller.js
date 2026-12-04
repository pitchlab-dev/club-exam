import { CLUBS, UPCOMING_CLUBS } from "../data/clubs.js?v=10";
import { QuizEngine } from "../engine/quiz_engine.js?v=10";
import { exportResultPoster } from "./poster_generator.js?v=10";
import { FEEDBACK_FORM_URL, NEXT_PRODUCT_URL } from "../config.js?v=10";
import { trackEvent } from "../utils/analytics.js?v=10";
import { ICONS } from "../utils/icons.js?v=10";

const OPTION_KEYS = ["A", "B", "C", "D"];
const VOTE_STORAGE_KEY = "club_exam_votes_v1";

/**
 * UI 交互与视图流转控制器
 */
export class AppController {
  constructor() {
    this.engine = new QuizEngine();
    this.lastReport = null;
    this.reviewFilter = "all";
    this.isTransitioning = false;
    this._stageTimer = null;
    this.votes = this._loadVotes();

    this._cacheDom();
    this._bindGlobalEvents();
    this._renderHome();
    this._checkDemoPreview();
  }

  _cacheDom() {
    this.views = {
      home: document.getElementById("viewHome"),
      intro: document.getElementById("viewStageIntro"),
      quiz: document.getElementById("viewQuiz"),
      result: document.getElementById("viewResult"),
    };
    this.brandHome = document.getElementById("brandHome");
    this.topbarStatus = document.getElementById("topbarStatus");
    this.clubGrid = document.getElementById("clubGrid");
    this.upcomingGrid = document.getElementById("upcomingGrid");
    this.btnFooterFeedback = document.getElementById("btnFooterFeedback");
    this.homeToast = document.getElementById("homeToast");

    // Stage Intro
    this.introClubMotto = document.getElementById("introClubMotto");
    this.introStageCode = document.getElementById("introStageCode");
    this.introStageTitle = document.getElementById("introStageTitle");
    this.introStageDesc = document.getElementById("introStageDesc");
    this.introBarFill = document.getElementById("introBarFill");

    // Quiz
    this.quizClubCrest = document.getElementById("quizClubCrest");
    this.quizClubBadge = document.getElementById("quizClubBadge");
    this.quizStagePill = document.getElementById("quizStagePill");
    this.quizCounter = document.getElementById("quizCounter");
    this.quizProgressFill = document.getElementById("quizProgressFill");
    this.questionCard = document.getElementById("questionCard");
    this.quizWatermark = document.getElementById("quizWatermark");
    this.questionNum = document.getElementById("questionNum");
    this.questionPts = document.getElementById("questionPts");
    this.questionText = document.getElementById("questionText");
    this.optionsList = document.getElementById("optionsList");
    this.btnPrev = document.getElementById("btnPrev");
    this.btnExitExam = document.getElementById("btnExitExam");

    // Result
    this.resClubEn = document.getElementById("resClubEn");
    this.resCertNo = document.getElementById("resCertNo");
    this.resCrestImg = document.getElementById("resCrestImg");
    this.resScore = document.getElementById("resScore");
    this.resRankTitle = document.getElementById("resRankTitle");
    this.resVerdict = document.getElementById("resVerdict");
    this.resBreakdown = document.getElementById("resBreakdown");
    this.resSigDisplay = document.getElementById("resSigDisplay");
    this.resBeatText = document.getElementById("resBeatText");
    this.resAccuracy = document.getElementById("resAccuracy");
    this.btnExportPoster = document.getElementById("btnExportPoster");
    this.btnCopyShare = document.getElementById("btnCopyShare");
    this.btnToggleReview = document.getElementById("btnToggleReview");
    this.reviewPanel = document.getElementById("reviewPanel");
    this.tabReviewAll = document.getElementById("tabReviewAll");
    this.tabReviewWrong = document.getElementById("tabReviewWrong");
    this.reviewList = document.getElementById("reviewList");
    this.btnPhase2Cta = document.getElementById("btnPhase2Cta");
    this.btnRetake = document.getElementById("btnRetake");
    this.btnSwitchClub = document.getElementById("btnSwitchClub");
    this.toastMsg = document.getElementById("toastMsg");
    this.posterCanvas = document.getElementById("posterCanvas");

    // Modals
    this.posterModal = document.getElementById("posterModal");
    this.posterModalBackdrop = document.getElementById("posterModalBackdrop");
    this.posterPreviewImg = document.getElementById("posterPreviewImg");
    this.btnDownloadPoster = document.getElementById("btnDownloadPoster");
    this.btnClosePoster = document.getElementById("btnClosePoster");
    this.btnClosePoster2 = document.getElementById("btnClosePoster2");
    this._latestPoster = null;

    this.exitModal = document.getElementById("exitModal");
    this.exitModalBackdrop = document.getElementById("exitModalBackdrop");
    this.exitModalDesc = document.getElementById("exitModalDesc");
    this.btnCancelExit = document.getElementById("btnCancelExit");
    this.btnConfirmExit = document.getElementById("btnConfirmExit");
  }

  _bindGlobalEvents() {
    this.brandHome.addEventListener("click", () => this._requestExitToHome());
    this.btnExitExam.addEventListener("click", () => this._requestExitToHome());
    this.btnPrev.addEventListener("click", () => this._prevQuestion());

    // 退出二次确认弹窗
    const closeExitModal = () => this.exitModal.classList.add("hidden");
    this.btnCancelExit.addEventListener("click", closeExitModal);
    this.exitModalBackdrop.addEventListener("click", closeExitModal);
    this.btnConfirmExit.addEventListener("click", () => {
      closeExitModal();
      this.goHome();
    });

    // 海报预览与下载
    this.btnExportPoster.addEventListener("click", async () => {
      if (!this.lastReport) return;
      trackEvent("share_click", { club: this.lastReport.club.id, type: "poster" });
      this._latestPoster = await exportResultPoster(this.posterCanvas, this.lastReport);
      this.posterPreviewImg.src = this._latestPoster.dataUrl;
      this.posterModal.classList.remove("hidden");
    });

    const closePosterModal = () => this.posterModal.classList.add("hidden");
    this.btnClosePoster.addEventListener("click", closePosterModal);
    this.btnClosePoster2.addEventListener("click", closePosterModal);
    this.posterModalBackdrop.addEventListener("click", closePosterModal);
    this.btnDownloadPoster.addEventListener("click", () => {
      if (!this._latestPoster) return;
      const link = document.createElement("a");
      link.download = this._latestPoster.filename;
      link.href = this._latestPoster.dataUrl;
      link.click();
      this._showToast("高清原图已开始下载！");
    });

    // 复制挑衅文案（自动带当前页面链接）
    this.btnCopyShare.addEventListener("click", async () => {
      if (!this.lastReport) return;
      const { club, score, rank } = this.lastReport;
      trackEvent("share_click", { club: club.id, type: "copy" });
      const shareUrl = `${window.location.origin}${window.location.pathname}`;
      const text = `我在【${club.name} · 24题主队死忠大考】考了 ${score}/100 分，获得「${rank.title}」认证！击败 ${rank.beat} 同队球迷，敢来测测你是不是卧底吗？\n考场直达：${shareUrl}`;
      try {
        await navigator.clipboard.writeText(text);
        this._showToast("带链接的挑衅文案已复制，快去球迷群开团！");
      } catch {
        this._showToast("复制失败，请手动截图分享");
      }
    });

    // 复盘展开与筛选标签
    this.btnToggleReview.addEventListener("click", () => {
      const isHidden = this.reviewPanel.classList.toggle("hidden");
      this.btnToggleReview.textContent = isHidden ? "查看解析" : "收起解析";
    });

    this.tabReviewAll.addEventListener("click", () => this._setReviewFilter("all"));
    this.tabReviewWrong.addEventListener("click", () => this._setReviewFilter("wrong"));

    // 页脚纠错/供题 CTA
    this.btnFooterFeedback.addEventListener("click", () => {
      trackEvent("cta_click", { target: "footer_feedback" });
      if (FEEDBACK_FORM_URL) {
        window.open(FEEDBACK_FORM_URL, "_blank", "noopener,noreferrer");
      } else {
        this._showHomeToast("供题与纠错问卷入口即将开放，欢迎先在评论区留言！");
      }
    });

    // 结果页 Phase 2 导流 CTA
    this.btnPhase2Cta.addEventListener("click", () => {
      trackEvent("cta_click", { target: "phase2_banner" });
      const targetUrl = NEXT_PRODUCT_URL || FEEDBACK_FORM_URL;
      if (targetUrl) {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
      } else {
        this._showToast("主队浏览器新标签页工坊正在打磨中，敬请期待！");
      }
    });

    this.btnRetake.addEventListener("click", () => {
      if (this.engine.club) {
        this.startExam(this.engine.club.id);
      }
    });

    this.btnSwitchClub.addEventListener("click", () => this.goHome());

    // 桌面端键盘快捷键（1-4 / A-D 快速选题，ArrowLeft 返回上一题；弹窗打开时禁用）
    document.addEventListener("keydown", (e) => this._handleKeydown(e));
  }

  _isAnyModalOpen() {
    return (
      !this.posterModal.classList.contains("hidden") ||
      !this.exitModal.classList.contains("hidden")
    );
  }

  _handleKeydown(e) {
    if (this._isAnyModalOpen()) {
      if (e.key === "Escape") {
        this.posterModal.classList.add("hidden");
        this.exitModal.classList.add("hidden");
      }
      return;
    }

    if (!this.views.quiz.classList.contains("active") || this.isTransitioning) {
      return;
    }

    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    const key = e.key.toLowerCase();
    const map = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
    if (key in map) {
      const idx = map[key];
      const buttons = this.optionsList.querySelectorAll(".option-btn");
      if (buttons[idx]) {
        e.preventDefault();
        this._handlePick(idx, buttons[idx]);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      this._prevQuestion();
    }
  }

  _requestExitToHome() {
    const inExam =
      this.views.quiz.classList.contains("active") ||
      this.views.intro.classList.contains("active");

    if (!inExam) {
      this.goHome();
      return;
    }

    const answeredCount = this.engine.answers.filter((a) => a !== null).length;
    if (answeredCount >= 1) {
      this.exitModalDesc.textContent = `当前已作答 ${answeredCount} / ${this.engine.questions.length} 题，退出后本次答题进度将不会保存。`;
      this.exitModal.classList.remove("hidden");
    } else {
      this.goHome();
    }
  }

  _switchView(name) {
    Object.values(this.views).forEach((v) => v.classList.remove("active"));
    this.views[name].classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  goHome() {
    clearTimeout(this._stageTimer);
    this.isTransitioning = false;
    document.body.dataset.club = "neutral";
    this.topbarStatus.innerHTML = `<span class="status-pill">24 题 · 深度鉴定</span>`;
    this._switchView("home");
  }

  _renderHome() {
    this.clubGrid.innerHTML = "";
    for (const club of CLUBS) {
      const card = document.createElement("article");
      card.className = "club-card";
      card.style.setProperty("--card-accent", club.accent);
      card.style.setProperty("--card-accent-2", club.accent2);
      card.style.setProperty("--card-accent-soft", club.accentSoft);
      card.style.setProperty("--card-shadow", club.shadow);

      card.innerHTML = `
        <img class="club-watermark" src="${club.crest}" alt="" aria-hidden="true" />
        <div class="club-card-top">
          <div class="club-crest-wrap">
            <img class="club-crest-img" src="${club.crest}" alt="${club.name}队徽" />
          </div>
          <div class="club-stripe">
            ${club.stripes.map((s) => `<span style="background:${s}"></span>`).join("")}
          </div>
        </div>
        <div class="club-card-body">
          <p class="club-en">${club.enName}</p>
          <h2 class="club-zh">${club.name}</h2>
          <p class="club-tagline">${club.tagline}</p>
        </div>
        <div class="club-card-footer">
          <span>4 阶段 · 24 题</span>
          <span class="club-cta btn-with-icon"><span>进入考场</span>${ICONS.arrowRight}</span>
        </div>
      `;

      card.addEventListener("mouseenter", () => {
        if (this.views.home.classList.contains("active")) {
          document.body.dataset.club = club.id;
        }
      });
      card.addEventListener("click", () => this.startExam(club.id));
      this.clubGrid.appendChild(card);
    }

    this._renderUpcoming();
  }

  _renderUpcoming() {
    this.upcomingGrid.innerHTML = "";
    for (const item of UPCOMING_CLUBS) {
      const voted = Boolean(this.votes[item.id]);
      const count = item.baseVotes + (voted ? 1 : 0);
      const el = document.createElement("button");
      el.type = "button";
      el.className = `upcoming-item ${voted ? "voted" : ""}`;
      el.innerHTML = `
        <span class="upcoming-name">${item.name}</span>
        <span class="upcoming-vote">${voted ? "已催更" : "催更"} · ${count}</span>
      `;
      el.addEventListener("click", () => {
        this.votes[item.id] = !this.votes[item.id];
        this._saveVotes();
        if (this.votes[item.id]) {
          trackEvent("vote_click", { club: item.id });
          // TODO: 后续接入 Supabase 真实后端计数，在此处调用 RPC / POST 增加票数
        }
        this._renderUpcoming();
      });
      this.upcomingGrid.appendChild(el);
    }
  }

  startExam(clubId) {
    this.engine.startClub(clubId);
    trackEvent("exam_start", { club: clubId });
    document.body.dataset.club = clubId;
    this.topbarStatus.innerHTML = `<span class="status-pill">${this.engine.club.name} · 考场进行中</span>`;
    this._showStageIntro(1, () => {
      this._switchView("quiz");
      this._renderCurrentQuestion();
    });
  }

  _showStageIntro(stageId, onDone) {
    clearTimeout(this._stageTimer);
    const st = this.engine.getStageInfo(stageId);
    const club = this.engine.club;
    if (this.introClubMotto && club) {
      this.introClubMotto.textContent = club.motto
        ? `${club.motto} · ${club.stadium || club.name}`
        : club.enName;
    }
    this.introStageCode.textContent = st.code;
    this.introStageTitle.textContent = st.name;
    this.introStageDesc.textContent = st.desc;
    this.introBarFill.style.transition = "none";
    this.introBarFill.style.width = "0%";
    this._switchView("intro");

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.introBarFill.style.transition = "width 0.95s linear";
        this.introBarFill.style.width = "100%";
      });
    });

    this._stageTimer = setTimeout(() => {
      if (this.views.intro.classList.contains("active")) {
        onDone();
      }
    }, 1020);
  }

  _renderCurrentQuestion() {
    const q = this.engine.getCurrentQuestion();
    const idx = this.engine.currentIndex;
    const total = this.engine.questions.length;
    const st = this.engine.getStageInfo(q.stage);
    const saved = this.engine.answers[idx];

    this.quizClubCrest.src = this.engine.club.crest;
    if (this.quizWatermark) {
      this.quizWatermark.src = this.engine.club.crest;
    }
    this.quizClubBadge.textContent = this.engine.club.enName;
    this.quizStagePill.textContent = `阶段 ${st.id} · ${st.short}`;
    this.quizCounter.textContent = `${String(idx + 1).padStart(2, "0")} / ${total}`;
    this.quizProgressFill.style.width = `${((idx + 1) / total) * 100}%`;

    this.questionNum.textContent = `Q${String(idx + 1).padStart(2, "0")}`;
    this.questionPts.textContent = q.stage === 4 ? "+4.7 PTS · 压轴" : "+4 PTS";
    this.questionText.textContent = q.q;
    this.btnPrev.style.visibility = idx === 0 ? "hidden" : "visible";

    this.optionsList.innerHTML = "";
    q.options.forEach((optText, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `option-btn ${saved === optIdx ? "selected" : ""}`;
      btn.innerHTML = `
        <span class="option-key">${OPTION_KEYS[optIdx]}</span>
        <span>${optText}</span>
      `;
      btn.addEventListener("click", () => this._handlePick(optIdx, btn));
      this.optionsList.appendChild(btn);
    });
  }

  _handlePick(optIdx, clickedBtn) {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    this.engine.selectAnswer(optIdx);
    this.optionsList.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
    clickedBtn.classList.add("selected");
    this.questionCard.classList.remove("pulse-pick");
    void this.questionCard.offsetWidth;
    this.questionCard.classList.add("pulse-pick");

    const prevStage = this.engine.getCurrentQuestion().stage;

    setTimeout(() => {
      this.questionCard.classList.add("switching");
      setTimeout(() => {
        this.engine.currentIndex += 1;
        this.questionCard.classList.remove("switching", "pulse-pick");

        if (this.engine.isFinished()) {
          this.isTransitioning = false;
          this._renderResult();
          return;
        }

        const nextStage = this.engine.getCurrentQuestion().stage;
        if (nextStage !== prevStage) {
          this._showStageIntro(nextStage, () => {
            this._switchView("quiz");
            this._renderCurrentQuestion();
            this.isTransitioning = false;
          });
        } else {
          this._renderCurrentQuestion();
          this.isTransitioning = false;
        }
      }, 210);
    }, 180);
  }

  _prevQuestion() {
    if (this.isTransitioning || this.engine.currentIndex <= 0) return;
    this.engine.currentIndex -= 1;
    this._renderCurrentQuestion();
  }

  _renderResult(isDemo = false) {
    const report = this.engine.evaluate();
    this.lastReport = report;
    const { club, score, correctCount, totalCount, rank, stageStats, certCode } = report;

    if (!isDemo) {
      trackEvent("exam_finish", { club: club.id, score, rank: rank.title });
    }

    this.topbarStatus.innerHTML = `<span class="status-pill">${club.name} · 鉴定完成</span>`;
    this.resClubEn.textContent = club.enName;
    this.resCertNo.textContent = `CERT #${certCode}`;
    this.resCrestImg.src = club.crest;
    this.resRankTitle.textContent = rank.title;
    this.resVerdict.textContent = rank.verdict;
    this.resBeatText.textContent = `击败了 ${rank.beat} 的同队球迷`;
    this.resAccuracy.textContent = `${correctCount} / ${totalCount}`;
    this.resSigDisplay.textContent = `${club.name} · 死忠认证`;

    // 四阶段战力条
    this.resBreakdown.innerHTML = stageStats
      .map((st) => {
        const pct = Math.round((st.correct / Math.max(1, st.total)) * 100);
        return `
          <div class="bd-row">
            <div class="bd-head">
              <span>${st.name}</span>
              <span>${st.correct} / ${st.total}</span>
            </div>
            <div class="bd-bar">
              <div class="bd-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    // 复盘区初始化（默认收起，更新筛选标签数量）
    const wrongCount = totalCount - correctCount;
    this.tabReviewAll.textContent = `全部 (${totalCount})`;
    this.tabReviewWrong.textContent = `仅看错题 (${wrongCount})`;
    this.reviewPanel.classList.add("hidden");
    this.btnToggleReview.textContent = "查看解析";
    this._setReviewFilter("all");

    this._switchView("result");
    this._animateScoreNumber(score);
  }

  _setReviewFilter(mode) {
    this.reviewFilter = mode;
    this.tabReviewAll.classList.toggle("active", mode === "all");
    this.tabReviewWrong.classList.toggle("active", mode === "wrong");
    if (!this.lastReport) return;

    const list =
      mode === "wrong"
        ? this.lastReport.details.filter((d) => !d.isCorrect)
        : this.lastReport.details;

    if (mode === "wrong" && list.length === 0) {
      this.reviewList.innerHTML = `
        <div class="review-empty">
          ${ICONS.trophy}
          <div class="review-empty-title">全对无错题！纯血死忠认证</div>
          <div class="review-empty-sub">24 道主队深题全部命中，可以直接把这张成绩单甩进球迷群了。</div>
        </div>
      `;
      return;
    }

    this.reviewList.innerHTML = list
      .map((d) => {
        const pickedText = d.picked !== null ? d.options[d.picked] : "未作答";
        const rightText = d.options[d.answer];
        const statusMarkup = d.isCorrect
          ? `${ICONS.check}`
          : `${ICONS.cross} <span>｜ 正确答案：${rightText}</span>`;
        return `
          <div class="review-item ${d.isCorrect ? "correct" : ""}">
            <div class="review-q">Q${String(d.index).padStart(2, "0")}. ${d.q}</div>
            <div class="review-ans review-ans-row">
              <span>你的选择：${pickedText}</span>
              ${statusMarkup}
            </div>
            <div class="review-exp">${d.explain}</div>
          </div>
        `;
      })
      .join("");
  }

  _animateScoreNumber(target) {
    const start = performance.now();
    const duration = 850;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      this.resScore.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  _showToast(msg) {
    this.toastMsg.textContent = msg;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastMsg.textContent = "";
    }, 3200);
  }

  _showHomeToast(msg) {
    this.homeToast.textContent = msg;
    clearTimeout(this._homeToastTimer);
    this._homeToastTimer = setTimeout(() => {
      this.homeToast.textContent = "";
    }, 3200);
  }

  // TODO: 后续接入 Supabase 真实后端后，将本地缓存替换为云端计数接口
  _loadVotes() {
    try {
      return JSON.parse(localStorage.getItem(VOTE_STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  _saveVotes() {
    try {
      localStorage.setItem(VOTE_STORAGE_KEY, JSON.stringify(this.votes));
    } catch {
      // 忽略隐私模式写入失败
    }
  }

  _checkDemoPreview() {
    const params = new URLSearchParams(window.location.search);
    const demoClub = params.get("demo");
    if (!demoClub || !CLUBS.some((c) => c.id === demoClub)) return;
    this.engine.startClub(demoClub);
    document.body.dataset.club = demoClub;
    const perfect = params.get("perfect") === "1";
    this.engine.questions.forEach((q, i) => {
      this.engine.answers[i] = perfect || i < 22 ? q.answer : (q.answer + 1) % 4;
    });
    this._renderResult(true);
    if (params.get("poster") !== "0") {
      this.btnExportPoster.click();
    }
  }
}
