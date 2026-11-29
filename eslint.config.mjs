import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: [
      'dist/**/*',
      'docs/**/*',
      'github-pages-ready/**/*',
      'node_modules/**/*',
      'src/**/*',
      'api/**/*',
      'public/**/*',
      'server.ts',
      'vite.config.ts',
      'firestore.rules.test.ts',
    ],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
