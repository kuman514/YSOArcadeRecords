import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Link from 'next/link';
import { ToastContainer } from 'react-toastify';

import { getHealth } from '^/src/features/health/api';
import SimplifiedSidebar from '^/src/features/sidebar/simplified';
import ContactButton from '^/src/shared/contact';
import { APP_NAME } from '^/src/shared/environment/constants';
import Header from '^/src/widgets/menu/header';
import Modal from '^/src/widgets/modal';
import SideDrawer from '^/src/widgets/side-drawer';

import './globals.css';

const neoDgm = localFont({
  src: [
    {
      path: './neodgm.woff2',
      weight: '300',
      style: 'normal',
    },
    {
      path: './neodgm.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: './neodgm.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
});

const pressStart2p = localFont({
  src: [
    {
      path: './PressStart2P.ttf',
      weight: '400',
      style: 'normal',
    },
  ],
  fallback: ['neoDgm'],
  variable: '--font-press-start-2p',
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: 'YSO(kuman514)의 다양한 아케이드 게임 경험 공유',
};

interface Props {
  children: React.ReactNode;
}

export default async function RootLayout({ children }: Readonly<Props>) {
  const health = await getHealth();

  if (health.status === 'closed') {
    return (
      <html lang="ko-kr">
        <body
          className={`${neoDgm.className} antialiased w-screen min-h-dvh flex flex-col justify-center items-center overflow-x-hidden text-center gap-8`}
        >
          <h1 className="w-full text-4xl font-bold text-center px-8">
            YSOArcadeRecords에 접속할 수 없습니다.
          </h1>
          {health.maintenanceMessage && (
            <p className="w-full max-w-4xl text-center px-8">
              {health.maintenanceMessage}
            </p>
          )}
          <p className="flex flex-col justify-center items-center px-8">
            <Link
              target="_blank"
              href="https://open.kakao.com/me/kuman514"
              className="text-xl hover:text-hovering"
            >
              카카오톡 kuman514 오픈채팅방으로 문의하기
            </Link>
          </p>
        </body>
      </html>
    );
  }

  return (
    <html lang="ko-kr">
      <body
        className={`${neoDgm.className} ${pressStart2p.variable} antialiased w-screen min-h-dvh flex flex-col items-center overflow-x-hidden`}
      >
        <Header />
        <section className="w-full bg-background flex flex-row lg:grid lg:grid-cols-[4rem_1fr] min-h-[calc(100dvh-4rem)]">
          <aside className="sticky hidden top-16 left-0 w-full h-[calc(100dvh-4rem)] bg-primary text-white lg:block">
            <SimplifiedSidebar />
          </aside>
          <section className="w-full bg-background flex flex-col items-center min-h-[calc(100dvh-4rem)]">
            {children}
          </section>
        </section>
        <ContactButton />
        <SideDrawer />
        <Modal />
        <ToastContainer toastClassName={neoDgm.className} />
      </body>
    </html>
  );
}
