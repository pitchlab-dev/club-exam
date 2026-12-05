/**
 * CLUB EXAM 全局配置常量（上线运营时只需修改此文件）
 */

// 晒图海报底部展示的清晰易读访问地址（无 https:// 前缀更简洁）
export const SITE_DISPLAY_URL = "club-exam.pages.dev";

// 站内极简暗黑反馈弹窗静默提交 Key（Web3Forms 前端公开表单 ID，直投邮箱）
export const FEEDBACK_ACCESS_KEY = "6ebb2390-9533-4c17-802b-4f57098427a3";

// 备用外部问卷链接（未配置上方 Key 或网络异常时兜底使用）
export const FEEDBACK_FORM_URL = "https://wj.qq.com/s2/28941631/4mu2/";

// 结果页「Phase 2 主队浏览器新标签页 / 新功能预约」导流链接（现在优先走站内极速弹窗）
export const NEXT_PRODUCT_URL = "https://wj.qq.com/s2/28941631/4mu2/";

// 作者自媒体名片配置（首页页脚、结果页、关注弹窗与晒图海报共用）
export const AUTHOR_XHS_NAME = "第十二人实验室";
export const AUTHOR_XHS_ID = "27760202772";
// 后续注册好微信公众号后，填入名称与二维码图片路径（如 "./assets/wechat-qr.png"）即可在弹窗中自动显示
export const AUTHOR_WECHAT_MP_NAME = "公众号 · 第十二人实验室";
export const AUTHOR_WECHAT_QR = "./assets/wechat-qr.png";
