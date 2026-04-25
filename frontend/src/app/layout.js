import './globals.css'

export const metadata = {
  title: 'SecureAuth — Sistema de Autenticação',
  description: 'Sistema seguro de autenticação com JWT',
}

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
