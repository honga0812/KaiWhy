# KaiQuest 雲端擬真語音閘道（Cloudflare Worker + Azure Neural TTS）3 步驟啟用指南

這份 Worker 腳本 [`kaiquest-ai-gateway.js`](./kaiquest-ai-gateway.js) **100% 向下相容 KaiSpeak**，同時為 **KaiWhy** 提供超低延遲（~0.3 秒）的微軟神經網路女老師語音：

- **繁體中文（台灣）**：`zh-TW-HsiaoChenNeural`（溫暖自然的台灣女老師語氣；睡前電台自動降速 `-16%`）
- **簡體中文**：`zh-CN-XiaoxiaoNeural`（親切生動的女老師語氣）
- **英文老師**：`en-US-AriaNeural`（以及 KaiSpeak 原有的 `en-US-AnaNeural` / `en-US-GuyNeural`）
- **30 天 Cloudflare 邊緣快取**：同一句科普問答或睡前故事，全網小朋友重播時 **<0.2 秒秒出、零額外費用**！

---

## 步驟 1：免費申請 Microsoft Azure AI Speech（每月送 500,000 字元）

1. 前往 [Azure Portal](https://portal.azure.com/)，搜尋並建立 **Speech（語音服務）** 資源。
2. 選擇定價層：**Free F0（免費）** — 每月享有 **50 萬字元 Neural TTS 免費額度**（足夠家庭每天聽數千題！）。
3. 區域建議選 **`eastasia`**（香港/亞太低延遲）或 **`eastus`**。
4. 建立完成後，在左側選單點擊 **Keys and Endpoint**，複製：
   - **KEY 1** → 稍後填入 `AZURE_SPEECH_KEY`
   - **Location/Region**（例如 `eastasia`）→ 稍後填入 `AZURE_SPEECH_REGION`

---

## 步驟 2：更新現有的 `kaispeak-ai-gateway` Worker 程式碼

1. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com/) → 左側點選 **Workers & Pages** → 打開現有的 **`kaispeak-ai-gateway`**。
2. 點擊右上角 **Edit code（編輯程式碼）**。
3. 將本資料夾中 [`kaiquest-ai-gateway.js`](./kaiquest-ai-gateway.js) 的完整內容複製貼上覆蓋原有程式碼，點擊 **Deploy（部署）**。
   > ✅ 原有的 `GEMINI_API_KEY` 與 KaiSpeak 英文語音呼叫完全相容，不會影響 KaiSpeak 運作。

---

## 步驟 3：加入 Azure 金鑰 Secret（KaiWhy 自動無痛切換！）

1. 在 `kaispeak-ai-gateway` Worker 頁面點選 **Settings（設定） → Variables and Secrets（變數與密鑰）**。
2. 新增以下兩個 Secret（類型選 **Secret**）並點擊 **Deploy**：
   - `AZURE_SPEECH_KEY` = 你的 Azure Speech KEY 1
   - `AZURE_SPEECH_REGION` = 你的區域代碼（例如 `eastasia` 或 `eastus`）
   - *（可選備援）* `OPENAI_API_KEY` = 若有設定，當 Azure 暫時不可用時會自動改用 OpenAI `gpt-4o-mini-tts` / `tts-1`。

完成後 **無需重新部署 KaiWhy 前端**！重新整理 `https://honga0812.github.io/KaiWhy/`，全站所有問答卡、每日「你知道嗎？」、以及睡前晚安電台都會自動切換成 **0.3 秒微軟擬真女老師語音**！
