const path = require('path');
const webpack = require('@nativescript/webpack');

/**
 * Resolve from apps/mobile first so we get Tailwind v3 (needed by
 * @nativescript/tailwind) instead of the root's Tailwind v4.
 */
const local = (id) => require(require.resolve(id, { paths: [__dirname] }));

module.exports = (env) => {
  webpack.init(env);
  webpack.useConfig('angular');

  // @nativescript/tailwind's autoload passes plugin *names* to postcss-loader,
  // which resolves them from the root node_modules (Tailwind v4) and fails.
  // Autoload is disabled in nativescript.config.ts; as a safety net, this chain
  // runs last, drops any name-based entries and adds resolved v3 instances.
  const autoloadNames = ['tailwindcss', '@nativescript/tailwind', '@csstools/postcss-is-pseudo-class'];

  webpack.chainWebpack(
    (config) => {
      const tailwindPlugins = [
        local('tailwindcss')({ config: path.join(__dirname, 'tailwind.config.js') }),
        local('@nativescript/tailwind'),
        local('@csstools/postcss-is-pseudo-class'),
      ];

      for (const rule of ['css', 'scss']) {
        config.module
          .rule(rule)
          .use('postcss-loader')
          .tap((options = {}) => {
            const existing = (options.postcssOptions?.plugins ?? []).filter(
              (p) => !autoloadNames.includes(p),
            );
            return {
              ...options,
              postcssOptions: {
                ...options.postcssOptions,
                plugins: [...existing, ...tailwindPlugins],
              },
            };
          });
      }
    },
    { order: 100 },
  );

  return webpack.resolveConfig();
};
