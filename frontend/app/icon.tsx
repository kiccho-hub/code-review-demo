import { ImageResponse } from 'next/og';

// アイコンのサイズ設定（32x32px）
export const size = {
  width: 32,
  height: 32,
};

// コンテンツタイプをPNGに設定
export const contentType = 'image/png';

// ファビコンを動的に生成
export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        fontSize: 20,
        background: '#0A1929', // ダークブルー背景
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#60A5FA', // ブルー400（プライマリカラー）
        fontFamily: 'monospace',
        fontWeight: 'bold',
      }}
    >
      {'</>'}
    </div>,
    {
      ...size,
    }
  );
}
