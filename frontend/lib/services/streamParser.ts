/**
 * ストリーミングレスポンスパーサー（テキストマーカー対応版）
 *
 * マーカー形式:
 * - ### CONTENT_START ### ... ### CONTENT_END ###
 * - ### CODE_START ### ... ### CODE_END ###
 *
 * ストリーミング動作:
 * - ストリーミング中: ### CONTENT_START ### から ### CODE_START ### までをリアルタイム表示
 * - 完了後: buffer全体から一度だけパース
 */

export class StreamParser {
  private buffer = '';
  private inCodeSection = false;

  /**
   * マーカーの検出（テキストマーカー形式、スペース許容）
   */
  private hasMarker(text: string, marker: string): boolean {
    // スペースを許容する正規表現でマーカーを検出
    const pattern = new RegExp(`###\\s*${marker}\\s*###`);
    return pattern.test(text);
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
   * 完全なレスポンスを解析（完了後の一括パース）
   *
   * テキストマーカー形式に対応（スペース許容）:
   * - ###\s*CONTENT_START\s*### ... ###\s*CONTENT_END\s*###
   * - ###\s*CODE_START\s*### ... ###\s*CODE_END\s*###
   */
  public parseComplete(response: string): {
    content: string;
    code?: string;
    isComplete: boolean;
  } {
    // デバッグログ
    console.log('🔍 [StreamParser] parseComplete called');
    console.log('📝 Response length:', response.length);
    console.log('📝 First 200 chars:', response.substring(0, 200));
    console.log(
      '📝 Last 200 chars:',
      response.substring(response.length - 200)
    );

    // マーカーの存在確認
    console.log(
      '✅ Contains CONTENT_START:',
      response.includes('CONTENT_START')
    );
    console.log('✅ Contains CONTENT_END:', response.includes('CONTENT_END'));
    console.log('✅ Contains CODE_START:', response.includes('CODE_START'));
    console.log('✅ Contains CODE_END:', response.includes('CODE_END'));

    // スペースを許容する正規表現でCONTENT部分を抽出
    const contentMatch = response.match(
      /###\s*CONTENT_START\s*###([\s\S]*?)###\s*CONTENT_END\s*###/
    );

    // スペースを許容する正規表現でCODE部分を抽出
    const codeMatch = response.match(
      /###\s*CODE_START\s*###([\s\S]*?)###\s*CODE_END\s*###/
    );

    // マッチ結果をログ出力
    console.log('🎯 Content match found:', !!contentMatch);
    if (contentMatch) {
      console.log('🎯 Content length:', contentMatch[1].length);
      console.log('🎯 Content preview:', contentMatch[1].substring(0, 100));
    }

    console.log('🎯 Code match found:', !!codeMatch);
    if (codeMatch) {
      console.log('🎯 Code length:', codeMatch[1].length);
      console.log('🎯 Code preview:', codeMatch[1].substring(0, 100));
    }

    const result = {
      content: contentMatch ? contentMatch[1].trim() : response.trim(),
      code: codeMatch ? codeMatch[1].trim() : undefined,
      isComplete: true,
    };

    console.log(
      '📤 [StreamParser] Returning content length:',
      result.content.length
    );
    console.log(
      '📤 [StreamParser] Returning code length:',
      result.code?.length || 0
    );

    return result;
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
