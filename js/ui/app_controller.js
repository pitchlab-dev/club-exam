import { CLUBS, UPCOMING_CLUBS } from "../data/clubs.js?v=22";
import { QuizEngine } from "../engine/quiz_engine.js?v=22";
import { exportResultPoster } from "./poster_generator.js?v=22";
import {
  FEEDBACK_ACCESS_KEY,
  FEEDBACK_FORM_URL,
  NEXT_PRODUCT_URL,
  AUTHOR_XHS_NAME,
  AUTHOR_XHS_ID,
  AUTHOR_WECHAT_MP_NAME,
  AUTHOR_WECHAT_QR,
} from "../config.js?v=22";
import { trackEvent } from "../utils/analytics.js?v=22";
import { ICONS } from "../utils/icons.js?v=22";
import { safeStorageGetJson, safeStorageSetJson } from "../utils/storage.js?v=22";

const OPTION_KEYS = ["A", "B", "C", "D"];
const VOTE_STORAGE_KEY = "club_exam_votes_v1";
const FEEDBACK_COOLDOWN_MS = 30000;

/**
 * UI 交互与视图流转控制器
 */
export class AppController {
  constructor() {
    this.engine = new QuizEngine();
    this.lastReport = null;
    this.pkChallenge = null;
    this.reviewFilter = "all";
    this.isTransitioning = false;
    this._isLoadingExam = false;
    this._isExportingPoster = false;
    this._stageTimer = null;
    this._pickTimer1 = null;
    this._pickTimer2 = null;
    this._posterCache = { key: null, poster: null };
    this.votes = this._loadVotes();

    this._cacheDom();
    this._bindGlobalEvents();
    this._renderHome();
    this._checkUrlEntry();
  }

  _on(el, event, handler) {
    if (el && typeof el.addEventListener === "function") {
      el.addEventListener(event, handler);
    }
  }

  _clearExamTimers() {
    clearTimeout(this._stageTimer);
    clearTimeout(this._pickTimer1);
    clearTimeout(this._pickTimer2);
    this._stageTimer = null;
    this._pickTimer1 = null;
    this._pickTimer2 = null;
  }

  _releasePosterCache() {
    this._posterCache = { key: null, poster: null };
    this._latestPoster = null;
    if (this.posterPreviewImg) {
      this.posterPreviewImg.removeAttribute("src");
    }
    if (this.posterCanvas) {
      this.posterCanvas.width = 1;
      this.posterCanvas.height = 1;
    }
  }

