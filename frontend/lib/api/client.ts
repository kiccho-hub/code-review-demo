/**
 * API クライアント設定
 *
 * バックエンドAPIとの通信に使用するAxiosインスタンスを提供します。
 */
import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30秒
});

// レスポンスインターセプター（エラーハンドリング）
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // バックエンドが起動していない場合は情報ログ（オフライン対応）
    if (error.code === 'ECONNREFUSED') {
      console.info(
        'API Info: Backend server is not available. Operating in offline mode.'
      );
    } else {
      // その他のエラーはエラーログとして記録
      console.error('API Error:', error.response?.status, error.response?.data);
    }
    return Promise.reject(error);
  }
);

export default apiClient;
