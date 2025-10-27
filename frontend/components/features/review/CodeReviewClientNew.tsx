'use client';

/**
 * コードレビュークライアントコンポーネント（新実装）
 * モックアップnew-page-improved.htmlに準拠した実装
 *
 * 機能:
 * - Display Mode Toggle (フルスクリーン / Chatモード)
 * - Monaco Editor 2ペイン表示（Original / Improved）
 * - Sidebar（開閉可能）
 * - コントロールバー（モデル選択、観点選択、言語入力）
 * - モバイル対応（2x2グリッド）
 */

import {
  ApiKeyBanner,
  OfflineBanner,
  TinySwallowDownloadBanner,
} from '@/components/features/new';
import { ChatMessages } from '@/components/features/new/chat';
import { InputArea } from '@/components/features/new/input';
import { ModelSelector } from '@/components/features/new/model';
import { CustomSelect } from '@/components/features/shared';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import { useChatGeneration } from '@/hooks/useChatGeneration';
import { useNetworkState } from '@/hooks/useNetworkState';
import { useToast } from '@/hooks/useToast';
import { MODEL_NAMES, type ModelName } from '@/lib/constants';
import { useDeviceType } from '@/lib/constants/breakpoints';
import { type ReviewPerspective } from '@/lib/prompts/reviewPrompts';
import { StreamParser } from '@/lib/services/streamParser';
import { getTinySwallowService } from '@/lib/services/tinyswallow';
import {
  detectLanguage,
  preloadLanguageDetectionModel,
} from '@/lib/utils/detectLanguage';
import type { Message } from '@/types/message';
import { Box, CircularProgress, styled } from '@mui/material';
import type { Session } from 'next-auth';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

// Monaco Editorの動的インポート（SSR無効化）
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => <LoadingBox>エディター読み込み中...</LoadingBox>,
});

interface CodeReviewClientProps {
  session: Session | null;
  hasApiKey: boolean;
  initialMessages?: Message[];
  sessionId?: string;
}

// モック履歴データ（ChatSessionResponse型に適合）
const mockHistory = [
  {
    id: '1',
    user_id: 'mock-user-id',
    title: '認証システムのレビュー',
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    language: 'TypeScript',
  },
  {
    id: '2',
    user_id: 'mock-user-id',
    title: 'APIエンドポイントの最適化',
    created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    language: 'Python',
  },
  {
    id: '3',
    user_id: 'mock-user-id',
    title: 'Reactコンポーネントのリファクタリング',
    created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    language: 'JavaScript',
  },
];

