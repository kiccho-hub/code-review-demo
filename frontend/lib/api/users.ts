/**
 * ユーザーAPI関数
 *
 * バックエンドの/api/v1/usersエンドポイントとの通信を担当します。
 */
import type { AxiosError } from 'axios';
import {
  getErrorMessage,
  getNetworkErrorMessage,
} from '@/lib/errors/errorMessages';
import apiClient from './client';

export interface UserCreateRequest {
  email: string;
  name: string;
  image?: string | null;
}

export interface UserResponse {
  id: string; // UUID
  email: string;
  name: string;
  image?: string | null;
  openai_api_key_encrypted?: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * ユーザーIDでユーザー情報を取得する（クライアント用）
 * ⚠️ Client Componentから使用。Proxy経由で認証Cookie送信。
 *
 * @param userId ユーザーID（UUID）
 * @returns ユーザー情報
 * @throws 401: 認証が必要
 * @throws 404: ユーザーが見つからない（トークンが不正、またはDBから削除された）
 * @throws 500: サーバーエラー
 */
export const getUser = async (userId: string): Promise<UserResponse> => {
  try {
    const response = await apiClient.get<UserResponse>(
      `/backend-proxy/v1/users/${userId}`
    );
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;

    // ネットワークエラー（レスポンスなし）
    if (!axiosError.response) {
      const networkError = getNetworkErrorMessage();
      throw new Error(networkError.message);
    }

    // HTTPエラー（ステータスコード付き）
    const statusCode = axiosError.response.status;
    const errorMsg = getErrorMessage(statusCode);
    throw new Error(errorMsg.message);
  }
};

/**
 * 新規ユーザーを作成する（OAuth認証時専用）
 * ⚠️ NextAuth.jsのjwtコールバックから使用。認証なしで呼び出し可能。
 *
 * ## 注意:
 * - このAPIは認証不要（OAuth認証時はまだセッションが存在しないため）
 * - バックエンドで重複登録チェック済み（emailのUNIQUE制約）
 * - 既存ユーザーの場合は200 OK、新規ユーザーの場合は201 Created
 *
 * @param data ユーザー作成リクエスト
 * @returns 作成されたユーザー情報または既存ユーザー情報
 * @throws 500: サーバーエラー
 */
export const createUser = async (
  data: UserCreateRequest
): Promise<UserResponse> => {
  try {
    // サーバーサイドで実行される際のバックエンドURL
    const isServer = typeof window === 'undefined';
    const backendUrl = isServer
      ? process.env.BACKEND_API_URL || 'http://localhost:8000'
      : '';

    // サーバーサイドの場合は直接バックエンドを呼び出す
    // クライアントサイドの場合はapiClientのbaseURLを使用
    const url = isServer ? `${backendUrl}/api/v1/users/` : '/api/v1/users/';

    const response = await apiClient.post<UserResponse>(url, data);
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;

    console.error('[API] ユーザー登録に失敗しました', {
      url: axiosError.config?.url,
      method: axiosError.config?.method,
      status: axiosError.response?.status,
      message: axiosError.message,
    });

    // ネットワークエラー（レスポンスなし）
    if (!axiosError.response) {
      const networkError = getNetworkErrorMessage();
      throw new Error(networkError.message);
    }

    // HTTPエラー（ステータスコード付き）
    const statusCode = axiosError.response.status;
    const errorMsg = getErrorMessage(statusCode);
    throw new Error(errorMsg.message);
  }
};

/**
 * ユーザー情報を更新する（認証必須）
 * ⚠️ Client Componentから使用。Proxy経由で認証Cookie送信。
 *
 * @param userId ユーザーID（UUID）
 * @param data ユーザー更新リクエスト
 * @returns 更新されたユーザー情報
 * @throws 401: 認証が必要
 * @throws 403: 他のユーザーの情報を更新しようとした
 * @throws 404: ユーザーが見つからない
 * @throws 500: サーバーエラー
 */
export const updateUser = async (
  userId: string,
  data: Partial<UserCreateRequest>
): Promise<UserResponse> => {
  try {
    const response = await apiClient.put<UserResponse>(
      `/backend-proxy/v1/users/${userId}`,
      data
    );
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;

    // ネットワークエラー（レスポンスなし）
    if (!axiosError.response) {
      const networkError = getNetworkErrorMessage();
      throw new Error(networkError.message);
    }

    // HTTPエラー（ステータスコード付き）
    const statusCode = axiosError.response.status;
    const errorMsg = getErrorMessage(statusCode);
    throw new Error(errorMsg.message);
  }
};

/**
 * ユーザーアカウントを削除する（認証必須）
 * ⚠️ Client Componentから使用。Proxy経由で認証Cookie送信。
 *
 * アカウント削除により、ユーザーとそれに紐づく全てのデータ（chat_sessions、messages）が
 * ソフトデリートされます。削除後は自動的にログアウトしてゲスト状態になります。
 *
 * @param userId ユーザーID（UUID）
 * @returns void（204 No Content）
 * @throws 401: 認証が必要
 * @throws 403: 他のユーザーのアカウントを削除しようとした
 * @throws 404: ユーザーが見つからない
 * @throws 500: サーバーエラー
 */
export const deleteUser = async (userId: string): Promise<void> => {
  try {
    await apiClient.delete(`/backend-proxy/v1/users/${userId}`);
  } catch (error) {
    const axiosError = error as AxiosError;

    // ネットワークエラー（レスポンスなし）
    if (!axiosError.response) {
      const networkError = getNetworkErrorMessage();
      throw new Error(networkError.message);
    }

    // HTTPエラー（ステータスコード付き）
    const statusCode = axiosError.response.status;
    const errorMsg = getErrorMessage(statusCode);
    throw new Error(errorMsg.message);
  }
};
