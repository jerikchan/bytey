import "@fontsource/nunito/latin-800.css";
import "@fontsource/nunito/latin-900.css";
import "./style.css";
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};
export const metadata = {
  manifest: "/manifest.webmanifest",
  icons: { apple: "/apple.png", icon: "/icon-192.png" },
  appleWebApp: { capable: true, title: "Bytey", statusBarStyle: "default" },
  title: "Bytey 小字节 · 前端面试闯关",
  description:
    "A little smarter, byte by byte. 和小熊猫 Bytey 一起练习前端代码阅读、调试和英文表达。",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