const CodeReviewClientNew = ({
  session,
  hasApiKey,
  initialMessages = [],
}: CodeReviewClientProps) => {
  // デバイスタイプ
  const { isMobile } = useDeviceType();

  // State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // デフォルトは閉じた状態
  const [displayMode, setDisplayMode] = useState<'full-screen' | 'chat'>(
    'full-screen'
  );
  // 全ユーザーのデフォルトをTinySwallowに統一
  const [selectedModel, setSelectedModel] = useState<ModelName>(
    MODEL_NAMES.TINYSWALLOW
  );
  const [perspective, setPerspective] = useState('overall');
  const [language, setLanguage] = useState(''); // 初期値は未選択
  const [isLanguageManuallySet, setIsLanguageManuallySet] = useState(false); // 手動変更フラグ
  const [originalCode, setOriginalCode] = useState('');
  const [improvedCode, setImprovedCode] = useState('');
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [streamingContent, setStreamingContent] = useState('');

  // TinySwallow関連の状態
  const [isModelDownloaded, setIsModelDownloaded] = useState(false); // モデルダウンロード済みフラグ
  const [isCheckingModel, setIsCheckingModel] = useState(true); // モデルチェック中フラグ
  const [isInitializing, setIsInitializing] = useState(false); // モデル初期化中フラグ
  const [isDownloading, setIsDownloading] = useState(false); // モデルダウンロード中フラグ

  // ネットワーク状態
  const isOnline = useNetworkState();
  const isAuthenticated = !!session;

  // Toast通知
  const { showToast } = useToast();

  // Monaco Editor参照と文字数制限フラグ
  const editorRef = useRef<any>(null);
  const isTruncatingRef = useRef(false);

  // Stream Parser（useRefで永続化し、再レンダリング時に状態を保持）
  const streamParserRef = useRef(new StreamParser());
  const streamParser = streamParserRef.current;

  // チャット生成Hook
  const { isGenerating, generateMessage, cleanup } = useChatGeneration({
    selectedModel,
    isAuthenticated,
    onError: (error) => {
      showToast(error.message || 'エラーが発生しました', 'error');
    },
    onStreamChunk: (chunk) => {
      // ストリーミングパース: ==CODE==までをリアルタイム表示
      const result = streamParser.parseChunk(chunk);

      if (result.isComplete) {
        // ストリーミング表示をクリア（完了後はmessagesから表示）
        setStreamingContent('');
        return;
      }

      // ==CODE==検出前: contentをリアルタイム表示（マーカー含む許容）
      // ==CODE==検出後: 何も表示しない
      if (result.content) {
        setStreamingContent(result.content);
      }
    },
  });

  /**
   * TinySwallowモデルのダウンロード状態をチェックし、
   * ダウンロード済みの場合は自動的にエンジンを初期化
   * マウント時に1回だけ実行される
   */
  useEffect(() => {
    const checkAndInitializeModel = async () => {
      try {
        const service = getTinySwallowService();

        // モデルがダウンロード済みかチェック
        const isDownloaded = await service.isModelDownloaded();
        setIsModelDownloaded(isDownloaded);

        // ダウンロード済みの場合、エンジンを初期化
        if (isDownloaded) {
          setIsInitializing(true); // 初期化開始
          showToast('TinySwallowモデルを初期化中です...', 'info', {
            autoHideDuration: null, // 自動で消えないようにする
          });
          await service.initializeEngine();
          showToast('TinySwallowモデルの初期化が完了しました', 'success');
          setIsInitializing(false); // 初期化完了
        }
      } catch (error) {
        setIsModelDownloaded(false);
        setIsInitializing(false); // エラー時も初期化フラグをリセット
        showToast('モデルの初期化に失敗しました', 'error');
      } finally {
        setIsCheckingModel(false); // チェック完了
      }
    };

    checkAndInitializeModel();

    // 言語検出モデルを事前ロードして初回判定を高速化
    preloadLanguageDetectionModel();
  }, []); // 空の依存配列 - マウント時に1回だけ実行

  // 言語自動判定（コードが変更された時のみ）
  useEffect(() => {
    // 手動で言語が設定されている場合は自動判定をスキップ
    if (isLanguageManuallySet) {
      return;
    }

    const detectAndSetLanguage = async () => {
      if (originalCode) {
        // 非同期で言語判定を実行
        const detectedLang = await detectLanguage(originalCode);
        const supportedLanguages = [
          'javascript',
          'typescript',
          'python',
          'java',
          'go',
          'rust',
          'cpp',
          'csharp',
          'php',
          'ruby',
        ];

        // サポートされている言語の場合のみ設定
        if (supportedLanguages.includes(detectedLang)) {
          // 現在の言語設定と異なる場合のみ更新（無限ループ防止）
          if (language !== detectedLang) {
            setLanguage(detectedLang);
          }
        } else {
          // サポートされていない言語の場合、デフォルトでjavascriptに設定
          if (language !== 'javascript') {
            setLanguage('javascript');
          }
        }
      } else {
        // コードが空の場合
        if (language !== '') {
          setLanguage('');
        }
      }
    };

    detectAndSetLanguage();
  }, [originalCode]); // originalCodeのみを依存配列に含める

  /**
   * 言語が手動で変更された時のハンドラー
   * 自動判定を無効化し、ユーザーの選択を尊重する
   */
  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage);
    setIsLanguageManuallySet(true); // 手動変更フラグを立てる
  };

  /**
   * コードが変更された時のハンドラー
   * 手動変更フラグをリセットして、再度自動判定を有効化
   */
  const handleCodeChange = (newCode: string) => {
    setOriginalCode(newCode);
    // コードが変更されたら手動変更フラグをリセット（再度自動判定を有効化）
    if (isLanguageManuallySet) {
      setIsLanguageManuallySet(false);
    }
  };

  /**
   * Monaco Editorマウント時のハンドラー
   * 文字数制限のバリデーションを追加
   */
  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor;

    // 文字数制限: 全ユーザー共通で20,000文字（仕様書: CLAUDE.md参照）
    const maxLength = 20000;

    // 文字数制限のバリデーション
    editor.onDidChangeModelContent(() => {
      // 切り捨て処理中は無限ループ防止のためスキップ
      if (isTruncatingRef.current) {
        return;
      }

      const content = editor.getValue();
      if (content.length > maxLength) {
        // 切り捨てフラグをON
        isTruncatingRef.current = true;

        // 最大文字数で切り捨て（ペースト内容を可能な限り反映）
        const truncated = content.substring(0, maxLength);
        editor.setValue(truncated);

        // カーソルを末尾に移動（ユーザビリティ向上）
        const model = editor.getModel();
        if (model) {
          const lastLine = model.getLineCount();
          const lastColumn = model.getLineMaxColumn(lastLine);
          editor.setPosition({ lineNumber: lastLine, column: lastColumn });
        }

        // ユーザーに通知
        showToast(
          `コードは${maxLength.toLocaleString()}文字以内で入力してください。最初の${maxLength.toLocaleString()}文字まで反映されました。`,
          'warning'
        );

        // 切り捨てフラグをOFF（次回のイベント用）
        setTimeout(() => {
          isTruncatingRef.current = false;
        }, 0);
      }
    });
  };

  /**
   * TinySwallowモデルのダウンロードと初期化を実行
   * ダウンロード完了後、自動的に初期化を開始する
   */
  const handleTinySwallowDownload = async () => {
    const service = getTinySwallowService();
    setIsDownloading(true);

    try {
      // ステップ1: モデルダウンロード（進捗コールバックは空関数）
      await service.downloadModel(() => {
        // 進捗状態はサービス内部で管理される
      });
      setIsDownloading(false);
      showToast('TinySwallowのダウンロードが完了しました', 'success');

      // ステップ2: ダウンロード完了後、自動的に初期化開始
      setIsInitializing(true);
      showToast('TinySwallowモデルを初期化中です...', 'info', {
        autoHideDuration: null,
      });
      await service.initializeEngine();
      showToast('TinySwallowモデルの初期化が完了しました', 'success');
      setIsInitializing(false);
      setIsModelDownloaded(true);
    } catch (error) {
      setIsDownloading(false);
      setIsInitializing(false);
      showToast('TinySwallowのダウンロードまたは初期化に失敗しました', 'error');
    }
  };

  // レビュー実行（フルスクリーンモード用）
  const handleReview = async () => {
    if (!originalCode || originalCode.trim() === '') {
      showToast('コードを入力してください', 'warning');
      return;
    }

    // TinySwallowが選択されていて、まだ初期化できていない場合
    if (
      selectedModel === MODEL_NAMES.TINYSWALLOW &&
      (!isModelDownloaded || isInitializing)
    ) {
      if (!isModelDownloaded) {
        showToast('TinySwallowをダウンロードしてください', 'warning');
      } else if (isInitializing) {
        showToast('TinySwallowを初期化中です。しばらくお待ちください', 'info');
      }
      return;
    }

    const currentLanguage = language || (await detectLanguage(originalCode));
    const perspectiveKey = perspective as ReviewPerspective;

    // ユーザーメッセージを作成（固定文 + 全フィールド）
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: `以下の${currentLanguage}コードをレビューしてください（観点: ${perspectiveKey}）`,
      originalCode: originalCode,
      improvedCode: '', // ユーザーメッセージは空文字
      timestamp: new Date().toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      language: currentLanguage,
      review_perspective: perspectiveKey,
    };

    // ユーザーメッセージを追加
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    // StreamParserをリセット
    streamParser.reset();
    setStreamingContent('');
    setImprovedCode('');

    try {
      showToast('レビューを開始しました', 'info');

      // レビューモードで生成（Original Codeと観点を渡す）
      const fullResponse = await generateMessage(
        originalCode, // 常に現在のoriginalCodeステートを使用
        '', // userInput: レビューモードでは未使用
        currentLanguage,
        'review', // mode: レビューモード
        perspectiveKey // perspective: レビュー観点
      );

      // パース結果を取得（==END==がある場合はonStreamChunkで設定済み）
      // ==END==がない場合はfullResponseから一度だけパース
      let content: string;
      let code: string | undefined;

      const result = streamParser.parseComplete(fullResponse);
      content = result.content;
      code = result.code;

      // アシスタントメッセージを追加（全フィールド）
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: content,
        originalCode: originalCode, // 元のコードを保持
        improvedCode: code || '', // 改善後のコード（なければ空文字）
        modelName: selectedModel,
        timestamp: new Date().toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        language: currentLanguage,
        review_perspective: perspectiveKey,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Improved Codeの更新
      if (code) {
        setImprovedCode(code);
      }

      setStreamingContent('');

      showToast('レビューが完了しました', 'success');
    } catch (error) {
      showToast('レビュー中にエラーが発生しました', 'error');
    }
  };

  // クリーンアップ
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  /**
   * Chatモードでのメッセージ送信処理
   * InputAreaから呼び出される
   */
  const handleSendMessage = async (content: string) => {
    if (!content || content.trim() === '') {
      showToast('メッセージを入力してください', 'warning');
      return;
    }

    // TinySwallowが選択されていて、まだ初期化できていない場合
    if (
      selectedModel === MODEL_NAMES.TINYSWALLOW &&
      (!isModelDownloaded || isInitializing)
    ) {
      if (!isModelDownloaded) {
        showToast('TinySwallowをダウンロードしてください', 'warning');
      } else if (isInitializing) {
        showToast('TinySwallowを初期化中です。しばらくお待ちください', 'info');
      }
      return;
    }

    // ユーザーメッセージを作成（全フィールド）
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      originalCode: originalCode, // 現在のOriginal Code
      improvedCode: '', // ユーザーメッセージは空文字
      timestamp: new Date().toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      language: language || 'javascript',
      review_perspective: undefined, // ChatモードではNULL
    };

    // ユーザーメッセージを追加
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    // StreamParserをリセット
    streamParser.reset();
    setStreamingContent('');
    setImprovedCode(''); // Improved Codeをクリア

    try {
      showToast('レビューを開始しました', 'info');

      // チャットモードで生成（ユーザーの質問を渡す）
      const fullResponse = await generateMessage(
        originalCode, // 常に現在のoriginalCodeステートを使用
        content, // userInput: ユーザーの質問
        language || 'javascript',
        'chat' // mode: チャットモード（perspectiveは不要）
      );

      // パース結果を取得（==END==がある場合はonStreamChunkで設定済み）
      // ==END==がない場合はfullResponseから一度だけパース
      let responseContent: string;
      let responseCode: string | undefined;

      const result = streamParser.parseComplete(fullResponse);
      responseContent = result.content;
      responseCode = result.code;

      // メッセージ追加（全フィールド）
      const newMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: responseContent,
        originalCode: originalCode, // 元のコードを保持
        improvedCode: responseCode || '', // 改善後のコード（なければ空文字）
        modelName: selectedModel,
        timestamp: new Date().toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        language: language || 'javascript',
        review_perspective: undefined, // ChatモードではNULL
      };

      setMessages((prev) => [...prev, newMessage]);

      // Improved Codeの更新
      if (responseCode) {
        setImprovedCode(responseCode);
      }

      setStreamingContent('');

      showToast('レビューが完了しました', 'success');
    } catch (error) {
      showToast('レビュー中にエラーが発生しました', 'error');
    }
  };

  // 観点オプション
  const perspectiveOptions = [
    { value: 'overall', label: '総合評価' },
    { value: 'security', label: 'セキュリティ' },
    { value: 'performance', label: 'パフォーマンス' },
    { value: 'maintainability', label: '保守性' },
    { value: 'readability', label: '可読性' },
  ];

  // 言語オプション（未選択は選択肢に含めない）
  const languageOptions = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'python', label: 'Python' },
    { value: 'java', label: 'Java' },
    { value: 'go', label: 'Go' },
    { value: 'rust', label: 'Rust' },
    { value: 'cpp', label: 'C++' },
    { value: 'csharp', label: 'C#' },
    { value: 'php', label: 'PHP' },
    { value: 'ruby', label: 'Ruby' },
  ];

  return (
    <>
      {/* Header with Display Mode Toggle */}
      <Header
        user={session?.user}
        showSidebarToggle={true}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        displayMode={displayMode}
        onDisplayModeChange={setDisplayMode}
        showDisplayModeToggle={!isMobile} // モバイルでは非表示
      />

      {/* Main Layout */}
      <AppLayout>
        {/* Sidebar */}
        <Sidebar
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
          isAuthenticated={isAuthenticated}
          session={session}
          recentSessions={mockHistory}
        />

        {/* Main Content */}
        <MainContent isOpen={isSidebarOpen}>
          {/* Banners */}
          {isAuthenticated && !hasApiKey && <ApiKeyBanner />}
          {!isOnline && <OfflineBanner />}
          {/* TinySwallowダウンロードバナー: チェック完了後、モデル未ダウンロードの場合のみ表示 */}
          {selectedModel === MODEL_NAMES.TINYSWALLOW &&
            !isCheckingModel &&
            !isModelDownloaded &&
            !isDownloading &&
            !isInitializing && (
              <TinySwallowDownloadBanner onClick={handleTinySwallowDownload} />
            )}

          {/* Control Bar（フルスクリーンモードのみ） */}
          {displayMode === 'full-screen' && (
            <ControlBar data-testid="control-bar">
              {/* デスクトップレイアウト */}
              {!isMobile ? (
                <ControlBarDesktop>
                  <ControlGroup>
                    <ControlLabel>モデル:</ControlLabel>
                    <ModelSelector
                      isAuthenticated={isAuthenticated}
                      hasApiKey={hasApiKey}
                      isOnline={isOnline}
                      selectedModel={selectedModel}
                      onModelChange={setSelectedModel}
                    />
                  </ControlGroup>
                  <ControlGroup>
                    <ControlLabel>レビュー観点:</ControlLabel>
                    <CustomSelect
                      value={perspective}
                      options={perspectiveOptions}
                      onChange={setPerspective}
                    />
                  </ControlGroup>
                  <ControlGroup>
                    <ControlLabel>言語:</ControlLabel>
                    <CustomSelect
                      value={language}
                      options={languageOptions}
                      onChange={handleLanguageChange}
                      placeholder="未選択"
                    />
                  </ControlGroup>
                  <SubmitButton
                    onClick={handleReview}
                    disabled={
                      isGenerating || !originalCode.trim() || isInitializing
                    }
                  >
                    {isGenerating ? (
                      <>
                        <LoadingIndicator size={16} />
                        生成中...
                      </>
                    ) : (
                      'レビューを実行'
                    )}
                  </SubmitButton>
                </ControlBarDesktop>
              ) : (
                // モバイル2x2グリッド
                <ControlBarMobile>
                  <GridItem>
                    <ModelSelector
                      isAuthenticated={isAuthenticated}
                      hasApiKey={hasApiKey}
                      isOnline={isOnline}
                      selectedModel={selectedModel}
                      onModelChange={setSelectedModel}
                    />
                  </GridItem>
                  <GridItem>
                    <CustomSelect
                      value={perspective}
                      options={perspectiveOptions}
                      onChange={setPerspective}
                    />
                  </GridItem>
                  <GridItem>
                    <CustomSelect
                      value={language}
                      options={languageOptions}
                      onChange={handleLanguageChange}
                      placeholder="未選択"
                    />
                  </GridItem>
                  <GridItem>
                    <SubmitButtonMobile
                      onClick={handleReview}
                      disabled={
                        isGenerating || !originalCode.trim() || isInitializing
                      }
                    >
                      {isGenerating ? (
                        <>
                          <LoadingIndicator size={14} />
                          生成中...
                        </>
                      ) : (
                        'レビューを実行'
                      )}
                    </SubmitButtonMobile>
                  </GridItem>
                </ControlBarMobile>
              )}
            </ControlBar>
          )}

          {/* Editor Container */}
          <EditorContainer className={displayMode}>
            {/* Editor Wrapper（2ペイン） */}
            <EditorWrapper className="editor-wrapper">
              {/* Original Code Editor */}
              <EditorPane>
                <EditorPaneHeader>
                  <EditorPaneTitle>Original Code</EditorPaneTitle>
                  <EditorPaneActions>
                    <ActionButton onClick={() => setOriginalCode('')}>
                      クリア
                    </ActionButton>
                  </EditorPaneActions>
                </EditorPaneHeader>
                <MonacoEditorContainer>
                  <MonacoEditor
                    height="100%"
                    value={originalCode}
                    onChange={(value) => handleCodeChange(value || '')}
                    onMount={handleEditorDidMount}
                    language={language ? language.toLowerCase() : 'javascript'}
                    theme="vs-light"
                    options={{
                      minimap: { enabled: false },
                      fontSize: 14,
                      lineNumbers: 'on',
                      scrollBeyondLastLine: false,
                      wordWrap: 'off',
                      automaticLayout: true,
                      // 行番号の余白設定
                      lineNumbersMinChars: 3,
                      glyphMargin: false,
                      folding: false,
                      lineDecorationsWidth: 12,
                    }}
                  />
                </MonacoEditorContainer>
              </EditorPane>

              {/* Improved Code Editor */}
              <EditorPane>
                <EditorPaneHeader>
                  <EditorPaneTitle>Improved Code</EditorPaneTitle>
                  <EditorPaneActions>
                    <ActionButton
                      onClick={() => {
                        navigator.clipboard.writeText(improvedCode);
                        showToast('コードをコピーしました', 'success');
                      }}
                    >
                      コピー
                    </ActionButton>
                    <ActionButton onClick={() => setOriginalCode(improvedCode)}>
                      適用
                    </ActionButton>
                  </EditorPaneActions>
                </EditorPaneHeader>
                <MonacoEditorContainer>
                  {/* レビュー生成中のローディング表示 */}
                  {isGenerating && (
                    <LoadingOverlay>
                      <LoadingSpinner />
                      <LoadingText>
                        レビューを生成中です。
                        <br />
                        レビュー内容はChatから確認できます。
                      </LoadingText>
                    </LoadingOverlay>
                  )}
                  <MonacoEditor
                    height="100%"
                    value={improvedCode}
                    language={language ? language.toLowerCase() : 'javascript'}
                    theme="vs-light"
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 14,
                      lineNumbers: 'on',
                      scrollBeyondLastLine: false,
                      wordWrap: 'off',
                      automaticLayout: true,
                      // 行番号の余白設定
                      lineNumbersMinChars: 3,
                      glyphMargin: false,
                      folding: false,
                      lineDecorationsWidth: 12,
                    }}
                  />
                </MonacoEditorContainer>
              </EditorPane>
            </EditorWrapper>

            {/* Chat Panel（Chatモードのみ） */}
            {displayMode === 'chat' && (
              <ChatPanel className="chat-panel">
                <ChatHeader>
                  <ChatTitle>レビュー結果</ChatTitle>
                </ChatHeader>
                <ChatMessagesContainer>
                  <ChatMessages
                    messages={messages}
                    session={session}
                    isGenerating={isGenerating}
                    onCopy={() => showToast('コピーしました', 'success')}
                    streamingContent={streamingContent}
                    selectedModel={selectedModel}
                  />
                </ChatMessagesContainer>
                {/* 入力エリア */}
                <InputArea
                  onSend={handleSendMessage}
                  isGenerating={isGenerating}
                  isAuthenticated={isAuthenticated}
                  hasApiKey={hasApiKey}
                  isOnline={isOnline}
                  selectedModel={selectedModel}
                  onModelChange={setSelectedModel}
                  isInitializing={isInitializing}
                />
              </ChatPanel>
            )}
          </EditorContainer>
        </MainContent>
      </AppLayout>
    </>
  );
};

