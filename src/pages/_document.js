import React from "react";
import Document, { Html, Head, Main, NextScript } from "next/document";
import createEmotionServer from "@emotion/server/create-instance";
import { createEmotionCache } from "util/theme";

export default function MyDocument(props) {
  const { emotionStyleTags } = props;

  return (
    <Html lang="en">
      <Head>
        <link href={`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH || "/account"}/favicon.ico`} rel="shortcut icon" />

        {/* Uncomment to add favicons for other platforms */}
        {/* These files can be generated with realfavicongenerator.net */}
        {/*
        <link href="/favicon-16x16.png" rel="icon" sizes="16x16" type="image/png" />
        <link href="/favicon-32x32.png" rel="icon" sizes="32x32" type="image/png"/>
        <link href="/apple-touch-icon.png" rel="apple-touch-icon" sizes="180x180" />
        <link href="/safari-pinned-tab.svg" rel="mask-icon" color="#4a9885" />
        <link href="/site.webmanifest" rel="manifest" />
        */}

        {/* Roboto Font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css?family=Roboto:300,400,500,700&display=swap"
        />

        {/* Inject MUI styles */}
        <meta name="emotion-insertion-point" content="" />
        {emotionStyleTags}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

MyDocument.getInitialProps = async (ctx) => {
  const originalRenderPage = ctx.renderPage;

  const serverEmotionCache = createEmotionCache();
  const { extractCriticalToChunks } = createEmotionServer(serverEmotionCache);

  ctx.renderPage = () =>
    originalRenderPage({
      enhanceApp: (App) =>
        function EnhanceApp(props) {
          return <App serverEmotionCache={serverEmotionCache} {...props} />;
        },
    });

  const initialProps = await Document.getInitialProps(ctx);
  const emotionStyles = extractCriticalToChunks(initialProps.html);
  const emotionStyleTags = emotionStyles.styles.map((style) => (
    <style
      data-emotion={`${style.key} ${style.ids.join(" ")}`}
      key={style.key}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: style.css }}
    />
  ));

  return {
    ...initialProps,
    emotionStyleTags,
  };
};
