/**
 * TinySwallow WebLLMサービス
 */
import * as webllm from '@mlc-ai/web-llm';

// システムプロンプト定数（エクスポート）
export const SYSTEM_PROMPT_REVIEW = `あなたは優秀なコードレビュアーです。以下の観点でコードが入力されたらレビューしてください：

1. **バグ・エラー検出**: 文法エラー、ロジックエラー、ランタイムエラー
2. **コード品質**: 可読性、命名規則、コメント
3. **ベストプラクティス**: 言語固有の推奨パターン、アンチパターン
4. **セキュリティ**: 脆弱性、機密情報のハードコーディング
5. **保守性**: コード複雑度、責務分離、リファクタリング提案`;

export const SYSTEM_PROMPT_EXPLAIN = `あなたは優秀なプログラミング講師です。以下の観点でコードが入力されたら、初心者にもわかりやすく解説してください：

1. **目的**: このコードが何を実現しようとしているか
2. **処理内容**: どのような処理を行っているか（概要）
3. **ステップ**: 処理の流れを段階的に説明
4. **複雑な箇所**: 長い関数や複雑なロジックがあれば簡潔に解説`;

// ダウンロード状態の型定義
export type DownloadStatus =
  | 'idle' // 未ダウンロード
  | 'downloading' // ダウンロード中
  | 'completed' // ダウンロード完了
  | 'error'; // エラー

// プログレスレポートの型定義
export interface ProgressReport {
  progress: number; // 0-1の進捗率
  text: string; // 進捗メッセージ
  timeElapsed: number; // 経過時間（ミリ秒）
}

// チャットメッセージの型定義
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// レビュー生成オプション
export interface GenerateOptions {
  temperature?: number;
  top_p?: number;
}

/**
 * TinySwallow-1.5BモデルをWebLLM経由でブラウザ内実行するサービス
 */
export class TinySwallowService {
  private engine: webllm.MLCEngine | null = null;
  private downloadStatus: DownloadStatus = 'idle';
  private downloadProgress: number = 0;
  private progressCallback?: (report: ProgressReport) => void;
  private abortController: AbortController | null = null;
  private generationAbortController: AbortController | null = null; // 生成停止用

  // モデル設定
  private readonly appConfig: webllm.AppConfig = {
    model_list: [
      {
        model:
          'https://huggingface.co/SakanaAI/TinySwallow-1.5B-Instruct-q4f32_1-MLC',
        model_id: 'TinySwallow-1.5B',
        model_lib:
          webllm.modelLibURLPrefix +
          webllm.modelVersion +
          '/Qwen2-1.5B-Instruct-q4f32_1-ctx4k_cs1k-webgpu.wasm',
      },
    ],
  };

  /**
   * モデルがダウンロード済みかチェック
   *
   * IndexedDBにモデルデータが存在するか確認する
   * engineが未初期化でも、WebLLMのAPIを直接使用してチェック
   */
  async isModelDownloaded(): Promise<boolean> {
    try {
      console.log('🔍 Checking if model is in cache...');
      // WebLLMのhasModelInCache APIを使用してIndexedDBをチェック
      // カスタムappConfigを渡すことで、プリビルドモデルリストにないモデルもチェック可能
      const hasModel = await webllm.hasModelInCache(
        'TinySwallow-1.5B',
        this.appConfig
      );
      console.log(`📦 Model in cache: ${hasModel}`);
      return hasModel;
    } catch (error) {
      console.error('❌ Error checking model download status:', error);
      return false;
    }
  }

  /**
   * ダウンロード状態を取得
   */
  getDownloadStatus(): DownloadStatus {
    return this.downloadStatus;
  }

  /**
   * ダウンロード進捗を取得（0-100）
   */
  getDownloadProgress(): number {
    return this.downloadProgress * 100;
  }