export default CodeReviewClientNew;

// Styled Components

const AppLayout = styled(Box)({
  display: 'flex',
  height: 'calc(100vh - 64px)', // Headerの高さを引いた残りの高さ
  width: '100%',
  overflow: 'hidden', // 全体のスクロールを防ぐ
  position: 'relative',
  marginTop: '64px', // Headerの高さ
});

const MainContent = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isOpen',
})<{ isOpen: boolean }>(({ isOpen }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  height: '100%', // 親の高さいっぱいに
  overflow: 'hidden', // MainContentレベルでのスクロール防止
  marginLeft: isOpen ? '280px' : '0',
  transition: 'margin-left 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
}));

const ControlBar = styled(Box)(({ theme }) => ({
  background: 'white',
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  padding: theme.spacing(1.5, 3),
}));

const ControlBarDesktop = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(3),
}));

const ControlBarMobile = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gridTemplateRows: '1fr 1fr',
  gap: theme.spacing(1),
}));

const GridItem = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

const ControlGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  whiteSpace: 'nowrap', // ラベルとドロップダウンを1行に保つ
  minWidth: 0,
  flex: '0 1 auto',
}));

const ControlLabel = styled('span')(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.text.secondary,
  fontWeight: 500,
}));

const SubmitButton = styled('button')(({ theme }) => ({
  marginLeft: 'auto',
  height: '37px', // 37pxに統一
  padding: '8px 20px',
  background: theme.palette.primary.main,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  fontSize: '0.875rem',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',

  '&:hover:not(:disabled)': {
    background: theme.palette.primary.dark,
    transform: 'translateY(-1px)',
  },

  '&:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
}));

