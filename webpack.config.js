require('dotenv').config({ silent: true });
const webpack = require('webpack');
const appConfig = require('@flumens/webpack-config');
const CopyPlugin = require('copy-webpack-plugin');

// Leave CSS minification to Webpack: Sass compression breaks layered Tailwind imports.
const styleRule = appConfig.module.rules.find(rule =>
  rule.test?.test('theme.scss')
);
const sassLoader = styleRule.use.find(item => item.loader === 'sass-loader');
sassLoader.options.sassOptions = { style: 'expanded' };

const required = [
  'APP_BACKEND_CLIENT_ID',
  'APP_BACKEND_CLIENT_PASS',
  'APP_MAPBOX_MAP_KEY',
  'APP_SENTRY_KEY',
  'HABITAT_ACCESS_TOKEN',
];

const development = {
  APP_DATABASE_NAME: '',
  APP_MANUAL_TESTING: '',
  APP_BACKEND_INDICIA_URL: '',
  APP_BACKEND_URL: '',
};

appConfig.plugins.unshift(
  new webpack.EnvironmentPlugin(required),
  new webpack.EnvironmentPlugin(development)
);

// Resolve the linked models package's peer dependencies from this app.
appConfig.resolve.symlinks = false;

// Support OpenCV https://github.com/TechStark/opencv-js#webpack-configuration-for-browser-usage
appConfig.resolve.fallback = {
  fs: false,
  path: false,
  crypto: false,
};

// jeep-sqlite 2.8 deletes the IndexedDB snapshot before replacing it. setItem alone
// is atomic, so a reload or quota error leaves the previous survey database intact.
appConfig.module.rules.push({
  test: /jeep-sqlite[/\\]dist[/\\]esm[/\\]jeep-sqlite\.entry\.js$/,
  loader: 'string-replace-loader',
  options: {
    search:
      /await store\.removeItem\(dbName\);\s*\/\/ store the database\s*(await store\.setItem\(dbName, data\);)/,
    replace: '$1',
    strict: true,
  },
});

// For capacitor sqlite
appConfig.plugins.push(
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  new CopyPlugin({
    patterns: [
      {
        from: 'src/common/data/species/data.json',
        to: 'assets/taxa/plants/data.json',
      },
      {
        from: 'src/common/data/moths/data.json',
        to: 'assets/taxa/moths/data.json',
      },
      {
        from: 'src/common/data/beetles/data.json',
        to: 'assets/taxa/beetles/data.json',
      },
      { from: 'node_modules/sql.js/dist/sql-wasm.wasm', to: 'assets' },
    ],
  })
);

module.exports = appConfig;
