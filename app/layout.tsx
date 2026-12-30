import "@fontsource-variable/manrope/index.css";
import "@/styles/global.css";
import "@/styles/catalog.css";
export const metadata = {
  title: "ZENSO — Menswear",
  description: "Contemporary menswear by ZENSO",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
