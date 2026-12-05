import { CLUBS, STAGES } from "../data/clubs.js?v=21";
import { QUESTIONS_BARCA } from "../data/questions/barca.js?v=21";
import { QUESTIONS_REAL_MADRID } from "../data/questions/real_madrid.js?v=21";
import { QUESTIONS_CITY } from "../data/questions/city.js?v=21";
import { QUESTIONS_BAYERN } from "../data/questions/bayern.js?v=21";
import { QUESTIONS_MAN_UTD } from "../data/questions/man_utd.js?v=21";
import { QUESTIONS_LIVERPOOL } from "../data/questions/liverpool.js?v=21";
import { QUESTIONS_PSG } from "../data/questions/psg.js?v=21";
import { QUESTIONS_ATLETICO } from "../data/questions/atletico.js?v=21";
import { QUESTIONS_ARSENAL } from "../data/questions/arsenal.js?v=21";
import { QUESTIONS_AC_MILAN } from "../data/questions/ac_milan.js?v=21";
import { QUESTIONS_INTER } from "../data/questions/inter.js?v=21";
import { QUESTIONS_ARGENTINA } from "../data/questions/argentina.js?v=21";
import { QUESTIONS_CHELSEA } from "../data/questions/chelsea.js?v=21";
import { QUESTIONS_DORTMUND } from "../data/questions/dortmund.js?v=21";
import { QUESTIONS_TOTTENHAM } from "../data/questions/tottenham.js?v=21";

const QUESTION_BANK = {
  barca: QUESTIONS_BARCA,
  real_madrid: QUESTIONS_REAL_MADRID,
  city: QUESTIONS_CITY,
  bayern: QUESTIONS_BAYERN,
  man_utd: QUESTIONS_MAN_UTD,
  liverpool: QUESTIONS_LIVERPOOL,
  psg: QUESTIONS_PSG,
  atletico: QUESTIONS_ATLETICO,
  arsenal: QUESTIONS_ARSENAL,
  ac_milan: QUESTIONS_AC_MILAN,
  inter: QUESTIONS_INTER,
  argentina: QUESTIONS_ARGENTINA,
  chelsea: QUESTIONS_CHELSEA,
  dortmund: QUESTIONS_DORTMUND,
  tottenham: QUESTIONS_TOTTENHAM,
};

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

  startClub(clubId) {
    const club = CLUBS.find((c) => c.id === clubId);
    const bank = QUESTION_BANK[clubId];
    if (!club || !bank) {
      throw new Error(`未找到主队或题库: ${clubId}`);
    }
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
