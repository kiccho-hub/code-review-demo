# Code Review Demo - AIコードレビューアプリケーション

> オンデバイスLLMとクラウドLLMを使い分ける、あらゆるシーンに対応できるコードレビューツール

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![GCP](https://img.shields.io/badge/GCP-Cloud%20Run-4285F4?logo=google-cloud)](https://cloud.google.com/run)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-009688?logo=fastapi)](https://fastapi.tiangolo.com/)

---

## 📚 関連ドキュメント
- [デザイン仕様書](docs/design-spec.md) - UI/UXデザイン、カラーパレット、コンポーネント設計
- [データベース仕様書](docs/database-spec.md) - テーブル設計、ER図、インデックス戦略
- [セキュリティ仕様書](docs/security-spec.md) - 認証、認可、入力サニタイズ、セキュリティ対策
- [インフラ仕様書](docs/infra-spec.md) - GCP構成、Terraform、コスト試算
- [開発ガイド](docs/development-guide.md) - セットアップ、開発フロー、トラブルシューティング

## 📋 目次

- [プロジェクト概要](#-プロジェクト概要)
- [このアプリケーションの独自性](#-このアプリケーションの独自性)
- [ターゲット顧客と価値提案](#-ターゲット顧客と価値提案)
- [技術スタック](#-技術スタック)
- [アーキテクチャ](#-アーキテクチャ)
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

**最適な使用シーン**:
- 機密コードのレビュー（金融、医療、官公庁）
- オフライン環境での開発
- 頻繁なレビュー実行（コスト削減）
- 日常的なコーディング規約チェック

#### クラウドLLM（OpenAI GPT-4o）

**特徴**:
- 🌐 最新の学習データに基づく知識
- 🧠 高度な推論能力
- 📚 幅広い技術スタックへの対応
- 🔄 継続的なモデル更新

**最適な使用シーン**:
- 最新ライブラリ・フレームワークのレビュー
- 複雑なアーキテクチャの分析
- 高度なリファクタリング提案
- 新技術を使ったコードのレビュー

### この組み合わせの強み

**両方のLLMでコードレビューができる** = **あらゆるユースケースに対応**

- 💼 金融機関: 機密コードはTinySwallow、公開予定コードはGPT-4o
- 🏭 製造業: 工場内オフライン開発はTinySwallow、技術調査はGPT-4o
- 🚀 スタートアップ: 日常レビューはTinySwallow（コスト削減）、重要判断はGPT-4o
- 🎓 教育機関: 学生の練習はTinySwallow、実践的レビューはGPT-4o

---

## 🎯 ターゲット顧客と価値提案

### ターゲット

**デジタル化・AI活用を進める幅広い業種**

ソフトウェア開発企業、製造業（DX推進）、金融機関、医療、官公庁、教育機関、スタートアップなど

### 共通ニーズ

- コードレビュー効率化
- 機密情報の外部漏洩防止
- AI活用による生産性向上
- コスト最適化

### 価値提案

> **「機密コードも、最新技術も。1つのツールで全てのレビューシーンに対応」**

**シーン1: セキュアな開発**  
金融機関で顧客データを扱うコード → TinySwallowで外部送信なしレビュー

**シーン2: 最新技術の活用**  
新しいフレームワークを使ったコード → GPT-4oで最新のベストプラクティス適用

**シーン3: ハイブリッド活用**  
機密部分はTinySwallow、公開予定コードはGPT-4o → 1つのツールで使い分け

**シーン4: オフライン開発**  
工場や研究施設の閉域環境 → TinySwallowで完全オフライン動作

**シーン5: コスト最適化**  
日常的なレビューはTinySwallow（無料）、重要な判断はGPT-4o（有料） → コスト効率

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

## 📱 デモ

### デスクトップ版

![デスクトップデモ](docs/assets/images/demo-desktop.gif)

### モバイル版

![モバイルデモ](docs/assets/images/demo-mobile.gif)
