/**
 * ストリーミングレスポンスパーサー（最適化版）
 * - ストリーミング中: ==CONTENT==から==CODE==までをリアルタイム表示
 * - 完了後: buffer全体から一度だけパース
 */

export class StreamParser {
  private buffer = '';
  private inCodeSection = false;

  /**
   * ストリーミングチャンクをパース（高速版）
   */
  public parseChunk(chunk: string): {
    content?: string;
    code?: string;
    isComplete: boolean;
  } {
    this.buffer += chunk;

    // ==CODE== を検出したらリアルタイム表示を停止
    if (!this.inCodeSection && this.buffer.includes('==CODE==')) {
      this.inCodeSection = true;
    }

    // ==END== を検出したら完了処理
    if (this.buffer.includes('==END==')) {
      return this.parseComplete(this.buffer);
    }

    // リアルタイム表示: ==CODE== までの内容を返す
    if (!this.inCodeSection) {
      // マーカーが含まれていても許容（完了後に削除される）
      return {
        content: this.buffer,
        isComplete: false,
      };
    }

    // ==CODE== 以降は何も返さない
    return { isComplete: false };
  }

  /**
   * パーサーをリセット
   */
  public reset(): void {
    this.buffer = '';
    this.inCodeSection = false;
  }

  /**
   * 完全なレスポンスを解析（完了後の一括パース）
   */
  public parseComplete(response: string): {
    content: string;
    code?: string;
    isComplete: boolean;
  } {
    // ==CONTENT== から ==CODE== または ==END== までを抽出
    const contentMatch = response.match(
      /==CONTENT==([\s\S]*?)(?:==CODE==|==END==|$)/
    );

    // ==CODE== から ==END== までを抽出
    const codeMatch = response.match(/==CODE==([\s\S]*?)(?:==END==|$)/);

    return {
      content: contentMatch ? contentMatch[1].trim() : response.trim(),
      code: codeMatch ? codeMatch[1].trim() : undefined,
      isComplete: true,
    };
  }

  /**
   * 現在の状態を取得（デバッグ用）
   */
  public getState() {
    return {
      bufferLength: this.buffer.length,
      inCodeSection: this.inCodeSection,
    };
  }
}

// エクスポート
export default StreamParser;
