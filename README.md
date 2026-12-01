# ShiftPilot

員工請假、排班與資源預約的內部系統，附中文問答助理：可以用中文查資料，也可以請助理代為預約會議或請假。

![問答助理示範：查班表、約會議並在確認卡上確認](docs/media/demo.gif)

## 功能

- **組織**：部門、員工、行事曆
- **資源預約**：會議室、設備、公務車；同一資源同一時段不會被重複預約
- **請假**：假別、餘額、依班別試算時數、簽核
- **排班**：班別、週班表、單日調整
- **權限與稽核**：登入、角色、稽核紀錄
- **中文問答助理**：右側面板可以查詢、條列總結，也能代為預約、改期、取消會議或請假；送出前由使用者在確認卡上確認

## 技術亮點

- **模型寫的 SQL 跑在沙盒裡**：只在沙盒帳號 `qa_sandbox` 的連線上執行，讀不到真實資料表，只看得到每題複製進去、提問者有權看的資料。
- **助理只提議、不寫入**：提議顯示成確認卡，按下確認後才由前端呼叫既有 API，所以權限、衝突檢查與稽核都跟手動操作一樣。
- **先判斷意圖再給工具**：每一題先由決策模型 Jev 判斷要查詢還是辦事，再只給 LLM 那一組工具。
- **自建評測集**：固定的公司資料，dev 40 題、test 25 題，每題指定提問者；test 題由另一個 agent 出題後凍結，調整 prompt 時只看 dev。

## 成果

| 2026-11-24，Claude Haiku 5.5 | dev（人工標註回答） | test（SQL 執行結果） |
|---|---|---|
| 助理＋Jev | 38/40 | 22/25 |
| agent（tool calling） | 38/40 | 23/25 |

- 本機 qwen2.5:3b 的起點分數是 dev 20/40、test 7/25。
- 意圖判斷：dev 64 題全對（查詢 40、預約 8、改期或取消 8、請假或撤回 8）。
- 評測方法、各版本對照與花費見 [docs/evals.md](docs/evals.md)。

## 快速啟動

需要 Docker。

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }   # 已經有 .env 就不要蓋掉；新的 .env 要把兩組 change-me 密碼改成自己的值（只用英文和數字）
docker compose up -d --build --wait        # 第一次要建置映像檔；第一次建立資料庫可能要好幾分鐘
docker compose exec app python -m app.cli createUser --email admin@example.com --role admin   # 建立第一個管理員，會互動輸入兩次密碼
docker compose exec app python -m app.cli seedDemo                                            # 選用：示範的部門、員工、資源、排程
```

打開 <http://127.0.0.1:8000/>，用剛建的管理員登入。

- 只綁 `127.0.0.1`：目前沒有 HTTPS，不能對區網或外網開放。
- **啟動失敗**：`--wait` 會回報 unhealthy；看原因用 `docker compose logs app`。
- 問答需要另外設定沙盒帳號與模型。更新、改 port、舊資料表等注意事項見 [docs/setup.md](docs/setup.md)。

更多文件：[助理模式](docs/assistant.md)、[demo 腳本](docs/demo.md)。

## 技術架構

FastAPI + PostgreSQL（後端）、React + Vite（前端）、Docker Compose；問答模型可用本機 Ollama，或經 OpenRouter 用雲端模型；意圖判斷用 TypeSafe 的 Jev。

## 開發

- 後端：見 `backend/README.md`
- 前端：見 `frontend/README.md`

```powershell
cd backend; python -m pytest -q; cd ..     # 需要先 docker compose up -d --wait postgres；約 6 分鐘
cd frontend; npm test; cd ..               # 不需要資料庫
```

## 目錄

| 路徑 | 內容 |
|---|---|
| `backend/` | API、資料庫遷移、指令列（建帳號、示範資料）、測試 |
| `frontend/` | 畫面 |
| `docker/` | PostgreSQL 第一次啟動時建立 app 帳號與資料庫的 script |
| `docs/` | 啟動設定、助理模式、demo 腳本、評測結果 |
| `docs/superpowers/` | 設計文件（specs）與實作計畫（plans） |
| `prototype/` | 外觀原型（一次性，只當參考） |
| `legacy/` | 舊版 Streamlit + text2sql，不維護、不跑測試；問答已在新系統重做，這裡只留作對照 |

## 已知限制

- 稽核紀錄「只能新增」目前靠資料庫權限，應用程式的資料庫帳號自己仍能把權限加回來，要另一個擁有者角色才會真的鎖死。
- 登入失敗 5 次會鎖帳號 15 分鐘，目前沒有解鎖指令。
