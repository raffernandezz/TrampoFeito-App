# TrampoFeito Mobile App

Aplicativo mobile nativo para Android e iOS desenvolvido com React Native e Expo SDK 54.

## Configuração

### Pré-requisitos

- Node.js 18+
- npm ou yarn
- Expo CLI
- Android Studio (para desenvolvimento Android)
- Xcode (para desenvolvimento iOS - apenas macOS)

### Instalação

1. Instale as dependências:
```bash
npm install
# ou
yarn install
```

2. Configure as variáveis de ambiente:
O arquivo `.env` já está configurado com as credenciais do Supabase.
Se precisar recriar, crie um arquivo `.env` na raiz do projeto com:
```
EXPO_PUBLIC_SUPABASE_URL=https://rlcvfwcifnyzuqtkhuap.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anonima_do_supabase
```

### Executar o App

Para Android:
```bash
npm run android
# ou
yarn android
```

Para iOS (apenas macOS):
```bash
npm run ios
# ou
yarn ios
```

Para iniciar o servidor de desenvolvimento:
```bash
npm start
# ou
yarn start
```

## Estrutura do Projeto

```
mobile-app/
├── app/                    # Rotas do Expo Router
│   ├── (tabs)/            # Navegação por abas
│   ├── signin.tsx         # Tela de login
│   └── signup.tsx         # Tela de registro
├── src/
│   ├── components/        # Componentes reutilizáveis
│   ├── core/              # Lógica de negócio
│   ├── services/          # Serviços (auth, etc)
│   ├── styles/           # Estilos globais
│   └── utils/            # Utilitários
└── assets/               # Imagens e recursos
```

## Funcionalidades

- ✅ Autenticação (Email/Password e Google OAuth)
- ✅ Busca de profissionais
- ✅ Perfis de usuários e trabalhadores
- ✅ Sistema de favoritos
- ✅ Sistema de reviews
- ✅ Sistema de assinaturas (Stripe)
- ✅ Galeria de imagens
- ✅ Sistema de afiliados

## Notas

Este aplicativo usa o mesmo banco de dados do site web, permitindo que usuários cadastrados no site já tenham acesso no app.
