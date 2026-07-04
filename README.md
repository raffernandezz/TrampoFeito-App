# TrampoFeito Mobile

Aplicativo mobile (Expo + React Native) para conexão entre clientes e profissionais.

## Requisitos

- Node.js 20+
- npm 10+
- Expo CLI / EAS CLI
- Android Studio (Android) e Xcode (iOS)

## Instalação

```bash
npm install
```

## Execução local

```bash
npm run start
```

Atalhos úteis:

- `npm run android`
- `npm run ios`
- `npm run web`

## Build com EAS

### Android (AAB produção)

```bash
eas build --platform android --profile production
```

### iOS (produção)

```bash
eas build --platform ios --profile production
```

## Publicação

### Android

```bash
eas submit --platform android --profile production
```

### iOS / TestFlight

```bash
eas submit --platform ios --latest
```

## Estrutura principal

- `app/` rotas e telas (Expo Router)
- `src/components/` componentes de UI e domínio
- `src/core/actions/` ações de acesso a dados e fluxos
- `src/services/` integrações (auth, notificações, compras)
- `supabase/functions/` edge functions

## Observações de entrega

- Arquivos locais de IDE e cache estão ignorados em `.gitignore`.
- O empacotamento EAS usa `.easignore` para evitar artefatos temporários.
- Arquivos de configuração de serviços (`google-services.json`, `GoogleService-Info.plist`) devem permanecer atualizados para o ambiente de produção.