const SubmitButtonMobile = styled(SubmitButton)({
  width: '100%',
  padding: '8px 10px',
  fontSize: '0.875rem',
});

const EditorContainer = styled(Box)(({ theme }) => ({
  flex: 1, // 残りの高さを占める
  display: 'flex',
  overflow: 'hidden',
  background: 'white',
  minHeight: 0, // flexboxで高さを正しく計算させるため（height: 0の代わり）

  '&.full-screen': {
    flexDirection: 'row',

    '& .chat-panel': {
      display: 'none',
    },
  },

  '&.chat': {
    flexDirection: 'row',
    gap: 0,

    '& .editor-wrapper': {
      width: '50%',
      borderRight: `1px solid ${theme.palette.grey[200]}`,
      display: 'flex', // flexコンテナとして機能させる
      flexDirection: 'row', // 子要素を横並びに
    },

    '& .chat-panel': {
      width: '50%',
      display: 'flex',
    },
  },

  // モバイルレイアウト
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column !important',

    '&.chat': {
      '& .editor-wrapper': {
        width: '100%',
        borderRight: 'none',
        borderBottom: `1px solid ${theme.palette.grey[200]}`,
        flexDirection: 'column', // モバイルでは縦並び
      },

      '& .chat-panel': {
        width: '100%',
      },
    },
  },
}));

