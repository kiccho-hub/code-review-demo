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
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  LinearProgress,
  styled,
  Typography,
} from '@mui/material';
import dynamic from 'next/dynamic';
import type { Session } from 'next-auth';
import { useEffect, useState } from 'react';
import { ApiKeyBanner, OfflineBanner } from '@/components/features/new';
import { ModelSelector } from '@/components/features/new/model';
import { CustomSelect } from '@/components/features/shared';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import { useChatGeneration } from '@/hooks/useChatGeneration';
import { useNetworkState } from '@/hooks/useNetworkState';
import { useToast } from '@/hooks/useToast';
import { MODEL_NAMES, type ModelName } from '@/lib/constants';
import { useDeviceType } from '@/lib/constants/breakpoints';
import {
  generateReviewPrompt,
  type REVIEW_PROMPTS,
} from '@/lib/prompts/reviewPrompts';
import { StreamParser } from '@/lib/services/streamParser';
import {
  getTinySwallowService,
  type ProgressReport,
} from '@/lib/services/tinyswallow';
import { detectLanguage } from '@/lib/utils/detectLanguage';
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
  // モデルの自動初期化: ゲストまたはAPIキー未登録の場合はTinySwallow
  const [selectedModel, setSelectedModel] = useState<ModelName>(
    !session || !hasApiKey ? MODEL_NAMES.TINYSWALLOW : 'GPT-4o'
  );
  const [perspective, setPerspective] = useState('overall');
  const [language, setLanguage] = useState(''); // 初期値は未選択
  const [originalCode, setOriginalCode] = useState('');
  const [improvedCode, setImprovedCode] = useState('');
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [streamingContent, setStreamingContent] = useState('');

  // TinySwallow関連の状態
  const [tinySwallowReady, setTinySwallowReady] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadStatus, setDownloadStatus] = useState('');

  // ネットワーク状態
  const isOnline = useNetworkState();
  const isAuthenticated = !!session;

  // Toast通知
  const { showToast } = useToast();

  // Stream Parser
  const streamParser = new StreamParser();

  // チャット生成Hook
  const { isGenerating, generateMessage, cleanup } = useChatGeneration({
    selectedModel,
    isAuthenticated,
    onError: (error) => {
      showToast(error.message || 'エラーが発生しました', 'error');
    },
    onStreamChunk: (chunk) => {
      // ストリーミングパース
      const result = streamParser.parseChunk(chunk);
      if (result.content) {
        setStreamingContent((prev) => prev + result.content);
      }
      if (result.code) {
        setImprovedCode(result.code);
      }
    },
  });

  // TinySwallowの初期化とモデル切り替え
  useEffect(() => {
    const initializeTinySwallow = async () => {
      if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
        const service = getTinySwallowService();

        // モデルがダウンロード済みかチェック
        const isDownloaded = await service.isModelDownloaded();

        if (isDownloaded) {
          // エンジンが初期化されていなければ初期化
          if (!service.isEngineInitialized()) {
            try {
              setDownloadStatus('モデルを初期化中...');
              await service.initializeEngine((progress: ProgressReport) => {
                setDownloadProgress(progress.progress * 100);
                setDownloadStatus(progress.text);
              });
              setTinySwallowReady(true);
              setDownloadStatus('');
              showToast('TinySwallowの準備ができました', 'success');
            } catch (error) {
              console.error('Failed to initialize TinySwallow:', error);
              showToast('TinySwallowの初期化に失敗しました', 'error');
            }
          } else {
            setTinySwallowReady(true);
          }
        } else {
          // モデルがダウンロードされていない
          setTinySwallowReady(false);
        }
      }
    };

    initializeTinySwallow();
  }, [selectedModel, showToast]);

  // 言語自動判定（コードが変更された時）
  useEffect(() => {
    if (originalCode) {
      const detectedLang = detectLanguage(originalCode);
      // 言語オプションに含まれている場合のみ設定
      const supportedLanguages = [
        'javascript',
        'typescript',
        'python',
        'java',
        'go',
        'rust',
      ];
      if (supportedLanguages.includes(detectedLang)) {
        setLanguage(detectedLang);
      }
    } else {
      // コードが空の場合は言語も未選択に
      setLanguage('');
    }
  }, [originalCode]);

  // TinySwallowダウンロードハンドラー
  const handleTinySwallowDownload = async () => {
    const service = getTinySwallowService();
    setIsDownloading(true);
    setDownloadProgress(0);
    setDownloadStatus('ダウンロード準備中...');

    try {
      await service.downloadModel((progress: ProgressReport) => {
        setDownloadProgress(progress.progress * 100);
        setDownloadStatus(progress.text);
      });

      setTinySwallowReady(true);
      setIsDownloading(false);
      showToast('TinySwallowのダウンロードが完了しました', 'success');
    } catch (error) {
      console.error('Failed to download TinySwallow:', error);
      setIsDownloading(false);
      showToast('TinySwallowのダウンロードに失敗しました', 'error');
    }
  };

  // レビュー実行
  const handleReview = async () => {
    if (!originalCode || originalCode.trim() === '') {
      showToast('コードを入力してください', 'warning');
      return;
    }

    // TinySwallowが選択されていて、まだ準備できていない場合
    if (selectedModel === MODEL_NAMES.TINYSWALLOW && !tinySwallowReady) {
      showToast('TinySwallowをダウンロードしてください', 'warning');
      return;
    }

    // レビュー実行時は言語やperspectiveの値を変更しない
    // （現在選択されている値をそのまま使用）
    const currentLanguage = language || detectLanguage(originalCode);

    // プロンプト生成（perspectiveを適切な型に変換）
    const perspectiveKey = perspective as keyof typeof REVIEW_PROMPTS;
    const prompt = generateReviewPrompt(
      originalCode,
      currentLanguage,
      perspectiveKey
    );

    try {
      setStreamingContent('');
      const response = await generateMessage(
        messages,
        prompt,
        currentLanguage,
        true
      );

      // レスポンスをパース
      const finalResult = streamParser.parseComplete(response);

      // メッセージ追加
      const newMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: finalResult.content || response,
        modelName: selectedModel,
        timestamp: new Date().toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setMessages((prev) => [...prev, newMessage]);

      if (finalResult.code) {
        setImprovedCode(finalResult.code);
      }

      showToast('レビューが完了しました', 'success');
    } catch (error) {
      console.error('Review error:', error);
      showToast('レビュー中にエラーが発生しました', 'error');
    }
  };

  // クリーンアップ
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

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
          {selectedModel === MODEL_NAMES.TINYSWALLOW &&
            !tinySwallowReady &&
            !isDownloading && (
              <TinySwallowBanner onClick={handleTinySwallowDownload}>
                <BannerIcon>🐦</BannerIcon>
                <BannerText>
                  <Typography variant="body1" fontWeight={600}>
                    TinySwallow-1.5Bを使用するには
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    モデルのダウンロードが必要です（約900MB）
                  </Typography>
                </BannerText>
                <DownloadButton variant="contained" size="small">
                  ダウンロード
                </DownloadButton>
              </TinySwallowBanner>
            )}

          {/* Control Bar（フルスクリーンモードのみ） */}
          {displayMode === 'full-screen' && (
            <ControlBar>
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
                      onChange={setLanguage}
                      placeholder="未選択"
                    />
                  </ControlGroup>
                  <SubmitButton onClick={handleReview} disabled={isGenerating}>
                    レビューを実行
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
                      onChange={setLanguage}
                      placeholder="未選択"
                    />
                  </GridItem>
                  <GridItem>
                    <SubmitButtonMobile
                      onClick={handleReview}
                      disabled={isGenerating}
                    >
                      レビューを実行
                    </SubmitButtonMobile>
                  </GridItem>
                </ControlBarMobile>
              )}
            </ControlBar>
          )}

          {/* Editor Container */}
          <EditorContainer className={displayMode}>
            {/* Editor Wrapper（2ペイン） */}
            <EditorWrapper>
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
                    onChange={(value) => setOriginalCode(value || '')}
                    language={language ? language.toLowerCase() : 'plaintext'}
                    theme="vs-light"
                    options={{
                      minimap: { enabled: false },
                      fontSize: 14,
                      lineNumbers: 'on',
                      scrollBeyondLastLine: false,
                      wordWrap: 'off',
                      automaticLayout: true,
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
                  <MonacoEditor
                    height="100%"
                    value={improvedCode || streamingContent}
                    language={language ? language.toLowerCase() : 'plaintext'}
                    theme="vs-light"
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 14,
                      lineNumbers: 'on',
                      scrollBeyondLastLine: false,
                      wordWrap: 'off',
                      automaticLayout: true,
                    }}
                  />
                </MonacoEditorContainer>
              </EditorPane>
            </EditorWrapper>

            {/* Chat Panel（Chatモードのみ） */}
            {displayMode === 'chat' && (
              <ChatPanel>
                <ChatHeader>
                  <ChatTitle>レビュー結果</ChatTitle>
                </ChatHeader>
                <ChatMessages>
                  {messages.length > 0 ? (
                    messages
                      .filter((m) => m.role !== 'system')
                      .map((message) => (
                        <MessageCard key={message.id}>
                          <MessageContent>{message.content}</MessageContent>
                        </MessageCard>
                      ))
                  ) : (
                    <EmptyMessage>
                      レビューを実行すると結果がここに表示されます
                    </EmptyMessage>
                  )}
                  {isGenerating && streamingContent && (
                    <MessageCard>
                      <MessageContent>{streamingContent}</MessageContent>
                    </MessageCard>
                  )}
                </ChatMessages>
                {/* Chat入力エリア（将来実装） */}
              </ChatPanel>
            )}
          </EditorContainer>
        </MainContent>
      </AppLayout>

      {/* TinySwallowダウンロード進捗モーダル */}
      <Dialog
        open={isDownloading}
        onClose={() => {}} // モーダルを閉じられないようにする
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            <Typography component="span" fontSize={24}>
              🐦
            </Typography>
            <Typography>TinySwallow-1.5Bをダウンロード中</Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box mb={2}>
            <LinearProgress
              variant="determinate"
              value={downloadProgress}
              sx={{ height: 8, borderRadius: 4 }}
            />
          </Box>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            {downloadStatus || `${Math.round(downloadProgress)}%`}
          </Typography>
          {downloadProgress > 0 && (
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              textAlign="center"
              mt={1}
            >
              ダウンロード完了後はオフラインでも利用可能です
            </Typography>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CodeReviewClientNew;

// Styled Components

const AppLayout = styled(Box)({
  display: 'flex',
  flex: 1,
  overflow: 'hidden',
  position: 'relative',
  marginTop: '64px', // Headerの高さ
});

const MainContent = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isOpen',
})<{ isOpen: boolean }>(({ isOpen }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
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
  flex: 1,
  display: 'flex',
  overflow: 'hidden',
  background: 'white',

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
  className: 'editor-wrapper',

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
  height: '100%',
  minHeight: '400px',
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

const ChatPanel = styled(Box)({
  display: 'none',
  flexDirection: 'column',
  background: 'white',
  className: 'chat-panel',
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

const ChatMessages = styled(Box)(({ theme }) => ({
  flex: 1,
  overflowY: 'auto',
  padding: theme.spacing(2),
}));

const MessageCard = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  padding: theme.spacing(2),
  background: theme.palette.grey[50],
  borderRadius: theme.shape.borderRadius,
  border: `1px solid ${theme.palette.grey[200]}`,
}));

const MessageContent = styled('div')(({ theme }) => ({
  fontSize: '0.875rem',
  lineHeight: 1.6,
  color: theme.palette.text.primary,
  whiteSpace: 'pre-wrap',
}));

const EmptyMessage = styled('div')(({ theme }) => ({
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: theme.palette.text.secondary,
  fontSize: '0.875rem',
}));

const LoadingBox = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: theme.palette.text.secondary,
}));

// TinySwallowバナー関連のスタイル
const TinySwallowBanner = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
  padding: theme.spacing(2),
  backgroundColor: '#FFF4E6',
  borderLeft: `4px solid #FF9800`,
  marginBottom: theme.spacing(2),
  cursor: 'pointer',
  transition: 'all 0.2s',
  '&:hover': {
    backgroundColor: '#FFE0B2',
  },
}));

const BannerIcon = styled('span')({
  fontSize: '32px',
  flexShrink: 0,
});

const BannerText = styled(Box)({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
});

const DownloadButton = styled(Button)(() => ({
  backgroundColor: '#FF9800',
  color: 'white',
  '&:hover': {
    backgroundColor: '#F57C00',
  },
}));
