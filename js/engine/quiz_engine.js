import { CLUBS, STAGES } from "../data/clubs.js?v=22";

// 按需动态加载注册表：首页选队前零题库网络请求
const QUESTION_LOADERS = {
  barca: () => import("../data/questions/barca.js?v=22").then((m) => m.QUESTIONS_BARCA),
  real_madrid: () => import("../data/questions/real_madrid.js?v=22").then((m) => m.QUESTIONS_REAL_MADRID),
  city: () => import("../data/questions/city.js?v=22").then((m) => m.QUESTIONS_CITY),
  bayern: () => import("../data/questions/bayern.js?v=22").then((m) => m.QUESTIONS_BAYERN),
  man_utd: () => import("../data/questions/man_utd.js?v=22").then((m) => m.QUESTIONS_MAN_UTD),
  liverpool: () => import("../data/questions/liverpool.js?v=22").then((m) => m.QUESTIONS_LIVERPOOL),
  psg: () => import("../data/questions/psg.js?v=22").then((m) => m.QUESTIONS_PSG),
  atletico: () => import("../data/questions/atletico.js?v=22").then((m) => m.QUESTIONS_ATLETICO),
  arsenal: () => import("../data/questions/arsenal.js?v=22").then((m) => m.QUESTIONS_ARSENAL),
  ac_milan: () => import("../data/questions/ac_milan.js?v=22").then((m) => m.QUESTIONS_AC_MILAN),
  inter: () => import("../data/questions/inter.js?v=22").then((m) => m.QUESTIONS_INTER),
  argentina: () => import("../data/questions/argentina.js?v=22").then((m) => m.QUESTIONS_ARGENTINA),
  chelsea: () => import("../data/questions/chelsea.js?v=22").then((m) => m.QUESTIONS_CHELSEA),
  dortmund: () => import("../data/questions/dortmund.js?v=22").then((m) => m.QUESTIONS_DORTMUND),
  tottenham: () => import("../data/questions/tottenham.js?v=22").then((m) => m.QUESTIONS_TOTTENHAM),
};

const QUESTION_CACHE = new Map();
const INFLIGHT_LOADS = new Map();

function loadQuestionsWithTimeout(clubId, timeoutMs = 10000) {
  if (QUESTION_CACHE.has(clubId)) {
    return Promise.resolve(QUESTION_CACHE.get(clubId));
  }
  if (INFLIGHT_LOADS.has(clubId)) {
    return INFLIGHT_LOADS.get(clubId);
  }
  const loader = QUESTION_LOADERS[clubId];
  if (!loader) {
    return Promise.reject(new Error(`未找到主队题库: ${clubId}`));
  }

  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error("题库加载超时，请检查网络后重试"));
    }, timeoutMs);
  });

  const task = Promise.race([Promise.resolve().then(loader), timeoutPromise])
    .then((bank) => {
      clearTimeout(timerId);
      if (!Array.isArray(bank) || bank.length === 0) {
        throw new Error(`题库数据异常: ${clubId}`);
      }
      QUESTION_CACHE.set(clubId, bank);
      INFLIGHT_LOADS.delete(clubId);
      return bank;
    })
    .catch((err) => {
      clearTimeout(timerId);
      INFLIGHT_LOADS.delete(clubId);
      throw err;
    });

  INFLIGHT_LOADS.set(clubId, task);
  return task;
}

/**
 * 纯业务计分引擎（与 DOM 完全解耦）
 */
export class QuizEngine {
  constructor() {
    this.club = null;
    this.questions = [];
    this.answers = [];
    this.currentIndex = 0;
  }

  async startClub(clubId) {
    const club = CLUBS.find((c) => c.id === clubId);
    if (!club) {
      throw new Error(`未找到主队: ${clubId}`);
    }
    const bank = await loadQuestionsWithTimeout(clubId);
    this.club = club;
    this.questions = bank;
    this.answers = new Array(bank.length).fill(null);
    this.currentIndex = 0;
  }

  getCurrentQuestion() {
    return this.questions[this.currentIndex];
  }

  getStageInfo(stageId) {
    return STAGES.find((s) => s.id === stageId) || STAGES[0];
  }

  selectAnswer(optionIndex) {
    this.answers[this.currentIndex] = optionIndex;
  }

  isFinished() {
    return this.currentIndex >= this.questions.length;
  }

  evaluate() {
    let rawScore = 0;
    let correctCount = 0;

    const stageStats = STAGES.map((st) => ({
      id: st.id,
      name: st.short,
      correct: 0,
      total: 0,
    }));

    const details = this.questions.map((q, idx) => {
      const picked = this.answers[idx];
      const isCorrect = picked === q.answer;
      const st = this.getStageInfo(q.stage);
      const stat = stageStats.find((s) => s.id === q.stage);
      if (stat) {
        stat.total += 1;
      }
      if (isCorrect) {
        correctCount += 1;
        rawScore += st.pointsEach;
        if (stat) stat.correct += 1;
      }
      return {
        index: idx + 1,
        stage: q.stage,
        q: q.q,
        options: q.options,
        picked,
        answer: q.answer,
        isCorrect,
        explain: q.explain,
      };
    });

    const finalScore = Math.min(100, Math.round(rawScore));
    const rank =
      this.club.ranks.find((r) => finalScore >= r.min) ||
      this.club.ranks[this.club.ranks.length - 1];

    const certCode = `${this.club.monogram}-${String(finalScore).padStart(2, "0")}${Math.floor(1000 + Math.random() * 9000)}`;

    return {
      club: this.club,
      score: finalScore,
      correctCount,
      totalCount: this.questions.length,
      rank,
      stageStats,
      details,
      certCode,
    };
  }
}
