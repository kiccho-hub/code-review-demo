/**
 * ストリーミングレスポンスパーサー
 * AIレスポンスをCONTENTとCODEに分離
 */

export class StreamParser {
  private buffer = '';
  private mode: 'idle' | 'content' | 'code' = 'idle';
  private contentBuffer = '';
  private codeBuffer = '';

  /**
   * ストリーミングチャンクをパース
   */
  public parseChunk(chunk: string): {
    content?: string;
    code?: string;
    isComplete: boolean;
  } {
    this.buffer += chunk;

    // ==CONTENT== マーカーを検出
    if (this.mode === 'idle' && this.buffer.includes('==CONTENT==')) {
      this.mode = 'content';
      const parts = this.buffer.split('==CONTENT==');
      this.buffer = parts[1] || '';
    }

    // ==CODE== マーカーを検出（contentモードから遷移）
    if (this.mode === 'content' && this.buffer.includes('==CODE==')) {
      const [content, remaining] = this.buffer.split('==CODE==');
      this.contentBuffer += content;
      this.mode = 'code';
      this.buffer = remaining || '';
    }

    // ==END== マーカーを検出（完了）
    if (this.buffer.includes('==END==')) {
      if (this.mode === 'code') {
        const [code] = this.buffer.split('==END==');
        this.codeBuffer += code;
      } else if (this.mode === 'content') {
        // CODEセクションがない場合
        const [content] = this.buffer.split('==END==');
        this.contentBuffer += content;
      }

      const result = {
        content: this.contentBuffer.trim(),
        code: this.codeBuffer.trim() || undefined,
        isComplete: true,
      };

      return result;
    }

    // バッファに蓄積（まだ完了していない）
    if (this.mode === 'content') {
      // contentBufferに今回のバッファを追加
      this.contentBuffer += this.buffer;
      this.buffer = ''; // バッファをクリア

      // リアルタイム表示用にcontentの途中経過を返す
      return {
        content: this.contentBuffer,
        isComplete: false,
      };
    }

    // codeモードの場合、ストリーミング停止（完了まで何も返さない）
    if (this.mode === 'code') {
      this.codeBuffer += this.buffer;
      this.buffer = '';
      // CODEセクションはリアルタイム表示しない
      return { isComplete: false };
    }

    return { isComplete: false };
  }

  /**
   * パーサーをリセット
   */
  public reset(): void {
    this.buffer = '';
    this.mode = 'idle';
    this.contentBuffer = '';
    this.codeBuffer = '';
  }

  /**
   * 完全なレスポンスを解析（非ストリーミング用）
   */
  public parseComplete(response: string): {
    content: string;
    code?: string;
    isComplete: boolean;
  } {
    // ==CONTENT==と==CODE==のセクションを抽出
    const contentMatch = response.match(
      /==CONTENT==([\s\S]*?)(?:==CODE==|==END==|$)/
    );
    const codeMatch = response.match(/==CODE==([\s\S]*?)(?:==END==|$)/);

    const result = {
      content: contentMatch ? contentMatch[1].trim() : response,
      code: codeMatch ? codeMatch[1].trim() : undefined,
      isComplete: true,
    };

    return result;
  }

  /**
   * 現在の状態を取得（デバッグ用）
   */
  public getState() {
    return {
      mode: this.mode,
      hasContent: !!this.contentBuffer,
      hasCode: !!this.codeBuffer,
    };
  }

  /**
   * 蓄積されたContentを取得
   */
  public getContent(): string {
    return this.contentBuffer.trim();
  }

  /**
   * 蓄積されたCodeを取得
   */
  public getCode(): string | undefined {
    return this.codeBuffer.trim() || undefined;
  }
}

// エクスポート
export default StreamParser;
