# Gerar o app Android (APK / Play Store)

O projeto Android nativo já está pronto em `frontend/android/` (Capacitor 8).
Nome: **Acordes de Violão** · ID do pacote: `com.acordes.violao`. O app funciona 100% offline.

## O que você precisa (no seu computador)
1. [Android Studio](https://developer.android.com/studio) (instala o JDK 21 e o Android SDK)
2. Node.js 22 ou superior + Yarn (`npm i -g yarn`)
3. O código deste projeto (botão "Download code" ou GitHub)

## Gerar e testar
```bash
cd frontend
yarn install
yarn android:sync     # compila o app web e copia para o projeto Android
yarn android:open     # abre no Android Studio
```
No Android Studio: conecte o celular (com "Depuração USB" ligada) e clique em **Run ▶**.

## APK para instalar direto
Android Studio → **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
O arquivo fica em `android/app/build/outputs/apk/debug/app-debug.apk` — mande para o celular e instale.

## Gerar APK pelo GitHub Actions (sem Android Studio no computador)
O repositório também possui o workflow **Build Android APK** em `.github/workflows/build-android.yml`.
Ele compila o APK de depuração na infraestrutura do GitHub. Para iniciar manualmente:
1. Abra a aba **Actions** do repositório no GitHub.
2. Selecione **Build Android APK**.
3. Clique em **Run workflow** e confirme a branch `main`.
4. Quando a execução terminar com sucesso, abra a execução e baixe o artefato **acordes-de-violao-debug-apk**.
5. Extraia o ZIP e transfira `app-debug.apk` para o celular.

O APK de depuração é destinado a testes e instalação direta; não é o pacote assinado de publicação na Play Store.

## Publicar na Play Store
1. Android Studio → **Build → Generate Signed App Bundle / APK** → *Android App Bundle* → crie uma chave (guarde o arquivo e a senha — sem ela não dá para atualizar o app).
2. Crie uma conta em [Google Play Console](https://play.google.com/console) (taxa única de US$ 25).
3. Crie o app, envie o arquivo `.aab`, preencha descrição, capturas de tela e a política de privacidade.

## Depois de mudar o app
Sempre rode `yarn android:sync` antes de compilar de novo. Para lançar uma atualização na loja,
aumente `versionCode` e `versionName` em `android/app/build.gradle`.
