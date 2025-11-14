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

import { SwapHoriz } from '@mui/icons-material';
import { Box, styled, Tooltip, Typography } from '@mui/material';
import { usePathname, useRouter } from 'next/navigation';
import type { Session } from 'next-auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiKeyBanner,
  OfflineBanner,
  TinySwallowDownloadBanner,
} from '@/components/features/new';
import { ChatMessages } from '@/components/features/new/chat';
import { TinySwallowDownloadModal } from '@/components/features/new/downloader';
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
import {
  FRONTEND_TO_BACKEND_MODEL,
  MODEL_NAMES,
  type ModelName,
  ROUTES,
} from '@/lib/constants';
import { useDeviceType } from '@/lib/constants/breakpoints';
import type { ReviewPerspective } from '@/lib/prompts/reviewPrompts';
import { StreamParser } from '@/lib/services/streamParser';
import {
  detectLanguage,
  preloadLanguageDetectionModel,
} from '@/lib/utils/detectLanguage';
import type { Message } from '@/types/message';
import {
  ImprovedCodeEditor,
  LoadingIndicator,
  OriginalCodeEditor,
} from './editor';

interface CodeReviewClientProps {
  session: Session | null;
  hasApiKey: boolean;
  initialMessages?: Message[];
  initialOriginalCode?: string; // Phase 12: 履歴ページでの初期コード
  initialImprovedCode?: string; // Phase 12: 履歴ページでの改善後コード
  recentSessions?: ChatSessionResponse[]; // Phase 12: サーバーサイドで取得した履歴データ
  initialSelectedModel?: ModelName; // 初期選択モデル（履歴ページで使用）
}

