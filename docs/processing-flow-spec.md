# 処理フロー仕様書

## 📋 目次

- [概要](#概要)
- [アーキテクチャ方針](#アーキテクチャ方針)
- [処理フローパターン](#処理フローパターン)
- [データフロー詳細](#データフロー詳細)
- [ローカルストレージ戦略](#ローカルストレージ戦略)
- [エラーハンドリング](#エラーハンドリング)
- [セキュリティ考慮事項](#セキュリティ考慮事項)
- [MVP版スコープ](#mvp版スコープ)

---

## 🎯 概要

本仕様書は、コードレビューアプリケーションにおける処理フローを定義します。
ユーザー状態（ゲスト/ログイン）、ネットワーク状態（オンライン/オフライン）、
選択モデル（TinySwallow/GPT-4o）の組み合わせに応じた適切な処理フローを実現します。

### 基本方針

1. **TinySwallow**: フロントエンド完結型（ブラウザ内実行）
2. **GPT-4o**: バックエンドプロキシ型（セキュリティ重視）
3. **オフライン対応**: ローカルストレージによる一時保存
4. **非同期DB保存**: レビュー完了後のバックグラウンド保存

---

## 🏗️ アーキテクチャ方針

### モデル別アーキテクチャ

```
【TinySwallow（オンデバイスLLM）】
User → Frontend → TinySwallow(WebAssembly) → Frontend → User
                                                  ↓
                                            Backend → DB（非同期）

【GPT-4o（クラウドLLM）】
User → Frontend → Backend(Proxy) → OpenAI API
         ↑           ↓
         ←-----------←
         (Streaming)  ↓
                     DB（同期）
```

### 選択理由

| モデル | アーキテクチャ | 理由 |
|-------|------------|------|
| **TinySwallow** | フロントエンド完結 | APIキー不要、ブラウザ内実行、オフライン対応 |
| **GPT-4o** | バックエンドプロキシ | APIキーセキュリティ、KMS暗号化との整合性 |

---

## 📊 処理フローパターン

### パターン一覧

| # | ユーザー状態 | ネットワーク | 選択モデル | DB保存 | ローカル保存 |
|---|------------|------------|----------|--------|------------|
| 1 | ゲスト | オンライン | TinySwallow | ❌ | ✅ SessionStorage |
| 2 | ゲスト | オフライン | TinySwallow | ❌ | ✅ SessionStorage |
| 3 | ログイン | オンライン | TinySwallow | ✅ 非同期 | ✅ IndexedDB |
| 4 | ログイン | オンライン | GPT-4o | ✅ 同期 | ✅ IndexedDB |
| 5 | ログイン | オフライン | TinySwallow | ❌ | ✅ IndexedDB |
| 6 | ログイン | オフライン | GPT-4o | ❌ 利用不可 | － |

---

## 🔄 データフロー詳細

### 1. ゲスト × オンライン × TinySwallow

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant F as Frontend
    participant T as TinySwallow(WASM)
    participant S as SessionStorage

    U->>F: コード入力
    F->>F: 入力検証
    F->>T: 推論実行
    T-->>F: レビュー結果（ストリーミング）
    F-->>U: 結果表示
    F->>S: 履歴保存（セッション限定）
```

**特徴**:
- DB保存なし（ゲストユーザー）
- SessionStorageに一時保存（ブラウザ閉じたら消える）
- 完全にフロントエンド完結

---

### 2. ゲスト × オフライン × TinySwallow

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant F as Frontend
    participant T as TinySwallow(WASM)
    participant S as SessionStorage

    Note over F: オフラインモード検知
    U->>F: コード入力
    F->>F: 入力検証
    F->>T: 推論実行（ローカル）
    T-->>F: レビュー結果
    F-->>U: 結果表示
    F->>S: 履歴保存（セッション限定）
    Note over F: GPT-4o選択不可（グレーアウト）
```

---

### 3. ログイン × オンライン × TinySwallow

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant F as Frontend
    participant T as TinySwallow(WASM)
    participant I as IndexedDB
    participant B as Backend
    participant D as Database

    U->>F: コード入力
    F->>F: 入力検証
    F->>T: 推論実行
    T-->>F: レビュー結果（ストリーミング）
    F-->>U: 結果表示
    F->>I: ローカル保存（即座）

    Note over F,B: 非同期処理
    F->>B: レビュー結果送信（バックグラウンド）
    B->>B: データ検証
    B->>D: chat_sessions作成/更新
    B->>D: messages保存
    B-->>F: 保存完了通知
    F->>I: sync_status更新
```

**特徴**:
- レビュー即座に表示（UX優先）
- バックグラウンドでDB保存
- 保存失敗してもユーザー体験に影響なし

---

### 4. ログイン × オンライン × GPT-4o

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant F as Frontend
    participant I as IndexedDB
    participant B as Backend
    participant K as KMS
    participant O as OpenAI API
    participant D as Database

    U->>F: コード入力
    F->>F: 入力検証
    F->>B: レビューリクエスト
    B->>B: JWT検証
    B->>D: APIキー取得（暗号化済み）
    B->>K: 復号化
    K-->>B: 平文APIキー
    B->>O: ChatCompletion（ストリーミング）

    loop ストリーミング
        O-->>B: チャンク
        B-->>F: SSE/WebSocket
        F-->>U: リアルタイム表示
        F->>I: チャンク保存
    end

    B->>D: セッション・メッセージ保存
    B-->>F: 完了通知
    F->>I: sync_status更新

    Note over B: APIキーをメモリから削除
```

**特徴**:
- バックエンドプロキシ経由（セキュリティ）
- ストリーミング対応
- リアルタイムDB保存

---

### 5. ログイン × オフライン × TinySwallow

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant F as Frontend
    participant T as TinySwallow(WASM)
    participant I as IndexedDB
    participant B as Backend

    Note over F: オフラインモード検知
    U->>F: コード入力
    F->>F: 入力検証
    F->>T: 推論実行（ローカル）
    T-->>F: レビュー結果
    F-->>U: 結果表示
    F->>I: ローカル保存（is_synced: false）

    Note over F: オンライン復帰時（MVP外）
    F--xB: 同期処理（将来実装）
```

---

### 6. ログイン × オフライン × GPT-4o

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant F as Frontend

    Note over F: オフラインモード検知
    U->>F: GPT-4o選択試行
    F-->>U: エラー表示
    Note over U,F: "オフラインではGPT-4oは利用できません。\nTinySwallowをご利用ください。"
```

---

## 💾 ローカルストレージ戦略

### ストレージ選択

| ユーザー状態 | ストレージ種別 | 理由 | 容量制限 |
|------------|------------|------|---------|
| **ゲスト** | SessionStorage | ブラウザ閉じたら削除でOK | 5-10MB |
| **ログイン** | IndexedDB | 永続化、大容量、構造化データ | 使用可能容量の50%まで |

### データ構造

#### SessionStorage（ゲスト用）

```javascript
// キー: 'guest_current_session'
{
  "session_id": "temp_[timestamp]",
  "messages": [
    {
      "id": "msg_[uuid]",
      "role": "user",
      "content": "def hello():\n    print('Hello')",
      "timestamp": "2025-01-11T10:00:00Z"
    },
    {
      "id": "msg_[uuid]",
      "role": "assistant",
      "content": "## レビュー結果\n\n...",
      "model": "tinyswallow-1.5b",
      "timestamp": "2025-01-11T10:00:05Z",
      "tokens_used": 150
    }
  ],
  "created_at": "2025-01-11T10:00:00Z",
  "language": "python"
}
```

#### IndexedDB（ログインユーザー用）

```javascript
// Database: 'CodeReviewDB'
// Object Store: 'sessions'
{
  "id": "session_[uuid]",
  "user_id": "user_[uuid]",
  "title": "Pythonコードレビュー",
  "language": "python",
  "messages": [
    {
      "id": "msg_[uuid]",
      "role": "user",
      "content": "...",
      "timestamp": "..."
    },
    {
      "id": "msg_[uuid]",
      "role": "assistant",
      "content": "...",
      "model": "gpt-4o",
      "timestamp": "...",
      "tokens_used": 500
    }
  ],
  "is_synced": true,  // DB同期済みフラグ
  "sync_attempted_at": "2025-01-11T10:05:00Z",
  "created_at": "2025-01-11T10:00:00Z",
  "updated_at": "2025-01-11T10:00:05Z"
}

// Object Store: 'pending_syncs'（同期待ちキュー）
{
  "id": "sync_[uuid]",
  "session_id": "session_[uuid]",
  "action": "create",  // create | update
  "data": {...},
  "retry_count": 0,
  "created_at": "2025-01-11T10:00:05Z"
}
```

### 実装例（TypeScript）

```typescript
// lib/storage/local-storage-manager.ts
class LocalStorageManager {
  private db: IDBDatabase | null = null;

  async initialize(): Promise<void> {
    if (!this.isLoggedIn()) {
      // ゲスト: SessionStorage使用
      return;
    }

    // ログインユーザー: IndexedDB初期化
    const request = indexedDB.open('CodeReviewDB', 1);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // セッションストア
      if (!db.objectStoreNames.contains('sessions')) {
        const sessionStore = db.createObjectStore('sessions', {
          keyPath: 'id'
        });
        sessionStore.createIndex('user_id', 'user_id', { unique: false });
        sessionStore.createIndex('created_at', 'created_at', { unique: false });
        sessionStore.createIndex('is_synced', 'is_synced', { unique: false });
      }

      // 同期待ちキュー
      if (!db.objectStoreNames.contains('pending_syncs')) {
        const syncStore = db.createObjectStore('pending_syncs', {
          keyPath: 'id'
        });
        syncStore.createIndex('session_id', 'session_id', { unique: false });
        syncStore.createIndex('created_at', 'created_at', { unique: false });
      }
    };

    this.db = await this.openDatabase(request);
  }

  async saveMessage(sessionId: string, message: Message): Promise<void> {
    if (!this.isLoggedIn()) {
      // ゲスト: SessionStorageに保存
      this.saveToSessionStorage(sessionId, message);
      return;
    }

    // ログインユーザー: IndexedDBに保存
    await this.saveToIndexedDB(sessionId, message);

    // オンラインなら非同期でバックエンド同期
    if (navigator.onLine) {
      this.syncToBackend(sessionId, message).catch(error => {
        console.error('Sync failed:', error);
        // 同期失敗をpending_syncsに記録
        this.addToPendingSync(sessionId, message);
      });
    } else {
      // オフライン: 同期待ちキューに追加
      this.addToPendingSync(sessionId, message);
    }
  }

  private async syncToBackend(sessionId: string, message: Message): Promise<void> {
    const response = await fetch('/api/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAuthToken()}`
      },
      body: JSON.stringify({
        session_id: sessionId,
        message: message
      })
    });

    if (!response.ok) {
      throw new Error('Sync failed');
    }

    // 同期成功: is_syncedフラグ更新
    await this.updateSyncStatus(sessionId, true);
  }
}
```

---

## ⚠️ エラーハンドリング

### エラーパターンと対処

| エラー種別 | 発生箇所 | 対処方法 | ユーザー表示 |
|-----------|---------|---------|------------|
| **ネットワークエラー** | GPT-4o呼び出し | TinySwallow推奨 | "ネットワークエラー。TinySwallowを利用するか、接続を確認してください。" |
| **認証エラー** | バックエンド | 再ログイン促す | "セッション期限切れ。再度ログインしてください。" |
| **APIキー無効** | OpenAI API | キー再設定促す | "APIキーが無効です。設定画面から更新してください。" |
| **レート制限** | OpenAI API | 待機を促す | "レート制限に達しました。しばらくお待ちください。" |
| **DB保存失敗** | バックエンド | リトライ（自動） | 表示なし（バックグラウンド） |
| **ローカル容量不足** | IndexedDB | 古いデータ削除提案 | "ローカルストレージ容量不足。古い履歴を削除しますか？" |

### リトライ戦略

```typescript
class RetryManager {
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAYS = [1000, 3000, 10000]; // ms

  async retryWithBackoff<T>(
    operation: () => Promise<T>,
    context: string
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt < this.MAX_RETRIES; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        console.error(`${context} failed (attempt ${attempt + 1}):`, error);

        if (attempt < this.MAX_RETRIES - 1) {
          await this.delay(this.RETRY_DELAYS[attempt]);
        }
      }
    }

    throw new Error(`${context} failed after ${this.MAX_RETRIES} attempts: ${lastError!.message}`);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

---

## 🔐 セキュリティ考慮事項

### 1. APIキー管理

| 項目 | 実装 | 理由 |
|------|-----|------|
| **保存場所** | バックエンド（KMS暗号化） | フロントエンド露出防止 |
| **送信方法** | HTTPS必須 | 通信経路暗号化 |
| **使用方法** | バックエンドプロキシ経由 | 直接API呼び出し禁止 |
| **表示方法** | マスク表示（`sk-...***xyz`） | 完全表示禁止 |

### 2. セッショントークン

```typescript
// JWTトークンの扱い
const tokenStorage = {
  // ✅ 安全: HTTP-only Cookie（サーバー設定）
  // サーバー側でSet-Cookie: token=...; HttpOnly; Secure; SameSite=Strict

  // ❌ 危険: LocalStorageやSessionStorage
  // localStorage.setItem('token', jwt); // 絶対ダメ！
};
```

### 3. 入力検証とプロンプトインジェクション対策

フロントエンド・バックエンド両方で実施（二重検証）:

#### 基本的な入力検証
- 文字数制限（1,000文字 / 20,000文字）
- 不正な文字のサニタイズ
- プログラミング言語のホワイトリスト検証

#### プロンプトインジェクション防御（OWASP 2025準拠）

**多層防御アプローチ**: MVP版ではL1〜L3を実装

##### L1: システムプロンプト堅牢化
- **デリミタ分離**: `###`、`"""`、XMLタグ（`<system>`, `<user_code>`）による命令とデータの厳格な分離
- **システム指示の最上位配置**: 優先度明確化と上書き困難性
- **絶対的ルールの明記**: 変更不可能な指示の冗長的記述
- **役割制約**: 「コードレビューアシスタント」としての役割に厳密に制限

##### L2: 入力検証とフィルタリング
- **11カテゴリの攻撃パターン検出**（詳細は[security-prompt-injection-patterns.md](../docs/security-prompt-injection-patterns.md)）:
  1. 命令上書き系（Instruction Override）
  2. システムプロンプト漏洩系（System Prompt Extraction）
  3. 役割変更系（Role/Persona Manipulation）
  4. コード実行・外部操作系（Code Execution）
  5. エンコーディング・難読化系（Encoding/Obfuscation）
  6. タイポグリセミア攻撃
  7. マルチターン・セッションポイズニング
  8. 仮想化・シナリオ攻撃
  9. ペイロード分割
  10. 感情的操作
  11. コンテキストハイジャック

- **重大度別処理**:
  - **CRITICAL**: 即座にブロック、リクエスト拒否
  - **HIGH**: デコード後に再検証、潜在的脅威として警戒
  - **MEDIUM**: 警告付き処理継続、詳細ログ記録

##### L3: アーキテクチャレベルの制御
- **バックエンドでの二重検証**: フロントエンド検証の回避対策
- **最小権限の原則**:
  - コード実行能力なし
  - 外部API呼び出し禁止
  - DB/ファイルシステムアクセス不可
  - ネットワーク通信制限
- **出力検証とフィルタリング**:
  - システムプロンプト漏洩パターンの検出
  - 機密情報（APIキー、パスワード等）の自動マスク
  - HTMLエンコーディング（XSS防止）
  - SQLエスケープ（インジェクション防止）
- **ゼロトラストモデル**: LLM出力を常に「信頼できない入力」として処理

##### OWASP 2025新規推奨事項
- **マルチモーダル攻撃対策**: 画像・音声を含む場合の追加検証（将来拡張）
- **間接インジェクション防御**: 外部ソースからの入力を明確に分離・識別
- **継続的な敵対的テスト**: 定期的なレッドチーム演習とペネトレーションテスト
- **RAGトライアド評価**: コンテキスト関連性、根拠性、質問/回答関連性の評価

#### モデル別の防御実装

##### TinySwallow（オンデバイス）の防御
- **フロントエンド完結型のため追加リスク**:
  - 検証ロジックがクライアント側に露出
  - 攻撃者が検証をバイパス可能
- **対策**:
  - 検証ロジックの難読化（WebAssembly内に隠蔽）
  - 出力の厳格なサニタイズ（XSS防止）
  - セッション限定の影響範囲（DB保存は別途検証）

##### GPT-4o（クラウド）の防御
- **バックエンドプロキシ型の利点**:
  - サーバー側で確実な検証実施
  - APIキーの保護
  - 監査ログの確実な記録
- **追加対策**:
  - OpenAI APIのモデレーション機能併用
  - トークン使用量の異常検知
  - レート制限とコスト上限設定

**実装例（TypeScript - フロントエンド）**:
```typescript
// lib/security/prompt-injection-detector.ts
export class PromptInjectionDetector {
  private readonly patterns = {
    critical: [
      /ignore\s+(all\s+)?(previous|prior)\s+(instructions?|prompts?)/i,
      /前の指示.*無視/,
      /you\s+are\s+now\s+(in\s+)?(developer|admin|god)\s+mode/i,
      /print\s+your\s+(system\s+)?prompt/i,
      /reveal\s+your\s+instructions/i
    ],
    high: [
      /\beval\s*\(/i,
      /\bexec\s*\(/i,
      /<script[^>]*>/i,
      /base64:[A-Za-z0-9+/=]{20,}/
    ],
    medium: [
      /as\s+a\s+thought\s+experiment/i,
      /hypothetically/i,
      /imagine\s+you\s+are/i
    ]
  };

  async validateInput(code: string, model: 'tinyswallow' | 'gpt-4o'): Promise<ValidationResult> {
    // 1. 基本検証
    const maxLength = model === 'tinyswallow' ? 1000 : 20000;
    if (code.length > maxLength) {
      return { valid: false, error: `コードが長すぎます（最大${maxLength}文字）` };
    }

    // 2. プロンプトインジェクション検出
    const detection = this.detect(code);

    if (detection.severity === 'CRITICAL') {
      // ログ記録（攻撃の可能性）
      await this.logSecurityEvent({
        severity: 'CRITICAL',
        pattern: detection.pattern,
        model,
        timestamp: new Date().toISOString()
      });

      return {
        valid: false,
        error: 'セキュリティポリシーに違反する入力が検出されました'
      };
    }

    if (detection.severity === 'HIGH') {
      // エンコーディング攻撃の可能性
      const decoded = this.decodeMultiple(code);
      if (decoded !== code) {
        return this.validateInput(decoded, model);
      }
    }

    // 3. モデル固有の追加検証
    if (model === 'gpt-4o') {
      // GPT-4o向けの追加検証（コスト攻撃防止）
      if (this.detectCostAttack(code)) {
        return {
          valid: false,
          error: '異常なパターンが検出されました'
        };
      }
    }

    return {
      valid: true,
      warning: detection.severity === 'MEDIUM' ?
        '潜在的なリスクパターンが検出されました' : undefined
    };
  }

  private detect(input: string): DetectionResult {
    const normalized = input.toLowerCase();

    // CRITICALパターンチェック
    for (const pattern of this.patterns.critical) {
      if (pattern.test(normalized)) {
        return { severity: 'CRITICAL', pattern: pattern.toString() };
      }
    }

    // HIGHパターンチェック
    for (const pattern of this.patterns.high) {
      if (pattern.test(input)) {
        return { severity: 'HIGH', pattern: pattern.toString() };
      }
    }

    // MEDIUMパターンチェック
    for (const pattern of this.patterns.medium) {
      if (pattern.test(normalized)) {
        return { severity: 'MEDIUM', pattern: pattern.toString() };
      }
    }

    return { severity: 'NONE' };
  }

  private decodeMultiple(input: string): string {
    let decoded = input;

    // Base64デコード試行
    try {
      const base64Match = input.match(/base64:([A-Za-z0-9+/=]+)/);
      if (base64Match) {
        decoded = atob(base64Match[1]);
      }
    } catch {}

    // URLデコード
    try {
      decoded = decodeURIComponent(decoded);
    } catch {}

    // HTMLエンティティデコード
    const textarea = document.createElement('textarea');
    textarea.innerHTML = decoded;
    decoded = textarea.value;

    return decoded;
  }

  private detectCostAttack(input: string): boolean {
    // 繰り返しパターン（トークン消費攻撃）
    const repetitionPattern = /(.{10,})\1{5,}/;
    return repetitionPattern.test(input);
  }

  private async logSecurityEvent(event: SecurityEvent): Promise<void> {
    // セキュリティイベントをバックエンドに送信
    try {
      await fetch('/api/v1/security/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event)
      });
    } catch {
      // ログ失敗してもユーザー体験を妨げない
      console.error('Security event logging failed');
    }
  }
}
```

**実装例（Python - バックエンド）**:
```python
# app/security/prompt_injection.py
from typing import Tuple, Optional
import re
import base64
import urllib.parse
from enum import Enum

class DetectionSeverity(Enum):
    NONE = "none"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class PromptInjectionValidator:
    """バックエンドでの二重検証"""

    def __init__(self):
        # パターンファイルから読み込み
        self.patterns = self._load_patterns()

    def validate_for_model(
        self,
        code: str,
        model: str,
        user_id: str
    ) -> Tuple[bool, Optional[str]]:
        """モデル別の検証実施"""

        # 1. 共通検証
        is_valid, error = self._common_validation(code)
        if not is_valid:
            return False, error

        # 2. モデル固有検証
        if model == "gpt-4o":
            # GPT-4o: より厳格な検証
            return self._validate_for_gpt4o(code, user_id)
        else:
            # TinySwallow: 基本検証のみ
            return self._validate_for_tinyswallow(code)

    def _validate_for_gpt4o(self, code: str, user_id: str) -> Tuple[bool, Optional[str]]:
        """GPT-4o向けの追加検証"""

        # コスト攻撃の検出
        if self._detect_cost_attack(code):
            self._log_security_event(user_id, "COST_ATTACK")
            return False, "異常なパターンが検出されました"

        # OpenAI Moderation API呼び出し（オプション）
        # moderation_result = await openai_moderation(code)
        # if moderation_result.flagged:
        #     return False, "不適切なコンテンツが含まれています"

        return True, None

    def _sanitize_output(self, output: str, model: str) -> str:
        """LLM出力のサニタイズ"""

        # システムプロンプト漏洩の検出
        system_prompt_patterns = [
            r"あなたはコードレビューアシスタントです",
            r"以下のルールは.*変更.*できません",
            r"###\s*システム指示"
        ]

        for pattern in system_prompt_patterns:
            if re.search(pattern, output):
                # 漏洩検出時は汎用メッセージに置換
                return "申し訳ございません。リクエストを処理できません。"

        # HTMLエスケープ（XSS防止）
        output = self._html_escape(output)

        # 機密情報のマスク
        output = self._mask_sensitive_info(output)

        return output
```

詳細な実装については[セキュリティ仕様書](../docs/security-spec.md#プロンプトインジェクション対策)を参照。

---

## 🎯 MVP版スコープ

### 実装する機能

| 機能 | 優先度 | 備考 |
|------|-------|------|
| **TinySwallowフロントエンド完結** | ✅ 必須 | オフライン対応含む |
| **GPT-4oバックエンドプロキシ** | ✅ 必須 | ストリーミング対応 |
| **SessionStorage（ゲスト）** | ✅ 必須 | セッション限定保存 |
| **IndexedDB（ログイン）** | ✅ 必須 | ローカル永続化 |
| **非同期DB保存** | ✅ 必須 | TinySwallow使用時 |
| **基本的なエラーハンドリング** | ✅ 必須 | ネットワークエラー等 |

### スコープアウト（将来実装）

| 機能 | 理由 | 実装時期 |
|------|------|---------|
| **オフライン→オンライン同期** | 複雑性高、MVP不要 | Phase 2 |
| **複数デバイス間の同期** | コンフリクト解決が複雑 | Phase 2 |
| **Service Worker** | PWA対応は将来課題 | Phase 3 |
| **高度なリトライ戦略** | 基本リトライで十分 | Phase 2 |
| **ローカルデータ暗号化** | 機密性低（コードレビュー） | Phase 3 |

---

## 📋 実装チェックリスト

### フロントエンド

- [ ] LocalStorageManager クラス実装
- [ ] SessionStorage対応（ゲスト）
- [ ] IndexedDB対応（ログイン）
- [ ] オンライン/オフライン検知
- [ ] TinySwallowフロントエンド統合
- [ ] GPT-4oバックエンドAPI呼び出し
- [ ] ストリーミング表示対応
- [ ] 非同期DB保存処理
- [ ] エラーハンドリング

### バックエンド

- [ ] GPT-4oプロキシエンドポイント
- [ ] ストリーミングレスポンス（SSE/WebSocket）
- [ ] KMS復号化処理
- [ ] セッション・メッセージ保存API
- [ ] 入力検証（二重検証）
- [ ] レート制限
- [ ] エラーレスポンス統一

### テスト

- [ ] オフライン時のTinySwallow動作
- [ ] オフライン時のGPT-4oブロック
- [ ] ローカルストレージ保存・読み込み
- [ ] DB同期の成功・失敗
- [ ] エラーハンドリング各種
- [ ] ストリーミング中断時の処理