# 📚 GCP デプロイメント完全手順書

## 目次

- [はじめに](#はじめに)
- [📍 進捗トラッカー](#進捗トラッカー)
- [Part 1: 事前準備（40-50分）](#part-1-事前準備40-50分)
- [Part 2: Google OAuth設定（20分）](#part-2-google-oauth設定20分)
- [Part 3: Dockerイメージ作成（30分）](#part-3-dockerイメージ作成30分)
- [Part 4: Cloud SQL設定（30分）](#part-4-cloud-sql設定30分)
- [Part 5: Secret Manager & KMS設定（20分）](#part-5-secret-manager--kms設定20分)
- [Part 6: Cloud Buildでイメージビルド（20分）](#part-6-cloud-buildでイメージビルド20分)
- [Part 7: Cloud Runデプロイ（40分）](#part-7-cloud-runデプロイ40分)
- [Part 8: データベースマイグレーション（15分）](#part-8-データベースマイグレーション15分)
- [Part 9: 動作確認（15分）](#part-9-動作確認15分)
- [Part 10: トラブルシューティング](#part-10-トラブルシューティング)

---

## はじめに

このガイドは、**Google Cloud Platform（GCP）にコードレビューアプリケーションをデプロイするための完全な手順書**です。
GCPアカウントをまだ持っていない方でも、ゼロから本番環境まで構築できるように、すべてのステップを詳細に説明しています。

### 🎯 このガイドで実現できること

- GCPアカウントの作成（$300の無料クレジット取得）
- Next.js 15 + FastAPI アプリケーションのコンテナ化
- Cloud RunとCloud SQLを使用したサーバーレスデプロイ
- Google OAuth 2.0認証の設定
- セキュアなAPIキー管理（Cloud KMS）
- 本番環境での動作確認

### ⏱ 推定所要時間

- **初回実施**: 4-5時間
- **2回目以降**: 2-3時間
- **経験者**: 1-2時間

**Part別の所要時間**:
- Part 1（事前準備）: 40-50分
- Part 2（Google OAuth）: 20分
- Part 3（Docker）: 30分
- Part 4（Cloud SQL）: 30分
- Part 5（Secret Manager & KMS）: 20分
- Part 6（Cloud Build）: 20分
- Part 7（Cloud Run）: 40分
- Part 8（マイグレーション）: 15分
- Part 9（動作確認）: 15分

### 💰 費用について

- **無料トライアル期間（90日間）**: $300クレジット内で無料
- **本番運用後の月額費用**: 約¥3,000-6,000
  - Cloud Run: ¥1,500-3,000
  - Cloud SQL: ¥1,000-2,000
  - その他: ¥500-1,000

### ⚠️ 重要な注意事項

1. **クレジットカード登録が必要**（本人確認用、自動課金はされません）
2. **90日後または$300使い切り後**は手動でアップグレードが必要
3. **無料期間終了後も30日間**はデータ復旧可能

---

## 📍 進捗トラッカー

**現在の進捗状況をチェックしてください**：

```
Part 1: 事前準備（40-50分）                 [ ] 完了
├─ 1.1 GCPアカウント作成                    [ ] 完了
├─ 1.2 gcloud CLIインストール               [ ] 完了
├─ 1.3 プロジェクト作成と初期設定           [ ] 完了
│  ├─ gcloud init実行                      [ ] 完了
│  ├─ プロジェクト作成                      [ ] 完了
│  ├─ リージョン/ゾーン設定                 [ ] 完了
│  ├─ 請求アカウントリンク                  [ ] 完了
│  └─ API有効化                            [ ] 完了
└─ 1.4 必要なツールの確認                   [ ] 完了

Part 2: Google OAuth設定（20分）            [ ] 未着手
Part 3: Dockerイメージ作成（30分）          [ ] 未着手
Part 4: Cloud SQL設定（30分）               [ ] 未着手
Part 5: Secret Manager & KMS設定（20分）    [ ] 未着手
Part 6: Cloud Buildでイメージビルド（20分） [ ] 未着手
Part 7: Cloud Runデプロイ（40分）           [ ] 未着手
Part 8: データベースマイグレーション（15分）[ ] 未着手
Part 9: 動作確認（15分）                    [ ] 未着手
Part 10: トラブルシューティング             参照用
```

> 💡 **ヒント**: 各Partのチェックボックスに`x`を入れて進捗を管理してください（例: `[x] 完了`）

---

  PROJECT_ID="sacred-sol-475115-e2"
  PROJECT_NUMBER="110956766371"
  REGION="asia-northeast1"
  ZONE="asia-northeast1-a"
  BILLING_ACCOUNT_ID="0133CB-EFC001-D13A8A"

## Part 1: 事前準備（40-50分）

> ⚠️ **重要: 既にGCPを使用している場合**
>
> GCPの無料トライアル（$300クレジット）は**アカウントごとに1回のみ**です。
> 既に別のプロジェクトで無料トライアルを使用している場合、新規プロジェクトでは適用されません。
>
> **既存プロジェクトがある場合**:
> - `gcloud init` で「[1] existing-project-name」を選択
> - 既存プロジェクトを使用することを推奨
> - 新規プロジェクトを作成した場合、本手順書の「付録A: プロジェクト切り替え手順」を参照

### 1.1 GCPアカウント作成（10分）

#### ステップ1: アカウント作成ページへアクセス

1. ブラウザで https://cloud.google.com/free にアクセス
2. 「**無料で開始**」ボタンをクリック

> 📝 **メモ**: 既にGoogleアカウント（Gmail）をお持ちの場合は、それを使用できます。新規作成も可能です。

#### ステップ2: 利用規約への同意

以下の項目を確認してチェック：
- ✅ 利用規約に同意します
- ✅ メール配信を希望します（任意）

#### ステップ3: アカウント情報の入力

**必要な情報**:
```
国: 日本
アカウントタイプ: 個人
氏名: [あなたの名前]
住所: [あなたの住所]
電話番号: [あなたの電話番号]
```

#### ステップ4: お支払い情報の設定

**クレジットカード情報を入力**:
```
カード番号: [あなたのカード番号]
有効期限: MM/YY
CVV: [3桁のセキュリティコード]
カード名義: [カード記載の名前]
```

> ⚠️ **重要**:
> - **自動課金はされません**（無料トライアル期間中）
> - **¥100-200程度の確認用請求**が一時的に発生しますが、すぐに返金されます
> - **90日経過または$300使い切り**後も、手動でアップグレードしない限り課金されません

#### ステップ5: 無料トライアルの開始

「**無料トライアルを開始**」ボタンをクリックして完了！

> ✅ **確認ポイント**:
> - Google Cloud Console（https://console.cloud.google.com）にアクセスできる
> - 画面上部に「**$300クレジット**」と表示されている

### 1.2 gcloud CLI インストール（15分）

Google Cloud CLIは、GCPリソースをコマンドラインから管理するためのツールです。

#### Windows の場合

1. **インストーラーのダウンロード**
   ```
   https://dl.google.com/dl/cloudsdk/channels/rapid/GoogleCloudSDKInstaller.exe
   ```

2. **インストーラーの実行**
   - ダウンロードした `GoogleCloudSDKInstaller.exe` をダブルクリック
   - セキュリティ警告が出たら「実行」を選択

3. **インストール設定**
   - ✅ **Install Bundled Python** を選択（Python自動インストール）
   - ✅ **Add gcloud to PATH** を選択
   - ✅ **Run gcloud init** を選択

4. **初期設定の開始**
   - インストール完了後、自動的にコマンドプロンプトが開きます

#### macOS の場合

**Intel Mac の場合**:
```bash
# ダウンロード
curl -O https://dl.google.com/dl/cloudsdk/channels/rapid/downloads/google-cloud-cli-darwin-x86_64.tar.gz

# 解凍
tar -xf google-cloud-cli-darwin-x86_64.tar.gz

# インストール
./google-cloud-sdk/install.sh
```

**Apple Silicon (M1/M2/M3) の場合**:
```bash
# ダウンロード
curl -O https://dl.google.com/dl/cloudsdk/channels/rapid/downloads/google-cloud-cli-darwin-arm.tar.gz

# 解凍
tar -xf google-cloud-cli-darwin-arm.tar.gz

# インストール（対話式）
./google-cloud-sdk/install.sh
```

**インストール中の質問**:
```
Modify profile to update your $PATH and enable shell command completion? (Y/n)?
```
→ **Y** を入力（推奨）

インストールが中断された場合やPATHが設定されない場合は、以下を手動で実行：

```bash
# ~/.zshrc にPATHを手動追加
echo 'export PATH="$HOME/google-cloud-sdk/bin:$PATH"' >> ~/.zshrc
echo 'source ~/google-cloud-sdk/path.zsh.inc' >> ~/.zshrc
echo 'source ~/google-cloud-sdk/completion.zsh.inc' >> ~/.zshrc

# 設定を反映（新しいターミナルを開くか以下を実行）
source ~/.zshrc
```

#### Linux (Ubuntu/Debian) の場合

```bash
# 前提パッケージのインストール
sudo apt-get update
sudo apt-get install apt-transport-https ca-certificates gnupg curl

# Google Cloudの公開鍵を追加
curl https://packages.cloud.google.com/apt/doc/apt-key.gpg | sudo tee /usr/share/keyrings/cloud.google.gpg

# パッケージソースを追加
echo "deb [signed-by=/usr/share/keyrings/cloud.google.gpg] https://packages.cloud.google.com/apt cloud-sdk main" | sudo tee -a /etc/apt/sources.list.d/google-cloud-sdk.list

# gcloud CLIをインストール
sudo apt-get update && sudo apt-get install google-cloud-cli
```

#### インストール確認

すべてのOSで以下のコマンドを実行して確認：

```bash
gcloud --version
```

**期待される出力例**:
```
Google Cloud SDK 545.0.0
bq 2.0.95
core 2024.01.01
gcloud 545.0.0
```

### 1.3 プロジェクト作成と初期設定（10分）

#### ステップ1: gcloud初期化

```bash
gcloud init
```

**実際の対話フロー**:

**1. サインインの確認**
```
You must sign in to continue. Would you like to sign in (Y/n)?
```
→ **Y** を入力してEnter

**2. ブラウザでGoogleアカウントにログイン**
- 自動的にブラウザが開きます
- お使いのGoogleアカウント（Gmail等）でログイン
- 「Google Cloud SDK」の権限許可画面で「許可」をクリック
- ターミナルに戻ります

**3. プロジェクトの選択**
```
Pick cloud project to use:
 [1] existing-project-name
 [2] Enter a project ID
 [3] Create a new project
Please enter numeric choice or text value (must exactly match list item):
```
→ **3** を入力（新規プロジェクトを作成）

**4. プロジェクトIDの入力**
```
Enter a Project ID. Note that a Project ID CANNOT be changed later.
Project IDs must be 6-30 characters (lowercase ASCII, digits, or
hyphens) in length and start with a lowercase letter.
```
→ プロジェクトIDを入力（例: `code-review-demo-12345`）

> 📝 **プロジェクトID命名規則**:
> - **6〜30文字**
> - **小文字の英字で始まる**
> - **小文字、数字、ハイフンのみ使用可能**
> - **グローバルで一意**（他の誰とも重複しない）
> - **変更不可**（後から変更できません）
>
> **推奨例**:
> - `code-review-demo-12345`
> - `your-name-code-review-demo`
> - `code-review-demo-YYYYMMDD`

**5. プロジェクト作成完了**
```
Your current project has been set to: [code-review-demo-12345].
```

✅ この時点でプロジェクトが作成され、デフォルトプロジェクトとして設定されました。

#### ステップ2: リージョンとゾーンの設定

gcloud init ではリージョン/ゾーンが設定されないため、手動で設定します：

```bash
# デフォルトリージョンを東京（asia-northeast1）に設定
gcloud config set compute/region asia-northeast1

# デフォルトゾーンを設定
gcloud config set compute/zone asia-northeast1-a

# 設定確認
gcloud config list
```

**期待される出力**:
```
[compute]
region = asia-northeast1
zone = asia-northeast1-a
[core]
account = your-email@gmail.com
project = code-review-demo-12345
```

#### ステップ3: 請求アカウントのリンク

**1. 請求アカウントIDを確認**
```bash
gcloud billing accounts list
```

**出力例**:
```
ACCOUNT_ID            NAME              OPEN  MASTER_ACCOUNT_ID
0133CB-EFC001-D13A8A  請求先アカウント  True
```

**2. プロジェクトに請求アカウントをリンク**

プロジェクトIDと請求アカウントIDを確認してから実行：

```bash
# プロジェクトIDを確認（メモした値を使用）
gcloud config get-value project

# 請求アカウントをリンク（YOUR_ACCOUNT_IDを上記の出力で置き換える）
gcloud billing projects link code-review-demo-12345 \
  --billing-account=0133CB-EFC001-D13A8A
```

> ⚠️ **重要**:
> - `code-review-demo-12345` は実際のプロジェクトIDに置き換えてください
> - `0133CB-EFC001-D13A8A` は実際の請求アカウントIDに置き換えてください

**3. リンク確認**
```bash
gcloud billing projects describe code-review-demo-12345
```

**期待される出力**:
```
billingAccountName: billingAccounts/0133CB-EFC001-D13A8A
billingEnabled: true
projectId: code-review-demo-12345
```

✅ `billingEnabled: true` になっていればOKです。

#### ステップ4: 必要なAPIの有効化

以下のAPIを有効化します（プロジェクトIDは自動的に現在設定されているものが使用されます）：

```bash
# 必要なGCP APIをまとめて有効化
gcloud services enable \
  cloudbuild.googleapis.com \
  run.googleapis.com \
  sqladmin.googleapis.com \
  secretmanager.googleapis.com \
  cloudkms.googleapis.com \
  compute.googleapis.com \
  artifactregistry.googleapis.com
```

> ⏳ **待機**: このコマンドは2-3分かかります。各APIが順次有効化されます。

**期待される出力**:
```
Operation "operations/..." finished successfully.
```

**有効化されたサービスの確認**:
```bash
gcloud services list --enabled --project=code-review-demo-12345
```

**期待される出力例**:
```
NAME                              TITLE
artifactregistry.googleapis.com   Artifact Registry API
cloudbuild.googleapis.com         Cloud Build API
cloudkms.googleapis.com           Cloud Key Management Service (KMS) API
compute.googleapis.com            Compute Engine API
run.googleapis.com                Cloud Run Admin API
secretmanager.googleapis.com      Secret Manager API
sqladmin.googleapis.com           Cloud SQL Admin API
```

✅ 上記7つのAPIが表示されていればOKです。

### 1.4 必要なツールの確認

#### Docker のインストール確認

```bash
docker --version
```

**インストールされていない場合**:
- Windows/Mac: https://www.docker.com/products/docker-desktop/
- Linux: `sudo apt-get install docker.io`

#### Node.js のインストール確認

```bash
node --version  # v18以上が必要
npm --version   # v9以上が必要
```

**インストールされていない場合**:
- 公式サイト: https://nodejs.org/
- 推奨バージョン: Node.js 18 LTS

#### Python のインストール確認

```bash
python3 --version  # 3.11以上が必要
pip3 --version
```

**インストールされていない場合**:
- 公式サイト: https://www.python.org/downloads/
- 推奨バージョン: Python 3.11

### 🎯 Part 1 完了チェックリスト

**必須項目**:
- [ ] **1.1** GCPアカウントを作成し、$300クレジットを取得した
- [ ] **1.2** gcloud CLIをインストールし、`gcloud --version`で確認した
  - [ ] Apple Silicon の場合、PATH手動設定を完了した
- [ ] **1.3** `gcloud init` を実行し、以下を完了した：
  - [ ] Googleアカウントでサインイン
  - [ ] 新規プロジェクトを作成（例: code-review-demo-12345）
  - [ ] プロジェクトIDをメモした（後で使用します）
  - [ ] リージョンを `asia-northeast1` に設定
  - [ ] ゾーンを `asia-northeast1-a` に設定
  - [ ] 請求アカウントをプロジェクトにリンク（`billingEnabled: true` 確認）
  - [ ] 必要なAPI（7個）を有効化した
- [ ] **1.4** 以下のツールがインストールされている：
  - [ ] Docker（`docker --version`）
  - [ ] Node.js 18+（`node --version`）
  - [ ] Python 3.11+（`python3 --version`）

**設定確認コマンド**:
```bash
# すべての設定を一度に確認
gcloud config list
gcloud billing projects describe $(gcloud config get-value project)
gcloud services list --enabled | grep -E '(cloudbuild|run|sqladmin|secretmanager|cloudkms|compute|artifactregistry)'
docker --version
node --version
python3 --version
```

すべてのチェック項目が完了したら、**Part 2: Google OAuth設定**に進んでください。

---

## Part 2: Google OAuth設定（20分）

Google OAuth 2.0を設定して、ユーザーがGoogleアカウントでログインできるようにします。

### 2.1 OAuth同意画面の設定（10分）

#### ステップ1: Google Cloud Consoleへアクセス

1. https://console.cloud.google.com にアクセス
2. プロジェクトが正しく選択されていることを確認（上部のプロジェクト名）

#### ステップ2: OAuth同意画面の設定

1. **左側メニュー** → **APIs & Services** → **OAuth consent screen**
2. **User Type** で「**External**」を選択して「CREATE」

#### ステップ3: アプリ情報の入力

**App information**:
```
App name: Code Review Demo
User support email: [あなたのメールアドレス]
App logo: （スキップ可能）
```

**App domain**（オプション、後で設定可能）:
```
Application home page: https://[YOUR-CLOUD-RUN-URL]
Application privacy policy: （空欄でOK）
Application terms of service: （空欄でOK）
```

**Developer contact information**:
```
Email addresses: [あなたのメールアドレス]
```

「**SAVE AND CONTINUE**」をクリック

#### ステップ4: スコープの設定

1. 「**ADD OR REMOVE SCOPES**」をクリック
2. 以下のスコープを選択：
   - ✅ `openid`
   - ✅ `email`
   - ✅ `profile`
3. 「**UPDATE**」→「**SAVE AND CONTINUE**」

#### ステップ5: テストユーザーの追加（オプション）

開発中は「**ADD USERS**」で特定のユーザーのみアクセス可能にできます。
本番公開時は「**PUBLISH APP**」で全ユーザーに公開します。

「**SAVE AND CONTINUE**」→「**BACK TO DASHBOARD**」

### 2.2 OAuth 2.0 クライアントIDの作成（10分）

#### ステップ1: 認証情報の作成

1. **左側メニュー** → **APIs & Services** → **Credentials**
2. 「**+ CREATE CREDENTIALS**」→「**OAuth client ID**」

#### ステップ2: アプリケーションタイプの選択

```
Application type: Web application
Name: Code Review Demo Web Client
```

#### ステップ3: 承認済みリダイレクトURIの設定

**開発環境用**:
```
http://localhost:3000/api/auth/callback/google
```

**本番環境用**（Cloud Run URLが決まったら追加）:
```
https://[YOUR-CLOUD-RUN-URL]/api/auth/callback/google
```

> 📝 **重要**: Cloud RunのURLは後で判明するので、デプロイ後に追加します

「**CREATE**」をクリック

#### ステップ4: クライアントIDとシークレットの保存

作成完了画面に表示される以下の値を**安全な場所に保存**:

```bash
# .env.localファイルに保存（フロントエンド用）
GOOGLE_CLIENT_ID=xxxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxx
```

> ⚠️ **セキュリティ警告**:
> - これらの値は**絶対にGitHubにコミットしない**
> - `.env.local`ファイルは`.gitignore`に含まれていることを確認

### 🎯 Part 2 完了チェックリスト

- ✅ OAuth同意画面を設定した
- ✅ OAuth 2.0 クライアントIDを作成した
- ✅ クライアントIDとシークレットを安全に保存した
- ✅ リダイレクトURIにlocalhostを追加した

---

## Part 3: Dockerイメージ作成（30分）

アプリケーションをコンテナ化して、Cloud Runで実行できるようにします。

### 3.1 Frontend Dockerfile の作成（10分）

#### ステップ1: Dockerfile作成

`frontend/Dockerfile`を作成:

```dockerfile
# ===== ビルドステージ =====
FROM node:18-alpine AS builder

# 作業ディレクトリを設定
WORKDIR /app

# package.jsonとpackage-lock.jsonをコピー
COPY package*.json ./

# 依存関係をインストール
RUN npm ci --only=production && \
    npm cache clean --force

# アプリケーションのソースコードをコピー
COPY . .

# Next.jsの設定を本番用に最適化
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# ビルド実行
RUN npm run build

# ===== 実行ステージ =====
FROM node:18-alpine AS runner

WORKDIR /app

# セキュリティのため非rootユーザーを作成
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# 必要なファイルのみをコピー（standaloneモード）
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# 所有権を設定
RUN chown -R nextjs:nodejs /app

# 非rootユーザーに切り替え
USER nextjs

# ポート設定
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Next.js起動
CMD ["node", "server.js"]
```

#### ステップ2: .dockerignore作成

`frontend/.dockerignore`を作成:

```
# Dependencies
node_modules
.pnp
.pnp.js

# Testing
coverage
.nyc_output

# Next.js
.next
out

# Production
build
dist

# Misc
.DS_Store
*.pem
.vscode
.idea

# Debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Env files
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Git
.git
.gitignore
README.md

# Docker
Dockerfile
.dockerignore
```

#### ステップ3: next.config.js の更新

`frontend/next.config.js`を更新（standaloneモード有効化）:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dockerデプロイ用にstandaloneモードを有効化
  output: 'standalone',

  // 画像最適化の設定
  images: {
    domains: ['lh3.googleusercontent.com'], // Google OAuth用
  },

  // 既存の設定を維持
  reactStrictMode: true,
  swcMinify: true,
}

module.exports = nextConfig
```

### 3.2 Backend Dockerfile の作成（10分）

#### ステップ1: Dockerfile作成

`backend/Dockerfile`を作成:

```dockerfile
# Pythonベースイメージ
FROM python:3.11-slim

# 作業ディレクトリを設定
WORKDIR /app

# システムパッケージの更新とPostgreSQLクライアントのインストール
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Pythonの依存関係をコピー
COPY requirements.txt .

# 依存関係をインストール
RUN pip install --no-cache-dir -r requirements.txt

# アプリケーションコードをコピー
COPY . .

# 非rootユーザーを作成
RUN useradd -m -u 1001 appuser && \
    chown -R appuser:appuser /app

# 非rootユーザーに切り替え
USER appuser

# ポート設定
EXPOSE 8000

# Alembicマイグレーションを実行してからサーバーを起動
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
```

#### ステップ2: .dockerignore作成

`backend/.dockerignore`を作成:

```
# Python
__pycache__
*.pyc
*.pyo
*.pyd
.Python
pip-log.txt
pip-delete-this-directory.txt
.tox
.coverage
.coverage.*
.cache
nosetests.xml
coverage.xml
*.cover
*.log
.pytest_cache
.mypy_cache
.ruff_cache

# Virtual Environment
venv
env
ENV

# IDE
.vscode
.idea
*.swp
*.swo
*~

# Environment
.env
.env.local

# Git
.git
.gitignore
README.md

# Docker
Dockerfile
.dockerignore

# Tests
tests
```

### 3.3 ローカルでのビルドテスト（10分）

#### Frontend のビルドテスト

```bash
cd frontend

# ビルド実行（10-15分かかる場合があります）
docker build -t code-review-frontend:test .

# ビルド成功確認
docker images | grep code-review-frontend

# テスト実行（オプション）
docker run -p 3000:3000 --env-file .env.local code-review-frontend:test
# → http://localhost:3000 でアクセス可能か確認
```

#### Backend のビルドテスト

```bash
cd backend

# ビルド実行（5-10分かかる場合があります）
docker build -t code-review-backend:test .

# ビルド成功確認
docker images | grep code-review-backend

# テスト実行（オプション）
docker run -p 8000:8000 --env-file .env code-review-backend:test
# → http://localhost:8000/docs でSwagger UIが表示されるか確認
```

### 🎯 Part 3 完了チェックリスト

- ✅ `frontend/Dockerfile`を作成した
- ✅ `frontend/.dockerignore`を作成した
- ✅ `next.config.js`に`output: 'standalone'`を追加した
- ✅ `backend/Dockerfile`を作成した
- ✅ `backend/.dockerignore`を作成した
- ✅ 両方のDockerイメージがローカルでビルドできた

---

## Part 4: Cloud SQL設定（30分）

PostgreSQLデータベースをCloud SQLで構築します。

### 4.1 Cloud SQL インスタンスの作成（15分）

#### ステップ1: インスタンス作成

```bash
# インスタンス名を設定
DB_INSTANCE_NAME="code-review-db"

# PostgreSQL 15インスタンスを作成
gcloud sql instances create $DB_INSTANCE_NAME \
  --database-version=POSTGRES_15 \
  --tier=db-f1-micro \
  --region=asia-northeast1 \
  --storage-type=SSD \
  --storage-size=10GB \
  --storage-auto-increase \
  --backup-start-time=03:00 \
  --maintenance-window-day=SUN \
  --maintenance-window-hour=03 \
  --maintenance-release-channel=production \
  --availability-type=zonal
```

> ⏳ **待機**: このコマンドは5-10分かかります

**作成状況の確認**:
```bash
gcloud sql instances describe $DB_INSTANCE_NAME
```

#### ステップ2: データベースとユーザーの作成

```bash
# データベース作成
gcloud sql databases create codereviewer_db \
  --instance=$DB_INSTANCE_NAME \
  --charset=UTF8

# パスワード生成（セキュアなランダムパスワード）
DB_PASSWORD=$(openssl rand -base64 32)
echo "DB Password: $DB_PASSWORD"  # この値を安全に保存！

# データベースユーザー作成
gcloud sql users create app_user \
  --instance=$DB_INSTANCE_NAME \
  --password=$DB_PASSWORD
```

> ⚠️ **重要**: 生成されたパスワードを必ず保存してください

### 4.2 接続設定の確認（5分）

#### Cloud SQL接続情報の取得

```bash
# 接続名を取得
gcloud sql instances describe $DB_INSTANCE_NAME --format="value(connectionName)"

# 出力例: code-review-demo-1234567890:asia-northeast1:code-review-db
```

#### DATABASE_URL の構築

以下の形式で`DATABASE_URL`を構築します:

```bash
# Unix Socket接続用（Cloud Run用）
DATABASE_URL="postgresql+asyncpg://app_user:${DB_PASSWORD}@/codereviewer_db?host=/cloudsql/${PROJECT_ID}:asia-northeast1:${DB_INSTANCE_NAME}"

echo "DATABASE_URL: $DATABASE_URL"
```

### 4.3 Cloud SQL Admin APIの設定（10分）

#### サービスアカウントの確認

```bash
# Cloud Runのデフォルトサービスアカウントを確認
gcloud iam service-accounts list

# Cloud SQL Client権限を付与
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/cloudsql.client"
```

### 🎯 Part 4 完了チェックリスト

- ✅ Cloud SQLインスタンスを作成した
- ✅ データベース`codereviewer_db`を作成した
- ✅ ユーザー`app_user`とパスワードを作成した
- ✅ `DATABASE_URL`を構築し、保存した
- ✅ サービスアカウントに権限を付与した

---

## Part 5: Secret Manager & KMS設定（20分）

機密情報を安全に管理し、APIキーを暗号化するための設定を行います。

### 5.1 Secret Manager でシークレット作成（10分）

#### ステップ1: 必要なシークレットの作成

```bash
# NEXTAUTH_SECRET の生成と保存
NEXTAUTH_SECRET=$(openssl rand -base64 32)
echo -n "$NEXTAUTH_SECRET" | gcloud secrets create nextauth-secret \
  --data-file=- \
  --replication-policy="automatic"

# DATABASE_URL の保存
echo -n "$DATABASE_URL" | gcloud secrets create database-url \
  --data-file=- \
  --replication-policy="automatic"

# DATABASE_PASSWORD の保存
echo -n "$DB_PASSWORD" | gcloud secrets create database-password \
  --data-file=- \
  --replication-policy="automatic"

# JWT SECRET KEY の生成と保存
JWT_SECRET_KEY=$(openssl rand -base64 32)
echo -n "$JWT_SECRET_KEY" | gcloud secrets create jwt-secret-key \
  --data-file=- \
  --replication-policy="automatic"

# Google OAuth情報の保存
echo -n "$GOOGLE_CLIENT_ID" | gcloud secrets create google-client-id \
  --data-file=- \
  --replication-policy="automatic"

echo -n "$GOOGLE_CLIENT_SECRET" | gcloud secrets create google-client-secret \
  --data-file=- \
  --replication-policy="automatic"
```

#### ステップ2: シークレットの確認

```bash
# 作成されたシークレットの一覧
gcloud secrets list

# 特定のシークレットの値を確認（デバッグ用）
gcloud secrets versions access latest --secret="nextauth-secret"
```

### 5.2 Cloud KMS の設定（10分）

APIキーの暗号化用にCloud KMSを設定します。

#### ステップ1: KMS キーリングの作成

```bash
# キーリング作成
gcloud kms keyrings create code-review-keyring \
  --location=asia-northeast1

# 暗号化キーの作成
gcloud kms keys create api-key-encryption \
  --keyring=code-review-keyring \
  --location=asia-northeast1 \
  --purpose=encryption \
  --rotation-period=365d \
  --next-rotation-time="+365d"
```

#### ステップ2: サービスアカウントへの権限付与

```bash
# プロジェクト番号を取得
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")

# Cloud RunサービスアカウントにKMS権限を付与
gcloud kms keys add-iam-policy-binding api-key-encryption \
  --keyring=code-review-keyring \
  --location=asia-northeast1 \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/cloudkms.cryptoKeyEncrypterDecrypter"
```

### 🎯 Part 5 完了チェックリスト

- ✅ Secret Managerで必要なシークレットを作成した
- ✅ Cloud KMSキーリングを作成した
- ✅ 暗号化キーを作成した
- ✅ サービスアカウントに必要な権限を付与した

---

## Part 6: Cloud Buildでイメージビルド（20分）

アプリケーションのDockerイメージをCloud Buildでビルドし、Container Registryにプッシュします。

### 6.1 Artifact Registry の設定（5分）

```bash
# Artifact Registryリポジトリを作成
gcloud artifacts repositories create code-review-repo \
  --repository-format=docker \
  --location=asia-northeast1 \
  --description="Code Review Demo Docker Images"

# 認証設定
gcloud auth configure-docker asia-northeast1-docker.pkg.dev
```

### 6.2 Backend イメージのビルド（7-8分）

```bash
# backendディレクトリに移動
cd backend

# Cloud Buildでビルド
gcloud builds submit \
  --tag asia-northeast1-docker.pkg.dev/$PROJECT_ID/code-review-repo/backend:latest \
  --timeout=20m
```

> ⏳ **待機**: ビルドに5-7分かかります

**ビルド状況の確認**:
```bash
gcloud builds list --limit=1
```

### 6.3 Frontend イメージのビルド（7-8分）

```bash
# frontendディレクトリに移動
cd ../frontend

# Cloud Buildでビルド
gcloud builds submit \
  --tag asia-northeast1-docker.pkg.dev/$PROJECT_ID/code-review-repo/frontend:latest \
  --timeout=20m
```

> ⏳ **待機**: ビルドに5-7分かかります

### 6.4 ビルドされたイメージの確認

```bash
# イメージ一覧を確認
gcloud artifacts docker images list \
  asia-northeast1-docker.pkg.dev/$PROJECT_ID/code-review-repo
```

### 🎯 Part 6 完了チェックリスト

- ✅ Artifact Registryリポジトリを作成した
- ✅ Backendイメージをビルドした
- ✅ Frontendイメージをビルドした
- ✅ 両方のイメージがArtifact Registryに登録された

---

## Part 7: Cloud Runデプロイ（40分）

いよいよアプリケーションをCloud Runにデプロイします。

### 7.1 Backend のデプロイ（15分）

#### ステップ1: Cloud Runサービスのデプロイ

```bash
# Backendをデプロイ
gcloud run deploy backend \
  --image asia-northeast1-docker.pkg.dev/$PROJECT_ID/code-review-repo/backend:latest \
  --platform managed \
  --region asia-northeast1 \
  --add-cloudsql-instances ${PROJECT_ID}:asia-northeast1:${DB_INSTANCE_NAME} \
  --set-env-vars "GCP_PROJECT_ID=${PROJECT_ID}" \
  --set-env-vars "GCP_KMS_LOCATION=asia-northeast1" \
  --set-env-vars "GCP_KMS_KEY_RING=code-review-keyring" \
  --set-env-vars "GCP_KMS_KEY_NAME=api-key-encryption" \
  --set-env-vars "APP_NAME=Code Review Demo" \
  --set-env-vars "DEBUG=False" \
  --set-env-vars "ALGORITHM=HS256" \
  --set-env-vars "ACCESS_TOKEN_EXPIRE_MINUTES=60" \
  --set-env-vars "REFRESH_TOKEN_EXPIRE_DAYS=7" \
  --set-env-vars "LOG_LEVEL=INFO" \
  --set-env-vars "RATE_LIMIT_PER_MINUTE=60" \
  --set-secrets "DATABASE_URL=database-url:latest" \
  --set-secrets "NEXTAUTH_SECRET=nextauth-secret:latest" \
  --set-secrets "SECRET_KEY=jwt-secret-key:latest" \
  --cpu 1 \
  --memory 1Gi \
  --min-instances 0 \
  --max-instances 10 \
  --timeout 300 \
  --allow-unauthenticated
```

> ⏳ **待機**: デプロイに2-3分かかります

#### ステップ2: Backend URLの取得

```bash
# Backend URLを取得
BACKEND_URL=$(gcloud run services describe backend \
  --region asia-northeast1 \
  --format="value(status.url)")

echo "Backend URL: $BACKEND_URL"
```

> 📝 **メモ**: このURLを保存してください（Frontend設定で使用）

#### ステップ3: 動作確認

```bash
# APIドキュメントにアクセス
echo "Swagger UI: ${BACKEND_URL}/docs"
# ブラウザでアクセスして、Swagger UIが表示されることを確認
```

### 7.2 Frontend のデプロイ（15分）

#### ステップ1: 環境変数の準備

```bash
# NEXTAUTH_URLは後で更新が必要（まずは仮デプロイ）
TEMP_URL="https://frontend-temp-url"
```

#### ステップ2: Cloud Runサービスのデプロイ

```bash
# Frontendをデプロイ
gcloud run deploy frontend \
  --image asia-northeast1-docker.pkg.dev/$PROJECT_ID/code-review-repo/frontend:latest \
  --platform managed \
  --region asia-northeast1 \
  --set-env-vars "NEXTAUTH_URL=${TEMP_URL}" \
  --set-env-vars "NEXT_PUBLIC_API_URL=${BACKEND_URL}" \
  --set-secrets "NEXTAUTH_SECRET=nextauth-secret:latest" \
  --set-secrets "GOOGLE_CLIENT_ID=google-client-id:latest" \
  --set-secrets "GOOGLE_CLIENT_SECRET=google-client-secret:latest" \
  --cpu 1 \
  --memory 512Mi \
  --min-instances 0 \
  --max-instances 10 \
  --timeout 300 \
  --allow-unauthenticated
```

#### ステップ3: Frontend URLの取得と環境変数の更新

```bash
# Frontend URLを取得
FRONTEND_URL=$(gcloud run services describe frontend \
  --region asia-northeast1 \
  --format="value(status.url)")

echo "Frontend URL: $FRONTEND_URL"

# NEXTAUTH_URLを正しいURLに更新
gcloud run services update frontend \
  --region asia-northeast1 \
  --set-env-vars "NEXTAUTH_URL=${FRONTEND_URL}"

# BackendのCORS設定を更新
gcloud run services update backend \
  --region asia-northeast1 \
  --set-env-vars "CORS_ORIGINS=${FRONTEND_URL}"
```

### 7.3 Google OAuth リダイレクトURIの追加（10分）

#### ステップ1: Google Cloud Consoleでの設定

1. https://console.cloud.google.com にアクセス
2. **APIs & Services** → **Credentials**
3. 作成済みの「**Code Review Demo Web Client**」をクリック
4. **Authorized redirect URIs**セクションで「**+ ADD URI**」
5. 以下を追加:
   ```
   https://[YOUR-FRONTEND-URL]/api/auth/callback/google
   ```
   例: `https://frontend-xxxxx-an.a.run.app/api/auth/callback/google`
6. 「**SAVE**」をクリック

> ⏳ **待機**: OAuth設定の反映に5分程度かかる場合があります

### 🎯 Part 7 完了チェックリスト

- ✅ BackendをCloud Runにデプロイした
- ✅ FrontendをCloud Runにデプロイした
- ✅ Backend URLとFrontend URLを取得した
- ✅ 環境変数を正しく設定した
- ✅ Google OAuthにCloud RunのURLを追加した

---

## Part 8: データベースマイグレーション（15分）

Alembicを使用してデータベーススキーマを作成します。

### 8.1 Cloud Run Jobs でマイグレーション実行（推奨）

#### ステップ1: マイグレーション用ジョブの作成

```bash
# マイグレーション専用ジョブを作成
gcloud run jobs create db-migration \
  --image asia-northeast1-docker.pkg.dev/$PROJECT_ID/code-review-repo/backend:latest \
  --region asia-northeast1 \
  --add-cloudsql-instances ${PROJECT_ID}:asia-northeast1:${DB_INSTANCE_NAME} \
  --set-secrets "DATABASE_URL=database-url:latest" \
  --command "alembic" \
  --args "upgrade,head" \
  --max-retries 1 \
  --timeout 600
```

#### ステップ2: マイグレーションの実行

```bash
# ジョブを実行
gcloud run jobs execute db-migration --region asia-northeast1

# 実行状況の確認（完了まで待つ）
gcloud run jobs executions list \
  --job db-migration \
  --region asia-northeast1
```

#### ステップ3: 実行ログの確認

```bash
# ログを表示
gcloud logging read "resource.type=cloud_run_job AND resource.labels.job_name=db-migration" \
  --limit 50 \
  --format "value(textPayload)"
```

### 8.2 データベース接続の確認

#### Cloud SQL Proxy を使用した確認（オプション）

```bash
# Cloud SQL Proxyのダウンロード（初回のみ）
curl -o cloud-sql-proxy https://storage.googleapis.com/cloud-sql-connectors/cloud-sql-proxy/v2.0.0/cloud-sql-proxy.darwin.amd64
chmod +x cloud-sql-proxy

# プロキシ起動
./cloud-sql-proxy --port 5432 ${PROJECT_ID}:asia-northeast1:${DB_INSTANCE_NAME} &

# psqlで接続確認
PGPASSWORD=$DB_PASSWORD psql -h localhost -U app_user -d codereviewer_db -c "\dt"
```

**期待される出力**:
```
                   List of relations
 Schema |         Name          | Type  |   Owner
--------+----------------------+-------+-----------
 public | alembic_version      | table | app_user
 public | chat_sessions        | table | app_user
 public | messages             | table | app_user
 public | users                | table | app_user
```

### 🎯 Part 8 完了チェックリスト

- ✅ マイグレーションジョブを作成した
- ✅ Alembicマイグレーションを実行した
- ✅ データベーステーブルが作成された
- ✅ エラーなくマイグレーションが完了した

---

## Part 9: 動作確認（15分）

デプロイしたアプリケーションが正常に動作することを確認します。

### 9.1 基本的なアクセス確認（5分）

#### ステップ1: Frontendへのアクセス

```bash
echo "アプリケーションURL: $FRONTEND_URL"
```

ブラウザで上記URLにアクセスし、以下を確認:
- ✅ ランディングページが表示される
- ✅ エラーが表示されていない
- ✅ 「新規レビュー」ボタンがある

#### ステップ2: APIの確認

```bash
echo "API Docs URL: ${BACKEND_URL}/docs"
```

ブラウザで上記URLにアクセスし、以下を確認:
- ✅ Swagger UIが表示される
- ✅ エンドポイント一覧が表示される

### 9.2 Google OAuth認証テスト（5分）

1. **ログインページへアクセス**
   - アプリケーションの「ログイン」ボタンをクリック

2. **Googleでログイン**
   - 「Sign in with Google」ボタンをクリック
   - Googleアカウントでログイン
   - 権限を承認

3. **ログイン成功の確認**
   - ✅ ホームページにリダイレクトされる
   - ✅ ユーザー名が表示される
   - ✅ プロフィールアイコンが表示される

### 9.3 コードレビュー機能のテスト（5分）

#### TinySwallow（オンデバイス）のテスト

1. **新規レビューページ**へアクセス
2. **モデル選択**で「TinySwallow」を選択
3. **サンプルコード**を入力:
   ```python
   def calculate_sum(a, b):
       return a + b
   ```
4. **「レビュー」ボタン**をクリック
5. **動作確認**:
   - ✅ レビュー結果が表示される
   - ✅ エラーが発生しない

#### GPT-4o のテスト（APIキー設定後）

1. **設定ページ**でOpenAI APIキーを登録
2. **モデル選択**で「GPT-4o」を選択
3. 同様のテストを実施

### 9.4 ログの確認

#### Cloud Run ログ

```bash
# Frontendのログ
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=frontend" \
  --limit 20 \
  --format "value(textPayload)"

# Backendのログ
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=backend" \
  --limit 20 \
  --format "value(textPayload)"
```

### 🎯 Part 9 完了チェックリスト

- ✅ アプリケーションにアクセスできた
- ✅ Google OAuth認証が動作した
- ✅ TinySwallowでレビューができた
- ✅ エラーログがない

---

## Part 10: トラブルシューティング

よくある問題と解決方法をまとめています。

### 10.1 よくあるエラーと解決方法

#### エラー: "Error: connect ECONNREFUSED"

**原因**: データベース接続失敗

**解決方法**:
```bash
# Cloud SQL接続を確認
gcloud sql instances describe $DB_INSTANCE_NAME

# Cloud Runサービスの接続設定を更新
gcloud run services update backend \
  --region asia-northeast1 \
  --add-cloudsql-instances ${PROJECT_ID}:asia-northeast1:${DB_INSTANCE_NAME}
```

#### エラー: "Invalid redirect_uri"

**原因**: Google OAuthのリダイレクトURIが未設定

**解決方法**:
1. Google Cloud Console → APIs & Services → Credentials
2. OAuth 2.0 Client IDを編集
3. Authorized redirect URIsに追加:
   ```
   https://[YOUR-FRONTEND-URL]/api/auth/callback/google
   ```

#### エラー: "NEXTAUTH_URL is not set"

**原因**: 環境変数の設定ミス

**解決方法**:
```bash
gcloud run services update frontend \
  --region asia-northeast1 \
  --set-env-vars "NEXTAUTH_URL=${FRONTEND_URL}"
```

#### エラー: "Failed to load resource: 404"

**原因**: Next.jsの静的ファイルが見つからない

**解決方法**:
- `next.config.js`の`output: 'standalone'`を確認
- Dockerfileで`.next/static`をコピーしているか確認

### 10.2 デバッグ方法

#### Cloud Run サービスの詳細確認

```bash
# サービスの状態確認
gcloud run services describe frontend --region asia-northeast1
gcloud run services describe backend --region asia-northeast1

# 環境変数の確認
gcloud run services describe frontend \
  --region asia-northeast1 \
  --format="value(spec.template.spec.containers[0].env[].name)"
```

#### リアルタイムログの確認

```bash
# Frontendのリアルタイムログ
gcloud logs tail --resource-type=cloud_run_revision \
  --service-name=frontend

# Backendのリアルタイムログ
gcloud logs tail --resource-type=cloud_run_revision \
  --service-name=backend
```

#### Cloud SQL 接続テスト

```bash
# Cloud Shellから直接接続テスト
gcloud sql connect $DB_INSTANCE_NAME --user=app_user --database=codereviewer_db
```

### 10.3 ロールバック手順

#### 前のバージョンへロールバック

```bash
# リビジョン一覧を確認
gcloud run revisions list --service frontend --region asia-northeast1

# 特定のリビジョンにトラフィックを戻す
gcloud run services update-traffic frontend \
  --region asia-northeast1 \
  --to-revisions [REVISION-NAME]=100
```

### 10.4 コスト管理

#### 予算アラートの設定

```bash
# 月額$50の予算アラートを作成
gcloud billing budgets create \
  --billing-account=$BILLING_ACCOUNT_ID \
  --display-name="Code Review Demo Budget" \
  --budget-amount=50 \
  --threshold-rule=percent=50 \
  --threshold-rule=percent=90 \
  --threshold-rule=percent=100
```

#### 不要なリソースの削除

```bash
# Cloud Runサービスの削除
gcloud run services delete frontend --region asia-northeast1
gcloud run services delete backend --region asia-northeast1

# Cloud SQLインスタンスの削除（データも削除されるので注意！）
gcloud sql instances delete $DB_INSTANCE_NAME

# プロジェクト全体の削除（最終手段）
gcloud projects delete $PROJECT_ID
```

---

## 🎉 完了！

おめでとうございます！コードレビューアプリケーションのGCPデプロイが完了しました。

### 📝 重要な情報の保存

以下の情報を安全な場所に保存してください:

```yaml
# デプロイ情報
project_id: ${PROJECT_ID}
frontend_url: ${FRONTEND_URL}
backend_url: ${BACKEND_URL}
database_instance: ${DB_INSTANCE_NAME}

# 認証情報
google_client_id: ${GOOGLE_CLIENT_ID}
google_client_secret: [Secret Managerに保存済み]
nextauth_secret: [Secret Managerに保存済み]
database_password: [Secret Managerに保存済み]
```

### 🚀 次のステップ

1. **カスタムドメインの設定**
   - Cloud Runにカスタムドメインをマッピング
   - SSL証明書の自動管理

2. **監視とアラートの設定**
   - Cloud Monitoringでメトリクス監視
   - エラーアラートの設定

3. **CI/CDパイプラインの構築**
   - GitHub Actionsとの連携
   - 自動テストとデプロイ

4. **Terraformによる自動化**
   - インフラのコード化
   - 環境の再現性確保

### 📚 参考リソース

- [Google Cloud Run ドキュメント](https://cloud.google.com/run/docs)
- [Cloud SQL ドキュメント](https://cloud.google.com/sql/docs)
- [Next.js デプロイメントガイド](https://nextjs.org/docs/deployment)
- [FastAPI デプロイメント](https://fastapi.tiangolo.com/deployment/)

### 🆘 サポート

問題が発生した場合:
- GitHubリポジトリでIssueを作成: https://github.com/kiccho-hub/code-review-demo/issues
- Google Cloud サポート: https://cloud.google.com/support

---

## 付録A: プロジェクト切り替え手順

新規プロジェクトを作成した後、既存プロジェクトを使用する必要がある場合の手順です。

### 状況

- ❌ 新規プロジェクト（例: code-review-demo-12345）を作成してしまった
- ✅ 既存プロジェクト（例: sacred-sol-475115-e2）が存在し、無料トライアルを使用済み
- 🎯 既存プロジェクトに切り替えたい

### 手順1: 新規プロジェクトの削除

```bash
# 新規プロジェクトを削除
gcloud projects delete code-review-demo-12345

# 削除確認（Enter "code-review-demo-12345" to continue と表示されます）
# プロジェクトIDを入力してEnter

# 削除確認
gcloud projects list
```

**期待される出力**:
```
PROJECT_ID              NAME                PROJECT_NUMBER
sacred-sol-475115-e2    My First Project    110956766371
```

> 📝 **メモ**: 削除したプロジェクトは30日間保持され、その間は復元可能です。
> 30日経過後、完全に削除されます。

### 手順2: 既存プロジェクトへの切り替え

```bash
# デフォルトプロジェクトを既存プロジェクトに変更
gcloud config set project sacred-sol-475115-e2

# リージョン/ゾーン設定
gcloud config set compute/region asia-northeast1
gcloud config set compute/zone asia-northeast1-a

# 設定確認
gcloud config list
```

**期待される出力**:
```
[compute]
region = asia-northeast1
zone = asia-northeast1-a
[core]
account = your-email@gmail.com
project = sacred-sol-475115-e2
```

### 手順3: 請求アカウントの確認

```bash
# 既存プロジェクトの請求状態確認
gcloud billing projects describe sacred-sol-475115-e2
```

**出力例**:
```
billingAccountName: billingAccounts/0133CB-EFC001-D13A8A
billingEnabled: true
projectId: sacred-sol-475115-e2
```

✅ `billingEnabled: true` であればOK。既に請求アカウントがリンクされています。

❌ `billingEnabled: false` の場合、以下を実行：
```bash
# 請求アカウントIDを確認
gcloud billing accounts list

# 請求アカウントをリンク
gcloud billing projects link sacred-sol-475115-e2 \
  --billing-account=YOUR_BILLING_ACCOUNT_ID
```

### 手順4: 必要なAPIの有効化

```bash
# 既に有効化されているAPIを確認
gcloud services list --enabled --project=sacred-sol-475115-e2

# 必要なAPIを有効化
gcloud services enable \
  cloudbuild.googleapis.com \
  run.googleapis.com \
  sqladmin.googleapis.com \
  secretmanager.googleapis.com \
  cloudkms.googleapis.com \
  compute.googleapis.com \
  artifactregistry.googleapis.com \
  --project=sacred-sol-475115-e2

# 有効化確認
gcloud services list --enabled --project=sacred-sol-475115-e2 | \
  grep -E '(cloudbuild|run|sqladmin|secretmanager|cloudkms|compute|artifactregistry)'
```

**期待される出力**:
```
artifactregistry.googleapis.com   Artifact Registry API
cloudbuild.googleapis.com         Cloud Build API
cloudkms.googleapis.com           Cloud Key Management Service (KMS) API
compute.googleapis.com            Compute Engine API
run.googleapis.com                Cloud Run Admin API
secretmanager.googleapis.com      Secret Manager API
sqladmin.googleapis.com           Cloud SQL Admin API
```

### 手順5: 環境変数の更新（手順書全体で使用）

**本手順書全体で、以下の値を使用してください**:

```bash
# プロジェクトID
PROJECT_ID="sacred-sol-475115-e2"

# プロジェクト番号
PROJECT_NUMBER="110956766371"

# リージョン
REGION="asia-northeast1"

# ゾーン
ZONE="asia-northeast1-a"
```

> 💡 **ヒント**: これらの値はコピー＆ペーストで使用できます。
> 手順書内の `code-review-demo-12345` を `sacred-sol-475115-e2` に読み替えてください。

### ✅ 切り替え完了チェックリスト

- [ ] 新規プロジェクト（code-review-demo-12345）を削除した
- [ ] デフォルトプロジェクトを既存プロジェクト（sacred-sol-475115-e2）に変更した
- [ ] リージョン/ゾーンを設定した（asia-northeast1/asia-northeast1-a）
- [ ] 請求アカウントがリンクされている（billingEnabled: true）
- [ ] 必要なAPI（7個）が有効化されている
- [ ] `gcloud config list` で設定を確認した

すべて完了したら、**Part 2: Google OAuth設定**に進んでください。

---

**作成者**: Code Review Demo Team
**最終更新**: 2024年11月
**バージョン**: 1.0.0
