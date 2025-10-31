'use client';

import WifiOffIcon from '@mui/icons-material/WifiOff';
import Banner from '@/components/ui/Banner';

/**
 * オフライン状態を通知するバナーコンポーネント
 * 共通Bannerコンポーネントを使用して統一されたスタイルで表示
 */
const OfflineBanner = () => {
  return (
    <Banner
      severity="warning"
      icon={<WifiOffIcon color="warning" />}
      title="オフラインモード"
      description="現在オフラインです。GPT-4oと履歴保存は利用できません。TinySwallowのみ使用可能です。"
    />
  );
};

export default OfflineBanner;
