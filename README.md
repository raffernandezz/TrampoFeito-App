🚀 TrampoFeito Mobile

Aplicativo mobile desenvolvido com React Native (Expo) que conecta clientes a profissionais de diferentes áreas, facilitando a contratação de serviços de forma rápida e prática.

O objetivo do projeto é simplificar a busca por profissionais e melhorar a experiência entre quem oferece e quem contrata serviços.

🧠 Tecnologias utilizadas
React Native (Expo)
Node.js
Supabase (auth, banco de dados e backend as a service)
EAS Build / EAS Submit
Integrações com APIs externas
📱 Funcionalidades principais
Autenticação de usuários
Conexão entre clientes e profissionais
Fluxo de serviços e solicitações
Integração com serviços externos
Publicação e build via EAS
⚙️ Requisitos
Node.js 20+
npm 10+
Expo CLI / EAS CLI
Android Studio (Android)
Xcode (iOS)
▶️ Instalação e execução
npm install
npm run start
Atalhos
npm run android
npm run ios
npm run web
🚀 Build e publicação
eas build --platform android --profile production
eas build --platform ios --profile production
📁 Estrutura do projeto
app/ → rotas e telas (Expo Router)
src/components/ → componentes reutilizáveis
src/core/actions/ → regras de negócio e fluxos
src/services/ → integrações (auth, pagamentos, notificações)
supabase/functions/ → edge functions
📌 Observações técnicas
Projeto estruturado com separação de domínio e serviços
Uso de Supabase como backend escalável
Configuração de build com EAS para produção
Preparado para publicação em Android e iOS