  /**
   * エンジンを初期化（ダウンロード済みモデルを使用）
   *
   * ページリロード後など、既にダウンロード済みのモデルを初期化する際に使用
   * 冪等性を保証: 既に初期化済みの場合はスキップ
   */
  async initializeEngine(
    onProgress?: (report: ProgressReport) => void
  ): Promise<void> {
    // 既に初期化済みの場合はスキップ（冪等性保証）
    if (this.engine !== null) {
      console.log('✅ Engine already initialized, skipping initialization...');
      return;
    }

    try {
      console.log('🔄 Initializing TinySwallow engine...');

      // WebLLMエンジンを初期化（IndexedDBから既存モデルを読み込む）
      this.engine = await webllm.CreateMLCEngine('TinySwallow-1.5B', {
        appConfig: this.appConfig,
        initProgressCallback: (report) => {
          this.downloadProgress = report.progress;
          if (onProgress) {
            onProgress({
              progress: report.progress,
              text: report.text,
              timeElapsed: report.timeElapsed,
            });
          }
        },
      });

      this.downloadStatus = 'completed';
      this.downloadProgress = 1.0;
      console.log('✅ TinySwallow engine initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize engine:', error);
      this.downloadStatus = 'error';
      this.engine = null;
      throw error;
    }
  }

  /**
   * モデルをダウンロードしてエンジンを初期化
   */
  async downloadModel(
    onProgress: (report: ProgressReport) => void
  ): Promise<void> {
    if (this.downloadStatus === 'downloading') {
      throw new Error('モデルのダウンロードが既に進行中です');
    }

    if (this.downloadStatus === 'completed' && this.engine !== null) {
      throw new Error('モデルは既にダウンロード済みです');
    }

    try {
      this.downloadStatus = 'downloading';
      this.downloadProgress = 0;
      this.progressCallback = onProgress;
      this.abortController = new AbortController();

      // WebLLMエンジンを初期化（ダウンロードも自動実行）
      this.engine = await webllm.CreateMLCEngine('TinySwallow-1.5B', {
        appConfig: this.appConfig,
        initProgressCallback: (report) => {
          this.downloadProgress = report.progress;
          if (this.progressCallback) {
            this.progressCallback({
              progress: report.progress,
              text: report.text,
              timeElapsed: report.timeElapsed,
            });
          }
        },
      });

      this.downloadStatus = 'completed';
      this.downloadProgress = 1.0;
    } catch (error) {
      this.downloadStatus = 'error';
      this.engine = null;
      throw error;
    } finally {
      this.abortController = null;
    }
  }

  /**
   * ダウンロードをキャンセル
   */
  cancelDownload(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.downloadStatus = 'idle';
    this.downloadProgress = 0;
  }

  /**
   * コードレビューをストリーミング生成
   */
  async *generateStreaming(
    messages: ChatMessage[],
    options: GenerateOptions = {}
  ): AsyncGenerator<string, void, unknown> {
    if (!this.engine) {
      throw new Error(
        'エンジンが初期化されていません。先にモデルをダウンロードしてください。'
      );
    }

    // 前回の生成を停止
    if (this.generationAbortController) {
      this.generationAbortController.abort();
    }

    // 新しいAbortControllerを作成
    this.generationAbortController = new AbortController();
    const currentController = this.generationAbortController;

    try {
      const completion = await this.engine.chat.completions.create({
        stream: true,
        messages: messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
        temperature: options.temperature ?? 0.7,
        top_p: options.top_p ?? 0.95,
        logit_bias: { '14444': -100 }, // TinySwallow-ChatUIと同じ設定
      });

      for await (const chunk of completion) {
        // Abortされた場合は即座に終了
        if (currentController.signal.aborted) {
          break;
        }

        const content = chunk.choices[0]?.delta.content;
        if (content) {
          yield content;
        }
      }
    } catch (error) {
      // Abortエラーは無視、それ以外は再スロー
      if (error instanceof Error && error.name !== 'AbortError') {
        throw error;
      }
    } finally {
      // クリーンアップ
      if (this.generationAbortController === currentController) {
        this.generationAbortController = null;
      }
    }
  }

