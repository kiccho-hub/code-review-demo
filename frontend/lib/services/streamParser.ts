/**
 * ストリーミングレスポンスパーサー（柔軟なマーカー検出対応版）
 *
 * マーカー形式（柔軟に対応）:
 * - ### CONTENT_START ### ... ### CONTENT_END ###
 * - ## CONTENT_START ## ... ## CONTENT_END ## （#の数が異なる）
 * - ###CONTENT_START### ... ###CONTENT_END### （スペースなし）
 *
 * コードブロック記号の自動除去:
 * - ```javascript ... ``` → ... （コードのみ抽出）
 *
 * ストリーミング動作:
 * - ストリーミング中: CONTENT_START から CODE_START までをリアルタイム表示
 * - 完了後: buffer全体から位置ベースでパース
 */

export class StreamParser {
  private buffer = '';
  private inCodeSection = false;

  /**
   * マーカーの検出（柔軟な検出）
   * #の数（1-4個）、スペースの有無に関係なく検出
   */
  private hasMarker(text: string, marker: string): boolean {
    // #の数を1-4個、スペースも柔軟に対応
    const pattern = new RegExp(`#{1,4}\\s*${marker}\\s*#{1,4}`);
    return pattern.test(text);
  }

  /**
   * マーカーの位置を検索（柔軟な検出）
   * @param text - 検索対象のテキスト
   * @param marker - マーカー名（例: 'CONTENT_START'）
   * @returns マーカーの開始位置（見つからない場合は-1）
   */
  private findMarkerPosition(text: string, marker: string): number {
    // #の数を1-4個、スペースも柔軟に対応
    const pattern = new RegExp(`#{1,4}\\s*${marker}\\s*#{1,4}`);
    const match = text.match(pattern);

    if (match && match.index !== undefined) {
      return match.index;
    }

    return -1; // 見つからない場合
  }

  /**
   * マーカーの長さを取得
   * @param text - 検索対象のテキスト
   * @param marker - マーカー名
   * @returns マーカーの長さ（見つからない場合は0）
   */
  private getMarkerLength(text: string, marker: string): number {
    const pattern = new RegExp(`#{1,4}\\s*${marker}\\s*#{1,4}`);
    const match = text.match(pattern);
    return match ? match[0].length : 0;
  }

  /**
   * コードブロック記号（```）を除去
   *
   * 対応パターン:
   * - ```javascript\nコード\n```
   * - ```\nコード\n```
   * - ```typescript\nコード\n```
   *
   * @param code - 改善コード（コードブロック記号を含む可能性あり）
   * @returns コードブロック記号を除去したコード
   */
  private removeCodeBlockMarkers(code: string): string {
    // 先頭の```言語名\nを除去
    let cleaned = code.replace(/^```[a-z]*\n/i, '');

    // 末尾の\n```を除去
    cleaned = cleaned.replace(/\n```\s*$/, '');

    // 念のため先頭と末尾の```のみも除去
    cleaned = cleaned.replace(/^```/, '').replace(/```$/, '');

    return cleaned.trim();
  }

  /**
   * ストリーミングチャンクをパース（高速版）
   */
  public parseChunk(chunk: string): {
    content?: string;
    code?: string;
    isComplete: boolean;
  } {
    this.buffer += chunk;

    // CODE_START マーカーを検出したらリアルタイム表示を停止
    if (!this.inCodeSection && this.hasMarker(this.buffer, 'CODE_START')) {
      this.inCodeSection = true;
    }

    // CODE_END マーカーを検出したら完了処理
    if (this.hasMarker(this.buffer, 'CODE_END')) {
      return this.parseComplete(this.buffer);
    }

    // リアルタイム表示: CODE_START マーカーまでの内容を返す
    if (!this.inCodeSection) {
      // マーカーが含まれていても許容（完了後に削除される）
      return {
        content: this.buffer,
        isComplete: false,
      };
    }

    // CODE マーカー以降は何も返さない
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
   * 完全なレスポンスを解析（完了後の位置ベースパース）
   *
   * 柔軟なマーカー検出に対応:
   * - #{1,4}\s*CONTENT_START\s*#{1,4} ... #{1,4}\s*CONTENT_END\s*#{1,4}
   * - #{1,4}\s*CODE_START\s*#{1,4} ... #{1,4}\s*CODE_END\s*#{1,4}
   */
  public parseComplete(response: string): {
    content: string;
    code?: string;
    isComplete: boolean;
  } {
    // マーカー位置を検索
    const contentStartPos = this.findMarkerPosition(response, 'CONTENT_START');
    const contentEndPos = this.findMarkerPosition(response, 'CONTENT_END');
    const codeStartPos = this.findMarkerPosition(response, 'CODE_START');
    const codeEndPos = this.findMarkerPosition(response, 'CODE_END');

    let content = response.trim();
    let code: string | undefined;

    // CONTENT部分を抽出（位置ベース）
    if (contentStartPos !== -1 && contentEndPos !== -1) {
      // CONTENT_STARTマーカーの長さを取得
      const contentStartMarkerLength = this.getMarkerLength(
        response.substring(contentStartPos),
        'CONTENT_START'
      );
      const contentActualStart = contentStartPos + contentStartMarkerLength;

      content = response.substring(contentActualStart, contentEndPos).trim();
    }

    // CODE部分を抽出（位置ベース）
    if (codeStartPos !== -1 && codeEndPos !== -1) {
      // CODE_STARTマーカーの長さを取得
      const codeStartMarkerLength = this.getMarkerLength(
        response.substring(codeStartPos),
        'CODE_START'
      );
      const codeActualStart = codeStartPos + codeStartMarkerLength;

      code = response.substring(codeActualStart, codeEndPos).trim();

      // コードブロック記号を除去
      code = this.removeCodeBlockMarkers(code);
    }

    return {
      content,
      code,
      isComplete: true,
    };
  }

  /**
   * 現在の状態を取得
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
