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

import { Box, CircularProgress, styled, Tooltip } from '@mui/material';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import type { Session } from 'next-auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiKeyBanner,
  OfflineBanner,
  TinySwallowDownloadBanner,
} from '@/components/features/new';
import { ChatMessages } from '@/components/features/new/chat';
import { InputArea } from '@/components/features/new/input';
import { ReviewControls } from '@/components/features/shared';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import {
  type ReviewResult,
  useChatGeneration,
} from '@/hooks/useChatGeneration';
import { useNetworkState } from '@/hooks/useNetworkState';
import { useTinySwallowManager } from '@/hooks/useTinySwallowManager';
import { useToast } from '@/hooks/useToast';
import {
  type AppendMessagesRequest,
  appendMessages,
  type CreateReviewSessionRequest,
  createReviewSession,
  type ReviewSessionResponse,
} from '@/lib/api/review-sessions';
import type { ChatSessionResponse } from '@/lib/api/sessions';
import { MODEL_NAMES, type ModelName, ROUTES } from '@/lib/constants';
import { useDeviceType } from '@/lib/constants/breakpoints';
import type { ReviewPerspective } from '@/lib/prompts/reviewPrompts';
import { StreamParser } from '@/lib/services/streamParser';
import {
  detectLanguage,
  preloadLanguageDetectionModel,
} from '@/lib/utils/detectLanguage';
import type { Message } from '@/types/message';

// Monaco Editorの動的インポート（SSR無効化）
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => <LoadingBox>エディター読み込み中...</LoadingBox>,
});

interface CodeReviewClientProps {
  session: Session | null;
  hasApiKey: boolean;
  initialMessages?: Message[];
  initialOriginalCode?: string; // Phase 12: 履歴ページでの初期コード
  initialImprovedCode?: string; // Phase 12: 履歴ページでの改善後コード
  recentSessions?: ChatSessionResponse[]; // Phase 12: サーバーサイドで取得した履歴データ
}

