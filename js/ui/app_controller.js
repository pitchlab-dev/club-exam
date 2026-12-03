import { CLUBS, UPCOMING_CLUBS } from "../data/clubs.js?v=5";
import { QuizEngine } from "../engine/quiz_engine.js?v=5";
import { exportResultPoster } from "./poster_generator.js?v=5";

const OPTION_KEYS = ["A", "B", "C", "D"];
const VOTE_STORAGE_KEY = "club_exam_votes_v1";

/**
 * UI 交互与视图流转控制器
 */
export class AppController {
  constructor() {
    this.engine = new QuizEngine();
    this.lastReport = null;
    this.isTransitioning = false;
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

    // Stage Intro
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
    this.questionNum = document.getElementById("questionNum");
    this.questionPts = document.getElementById("questionPts");
    this.questionText = document.getElementById("questionText");
    this.optionsList = document.getElementById("optionsList");
    this.btnPrev = document.getElementById("btnPrev");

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
    this.reviewList = document.getElementById("reviewList");
    this.btnRetake = document.getElementById("btnRetake");
    this.btnSwitchClub = document.getElementById("btnSwitchClub");
    this.toastMsg = document.getElementById("toastMsg");
    this.posterCanvas = document.getElementById("posterCanvas");
    this.posterModal = document.getElementById("posterModal");
    this.posterModalBackdrop = document.getElementById("posterModalBackdrop");
    this.posterPreviewImg = document.getElementById("posterPreviewImg");
    this.btnDownloadPoster = document.getElementById("btnDownloadPoster");
    this.btnClosePoster = document.getElementById("btnClosePoster");
    this.btnClosePoster2 = document.getElementById("btnClosePoster2");
    this._latestPoster = null;
  }

  _bindGlobalEvents() {
    this.brandHome.addEventListener("click", () => this.goHome());
    this.btnPrev.addEventListener("click", () => this._prevQuestion());

    this.btnExportPoster.addEventListener("click", async () => {
      if (!this.lastReport) return;
      this._latestPoster = await exportResultPoster(this.posterCanvas, this.lastReport);
      this.posterPreviewImg.src = this._latestPoster.dataUrl;
      this.posterModal.classList.remove("hidden");
    });

    const closeModal = () => this.posterModal.classList.add("hidden");
    this.btnClosePoster.addEventListener("click", closeModal);
    this.btnClosePoster2.addEventListener("click", closeModal);
    this.posterModalBackdrop.addEventListener("click", closeModal);
    this.btnDownloadPoster.addEventListener("click", () => {
      if (!this._latestPoster) return;
      const link = document.createElement("a");
      link.download = this._latestPoster.filename;
      link.href = this._latestPoster.dataUrl;
      link.click();
      this._showToast("高清原图已开始下载！");
    });

    this.btnCopyShare.addEventListener("click", async () => {
      if (!this.lastReport) return;
      const { club, score, rank } = this.lastReport;
      const shareUrl = `${window.location.origin}${window.location.pathname}`;
      const text = `我在【${club.name} · 24题主队死忠大考】考了 ${score}/100 分，获得「${rank.title}」认证！击败 ${rank.beat} 同队球迷，敢来测测你是不是卧底吗？\n👉 考场直达：${shareUrl}`;
      try {
        await navigator.clipboard.writeText(text);
        this._showToast("带链接的挑衅文案已复制，快去球迷群开团！");
      } catch {
        this._showToast("复制失败，请手动截图分享");
      }
    });

    this.btnToggleReview.addEventListener("click", () => {
      const isHidden = this.reviewList.classList.toggle("hidden");
      this.btnToggleReview.textContent = isHidden
        ? "展开全部 24 题解析与错题"
        : "收起答题解析";
    });

    this.btnRetake.addEventListener("click", () => {
      if (this.engine.club) {
        this.startExam(this.engine.club.id);
      }
    });

    this.btnSwitchClub.addEventListener("click", () => this.goHome());
  }

  _switchView(name) {
    Object.values(this.views).forEach((v) => v.classList.remove("active"));
    this.views[name].classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  goHome() {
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
          <span class="club-cta">进入考场 →</span>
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
        this._renderUpcoming();
      });
      this.upcomingGrid.appendChild(el);
    }
  }

  startExam(clubId) {
    this.engine.startClub(clubId);
    document.body.dataset.club = clubId;
    this.topbarStatus.innerHTML = `<span class="status-pill">${this.engine.club.name} · 考场进行中</span>`;
    this._showStageIntro(1, () => {
      this._switchView("quiz");
      this._renderCurrentQuestion();
    });
  }

  _showStageIntro(stageId, onDone) {
    const st = this.engine.getStageInfo(stageId);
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

    setTimeout(() => {
      onDone();
    }, 1020);
  }

  _renderCurrentQuestion() {
    const q = this.engine.getCurrentQuestion();
    const idx = this.engine.currentIndex;
    const total = this.engine.questions.length;
    const st = this.engine.getStageInfo(q.stage);
    const saved = this.engine.answers[idx];

    this.quizClubCrest.src = this.engine.club.crest;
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

    const prevStage = this.engine.getCurrentQuestion().stage;

    setTimeout(() => {
      this.questionCard.classList.add("switching");
      setTimeout(() => {
        this.engine.currentIndex += 1;
        this.questionCard.classList.remove("switching");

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

  _renderResult() {
    const report = this.engine.evaluate();
    this.lastReport = report;
    const { club, score, correctCount, totalCount, rank, stageStats, details, certCode } = report;

    this.topbarStatus.innerHTML = `<span class="status-pill">${club.name} · 鉴定完成</span>`;
    this.resClubEn.textContent = club.enName;
    this.resCertNo.textContent = `CERT #${certCode}`;
    this.resCrestImg.src = club.crest;
    this.resRankTitle.textContent = rank.title;
    this.resVerdict.textContent = rank.verdict;
    this.resBeatText.textContent = `击败了 ${rank.beat} 的同队球迷`;
    this.resAccuracy.textContent = `答对 ${correctCount} / ${totalCount}`;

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

    // 24 题完整解析（默认收起）
    this.reviewList.classList.add("hidden");
    this.btnToggleReview.textContent = "展开全部 24 题解析与错题";
    this.reviewList.innerHTML = details
      .map((d) => {
        const pickedText = d.picked !== null ? d.options[d.picked] : "未作答";
        const rightText = d.options[d.answer];
        return `
          <div class="review-item ${d.isCorrect ? "correct" : ""}">
            <div class="review-q">Q${String(d.index).padStart(2, "0")}. ${d.q}</div>
            <div class="review-ans">
              你的选择：${pickedText} ${d.isCorrect ? "✓" : `✗ ｜ 正确答案：${rightText}`}
            </div>
            <div class="review-exp">${d.explain}</div>
          </div>
        `;
      })
      .join("");

    this._switchView("result");
    this._animateScoreNumber(score);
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
    // 模拟高分答卷直接展示结果页与海报预览，方便设计把关
    this.engine.questions.forEach((q, i) => {
      this.engine.answers[i] = i < 22 ? q.answer : (q.answer + 1) % 4;
    });
    this._renderResult();
    this.btnExportPoster.click();
  }
}
