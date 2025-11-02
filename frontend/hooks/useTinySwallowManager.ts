import { useEffect, useState } from 'react';
import { MODEL_NAMES, type ModelName } from '@/lib/constants';
import { getTinySwallowService } from '@/lib/services/tinyswallow';

interface UseTinySwallowManagerProps {
  selectedModel: ModelName;
  onToast: (
    message: string,
    type: 'success' | 'error' | 'warning' | 'info',
    options?: { autoHideDuration?: number }
  ) => void;
}

interface UseTinySwallowManagerReturn {
  isModelDownloaded: boolean;
  isCheckingModel: boolean;
  isInitializing: boolean;
  isDownloading: boolean;
  downloadProgress: number; // ダウンロード進捗（0-100）
  downloadStatusText: string; // ダウンロード状態テキスト
  handleTinySwallowDownload: () => Promise<void>;
  canExecuteReview: boolean;
}

/**
 * TinySwallowモデルの管理カスタムHook
 *
 * TinySwallowモデルのダウンロード、初期化、状態管理を一元化する。
 *
 * 機能:
 * - モデルダウンロード状態の確認
 * - モデルの初期化
 * - ダウンロード処理
 * - レビュー実行可否の判定
 */
export const useTinySwallowManager = ({
  selectedModel,
  onToast,
}: UseTinySwallowManagerProps): UseTinySwallowManagerReturn => {
  // TinySwallow関連の状態
  const [isModelDownloaded, setIsModelDownloaded] = useState(false); // モデルダウンロード済みフラグ
  const [isCheckingModel, setIsCheckingModel] = useState(true); // モデルチェック中フラグ
  const [isInitializing, setIsInitializing] = useState(false); // モデル初期化中フラグ
  const [isDownloading, setIsDownloading] = useState(false); // モデルダウンロード中フラグ
  const [downloadProgress, setDownloadProgress] = useState(0); // ダウンロード進捗（0-100）
  const [downloadStatusText, setDownloadStatusText] = useState(''); // ダウンロード状態テキスト

  /**
   * TinySwallowモデルのダウンロード状態をチェックし、
   * ダウンロード済みの場合は自動的に初期化を開始する
   */
  useEffect(() => {
    const checkModelStatus = async () => {
      try {
        const service = getTinySwallowService();

        // モデルがダウンロード済みかチェック
        const isDownloaded = await service.isModelDownloaded();
        setIsModelDownloaded(isDownloaded);

        // ダウンロード済みの場合、自動的に初期化を開始
        if (isDownloaded) {
          setIsInitializing(true);
          onToast('TinySwallowモデルを初期化中です...', 'info', {
            autoHideDuration: 2000,
          });
          await service.initializeEngine();
          setIsInitializing(false);
          onToast('TinySwallowモデルの初期化が完了しました', 'success');
        }
      } catch (error) {
        console.error('[TinySwallow Manager] Model check failed:', error);
        setIsModelDownloaded(false);
        setIsInitializing(false);
      } finally {
        setIsCheckingModel(false);
      }
    };

    checkModelStatus();
  }, [onToast]); // 初回マウント時のみ実行

  /**
   * TinySwallowモデルのダウンロードと初期化を実行
   */
  const handleTinySwallowDownload = async () => {
    const service = getTinySwallowService();

    try {
      setIsDownloading(true);
      setDownloadProgress(0);
      setDownloadStatusText('モデルをダウンロード中...');

      // モデルをダウンロード（進捗コールバック付き）
      await service.downloadModel((report) => {
        setDownloadProgress(report.progress * 100);
        setDownloadStatusText(report.text);
      });
      setIsModelDownloaded(true);
      setDownloadProgress(100);
      setDownloadStatusText('ダウンロード完了');
      onToast('TinySwallowのダウンロードが完了しました', 'success');

      // ダウンロード完了後、自動的に初期化を開始
      setIsInitializing(true);
      setDownloadStatusText('モデルを初期化中...');
      onToast('TinySwallowモデルを初期化中です...', 'info', {
        autoHideDuration: 2000,
      });
      await service.initializeEngine();
      setIsInitializing(false);
      setDownloadStatusText('');
      onToast('TinySwallowモデルの初期化が完了しました', 'success');
    } catch (error) {
      console.error(
        '[TinySwallow Manager] Download/initialization failed:',
        error
      );
      onToast('TinySwallowのダウンロードまたは初期化に失敗しました', 'error');
      setIsModelDownloaded(false);
      setIsInitializing(false);
      setDownloadProgress(0);
      setDownloadStatusText('');
    } finally {
      setIsDownloading(false);
    }
  };

  /**
   * レビュー実行可否の判定
   *
   * TinySwallowが選択されている場合、ダウンロード済みかつ初期化完了している必要がある
   */
  const canExecuteReview =
    selectedModel !== MODEL_NAMES.TINYSWALLOW ||
    (isModelDownloaded && !isInitializing);

  return {
    isModelDownloaded,
    isCheckingModel,
    isInitializing,
    isDownloading,
    downloadProgress,
    downloadStatusText,
    handleTinySwallowDownload,
    canExecuteReview,
  };
};