  /**
   * ストリーミングでコードレビューを生成（会話履歴対応）
   *
   * @param messages - 会話履歴を含むメッセージ配列
   *   - messages[0]: システムプロンプト（role: 'system'）
   *   - messages[1~n]: ユーザーとアシスタントの会話履歴
   * @returns ストリーミングで生成されたテキスト
   */
  async *generateReviewStreaming(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    options: GenerateOptions = {}
  ): AsyncGenerator<string, void, unknown> {
    if (!this.engine) {
      throw new Error(
        'エンジンが初期化されていません。先にモデルをダウンロードしてください。'
      );
    }

    // 重要: 毎回新しいAbortControllerを作成
    this.generationAbortController = new AbortController();
    const currentController = this.generationAbortController;
    console.log('=== New AbortController created ===');
    console.log('AbortController signal:', currentController.signal);

    try {
      const completion = await this.engine.chat.completions.create({
        stream: true,
        messages: messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
        temperature: options.temperature ?? 0.7,
        top_p: options.top_p ?? 0.95,
        logit_bias: { '14444': -100 },
      });

      let isAborted = false;

      for await (const chunk of completion) {
        // Abortチェックを先頭で実行
        if (currentController.signal.aborted) {
          console.log('⚠️ Abort signal detected, breaking loop...');
          isAborted = true;
          break;
        }

        const content = chunk.choices[0]?.delta.content;
        if (content) {
          yield content;
        }
      }

      if (isAborted) {
        console.log('✅ Generation aborted by user');
      } else {
        console.log('✅ Generation completed successfully');
      }
    } catch (error: any) {
      console.error('❌ Error during generation:', error);

      // WebLLM特有のエラーを確認
      if (error.name === 'AbortError' || error.message?.includes('abort')) {
        console.log('⚠️ Generation aborted (caught in catch block)');
        return; // 正常な停止として扱う
      }

      throw error; // その他のエラーは再スロー
    } finally {
      // 必ず実行: AbortControllerをクリーンアップ
      if (this.generationAbortController === currentController) {
        this.generationAbortController = null;
        console.log('=== AbortController cleaned up ===');
      }
    }
  }

  /**
   * エンジンが初期化されているかチェック
   *
   * @returns エンジンが初期化されている場合はtrue
   */
  isEngineInitialized(): boolean {
    return this.engine !== null;
  }

  /**
   * 生成を停止
   *
   * エンジンは初期化せず、AbortControllerのみをクリーンアップ。
   * 次回の生成でエンジンを再利用可能。
   */
  stopGeneration(): void {
    console.log('=== stopGeneration called ===');

    if (this.generationAbortController) {
      console.log(
        'Aborting generation with signal:',
        this.generationAbortController.signal
      );
      console.log(
        'Signal aborted before abort():',
        this.generationAbortController.signal.aborted
      );

      this.generationAbortController.abort();

      console.log(
        'Signal aborted after abort():',
        this.generationAbortController.signal.aborted
      );
      this.generationAbortController = null;
    } else {
      console.log('No active AbortController to abort');
    }

    // エンジンは初期化しない（次回の生成で再利用）
    console.log('Engine kept alive for reuse');
    console.log('=== stopGeneration completed ===');
  }

  /**
   * エンジンをリセット
   */
  resetEngine(): void {
    this.engine = null;
    this.downloadStatus = 'idle';
    this.downloadProgress = 0;
  }

  /**
   * メモリクリーンアップ
   */
  async cleanup(): Promise<void> {
    if (this.engine) {
      // WebLLMエンジンのクリーンアップ（必要に応じて）
      this.engine = null;
    }
    this.downloadStatus = 'idle';
    this.downloadProgress = 0;
  }
}

// シングルトンインスタンス
let tinySwallowService: TinySwallowService | null = null;

/**
 * TinySwallowServiceのシングルトンインスタンスを取得
 */
export const getTinySwallowService = (): TinySwallowService => {
  if (!tinySwallowService) {
    tinySwallowService = new TinySwallowService();
  }
  return tinySwallowService;
};
