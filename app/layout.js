import "./globals.css";

export const metadata = {
  title: "Milky Way Atlas",
  description: "A premium NASA Eyes inspired 3D cinematic space exploration experience."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
