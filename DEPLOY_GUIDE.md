# Mushroom Bot 正式公网域名 10 分钟上线指南（Railway / Zeabur）

本目录已内置生产级 `Dockerfile`、团队密码门禁（`/login` + `middleware.ts`）与云端环境变量解耦，按以下 4 步即可拥有 `https://app.你的域名.com` 给自己和团队随时随地使用。

## 第 1 步：把 `mushroom-bot` 推上 GitHub 私有仓库
```bash
cd /Users/roo/.gemini/antigravity/scratch/mushroom-bot
git init
git add .
git commit -m "chore: production docker & team auth ready"
# 在 GitHub 新建一个 Private 仓库（例如 mushroom-bot），然后推送：
git remote add origin https://github.com/<你的用户名>/mushroom-bot.git
git branch -M main
git push -u origin main
```

## 第 2 步：在 Railway（或 Zeabur）一键部署
1. 登录 [Railway.app](https://railway.app/)（或 [Zeabur.com](https://zeabur.com/)）→ **New Project → Deploy from GitHub repo** → 选中 `mushroom-bot`。
2. 平台会自动识别根目录的 **`Dockerfile`** 开始构建（约 2 分钟）。
3. **关键一步（挂持久化硬盘防丢图）**：在服务设置里点击 **Volumes → Add Volume**，将 Mount Path 填为 **`/app/data`**。

## 第 3 步：填写环境变量（Variables）
在 Railway / Zeabur 的 **Variables** 面板填入（参考 `.env.example`）：
- `MUSHROOM_ACCESS_PASSWORD` = 你给团队设定的登录密码（**必填！填完后整站与所有 API 自动开启密码保护**）
- `OPENAI_API_KEY` = 你的 OpenAI API Key（供 AI 广告文案工坊使用）
- `SEO_WRITER_URL` = 你的 `seo-writer` 公网/内网地址（如需在线联动 SEO 中心）

## 第 4 步：绑定你的正式 HTTPS 域名
1. 在服务的 **Settings → Networking → Custom Domain** 输入你的子域名（例如 `studio.leftglowing.com` 或 `app.mushroombot.io`）；
2. 复制平台给你的 **CNAME 记录**，去你的域名服务商（Cloudflare / Namecheap / GoDaddy / Shopify Domains）添加一条 CNAME 解析；
3. 等待 1–3 分钟自动签发免费 SSL 证书，访问 `https://studio.leftglowing.com` 输入密码即可团队协作使用！
