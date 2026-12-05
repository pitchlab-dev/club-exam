import { SITE_DISPLAY_URL, AUTHOR_XHS_NAME, AUTHOR_XHS_ID } from "../config.js?v=22";

/**
 * 2x 超清杂志封面级竖版晒图海报生成器（1080 × 1620 PNG）
 * 纯前端 Canvas 渲染，零依赖，适配朋友圈、小红书与球迷群
 */

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  let line = "";
  let curY = y;
  for (let i = 0; i < text.length; i++) {
    const testLine = line + text[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, curY);
      line = text[i];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src, timeoutMs = 4500) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    let settled = false;
    const img = new Image();
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    img.onload = () => finish(img.naturalWidth > 0 ? img : null);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

function drawQrCode(ctx, text, x, y, size) {
  if (typeof window.qrcode !== "function") return;
  try {
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    const pad = 10;
    const inner = size - pad * 2;
    const cell = inner / count;

    // 干净圆角白底衬托二维码，保证任意深色背景都秒扫
    drawRoundedRect(ctx, x, y, size, size, 16);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    ctx.fillStyle = "#0b0d12";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(
            x + pad + c * cell,
            y + pad + r * cell,
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }
  } catch {
    // 忽略二维码生成异常
  }
}

export async function exportResultPoster(canvas, report) {
  if (!canvas || !report || !report.club) {
    throw new Error("海报画布或成绩数据缺失");
  }
  const W = 1080;
  const H = 1620;

  try {
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("当前浏览器不支持 Canvas 2D 渲染");
    }

    const { club, score, rank, stageStats, certCode } = report;
    const crestImg = club.crest ? await loadImage(club.crest, 4500) : null;

    // 1. 深邃双色渐变底
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, club.posterBg[0]);
    bgGrad.addColorStop(1, club.posterBg[1]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. 双极光氛围光晕（贴合主队真实双色）
    const glow1 = ctx.createRadialGradient(W * 0.86, H * 0.14, 40, W * 0.86, H * 0.14, 620);
    glow1.addColorStop(0, club.accentSoft);
    glow1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    // 3. 精致球衣斜纹暗纹 + 大号背景队徽水印
    ctx.save();
    ctx.globalAlpha = 0.055;
    ctx.fillStyle = club.accent;
    for (let i = -H; i < W + H; i += 140) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 56, 0);
      ctx.lineTo(i - 280, H);
      ctx.lineTo(i - 336, H);
      ctx.closePath();
      ctx.fill();
    }
    if (crestImg) {
      try {
        ctx.globalAlpha = 0.06;
        ctx.drawImage(crestImg, W - 460, H - 720, 480, 480);
      } catch {
        // 忽略水印绘制异常，继续出图
      }
    }
    ctx.restore();

    // 4. 外框细描边
    drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 36);
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // 5. 顶栏俱乐部英文名 & 证书编号
    ctx.fillStyle = club.accent;
    ctx.font = "800 28px 'Segoe UI', 'PingFang SC', sans-serif";
    ctx.fillText(club.enName, 108, 148);

    ctx.fillStyle = "rgba(255,255,255,0.48)";
    ctx.font = "600 22px 'Segoe UI', sans-serif";
    ctx.fillText(`OFFICIAL CREDENTIAL · #${certCode}`, 108, 188);

    // 右上角官方高清队徽（加载失败自动降级为队名缩写，不阻塞出图）
    drawRoundedRect(ctx, W - 224, 96, 118, 118, 28);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.stroke();
    let drewCrest = false;
    if (crestImg) {
      try {
        ctx.drawImage(crestImg, W - 210, 110, 90, 90);
        drewCrest = true;
      } catch {
        drewCrest = false;
      }
    }
    if (!drewCrest) {
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 32px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(club.monogram, W - 165, 166);
      ctx.textAlign = "left";
    }

    // 6. 主队大标题
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 54px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(`${club.name} · 死忠度大考`, 108, 300);

    // 7. 巨大视觉核心分数
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 210px 'Segoe UI', sans-serif";
    ctx.fillText(String(score), 102, 530);

    const scoreWidth = ctx.measureText(String(score)).width;
    ctx.fillStyle = "rgba(255,255,255,0.36)";
    ctx.font = "700 46px 'Segoe UI', sans-serif";
    ctx.fillText("/ 100", 120 + scoreWidth, 520);

    // 8. 热梗段位称号胶囊
    ctx.font = "800 40px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    const badgeText = rank.title;
    const badgeW = ctx.measureText(badgeText).width + 76;
    drawRoundedRect(ctx, 108, 582, badgeW, 78, 39);
    ctx.fillStyle = club.accent;
    ctx.fill();
    ctx.fillStyle = club.id === "city" ? "#071018" : "#ffffff";
    ctx.fillText(badgeText, 146, 635);

    // 9. 专属判词
    ctx.fillStyle = "rgba(245,247,251,0.88)";
    ctx.font = "500 32px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    let nextY = wrapText(ctx, rank.verdict, 108, 728, W - 216, 54);

    // 分割线
    nextY = Math.max(nextY + 24, 920);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(108, nextY);
    ctx.lineTo(W - 108, nextY);
    ctx.stroke();

    // 10. 四阶段得分细项条
    let barY = nextY + 64;
    for (const st of stageStats) {
      const pct = st.total > 0 ? st.correct / st.total : 0;
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.font = "600 26px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillText(st.name, 108, barY);

      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`${st.correct} / ${st.total}`, W - 108, barY);
      ctx.textAlign = "left";

      drawRoundedRect(ctx, 108, barY + 18, W - 216, 14, 7);
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fill();

      if (pct > 0) {
        drawRoundedRect(ctx, 108, barY + 18, Math.max(18, (W - 216) * pct), 14, 7);
        const bGrad = ctx.createLinearGradient(108, 0, W - 108, 0);
        bGrad.addColorStop(0, club.accent);
        bGrad.addColorStop(1, club.accent2);
        ctx.fillStyle = bGrad;
        ctx.fill();
      }
      barY += 86;
    }

    // 11. 底部认证卡 + 右下角扫码直达二维码
    const footerY = H - 252;
    const footerH = 156;
    drawRoundedRect(ctx, 108, footerY, W - 216, footerH, 24);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 32px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(`${club.name} · 死忠认证`, 140, footerY + 54);

    ctx.fillStyle = club.accent;
    ctx.font = "600 23px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(`击败了 ${rank.beat} 同队球迷 · 长按扫码来测`, 140, footerY + 94);

    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "600 21px 'Segoe UI', 'PingFang SC', sans-serif";
    ctx.fillText(SITE_DISPLAY_URL, 140, footerY + 132);

    const siteUrl = `${window.location.origin}${window.location.pathname}`;
    const qrSize = 118;
    drawQrCode(ctx, siteUrl, W - 108 - qrSize - 20, footerY + (footerH - qrSize) / 2, qrSize);

    // 底部极简作者署名 + 网站标识
    ctx.fillStyle = "rgba(255,255,255,0.44)";
    ctx.font = "600 20px 'PingFang SC', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    const authorFooter = AUTHOR_XHS_ID
      ? `小红书搜 ${AUTHOR_XHS_NAME} (${AUTHOR_XHS_ID})  ·  ${SITE_DISPLAY_URL}`
      : `CLUB EXAM · PITCHLAB · ${SITE_DISPLAY_URL}`;
    ctx.fillText(authorFooter, W / 2, H - 58);
    ctx.textAlign = "left";

    const dataUrl = canvas.toDataURL("image/png");
    if (!dataUrl || dataUrl.length < 100) {
      throw new Error("海报导出数据为空");
    }

    return {
      dataUrl,
      filename: `ClubExam_${club.id}_${score}pts.png`,
    };
  } catch (err) {
    throw new Error(err && err.message ? err.message : "海报渲染异常");
  }
}
