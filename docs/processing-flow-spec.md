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

**動作**: 自動的にTinySwallowに切り替え + Toast通知表示（5秒間）

**UX優先の設計**: エラー表示ではなく、ユーザーフレンドリーな自動切り替えを採用。切り替え時には「オフラインのため、モデルをTinySwallowに切り替えました。」というToast通知を画面上部中央に5秒間表示します。

**データ保存**:
- DB保存: ❌（オフラインのため不可）
- ローカル保存: ✅ IndexedDB

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant F as Frontend
    participant T as TinySwallow(WASM)
    participant I as IndexedDB

    Note over F: オフラインモード検知
    Note over F: GPT-4o選択状態を検出
    F->>F: TinySwallowに自動切り替え
    F-->>U: Toast通知表示（5秒間）
    Note over U,F: "オフラインのため、モデルを<br/>TinySwallowに切り替えました。"
    U->>F: コード入力
    F->>F: 入力検証
    F->>T: 推論実行
    T-->>F: レビュー結果（ストリーミング）
    F-->>U: 結果表示
    F->>I: 履歴保存（ローカルのみ）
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

#### プロンプトインジェクション防御

本アプリケーションでは、OWASP Top 10 for LLM 2025で第1位のリスクとして認識されているプロンプトインジェクション攻撃に対して、多層防御アプローチを採用しています。

**主な対策**:
- システムプロンプトとユーザー入力の厳格な分離（デリミタ使用）
- LLMへの最小権限付与（推論のみ、外部APIアクセス不可）
- LLM出力のサニタイズとフィルタリング

詳細な実装とパターンについては[セキュリティ仕様書 - プロンプトインジェクション対策](../docs/security-spec.md#プロンプトインジェクション対策)を参照。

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