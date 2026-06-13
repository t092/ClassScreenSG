# Firebase 雲端儲存整合計畫書

## 1. 目標

為 FOCUS SpeGift（Classroom Screen）加入雲端儲存功能，讓教師能將版面設定（Widget 佈局、背景設定、白板內容、名單資料）儲存至 Firebase 雲端，實現跨裝置同步與備份。

---

## 2. 使用服務

| 服務 | 用途 | 免費額度 (Spark 方案) |
|---|---|---|
| **Firebase Authentication** | 教師身份驗證（email + 密碼） | 無限制 |
| **Cloud Firestore** | 儲存版面資料、名單 | 1GB 儲存 / 10GB 月流量 / 50K 讀取 / 20K 寫入/天 |

**Firebase Spark 免費方案特色：**
- 不需綁定信用卡即可使用（部分地區）
- 上述額度對教室使用場景非常充裕（一位教師每天寫入次數遠低於 20K）
- 如未來需要擴充，可無痛升級至 Blaze 方案（用量付費）

---

## 3. 系統架構

```
┌─────────────────────────────────────────────┐
│                 瀏覽器                        │
│  ┌──────────┐    ┌──────────────────────┐   │
│  │localStorage│    │   Firebase SDK       │   │
│  │ (本地備份)  │    │  (Auth + Firestore)  │   │
│  └──────────┘    └─────────┬────────────┘   │
│                            │                 │
└────────────────────────────┼─────────────────┘
                             │ HTTPS
                    ┌────────▼────────┐
                    │   Firebase       │
                    │  ┌───────────┐  │
                    │  │ Firestore  │  │
                    │  │ (雲端資料庫)│  │
                    │  └───────────┘  │
                    │  ┌───────────┐  │
                    │  │ Auth       │  │
                    │  │ (身份驗證) │  │
                    │  └───────────┘  │
                    └─────────────────┘
```

**設計原則：**
- localStorage 仍保留作為本地快取與離線備份
- Firebase 作為「雲端同步層」，在既有功能上添加，不取代原有儲存
- 教師可選擇性使用雲端功能，不影響既有操作

---

## 4. 資料模型 (Firestore)

```
集合: teachers/
  文件: {教師Email}
    ├── layouts: MAP
    │   ├── "佈局名稱A": {
    │   │     widgets: [ { type, x, y, w, h, minimized, state }, ... ],
    │   │     background: { type, value, brightness },
    │   │     whiteboard: { elements, theme, showGrid, ... },
    │   │     savedAt: "2025-01-15T10:30:00Z"
    │   │   }
    │   └── "佈局名稱B": { ... }
    │
    ├── nameLists: MAP
    │   ├── "一班": "王小明\n張大華\n..."
    │   └── "二班": "陳小美\n..."
    │
    └── activeState: {
          widgets: [ ... ],        // 當前 Widget 狀態
          background: { ... },     // 當前背景
          whiteboard: { ... },     // 當前白板
          lastSynced: TIMESTAMP
        }
```

---

## 5. 整合方案

### 5.1 驗證方式
- 使用 Firebase Auth **email + 密碼** 登入
- 教師自行註冊帳號，以 email 作為身份識別
- 登入後自動載入雲端資料

### 5.2 功能整合

| 功能 | 本地 (現有) | 雲端 (新增) |
|---|---|---|
| 儲存 Layout | localStorage | Firestore (手動上傳) |
| 載入 Layout | localStorage | Firestore (顯示雲端列表) |
| 刪除 Layout | localStorage | Firestore |
| 當前狀態自動保存 | localStorage (5秒) | Firestore (可選，點按同步) |
| 名單管理 | localStorage | Firestore |
| 背景設定 | localStorage | 隨 Layout 同步 |

### 5.3 UI 整合
- 工具列右側新增雲端圖示按鈕（登入/登出）
- 登入後，儲存/載入 Layout 對話框顯示「雲端」分頁
- 狀態列顯示同步狀態

---

## 6. 實作步驟

### Step 1：Firebase 專案設定
1. 前往 [Firebase Console](https://console.firebase.google.com)
2. 建立新專案（或使用既有專案）
3. 啟用 **Authentication** → 選擇「Email/Password」登入方式
4. 啟用 **Cloud Firestore** → 選擇測試模式（後續可設定安全規則）
5. 在專案設定中取得 Web App 的 Firebase Config

### Step 2：整合 SDK
- 在 `index.html` 加入 Firebase SDK CDN
- 在 `app.js` 加入 Firebase 初始化程式碼（使用 config 物件）

### Step 3：實作雲端功能
- 雲端登入/登出
- 雲端儲存/載入/刪除 Layout
- 雲端同步目前狀態
- 雲端同步名單

### Step 4：UI 調整
- 工具列新增雲端按鈕
- 修改 Layout 管理對話框，加入雲端列表
- 加入登入對話框

### Step 5：測試
- 確認登入/登出流程
- 測試跨裝置同步
- 確認離線時 localStorage 仍正常運作

---

## 7. 安全規則 (Firestore)

建議 Firestore 安全規則（僅允許本人存取自己的資料）：

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /teachers/{teacherId} {
      allow read, write: if request.auth != null 
                         && request.auth.uid == teacherId;
    }
  }
}
```

---

## 8. 免費方案限制與注意事項

| 項目 | 限制 | 備註 |
|---|---|---|
| **儲存空間** | 1GB | 每位教師資料 < 1MB，非常充裕 |
| **讀取次數** | 50,000次/天 | 每載入頁面約 2-3 次讀取 |
| **寫入次數** | 20,000次/天 | 每手動儲存 1 次寫入 |
| **刪除次數** | 20,000次/天 | |
| **同時連線** | 100 | 教室使用場景遠低於此 |

**注意事項：**
- 圖片背景使用 data URL 時體積很大，建議改用 URL 或限制圖片大小
- Firebase 免費方案不支援 Cloud Functions，若需要自動化功能需升級
- 如要讓多位教師共用同一台電腦，需實作登入/登出切換功能
- 建議在程式碼中妥善處理 Firebase 初始化失敗的情況，確保不影響本地功能

---

## 9. 未來擴充方向

- **Google 帳號登入**：增加 OAuth 登入，簡化流程
- **自動同步**：偵測網路連線後自動同步
- **即時協作**：利用 Firestore 即時監聽功能，實現多裝置即時同步
- **分享佈局**：產生分享連結，讓其他教師套用相同設定
- **用量儀表板**：顯示雲端儲存使用情況