  _cacheDom() {
    this.views = {
      home: document.getElementById("viewHome"),
      pkInvite: document.getElementById("viewPkInvite"),
      intro: document.getElementById("viewStageIntro"),
      quiz: document.getElementById("viewQuiz"),
      result: document.getElementById("viewResult"),
    };
    this.brandHome = document.getElementById("brandHome");
    this.topbarStatus = document.getElementById("topbarStatus");
    this.clubGrid = document.getElementById("clubGrid");
    this.upcomingGrid = document.getElementById("upcomingGrid");
    this.btnFooterAuthor = document.getElementById("btnFooterAuthor");
    this.btnFooterFeedback = document.getElementById("btnFooterFeedback");
    this.homeToast = document.getElementById("homeToast");

    // PK Invite
    this.pkCrestImg = document.getElementById("pkCrestImg");
    this.pkClubName = document.getElementById("pkClubName");
    this.pkTargetScore = document.getElementById("pkTargetScore");
    this.pkTargetRank = document.getElementById("pkTargetRank");
    this.pkInviteDesc = document.getElementById("pkInviteDesc");
    this.btnAcceptPk = document.getElementById("btnAcceptPk");
    this.btnPkSwitchClub = document.getElementById("btnPkSwitchClub");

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
    this.resPkBanner = document.getElementById("resPkBanner");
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
    this.btnResultAuthor = document.getElementById("btnResultAuthor");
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

    this.authorModal = document.getElementById("authorModal");
    this.authorModalBackdrop = document.getElementById("authorModalBackdrop");
    this.btnCloseAuthor = document.getElementById("btnCloseAuthor");
    this.authorWechatBox = document.getElementById("authorWechatBox");
    this.authorWechatQrImg = document.getElementById("authorWechatQrImg");
    this.authorWechatName = document.getElementById("authorWechatName");
    this.authorXhsName = document.getElementById("authorXhsName");
    this.authorXhsId = document.getElementById("authorXhsId");
    this.btnCopyXhsId = document.getElementById("btnCopyXhsId");
    this.authorCopyMsg = document.getElementById("authorCopyMsg");

    this.feedbackModal = document.getElementById("feedbackModal");
    this.feedbackModalBackdrop = document.getElementById("feedbackModalBackdrop");
    this.btnCloseFeedback = document.getElementById("btnCloseFeedback");
    this.feedbackForm = document.getElementById("feedbackForm");
    this.fbBotcheck = document.getElementById("fbBotcheck");
    this.fbTypeGrid = document.getElementById("fbTypeGrid");
    this.fbClubInput = document.getElementById("fbClubInput");
    this.fbContentInput = document.getElementById("fbContentInput");
    this.fbStatusMsg = document.getElementById("fbStatusMsg");
    this.btnSubmitFeedback = document.getElementById("btnSubmitFeedback");
    this.fbFallbackLink = document.getElementById("fbFallbackLink");
    this._selectedFeedbackType = "题目纠错";
    this._lastFeedbackTs = 0;
  }