const EditorWrapper = styled(Box)(({ theme }) => ({
  display: 'flex',
  flex: 1,
  width: '100%',
  flexDirection: 'row',
  minHeight: 0, // flexboxでの高さ計算を正しく行う
  overflow: 'hidden', // 子要素がはみ出さないようにする

  // モバイル縦並び
  [theme.breakpoints.down('md')]: {
    flexDirection: 'column',
  },
}));

const EditorPane = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  borderRight: `1px solid ${theme.palette.grey[200]}`,
  overflow: 'hidden',
  minHeight: 0, // flexboxでの高さ計算を正しく行う

  '&:last-child': {
    borderRight: 'none',
  },

  // モバイル
  [theme.breakpoints.down('md')]: {
    borderRight: 'none',
    borderBottom: `1px solid ${theme.palette.grey[200]}`,
    minHeight: '300px',

    '&:last-child': {
      borderBottom: 'none',
    },
  },
}));

const EditorPaneHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1, 2),
  background: theme.palette.grey[50],
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
}));

const EditorPaneTitle = styled('span')(({ theme }) => ({
  fontSize: '0.75rem',
  fontWeight: 600,
  color: theme.palette.text.secondary,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
}));

const EditorPaneActions = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(1),
}));

const ActionButton = styled('button')(({ theme }) => ({
  padding: '4px 8px',
  background: 'white',
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '0.75rem',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',

  '&:hover': {
    background: `${theme.palette.primary.light}14`,
    borderColor: theme.palette.primary.main,
  },
}));

