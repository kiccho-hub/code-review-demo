/**
 * ユーザーAPI関数
 *
 * バックエンドの/api/v1/usersエンドポイントとの通信を担当します。
 */
import type { AxiosError } from 'axios';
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
 * ユーザーIDでユーザー情報を取得する
 *
 * @param userId ユーザーID（UUID）
 * @returns ユーザー情報、または存在しない場合はnull
 */
export async function getUser(userId: string): Promise<UserResponse | null> {
  try {
    const response = await apiClient.get<UserResponse>(
      `/api/v1/users/${userId}`
    );
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;
    if (axiosError.response?.status === 404) {
      // ユーザーが存在しない
      return null;
    }
    // その他のエラーは再スロー
    throw error;
  }
}

/**
 * 新規ユーザーを作成する
 *
 * @param data ユーザー作成リクエスト
 * @returns 作成されたユーザー情報
 * @throws 409: ユーザーが既に存在する（レスポンスボディに既存ユーザー情報を含む）
 * @throws 500: サーバーエラー
 */
export async function createUser(
  data: UserCreateRequest
): Promise<UserResponse> {
  try {
    const response = await apiClient.post<UserResponse>('/api/v1/users', data);
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError<UserResponse>;
    if (axiosError.response?.status === 409) {
      // 409 Conflict: 既存ユーザー
      // レスポンスボディに既存ユーザー情報が含まれている
      const existingUser = axiosError.response.data;
      console.log('User already exists:', existingUser.id);
      return existingUser;
    }
    // その他のエラーは再スロー
    throw error;
  }
}
