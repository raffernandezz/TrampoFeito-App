# Como Criar um Development Build

Para usar login nativo do Google, você precisa criar um **Development Build** (custom dev client) porque o Expo Go não suporta módulos nativos customizados.

## Opção 1: Build Local (Recomendado para desenvolvimento)

### Android:
```bash
# 1. Instale o EAS CLI globalmente (se ainda não tiver)
npm install -g eas-cli

# 2. Faça login no Expo
eas login

# 3. Configure o projeto (primeira vez)
eas build:configure

# 4. Crie o development build para Android
npx expo run:android
```

### iOS (apenas macOS):
```bash
npx expo run:ios
```

## Opção 2: Build na Nuvem (EAS Build)

### Android:
```bash
# 1. Instale o EAS CLI
npm install -g eas-cli

# 2. Faça login
eas login

# 3. Crie o build na nuvem
eas build --profile development --platform android
```

### iOS:
```bash
eas build --profile development --platform ios
```

## Após o Build

1. Instale o app gerado no seu dispositivo
2. Execute `npm run start:dev` ou `expo start --dev-client`
3. Escaneie o QR code com o app instalado (não o Expo Go)

## Importante

- O Development Build é um app customizado que inclui os módulos nativos
- Você só precisa fazer o build uma vez (ou quando adicionar novos módulos nativos)
- Após o build, pode desenvolver normalmente usando `expo start --dev-client`
