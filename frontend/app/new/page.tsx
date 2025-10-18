import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import NewPageClient from './NewPageClient';

// Server Component
const NewPage = async () => {
  // サーバーサイドでセッションを取得
  const session = await getServerSession(authOptions);

  return <NewPageClient session={session} />;
};

export default NewPage;
