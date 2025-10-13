# Code Review Demo - AIコードレビューアプリケーション

> オンデバイスLLMとクラウドLLMを使い分ける、あらゆるシーンに対応できるコードレビューツール

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![GCP](https://img.shields.io/badge/GCP-Cloud%20Run-4285F4?logo=google-cloud)](https://cloud.google.com/run)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-009688?logo=fastapi)](https://fastapi.tiangolo.com/)

---

## 📚 関連ドキュメント
- [機能仕様書](docs/feature-spec.md) - 機能要件、ユーザー状態別機能、状態遷移
- [処理フロー仕様書](docs/processing-flow-spec.md) - データフロー、ストレージ戦略、6パターンの処理詳細
- [デザイン仕様書](docs/design-spec.md) - UI/UXデザイン、カラーパレット、コンポーネント設計
- [データベース仕様書](docs/database-spec.md) - テーブル設計、ER図、インデックス戦略
- [セキュリティ仕様書](docs/security-spec.md) - 認証、認可、入力サニタイズ、セキュリティ対策
- [インフラ仕様書](docs/infra-spec.md) - GCP構成、Terraform、コスト試算
- [テスト仕様書](docs/test-spec.md) - テスト戦略、Playwright、E2Eテスト
- [実装ガイド](docs/implementation-guide.md) - 実装ガイド、コード例、セキュリティライブラリ

## 📋 目次

- [プロジェクト概要](#-プロジェクト概要)
- [このアプリケーションの独自性](#-このアプリケーションの独自性)
- [主要機能](#-主要機能)
- [技術スタック](#-技術スタック)
- [アーキテクチャ](#-アーキテクチャ)
- [ローカル開発セットアップ](#-ローカル開発セットアップ)
- [クイックスタート](#-クイックスタート)

---

## 🎯 プロジェクト概要

**オンデバイスLLM（TinySwallow-1.5B）** と **クラウドLLM（OpenAI GPT-4o）** を切り替えて使える、コードレビュー特化型AIアプリケーション。機密コード、最新技術、オフライン環境など、あらゆる開発シーンに対応します。

### アプリケーションの位置づけ

- **開発段階**: MVP（Minimum Viable Product）
- **用途**: 商談用デモアプリケーション
- **想定利用規模**: 最大100人、月間リクエスト約100件
- **本番環境**: 未構築（将来的な拡張を見据えた設計）

---

## ✨ このアプリケーションの独自性

### デュアルLLM戦略：状況に応じて最適なモデルを選択

従来のAIコードレビューツールは、単一のLLMに依存していました。本アプリケーションは、**2つの異なる特性を持つLLM**を提供し、開発者が状況に応じて使い分けることができます。

#### オンデバイスLLM（TinySwallow-1.5B）

**特徴**:
- 🔒 ブラウザ上で動作（WebAssembly）
- 💾 初回ダウンロード後はオフライン利用可能
- ⚡ 超高速レスポンス（ネットワーク遅延なし）
- 💰 API利用料金ゼロ
- 🇯🇵 日本語最適化（TAID技術）

#### クラウドLLM（OpenAI GPT-4o）

**特徴**:
- 🌐 最新の学習データに基づく知識
- 🧠 高度な推論能力
- 📚 幅広い技術スタックへの対応
- 🔄 継続的なモデル更新

### この組み合わせの強み

**両方のLLMでコードレビューができる** = **あらゆるユースケースに対応**

- 機密コードのレビュー（金融、医療、官公庁）
- オフライン環境での開発（工場、研究施設）
- 頻繁なレビュー実行によるコスト削減
- 日常的なコーディング規約チェック
- 最新ライブラリ・フレームワークのレビュー
- 複雑なアーキテクチャの分析
- 高度なリファクタリング提案
- 新技術を使ったコードのレビュー

---

## 🎨 主要機能

### ユーザー状態別の機能

本アプリケーションは、ユーザーの状態（ゲスト/ログイン、オンライン/オフライン）に応じて最適な機能を提供します。

#### ゲスト状態（未ログイン）

**利用可能な機能**:
- ✅ TinySwallowによるコードレビュー
- ✅ オフライン動作
- ✅ コード入力・編集（1〜1,000文字）
- ✅ 言語自動判定

**制限事項**:
- ❌ GPT-4oの使用（認証必須）
- ❌ 履歴の保存・閲覧
- ❌ セッション管理

**UI表示**: モデル選択は非表示（TinySwallow自動選択）、履歴サイドバー非表示

---

#### ログイン状態（オンライン）

**利用可能な機能**:
- ✅ **モデル選択**: TinySwallow / GPT-4o を自由に切り替え
- ✅ GPT-4oによる高度なレビュー
- ✅ 履歴の自動保存
- ✅ 履歴の閲覧・検索
- ✅ セッション復元
- ✅ コード編集（1〜20,000文字）

**UI表示**: 全機能利用可能、モデル選択表示、履歴サイドバー表示

---

#### ログイン状態（オフライン）

**利用可能な機能**:
- ✅ TinySwallowによるコードレビュー
- ✅ 完全オフライン動作
- ✅ キャッシュ済み履歴の閲覧（読み取り専用）

**制限事項**:
- ❌ GPT-4oの使用（API接続必要）
- ❌ 履歴の新規保存（DB接続必要）

**UI表示**: GPT-4oは無効化、「オフラインモード」バナー表示、履歴は読み取り専用

---

### モデル自動選択ロジック

```
ゲスト状態 → TinySwallow固定（選択UI非表示）
ログイン状態 + オフライン → TinySwallow固定（GPT-4o無効化）
ログイン状態 + オンライン → ユーザー選択可能（TinySwallow / GPT-4o）
```

---

### コアレビュー機能

本アプリケーションは、以下の観点でコードレビューを実施します：

1. **バグ・エラー検出**: 文法エラー、ロジックエラー、潜在的なランタイムエラー
2. **コード品質**: 可読性、命名規則、コメントの適切性
3. **ベストプラクティス**: 言語固有の推奨パターン、アンチパターンの指摘
4. **セキュリティ**: SQLインジェクション、XSS脆弱性、機密情報のハードコーディング
5. **保守性**: コード複雑度、責務分離、リファクタリング提案

---

### その他の主要機能

**Server-Sent Events (SSE)ストリーミング表示**:
- レビュー結果をリアルタイムにストリーミング表示
- 待機時間を短縮し、ユーザー体験を向上
- TinySwallowとGPT-4oの両方でサポート

**差分表示・適用機能**:
- Monaco Editor Diff Viewerで改善前後のコードを並べて比較表示
- 差分ハイライトで追加・削除・変更箇所を視覚的に確認
- コピーボタンで改善コードをクリップボードにコピー可能

**レビュースタイル選択** (FR-012):
- 簡潔（要点のみ）/ 標準（詳細説明）/ 詳細（教育的）の3種類
- ユーザーの経験レベルや目的に応じて選択可能

**改善案生成** (FR-013):
- レビュー結果から具体的な改善コードを自動生成
- Diff Viewerで改善内容を視覚的に確認可能

詳細は [機能仕様書](docs/feature-spec.md) を参照してください。

---

## 🛠 技術スタック

### フロントエンド

| 技術 | バージョン | 用途 |
|-----|----------|------|
| **Next.js** | 14 | React フレームワーク、App Router、Server Components |
| **Material-UI** | v5 | UIコンポーネント |
| **styled-components** | - | スタイリング（MUI styled） |
| **Monaco Editor** | - | コードエディタ（VS Code同等） |
| **NextAuth.js** | - | 認証（Google OAuth 2.0） |
| **react-markdown** | - | マークダウンレンダリング |

### バックエンド

| 技術 | バージョン | 用途 |
|-----|----------|------|
| **FastAPI** | 0.104+ | Python Webフレームワーク |
| **SQLAlchemy** | 2.0+ | ORM |
| **Alembic** | - | DBマイグレーション |
| **python-jose** | - | JWT処理 |
| **openai** | - | OpenAI API SDK |

### インフラ

| 技術 | 用途 |
|-----|------|
| **GCP Cloud Run** | サーバーレスコンテナホスティング |
| **Cloud SQL (PostgreSQL)** | リレーショナルデータベース |
| **Secret Manager** | APIキー・パスワード管理 |
| **Terraform** | Infrastructure as Code |

### LLM

| モデル | 実行環境 | 主な用途 |
|-------|---------|---------|
| **TinySwallow-1.5B** | WebAssembly（ブラウザ） | 機密コード、オフライン、日常レビュー |
| **GPT-4o** | OpenAI API（クラウド） | 最新技術、高度な推論、詳細レビュー |

---

## 🏗 アーキテクチャ

### システム構成図

![システム構成図](docs/assets/images/system-architecture.png)

---

## 🚀 ローカル開発セットアップ

### 必要な環境

- Node.js 18+ ([公式サイト](https://nodejs.org/))
- Python 3.11+ ([公式サイト](https://www.python.org/))
- Docker Desktop ([公式サイト](https://www.docker.com/products/docker-desktop/))
- Git

### セットアップ手順

#### 1. リポジトリのクローン

```bash
git clone https://github.com/kiccho-hub/code-review-demo.git
cd code-review-demo
```

#### 2. 環境変数の設定

```bash
# フロントエンド
cd frontend
cp .env.example .env.local
# .env.localを編集

# バックエンド
cd ../backend
cp .env.example .env
# .envを編集
```

#### 3. PostgreSQLの起動（Docker Compose）

```bash
# プロジェクトルートで実行
docker-compose up -d
```

#### 4. バックエンドセットアップ

```bash
cd backend

# 仮想環境作成・有効化
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 依存パッケージインストール
pip install -r requirements.txt

# DBマイグレーション実行
alembic upgrade head

# 開発サーバー起動
uvicorn app.main:app --reload
# → http://localhost:8000
```

#### 5. フロントエンドセットアップ

```bash
cd frontend

# 依存パッケージインストール
npm install

# 開発サーバー起動
npm run dev
# → http://localhost:3000
```

### よく使うコマンド

```bash
# Docker Compose
docker-compose up -d      # PostgreSQL起動
docker-compose down        # PostgreSQL停止
docker-compose logs -f     # ログ確認

# バックエンド（backend/ディレクトリで実行）
uvicorn app.main:app --reload         # 開発サーバー起動
pytest                                # テスト実行
ruff format .                         # コードフォーマット
alembic revision --autogenerate -m "message"  # マイグレーション作成
alembic upgrade head                  # マイグレーション適用

# フロントエンド（frontend/ディレクトリで実行）
npm run dev             # 開発サーバー起動
npm run format          # コードフォーマット（Biome）
npm run build           # ビルド
npm run test            # テスト実行
```

### トラブルシューティング

#### PostgreSQL接続エラー
```bash
# Dockerコンテナの状態確認
docker-compose ps

# PostgreSQLログ確認
docker-compose logs postgres
```

#### ポート競合エラー
```bash
# ポート使用状況確認
lsof -i :3000  # フロントエンド
lsof -i :8000  # バックエンド
lsof -i :5432  # PostgreSQL
```

---

## 📱 デモ

### デスクトップ版

![デスクトップデモ](docs/assets/images/demo-desktop.gif)

### モバイル版

![モバイルデモ](docs/assets/images/demo-mobile.gif)
