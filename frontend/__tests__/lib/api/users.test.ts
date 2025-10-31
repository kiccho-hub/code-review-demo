/**
 * ユーザーAPI関数のテスト
 * lib/api/users.ts のテストケース
 */

import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import apiClient from '@/lib/api/client';
import type { UserCreateRequest, UserResponse } from '@/lib/api/users';
import { createUser, getUser } from '@/lib/api/users';

// apiClientをモック化
jest.mock('@/lib/api/client');
const mockedApiClient = apiClient as jest.Mocked<typeof apiClient>;

describe('getUser', () => {
  const mockUserId = '550e8400-e29b-41d4-a716-446655440000';
  const mockUserResponse: UserResponse = {
    id: mockUserId,
    email: 'test@example.com',
    name: 'Test User',
    image: 'https://example.com/avatar.png',
    openai_api_key_encrypted: null,
    created_at: '2025-10-17T00:00:00Z',
    updated_at: '2025-10-17T00:00:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('ユーザーが存在する場合、ユーザー情報を返す', async () => {
    // Arrange: GETリクエストが成功するようにモック
    mockedApiClient.get.mockResolvedValue({ data: mockUserResponse });

    // Act: getUser関数を実行
    const result = await getUser(mockUserId);

    // Assert: 正しいユーザー情報が返されることを検証
    expect(result).toEqual(mockUserResponse);
    expect(mockedApiClient.get).toHaveBeenCalledWith(
      `/api/v1/users/${mockUserId}`
    );
  });

  it('ユーザーが存在しない場合（404）、エラーをスロー', async () => {
    // Arrange: 404エラーをモック
    const mockError: Partial<AxiosError> = {
      response: {
        status: 404,
        data: { detail: 'User not found' },
        statusText: 'Not Found',
        headers: {},
        config: {} as InternalAxiosRequestConfig,
      },
      isAxiosError: true,
    };
    mockedApiClient.get.mockRejectedValue(mockError);

    // Act & Assert: エラーがスローされることを検証
    await expect(getUser(mockUserId)).rejects.toEqual(mockError);
    expect(mockedApiClient.get).toHaveBeenCalledWith(
      `/api/v1/users/${mockUserId}`
    );
  });

  it('サーバーエラー（500）の場合、エラーを再スロー', async () => {
    // Arrange: 500エラーをモック
    const mockError: Partial<AxiosError> = {
      response: {
        status: 500,
        data: { detail: 'Internal Server Error' },
        statusText: 'Internal Server Error',
        headers: {},
        config: {} as InternalAxiosRequestConfig,
      },
      isAxiosError: true,
    };
    mockedApiClient.get.mockRejectedValue(mockError);

    // Act & Assert: エラーが再スローされることを検証
    await expect(getUser(mockUserId)).rejects.toEqual(mockError);
  });
});

describe('createUser', () => {
  const mockUserRequest: UserCreateRequest = {
    email: 'newuser@example.com',
    name: 'New User',
    image: 'https://example.com/new-avatar.png',
  };

  const mockUserResponse: UserResponse = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'newuser@example.com',
    name: 'New User',
    image: 'https://example.com/new-avatar.png',
    openai_api_key_encrypted: null,
    created_at: '2025-10-17T00:00:00Z',
    updated_at: '2025-10-17T00:00:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // console.logをモック化してテスト出力をクリーンに保つ
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('新規ユーザー作成が成功した場合（201）、ユーザー情報を返す', async () => {
    // Arrange: POSTリクエストが成功するようにモック
    mockedApiClient.post.mockResolvedValue({ data: mockUserResponse });

    // Act: createUser関数を実行
    const result = await createUser(mockUserRequest);

    // Assert: 正しいユーザー情報が返されることを検証
    expect(result).toEqual(mockUserResponse);
    expect(mockedApiClient.post).toHaveBeenCalledWith(
      '/api/v1/users',
      mockUserRequest
    );
  });

  it('ユーザーが既に存在する場合（409）、既存ユーザー情報を返す', async () => {
    // Arrange: 409エラーをモック（レスポンスボディに既存ユーザー情報を含む）
    const existingUser: UserResponse = {
      id: '550e8400-e29b-41d4-a716-446655440002',
      email: 'newuser@example.com',
      name: 'Existing User',
      image: 'https://example.com/existing-avatar.png',
      openai_api_key_encrypted: 'sk-test-key',
      created_at: '2025-10-16T00:00:00Z',
      updated_at: '2025-10-16T00:00:00Z',
    };

    const mockError: Partial<AxiosError<UserResponse>> = {
      response: {
        status: 409,
        data: existingUser,
        statusText: 'Conflict',
        headers: {},
        config: {} as InternalAxiosRequestConfig,
      },
      isAxiosError: true,
    };
    mockedApiClient.post.mockRejectedValue(mockError);

    // Act: createUser関数を実行
    const result = await createUser(mockUserRequest);

    // Assert: 既存ユーザー情報が返されることを検証
    expect(result).toEqual(existingUser);
    expect(console.log).toHaveBeenCalledWith(
      'User already exists:',
      existingUser.id
    );
  });

  it('409以外のエラーの場合、エラーを再スロー', async () => {
    // Arrange: 500エラーをモック
    const mockError: Partial<AxiosError> = {
      response: {
        status: 500,
        data: { detail: 'Internal Server Error' },
        statusText: 'Internal Server Error',
        headers: {},
        config: {} as InternalAxiosRequestConfig,
      },
      isAxiosError: true,
    };
    mockedApiClient.post.mockRejectedValue(mockError);

    // Act & Assert: エラーが再スローされることを検証
    await expect(createUser(mockUserRequest)).rejects.toEqual(mockError);
  });

  it('ネットワークエラーの場合、エラーを再スロー', async () => {
    // Arrange: ネットワークエラーをモック
    const mockError = new Error('Network Error');
    mockedApiClient.post.mockRejectedValue(mockError);

    // Act & Assert: エラーが再スローされることを検証
    await expect(createUser(mockUserRequest)).rejects.toThrow('Network Error');
  });
});