const CodeReviewClient = ({
  session,
  hasApiKey,
  initialMessages = [],
  initialOriginalCode = '',
  initialImprovedCode = '',
  recentSessions = [],
}: CodeReviewClientProps) => {
  // Router設定
  const router = useRouter();
  const pathname = usePathname();

  // currentSessionIdはURLパスから取得
  // /history/[id]の場合: pathname = "/history/abc-123" → sessionId = "abc-123"
  // /newの場合: pathname = "/new" → sessionId = undefined
  const currentSessionId = pathname?.startsWith('/history/')
    ? pathname.split('/').pop()
    : undefined;

  // デバイスタイプ
  const { isMobile } = useDeviceType();

  // State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // デフォルトは閉じた状態
  const [displayMode, setDisplayMode] = useState<'full-screen' | 'chat'>(
    'chat'
  );
  // 全ユーザーのデフォルトをTinySwallowに統一
  const [selectedModel, setSelectedModel] = useState<ModelName>(
    MODEL_NAMES.TINYSWALLOW
  );
  const [perspective, setPerspective] = useState<ReviewPerspective>('overall');
  const [language, setLanguage] = useState(''); // 初期値は未選択
  const [isLanguageManuallySet, setIsLanguageManuallySet] = useState(false); // 手動変更フラグ
  // Phase 12: 履歴ページでの初期コードをpropsから受け取る
  const [originalCode, setOriginalCode] = useState(initialOriginalCode);
  const [improvedCode, setImprovedCode] = useState(initialImprovedCode);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [streamingContent, setStreamingContent] = useState('');
  // ChatUI入力状態の追跡（mode制御用）
  const [chatInputValue, setChatInputValue] = useState<string>('');
  // Monaco Editor設定完了フラグ
  const [isMonacoConfigured, setIsMonacoConfigured] = useState(false);

  // ネットワーク状態
  const isOnline = useNetworkState();
  const isAuthenticated = !!session;

  // Toast通知
  const { showToast } = useToast();

  // TinySwallow管理Hook
  const {
    isModelDownloaded,
    isCheckingModel,
    isInitializing,
    isDownloading,
    handleTinySwallowDownload,
    canExecuteReview,
  } = useTinySwallowManager({
    selectedModel,
    onToast: showToast,
  });

  // Monaco Editor参照と文字数制限フラグ
  const editorRef = useRef<unknown>(null);
  const isTruncatingRef = useRef(false);

  // チャットメッセージコンテナの参照（自動スクロール用）
  const chatMessagesContainerRef = useRef<HTMLDivElement>(null);

  // オンライン状態の前回値を保持（Phase 13: オンライン復帰Toast用）
  const prevIsOnlineRef = useRef<boolean>(isOnline);

  // Stream Parser（useRefで永続化し、再レンダリング時に状態を保持）
  const streamParserRef = useRef(new StreamParser());
  const streamParser = streamParserRef.current;

  // チャット生成Hook（TinySwallow / GPT-4o両方対応）
  const { isGenerating, handleReview, handleSendMessage, cleanup } =
    useChatGeneration({
      selectedModel,
      session,
      hasApiKey,
      canExecuteReview,
      isModelDownloaded,
      isInitializing,
      onToast: showToast,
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

  // 生成中フラグの統合（TinySwallowまたはGPT-4oのいずれかが生成中）
  // isGeneratingはuseChatGenerationから直接取得（TinySwallow / GPT-4o共通）

  /**
   * チャットメッセージを最下部にスクロールする関数
   * スムーズスクロールで自然な動きを実現
   */
  const scrollToBottom = useCallback(() => {
    if (chatMessagesContainerRef.current) {
      const container = chatMessagesContainerRef.current;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, []);

  /**
   * 初期化処理（monaco-config設定 + 言語検出モデルの事前ロード）
   */
  useEffect(() => {
    const initializeMonaco = async () => {
      // Monaco Editorのローカルバンドル設定をクライアントサイドでロード
      await import('@/lib/monaco-config');

      // 設定完了フラグを立てる
      setIsMonacoConfigured(true);
    };

    // Monaco設定を初期化
    initializeMonaco();

    // 言語検出モデルを事前ロードして初回判定を高速化
    preloadLanguageDetectionModel();
  }, []);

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
  }, [originalCode, isLanguageManuallySet, language]); // originalCodeのみを依存配列に含める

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
  const handleEditorDidMount = (editor: unknown) => {
    editorRef.current = editor;

    // Monaco Editorの型を持っていることを前提とした型アサーション
    const monacoEditor = editor as {
      onDidChangeModelContent: (callback: () => void) => void;
      getValue: () => string;
      setValue: (value: string) => void;
      getModel: () => {
        getLineCount: () => number;
        getLineMaxColumn: (lineNumber: number) => number;
      } | null;
      setPosition: (position: { lineNumber: number; column: number }) => void;
    };

    // 文字数制限: 全ユーザー共通で20,000文字（仕様書: CLAUDE.md参照）
    const maxLength = 20000;

    // 文字数制限のバリデーション
    monacoEditor.onDidChangeModelContent(() => {
      // 切り捨て処理中は無限ループ防止のためスキップ
      if (isTruncatingRef.current) {
        return;
      }

      const content = monacoEditor.getValue();
      if (content.length > maxLength) {
        // 切り捨てフラグをON
        isTruncatingRef.current = true;

        // 最大文字数で切り捨て（ペースト内容を可能な限り反映）
        const truncated = content.substring(0, maxLength);
        monacoEditor.setValue(truncated);

        // カーソルを末尾に移動（ユーザビリティ向上）
        const model = monacoEditor.getModel();
        if (model) {
          const lastLine = model.getLineCount();
          const lastColumn = model.getLineMaxColumn(lastLine);
          monacoEditor.setPosition({
            lineNumber: lastLine,
            column: lastColumn,
          });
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
   * レビュー実行の統一エントリーポイント
   * currentModeに応じてhandleReview()またはhandleSendMessage()を呼び出す
   * Phase 12: DB保存とルーティング機能を追加
   */
  const executeReview = async () => {
    // currentModeの判定: チャット入力欄に値があればchatモード、なければreviewモード
    const currentMode = chatInputValue.trim() ? 'chat' : 'review';

    // StreamParserをリセット
    streamParser.reset();
    setStreamingContent('');

    let reviewResult: ReviewResult | null = null;

    // 1. LLM生成を実行（既存のhandleReview/handleSendMessageを使用）
    if (currentMode === 'chat') {
      // Chatモード: useChatGenerationのhandleSendMessage()を呼び出し
      reviewResult = await handleSendMessage(
        chatInputValue,
        originalCode,
        language,
        messages,
        setMessages,
        setImprovedCode
      );
    } else {
      // Reviewモード: useChatGenerationのhandleReview()を呼び出し
      reviewResult = await handleReview(
        originalCode,
        language,
        perspective,
        messages,
        setMessages,
        setImprovedCode
      );
    }

    // 2. reviewResultがnullなら生成失敗（エラーハンドリング済み）
    if (!reviewResult) {
      return;
    }

    // 3-A. ゲストユーザー: ローカルStateは既に更新済み、DB保存はスキップ
    if (!session?.user) {
      return;
    }

    // 3-B. ログインユーザー: DB保存 + State更新（DBベース）
    // Phase 13: オフライン時はDB保存を試行せず、Toast表示のみ
    if (!isOnline) {
      showToast('オフラインのため履歴に保存できません', 'warning');
      return;
    }

    try {
      // ✅ userメッセージの内容はreviewResultから取得（React State非同期問題の回避）
      const userContent = reviewResult.userMessage.content;

      // タイトル生成（初回のみ、先頭50文字）
      const title = userContent.slice(0, 50);

      // DB保存のリクエストデータ
      const messageData = {
        user_message: {
          content: userContent,
          code: originalCode,
          language: language || undefined,
        },
        assistant_message: {
          content: reviewResult.content, // ← Markdownレスポンス
          code: reviewResult.code || undefined, // ← improvedCode（空文字列の場合はundefined）
          model_name: selectedModel,
          language: language || undefined,
        },
      };

      let dbResponse: ReviewSessionResponse;
      const isFirstReview = !currentSessionId; // 初回レビューかどうか

      // 初回ならcreateReviewSession、2回目以降ならappendMessages
      if (isFirstReview) {
        // 初回セッション作成
        const createRequest: CreateReviewSessionRequest = {
          title,
          ...messageData,
        };
        dbResponse = await createReviewSession(createRequest);
      } else {
        // 既存セッションにメッセージ追加
        const appendRequest: AppendMessagesRequest = messageData;
        dbResponse = await appendMessages(currentSessionId, appendRequest);
      }

      // 4. ✅ DB保存成功 → messages StateのIDをDBのIDで同期（裏で実行）
      // 重要: UIはmessages Stateを常に参照しており、既にhandleReview/handleSendMessage内で更新済み
      // DB保存は裏で実行され、IDの同期のみ行う（楽観的UI更新パターン）
      setMessages((prev) => {
        // 最後の2つのメッセージ（userとassistant）のIDをDBのIDで置き換え
        const updated = [...prev];
        if (updated.length >= 2) {
          updated[updated.length - 2].id = dbResponse.user_message_id;
          updated[updated.length - 1].id = dbResponse.assistant_message_id;
        }
        return updated;
      });

      showToast('レビュー結果を保存しました', 'success');

      // 5. 初回レビュー完了後、自動的にHistory/[id]ページへ遷移（ページリロードなし）
      if (isFirstReview) {
        router.push(`${ROUTES.HISTORY}/${dbResponse.session_id}`);
      }
    } catch (error) {
      console.error('[DB SAVE] Failed to save review:', error);
      showToast('レビュー結果の保存に失敗しました', 'error');
      // ✅ DB保存失敗してもローカルStateは既に更新済みなので、UIには表示される
      // これが楽観的UI更新の利点：ユーザーはDB保存の完了を待たずにUIを確認できる
    }
  };

  /**
   * メッセージまたはストリーミング内容が更新されたときに自動スクロール
   * 新しいメッセージが表示されるたびに最下部にスクロール
   */
  useEffect(() => {
    // メッセージが追加されたとき、または生成中で内容が更新されたときにスクロール
    if (messages.length > 0 || (isGenerating && streamingContent)) {
      // 少し遅延させてDOMレンダリングを待つ
      scrollToBottom();
    }
  }, [
    messages,
    isGenerating,
    streamingContent, // 少し遅延させてDOMレンダリングを待つ
    scrollToBottom,
  ]);

  // オンライン復帰Toast（Phase 13）
  useEffect(() => {
    // isOnlineがfalse→trueに変化した時のみToast表示
    if (prevIsOnlineRef.current === false && isOnline === true) {
      showToast('オンラインに戻りました', 'success');
    }

    // 前回の値を更新
    prevIsOnlineRef.current = isOnline;
  }, [isOnline, showToast]);

  // TinySwallow利用不可時の自動モデル選択
  useEffect(() => {
    // TinySwallowが利用不可の場合
    if (!canExecuteReview) {
      // 認証済みかつAPIキー登録済みの場合、GPT-4oを自動選択
      if (isAuthenticated && hasApiKey) {
        setSelectedModel(MODEL_NAMES.GPT4O);
      }
    }
  }, [canExecuteReview, isAuthenticated, hasApiKey]);

  // クリーンアップ
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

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
          recentSessions={recentSessions}
          currentSessionId={currentSessionId}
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

          {/* Control Bar（Full-screenモードのみ表示） */}
          {displayMode === 'full-screen' && (
            <ControlBar data-testid="control-bar">
              <ControlBarContent>
                <ReviewControls
                  isAuthenticated={isAuthenticated}
                  hasApiKey={hasApiKey}
                  isOnline={isOnline}
                  isTinySwallowAvailable={canExecuteReview}
                  selectedModel={selectedModel}
                  onModelChange={setSelectedModel}
                  perspective={perspective}
                  onPerspectiveChange={setPerspective}
                  language={language}
                  onLanguageChange={handleLanguageChange}
                  chatInputValue={chatInputValue}
                  layout={isMobile ? 'grid' : 'horizontal'}
                />
                {isMobile ? (
                  <GridItem>
                    <Tooltip
                      title={
                        selectedModel === MODEL_NAMES.GPT4O && !isOnline
                          ? 'オフライン時はGPT-4oを使用できません'
                          : ''
                      }
                      arrow
                    >
                      <span style={{ display: 'block', width: '100%' }}>
                        <SubmitButtonMobile
                          onClick={executeReview}
                          disabled={
                            !originalCode.trim() ||
                            isGenerating ||
                            (selectedModel === MODEL_NAMES.TINYSWALLOW &&
                              isInitializing) ||
                            (selectedModel === MODEL_NAMES.GPT4O && !isOnline)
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
                      </span>
                    </Tooltip>
                  </GridItem>
                ) : (
                  <Tooltip
                    title={
                      selectedModel === MODEL_NAMES.GPT4O && !isOnline
                        ? 'オフライン時はGPT-4oを使用できません'
                        : ''
                    }
                    arrow
                  >
                    <span>
                      <SubmitButton
                        onClick={executeReview}
                        disabled={
                          !originalCode.trim() ||
                          isGenerating ||
                          (selectedModel === MODEL_NAMES.TINYSWALLOW &&
                            isInitializing) ||
                          (selectedModel === MODEL_NAMES.GPT4O && !isOnline)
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
                    </span>
                  </Tooltip>
                )}
              </ControlBarContent>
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
                  {isMonacoConfigured ? (
                    <MonacoEditor
                      height="100%"
                      value={originalCode}
                      onChange={(value) => handleCodeChange(value || '')}
                      onMount={handleEditorDidMount}
                      language={
                        language ? language.toLowerCase() : 'javascript'
                      }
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
                  ) : (
                    <LoadingBox>エディター初期化中...</LoadingBox>
                  )}
                </MonacoEditorContainer>{' '}
                {/* Original Code必須項目警告 */}
                {!originalCode.trim() && (
                  <RequiredFieldWarning>
                    <WarningIcon />
                    <WarningText>
                      レビューするコードを入力してください（必須）
                    </WarningText>
                  </RequiredFieldWarning>
                )}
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
                  {isMonacoConfigured ? (
                    <MonacoEditor
                      height="100%"
                      value={improvedCode}
                      language={
                        language ? language.toLowerCase() : 'javascript'
                      }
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
                  ) : (
                    <LoadingBox>エディター初期化中...</LoadingBox>
                  )}
                </MonacoEditorContainer>
              </EditorPane>
            </EditorWrapper>

            {/* Chat Panel（Chatモードのみ） */}
            {displayMode === 'chat' && (
              <ChatPanel className="chat-panel">
                <ChatHeader>
                  <ChatTitle>レビュー結果</ChatTitle>
                </ChatHeader>
                <ChatMessagesContainer
                  ref={chatMessagesContainerRef}
                  data-scrollable="true"
                >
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
                  onSend={() => executeReview()}
                  isGenerating={isGenerating}
                  isAuthenticated={isAuthenticated}
                  hasApiKey={hasApiKey}
                  isOnline={isOnline}
                  isTinySwallowAvailable={canExecuteReview}
                  selectedModel={selectedModel}
                  onModelChange={setSelectedModel}
                  isInitializing={isInitializing}
                  onInputChange={setChatInputValue}
                  perspective={perspective}
                  onPerspectiveChange={setPerspective}
                  language={language}
                  onLanguageChange={handleLanguageChange}
                  chatInputValue={chatInputValue}
                  originalCode={originalCode}
                />
              </ChatPanel>
            )}
          </EditorContainer>
        </MainContent>
      </AppLayout>
    </>
  );
};

export default CodeReviewClient;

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

const ControlBarContent = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
  flexWrap: 'wrap',
}));

const GridItem = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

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

// 警告アイコン
const WarningIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <title>警告</title>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M8.485 3.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 3.495zM10 7a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 7zm0 8a1 1 0 100-2 1 1 0 000 2z"
      fill="#F59E0B"
    />
  </svg>
);

// 必須項目警告メッセージ
const RequiredFieldWarning = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(1.5, 2),
  backgroundColor: '#FEF3C7', // warning light background
  borderLeft: '4px solid #F59E0B', // warning border
  borderRadius: '4px',
  margin: theme.spacing(1, 2),

  [theme.breakpoints.down('sm')]: {
    margin: theme.spacing(1),
    padding: theme.spacing(1, 1.5),
  },
}));

const WarningText = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  color: '#92400E', // warning dark text
  fontWeight: 500,
}));
