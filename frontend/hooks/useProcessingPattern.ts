'use client';

import { useSession } from 'next-auth/react';
import { useMemo } from 'react';
import { MODEL_NAMES, type ModelName } from '@/lib/constants';
import { useNetworkState } from './useNetworkState';

/**
 * 処理パターンの型定義
 * Pattern 1-6に対応（processing-flow-spec.mdに準拠）
 */
export type ProcessingPattern = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * 処理パターン判定の戻り値型
 */
export interface ProcessingPatternResult {
  /** 処理パターン（1-6） */
  pattern: ProcessingPattern;
  /** TinySwallowが利用可能か */
  canUseTinySwallow: boolean;
  /** GPT-4oが利用可能か */
  canUseGpt4o: boolean;
  /** 履歴保存が可能か */
  canSaveHistory: boolean;
  /** 使用するストレージタイプ（全ユーザーメモリのみ、永続化なし） */
  storageType: 'indexedDB' | null;
}

/**
 * ユーザー状態とネットワーク状態から処理パターンを判定するフック
 *
 * 6つの処理パターン（processing-flow-spec.md参照）:
 * Pattern 1: ゲスト × オンライン × TinySwallow
 * Pattern 2: ゲスト × オフライン × TinySwallow
 * Pattern 3: ログイン × オンライン × TinySwallow
 * Pattern 4: ログイン × オンライン × GPT-4o
 * Pattern 5: ログイン × オフライン × TinySwallow
 * Pattern 6: ログイン × オフライン × GPT-4o（利用不可）
 *
 * @param {boolean} hasApiKey - APIキーが登録されているか
 * @param {ModelName} selectedModel - 選択中のモデル
 * @returns {ProcessingPatternResult} 処理パターンと利用可能機能
 */
export const useProcessingPattern = (
  hasApiKey: boolean,
  selectedModel: ModelName
): ProcessingPatternResult => {
  const { data: session, status } = useSession();
  const isOnline = useNetworkState();

  // ユーザー認証状態を判定
  const isAuthenticated = status === 'authenticated' && !!session;

  // 処理パターンを計算（メモ化）
  const result = useMemo<ProcessingPatternResult>(() => {
    // Pattern 1: ゲスト × オンライン × TinySwallow
    // 全ユーザー（ゲスト・ログイン問わず）メモリのみで管理（リロードでデータ消失）
    if (!isAuthenticated && isOnline) {
      return {
        pattern: 1,
        canUseTinySwallow: true,
        canUseGpt4o: false,
        canSaveHistory: false,
        storageType: null, // メモリのみ（永続化なし）
      };
    }

    // Pattern 2: ゲスト × オフライン × TinySwallow
    // 全ユーザー（ゲスト・ログイン問わず）メモリのみで管理（リロードでデータ消失）
    if (!isAuthenticated && !isOnline) {
      return {
        pattern: 2,
        canUseTinySwallow: true,
        canUseGpt4o: false,
        canSaveHistory: false,
        storageType: null, // メモリのみ（永続化なし）
      };
    }

    // Pattern 3: ログイン × オンライン × TinySwallow
    if (
      isAuthenticated &&
      isOnline &&
      selectedModel === MODEL_NAMES.TINYSWALLOW
    ) {
      return {
        pattern: 3,
        canUseTinySwallow: true,
        canUseGpt4o: hasApiKey,
        canSaveHistory: true,
        storageType: 'indexedDB',
      };
    }

    // Pattern 4: ログイン × オンライン × GPT-4o
    if (
      isAuthenticated &&
      isOnline &&
      selectedModel === MODEL_NAMES.GPT4O &&
      hasApiKey
    ) {
      return {
        pattern: 4,
        canUseTinySwallow: true,
        canUseGpt4o: true,
        canSaveHistory: true,
        storageType: 'indexedDB',
      };
    }

    // Pattern 5: ログイン × オフライン × TinySwallow
    if (isAuthenticated && !isOnline) {
      return {
        pattern: 5,
        canUseTinySwallow: true,
        canUseGpt4o: false,
        canSaveHistory: false,
        storageType: 'indexedDB',
      };
    }

    // Pattern 6: ログイン × オフライン × GPT-4o（利用不可）
    // この状態は実際には発生しない（オフライン時はGPT-4o選択不可）
    // フォールバックとしてPattern 5相当を返す
    return {
      pattern: 5,
      canUseTinySwallow: true,
      canUseGpt4o: false,
      canSaveHistory: false,
      storageType: 'indexedDB',
    };
  }, [isAuthenticated, isOnline, selectedModel, hasApiKey]);

  return result;
};