  _bindGlobalEvents() {
    this._on(this.brandHome, "click", () => this._requestExitToHome());
    this._on(this.btnExitExam, "click", () => this._requestExitToHome());
    this._on(this.btnPrev, "click", () => this._prevQuestion());

    // 退出二次确认弹窗
    const closeExitModal = () => this.exitModal && this.exitModal.classList.add("hidden");
    this._on(this.btnCancelExit, "click", closeExitModal);
    this._on(this.exitModalBackdrop, "click", closeExitModal);
    this._on(this.btnConfirmExit, "click", () => {
      closeExitModal();
      this.goHome();
    });

    // 海报预览与下载（内存级缓存复用 + 防 OOM / 防重复点击 + 全链路异常兜底）
    this._on(this.btnExportPoster, "click", async () => {
      if (!this.lastReport || this._isExportingPoster) return;
      const { club, score, certCode } = this.lastReport;
      const cacheKey = `${club.id}_${score}_${certCode}`;
      trackEvent("share_click", { club: club.id, type: "poster" });

      if (this._posterCache.key === cacheKey && this._posterCache.poster) {
        this._latestPoster = this._posterCache.poster;
        if (this.posterPreviewImg) this.posterPreviewImg.src = this._latestPoster.dataUrl;
        if (this.posterModal) this.posterModal.classList.remove("hidden");
        return;
      }

      this._isExportingPoster = true;
      const originLabel = this.btnExportPoster ? this.btnExportPoster.textContent : "保存高清海报";
      if (this.btnExportPoster) {
        this.btnExportPoster.disabled = true;
        this.btnExportPoster.textContent = "海报生成中...";
      }

      try {
        const poster = await exportResultPoster(this.posterCanvas, this.lastReport);
        this._posterCache = { key: cacheKey, poster };
        this._latestPoster = poster;
        if (this.posterPreviewImg) this.posterPreviewImg.src = poster.dataUrl;
        if (this.posterModal) this.posterModal.classList.remove("hidden");
      } catch {
        this._showToast("海报生成遇到波动，请重试或直接截屏保存成绩单");
      } finally {
        this._isExportingPoster = false;
        if (this.btnExportPoster) {
          this.btnExportPoster.disabled = false;
          this.btnExportPoster.textContent = originLabel;
        }
      }
    });

    const closePosterModal = () => this.posterModal && this.posterModal.classList.add("hidden");
    this._on(this.btnClosePoster, "click", closePosterModal);
    this._on(this.btnClosePoster2, "click", closePosterModal);
    this._on(this.posterModalBackdrop, "click", closePosterModal);
    this._on(this.btnDownloadPoster, "click", () => {
      if (!this._latestPoster) return;
      try {
        const link = document.createElement("a");
        link.download = this._latestPoster.filename;
        link.href = this._latestPoster.dataUrl;
        link.click();
        this._showToast("高清原图已开始下载！");
      } catch {
        this._showToast("请长按上方海报图片保存到相册");
      }
    });

    // PK 迎战页操作（防御性判空，兼容旧版 HTML 缓存）
    this._on(this.btnAcceptPk, "click", () => {
      if (!this.pkChallenge) return;
      this.startExam(this.pkChallenge.clubId);
    });

    this._on(this.btnPkSwitchClub, "click", () => {
      this.goHome();
    });

    // 复制挑衅文案（自动带当前页面链接）
    this._on(this.btnCopyShare, "click", async () => {
      if (!this.lastReport) return;
      const { club, score, rank } = this.lastReport;
      const isPk = Boolean(this.pkChallenge && this.pkChallenge.clubId === club.id);
      trackEvent("share_click", { club: club.id, type: "pk_copy", is_pk: isPk });
      const baseUrl = `${window.location.origin}${window.location.pathname}`;
      const pkUrl = `${baseUrl}?pk=${club.id}-${score}`;
      const text = `我在【${club.name} · 死忠度大考】考了 ${score}/100 分，拿到「${rank.title}」认证！敢来破我的纪录吗？\n接受挑战：${pkUrl}`;
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) {
          throw new Error("clipboard unavailable");
        }
        await navigator.clipboard.writeText(text);
        this._showToast("PK 战书链接已复制，快甩进群里看谁敢接招！");
      } catch {
        this._showToast("复制失败，请手动截图分享");
      }
    });

    // 复盘展开与筛选标签
    this._on(this.btnToggleReview, "click", () => {
      if (!this.reviewPanel || !this.btnToggleReview) return;
      const isHidden = this.reviewPanel.classList.toggle("hidden");
      this.btnToggleReview.textContent = isHidden ? "查看解析" : "收起解析";
    });

    this._on(this.tabReviewAll, "click", () => this._setReviewFilter("all"));
    this._on(this.tabReviewWrong, "click", () => this._setReviewFilter("wrong"));

    // 关注作者暗黑玻璃弹窗（小红书一键复制 + 预留公众号二维码）
    const closeAuthorModal = () => this.authorModal && this.authorModal.classList.add("hidden");
    this._on(this.btnCloseAuthor, "click", closeAuthorModal);
    this._on(this.authorModalBackdrop, "click", closeAuthorModal);

    if (this.authorXhsName) this.authorXhsName.textContent = AUTHOR_XHS_NAME;
    if (this.authorXhsId) this.authorXhsId.textContent = `小红书号：${AUTHOR_XHS_ID}`;
    if (AUTHOR_WECHAT_QR && this.authorWechatBox) {
      if (this.authorWechatQrImg) this.authorWechatQrImg.src = AUTHOR_WECHAT_QR;
      if (this.authorWechatName) this.authorWechatName.textContent = AUTHOR_WECHAT_MP_NAME || "微信公众号";
      this.authorWechatBox.classList.remove("hidden");
    }

    const openAuthorModal = (source) => {
      trackEvent("cta_click", { target: source });
      if (this.authorCopyMsg) {
        this.authorCopyMsg.textContent = "";
        this.authorCopyMsg.className = "fb-status-msg";
      }
      if (this.authorModal) this.authorModal.classList.remove("hidden");
    };
    this._on(this.btnFooterAuthor, "click", () => openAuthorModal("footer_author"));
    this._on(this.btnResultAuthor, "click", () => openAuthorModal("result_author"));

    this._on(this.btnCopyXhsId, "click", async () => {
      trackEvent("cta_click", { target: "copy_xhs_id" });
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) {
          throw new Error("clipboard unavailable");
        }
        await navigator.clipboard.writeText(AUTHOR_XHS_ID);
        if (this.authorCopyMsg) {
          this.authorCopyMsg.textContent = `已复制 ${AUTHOR_XHS_ID}，打开小红书搜索即可关注！`;
          this.authorCopyMsg.className = "fb-status-msg fb-ok";
        }
      } catch {
        if (this.authorCopyMsg) {
          this.authorCopyMsg.textContent = `请手动复制小红书号：${AUTHOR_XHS_ID}`;
          this.authorCopyMsg.className = "fb-status-msg fb-err";
        }
      }
    });

    // 站内 0 秒秒开暗黑反馈弹窗
    const closeFeedbackModal = () => this.feedbackModal && this.feedbackModal.classList.add("hidden");
    this._on(this.btnCloseFeedback, "click", closeFeedbackModal);
    this._on(this.feedbackModalBackdrop, "click", closeFeedbackModal);
    if (this.fbFallbackLink && FEEDBACK_FORM_URL) {
      this.fbFallbackLink.href = FEEDBACK_FORM_URL;
    }

    if (this.fbTypeGrid) {
      this.fbTypeGrid.querySelectorAll(".fb-type-chip").forEach((chip) => {
        this._on(chip, "click", () => {
          this._setFeedbackType(chip.dataset.type || "题目纠错");
        });
      });
    }

    this._on(this.feedbackForm, "submit", (e) => {
      e.preventDefault();
      this._handleFeedbackSubmit();
    });

    // 页脚纠错/供题 CTA -> 站内秒开弹窗
    this._on(this.btnFooterFeedback, "click", () => {
      trackEvent("cta_click", { target: "footer_feedback" });
      this._openFeedbackModal("题目纠错");
    });

    // 结果页 Phase 2 导流 CTA -> 站内秒开弹窗（自动带入当前主队）
    this._on(this.btnPhase2Cta, "click", () => {
      trackEvent("cta_click", { target: "phase2_banner" });
      const clubName = this.engine.club ? this.engine.club.name : "";
      this._openFeedbackModal("预约新标签页", clubName);
    });

    this._on(this.btnRetake, "click", () => {
      if (this.engine.club) {
        this.startExam(this.engine.club.id);
      }
    });

    this._on(this.btnSwitchClub, "click", () => this.goHome());

    // 桌面端键盘快捷键（1-4 / A-D 快速选题，ArrowLeft 返回上一题；弹窗打开时禁用）
    this._on(document, "keydown", (e) => this._handleKeydown(e));
  }

  _isAnyModalOpen() {
    const modals = [this.posterModal, this.exitModal, this.feedbackModal, this.authorModal];
    return modals.some((m) => m && !m.classList.contains("hidden"));
  }

  _handleKeydown(e) {
    if (this._isAnyModalOpen()) {
      if (e.key === "Escape") {
        [this.posterModal, this.exitModal, this.feedbackModal, this.authorModal].forEach((m) => {
          if (m) m.classList.add("hidden");
        });
      }
      return;
    }

    if (!this.views.quiz || !this.views.quiz.classList.contains("active") || this.isTransitioning) {
      return;
    }

    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    const key = e.key.toLowerCase();
    const map = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
    if (key in map && this.optionsList) {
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
      (this.views.quiz && this.views.quiz.classList.contains("active")) ||
      (this.views.intro && this.views.intro.classList.contains("active"));

    if (!inExam) {
      this.goHome();
      return;
    }

    const answeredCount = this.engine.answers.filter((a) => a !== null).length;
    if (answeredCount >= 1 && this.exitModal) {
      if (this.exitModalDesc) {
        this.exitModalDesc.textContent = `当前已作答 ${answeredCount} / ${this.engine.questions.length} 题，退出后本次答题进度将不会保存。`;
      }
      this.exitModal.classList.remove("hidden");
    } else {
      this.goHome();
    }
  }

  _switchView(name) {
    Object.values(this.views).forEach((v) => {
      if (v) v.classList.remove("active");
    });
    if (this.views[name]) {
      this.views[name].classList.add("active");
    }
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      window.scrollTo(0, 0);
    }
  }

  goHome() {
    this._clearExamTimers();
    this.isTransitioning = false;
    this.pkChallenge = null;
    this._releasePosterCache();
    if (window.location.search) {
      try {
        window.history.replaceState({}, "", window.location.pathname);
      } catch {
        // 忽略受限环境下的 history 异常
      }
    }
    document.body.dataset.club = "neutral";
    if (this.topbarStatus) {
      this.topbarStatus.innerHTML = `<span class="status-pill">24 题 · 深度鉴定</span>`;
    }
    this._switchView("home");
  }

  _showPkInvite(clubId, score) {
    const club = CLUBS.find((c) => c.id === clubId);
    if (!club || !this.views.pkInvite) return;
    this.pkChallenge = { clubId, score };
    const targetRank = club.ranks.find((r) => score >= r.min) || club.ranks[club.ranks.length - 1];

    document.body.dataset.club = club.id;
    if (this.topbarStatus) {
      this.topbarStatus.innerHTML = `<span class="status-pill">${club.name} · 好友战书</span>`;
    }
    if (this.pkCrestImg) this.pkCrestImg.src = club.crest;
    if (this.pkClubName) this.pkClubName.textContent = `${club.name} · 死忠度大考`;
    if (this.pkTargetScore) this.pkTargetScore.textContent = String(score);
    if (this.pkTargetRank) this.pkTargetRank.textContent = targetRank.title;
    if (this.pkInviteDesc) {
      this.pkInviteDesc.textContent = `你的好友在${club.stadium || club.name}交出这份答卷，敢来 24 题硬碰硬破掉 TA 的纪录吗？`;
    }
    this._switchView("pkInvite");
  }

  _renderHome() {
    if (!this.clubGrid) return;
    this.clubGrid.innerHTML = "";
    CLUBS.forEach((club, idx) => {
      const card = document.createElement("article");
      card.className = "club-card";
      card.style.setProperty("--card-accent", club.accent);
      card.style.setProperty("--card-accent-2", club.accent2);
      card.style.setProperty("--card-accent-soft", club.accentSoft);
      card.style.setProperty("--card-shadow", club.shadow);

      // 首屏外卡片队徽与全部背景水印走懒加载，全部图片启用异步解码与显式尺寸（稳住 CLS）
      const crestLoadingAttr = idx >= 6 ? ' loading="lazy"' : "";

      card.innerHTML = `
        <img class="club-watermark" src="${club.crest}" width="150" height="150" decoding="async" loading="lazy" alt="" aria-hidden="true" />
        <div class="club-card-top">
          <div class="club-crest-wrap">
            <img class="club-crest-img" src="${club.crest}" width="48" height="48" decoding="async"${crestLoadingAttr} alt="${club.name}队徽" />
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

      this._on(card, "mouseenter", () => {
        if (this.views.home && this.views.home.classList.contains("active")) {
          document.body.dataset.club = club.id;
        }
      });
      this._on(card, "click", () => this.startExam(club.id, card));
      this.clubGrid.appendChild(card);
    });

    this._renderUpcoming();

    // 标记首屏渲染就绪，取消 5 秒超时看门狗
    window.__CLUB_EXAM_READY__ = true;
    if (window.__CLUB_EXAM_BOOT_TIMER__) {
      clearTimeout(window.__CLUB_EXAM_BOOT_TIMER__);
      window.__CLUB_EXAM_BOOT_TIMER__ = null;
    }
  }

  _renderUpcoming() {
    if (!this.upcomingGrid) return;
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
      this._on(el, "click", () => {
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

  async startExam(clubId, triggerCard = null) {
    if (this._isLoadingExam) return;
    this._isLoadingExam = true;
    this._clearExamTimers();
    this.isTransitioning = false;
    this._releasePosterCache();

    if (this.pkChallenge && this.pkChallenge.clubId !== clubId) {
      this.pkChallenge = null;
    }

    const clubMeta = CLUBS.find((c) => c.id === clubId);
    const ctaTextEl = triggerCard ? triggerCard.querySelector(".club-cta span") : null;
    const prevCtaText = ctaTextEl ? ctaTextEl.textContent : "";
    const inPkView = Boolean(this.views.pkInvite && this.views.pkInvite.classList.contains("active"));
    const prevPkBtnText = this.btnAcceptPk ? this.btnAcceptPk.textContent : "";

    if (triggerCard) triggerCard.classList.add("is-loading");
    if (ctaTextEl) ctaTextEl.textContent = "加载题库...";
    if (inPkView && this.btnAcceptPk) {
      this.btnAcceptPk.disabled = true;
      this.btnAcceptPk.textContent = "题库加载中...";
    }
    if (this.topbarStatus && clubMeta) {
      this.topbarStatus.innerHTML = `<span class="status-pill">${clubMeta.name} · 题库加载中...</span>`;
    }

    try {
      await this.engine.startClub(clubId);
      const isPk = Boolean(this.pkChallenge && this.pkChallenge.clubId === clubId);
      trackEvent("exam_start", { club: clubId, is_pk: isPk });
      document.body.dataset.club = clubId;
      if (this.topbarStatus) {
        this.topbarStatus.innerHTML = isPk
          ? `<span class="status-pill">${this.engine.club.name} · 目标超越 ${this.pkChallenge.score} 分</span>`
          : `<span class="status-pill">${this.engine.club.name} · 考场进行中</span>`;
      }
      this._showStageIntro(1, () => {
        this._switchView("quiz");
        this._renderCurrentQuestion();
      });
    } catch {
      if (this.topbarStatus) {
        this.topbarStatus.innerHTML = `<span class="status-pill">24 题 · 深度鉴定</span>`;
      }
      if (inPkView && this.pkInviteDesc) {
        this.pkInviteDesc.textContent = "网络波动，题库加载失败，请点击下方按钮重试。";
      } else {
        this._showHomeToast("网络波动，题库加载失败，请再点一次重试");
      }
    } finally {
      this._isLoadingExam = false;
      if (triggerCard) triggerCard.classList.remove("is-loading");
      if (ctaTextEl) ctaTextEl.textContent = prevCtaText || "进入考场";
      if (this.btnAcceptPk) {
        this.btnAcceptPk.disabled = false;
        this.btnAcceptPk.textContent = prevPkBtnText || "接受挑战，立即开考";
      }
    }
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

    this.optionsList.classList.remove("is-locked");
    this.optionsList.innerHTML = "";
    q.options.forEach((optText, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `option-btn ${saved === optIdx ? "selected" : ""}`;
      btn.innerHTML = `
        <span class="option-key">${OPTION_KEYS[optIdx]}</span>
        <span>${optText}</span>
      `;
      this._on(btn, "click", () => this._handlePick(optIdx, btn));
      this.optionsList.appendChild(btn);
    });
  }

  _handlePick(optIdx, clickedBtn) {
    if (this.isTransitioning) return;
    const currentQ = this.engine.getCurrentQuestion();
    if (!currentQ) return;

    this.isTransitioning = true;
    if (this.optionsList) this.optionsList.classList.add("is-locked");

    this.engine.selectAnswer(optIdx);
    if (this.optionsList) {
      this.optionsList.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
    }
    if (clickedBtn) clickedBtn.classList.add("selected");
    if (this.questionCard) {
      this.questionCard.classList.remove("pulse-pick");
      void this.questionCard.offsetWidth;
      this.questionCard.classList.add("pulse-pick");
    }

    const prevStage = currentQ.stage;

    this._pickTimer1 = setTimeout(() => {
      if (this.questionCard) this.questionCard.classList.add("switching");
      this._pickTimer2 = setTimeout(() => {
        this.engine.currentIndex += 1;
        if (this.questionCard) this.questionCard.classList.remove("switching", "pulse-pick");

        if (this.engine.isFinished()) {
          this.isTransitioning = false;
          this._renderResult();
          return;
        }

        const nextQ = this.engine.getCurrentQuestion();
        const nextStage = nextQ ? nextQ.stage : prevStage;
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
      }, 170);
    }, 140);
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

    const isPk = Boolean(this.pkChallenge && this.pkChallenge.clubId === club.id);
    let pkResult = "none";
    if (isPk) {
      const diff = score - this.pkChallenge.score;
      this.resPkBanner.className = "pk-result-banner";
      if (diff > 0) {
        pkResult = "win";
        this.resPkBanner.classList.add("pk-win");
        this.resPkBanner.innerHTML = `${ICONS.check}<span>挑战成功 · 领先好友 +${diff} 分</span>`;
      } else if (diff === 0) {
        pkResult = "draw";
        this.resPkBanner.classList.add("pk-draw");
        this.resPkBanner.innerHTML = `<span>平分秋色 · 与好友同为 ${score} 分</span>`;
      } else {
        pkResult = "lose";
        this.resPkBanner.classList.add("pk-lose");
        this.resPkBanner.innerHTML = `<span>惜败好友 · 仅差 ${Math.abs(diff)} 分</span>`;
      }
    } else {
      this.resPkBanner.className = "pk-result-banner hidden";
      this.resPkBanner.innerHTML = "";
    }

    if (!isDemo) {
      trackEvent("exam_finish", {
        club: club.id,
        score,
        rank: rank.title,
        is_pk: isPk,
        pk_result: pkResult,
      });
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

  _setFeedbackType(type) {
    this._selectedFeedbackType = type;
    this.fbTypeGrid.querySelectorAll(".fb-type-chip").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.type === type);
    });
  }

  _openFeedbackModal(defaultType = "题目纠错", prefillClub = "") {
    this._setFeedbackType(defaultType);
    if (prefillClub && !this.fbClubInput.value.trim()) {
      this.fbClubInput.value = prefillClub;
    }
    this.fbStatusMsg.textContent = "";
    this.fbStatusMsg.className = "fb-status-msg";
    this.btnSubmitFeedback.disabled = false;
    this.btnSubmitFeedback.textContent = "提交反馈";
    this.feedbackModal.classList.remove("hidden");
  }

  async _handleFeedbackSubmit() {
    // 1. 防机器人蜜罐校验
    if (this.fbBotcheck && this.fbBotcheck.value) {
      this.feedbackModal.classList.add("hidden");
      return;
    }

    // 2. 30 秒防连刷节流
    const now = Date.now();
    if (now - this._lastFeedbackTs < FEEDBACK_COOLDOWN_MS) {
      const waitSec = Math.ceil((FEEDBACK_COOLDOWN_MS - (now - this._lastFeedbackTs)) / 1000);
      this.fbStatusMsg.textContent = `提交太频繁了，请 ${waitSec} 秒后再试`;
      this.fbStatusMsg.className = "fb-status-msg fb-err";
      return;
    }

    const club = this.fbClubInput.value.trim() || "未填写";
    const content = this.fbContentInput.value.trim();
    if (content.length < 2) {
      this.fbStatusMsg.textContent = "请至少填写 2 个字的具体内容";
      this.fbStatusMsg.className = "fb-status-msg fb-err";
      this.fbContentInput.focus();
      return;
    }

    // 3. 若尚未配置 Web3Forms Key，优雅提示并保留外部问卷兜底
    if (!FEEDBACK_ACCESS_KEY) {
      this.fbStatusMsg.textContent = "站内直投通道尚未配置密钥，可点击下方「打开外部问卷」提交";
      this.fbStatusMsg.className = "fb-status-msg fb-err";
      return;
    }

    this.btnSubmitFeedback.disabled = true;
    this.btnSubmitFeedback.textContent = "提交中...";
    this.fbStatusMsg.textContent = "";

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: FEEDBACK_ACCESS_KEY,
          subject: `[CLUB EXAM] ${this._selectedFeedbackType} · ${club}`,
          from_name: "CLUB EXAM 球迷反馈",
          type: this._selectedFeedbackType,
          club,
          message: content,
          page: window.location.href,
        }),
      });
      const data = await res.json();
      if (data && data.success) {
        this._lastFeedbackTs = Date.now();
        trackEvent("feedback_submit", { type: this._selectedFeedbackType, club });
        this.fbContentInput.value = "";
        this.fbStatusMsg.textContent = "已收到，多谢老哥的反馈！";
        this.fbStatusMsg.className = "fb-status-msg fb-ok";
        setTimeout(() => {
          this.feedbackModal.classList.add("hidden");
        }, 1100);
      } else {
        throw new Error("submit failed");
      }
    } catch {
      this.fbStatusMsg.textContent = "网络波动提交失败，可重试或点下方「外部问卷」提交";
      this.fbStatusMsg.className = "fb-status-msg fb-err";
    } finally {
      this.btnSubmitFeedback.disabled = false;
      this.btnSubmitFeedback.textContent = "提交反馈";
    }
  }

  _showToast(msg) {
    if (!this.toastMsg) return;
    this.toastMsg.textContent = msg;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      if (this.toastMsg) this.toastMsg.textContent = "";
    }, 3200);
  }

  _showHomeToast(msg) {
    if (!this.homeToast) return;
    this.homeToast.textContent = msg;
    clearTimeout(this._homeToastTimer);
    this._homeToastTimer = setTimeout(() => {
      if (this.homeToast) this.homeToast.textContent = "";
    }, 3200);
  }

  // TODO: 后续接入 Supabase 真实后端后，将本地缓存替换为云端计数接口
  _loadVotes() {
    return safeStorageGetJson(VOTE_STORAGE_KEY, {});
  }

  _saveVotes() {
    safeStorageSetJson(VOTE_STORAGE_KEY, this.votes);
  }

  _parsePkParam(raw) {
    if (!raw) return null;
    const match = /^([a-z_]+)-(\d{1,3})$/.exec(raw.trim());
    if (!match) return null;
    const clubId = match[1];
    const score = Number(match[2]);
    if (!CLUBS.some((c) => c.id === clubId)) return null;
    if (!Number.isInteger(score) || score < 0 || score > 100) return null;
    return { clubId, score };
  }

  async _checkUrlEntry() {
    const params = new URLSearchParams(window.location.search);
    const pk = this._parsePkParam(params.get("pk"));
    const demoClub = params.get("demo");

    if (demoClub && CLUBS.some((c) => c.id === demoClub)) {
      if (pk && pk.clubId === demoClub) {
        this.pkChallenge = pk;
      }
      try {
        await this.engine.startClub(demoClub);
        document.body.dataset.club = demoClub;
        const perfect = params.get("perfect") === "1";
        this.engine.questions.forEach((q, i) => {
          this.engine.answers[i] = perfect || i < 22 ? q.answer : (q.answer + 1) % 4;
        });
        this._renderResult(true);
        if (params.get("poster") !== "0" && this.btnExportPoster) {
          this.btnExportPoster.click();
        }
      } catch {
        this._showHomeToast("网络波动，演示题库加载失败，请刷新重试");
      }
      return;
    }

    if (pk) {
      this._showPkInvite(pk.clubId, pk.score);
    }
  }
}