const MonacoEditorContainer = styled(Box)(({ theme }) => ({
  flex: 1,
  position: 'relative',
  width: '100%',
  minHeight: '300px', // 最小高さのみ設定
  overflow: 'hidden',
  border: `2px solid ${theme.palette.grey[300]}`, // エディタ領域の境界線
  borderRadius: theme.spacing(1), // 角を丸くする
  backgroundColor: '#fafafa', // 薄いグレーの背景色
  padding: '2px', // 内側の余白
  transition: 'border-color 0.2s',
  '&:hover': {
    borderColor: theme.palette.primary[400], // ホバー時に境界線の色を変更
  },
  '&:focus-within': {
    borderColor: theme.palette.primary[500], // フォーカス時に境界線を強調
    boxShadow: `0 0 0 3px ${theme.palette.primary[100]}`, // フォーカスリング
  },
}));

const LoadingOverlay = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'rgba(255, 255, 255, 0.9)',
  zIndex: 10,
  gap: theme.spacing(2),
}));

const LoadingSpinner = styled(Box)(({ theme }) => ({
  width: '40px',
  height: '40px',
  border: `4px solid ${theme.palette.grey[200]}`,
  borderTop: `4px solid ${theme.palette.primary.main}`,
  borderRadius: '50%',
  animation: 'spin 1s linear infinite',
  '@keyframes spin': {
    '0%': { transform: 'rotate(0deg)' },
    '100%': { transform: 'rotate(360deg)' },
  },
}));

const LoadingText = styled(Box)(({ theme }) => ({
  fontSize: '14px',
  fontWeight: 500,
  color: theme.palette.text.secondary,
  textAlign: 'center',
  lineHeight: 1.6,
}));

const ChatPanel = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  background: 'white',
  overflow: 'hidden',
  minHeight: 0, // flexboxでの高さ計算を正しく行う
  height: '100%', // 親の高さいっぱいに
});

const ChatHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5, 2),
  background: theme.palette.grey[50],
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
}));

const ChatTitle = styled('span')(({ theme }) => ({
  fontSize: '0.875rem',
  fontWeight: 600,
  color: theme.palette.text.secondary,
}));

const ChatMessagesContainer = styled(Box)(({ theme }) => ({
  flex: 1,
  overflowY: 'auto',
  padding: theme.spacing(2),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2),
  minHeight: 0, // flexboxでの高さ計算を正しく行う
}));

const LoadingBox = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: theme.palette.text.secondary,
}));

const LoadingIndicator = styled(CircularProgress)({
  marginRight: '8px',
});
