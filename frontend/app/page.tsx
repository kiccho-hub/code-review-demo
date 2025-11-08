import HeroSection from '@/components/features/home/HeroSection';
import FeaturesSection from '@/components/features/home/FeaturesSection';
import HowToSection from '@/components/features/home/HowToSection';
import DualLLMSection from '@/components/features/home/DualLLMSection';
import CTASection from '@/components/features/home/CTASection';
import Footer from '@/components/features/home/Footer';

/**
 * ホームページ（ランディングページ）
 * アプリケーションの特徴と使い方を説明
 */
export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <FeaturesSection />
      <HowToSection />
      <DualLLMSection />
      <CTASection />
      <Footer />
    </main>
  );
}
