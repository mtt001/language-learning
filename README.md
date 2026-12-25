# 語言學習｜派遣女醫 X 日語經典台詞

iPhone / iPad 可加入主畫面的日語學習網頁 App，收錄 Doctor-X 593 句（第 1 篇為 200 句劇中台詞，其餘 393 句為延伸學習內容）與原創短劇 20 句，附日文、假名、中文翻譯與情境標籤。可搜尋、調整文字、複製台詞，以及用裝置日文語音逐句朗讀（慢速／較慢／正常）。首次開啟需要網路；成功載入後可離線閱讀。語音由 iOS / iPadOS 提供，請在系統語音設定下載日文語音以確保可播放。

## 經典旁白與深入學習

選取 Doctor-X 後，點「經典旁白」，可切換 S4E7 片頭長版（9 句）及片尾短版（4 句）。點「整段朗讀」會依序標示每句，讀到段尾才算一遍。預設 3 遍，開啟時沿用上方的語速和重複次數。切換版本、按停止或關閉視窗會中止播放。語音由裝置朗讀，省略穿插的角色對話。

第 132–200 句每集各選一句。點書本查看單字、文法、情境、JLPT 難度估計與延伸例句。原延伸課程從第 201 句起，既有學習進度仍按原識別碼保留。

## 加到主畫面

1. 用 iPhone 或 iPad 的 Safari 開啟網站。
2. 點「分享」→「加入主畫面」。
3. 從主畫面開啟後，即以獨立視窗使用。

此專案是瀏覽器 PWA，未打包成 App Store 原生安裝包。

## 台詞資料來源

- 有時間的劇中台詞：依 S1–S7 共 69 集的日文 CC／SDH 字幕逐集比對，第 1–131 句標示已查得的首次出現位置，第 132–200 句標示選用的 Netflix 日文 CC 字幕時間（2026-12-25 核對）。字幕清單來自 Jimaku、AJATT Subtitles 與 GitHub `Ajatt-Tools/kitsunekko-mirror`。
- 沒有時間的劇中台詞：依節目資料與劇評整理；未能確認者標「？」或「集數待查」。
- 中文翻譯、假名、JLPT 級數與教材為編輯整理或估計，不是字幕原文。
- 「延伸學習內容」不是劇中台詞，或查不到出處。

## 本機參考資料（給新的工作階段）

處理台詞、出處或翻譯前，先讀專案主資料夾的 `資料/`。它只存在本機，不在 Git 裡；在 worktree 工作時，`資料/` 位於主資料夾，不在 worktree 內（用 `git worktree list` 第一行找到主資料夾）。

- `資料/Doctor-X-132-200.md` 為 69 句與旁白審閱稿。原始字幕在 `資料/字幕/Doctor-X/`，`資料/DX200/` 保存教案、核對紀錄及驗證結果。
- `資料/doctor-x-100-sentences.md`：Doctor-X 劇中台詞 100 句，含假名、中文、第一次出現的集數與時間、JLPT 估計級數。

字幕來源網頁：

- Jimaku：<https://jimaku.cc/entry/2527>
- AJATT Subtitles：<https://subtitles.ajatt.top/drama_tv/doctor-x.-gekai-daimon-michiko.html>
- GitHub：<https://github.com/Ajatt-Tools/kitsunekko-mirror>，目錄 `subtitles/drama_tv/Doctor-X. Gekai Daimon Michiko`

`資料/` 請勿提交：此專案會公開發佈。
