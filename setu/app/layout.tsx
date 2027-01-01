import "./globals.css";
export const metadata = { title: "SETU" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi-Latn">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;800&display=swap" /></head>
      <body>{children}</body>
    </html>
  );
}