const CodeReviewClient = ({
  session,
  hasApiKey,
  initialMessages = [],
  initialOriginalCode = '',
  initialImprovedCode = '',
  recentSessions = [],
  initialSelectedModel = MODEL_NAMES.TINYSWALLOW,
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
  // 初期選択モデル: 履歴ページでは過去のモデル、新規ページではTinySwallow
  const [selectedModel, setSelectedModel] =
    useState<ModelName>(initialSelectedModel);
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
    downloadProgress,
    downloadStatusText,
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

    // 文字数制限: 全ユーザー共通で50,000文字（仕様書: CLAUDE.md参照）
    const maxLength = 50000;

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
      // 重要: バックエンドはmodel_nameを 'tinyswallow' | 'gpt-4o' 形式で受け取る
      // フロントエンドの 'TinySwallow-1.5B' | 'GPT-4o' を変換する必要がある
      const backendModelName = FRONTEND_TO_BACKEND_MODEL[selectedModel];

      const messageData = {
        user_message: {
          content: userContent,
          code: originalCode,
          language: language || undefined,
        },
        assistant_message: {
          content: reviewResult.content, // ← Markdownレスポンス
          code: reviewResult.code || undefined, // ← improvedCode（空文字列の場合はundefined）
          model_name: backendModelName, // ← バックエンド形式に変換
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

  // オフライン時のGPT-4o→TinySwallow自動切り替え（Phase 13）
  useEffect(() => {
    // GPT-4o選択中 かつ オフライン検知
    if (selectedModel === MODEL_NAMES.GPT4O && !isOnline) {
      // 自動的にTinySwallowに切り替え
      setSelectedModel(MODEL_NAMES.TINYSWALLOW);

      // Toast通知表示（5秒間）
      showToast(
        'オフラインのため、モデルをTinySwallowに切り替えました。',
        'info',
        { autoHideDuration: 5000 }
      );
    }
  }, [selectedModel, isOnline, showToast]);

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
        showDisplayModeToggle={true} // モバイルでも常に表示
      />

      {/* モバイル専用: シンプルなモード切替ボタン */}
      {isMobile && (
        <MobileDisplayModeBar>
          <ModeToggleButton
            onClick={() =>
              setDisplayMode(
                displayMode === 'full-screen' ? 'chat' : 'full-screen'
              )
            }
          >
            {/* 画面切り替えアイコン */}
            <SwapHoriz fontSize="small" />
            <span>
              {displayMode === 'full-screen' ? 'レビューを確認' : 'Codeを確認'}
            </span>
          </ModeToggleButton>
        </MobileDisplayModeBar>
      )}

      {/* Main Layout */}
      <AppLayout isMobile={isMobile}>
        {/* Sidebar */}
        <Sidebar
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
          isAuthenticated={isAuthenticated}
          recentSessions={recentSessions}
          currentSessionId={currentSessionId}
        />

        {/* Main Content */}
        <MainContent>
          {/* Banners */}
          {isAuthenticated && !hasApiKey && <ApiKeyBanner />}
          {!isOnline && <OfflineBanner />}
          {/* TinySwallowダウンロードバナー: ダウンロード未実施時 */}
          {selectedModel === MODEL_NAMES.TINYSWALLOW &&
            !isCheckingModel &&
            !isModelDownloaded &&
            !isDownloading &&
            !isInitializing && (
              <TinySwallowDownloadBanner onClick={handleTinySwallowDownload} />
            )}

          {/* Control Bar（Full-screenモードのみ表示、デスクトップのみ） */}
          {displayMode === 'full-screen' && !isMobile && (
            <ControlBar data-testid="control-bar">
              <ControlBarContent>
                {/* 左側: ReviewControls（利用可能なスペースを占有） */}
                <Box
                  sx={{ display: 'flex', flex: 1, gap: 2, flexWrap: 'wrap' }}
                >
                  <ReviewControls
                    isAuthenticated={isAuthenticated}
                    hasApiKey={hasApiKey}
                    isOnline={isOnline}
                    isTinySwallowAvailable={canExecuteReview}
                    isInitializing={isInitializing}
                    selectedModel={selectedModel}
                    onModelChange={setSelectedModel}
                    perspective={perspective}
                    onPerspectiveChange={setPerspective}
                    language={language}
                    onLanguageChange={handleLanguageChange}
                    chatInputValue={chatInputValue}
                    layout="horizontal"
                  />
                </Box>

                {/* 右端: レビューボタン */}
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
              </ControlBarContent>
            </ControlBar>
          )}

          {/* Editor Container */}
          <EditorContainer className={displayMode}>
            {/* Editor Wrapper（2ペイン） */}
            <EditorWrapper className="editor-wrapper">
              {/* Original Code Editor with Warning */}
              <EditorPaneContainer>
                <OriginalCodeEditor
                  code={originalCode}
                  language={language}
                  isMonacoConfigured={isMonacoConfigured}
                  onCodeChange={handleCodeChange}
                  onClear={() => setOriginalCode('')}
                  onMount={handleEditorDidMount}
                />
                {/* Original Code必須項目警告 */}
                {!originalCode.trim() && (
                  <RequiredFieldWarning>
                    <WarningIcon />
                    <WarningText>
                      レビューするコードを入力してください（必須）
                    </WarningText>
                  </RequiredFieldWarning>
                )}
              </EditorPaneContainer>

              {/* Improved Code Editor */}
              <ImprovedCodeEditor
                code={improvedCode}
                language={language}
                isMonacoConfigured={isMonacoConfigured}
                isGenerating={isGenerating}
                onCopy={() => showToast('コードをコピーしました', 'success')}
                onApply={() => setOriginalCode(improvedCode)}
              />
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

      {/* TinySwallowダウンロード進捗Modal */}
      <TinySwallowDownloadModal
        open={isDownloading}
        downloadProgress={downloadProgress}
        downloadStatusText={downloadStatusText}
      />
    </>
  );
};

export default CodeReviewClient;

// Styled Components

const MobileDisplayModeBar = styled(Box)(({ theme }) => ({
  position: 'fixed',
  top: '64px',
  left: 0,
  right: 0,
  height: '48px',
  background: 'white',
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-start',
  zIndex: 1200,
  padding: '0 16px 0 0',
}));

const ModeToggleButton = styled('button')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '8px 12px 8px 16px',
  height: '36px',
  background: 'transparent',
  color: theme.palette.primary.main,
  border: 'none',
  borderRadius: '8px',
  fontSize: '0.875rem',
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'background 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  whiteSpace: 'nowrap',

  '&:hover': {
    background: 'rgba(59, 130, 246, 0.08)',
  },

  '& svg': {
    fontSize: '20px',
  },
}));

