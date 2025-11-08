import {
  CTASection,
  DualLLMSection,
  FeaturesSection,
  Footer,
  HeroSection,
  HowToSection,
} from '@/components/features/home';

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
