import { redirect } from 'next/navigation'
import { getUser } from '@/server/auth/session'

export default async function HomePage() {
  redirect((await getUser()) ? '/tai-khoan' : '/dang-nhap')
}