const AppLayout = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isMobile',
})<{ isMobile: boolean }>(({ isMobile }) => ({
  display: 'flex',
  height: isMobile ? 'calc(100vh - 64px - 48px)' : 'calc(100vh - 64px)',
  width: '100%',
  overflow: 'hidden',
  position: 'relative',
  marginTop: isMobile ? '112px' : '64px',
}));

const MainContent = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  overflow: 'hidden',
}));

const ControlBar = styled(Box)(({ theme }) => ({
  background: 'white',
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  padding: theme.spacing(1.5, 3),

  [theme.breakpoints.down('md')]: {
    padding: theme.spacing(1, 1.5),
  },
}));

const ControlBarContent = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
  flexWrap: 'wrap',
  justifyContent: 'space-between',

  [theme.breakpoints.down('md')]: {
    gap: theme.spacing(0.75),
    flexWrap: 'nowrap',
  },
}));

const GridItem = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

const SubmitButton = styled('button')(({ theme }) => ({
  height: '37px',
  padding: '8px 20px',
  background: theme.palette.primary.main,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  fontSize: '0.875rem',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  whiteSpace: 'nowrap',

  '&:hover:not(:disabled)': {
    background: theme.palette.primary.dark,
    transform: 'translateY(-1px)',
  },

  '&:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed',
  },

  [theme.breakpoints.down('md')]: {
    marginLeft: 'auto',
    padding: '8px 12px',
    fontSize: '0.75rem',
    minWidth: '100px',
    maxWidth: '100px',
    flex: '0 0 100px',
  },
}));

const SubmitButtonMobile = styled(SubmitButton)({
  width: '100%',
  padding: '8px 10px',
  fontSize: '0.875rem',
});

const EditorContainer = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  overflow: 'hidden',
  background: 'white',
  minHeight: 0,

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
      display: 'flex',
      flexDirection: 'row',
    },

    '& .chat-panel': {
      width: '50%',
      display: 'flex',
    },
  },

  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column !important',

    '&.chat': {
      '& .editor-wrapper': {
        width: '100%',
        borderRight: 'none',
        borderBottom: `1px solid ${theme.palette.grey[200]}`,
        flexDirection: 'column',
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
  minHeight: 0,
  overflow: 'hidden',

  [theme.breakpoints.down('md')]: {
    flexDirection: 'column',
    height: '100%',
  },
}));

const EditorPaneContainer = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  minHeight: 0,
  overflow: 'hidden',
  position: 'relative',

  [theme.breakpoints.down('md')]: {
    height: '100%',
  },
}));

const ChatPanel = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  background: 'white',
  overflow: 'hidden',
  minHeight: 0,
  height: '100%',
});

const ChatHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5, 2),
  background: theme.palette.grey[50],
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',

  [theme.breakpoints.down('sm')]: {
    display: 'none',
  },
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
  minHeight: 0,
}));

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

const RequiredFieldWarning = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(1.5, 2),
  backgroundColor: '#FEF3C7',
  borderLeft: '4px solid #F59E0B',
  borderRadius: '4px',
  margin: theme.spacing(1, 2),

  [theme.breakpoints.down('sm')]: {
    position: 'absolute',
    bottom: theme.spacing(1),
    left: theme.spacing(1),
    right: theme.spacing(1),
    margin: 0,
    padding: theme.spacing(1, 1.5),
    zIndex: 10,
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
  },
}));

const WarningText = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  color: '#92400E',
  fontWeight: 500,
}));
